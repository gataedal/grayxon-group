import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store, no-cache, must-revalidate, private", "Pragma": "no-cache", "X-Content-Type-Options": "nosniff" },
});

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Método no permitido." }, 405);
  try {
    const authorization = req.headers.get("Authorization");
    if (!authorization?.startsWith("Bearer ")) return json({ error: "Sesión no válida." }, 401);
    const url = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !anonKey || !serviceKey) return json({ error: "Configuración de Supabase incompleta." }, 500);
    const authClient = createClient<any>(url, anonKey, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: authData, error: authError } = await authClient.auth.getUser();
    if (authError || !authData.user) return json({ error: "No se pudo validar la sesión." }, 401);
    const { data: profile, error: profileError } = await authClient
      .from("profiles").select("role, active").eq("id", authData.user.id).single();
    if (profileError || profile?.role !== "admin" || profile?.active !== true) {
      return json({ error: "Solo un administrador activo puede editar contratos." }, 403);
    }

    const body = await req.json().catch(() => ({}));
    const id = typeof body.contract_id === "string" ? body.contract_id : "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
      return json({ error: "Identificador de contrato no válido." }, 400);
    }
    const partyName = typeof body.party_name === "string" ? body.party_name.trim() : "";
    const partyDocument = typeof body.party_document === "string" ? body.party_document.trim() : "";
    const partyEmail = typeof body.party_email === "string" ? body.party_email.trim() : "";
    const partyAddress = typeof body.party_address === "string" ? body.party_address.trim() : "";
    const renderedBody = typeof body.rendered_body === "string" ? body.rendered_body.trim() : "";
    if (!partyName || !partyDocument || !renderedBody) return json({ error: "Nombre, documento y contenido del contrato son obligatorios." }, 422);
    if (partyName.length > 200 || partyDocument.length > 100 || partyEmail.length > 254 || partyAddress.length > 1000 || renderedBody.length > 200000) {
      return json({ error: "Uno o más campos superan el tamaño permitido." }, 422);
    }
    if (partyEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(partyEmail)) return json({ error: "El correo no tiene un formato válido." }, 422);
    if (!renderedBody.includes("GRAYXON GROUP S.A.S.") || !renderedBody.includes("EL CONTRATISTA")) {
      return json({ error: "El contenido debe conservar ambos bloques de identificación y firma." }, 422);
    }

    const service = createClient<any>(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: contract, error: contractError } = await service.from("gx_contracts")
      .select("id,status,variables").eq("id", id).maybeSingle();
    if (contractError) throw contractError;
    if (!contract || contract.status !== "generated") return json({ error: "Este contrato ya no está disponible para edición." }, 409);

    const checks = await Promise.all([
      service.from("gx_contract_admin_signatures").select("id").eq("contract_id", id).limit(1),
      service.from("gx_contract_signing_invitations").select("id").eq("contract_id", id).limit(1),
      service.from("gx_contract_signed_documents").select("id").eq("contract_id", id).limit(1),
    ]);
    for (const check of checks) if (check.error) throw check.error;
    if (checks.some(check => (check.data || []).length > 0)) {
      return json({ error: "El contrato ya tiene una firma, invitación o documento asociado al proceso de firma y quedó bloqueado para edición." }, 409);
    }

    const variables = { ...(contract.variables || {}), NOMBRE_COMPLETO: partyName, DOCUMENTO: partyDocument, DOMICILIO_COMPLETO: partyAddress };
    const { data: updated, error: updateError } = await service.from("gx_contracts").update({
      party_name: partyName,
      party_document: partyDocument,
      party_email: partyEmail || null,
      party_address: partyAddress || null,
      rendered_body: renderedBody,
      variables,
      updated_at: new Date().toISOString(),
    }).eq("id", id).eq("status", "generated").select("id").maybeSingle();
    if (updateError) throw updateError;
    if (!updated) return json({ error: "No se guardaron los cambios; el estado del contrato pudo cambiar." }, 409);
    return json({ ok: true, contract_id: id, message: "Contrato actualizado correctamente." });
  } catch (error) {
    console.error("grayxon-sign-edit:", error);
    return json({ error: "No fue posible guardar los cambios del contrato." }, 500);
  }
});
