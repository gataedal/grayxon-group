import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store, no-cache, must-revalidate, private", "Pragma": "no-cache", "X-Content-Type-Options": "nosniff" },
});
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Método no permitido." }, 405);
  try {
    const { code } = await req.json().catch(() => ({}));
    if (typeof code !== "string" || !/^GX-[A-F0-9]{24}$/.test(code)) {
      return json({ error: "Código de verificación no válido." }, 400);
    }
    const url = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !serviceKey) return json({ error: "Servicio temporalmente no disponible." }, 503);
    const service = createClient<any>(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await service.from("gx_contract_signed_documents")
      .select("verification_code, contract_id, sha256, signed_at")
      .eq("verification_code", code).maybeSingle();
    if (error) throw error;
    if (!data) return json({ verified: false, message: "No encontramos un documento firmado con ese código." }, 404);
    const { data: contract, error: contractError } = await service.from("gx_contracts")
      .select("contract_number").eq("id", data.contract_id).maybeSingle();
    if (contractError) throw contractError;
    return json({
      verified: true,
      status: "signed",
      issuer: "Grayxon Group S.A.S.",
      contract_number: contract?.contract_number ?? null,
      signed_at: data.signed_at,
      sha256: data.sha256,
      verification_code: data.verification_code,
      message: "El código corresponde a un documento firmado y registrado por Grayxon Group.",
    });
  } catch (error) {
    console.error("grayxon-sign-verify-document:", error);
    return json({ error: "No fue posible verificar el documento." }, 500);
  }
});
