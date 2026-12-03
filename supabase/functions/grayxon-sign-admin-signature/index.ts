import { createClient } from "npm:@supabase/supabase-js@2";
import nodemailer from "npm:nodemailer@6.9.16";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" },
});
const sha = async (value: string) => {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, "0")).join("");
};
const clean = (v: string) => v.replace(/[\x00-\x1f\x7f]/g, "").trim();

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Método no permitido." }, 405);
  try {
    const authorization = req.headers.get("Authorization");
    if (!authorization?.startsWith("Bearer ")) return json({ error: "Sesión no válida." }, 401);
    const url = Deno.env.get("SUPABASE_URL")!;
    const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const pepper = Deno.env.get("GRAYXON_OTP_PEPPER") || "";
    const smtpPass = Deno.env.get("SMTP_PASS") || "";
    if (!url || !anon || !serviceKey || pepper.length < 32) return json({ error: "El servicio de firma administrativa no está configurado." }, 503);
    const auth = createClient<any>(url, anon, { global: { headers: { Authorization: authorization } }, auth: { persistSession: false, autoRefreshToken: false } });
    const { data: authData, error: authError } = await auth.auth.getUser();
    if (authError || !authData.user || !authData.user.email || !authData.user.email_confirmed_at) return json({ error: "La sesión debe tener un correo verificado." }, 401);
    const { data: profile, error: profileError } = await auth.from("profiles").select("role,active").eq("id", authData.user.id).single();
    if (profileError || profile?.role !== "admin" || profile?.active !== true) return json({ error: "Solo un administrador activo puede firmar por Grayxon." }, 403);
    const body = await req.json().catch(() => ({}));
    const contractId = typeof body.contract_id === "string" ? body.contract_id : "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(contractId)) return json({ error: "Contrato no válido." }, 400);
    const service = createClient<any>(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: contract, error: contractError } = await service.from("gx_contracts")
      .select("id,contract_number,status,party_name,party_email,variables").eq("id", contractId).maybeSingle();
    if (contractError || !contract) return json({ error: "No se encontró el contrato." }, 404);
    if (["sent", "signed", "cancelled"].includes(String(contract.status).toLowerCase())) return json({ error: "El contrato ya fue enviado, firmado o cancelado. No se puede modificar la firma de Grayxon." }, 409);
    const email = authData.user.email.toLowerCase();
    const action = body.action;
    if (action === "send") {
      if (!smtpPass) return json({ error: "Falta configurar el servicio de correo." }, 503);
      const { data: existing } = await service.from("gx_contract_admin_signatures").select("id").eq("contract_id", contractId).maybeSingle();
      if (existing) return json({ error: "Grayxon ya firmó este contrato." }, 409);
      const { data: previous } = await service.from("gx_contract_admin_signing_otps").select("resend_after").eq("contract_id", contractId).eq("admin_user_id", authData.user.id).maybeSingle();
      if (previous?.resend_after && new Date(previous.resend_after).getTime() > Date.now()) return json({ error: "Espera un minuto antes de solicitar otro código." }, 429);
      const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, "0");
      const now = new Date();
      const expires = new Date(now.getTime() + 5 * 60 * 1000).toISOString();
      const resend = new Date(now.getTime() + 60 * 1000).toISOString();
      const codeHash = await sha(pepper + ":" + authData.user.id + ":" + contractId + ":" + code);
      const { error: storeError } = await service.from("gx_contract_admin_signing_otps").upsert({
        contract_id: contractId, admin_user_id: authData.user.id, code_hash: codeHash,
        recipient_email: email, expires_at: expires, resend_after: resend,
      }, { onConflict: "contract_id,admin_user_id" });
      if (storeError) throw storeError;
      const transporter = nodemailer.createTransport({
        host: "smtp.zoho.com", port: 465, secure: true,
        auth: { user: "gerencia@grayxongroup.com", pass: smtpPass },
        connectionTimeout: 15000, greetingTimeout: 15000, socketTimeout: 20000,
      });
      await transporter.sendMail({
        from: { name: "Grayxon Sign", address: "gerencia@grayxongroup.com" },
        to: email,
        subject: "Código de firma administrativa — " + contract.contract_number,
        text: "Tu código para firmar como representante legal de Grayxon el contrato " + contract.contract_number + " es " + code + ". Vence en cinco minutos. Si no solicitaste este código, ignora este mensaje.",
        html: "<div style='font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:28px;color:#17191c'><h2>GRAYXON SIGN</h2><p>Código de verificación para firmar como representante legal el contrato <b>" + contract.contract_number + "</b>.</p><div style='font-size:32px;letter-spacing:8px;font-weight:bold;padding:20px;background:#f2f2f2;text-align:center'>" + code + "</div><p>Este código vence en cinco minutos y solo puede utilizarse una vez.</p></div>",
      });
      return json({ ok: true, message: "Enviamos un código de seis dígitos a " + email + ". Revisa tu correo." });
    }
    if (action !== "verify") return json({ error: "Acción no válida." }, 400);
    const code = typeof body.code === "string" ? body.code.trim() : "";
    const method = body.method;
    const dataUrl = typeof body.signature_data === "string" ? body.signature_data : "";
    if (!/^\d{6}$/.test(code)) return json({ error: "Introduce el código de seis dígitos." }, 400);
    if (!["draw", "upload"].includes(method)) return json({ error: "Método de firma no válido." }, 400);
    if (body.acceptance !== true) return json({ error: "Debes aceptar expresamente la firma electrónica." }, 400);
    const match = dataUrl.match(/^data:image\/(png|jpeg);base64,([A-Za-z0-9+/=]+)$/);
    if (!match) return json({ error: "La imagen de firma no tiene un formato válido." }, 400);
    const raw = atob(match[2]);
    if (raw.length < 40 || raw.length > 2 * 1024 * 1024) return json({ error: "La imagen de firma está vacía o supera 2 MB." }, 400);
    const { data: challenge, error: challengeError } = await service.from("gx_contract_admin_signing_otps").select("*")
      .eq("contract_id", contractId).eq("admin_user_id", authData.user.id).maybeSingle();
    if (challengeError || !challenge) return json({ error: "Primero solicita un código de verificación." }, 400);
    if (challenge.recipient_email !== email || new Date(challenge.expires_at).getTime() <= Date.now()) return json({ error: "El código venció. Solicita uno nuevo." }, 410);
    if (challenge.attempts >= 5) return json({ error: "Se agotaron los intentos. Solicita un nuevo código." }, 429);
    const expected = await sha(pepper + ":" + authData.user.id + ":" + contractId + ":" + code);
    if (expected !== challenge.code_hash) {
      await service.from("gx_contract_admin_signing_otps").update({ attempts: challenge.attempts + 1 })
        .eq("contract_id", contractId).eq("admin_user_id", authData.user.id).eq("code_hash", challenge.code_hash);
      return json({ error: "El código no coincide." }, 400);
    }
    const { data: duplicate } = await service.from("gx_contract_admin_signatures").select("id").eq("contract_id", contractId).maybeSingle();
    if (duplicate) return json({ error: "Este contrato ya tiene la firma verificada de Grayxon." }, 409);
    const signatureBytes = Uint8Array.from(raw, c => c.charCodeAt(0));
    const signatureHash = await sha(dataUrl);
    const storagePath = "admin-signatures/" + contractId + "/" + crypto.randomUUID() + "." + (match[1] === "png" ? "png" : "jpg");
    const { error: uploadError } = await service.storage.from("gx-contract-documents").upload(storagePath, signatureBytes, {
      contentType: match[1] === "png" ? "image/png" : "image/jpeg", upsert: false,
    });
    if (uploadError) throw uploadError;
    const signedAt = new Date().toISOString();
    const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null;
    const { error: insertError } = await service.from("gx_contract_admin_signatures").insert({
      contract_id: contractId, admin_user_id: authData.user.id,
      signer_name: clean(authData.user.user_metadata?.full_name || authData.user.email || "Representante legal"),
      verified_email: email, storage_path: storagePath, signature_sha256: signatureHash,
      signature_method: method, accepted_at: signedAt, otp_verified_at: signedAt,
      ip_address: forwarded, user_agent: (req.headers.get("user-agent") || "").slice(0, 1000) || null,
    });
    if (insertError) {
      await service.storage.from("gx-contract-documents").remove([storagePath]);
      throw insertError;
    }
    const { error: statusError } = await service.from("gx_contracts").update({ status: "admin_signed", updated_at: signedAt })
      .eq("id", contractId).in("status", ["generated", "admin_signed"]);
    if (statusError) throw statusError;
    await service.from("gx_contract_admin_signing_otps").delete().eq("contract_id", contractId).eq("admin_user_id", authData.user.id);
    return json({ ok: true, signed: true, signed_at: signedAt, verified_email: email });
  } catch (error) {
    console.error("grayxon-sign-admin-signature:", error);
    return json({ error: "No fue posible registrar la firma de Grayxon. Inténtalo nuevamente o contacta a soporte." }, 500);
  }
});
