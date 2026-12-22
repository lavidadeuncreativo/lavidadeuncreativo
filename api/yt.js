// Títulos de canciones de YouTube para la lista de Bruma (/bruma).
// El navegador no puede pedirlos directo a YouTube, así que este endpoint los consulta y los guarda en caché un día.
module.exports = async (req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") { res.statusCode = 405; res.setHeader("Allow", "GET"); return res.end(); }
  const ids = String((req.query && req.query.ids) || "")
    .split(",")
    .filter(id => /^[\w-]{11}$/.test(id))
    .slice(0, 50);
  const out = await Promise.all(ids.map(async id => {
    try {
      const url = "https://www.youtube.com/oembed?format=json&url=" + encodeURIComponent("https://www.youtube.com/watch?v=" + id);
      const r = await fetch(url, { signal: AbortSignal.timeout(5000) });
      if (!r.ok) return { id };
      const j = await r.json();
      return { id, title: String(j.title || "").slice(0, 200), author: String(j.author_name || "").slice(0, 120) };
    } catch (e) {
      return { id };
    }
  }));
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=86400, stale-while-revalidate=604800");
  res.statusCode = 200;
  res.end(JSON.stringify(out));
};
