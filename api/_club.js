// Piezas compartidas del Club (cuentas en Supabase, cobros con Mercado Pago).
// Los archivos de /api que empiezan con "_" no se publican como función: solo los usan las demás.
//
// Variables de entorno (se ponen en Vercel → Settings → Environment Variables, nunca en el código):
//   SUPABASE_URL                 https://<proyecto>.supabase.co
//   SUPABASE_ANON_KEY            llave pública (anon) del proyecto
//   SUPABASE_SERVICE_ROLE_KEY    llave de servicio (secreta: solo vive en el servidor)
//   MP_ACCESS_TOKEN              Access Token de Mercado Pago (de prueba: empieza con TEST-)
//   MP_WEBHOOK_SECRET            "Clave secreta" de las notificaciones (webhooks) de Mercado Pago
//   CLUB_COBRO_REAL              Déjala vacía. Solo con "si" se aceptan tokens de producción (cobros de verdad).

const crypto = require("crypto");

// Precios en el servidor: el navegador nunca decide cuánto se cobra.
const PLANES = {
  club: { nombre: "Club", monto: 99, cada: 1, etiqueta: "Club lavidadeuncreativo · mensual" },
  anual: { nombre: "Club anual", monto: 990, cada: 12, etiqueta: "Club lavidadeuncreativo · anual" },
  fundador: { nombre: "Fundador", monto: 49, cada: 1, etiqueta: "Club lavidadeuncreativo · Fundador" }
};
const CUPO_FUNDADOR = 50;

const ORIGENES = /^https:\/\/(www\.)?lavidadeuncreativo\.com$|^https:\/\/lavidadeuncreativo-[a-z0-9-]+-la-vida-de-un-creativos-projects\.vercel\.app$/;

function enviar(res, code, obj) {
  res.statusCode = code;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(obj));
}
function configurado() {
  return !!(process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY && process.env.SUPABASE_SERVICE_ROLE_KEY);
}
function modoPago() {
  const t = process.env.MP_ACCESS_TOKEN || "";
  if (!t) return "sin-configurar";
  if (t.startsWith("TEST-")) return "prueba";
  return process.env.CLUB_COBRO_REAL === "si" ? "real" : "bloqueado";
}
// Solo pedidos desde el propio sitio o sus vistas previas, en JSON y chicos.
function revisarPedido(req, res, metodo) {
  if (req.method !== metodo) { res.setHeader("Allow", metodo); enviar(res, 405, { ok: false, error: "metodo" }); return false; }
  const origen = req.headers.origin || "", mismo = !origen && req.headers["sec-fetch-site"] === "same-origin";
  if (!ORIGENES.test(origen) && !mismo) { enviar(res, 403, { ok: false, error: "origen" }); return false; }
  if (metodo === "POST") {
    if (!/^application\/json/i.test(req.headers["content-type"] || "")) { enviar(res, 415, { ok: false, error: "tipo" }); return false; }
    if (+(req.headers["content-length"] || 0) > 2048) { enviar(res, 413, { ok: false, error: "grande" }); return false; }
  }
  if (!configurado()) { enviar(res, 503, { ok: false, error: "club-sin-configurar" }); return false; }
  return true;
}
function cuerpo(req) {
  let b = req.body;
  if (typeof b === "string") { try { b = JSON.parse(b); } catch (e) { b = {}; } }
  return b || {};
}
// Límite básico por IP en memoria (por instancia). El freno fuerte es el Firewall de Vercel.
const intentos = new Map();
function excede(req, max, ventanaMs) {
  const ip = String(req.headers["x-real-ip"] || req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "?";
  const ahora = Date.now(), lista = (intentos.get(ip) || []).filter(t => ahora - t < ventanaMs);
  lista.push(ahora); intentos.set(ip, lista);
  if (intentos.size > 5000) intentos.clear();
  return lista.length > max;
}

// ---------- Supabase ----------
const SB = () => process.env.SUPABASE_URL.replace(/\/$/, "");
function sbAuth(path, opts) {
  return fetch(SB() + "/auth/v1" + path, Object.assign({ signal: AbortSignal.timeout(8000) }, opts, {
    headers: Object.assign({ apikey: process.env.SUPABASE_ANON_KEY, "Content-Type": "application/json" }, (opts && opts.headers) || {})
  }));
}
function sbRest(path, opts) {
  const k = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return fetch(SB() + "/rest/v1" + path, Object.assign({ signal: AbortSignal.timeout(8000) }, opts, {
    headers: Object.assign({ apikey: k, Authorization: "Bearer " + k, "Content-Type": "application/json" }, (opts && opts.headers) || {})
  }));
}
// Quién hace el pedido: se valida el token con Supabase, nunca se confía en lo que diga el navegador.
async function usuario(req) {
  const m = /^Bearer\s+([\w.-]{20,4096})$/.exec(req.headers.authorization || "");
  if (!m) return null;
  const r = await sbAuth("/user", { headers: { Authorization: "Bearer " + m[1] } });
  if (!r.ok) return null;
  const u = await r.json().catch(() => null);
  return u && u.id ? { id: u.id, email: u.email } : null;
}
async function suscripcionDe(userId) {
  const r = await sbRest("/suscripciones?user_id=eq." + encodeURIComponent(userId) + "&select=*");
  if (!r.ok) throw new Error("supabase " + r.status);
  const rows = await r.json();
  return rows[0] || null;
}
async function rpc(nombre, args) {
  const r = await sbRest("/rpc/" + nombre, { method: "POST", body: JSON.stringify(args || {}) });
  if (!r.ok) throw new Error("rpc " + nombre + " " + r.status);
  return r.json();
}
async function guardarSuscripcion(fila) {
  const r = await sbRest("/suscripciones?on_conflict=user_id", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify(Object.assign({}, fila, { actualizado: new Date().toISOString() }))
  });
  if (!r.ok) throw new Error("guardar " + r.status + " " + (await r.text()).slice(0, 200));
}

// ---------- Mercado Pago ----------
function mp(path, opts) {
  return fetch("https://api.mercadopago.com" + path, Object.assign({ signal: AbortSignal.timeout(10000) }, opts, {
    headers: Object.assign({ Authorization: "Bearer " + process.env.MP_ACCESS_TOKEN, "Content-Type": "application/json" }, (opts && opts.headers) || {})
  }));
}
// Firma de las notificaciones: x-signature = "ts=...,v1=..." sobre "id:<data.id>;request-id:<x-request-id>;ts:<ts>;"
function firmaValida(req, dataId) {
  const secreto = process.env.MP_WEBHOOK_SECRET, sig = String(req.headers["x-signature"] || ""), rid = String(req.headers["x-request-id"] || "");
  if (!secreto || !sig) return false;
  const partes = Object.fromEntries(sig.split(",").map(p => p.split("=").map(s => s.trim())));
  if (!partes.ts || !partes.v1) return false;
  const id = /^[a-z0-9]+$/i.test(dataId) ? String(dataId).toLowerCase() : String(dataId);
  let manifiesto = "id:" + id + ";";
  if (rid) manifiesto += "request-id:" + rid + ";";
  manifiesto += "ts:" + partes.ts + ";";
  const esperado = crypto.createHmac("sha256", secreto).update(manifiesto).digest("hex");
  try { return crypto.timingSafeEqual(Buffer.from(esperado), Buffer.from(partes.v1)); } catch (e) { return false; }
}

module.exports = { PLANES, CUPO_FUNDADOR, enviar, configurado, modoPago, revisarPedido, cuerpo, excede, sbAuth, usuario, suscripcionDe, rpc, guardarSuscripcion, mp, firmaValida };
