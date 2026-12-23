// Base de miembros del Club en Notion. Solo se usa desde el servidor (funciones de Vercel).
// Una fila por persona. La primera vez, el servidor agrega a la base las columnas que falten:
//   (título) correo · Plan (selección) · Estado (selección) · Fecha (fecha de alta) · Vence (próximo cobro o fin del periodo)
//   Lote (número) · Descargas (número) · Mes (texto, ej. 2026-12) · MP (texto: id de suscripción o pago en Mercado Pago)
// Notion acepta unas 3 consultas por segundo; por eso las sesiones llevan el plan firmado y el contador del lote
// se guarda un minuto en memoria.

const API = "https://api.notion.com/v1";
let TITULO = null, esquemaListo = false;

function db() { return String(process.env.NOTION_DB_ID || "").replace(/-/g, ""); }
async function notion(path, opts, intento) {
  const r = await fetch(API + path, Object.assign({ signal: AbortSignal.timeout(8000) }, opts, {
    headers: { Authorization: "Bearer " + process.env.NOTION_TOKEN, "Notion-Version": "2022-06-28", "Content-Type": "application/json" }
  }));
  if (r.status === 429 && !intento) { // Notion pidió esperar: un reintento corto
    await new Promise(ok => setTimeout(ok, Math.min(2000, (+r.headers.get("retry-after") || 1) * 1000)));
    return notion(path, opts, 1);
  }
  return r;
}
async function json(r, que) {
  if (!r.ok) throw new Error("notion " + que + " " + r.status + " " + (await r.text()).slice(0, 160));
  return r.json();
}

// Revisa la base y agrega las columnas que falten. Se hace una vez por instancia.
async function esquema() {
  if (esquemaListo) return;
  if (!/^[0-9a-f]{32}$/i.test(db())) throw new Error("NOTION_DB_ID inválido");
  const base = await json(await notion("/databases/" + db()), "base");
  TITULO = Object.keys(base.properties).find(k => base.properties[k].type === "title");
  const quiero = {
    Plan: { select: {} }, Estado: { select: {} }, Fecha: { date: {} }, Vence: { date: {} },
    Lote: { number: {} }, Descargas: { number: {} }, Mes: { rich_text: {} }, MP: { rich_text: {} }
  };
  const faltan = {};
  for (const k in quiero) if (!base.properties[k]) faltan[k] = quiero[k];
  if (Object.keys(faltan).length) await json(await notion("/databases/" + db(), { method: "PATCH", body: JSON.stringify({ properties: faltan }) }), "columnas");
  esquemaListo = true;
}

const txt = p => (p && (p.title || p.rich_text) || []).map(t => t.plain_text || "").join("");
function aMiembro(pg) {
  const p = pg.properties || {};
  return {
    id: pg.id, email: txt(p[TITULO]).trim().toLowerCase(),
    plan: p.Plan && p.Plan.select ? p.Plan.select.name : "Comunidad",
    estado: p.Estado && p.Estado.select ? p.Estado.select.name : "Activo",
    vence: p.Vence && p.Vence.date ? p.Vence.date.start : null,
    lote: p.Lote ? p.Lote.number : null,
    descargas: p.Descargas && p.Descargas.number || 0,
    mes: txt(p.Mes), mp: txt(p.MP)
  };
}
function props(c) {
  const o = {};
  if (c.email !== undefined) o[TITULO] = { title: [{ text: { content: c.email } }] };
  if (c.plan !== undefined) o.Plan = { select: { name: c.plan } };
  if (c.estado !== undefined) o.Estado = { select: { name: c.estado } };
  if (c.fecha !== undefined) o.Fecha = { date: { start: c.fecha } };
  if (c.vence !== undefined) o.Vence = { date: c.vence ? { start: c.vence } : null };
  if (c.lote !== undefined) o.Lote = { number: c.lote };
  if (c.descargas !== undefined) o.Descargas = { number: c.descargas };
  if (c.mes !== undefined) o.Mes = { rich_text: [{ text: { content: c.mes } }] };
  if (c.mp !== undefined) o.MP = { rich_text: [{ text: { content: String(c.mp).slice(0, 200) } }] };
  return o;
}

async function buscar(email) {
  await esquema();
  const j = await json(await notion("/databases/" + db() + "/query", { method: "POST", body: JSON.stringify({ filter: { property: TITULO, title: { equals: email } }, page_size: 1 }) }), "buscar");
  return j.results && j.results[0] ? aMiembro(j.results[0]) : null;
}
async function crear(email, campos) {
  await esquema();
  const c = Object.assign({ email, plan: "Comunidad", estado: "Activo", fecha: new Date().toISOString(), descargas: 0 }, campos || {});
  return aMiembro(await json(await notion("/pages", { method: "POST", body: JSON.stringify({ parent: { database_id: db() }, properties: props(c) }) }), "crear"));
}
async function actualizar(id, campos) {
  await esquema();
  return aMiembro(await json(await notion("/pages/" + id, { method: "PATCH", body: JSON.stringify({ properties: props(campos) }) }), "actualizar"));
}
// Busca a la persona y, si no existe, la da de alta como Comunidad.
async function obtener(email) { return (await buscar(email)) || crear(email); }
async function guardar(email, campos) {
  const m = await buscar(email);
  return m ? actualizar(m.id, campos) : crear(email, campos);
}

// Cuántas licencias de por vida activas hay, guardado 60 s en memoria.
let cacheVida = { n: null, t: 0 };
async function contarVida(nombreVida, fresco) {
  if (!fresco && cacheVida.n !== null && Date.now() - cacheVida.t < 60e3) return cacheVida.n;
  await esquema();
  let n = 0, cursor;
  do {
    const body = { filter: { and: [{ property: "Plan", select: { equals: nombreVida } }, { property: "Estado", select: { equals: "Activo" } }] }, page_size: 100 };
    if (cursor) body.start_cursor = cursor;
    const j = await json(await notion("/databases/" + db() + "/query", { method: "POST", body: JSON.stringify(body) }), "contar");
    n += j.results.length; cursor = j.has_more ? j.next_cursor : null;
  } while (cursor);
  cacheVida = { n, t: Date.now() };
  return n;
}
function olvidarConteo() { cacheVida = { n: null, t: 0 }; }

module.exports = { buscar, crear, actualizar, obtener, guardar, contarVida, olvidarConteo };
