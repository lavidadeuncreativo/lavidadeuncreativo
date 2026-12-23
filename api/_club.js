// Piezas compartidas del Club Backstage. Los miembros viven en una base de Notion; los cobros, en Mercado Pago.
// Los archivos de /api que empiezan con "_" no se publican como función: solo los usan las demás.
//
// Variables de entorno (Vercel → Settings → Environment Variables; nunca en el código):
//   NOTION_TOKEN        token de una integración interna de Notion, conectada a la base de miembros
//   NOTION_DB_ID        id de la base de miembros (la parte larga de su dirección)
//   SESSION_SECRET      texto largo al azar (64 caracteres o más) para firmar las sesiones y los enlaces de entrada
//   RESEND_API_KEY      llave de Resend para mandar el enlace de entrada por correo
//   CLUB_FROM           remitente de ese correo, de un dominio verificado en Resend. Ej.: Backstage <club@lavidadeuncreativo.com>
//   MP_ACCESS_TOKEN     Access Token de Mercado Pago (de prueba: empieza con TEST-)
//   MP_WEBHOOK_SECRET   "Clave secreta" de las notificaciones (webhooks) de Mercado Pago
//   OWNER_EMAILS        correos con acceso de por vida sin pagar, separados por coma (solo tras entrar con el enlace)
//   CLUB_COBRO_REAL     déjala vacía. Solo con "si" se aceptan tokens de producción (cobros de verdad)

const crypto = require("crypto");
const NOMBRE = require("../assets/club-nombre.js");

// Precios en el servidor: el navegador nunca decide cuánto se cobra.
const PLANES = { club: { monto: 99, cada: 1, etiqueta: NOMBRE.nombre + " · mensual" } };
// De por vida, por lotes de 20. Para abrir otro lote, agrega una línea.
const LOTES = [{ lote: 1, precio: 500, cupo: 20 }, { lote: 2, precio: 790, cupo: 20 }, { lote: 3, precio: 990, cupo: 20 }];
const NOMBRES_PLAN = { gratis: "Comunidad", club: NOMBRE.mensual, vida: NOMBRE.vida };
const LIMITE_GRATIS = 3;

const ORIGENES = /^https:\/\/(www\.)?lavidadeuncreativo\.com$|^https:\/\/lavidadeuncreativo-[a-z0-9-]+-la-vida-de-un-creativos-projects\.vercel\.app$/;

