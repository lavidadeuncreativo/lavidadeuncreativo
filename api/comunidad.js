// Cuántas personas hay en la comunidad (suscriptores activos en Kit), para la prueba social del inicio.
// Necesita la variable de entorno KIT_API_KEY (Kit → Settings → Developer → API Key v4) en Vercel.
// Sin ella responde {total:null} y el inicio no muestra ningún número. Nunca se inventa un número.
// Vercel guarda la respuesta 1 hora en caché para no consultar a Kit en cada visita.
module.exports = async (req, res) => {
  const send = (code, obj) => {
    res.statusCode = code;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", code === 200 ? "public, s-maxage=3600, stale-while-revalidate=86400" : "no-store");
    res.end(JSON.stringify(obj));
  };
  const key = process.env.KIT_API_KEY;
  if (!key) return send(200, { total: null });
  try {
    const r = await fetch("https://api.kit.com/v4/subscribers?status=active&include_total_count=true&per_page=1", {
      headers: { "X-Kit-Api-Key": key, Accept: "application/json" },
      signal: AbortSignal.timeout(6000)
    });
    if (!r.ok) { console.error("Kit total respondió", r.status); return send(200, { total: null }); }
    const j = await r.json();
    const p = j.pagination || {};
    const total = [p.total_count, j.total_count, j.total_subscribers].find(v => Number.isFinite(+v) && v !== null && v !== undefined);
    return send(200, { total: total == null ? null : Math.max(0, Math.floor(+total)) });
  } catch (e) {
    console.error("Error con Kit (total)", e && e.message);
    return send(200, { total: null });
  }
};
