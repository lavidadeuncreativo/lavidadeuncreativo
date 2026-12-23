// Copia de cada miembro en una base de Notion: correo, plan, estado y fecha.
// Es solo un respaldo para verlo cómodo: si Notion falla o no está configurado, no frena nada.
//   NOTION_TOKEN   token de una integración interna de Notion (Settings → Connections → Develop or manage integrations)
//   NOTION_DB_ID   id de la base (la parte larga de su dirección). La base necesita estas propiedades:
//                  Correo (título), Plan (selección), Estado (selección), Fecha (fecha).
// La integración tiene que estar conectada a esa base (menú ··· de la base → Connections).

function notion(path, opts) {
  return fetch("https://api.notion.com/v1" + path, Object.assign({ signal: AbortSignal.timeout(5000) }, opts, {
    headers: { Authorization: "Bearer " + process.env.NOTION_TOKEN, "Notion-Version": "2022-06-28", "Content-Type": "application/json" }
  }));
}

async function copiarMiembro(email, plan, estado) {
  const db = String(process.env.NOTION_DB_ID || "").replace(/-/g, "");
  if (!process.env.NOTION_TOKEN || !/^[0-9a-f]{32}$/i.test(db) || !email) return false;
  try {
    const props = {
      Correo: { title: [{ text: { content: String(email).slice(0, 200) } }] },
      Plan: { select: { name: String(plan || "Comunidad").slice(0, 60) } },
      Estado: { select: { name: String(estado || "Activo").slice(0, 60) } },
      Fecha: { date: { start: new Date().toISOString() } }
    };
    const q = await notion("/databases/" + db + "/query", { method: "POST", body: JSON.stringify({ filter: { property: "Correo", title: { equals: String(email) } }, page_size: 1 }) });
    const j = q.ok ? await q.json() : null;
    const pagina = j && j.results && j.results[0];
    const r = pagina
      ? await notion("/pages/" + pagina.id, { method: "PATCH", body: JSON.stringify({ properties: props }) })
      : await notion("/pages", { method: "POST", body: JSON.stringify({ parent: { database_id: db }, properties: props }) });
    if (!r.ok) console.warn("Notion", r.status);
    return r.ok;
  } catch (e) { console.warn("Notion", e && e.message); return false; }
}

module.exports = { copiarMiembro };
