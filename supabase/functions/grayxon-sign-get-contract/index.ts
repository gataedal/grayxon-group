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
const safeIp = (value: string | null) => {
  if (!value) return null;
  const candidate = value.trim();
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(candidate)) {
    const parts = candidate.split(".").map(Number);
    return parts.every((part) => part >= 0 && part <= 255) ? candidate : null;
  }
  if (!candidate.includes(":") || !/^[0-9a-fA-F:.]+$/.test(candidate)) return null;
  try {
    new URL(`http://[${candidate}]/`);
    return candidate;
  } catch {
    return null;
  }
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Método no permitido." }, 405);

  try {
    const { token } = await req.json().catch(() => ({}));
    if (typeof token !== "string" || !/^[a-f0-9]{64}$/i.test(token)) {
      return json({ error: "El enlace no es válido." }, 400);
    }
    const url = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !serviceKey) return json({ error: "Servicio temporalmente no disponible." }, 503);

    const service = createClient<any>(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: invitation, error } = await service
      .from("gx_contract_signing_invitations")
      .select("id, contract_id, status, expires_at, recipient_name, contract_snapshot")
      .eq("token_hash", await sha256(token)).maybeSingle();

    if (error || !invitation || invitation.status !== "pending") {
      return json({ error: "El enlace no es válido o ya no está disponible." }, 404);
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

    const { data: currentContract, error: contractError } = await service
      .from("gx_contracts")
      .select("status")
      .eq("id", invitation.contract_id).maybeSingle();
    const contract = invitation.contract_snapshot;
    if (contractError || !currentContract || !contract ||
        typeof contract.rendered_body !== "string" ||
        ["signed", "cancelled"].includes(String(currentContract.status).toLowerCase())) {
      return json({ error: "El contrato ya no está disponible para firma." }, 409);
    }

    const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    const ip = safeIp(req.headers.get("cf-connecting-ip") || forwarded || null);
    const userAgent = req.headers.get("user-agent") || null;
    await service.from("gx_contract_signing_events").insert({
      invitation_id: invitation.id,
      contract_id: invitation.contract_id,
      event_type: "invitation_opened",
      signer_name: invitation.recipient_name,
      ip_address: ip,
      user_agent: userAgent,
    });

    return json({
      ok: true,
      contract: {
        contract_number: contract.contract_number,
        party_name: contract.party_name,
        rendered_body: contract.rendered_body,
        grayxon_signature: typeof contract.variables?.firma_grayxon === "string"
          ? contract.variables.firma_grayxon : null,
      },
      expires_at: invitation.expires_at,
    });
  } catch (error) {
    console.error("grayxon-sign-get-contract:", error);
    return json({ error: "No fue posible cargar el contrato." }, 500);
  }
});
