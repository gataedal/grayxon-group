import { createClient } from "npm:@supabase/supabase-js@2";
import nodemailer from "npm:nodemailer@6.9.16";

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
const makeCode = () => {
  const bytes = crypto.getRandomValues(new Uint32Array(1));
  return String(bytes[0] % 1_000_000).padStart(6, "0");
};
const escapeHtml = (value: unknown) => String(value ?? "").replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[c] ?? c);

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Método no permitido." }, 405);

  try {
    const { token } = await req.json().catch(() => ({}));
    if (typeof token !== "string" || !/^[a-f0-9]{64}$/i.test(token)) {
      return json({ error: "No fue posible validar el enlace. Solicita una nueva invitación a Grayxon." }, 400);
    }

    const url = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const smtpPass = Deno.env.get("SMTP_PASS");
    const pepper = Deno.env.get("GRAYXON_OTP_PEPPER");
    if (!url || !serviceKey) return json({ error: "Servicio temporalmente no disponible." }, 503);
    if (!smtpPass || !pepper || pepper.length < 32) {
      return json({ error: "El servicio de verificación no está configurado." }, 503);
    }

    const service = createClient<any>(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const tokenHash = await sha256(token);
    const { data: invitation, error } = await service
      .from("gx_contract_signing_invitations")
      .select("id, contract_id, recipient_name, recipient_email, status, expires_at")
      .eq("token_hash", tokenHash)
      .maybeSingle();

    if (error || !invitation || invitation.status !== "pending") {
      return json({ error: "El enlace no es válido o ya fue utilizado. Solicita una nueva invitación a Grayxon." }, 404);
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

    const { data: previous, error: previousError } = await service
      .from("gx_contract_signing_otps")
      .select("sent_at, resend_after")
      .eq("invitation_id", invitation.id)
      .maybeSingle();
    if (previousError) throw previousError;
    if (previous && new Date(previous.resend_after).getTime() > now.getTime()) {
      const waitSeconds = Math.max(1, Math.ceil((new Date(previous.resend_after).getTime() - now.getTime()) / 1000));
      return json({ error: `Espera ${waitSeconds} segundos antes de solicitar otro código.`, retry_after: waitSeconds }, 429);
    }

    const code = makeCode();
    const expiresAt = new Date(now.getTime() + 5 * 60 * 1000).toISOString();
    const resendAfter = new Date(now.getTime() + 60 * 1000).toISOString();
    const { data: stored, error: storeError } = await service.rpc("gx_store_sign_otp", {
      p_invitation_id: invitation.id,
      p_code_hash: await otpHash(code, pepper),
      p_expires_at: expiresAt,
      p_sent_at: now.toISOString(),
      p_resend_after: resendAfter,
    });
    if (storeError) throw storeError;
    if (stored !== true) {
      return json({ error: "Espera un momento antes de solicitar otro código." }, 429);
    }

    await service.from("gx_contract_signing_invitations").update({
      email_verified_at: null,
      email_verification_expires_at: null,
      updated_at: now.toISOString(),
    }).eq("id", invitation.id);

    const transporter = nodemailer.createTransport({
      host: "smtppro.zoho.com", port: 465, secure: true,
      auth: { user: "gerencia@grayxongroup.com", pass: smtpPass },
      connectionTimeout: 15000, greetingTimeout: 15000, socketTimeout: 20000,
    });
    try {
      await transporter.sendMail({
        from: { name: "Grayxon Group", address: "gerencia@grayxongroup.com" },
        to: { name: invitation.recipient_name, address: invitation.recipient_email },
        subject: "Tu código de verificación — Grayxon Sign",
        text: `Hola ${invitation.recipient_name}. Tu código de verificación para continuar con la firma del contrato es ${code}. Vence en 5 minutos. No compartas este código con nadie.`,
        html: `<!doctype html><html lang="es"><body style="margin:0;background:#f3f4f6;padding:28px 12px;font-family:Arial,sans-serif;color:#171717"><main style="max-width:560px;margin:0 auto;background:#fff;border-radius:14px;padding:30px"><div style="background:#101214;color:#fff;padding:18px;border-bottom:3px solid #b58b42;border-radius:9px"><strong style="font-size:20px;letter-spacing:2px">GRAYXON GROUP</strong><div style="font-size:12px;color:#c8cbd0;margin-top:5px">Verificación de identidad · Grayxon Sign</div></div><p>Hola <strong>${escapeHtml(invitation.recipient_name)}</strong>,</p><p>Usa este código para confirmar que tienes acceso al correo registrado:</p><div style="margin:24px 0;padding:20px;text-align:center;background:#f2f3f4;border-radius:10px;font-size:32px;font-weight:800;letter-spacing:9px">${code}</div><p style="font-size:13px;color:#555">El código vence en 5 minutos y solo puede utilizarse una vez. No lo compartas con nadie.</p><p style="font-size:12px;color:#777">Si no solicitaste este código, puedes ignorar este mensaje.</p><hr style="border:0;border-top:1px solid #ddd;margin:22px 0"><p style="font-size:12px;color:#777">Grayxon Group S.A.S. · gerencia@grayxongroup.com</p></main></body></html>`,
      });
    } catch (mailError) {
      await service.from("gx_contract_signing_otps").update({ consumed_at: new Date().toISOString(), attempts: 5 }).eq("invitation_id", invitation.id);
      await service.from("gx_contract_signing_events").insert({
        invitation_id: invitation.id, contract_id: invitation.contract_id,
        event_type: "otp_failed", metadata: { reason: "email_delivery_failed" },
      });
      console.error("grayxon-sign-otp: email delivery failed", mailError);
      return json({ error: "No fue posible enviar el código. Inténtalo nuevamente en un momento." }, 502);
    }

    await service.from("gx_contract_signing_events").insert({
      invitation_id: invitation.id, contract_id: invitation.contract_id,
      event_type: previous ? "otp_resent" : "otp_sent",
      verified_email: invitation.recipient_email,
      metadata: { expires_at: expiresAt },
    });

    return json({ ok: true, message: "Enviamos un código al correo registrado.", expires_in_seconds: 300 });
  } catch (error) {
    console.error("grayxon-sign-otp:", error);
    return json({ error: "No fue posible enviar el código de verificación." }, 500);
  }
});
