import { createClient } from "npm:@supabase/supabase-js@2";
import { PDFDocument, StandardFonts, rgb } from "npm:pdf-lib@1.17.1";
import QRCode from "npm:qrcode@1.5.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, "Content-Type": "application/json" },
});
const sha256 = async (bytes: Uint8Array) => {
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
};
const hex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
const decodeDataUrl = (value: string) => {
  const match = value.match(/^data:image\/(png|jpeg);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) throw new Error("La imagen de firma no tiene un formato válido.");
  const raw = atob(match[2]);
  if (raw.length > 2 * 1024 * 1024) throw new Error("La imagen de firma supera el tamaño permitido.");
  return { type: match[1], bytes: Uint8Array.from(raw, (c) => c.charCodeAt(0)) };
};
const safeEqual = (a: string, b: string) => {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
};
const clean = (s: string) => s.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, "");

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Método no permitido." }, 405);

  try {
    const body = await req.json().catch(() => ({}));
    const token = typeof body.token === "string" ? body.token : "";
    const method = body.method;
    const signatureData = typeof body.signature_data === "string" ? body.signature_data : "";
    const acceptance = body.acceptance === true;
    const acceptanceVersion = "grayxon-sign-electronic-acceptance-v1";
    if (!/^[a-f0-9]{64}$/i.test(token)) return json({ error: "El enlace no es válido." }, 400);
    if (!["upload", "draw", "typed"].includes(method)) return json({ error: "Método de firma no válido." }, 400);
    if (!acceptance) return json({ error: "Debes aceptar expresamente el acuerdo de firma electrónica." }, 400);
    if (signatureData.length > 3_000_000) return json({ error: "La firma supera el tamaño permitido." }, 413);

    const url = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !serviceKey) return json({ error: "Servicio temporalmente no disponible." }, 503);
    const service = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const tokenHash = await sha256(new TextEncoder().encode(token));
    const { data: invitation, error: invitationError } = await service
      .from("gx_contract_signing_invitations")
      .select("id, contract_id, recipient_name, recipient_email, status, expires_at, email_verified_at, email_verification_expires_at")
      .eq("token_hash", tokenHash).maybeSingle();
    if (invitationError || !invitation || invitation.status !== "pending") {
      return json({ error: "La invitación ya no está disponible." }, 404);
    }

    const now = new Date();
    if (new Date(invitation.expires_at).getTime() <= now.getTime()) {
      await service.from("gx_contract_signing_invitations")
        .update({ status: "expired", updated_at: now.toISOString() }).eq("id", invitation.id);
      return json({ error: "La invitación venció. Solicita una nueva a Grayxon." }, 410);
    }
    if (!invitation.email_verified_at || !invitation.email_verification_expires_at ||
        new Date(invitation.email_verification_expires_at).getTime() <= now.getTime()) {
      return json({ error: "La verificación del correo venció. Debes verificarlo nuevamente." }, 403);
    }

    const { data: contract, error: contractError } = await service
      .from("gx_contracts")
      .select("contract_number, party_name, party_email, rendered_body, variables, status")
      .eq("id", invitation.contract_id).maybeSingle();
    if (contractError || !contract) return json({ error: "No se encontró el contrato." }, 404);
    if (String(contract.party_email).toLowerCase() !== String(invitation.recipient_email).toLowerCase() ||
        String(contract.party_name).trim() !== String(invitation.recipient_name).trim()) {
      return json({ error: "Los datos del contrato cambiaron. Solicita una nueva invitación." }, 409);
    }
    if (["signed", "cancelled"].includes(String(contract.status).toLowerCase())) {
      return json({ error: "El contrato ya no está disponible para firma." }, 409);
    }

    let signerName = invitation.recipient_name;
    let signerImage: { type: string; bytes: Uint8Array };
    if (method === "typed") {
      const typedName = typeof body.signer_name === "string" ? clean(body.signer_name.trim()) : "";
      if (typedName.length < 3 || typedName.length > 120) return json({ error: "Escribe tu nombre completo para firmar." }, 400);
      if (typedName.toLocaleLowerCase("es") !== invitation.recipient_name.trim().toLocaleLowerCase("es")) {
        return json({ error: "El nombre escrito debe coincidir con el nombre registrado en el contrato." }, 400);
      }
      signerName = typedName;
      // Typed signature is rendered directly into the final PDF with an italic handwritten-style font.
      signerImage = { type: "typed", bytes: new TextEncoder().encode(typedName) };
    } else {
      signerImage = decodeDataUrl(signatureData);
    }

    const contractText = clean(String(contract.rendered_body || ""));
    if (!contractText.trim()) return json({ error: "El contrato no contiene texto para generar el documento final." }, 422);
    const pdf = await PDFDocument.create();
    const font = await pdf.embedFont(StandardFonts.Helvetica);
    const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
    const italic = await pdf.embedFont(StandardFonts.HelveticaOblique);
    const pageWidth = 595.28, pageHeight = 841.89, margin = 54, lineHeight = 15;
    let page = pdf.addPage([pageWidth, pageHeight]);
    let y = pageHeight - margin;
    const addPage = () => { page = pdf.addPage([pageWidth, pageHeight]); y = pageHeight - margin; };
    const drawWrapped = (line: string, fontToUse = font, size = 10.5) => {
      const words = line.split(/\s+/);
      let current = "";
      for (const word of words) {
        const test = current ? current + " " + word : word;
        if (fontToUse.widthOfTextAtSize(test, size) > pageWidth - margin * 2 && current) {
          if (y < margin + lineHeight) addPage();
          page.drawText(current, { x: margin, y, size, font: fontToUse, color: rgb(0.12,0.13,0.15) });
          y -= lineHeight; current = word;
        } else current = test;
      }
      if (current) {
        if (y < margin + lineHeight) addPage();
        page.drawText(current, { x: margin, y, size, font: fontToUse, color: rgb(0.12,0.13,0.15) });
        y -= lineHeight;
      }
    };

    page.drawText("GRAYXON GROUP S.A.S.", { x: margin, y, size: 13, font: bold, color: rgb(0.12,0.13,0.15) });
    y -= 25;
    page.drawText(`Contrato ${String(contract.contract_number || "")}`, { x: margin, y, size: 10, font: bold, color: rgb(0.35,0.36,0.38) });
    y -= 28;

    const lines = contractText.split(/\r?\n/);
    const signatureLineIndexes = lines.reduce((indexes, line, index) => {
      if (/^\s*Firma:\s*/i.test(line)) indexes.push(index);
      return indexes;
    }, [] as number[]);
    const recipientSignatureLineIndex = signatureLineIndexes.length > 1
      ? signatureLineIndexes[signatureLineIndexes.length - 1]
      : signatureLineIndexes[0];
    let recipientSignatureAdded = false;
    for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
      const line = lines[lineIndex].trimEnd();
      if (lineIndex === recipientSignatureLineIndex && !recipientSignatureAdded) {
        drawWrapped(line || "Firma del contratista:", bold, 10);
        if (y < margin + 100) addPage();
        if (signerImage.type === "typed") {
          page.drawText(signerName, { x: margin, y: y - 24, size: 24, font: italic, color: rgb(0.12,0.13,0.15) });
        } else {
          const img = signerImage.type === "png" ? await pdf.embedPng(signerImage.bytes) : await pdf.embedJpg(signerImage.bytes);
          const dims = img.scale(Math.min(1, 210 / img.width, 62 / img.height));
          page.drawImage(img, { x: margin, y: y - dims.height - 6, width: dims.width, height: dims.height });
        }
        y -= 78;
        page.drawText(signerName, { x: margin, y, size: 9, font: bold, color: rgb(0.15,0.16,0.18) });
        y -= 13;
        page.drawText(`Correo verificado: ${invitation.recipient_email}`, { x: margin, y, size: 8, font, color: rgb(0.35,0.36,0.38) });
        y -= 20;
        recipientSignatureAdded = true;
        continue;
      }
      if (!line.trim()) { y -= 8; if (y < margin + lineHeight) addPage(); continue; }
      const heading = /^(PRIMERA|SEGUNDA|TERCERA|CUARTA|QUINTA|SEXTA|SÉPTIMA|OCTAVA|NOVENA|DÉCIMA)( —|$)/i.test(line.trim());
      drawWrapped(line, heading ? bold : font, heading ? 10.5 : 9.8);
    }

    if (!recipientSignatureAdded) {
      if (y < margin + 150) addPage();
      y -= 20;
      page.drawText("FIRMA DEL CONTRATISTA", { x: margin, y, size: 9, font: bold });
      y -= 18;
      if (signerImage.type === "typed") {
        page.drawText(signerName, { x: margin, y: y - 12, size: 24, font: italic });
      } else {
        const img = signerImage.type === "png" ? await pdf.embedPng(signerImage.bytes) : await pdf.embedJpg(signerImage.bytes);
        const dims = img.scale(Math.min(1, 210 / img.width, 62 / img.height));
        page.drawImage(img, { x: margin, y: y - dims.height - 6, width: dims.width, height: dims.height });
      }
      y -= 75;
      page.drawText(signerName, { x: margin, y, size: 9, font: bold });
    }

    const grayxonData = typeof contract.variables?.firma_grayxon === "string" ? contract.variables.firma_grayxon : "";
    const grayxonMatch = grayxonData.match(/^data:image\/(png|jpeg);base64,([A-Za-z0-9+/=]+)$/);
    if (grayxonMatch) {
      const raw = atob(grayxonMatch[2]);
      if (raw.length <= 2 * 1024 * 1024) {
        const bytes = Uint8Array.from(raw, (c) => c.charCodeAt(0));
        const img = grayxonMatch[1] === "png" ? await pdf.embedPng(bytes) : await pdf.embedJpg(bytes);
        const dims = img.scale(Math.min(1, 165 / img.width, 48 / img.height));
        if (y < margin + dims.height + 35) addPage();
        y -= 15;
        page.drawText("POR GRAYXON GROUP S.A.S.", { x: margin, y, size: 9, font: bold });
        y -= 8 + dims.height;
        page.drawImage(img, { x: margin, y, width: dims.width, height: dims.height });
        y -= 14;
        page.drawText("Representante legal", { x: margin, y, size: 8, font });
      }
    }

    const signedAt = now.toISOString();
    const verificationCode = `GX-${hex(crypto.getRandomValues(new Uint8Array(12))).toUpperCase()}`;
    const verificationUrl = `https://www.grayxongroup.com/contract-sign.html?verify=${verificationCode}`;
    const qrDataUrl = await QRCode.toDataURL(verificationUrl, {
      errorCorrectionLevel: "M", margin: 1, width: 180,
      color: { dark: "#111316", light: "#FFFFFF" },
    });
    const qrBytes = decodeDataUrl(qrDataUrl);
    const qrImage = await pdf.embedPng(qrBytes.bytes);
    if (y < margin + 105) addPage();
    y -= 12;
    page.drawText("VERIFICACIÓN DEL DOCUMENTO", { x: margin, y, size: 8, font: bold });
    y -= 92;
    page.drawImage(qrImage, { x: margin, y, width: 78, height: 78 });
    page.drawText("Escanea el código QR o ingresa el código de verificación en:", {
      x: margin + 92, y: y + 52, size: 7.5, font,
    });
    page.drawText(verificationCode, {
      x: margin + 92, y: y + 36, size: 9, font: bold,
    });
    page.drawText("grayxongroup.com/contract-sign.html?verify=", {
      x: margin + 92, y: y + 22, size: 6.5, font,
    });
    page.drawText(verificationCode, {
      x: margin + 92, y: y + 10, size: 6.5, font,
    });
    const pdfBytes = await pdf.save();
    const documentHash = await sha256(pdfBytes);
    const storagePath = `signed/${invitation.contract_id}/${crypto.randomUUID()}.pdf`;
    const { error: uploadError } = await service.storage.from("gx-contract-documents")
      .upload(storagePath, pdfBytes, { contentType: "application/pdf", upsert: false });
    if (uploadError) throw uploadError;

    const { error: docError } = await service.from("gx_contract_signed_documents").insert({
      contract_id: invitation.contract_id,
      invitation_id: invitation.id,
      storage_path: storagePath,
      sha256: documentHash,
      verification_code: verificationCode,
      signer_name: signerName,
      verified_email: invitation.recipient_email,
      signature_method: method,
      acceptance_version: acceptanceVersion,
      acceptance_text_sha256: await sha256(new TextEncoder().encode("Declaro que he revisado el contrato, que la firma incorporada corresponde a mi voluntad y que acepto utilizar este mecanismo de firma electrónica para manifestar mi consentimiento. Reconozco que este proceso constituye una firma electrónica propia de Grayxon Group y no una firma digital certificada por una entidad de certificación acreditada.")),
      accepted_at: signedAt,
      signed_at: signedAt,
    });
    if (docError) {
      await service.storage.from("gx-contract-documents").remove([storagePath]);
      if (docError.code === "23505") return json({ error: "Este contrato ya tiene un documento firmado." }, 409);
      throw docError;
    }

    const { error: invitationUpdateError } = await service.from("gx_contract_signing_invitations")
      .update({ status: "signed", consumed_at: signedAt, updated_at: signedAt })
      .eq("id", invitation.id).eq("status", "pending");
    if (invitationUpdateError) throw invitationUpdateError;

    const { error: contractUpdateError } = await service.from("gx_contracts")
      .update({ status: "signed", updated_at: signedAt }).eq("id", invitation.contract_id);
    if (contractUpdateError) throw contractUpdateError;

    await service.from("gx_contract_signing_events").insert({
      invitation_id: invitation.id, contract_id: invitation.contract_id,
      event_type: "signature_submitted", signer_name: signerName,
      verified_email: invitation.recipient_email, signature_method: method,
      ip_address: req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null,
      user_agent: req.headers.get("user-agent") || null,
      metadata: { sha256: documentHash },
    });
    await service.from("gx_contract_signing_events").insert({
      invitation_id: invitation.id, contract_id: invitation.contract_id,
      event_type: "acceptance_recorded", signer_name: signerName,
      verified_email: invitation.recipient_email, accepted_at: signedAt,
      metadata: { acceptance_version: acceptanceVersion },
    });
    await service.from("gx_contract_signing_events").insert({
      invitation_id: invitation.id, contract_id: invitation.contract_id,
      event_type: "document_finalized",
      metadata: { sha256: documentHash, verification_code: verificationCode, storage_path: storagePath },
    });

    return json({ ok: true, signed: true, verification_code: verificationCode, sha256: documentHash, signed_at: signedAt });
  } catch (error) {
    console.error("grayxon-sign-finalize:", error);
    return json({ error: "No fue posible finalizar la firma. Si el problema persiste, comunícate con Grayxon." }, 500);
  }
});
