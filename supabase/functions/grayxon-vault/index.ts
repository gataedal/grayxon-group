import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const OWNER_UID = "ca2264d6-e7fc-41bc-b757-cbcd9a237dc2";
const ITERATIONS = 210_000;
const encoder = new TextEncoder();
const decoder = new TextDecoder();

const allowedOrigins = new Set([
  "https://www.grayxongroup.com",
  "https://grayxongroup.com",
]);
const corsHeaders = (origin: string | null) => ({
  "Access-Control-Allow-Origin": origin && allowedOrigins.has(origin) ? origin : "https://www.grayxongroup.com",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
});

function json(body: unknown, status = 200, origin: string | null = null) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(origin), "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}
function b64(bytes: Uint8Array) {
  let binary = "";
  bytes.forEach((b) => binary += String.fromCharCode(b));
  return btoa(binary);
}
function fromB64(value: string) {
  return Uint8Array.from(atob(value), (c) => c.charCodeAt(0));
}
function constantTimeEqual(a: Uint8Array, b: Uint8Array) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}
async function derivePin(pin: string, salt: Uint8Array) {
  const material = await crypto.subtle.importKey("raw", encoder.encode(pin), "PBKDF2", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: ITERATIONS }, material, 256,
  ));
}
function getClients(token: string) {
  const url = Deno.env.get("SUPABASE_URL");
  const publishableKeys = Deno.env.get("SUPABASE_PUBLISHABLE_KEYS");
  const secretKeys = Deno.env.get("SUPABASE_SECRET_KEYS");
  const publishable = (publishableKeys ? JSON.parse(publishableKeys)["default"] : null) || Deno.env.get("SUPABASE_ANON_KEY");
  const secret = (secretKeys ? JSON.parse(secretKeys)["default"] : null) || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !publishable || !secret) throw new Error("Faltan variables internas de Supabase.");
  const authClient = createClient(url, publishable, { auth: { persistSession: false, autoRefreshToken: false }, global: { headers: { Authorization: `Bearer ${token}` } } });
  const admin = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
  return { authClient, admin };
}
async function getCryptoKey() {
  const raw = Deno.env.get("GRAYXON_VAULT_ENCRYPTION_KEY");
  if (!raw) throw new Error("Falta configurar la clave privada de cifrado del Vault.");
  const bytes = fromB64(raw);
  if (bytes.length !== 32) throw new Error("La clave de cifrado debe ser una clave base64 de 32 bytes.");
  return crypto.subtle.importKey("raw", bytes, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}
async function encryptPayload(value: unknown, key: CryptoKey) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, encoder.encode(JSON.stringify(value)));
  return { payload_ciphertext: b64(new Uint8Array(encrypted)), payload_iv: b64(iv) };
}
async function decryptPayload(ciphertext: string, iv: string, key: CryptoKey) {
  const clear = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB64(iv) }, key, fromB64(ciphertext));
  return JSON.parse(decoder.decode(clear));
}
function validatePayload(input: any, teamNames: string[]) {
  const allowed = ["Grayxon", "Managers", "Plataformas", "Finanzas", "Otros", ...teamNames];
  const value = {
    category: String(input?.category || ""),
    title: String(input?.title || "").trim(),
    username: String(input?.username || "").trim(),
    secret: String(input?.secret || ""),
    website: String(input?.website || "").trim(),
    notes: String(input?.notes || "").trim(),
  };
  if (!allowed.includes(value.category)) throw new Error("Selecciona una categoría válida.");
  if (!value.title || value.title.length > 120) throw new Error("El nombre es obligatorio y admite máximo 120 caracteres.");
  if (value.username.length > 240 || value.secret.length > 4000 || value.website.length > 500 || value.notes.length > 3000) {
    throw new Error("Uno de los campos supera el tamaño permitido.");
  }
  return value;
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(origin) });
  if (req.method !== "POST") return json({ error: "Método no permitido." }, 405, origin);
  if (origin && !allowedOrigins.has(origin)) return json({ error: "Origen no autorizado." }, 403, origin);

  try {
    const authHeader = req.headers.get("authorization") || "";
    const token = authHeader.replace(/^Bearer\s+/i, "");
    if (!token || token === authHeader) return json({ error: "Inicia sesión nuevamente." }, 401, origin);

    const { authClient, admin } = getClients(token);
    const { data: authData, error: authError } = await authClient.auth.getUser(token);
    if (authError || authData?.user?.id !== OWNER_UID) return json({ error: "No autorizado para Grayxon Vault." }, 403, origin);

    const body = await req.json();
    const action = String(body?.action || "");
    const configTable = admin.from("gx_vault_config");

    if (action === "status") {
      const { data, error } = await configTable.select("id").eq("id", "singleton").maybeSingle();
      if (error) throw error;
      return json({ initialized: !!data }, 200, origin);
    }

    const encryptionKey = await getCryptoKey();
    const { data: config, error: configError } = await configTable.select("*").eq("id", "singleton").maybeSingle();
    if (configError) throw configError;

    if (action === "setup") {
      if (config) return json({ error: "El PIN ya fue configurado. Usa la opción de desbloqueo." }, 409, origin);
      const pin = String(body?.pin || "");
      if (!/^\d{6,12}$/.test(pin)) return json({ error: "El PIN debe tener entre 6 y 12 dígitos." }, 400, origin);
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const hash = await derivePin(pin, salt);
      const { error } = await configTable.insert({
        id: "singleton", pin_salt: b64(salt), pin_hash: b64(hash), failed_attempts: 0,
      });
      if (error) throw error;
      return json({ success: true }, 200, origin);
    }

    if (!config) return json({ setup_required: true }, 409, origin);
    if (config.locked_until && new Date(config.locked_until).getTime() > Date.now()) {
      return json({ error: "Vault bloqueado temporalmente por varios intentos. Intenta más tarde." }, 423, origin);
    }
    const pin = String(body?.pin || "");
    if (!/^\d{6,12}$/.test(pin)) return json({ error: "PIN inválido." }, 400, origin);
    const actual = await derivePin(pin, fromB64(config.pin_salt));
    const expected = fromB64(config.pin_hash);
    if (!constantTimeEqual(actual, expected)) {
      const lockUntil = new Date(Date.now() + 15 * 60_000).toISOString();
      const { data: attempts, error: attemptError } = await admin.rpc(
        "gx_vault_record_failed_pin",
        { p_locked_until: lockUntil },
      );
      if (attemptError) throw attemptError;
      const locked = Number(attempts || 0) >= 5;
      return json({ error: locked ? "Demasiados intentos. Vault bloqueado durante 15 minutos." : "PIN incorrecto." }, 401, origin);
    }
    await configTable.update({ failed_attempts: 0, locked_until: null }).eq("id", "singleton");

    if (action === "change_pin") {
      const newPin = String(body?.new_pin || "");
      if (!/^\d{6,12}$/.test(newPin)) return json({ error: "El nuevo PIN debe tener entre 6 y 12 dígitos." }, 400, origin);
      if (newPin === pin) return json({ error: "El nuevo PIN debe ser diferente al actual." }, 400, origin);
      const newSalt = crypto.getRandomValues(new Uint8Array(16));
      const newHash = await derivePin(newPin, newSalt);
      const { error } = await configTable.update({
        pin_salt: b64(newSalt),
        pin_hash: b64(newHash),
        failed_attempts: 0,
        locked_until: null,
      }).eq("id", "singleton");
      if (error) throw error;
      return json({ success: true }, 200, origin);
    }

    if (action === "team_list") {
      const { data, error } = await admin.from("gx_vault_teams").select("id,name,created_at").eq("owner_uid", OWNER_UID).order("name", { ascending: true });
      if (error) throw error;
      return json({ teams: data || [] }, 200, origin);
    }

    if (action === "team_create") {
      const name = String(body?.name || "").trim();
      if (name.length < 2 || name.length > 40) return json({ error: "El nombre del equipo debe tener entre 2 y 40 caracteres." }, 400, origin);
      if (["Grayxon", "Plataformas", "Finanzas", "Otros"].some(v => v.toLowerCase() === name.toLowerCase())) {
        return json({ error: "Ese nombre está reservado para una categoría principal." }, 409, origin);
      }
      const { data, error } = await admin.from("gx_vault_teams").insert({ owner_uid: OWNER_UID, name }).select("id,name,created_at").single();
      if (error?.code === "23505") return json({ error: "Ya existe un equipo con ese nombre." }, 409, origin);
      if (error) throw error;
      return json({ success: true, team: data }, 200, origin);
    }

    if (action === "team_rename") {
      const id = String(body?.id || "");
      const name = String(body?.name || "").trim();
      if (!/^[0-9a-f-]{36}$/i.test(id) || name.length < 2 || name.length > 40) return json({ error: "Datos de equipo inválidos." }, 400, origin);
      if (["Grayxon", "Plataformas", "Finanzas", "Otros"].some(v => v.toLowerCase() === name.toLowerCase())) {
        return json({ error: "Ese nombre está reservado para una categoría principal." }, 409, origin);
      }
      const { data, error } = await admin.from("gx_vault_teams").update({ name }).eq("id", id).eq("owner_uid", OWNER_UID).select("id,name").maybeSingle();
      if (error?.code === "23505") return json({ error: "Ya existe un equipo con ese nombre." }, 409, origin);
      if (error) throw error;
      if (!data) return json({ error: "El equipo ya no existe." }, 404, origin);
      const { data: rows, error: rowsError } = await admin.from("gx_vault_items").select("id,payload_ciphertext,payload_iv").eq("owner_uid", OWNER_UID);
      if (rowsError) throw rowsError;
      for (const row of rows || []) {
        const payload = await decryptPayload(row.payload_ciphertext, row.payload_iv, encryptionKey);
        if (payload.category === String(body?.old_name || "")) {
          const encrypted = await encryptPayload({ ...payload, category: name }, encryptionKey);
          const { error: updateError } = await admin.from("gx_vault_items").update({ ...encrypted, updated_at: new Date().toISOString() }).eq("id", row.id).eq("owner_uid", OWNER_UID);
          if (updateError) throw updateError;
        }
      }
      return json({ success: true, team: data }, 200, origin);
    }

    if (action === "team_delete") {
      const id = String(body?.id || "");
      if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: "Identificador de equipo inválido." }, 400, origin);
      const { data: team, error: teamError } = await admin.from("gx_vault_teams").select("id,name").eq("id", id).eq("owner_uid", OWNER_UID).maybeSingle();
      if (teamError) throw teamError;
      if (!team) return json({ error: "El equipo ya no existe." }, 404, origin);
      const { data: rows, error: rowsError } = await admin.from("gx_vault_items").select("id,payload_ciphertext,payload_iv").eq("owner_uid", OWNER_UID);
      if (rowsError) throw rowsError;
      for (const row of rows || []) {
        const payload = await decryptPayload(row.payload_ciphertext, row.payload_iv, encryptionKey);
        if (payload.category === team.name) return json({ error: "Este equipo todavía tiene accesos. Reasígnalos o elimínalos antes de borrar el equipo." }, 409, origin);
      }
      const { error } = await admin.from("gx_vault_teams").delete().eq("id", id).eq("owner_uid", OWNER_UID);
      if (error) throw error;
      return json({ success: true }, 200, origin);
    }

    if (action === "list") {
      const { data, error } = await admin.from("gx_vault_items").select("id,payload_ciphertext,payload_iv,created_at,updated_at").eq("owner_uid", OWNER_UID).order("updated_at", { ascending: false });
      if (error) throw error;
      const items = await Promise.all((data || []).map(async (row) => ({
        id: row.id,
        created_at: row.created_at,
        updated_at: row.updated_at,
        ...await decryptPayload(row.payload_ciphertext, row.payload_iv, encryptionKey),
      })));
      return json({ items }, 200, origin);
    }

    if (action === "save") {
      const { data: teams, error: teamsError } = await admin.from("gx_vault_teams").select("name").eq("owner_uid", OWNER_UID);
      if (teamsError) throw teamsError;
      const payload = validatePayload(body?.item, (teams || []).map((t: any) => t.name));
      const encrypted = await encryptPayload(payload, encryptionKey);
      const id = String(body?.id || "");
      if (id) {
        const { data, error } = await admin.from("gx_vault_items").update({ ...encrypted, updated_at: new Date().toISOString() }).eq("id", id).eq("owner_uid", OWNER_UID).select("id").maybeSingle();
        if (error) throw error;
        if (!data) return json({ error: "El acceso ya no existe." }, 404, origin);
        return json({ success: true, id }, 200, origin);
      }
      const { data, error } = await admin.from("gx_vault_items").insert({ owner_uid: OWNER_UID, ...encrypted }).select("id").single();
      if (error) throw error;
      return json({ success: true, id: data.id }, 200, origin);
    }

    if (action === "delete") {
      const id = String(body?.id || "");
      if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: "Identificador inválido." }, 400, origin);
      const { data, error } = await admin.from("gx_vault_items").delete().eq("id", id).eq("owner_uid", OWNER_UID).select("id").maybeSingle();
      if (error) throw error;
      if (!data) return json({ error: "El acceso ya no existe." }, 404, origin);
      return json({ success: true }, 200, origin);
    }

    return json({ error: "Acción no reconocida." }, 400, origin);
  } catch (error) {
    console.error("grayxon-vault error", error instanceof Error ? error.message : "unknown");
    return json({ error: error instanceof Error ? error.message : "Error interno del Vault." }, 500, origin);
  }
});
