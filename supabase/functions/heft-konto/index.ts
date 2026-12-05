// Konto anlegen (nur Benutzername + Passwort) und eigenes Konto löschen.
import { createClient } from "jsr:@supabase/supabase-js@2";

const MAILDOMAIN = "heft.lemafn.github.io"; // Pseudo-Adresse, empfängt keine Post
const JE_STUNDE_UND_ADRESSE = 40; // eine Klasse teilt sich oft eine Adresse
const JE_TAG_GESAMT = 200;

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const antwort = (daten: unknown, status = 200) =>
  new Response(JSON.stringify(daten), { status, headers: { ...cors, "Content-Type": "application/json" } });
const fehler = (text: string, status = 400) => antwort({ fehler: text }, status);

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function hash(text: string) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(d), (b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return antwort({ ok: true });

  let koerper: { aktion?: string; name?: unknown; passwort?: unknown };
  try {
    koerper = await req.json();
  } catch {
    return fehler("Ungültige Anfrage.");
  }

  if (koerper?.aktion === "loeschen") {
    const token = (req.headers.get("authorization") ?? "").replace(/^Bearer /i, "");
    const { data, error } = await admin.auth.getUser(token);
    if (error || !data.user) return fehler("Bitte neu anmelden.", 401);
    const weg = await admin.auth.admin.deleteUser(data.user.id); // Heftseiten werden mitgelöscht
    return weg.error ? fehler("Konto konnte nicht gelöscht werden.", 500) : antwort({ ok: true });
  }

  if (koerper?.aktion !== "registrieren") return fehler("Unbekannte Aktion.");
  const { name, passwort } = koerper;
  if (typeof name !== "string" || !/^[a-z0-9_.-]{3,20}$/.test(name) || name.startsWith(".") || name.endsWith(".") || name.includes("..")) {
    return fehler("Benutzername: 3 bis 20 Zeichen, nur a–z, 0–9, Punkt, Strich, Unterstrich.");
  }
  if (typeof passwort !== "string" || passwort.length < 8 || passwort.length > 72) {
    return fehler("Das Passwort braucht 8 bis 72 Zeichen.");
  }

  const ip = req.headers.get("cf-connecting-ip") ?? (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim();
  const ipHash = await hash(ip + Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"));
  const vorStunde = new Date(Date.now() - 3600_000).toISOString();
  const vorTag = new Date(Date.now() - 86400_000).toISOString();
  await admin.from("heft_registrierungen").delete().lt("zeit", vorTag);
  const eigene = await admin.from("heft_registrierungen").select("id", { count: "exact", head: true })
    .eq("ip_hash", ipHash).gte("zeit", vorStunde);
  const alle = await admin.from("heft_registrierungen").select("id", { count: "exact", head: true });
  if (eigene.error || alle.error) return fehler("Registrierung gerade nicht möglich.", 500);
  if ((eigene.count ?? 0) >= JE_STUNDE_UND_ADRESSE || (alle.count ?? 0) >= JE_TAG_GESAMT) {
    return fehler("Zu viele neue Konten. Bitte später noch einmal versuchen.", 429);
  }
  await admin.from("heft_registrierungen").insert({ ip_hash: ipHash });

  const neu = await admin.auth.admin.createUser({
    email: `${name}@${MAILDOMAIN}`,
    password: passwort,
    email_confirm: true,
  });
  if (neu.error) {
    if (neu.error.code === "email_exists") return fehler("Diesen Benutzernamen gibt es schon.", 409);
    if (neu.error.code === "weak_password") return fehler("Dieses Passwort ist zu schwach.");
    console.error("createUser", neu.error.code, neu.error.message);
    return fehler("Konto konnte nicht angelegt werden.", 500);
  }
  return antwort({ ok: true });
});
