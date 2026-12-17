import { createClient } from "npm:@supabase/supabase-js@2";
import { PDFDocument, StandardFonts, rgb } from "npm:pdf-lib@1.17.1";
import QRCode from "npm:qrcode@1.5.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store, no-cache, must-revalidate, private", "Pragma": "no-cache", "X-Content-Type-Options": "nosniff" },
});
const sha256 = async (bytes: Uint8Array) => {
  const digest = await crypto.subtle.digest("SHA-256", bytes.slice().buffer as ArrayBuffer);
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
    const service = createClient<any>(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const tokenHash = await sha256(new TextEncoder().encode(token));
    const { data: invitation, error: invitationError } = await service
      .from("gx_contract_signing_invitations")
      .select("id, contract_id, recipient_name, recipient_email, contract_snapshot, status, expires_at, email_verified_at, email_verification_expires_at")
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

    const { data: currentContract, error: contractError } = await service
      .from("gx_contracts")
      .select("party_name, party_email, status")
      .eq("id", invitation.contract_id).maybeSingle();
    if (contractError || !currentContract) return json({ error: "No se encontró el contrato." }, 404);
    const contract = invitation.contract_snapshot;
    if (!contract || typeof contract.rendered_body !== "string" ||
        String(contract.party_email).toLowerCase() !== String(invitation.recipient_email).toLowerCase() ||
        String(contract.party_name).trim() !== String(invitation.recipient_name).trim() ||
        String(currentContract.party_email).toLowerCase() !== String(invitation.recipient_email).toLowerCase() ||
        String(currentContract.party_name).trim() !== String(invitation.recipient_name).trim()) {
      return json({ error: "Los datos del contrato cambiaron. Solicita una nueva invitación." }, 409);
    }
    if (["signed", "cancelled"].includes(String(currentContract.status).toLowerCase())) {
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
      // The typed name is rendered in an italic standard font; it is not a drawn signature.
      signerImage = { type: "typed", bytes: new TextEncoder().encode(typedName) };
    } else {
      signerImage = decodeDataUrl(signatureData);
    }

    const acceptanceText = "Declaro que he revisado el contrato, que la firma incorporada corresponde a mi voluntad y que acepto utilizar este mecanismo de firma electrónica para manifestar mi consentimiento. Reconozco que este proceso constituye una firma electrónica propia de Grayxon Group y no una firma digital certificada por una entidad de certificación acreditada.";
    const contractText = clean(String(contract.rendered_body || ""));
    if (!contractText.trim()) return json({ error: "El contrato no contiene texto para generar el documento final." }, 422);
    const signedAt = now.toISOString();
    const pdf = await PDFDocument.create();
    pdf.setTitle(`Contrato firmado ${String(contract.contract_number || "")}`);
    pdf.setAuthor("Grayxon Group S.A.S.");
    pdf.setSubject("Documento contractual firmado electrónicamente");
    pdf.setCreator("Grayxon Sign");
    const font = await pdf.embedFont(StandardFonts.Helvetica);
    const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
    const italic = await pdf.embedFont(StandardFonts.HelveticaOblique);
    const pageWidth = 595.28, pageHeight = 841.89, margin = 54, lineHeight = 15;
    let brandLogo: any = null;
    try {
      const logoResponse = await fetch("https://www.grayxongroup.com/assets/grayxon-logo.png");
      if (logoResponse.ok) {
        const logoBytes = new Uint8Array(await logoResponse.arrayBuffer());
        if (logoBytes.length <= 2 * 1024 * 1024) brandLogo = await pdf.embedPng(logoBytes);
      }
    } catch (logoError) {
      console.warn("grayxon-sign-finalize: corporate logo could not be embedded", logoError);
    }
    let pageNumber = 0;
    let page = pdf.addPage([pageWidth, pageHeight]);
    let y = pageHeight - 128;
    const drawPageChrome = (target: typeof page) => {
      target.drawRectangle({ x: 0, y: pageHeight - 88, width: pageWidth, height: 88, color: rgb(0.055,0.06,0.07) });
      target.drawRectangle({ x: 0, y: pageHeight - 92, width: pageWidth, height: 4, color: rgb(0.89,0.70,0.31) });
      if (brandLogo) {
        const dims = brandLogo.scale(Math.min(1, 230 / brandLogo.width, 54 / brandLogo.height));
        target.drawImage(brandLogo, { x: margin, y: pageHeight - 72 - dims.height / 2, width: dims.width, height: dims.height });
      } else {
        target.drawText("GRAYXON GROUP S.A.S.", { x: margin, y: pageHeight - 53, size: 16, font: bold, color: rgb(0.96,0.96,0.95) });
      }
      target.drawText("NIT 901.941.999-8", { x: pageWidth - margin - 112, y: pageHeight - 53, size: 9, font, color: rgb(0.92,0.92,0.92) });
      target.drawRectangle({ x: 0, y: 48, width: pageWidth, height: 3, color: rgb(0.89,0.70,0.31) });
      target.drawRectangle({ x: 0, y: 0, width: pageWidth, height: 48, color: rgb(0.055,0.06,0.07) });
      target.drawText("gerencia@grayxongroup.com  |  301 749 9132", { x: margin, y: 19, size: 8, font, color: rgb(0.93,0.93,0.93) });
      target.drawText("GRAYXON SIGN  ·  " + String(pageNumber), { x: pageWidth - margin - 94, y: 19, size: 8, font, color: rgb(0.83,0.68,0.39) });
    };
    pageNumber = 1;
    drawPageChrome(page);
    const addPage = () => {
      page = pdf.addPage([pageWidth, pageHeight]);
      pageNumber++;
      drawPageChrome(page);
      y = pageHeight - 128;
    };
    const drawWrapped = (line: string, fontToUse = font, size = 10.5) => {
      const words = line.split(/\s+/);
      let current = "";
      for (const word of words) {
        const test = current ? current + " " + word : word;
        if (fontToUse.widthOfTextAtSize(test, size) > pageWidth - margin * 2 && current) {
          if (y < 68 + lineHeight) addPage();
          page.drawText(current, { x: margin, y, size, font: fontToUse, color: rgb(0.12,0.13,0.15) });
          y -= lineHeight; current = word;
        } else current = test;
      }
      if (current) {
        if (y < 68 + lineHeight) addPage();
        page.drawText(current, { x: margin, y, size, font: fontToUse, color: rgb(0.12,0.13,0.15) });
        y -= lineHeight;
      }
    };

    const { data: adminSignature, error: adminSignatureError } = await service
      .from("gx_contract_admin_signatures")
      .select("signer_name, verified_email, storage_path, signature_sha256, signature_method, accepted_at, otp_verified_at")
      .eq("contract_id", invitation.contract_id).maybeSingle();
    if (adminSignatureError || !adminSignature) return json({ error: "El contrato no tiene una firma administrativa verificada." }, 422);
    const { data: adminSignatureFile, error: adminSignatureDownloadError } = await service.storage
      .from("gx-contract-documents").download(adminSignature.storage_path);
    if (adminSignatureDownloadError || !adminSignatureFile) throw adminSignatureDownloadError || new Error("No fue posible recuperar la firma administrativa.");
    const adminSignatureBytes = new Uint8Array(await adminSignatureFile.arrayBuffer());
    if (adminSignatureBytes.length > 2 * 1024 * 1024) return json({ error: "La firma administrativa supera el tamaño permitido." }, 422);
    const adminSignatureImage = adminSignature.storage_path.toLowerCase().endsWith(".png")
      ? await pdf.embedPng(adminSignatureBytes)
      : await pdf.embedJpg(adminSignatureBytes);

    // El bloque de firmas no se intercala con el texto corrido del contrato.
    // Se reserva una página independiente con dos columnas fijas para evitar
    // que una firma quede separada de su rótulo o salte a otra página.
    const lines = contractText.split(/\r?\n/);
    const signatureStartIndex = lines.findIndex((line) => line.trim() === "GRAYXON GROUP S.A.S.");
    if (signatureStartIndex < 0) {
      return json({ error: "La plantilla no contiene el bloque de firmas de Grayxon." }, 422);
    }
    const bodyLines = lines.slice(0, signatureStartIndex);
    for (let lineIndex = 0; lineIndex < bodyLines.length; lineIndex++) {
      const line = bodyLines[lineIndex].trimEnd();
      const value = line.trim();
      if (!value) { y -= 7; if (y < 68 + lineHeight) addPage(); continue; }
      if (lineIndex === 0 || lineIndex === 1) {
        const titleFont = bold;
        const titleSize = lineIndex === 0 ? 13 : 10.5;
        const titleWidth = titleFont.widthOfTextAtSize(value, titleSize);
        if (y < 90) addPage();
        page.drawText(value, {
          x: Math.max(margin, (pageWidth - titleWidth) / 2),
          y, size: titleSize, font: titleFont, color: rgb(0.12,0.13,0.15),
        });
        y -= lineIndex === 0 ? 22 : 28;
        continue;
      }
      const heading = /^(PRIMERA|SEGUNDA|TERCERA|CUARTA|QUINTA|SEXTA|SÉPTIMA|OCTAVA|NOVENA|DÉCIMA)( —|$)/i.test(value) ||
        /^DÉCIMA (PRIMERA|SEGUNDA|TERCERA|CUARTA|QUINTA|SEXTA|SÉPTIMA|OCTAVA|NOVENA|DÉCIMA)( —|$)/i.test(value);
      if (heading) y -= 5;
      drawWrapped(value.startsWith("- ") ? "•  " + value.slice(2) : value, heading ? bold : font, heading ? 10 : 9.6);
    }

    // Firmas en los espacios reservados al final del contrato.
    // Se mantienen en la misma página siempre que exista espacio suficiente;
    // si no, el bloque completo pasa a la siguiente página.
    const signatureLines = lines.slice(signatureStartIndex);
    const companyLineIndex = signatureLines.findIndex((line) => line.trim() === "GRAYXON GROUP S.A.S.");
    const contractorLineIndex = signatureLines.findIndex((line) => line.trim() === "EL CONTRATISTA");
    const detailAfter = (from: number, prefix: string) =>
      signatureLines.slice(from + 1).map((line) => line.trim()).find((line) => line.toLowerCase().startsWith(prefix.toLowerCase())) || "";
    const adminHeading = signatureLines[companyLineIndex]?.trim() || "GRAYXON GROUP S.A.S.";
    const contractorHeading = signatureLines[contractorLineIndex]?.trim() || "EL CONTRATISTA";
    const adminSigner = detailAfter(companyLineIndex, "Representante Legal:").replace(/^Representante Legal:\s*/i, "") || adminSignature.signer_name;
    const contractorSigner = detailAfter(contractorLineIndex, "Nombre:").replace(/^Nombre:\s*/i, "") || signerName;
    // Prefer the document label and value already rendered in the selected contract template.
    // This preserves country-specific labels (for example, DNI in Argentina) without
    // changing the template, contract body, or the administrator's Colombian C.C.
    const contractorDocumentLine = detailAfter(contractorLineIndex, "Documento:");
    const contractorDocumentValue = contractorDocumentLine.replace(/^Documento:\s*/i, "").trim();
    const legacyContractorIdLine = detailAfter(contractorLineIndex, "C.C.");
    const legacyContractorIdValue = legacyContractorIdLine.replace(/^C.C.\s*/i, "").trim();
    const contractorIdLabel = contractorDocumentValue
      ? contractorDocumentValue
      : legacyContractorIdValue
        ? "C.C. " + legacyContractorIdValue
        : String(contract.variables?.DOCUMENTO || "").trim()
          ? "C.C. " + String(contract.variables.DOCUMENTO).trim()
          : "";
    const colGap = 28;
    const colWidth = (pageWidth - margin * 2 - colGap) / 2;
    const leftX = margin;
    const rightX = margin + colWidth + colGap;
    const signatureBlockHeight = 132;
    if (y < 68 + signatureBlockHeight) addPage();
    y -= 10;
    const headingY = y;
    const signerY = headingY - 20;
    const idY = signerY - 15;
    const signatureLineY = idY - 72;
    const drawSignatureColumn = (
      x: number,
      heading: string,
      signer: string,
      idLabel: string,
      email: string,
      image: any | null,
      typed = false,
    ) => {
      page.drawText(heading, { x, y: headingY, size: 10, font: bold, color: rgb(0.12,0.13,0.15) });
      const signerSize = bold.widthOfTextAtSize(signer, 8.5) > colWidth
        ? Math.max(7, 8.5 * colWidth / bold.widthOfTextAtSize(signer, 8.5))
        : 8.5;
      page.drawText(signer, { x, y: signerY, size: signerSize, font: bold, color: rgb(0.15,0.16,0.18) });
      if (idLabel) page.drawText(idLabel, { x, y: idY, size: 8.5, font, color: rgb(0.2,0.21,0.23) });
      // La imagen recortada se dimensiona para ocupar el espacio de firma.
      // La línea se pinta al final para que siga visible atravesando la firma.
      if (image && !typed) {
        const scale = Math.min((colWidth - 18) / image.width, 66 / image.height);
        const dims = image.scale(scale);
        page.drawImage(image, {
          x: x + (colWidth - dims.width) / 2,
          y: signatureLineY - dims.height * 0.48,
          width: dims.width,
          height: dims.height,
        });
      } else if (typed) {
        const typedSize = Math.min(18, Math.max(12, colWidth / Math.max(signer.length * 0.48, 1)));
        page.drawText(signer, { x: x + 8, y: signatureLineY - 2, size: typedSize, font: italic, color: rgb(0.12,0.13,0.15) });
      }
      page.drawLine({
        start: { x, y: signatureLineY },
        end: { x: x + colWidth, y: signatureLineY },
        thickness: 0.8,
        color: rgb(0.18,0.19,0.21),
      });
      page.drawText("Firma", { x, y: signatureLineY - 16, size: 8, font, color: rgb(0.25,0.26,0.28) });
      page.drawText(email, { x, y: signatureLineY - 31, size: 7.2, font, color: rgb(0.35,0.36,0.38) });
    };
    const contractorSignatureImage = signerImage.type === "typed"
      ? null
      : await (signerImage.type === "png" ? pdf.embedPng(signerImage.bytes) : pdf.embedJpg(signerImage.bytes));
    drawSignatureColumn(
      leftX, adminHeading, adminSigner, "C.C. 1.036.957.250",
      adminSignature.verified_email, adminSignatureImage,
    );
    drawSignatureColumn(
      rightX, contractorHeading, contractorSigner,
      contractorIdLabel,
      invitation.recipient_email, contractorSignatureImage, signerImage.type === "typed",
    );
    y = signatureLineY - 48;

    // La evidencia y el QR comienzan en una hoja nueva, separados del contrato.
    addPage();
    if (y < 255) addPage();
    y -= 12;
    drawWrapped("CONSTANCIA DE FIRMA ELECTRÓNICA", bold, 9.5);
    drawWrapped(`Fecha y hora de firma: ${new Date(signedAt).toLocaleString("es-CO", { timeZone: "America/Bogota" })} (hora de Colombia)`, font, 8.5);
    drawWrapped(`Correo del contratista verificado mediante código de un solo uso: ${invitation.recipient_email}`, font, 8.5);
    drawWrapped(`Representante legal: ${adminSignature.signer_name} · correo verificado: ${adminSignature.verified_email}`, font, 8.5);
    drawWrapped(`Firma administrativa verificada: ${new Date(adminSignature.otp_verified_at).toLocaleString("es-CO", { timeZone: "America/Bogota" })} (hora de Colombia)`, font, 8.5);
    drawWrapped(`Verificación de correo realizada: ${new Date(invitation.email_verified_at).toLocaleString("es-CO", { timeZone: "America/Bogota" })} (hora de Colombia)`, font, 8.5);
    const methodLabel = method === "draw" ? "Firma dibujada" : method === "upload" ? "Imagen de firma cargada" : "Nombre escrito";
    drawWrapped(`Método de incorporación de firma: ${methodLabel}`, font, 8.5);
    drawWrapped("Aceptación expresa del firmante:", bold, 8.5);
    drawWrapped(acceptanceText, font, 8);
    const verificationCode = `GX-${hex(crypto.getRandomValues(new Uint8Array(12))).toUpperCase()}`;
    const verificationUrl = `https://www.grayxongroup.com/contract-sign.html?verify=${verificationCode}`;
    const qrDataUrl = await QRCode.toDataURL(verificationUrl, {
      errorCorrectionLevel: "M", margin: 1, width: 180,
      color: { dark: "#111316", light: "#FFFFFF" },
    });
    const qrBytes = decodeDataUrl(qrDataUrl);
    const qrImage = await pdf.embedPng(qrBytes.bytes);
    if (y < 170) addPage();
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
    page.drawText(`https://www.grayxongroup.com/contract-sign.html?verify=${verificationCode}`, {
      x: margin + 92, y: y + 10, size: 6.5, font,
    });
    const pdfBytes = await pdf.save();
    const documentHash = await sha256(pdfBytes);
    const storagePath = `signed/${invitation.contract_id}/${crypto.randomUUID()}.pdf`;
    const { error: uploadError } = await service.storage.from("gx-contract-documents")
      .upload(storagePath, pdfBytes, { contentType: "application/pdf", upsert: false });
    if (uploadError) throw uploadError;

    const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null;
    const rawIp = req.headers.get("cf-connecting-ip") || forwarded;
    const ipAddress = safeIp(rawIp);
    const userAgent = (req.headers.get("user-agent") || "").slice(0, 1000) || null;
    const { data: committed, error: commitError } = await service.rpc("gx_commit_signed_contract", {
      p_contract_id: invitation.contract_id,
      p_invitation_id: invitation.id,
      p_storage_path: storagePath,
      p_sha256: documentHash,
      p_verification_code: verificationCode,
      p_signer_name: signerName,
      p_verified_email: invitation.recipient_email,
      p_signature_method: method,
      p_acceptance_version: acceptanceVersion,
      p_acceptance_text_sha256: await sha256(new TextEncoder().encode(acceptanceText)),
      p_signed_at: signedAt,
      p_ip_address: ipAddress,
      p_user_agent: userAgent,
    });
    if (commitError) {
      // A transport error can happen after Postgres committed the transaction.
      // Check the durable record before deleting the uploaded PDF.
      const { data: committedDocument, error: confirmationError } = await service
        .from("gx_contract_signed_documents")
        .select("id, sha256, verification_code, signed_at")
        .eq("invitation_id", invitation.id)
        .maybeSingle();
      if (confirmationError) {
        console.error("grayxon-sign-finalize: commit confirmation failed", confirmationError);
        return json({ error: "La firma quedó pendiente de confirmación. Conservamos el documento para evitar perder el registro; contacta a Grayxon antes de volver a firmar." }, 503);
      }
      if (committedDocument && committedDocument.sha256 === documentHash) {
        return json({
          ok: true,
          signed: true,
          verification_code: committedDocument.verification_code,
          sha256: committedDocument.sha256,
          signed_at: committedDocument.signed_at,
        });
      }
      await service.storage.from("gx-contract-documents").remove([storagePath]);
      throw commitError;
    }
    if (committed !== true) {
      await service.storage.from("gx-contract-documents").remove([storagePath]);
      return json({ error: "La invitación ya fue utilizada o venció. No se registró otra firma." }, 409);
    }

    return json({ ok: true, signed: true, verification_code: verificationCode, sha256: documentHash, signed_at: signedAt });
  } catch (error) {
    console.error("grayxon-sign-finalize:", error);
    return json({ error: "No fue posible finalizar la firma. Si el problema persiste, comunícate con Grayxon." }, 500);
  }
});
