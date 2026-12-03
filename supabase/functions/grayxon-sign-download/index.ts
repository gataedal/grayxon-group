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
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Método no permitido." }, 405);

  try {
    const body = await req.json().catch(() => ({}));
    const token = typeof body.token === "string" ? body.token : "";
    if (!/^[a-f0-9]{64}$/i.test(token)) {
      return json({ error: "El enlace no es válido." }, 400);
    }

    const url = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !serviceKey) return json({ error: "Servicio temporalmente no disponible." }, 503);

    const service = createClient<any>(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: invitation, error: invitationError } = await service
      .from("gx_contract_signing_invitations")
      .select("id, status, consumed_at, email_verified_at, email_verification_expires_at")
      .eq("token_hash", await sha256(token))
      .maybeSingle();

    if (invitationError) throw invitationError;
    if (!invitation || invitation.status !== "signed" || !invitation.consumed_at || !invitation.email_verified_at || !invitation.email_verification_expires_at || new Date(invitation.email_verification_expires_at).getTime() <= Date.now()) {
      return json({ error: "Este contrato todavía no tiene una firma finalizada." }, 403);
    }

    const { data: document, error: documentError } = await service
      .from("gx_contract_signed_documents")
      .select("storage_path, sha256, verification_code")
      .eq("invitation_id", invitation.id)
      .maybeSingle();

    if (documentError) throw documentError;
    if (!document?.storage_path) return json({ error: "No encontramos la copia firmada." }, 404);

    const { data: signed, error: signedUrlError } = await service.storage
      .from("gx-contract-documents")
      .createSignedUrl(document.storage_path, 120, { download: true });

    if (signedUrlError) throw signedUrlError;
    if (!signed?.signedUrl) throw new Error("No se pudo generar el enlace temporal.");

    return json({
      ok: true,
      download_url: signed.signedUrl,
      expires_in_seconds: 120,
      verification_code: document.verification_code,
      sha256: document.sha256,
    });
  } catch (error) {
    console.error("grayxon-sign-download:", error);
    return json({ error: "No fue posible preparar la descarga. Inténtalo nuevamente." }, 500);
  }
});
