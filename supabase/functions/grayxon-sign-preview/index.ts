import { createClient } from "npm:@supabase/supabase-js@2";
import { PDFDocument, StandardFonts, rgb } from "npm:pdf-lib@1.17.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store, no-cache, must-revalidate, private", "Pragma": "no-cache", "X-Content-Type-Options": "nosniff" },
});
const toBase64 = (bytes: Uint8Array) => {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, Math.min(i + chunk, bytes.length)));
  }
  return btoa(binary);
};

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
      return json({ error: "Solo un administrador activo puede generar esta vista previa." }, 403);
    }

    const body = await req.json().catch(() => ({}));
    const contractId = typeof body.contract_id === "string" ? body.contract_id : "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(contractId)) {
      return json({ error: "Identificador de contrato no válido." }, 400);
    }
    const service = createClient<any>(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: contract, error: contractError } = await service
      .from("gx_contracts")
      .select("id, contract_number, party_name, party_document, party_email, rendered_body, status")
      .eq("id", contractId).maybeSingle();
    if (contractError || !contract) return json({ error: "No se encontró el contrato." }, 404);
    if (String(contract.status).toLowerCase() === "cancelled") {
      return json({ error: "No se puede previsualizar un contrato cancelado." }, 409);
    }
    const contractText = String(contract.rendered_body || "").replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, "");
    if (!contractText.trim()) return json({ error: "El contrato no contiene texto para generar la vista previa." }, 422);

    const pdf = await PDFDocument.create();
    pdf.setTitle(`Vista previa ${String(contract.contract_number || "")}`);
    pdf.setAuthor("Grayxon Group S.A.S.");
    pdf.setSubject("Vista previa del contrato antes de la firma");
    pdf.setCreator("Grayxon Sign");
    const font = await pdf.embedFont(StandardFonts.Helvetica);
    const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
    const pageWidth = 595.28, pageHeight = 841.89, margin = 54, lineHeight = 15;
    let brandLogo: any = null;
    try {
      const logoResponse = await fetch("https://www.grayxongroup.com/assets/grayxon-logo.png");
      if (logoResponse.ok) {
        const logoBytes = new Uint8Array(await logoResponse.arrayBuffer());
        if (logoBytes.length <= 2 * 1024 * 1024) brandLogo = await pdf.embedPng(logoBytes);
      }
    } catch (logoError) {
      console.warn("grayxon-sign-preview: corporate logo could not be embedded", logoError);
    }

    let adminSignatureImage: any = null;
    let adminSignature: any = null;
    const { data: adminRecord, error: adminError } = await service
      .from("gx_contract_admin_signatures")
      .select("signer_name, verified_email, storage_path")
      .eq("contract_id", contractId).maybeSingle();
    if (adminError) throw adminError;
    adminSignature = adminRecord;
    if (adminRecord?.storage_path) {
      const { data: signatureFile, error: signatureError } = await service.storage
        .from("gx-contract-documents").download(adminRecord.storage_path);
      if (signatureError || !signatureFile) throw signatureError || new Error("No fue posible recuperar la firma de Grayxon.");
      const signatureBytes = new Uint8Array(await signatureFile.arrayBuffer());
      if (signatureBytes.length > 2 * 1024 * 1024) return json({ error: "La firma administrativa supera el tamaño permitido." }, 422);
      adminSignatureImage = adminRecord.storage_path.toLowerCase().endsWith(".png")
        ? await pdf.embedPng(signatureBytes)
        : await pdf.embedJpg(signatureBytes);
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

    const lines = contractText.split(/\r?\n/);
    const signatureStartIndex = lines.findIndex((line) => line.trim() === "GRAYXON GROUP S.A.S.");
    if (signatureStartIndex < 0) return json({ error: "La plantilla no contiene el bloque de firmas de Grayxon." }, 422);
    const bodyLines = lines.slice(0, signatureStartIndex);
    for (let lineIndex = 0; lineIndex < bodyLines.length; lineIndex++) {
      const line = bodyLines[lineIndex].trimEnd();
      const value = line.trim();
      if (!value) { y -= 7; if (y < 68 + lineHeight) addPage(); continue; }
      if (lineIndex === 0 || lineIndex === 1) {
        const titleSize = lineIndex === 0 ? 13 : 10.5;
        const titleWidth = bold.widthOfTextAtSize(value, titleSize);
        if (y < 90) addPage();
        page.drawText(value, {
          x: Math.max(margin, (pageWidth - titleWidth) / 2),
          y, size: titleSize, font: bold, color: rgb(0.12,0.13,0.15),
        });
        y -= lineIndex === 0 ? 22 : 28;
        continue;
      }
      const heading = /^(PRIMERA|SEGUNDA|TERCERA|CUARTA|QUINTA|SEXTA|SÉPTIMA|OCTAVA|NOVENA|DÉCIMA)( —|$)/i.test(value) ||
        /^DÉCIMA (PRIMERA|SEGUNDA|TERCERA|CUARTA|QUINTA|SEXTA|SÉPTIMA|OCTAVA|NOVENA|DÉCIMA)( —|$)/i.test(value);
      if (heading) y -= 5;
      drawWrapped(value.startsWith("- ") ? "•  " + value.slice(2) : value, heading ? bold : font, heading ? 10 : 9.6);
    }

    const signatureLines = lines.slice(signatureStartIndex);
    const companyLineIndex = signatureLines.findIndex((line) => line.trim() === "GRAYXON GROUP S.A.S.");
    const contractorLineIndex = signatureLines.findIndex((line) => line.trim() === "EL CONTRATISTA");
    const detailAfter = (from: number, prefix: string) =>
      signatureLines.slice(from + 1).map((line) => line.trim()).find((line) => line.toLowerCase().startsWith(prefix.toLowerCase())) || "";
    const adminHeading = signatureLines[companyLineIndex]?.trim() || "GRAYXON GROUP S.A.S.";
    const contractorHeading = signatureLines[contractorLineIndex]?.trim() || "EL CONTRATISTA";
    const adminSigner = detailAfter(companyLineIndex, "Representante Legal:").replace(/^Representante Legal:\s*/i, "") || adminSignature?.signer_name || "Representante Legal";
    const contractorSigner = detailAfter(contractorLineIndex, "Nombre:").replace(/^Nombre:\s*/i, "") || contract.party_name;
    const contractorIdText = detailAfter(contractorLineIndex, "C.C.").replace(/^C.C.\s*/i, "") || String(contract.party_document || "");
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
    const drawSignatureColumn = (x: number, heading: string, signer: string, idLabel: string, email: string, image: any | null) => {
      page.drawText(heading, { x, y: headingY, size: 10, font: bold, color: rgb(0.12,0.13,0.15) });
      const signerSize = bold.widthOfTextAtSize(signer, 8.5) > colWidth
        ? Math.max(7, 8.5 * colWidth / bold.widthOfTextAtSize(signer, 8.5))
        : 8.5;
      page.drawText(signer, { x, y: signerY, size: signerSize, font: bold, color: rgb(0.15,0.16,0.18) });
      if (idLabel) page.drawText(idLabel, { x, y: idY, size: 8.5, font, color: rgb(0.2,0.21,0.23) });
      if (image) {
        const scale = Math.min((colWidth - 18) / image.width, 66 / image.height);
        const dims = image.scale(scale);
        page.drawImage(image, { x: x + (colWidth - dims.width) / 2, y: signatureLineY - dims.height * 0.48, width: dims.width, height: dims.height });
      }
      page.drawLine({ start: { x, y: signatureLineY }, end: { x: x + colWidth, y: signatureLineY }, thickness: 0.8, color: rgb(0.18,0.19,0.21) });
      page.drawText("Firma", { x, y: signatureLineY - 16, size: 8, font, color: rgb(0.25,0.26,0.28) });
      if (email) page.drawText(email, { x, y: signatureLineY - 31, size: 7.2, font, color: rgb(0.35,0.36,0.38) });
    };
    drawSignatureColumn(leftX, adminHeading, adminSigner, "C.C. 1.036.957.250", adminSignature?.verified_email || "", adminSignatureImage);
    drawSignatureColumn(rightX, contractorHeading, contractorSigner, contractorIdText ? "C.C. " + contractorIdText : "", contract.party_email || "", null);

    const pdfBytes = await pdf.save();
    if (pdfBytes.length > 8 * 1024 * 1024) return json({ error: "La vista previa supera el tamaño permitido." }, 413);
    return json({ ok: true, pdf_base64: toBase64(pdfBytes), pages: pdf.getPageCount() });
  } catch (error) {
    console.error("grayxon-sign-preview:", error);
    return json({ error: "No fue posible generar la vista previa real del contrato." }, 500);
  }
});
