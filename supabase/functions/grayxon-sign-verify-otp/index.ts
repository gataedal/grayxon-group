import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store, no-cache, must-revalidate, private", "Pragma": "no-cache", "X-Content-Type-Options": "nosniff" },
});
const sha256 = async (value: string) => {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
};
const otpHash = async (code: string, pepper: string) => {
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(pepper), { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
  );
  const digest = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(code));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
};
const safeIp = (value: string | null) => {
  if (!value) return null;
  const candidate = value.trim();
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(candidate)) {
    const parts = candidate.split(".").map(Number);
    return parts.every((part) => part >= 0 && part <= 255) ? candidate : null;
  }
  if (!candidate.includes(":") || !/^[0-9a-fA-F:.]+$/.test(candidate)) return null;
  try { new URL("http://[" + candidate + "]/"); return candidate; } catch { return null; }
};
const safeEqual = (a: string, b: string) => {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Método no permitido." }, 405);

  try {
    const { token, code } = await req.json().catch(() => ({}));
    if (typeof token !== "string" || !/^[a-f0-9]{64}$/i.test(token) ||
        typeof code !== "string" || !/^\d{6}$/.test(code)) {
      return json({ error: "El enlace o el código no son válidos." }, 400);
    }

    const url = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const pepper = Deno.env.get("GRAYXON_OTP_PEPPER");
    if (!url || !serviceKey || !pepper || pepper.length < 32) {
      return json({ error: "El servicio de verificación no está disponible." }, 503);
    }
    const service = createClient<any>(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const tokenHash = await sha256(token);
    const { data: invitation, error: invitationError } = await service
      .from("gx_contract_signing_invitations")
      .select("id, contract_id, status, expires_at, recipient_email")
      .eq("token_hash", tokenHash).maybeSingle();
    if (invitationError || !invitation || invitation.status !== "pending") {
      return json({ error: "No fue posible validar el enlace." }, 404);
    }

    const now = new Date();
    if (new Date(invitation.expires_at).getTime() <= now.getTime()) {
      await service.from("gx_contract_signing_invitations")
        .update({ status: "expired", updated_at: now.toISOString() }).eq("id", invitation.id);
      await service.from("gx_contract_signing_events").insert({
        invitation_id: invitation.id, contract_id: invitation.contract_id,
        event_type: "invitation_expired",
      });
      return json({ error: "La invitación venció. Solicita una nueva a Grayxon." }, 410);
    }

    const { data: challenge, error: challengeError } = await service
      .from("gx_contract_signing_otps")
      .select("code_hash, expires_at, attempts, max_attempts, consumed_at")
      .eq("invitation_id", invitation.id).maybeSingle();
    if (challengeError) throw challengeError;
    if (!challenge || challenge.consumed_at) {
      return json({ error: "Solicita un nuevo código de verificación." }, 409);
    }
    if (challenge.attempts >= challenge.max_attempts) {
      return json({ error: "Se alcanzó el máximo de intentos. Solicita un nuevo código más tarde." }, 429);
    }
    if (new Date(challenge.expires_at).getTime() <= now.getTime()) {
      return json({ error: "El código venció. Solicita uno nuevo." }, 410);
    }

    const expectedHash = await otpHash(code, pepper);
    if (!safeEqual(expectedHash, challenge.code_hash)) {
      const { data: attemptRows, error: attemptError } = await service
        .rpc("gx_increment_sign_otp_attempt", { p_invitation_id: invitation.id });
      if (attemptError) throw attemptError;
      const attempt = Array.isArray(attemptRows) ? attemptRows[0] : null;
      if (!attempt) {
        return json({ error: "Se alcanzó el máximo de intentos o el código venció. Solicita uno nuevo." }, 429);
      }
      await service.from("gx_contract_signing_events").insert({
        invitation_id: invitation.id, contract_id: invitation.contract_id,
        event_type: "otp_failed", metadata: {
          attempts_for_code: attempt.attempts,
          total_failed_attempts: attempt.total_attempts,
          invitation_locked: attempt.invitation_locked,
        },
      });
      if (attempt.invitation_locked) {
        return json({
          error: "Se alcanzó el límite de intentos. Por seguridad, esta invitación fue bloqueada. Solicita a Grayxon que envíe una nueva invitación.",
          invitation_locked: true,
          attempts_remaining: 0,
        }, 429);
      }
      return json({
        error: "El código ingresado es incorrecto.",
        attempts_remaining: Math.max(0, attempt.max_attempts - attempt.attempts),
        total_attempts_remaining: Math.max(0, attempt.total_max_attempts - attempt.total_attempts),
      }, 400);
    }

    const verifiedAt = now.toISOString();
    const verificationExpiresAt = new Date(now.getTime() + 15 * 60 * 1000).toISOString();
    const { data: consumedChallenge, error: consumeError } = await service.from("gx_contract_signing_otps")
      .update({ consumed_at: verifiedAt })
      .eq("invitation_id", invitation.id)
      .is("consumed_at", null)
      .lt("attempts", challenge.max_attempts)
      .select("invitation_id").maybeSingle();
    if (consumeError) throw consumeError;
    if (!consumedChallenge) return json({ error: "Este código ya fue utilizado o alcanzó el límite de intentos. Solicita uno nuevo." }, 409);

    const { data: verifiedInvitation, error: verificationError } = await service.from("gx_contract_signing_invitations")
      .update({
        email_verified_at: verifiedAt,
        email_verification_expires_at: verificationExpiresAt,
        updated_at: verifiedAt,
      })
      .eq("id", invitation.id)
      .eq("status", "pending")
      .lt("otp_failed_attempts", 5)
      .gt("expires_at", verifiedAt)
      .select("id")
      .maybeSingle();
    if (verificationError) throw verificationError;
    if (!verifiedInvitation) {
      return json({ error: "La invitación ya no está disponible. Solicita a Grayxon que envíe una nueva invitación." }, 409);
    }

    const { error: eventError } = await service.from("gx_contract_signing_events").insert({
      invitation_id: invitation.id, contract_id: invitation.contract_id,
      event_type: "otp_verified",
      verified_email: invitation.recipient_email,
      ip_address: safeIp(req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null),
      user_agent: (req.headers.get("user-agent") || "").slice(0, 1000) || null,
      metadata: { verification_expires_at: verificationExpiresAt },
    });
    if (eventError) throw eventError;

    return json({ ok: true, verified: true, verification_expires_at: verificationExpiresAt });
  } catch (error) {
    console.error("grayxon-sign-verify-otp:", error);
    return json({ error: "No fue posible validar el código." }, 500);
  }
});