function enviar(res, code, obj) {
  res.statusCode = code;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(obj));
}
function configurado() {
  return !!(process.env.NOTION_TOKEN && process.env.NOTION_DB_ID && String(process.env.SESSION_SECRET || "").length >= 32);
}
// Backstage abre solo con todo conectado. En producción solo con cobro real; las vistas previas pueden usar modo prueba.
// Mientras está cerrado, las herramientas exportan completas para todos (como antes de Backstage).
function abierto() {
  if (!configurado()) return false;
  const m = modoPago();
  if (m === "real") return true;
  return m === "prueba" && process.env.VERCEL_ENV !== "production";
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
    if (+(req.headers["content-length"] || 0) > 4096) { enviar(res, 413, { ok: false, error: "grande" }); return false; }
  }
  if (!configurado()) { enviar(res, 503, { ok: false, error: "club-sin-configurar" }); return false; }
  return true;
}
function cuerpo(req) {
  let b = req.body;
  if (typeof b === "string") { try { b = JSON.parse(b); } catch (e) { b = {}; } }
  return b || {};
}
function host(req) {
  const h = String(req.headers.host || "");
  return "https://" + (/^(www\.)?lavidadeuncreativo\.com$|^lavidadeuncreativo-[a-z0-9-]+-la-vida-de-un-creativos-projects\.vercel\.app$/.test(h) ? h : "lavidadeuncreativo.com");
}
// Límite básico por IP en memoria (por instancia). El freno fuerte es el Firewall de Vercel.
const intentos = new Map();
function excede(req, max, ventanaMs, clave) {
  const ip = String(req.headers["x-real-ip"] || req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "?";
  const k = (clave || "") + ip, ahora = Date.now(), lista = (intentos.get(k) || []).filter(t => ahora - t < ventanaMs);
  lista.push(ahora); intentos.set(k, lista);
  if (intentos.size > 5000) intentos.clear();
  return lista.length > max;
}
function correoValido(e) { return /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/.test(e) && e.length <= 254; }

// ---------- Fichas firmadas (sesión, renovación y enlace de entrada) ----------
// Formato: base64url(JSON).base64url(HMAC-SHA256). Nadie puede cambiar el plan o el correo sin la llave del servidor.
const b64 = b => Buffer.from(b).toString("base64url");
function firmar(datos) {
  const cuerpo = b64(JSON.stringify(datos));
  return cuerpo + "." + crypto.createHmac("sha256", process.env.SESSION_SECRET).update(cuerpo).digest("base64url");
}
function leerFicha(t, tipo) {
  const m = /^([\w-]{10,2000})\.([\w-]{43})$/.exec(String(t || ""));
  if (!m) return null;
  const esperado = crypto.createHmac("sha256", process.env.SESSION_SECRET).update(m[1]).digest("base64url");
  if (esperado.length !== m[2].length || !crypto.timingSafeEqual(Buffer.from(esperado), Buffer.from(m[2]))) return null;
  let d; try { d = JSON.parse(Buffer.from(m[1], "base64url").toString()); } catch (e) { return null; }
  if (!d || d.t !== tipo || !(d.x > Date.now())) return null;
  return d;
}
// Quién hace el pedido, según su sesión firmada (dura 1 hora; se renueva con la ficha de 30 días).
function sesion(req) {
  const m = /^Bearer\s+(\S{20,3000})$/.exec(req.headers.authorization || "");
  return m ? leerFicha(m[1], "s") : null;
}
function esDueno(email) {
  const lista = String(process.env.OWNER_EMAILS || "").toLowerCase().split(",").map(s => s.trim()).filter(Boolean);
  return !!email && lista.includes(String(email).toLowerCase());
}
// Plan que da derecho la ficha de Notion de una persona: 'vida', 'club' o 'gratis'.
function planDe(m, email) {
  if (esDueno(email)) return "vida";
  if (!m) return "gratis";
  const ahora = Date.now(), vence = m.vence ? Date.parse(m.vence) : 0;
  if (m.plan === NOMBRES_PLAN.vida && m.estado === "Activo") return "vida";
  if (m.plan === NOMBRES_PLAN.club) {
    if (m.estado === "Activo" && (!vence || vence > ahora - 3 * 864e5)) return "club";
    if (m.estado === "Cancelado" && vence > ahora) return "club";
  }
  return "gratis";
}
// Arma la sesión (1 hora) y la ficha para renovarla (30 días). El plan va dentro, así cada descarga no consulta Notion.
function nuevaSesion(email, m) {
  const plan = planDe(m, email);
  return {
    sesion: firmar({ t: "s", e: email, p: plan, x: Date.now() + 3600e3 }),
    renovar: firmar({ t: "r", e: email, x: Date.now() + 30 * 864e5 }),
    expira_en: 3600, email, plan, nombre_plan: NOMBRES_PLAN[plan],
    estado: m ? m.estado : null, proximo_cobro: m && m.plan === NOMBRES_PLAN.club ? m.vence : null
  };
}

// Lote de por vida a la venta según cuántas licencias hay activas. null si ya no queda ninguno.
function loteActual(vendidas) {
  let acum = 0;
  for (const l of LOTES) { acum += l.cupo; if (vendidas < acum) return { tanda: l.lote, precio: l.precio, cupo: l.cupo, quedan: acum - vendidas }; }
  return null;
}
function mesActual() { return new Date().toLocaleDateString("en-CA", { timeZone: "America/Mexico_City" }).slice(0, 7); }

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

module.exports = { NOMBRE, PLANES, LOTES, NOMBRES_PLAN, LIMITE_GRATIS, loteActual, mesActual, enviar, configurado, abierto, modoPago, revisarPedido, cuerpo, host, excede, correoValido, firmar, leerFicha, sesion, esDueno, planDe, nuevaSesion, mp, firmaValida };
