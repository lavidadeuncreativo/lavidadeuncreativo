// Suscribe un correo a la comunidad (newsletter en Kit) desde los formularios del sitio
// (inicio, puerta de las herramientas y descargas del blog). El navegador manda {email, sitio}.
//
// Camino principal: la API oficial v4 de Kit, con la variable de entorno KIT_API_KEY (Kit → Settings → Developer).
//   1) POST /v4/subscribers  → crea a la persona en estado "inactive" (si ya existe, Kit la regresa tal cual).
//   2) POST /v4/forms/{id}/subscribers → la agrega al formulario "Comunidad web". Como el formulario tiene
//      doble confirmación, Kit le manda el correo para confirmar.
// Sin KIT_API_KEY usa el formulario público de Kit, que desde un servidor suele caer en la "cuarentena" contra bots
// y no da de alta a nadie. Por eso la API es obligatoria para que funcione de verdad.
// En los logs de Vercel queda qué respondió Kit (sin el correo, solo el dominio).
const FORM_ID = process.env.KIT_FORM_ID || "10366136";
const KEY = process.env.KIT_API_KEY;

const kit = (path, body) => fetch("https://api.kit.com" + path, {
  method: "POST",
  headers: { "Content-Type": "application/json", Accept: "application/json", "X-Kit-Api-Key": KEY },
  body: JSON.stringify(body),
  signal: AbortSignal.timeout(8000)
});
const leer = async r => { const t = await r.text().catch(() => ""); try { return { j: JSON.parse(t), t }; } catch (e) { return { j: null, t }; } };

// ---------- Protección contra abuso ----------
// Solo se aceptan envíos desde el propio sitio (o sus vistas previas de Vercel), con cuerpo pequeño y JSON.
const ORIGENES = /^https:\/\/(www\.)?lavidadeuncreativo\.com$|^https:\/\/lavidadeuncreativo-[a-z0-9-]+-la-vida-de-un-creativos-projects\.vercel\.app$/;
// Límite por IP en memoria: 5 intentos cada 10 minutos por instancia. Es un freno básico; el freno fuerte es la regla
// de límite en el Firewall de Vercel (ver README, "Seguridad").
const VENTANA = 10 * 60 * 1000, MAX = 5, intentos = new Map();
function excede(ip) {
  const ahora = Date.now(), lista = (intentos.get(ip) || []).filter(t => ahora - t < VENTANA);
  lista.push(ahora); intentos.set(ip, lista);
  if (intentos.size > 5000) intentos.clear();
  return lista.length > MAX;
}

module.exports = async (req, res) => {
  const send = (code, obj) => {
    res.statusCode = code;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.end(JSON.stringify(obj));
  };
  if (req.method !== "POST") { res.setHeader("Allow", "POST"); return send(405, { ok: false, error: "metodo" }); }
  const origen = req.headers.origin || "";
  if (!ORIGENES.test(origen)) { console.warn("Origen no permitido", origen.slice(0, 100)); return send(403, { ok: false, error: "origen" }); }
  if (!/^application\/json/i.test(req.headers["content-type"] || "")) return send(415, { ok: false, error: "tipo" });
  if (+(req.headers["content-length"] || 0) > 2048) return send(413, { ok: false, error: "grande" });
  const ip = String(req.headers["x-real-ip"] || req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "?";
  if (excede(ip)) { console.warn("Demasiados intentos"); res.setHeader("Retry-After", "600"); return send(429, { ok: false, error: "muchos" }); }

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  body = body || {};

  // Trampa para bots: un campo escondido que las personas no llenan.
  if (body.sitio) return send(200, { ok: true });

  const email = String(body.email || "").trim().toLowerCase().slice(0, 254);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return send(400, { ok: false, error: "correo" });
  const dom = email.split("@")[1];

  // ---------- API v4 (lo correcto) ----------
  if (KEY) {
    try {
      const r1 = await kit("/v4/subscribers", { email_address: email, state: "inactive" });
      const a = await leer(r1);
      if (r1.status === 401) { console.error("Kit: la KIT_API_KEY no es válida", a.t.slice(0, 200)); return send(502, { ok: false, error: "kit" }); }
      if (r1.status === 422) { console.warn("Kit no aceptó el correo", dom, a.t.slice(0, 200)); return send(400, { ok: false, error: "correo" }); }
      if (!r1.ok) { console.error("Kit (crear) respondió", r1.status, a.t.slice(0, 300)); return send(502, { ok: false, error: "kit" }); }
      const r2 = await kit(`/v4/forms/${FORM_ID}/subscribers`, { email_address: email, referrer: "https://lavidadeuncreativo.com" });
      const b = await leer(r2);
      if (!r2.ok) { console.error("Kit (formulario) respondió", r2.status, b.t.slice(0, 300)); return send(502, { ok: false, error: "kit" }); }
      const estado = (b.j && b.j.subscriber && b.j.subscriber.state) || (a.j && a.j.subscriber && a.j.subscriber.state) || "?";
      console.log("Kit OK", { dominio: dom, crear: r1.status, formulario: r2.status, estado });
      return send(200, { ok: true, estado });
    } catch (e) {
      console.error("Error con la API de Kit", e && e.message);
      return send(502, { ok: false, error: "red" });
    }
  }

  // ---------- Respaldo sin API key: formulario público (suele caer en cuarentena) ----------
  console.warn("Falta KIT_API_KEY en Vercel: se usa el formulario público de Kit");
  try {
    const r = await fetch(`https://app.kit.com/forms/${FORM_ID}/subscriptions`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
      body: new URLSearchParams({ email_address: email }).toString(),
      redirect: "manual",
      signal: AbortSignal.timeout(8000)
    });
    const x = await leer(r);
    console.log("Kit (formulario público)", { dominio: dom, status: r.status, respuesta: x.t.slice(0, 200) });
    if (r.status >= 400) return send(502, { ok: false, error: "kit" });
    if (x.j && x.j.status === "quarantined" && typeof x.j.url === "string" && /^https:\/\/app\.kit\.com\//.test(x.j.url)) {
      return send(200, { ok: false, error: "verificar", url: x.j.url });
    }
    if (x.j && x.j.status && x.j.status !== "success") return send(400, { ok: false, error: "correo" });
    return send(200, { ok: true });
  } catch (e) {
    console.error("Error con Kit", e && e.message);
    return send(502, { ok: false, error: "red" });
  }
};
