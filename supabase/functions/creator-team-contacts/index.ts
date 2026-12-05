import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};
function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" } });
}
function normalizePhone(value: string | null | undefined, country?: string | null) {
  const raw = String(value || "").trim();
  const digits = raw.replace(/\D/g, "");
  if (!digits) return null;
  if (raw.startsWith("+")) return "+" + digits;
  if (country === "CO" && digits.length === 10) return "+57" + digits;
  if (digits.length >= 11) return "+" + digits;
  return null;
}
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "GET") return json({ error: "Método no permitido." }, 405);
  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (!token) return json({ error: "Sesión no válida." }, 401);
  const url = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  if (!url || !anonKey || !serviceKey) return json({ error: "Configuración incompleta." }, 500);
  const authClient = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: authData, error: authError } = await authClient.auth.getUser(token);
  const user = authData?.user;
  if (authError || !user) return json({ error: "Sesión no válida." }, 401);
  const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: creator, error: creatorError } = await db.from("profiles").select("id, role, active, manager_id, team_id").eq("id", user.id).maybeSingle();
  if (creatorError || !creator || creator.role !== "creator" || creator.active !== true) return json({ error: "Esta información está disponible únicamente para creadores activos." }, 403);
  let manager = null;
  if (creator.manager_id) {
    const { data: managerRow } = await db.from("managers").select("id, name, phone, user_id, active").eq("id", creator.manager_id).maybeSingle();
    if (managerRow && managerRow.active !== false) {
      let managerProfile = null;
      let managerDetails = null;
      if (managerRow.user_id) {
        const [{ data: profile }, { data: details }] = await Promise.all([
          db.from("profiles").select("full_name, username").eq("id", managerRow.user_id).maybeSingle(),
          db.from("profile_details").select("phone, avatar_url, country").eq("user_id", managerRow.user_id).maybeSingle(),
        ]);
        managerProfile = profile; managerDetails = details;
      }
      let teamName: string | null = null;
      if (creator.team_id) {
        const { data: team } = await db.from("teams").select("name").eq("id", creator.team_id).maybeSingle();
        teamName = team?.name || null;
      }
      manager = { name: managerProfile?.full_name || managerRow.name || managerProfile?.username || "Manager asignado", team_name: teamName, role: "Manager asignado", phone: normalizePhone(managerRow.phone || managerDetails?.phone, managerDetails?.country), avatar_url: managerDetails?.avatar_url || null };
    }
  }
  const { data: adminProfile } = await db.from("profiles").select("id, full_name, username").eq("role", "admin").eq("active", true).order("created_at", { ascending: true }).limit(1).maybeSingle();
  let admin = { name: adminProfile?.full_name || adminProfile?.username || "Administrador", role: "Administrador", phone: null as string | null, avatar_url: null as string | null };
  if (adminProfile?.id) {
    const { data: details } = await db.from("profile_details").select("phone, avatar_url, country").eq("user_id", adminProfile.id).maybeSingle();
    admin = { ...admin, phone: normalizePhone(details?.phone, details?.country), avatar_url: details?.avatar_url || null };
  }
  return json({ manager, admin, agency: { name: "GRAYXON GROUP", role: "Agencia TikTok LIVE", phone: "+57 312 628 3007", logo_url: "/assets/grayxon-logo.png" } });
});
