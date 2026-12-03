import { createClient } from "npm:@supabase/supabase-js@2";
import nodemailer from "npm:nodemailer@6.9.16";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const escapeHtml = (value: unknown) =>
  String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char] ?? char);

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Método no permitido." }, 405);

  try {
    const authorization = req.headers.get("Authorization");
    if (!authorization?.startsWith("Bearer ")) return json({ error: "Sesión no válida." }, 401);

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const smtpHost = "smtppro.zoho.com";
    const smtpPort = 465;
    const smtpUser = "gerencia@grayxongroup.com";
    const smtpPass = Deno.env.get("SMTP_PASS");
    const smtpFrom = "gerencia@grayxongroup.com";

    if (!supabaseUrl || !supabaseAnonKey) return json({ error: "Configuración de Supabase incompleta." }, 500);
    if (!smtpPass) return json({ error: "Falta configurar el secreto SMTP_PASS en Supabase." }, 503);

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: userData, error: authError } = await supabase.auth.getUser();
    if (authError || !userData.user) return json({ error: "No se pudo validar la sesión." }, 401);

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role, active")
      .eq("id", userData.user.id)
      .single();

    if (profileError || profile?.role !== "admin" || profile?.active !== true) {
      return json({ error: "Solo un administrador activo puede enviar contratos." }, 403);
    }

    const body = await req.json().catch(() => ({}));
    const contractId = typeof body.contract_id === "string" ? body.contract_id : "";
    if (!contractId) return json({ error: "Falta el identificador del contrato." }, 400);

    const { data: contract, error: contractError } = await supabase
      .from("gx_contracts")
      .select("contract_number, party_name, party_email, template_name, rendered_body, variables, created_at")
      .eq("id", contractId)
      .single();

    if (contractError || !contract) return json({ error: "No se encontró el contrato." }, 404);
    if (!contract.party_email) return json({ error: "Este contrato no tiene un correo electrónico de destinatario." }, 400);
    const signatureData = typeof contract.variables?.firma_grayxon === "string" ? contract.variables.firma_grayxon : "";
    const signatureMatch = signatureData.match(/^data:image\\/(png|jpeg);base64,([A-Za-z0-9+/=]+)$/);
    if (!signatureMatch) return json({ error: "El contrato debe tener la firma del representante legal antes de enviarse." }, 400);

    const contractText = String(contract.rendered_body || "");
    let signatureInserted = false;
    const htmlBody = contractText.split(/\\r?\\n/).map((line) => {
      const safe = escapeHtml(line);
      if (!line.trim()) return '<div style="height:8px"></div>';
      if (!signatureInserted && /^\\s*Firma:/i.test(line)) {
        signatureInserted = true;
        return `<div style="margin:38px 0 8px"><img src="cid:grayxon-signature" alt="Firma del representante legal" style="display:block;max-width:190px;max-height:70px;object-fit:contain"><div style="font-size:12px">${safe}</div></div>`;
      }
      if (/^(PRIMERA|SEGUNDA|TERCERA|CUARTA|QUINTA|SEXTA|SÉPTIMA|OCTAVA|NOVENA|DÉCIMA)( —|$)/.test(line.trim()) ||
          /^DÉCIMA (PRIMERA|SEGUNDA|TERCERA|CUARTA|QUINTA|SEXTA|SÉPTIMA|OCTAVA|NOVENA|DÉCIMA)( —|$)/.test(line.trim())) {
        return `<h3 style="font-size:15px;margin:22px 0 8px;color:#171717">${safe}</h3>`;
      }
      if (line.trim().startsWith("- ")) return `<p style="margin:5px 0 5px 18px">• ${escapeHtml(line.trim().slice(2))}</p>`;
      return `<p style="margin:5px 0;line-height:1.55">${safe}</p>`;
    }).join("");

    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: { user: smtpUser, pass: smtpPass },
      connectionTimeout: 15000,
      greetingTimeout: 15000,
      socketTimeout: 20000,
    });

    await transporter.sendMail({
      from: { name: "Grayxon Group", address: smtpFrom },
      to: { name: contract.party_name, address: contract.party_email },
      subject: `Contrato de prestación de servicios — ${contract.contract_number}`,
      text: contractText.replace(/Firma:/i, "Firma: [Firma del representante legal]"),
      attachments: [{ filename: "firma-grayxon.png", content: signatureMatch[2], encoding: "base64", contentType: signatureMatch[1] === "jpeg" ? "image/jpeg" : "image/png", cid: "grayxon-signature" }],
      html: `<!doctype html><html lang="es"><body style="margin:0;background:#f4f4f4;padding:28px 12px;font-family:Arial,sans-serif;color:#171717"><div style="max-width:760px;margin:0 auto;background:#fff;padding:32px;border-radius:10px"><div style="border-bottom:3px solid #b58b42;padding-bottom:14px;margin-bottom:22px"><strong style="font-size:20px;letter-spacing:1px">GRAYXON GROUP</strong><div style="font-size:12px;color:#666;margin-top:5px">Documento contractual · ${escapeHtml(contract.contract_number)}</div></div><p>Hola ${escapeHtml(contract.party_name)},</p><p>Compartimos contigo el contrato generado para tu revisión. Por favor, verifica cuidadosamente la información y coordina con Grayxon cualquier ajuste antes de firmarlo.</p><hr style="border:0;border-top:1px solid #ddd;margin:24px 0"><div>${htmlBody}</div><hr style="border:0;border-top:1px solid #ddd;margin:24px 0"><p style="font-size:12px;color:#666">Grayxon Group S.A.S. · gerencia@grayxongroup.com · 301 749 9132</p></div></body></html>`,
    });

    const { error: statusError } = await supabase
      .from("gx_contracts")
      .update({ status: "sent", updated_at: new Date().toISOString() })
      .eq("id", contractId);

    if (statusError) {
      console.error("send-contract-email: email sent but contract status update failed", statusError);
      return json({ ok: true, warning: "El correo fue enviado, pero no se pudo actualizar el estado del contrato.", message: `Contrato enviado a ${contract.party_email}.` });
    }

    return json({ ok: true, message: `Contrato enviado a ${contract.party_email}. El estado quedó actualizado como enviado.` });
  } catch (error) {
    console.error("send-contract-email:", error);
    return json({ error: "No fue posible enviar el contrato. Revisa la configuración SMTP y los registros de la función." }, 500);
  }
});
