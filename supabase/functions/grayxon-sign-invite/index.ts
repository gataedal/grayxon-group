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
const escapeHtml = (value: unknown) => String(value ?? "").replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[c] ?? c);
const sha256 = async (value: string) => {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
};
const randomToken = () => {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Método no permitido." }, 405);

  let invitationId: string | null = null;
  let emailSent = false;
  let service: any = null;

  try {
    const authorization = req.headers.get("Authorization");
    if (!authorization?.startsWith("Bearer ")) return json({ error: "Sesión no válida." }, 401);

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const smtpPass = Deno.env.get("SMTP_PASS");
    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      return json({ error: "Configuración de Supabase incompleta." }, 500);
    }
    if (!smtpPass) return json({ error: "Falta configurar SMTP_PASS." }, 503);

    const authClient = createClient<any>(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: authData, error: authError } = await authClient.auth.getUser();
    if (authError || !authData.user) return json({ error: "No se pudo validar la sesión." }, 401);

    const { data: profile, error: profileError } = await authClient
      .from("profiles").select("role, active").eq("id", authData.user.id).single();
    if (profileError || profile?.role !== "admin" || profile?.active !== true) {
      return json({ error: "Solo un administrador activo puede invitar a firmar." }, 403);
    }

    const body = await req.json().catch(() => ({}));
    const contractId = typeof body.contract_id === "string" ? body.contract_id : "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(contractId)) {
      return json({ error: "Identificador de contrato no válido." }, 400);
    }

    service = createClient<any>(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: contract, error: contractError } = await service
      .from("gx_contracts")
      .select("id, contract_number, party_name, party_document, party_email, party_address, start_date, end_date, rendered_body, status, variables")
      .eq("id", contractId)
      .maybeSingle();

    if (contractError || !contract) return json({ error: "No se encontró el contrato." }, 404);
    if (!contract.party_email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contract.party_email)) {
      return json({ error: "El contrato no tiene un correo de destinatario válido." }, 400);
    }
    if (["signed", "cancelled"].includes(String(contract.status).toLowerCase())) {
      return json({ error: "Este contrato ya está firmado o cancelado." }, 409);
    }
    const { data: adminSignature, error: adminSignatureError } = await service
      .from("gx_contract_admin_signatures")
      .select("id, signer_name, verified_email, storage_path, signature_sha256, signature_method, accepted_at, otp_verified_at")
      .eq("contract_id", contractId).maybeSingle();
    if (adminSignatureError) throw adminSignatureError;
    if (!adminSignature) return json({ error: "Primero debes firmar y verificar tu identidad como representante legal." }, 400);

    const { data: pending, error: pendingError } = await service
      .from("gx_contract_signing_invitations")
      .select("id")
      .eq("contract_id", contractId)
      .eq("status", "pending");
    if (pendingError) throw pendingError;

    for (const old of pending ?? []) {
      const { error: revokeError } = await service
        .from("gx_contract_signing_invitations")
        .update({ status: "revoked", updated_at: new Date().toISOString() })
        .eq("id", old.id).eq("status", "pending");
      if (revokeError) throw revokeError;
      await service.from("gx_contract_signing_events").insert({
        invitation_id: old.id,
        contract_id: contractId,
        event_type: "invitation_revoked",
        metadata: { reason: "replaced_by_new_invitation" },
      });
    }

    const rawToken = randomToken();
    const tokenHash = await sha256(rawToken);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    const { data: invitation, error: insertError } = await service
      .from("gx_contract_signing_invitations")
      .insert({
        contract_id: contractId,
        recipient_name: contract.party_name,
        recipient_email: contract.party_email,
        contract_snapshot: {
          contract_number: contract.contract_number,
          party_name: contract.party_name,
          party_document: contract.party_document,
          party_email: contract.party_email,
          party_address: contract.party_address,
          start_date: contract.start_date,
          end_date: contract.end_date,
          rendered_body: contract.rendered_body,
          variables: contract.variables,
        },
        token_hash: tokenHash,
        status: "pending",
        expires_at: expiresAt,
        created_by: authData.user.id,
      })
      .select("id")
      .single();
    if (insertError || !invitation) {
      if (insertError?.code === "23505") {
        return json({ error: "Ya existe una invitación pendiente. Actualiza el historial e inténtalo de nuevo." }, 409);
      }
      throw insertError ?? new Error("No fue posible crear la invitación.");
    }
    invitationId = invitation.id;

    const { error: eventError } = await service.from("gx_contract_signing_events").insert({
      invitation_id: invitationId,
      contract_id: contractId,
      event_type: "invitation_created",
      signer_name: contract.party_name,
      verified_email: contract.party_email,
      metadata: { expires_at: expiresAt },
    });
    if (eventError) throw eventError;

    const signingUrl = `https://www.grayxongroup.com/contract-sign.html?token=${encodeURIComponent(rawToken)}`;
    const transporter = nodemailer.createTransport({
      host: "smtp.zoho.com",
      port: 465,
      secure: true,
      auth: { user: "gerencia@grayxongroup.com", pass: smtpPass },
      connectionTimeout: 15000,
      greetingTimeout: 15000,
      socketTimeout: 20000,
    });

    try {
      await transporter.sendMail({
        from: { name: "Grayxon Group", address: "gerencia@grayxongroup.com" },
        to: { name: contract.party_name, address: contract.party_email },
        subject: `Firma electrónica pendiente — Contrato ${contract.contract_number}`,
        text: `Hola ${contract.party_name}. Grayxon Group te ha enviado el contrato ${contract.contract_number} para revisión y firma electrónica. Revisa el documento y completa el proceso desde este enlace seguro: ${signingUrl}. El enlace vence el ${new Date(expiresAt).toLocaleString("es-CO", { timeZone: "America/Bogota" })}. Si no esperabas este mensaje, puedes ignorarlo y contactar a gerencia@grayxongroup.com.`,
        html: `<!doctype html><html lang="es"><body style="margin:0;background:#f3f4f6;padding:28px 12px;font-family:Arial,sans-serif;color:#171717"><main style="max-width:620px;margin:0 auto;background:#fff;border-radius:14px;padding:32px"><div style="background:#101214;color:#fff;padding:20px;border-radius:10px;border-bottom:3px solid #b58b42"><strong style="font-size:21px;letter-spacing:2px">GRAYXON GROUP</strong><div style="font-size:12px;color:#c8cbd0;margin-top:6px">Proceso de firma electrónica</div></div><p>Hola <strong>${escapeHtml(contract.party_name)}</strong>,</p><p>Tu contrato está listo para revisión y firma electrónica.</p><p style="padding:14px;background:#f5f5f5;border-radius:8px"><strong>Contrato:</strong> ${escapeHtml(contract.contract_number)}<br><strong>Destinatario:</strong> ${escapeHtml(contract.party_name)}</p><p style="text-align:center;margin:28px 0"><a href="${signingUrl}" style="display:inline-block;background:#17191c;color:#fff;text-decoration:none;font-weight:700;padding:15px 22px;border-radius:8px">REVISAR Y FIRMAR CONTRATO</a></p><p style="font-size:12px;color:#666">Este enlace es personal, de un solo uso y vence en 7 días. Para verificar tu identidad se enviará un código al correo registrado.</p><p style="font-size:12px;color:#666">Si no esperabas esta invitación, ignora este mensaje y comunícate con gerencia@grayxongroup.com.</p><hr style="border:0;border-top:1px solid #ddd;margin:24px 0"><p style="font-size:12px;color:#666">Grayxon Group S.A.S. · NIT 901.941.999-8<br>gerencia@grayxongroup.com · 301 749 9132</p></main></body></html>`,
      });
      emailSent = true;
    } catch (mailError) {
      await service.from("gx_contract_signing_invitations")
        .update({ status: "revoked", updated_at: new Date().toISOString() })
        .eq("id", invitationId);
      await service.from("gx_contract_signing_events").insert({
        invitation_id: invitationId,
        contract_id: contractId,
        event_type: "invitation_revoked",
        metadata: { reason: "email_delivery_failed" },
      });
      console.error("grayxon-sign-invite: SMTP delivery failed", mailError);
      return json({ error: "No fue posible enviar la invitación. El enlace quedó revocado; puedes intentarlo nuevamente." }, 502);
    }

    const sentAt = new Date().toISOString();
    const { error: sentError } = await service.from("gx_contract_signing_invitations")
      .update({ sent_at: sentAt, updated_at: sentAt })
      .eq("id", invitationId);
    if (sentError) throw sentError;

    await service.from("gx_contract_signing_events").insert({
      invitation_id: invitationId,
      contract_id: contractId,
      event_type: "invitation_sent",
      signer_name: contract.party_name,
      verified_email: contract.party_email,
    });
    const { data: updatedContract, error: statusError } = await service.from("gx_contracts")
      .update({ status: "sent", updated_at: sentAt })
      .eq("id", contractId)
      .not("status", "in", '("signed","cancelled")')
      .select("id")
      .maybeSingle();
    if (statusError) throw statusError;

    if (!updatedContract) {
      const { data: revokedInvitation, error: revokeError } = await service
        .from("gx_contract_signing_invitations")
        .update({ status: "revoked", updated_at: new Date().toISOString() })
        .eq("id", invitationId)
        .eq("status", "pending")
        .select("id")
        .maybeSingle();
      if (revokeError) throw revokeError;
      if (revokedInvitation) {
        await service.from("gx_contract_signing_events").insert({
          invitation_id: invitationId,
          contract_id: contractId,
          event_type: "invitation_revoked",
          metadata: { reason: "contract_became_unavailable_before_activation" },
        });
        return json({ error: "El contrato fue firmado o cancelado mientras se enviaba la invitación. El enlace quedó revocado." }, 409);
      }
      return json({ ok: true, signed: true, message: "La invitación se envió y el contrato ya fue firmado.", expires_at: expiresAt });
    }

    return json({ ok: true, message: `Invitación de firma enviada a ${contract.party_email}.`, expires_at: expiresAt });
  } catch (error) {
    if (service && invitationId && !emailSent) {
      await service.from("gx_contract_signing_invitations")
        .update({ status: "revoked", updated_at: new Date().toISOString() })
        .eq("id", invitationId);
    }
    console.error("grayxon-sign-invite:", error);
    return json({ error: "No fue posible crear o enviar la invitación de firma." }, 500);
  }
});
