// Suscribe un correo a la comunidad (newsletter en Kit) desde el formulario del sitio.
// El navegador manda {email, sitio} a /api/suscribir; este endpoint lo pasa al formulario público de Kit.
// No necesita API key: usa el mismo endpoint que los formularios que Kit da para incrustar.
// KIT_FORM_ID se puede cambiar en las variables de entorno de Vercel; por defecto es el formulario "Comunidad web".
const FORM_ID = process.env.KIT_FORM_ID || "10366136";

module.exports = async (req, res) => {
  const send = (code, obj) => {
    res.statusCode = code;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.end(JSON.stringify(obj));
  };
  if (req.method !== "POST") return send(405, { ok: false, error: "metodo" });

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  body = body || {};

  // Trampa para bots: un campo escondido que las personas no llenan.
  if (body.sitio) return send(200, { ok: true });

  const email = String(body.email || "").trim().toLowerCase().slice(0, 254);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return send(400, { ok: false, error: "correo" });

  try {
    const r = await fetch(`https://app.kit.com/forms/${FORM_ID}/subscriptions`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
      body: new URLSearchParams({ email_address: email }).toString(),
      redirect: "manual",
      signal: AbortSignal.timeout(8000)
    });
    if (r.status >= 400) {
      let detail = ""; try { detail = (await r.text()).slice(0, 300); } catch (e) {}
      console.error("Kit respondió", r.status, detail);
      return send(502, { ok: false, error: "kit" });
    }
    let j = null; try { j = JSON.parse(await r.text()); } catch (e) {}
    // Kit a veces pone el correo en "cuarentena" (su filtro contra bots) y pide verificar en su página.
    // Eso NO es un correo mal escrito: le pasamos la liga para que la persona termine ahí.
    if (j && j.status === "quarantined" && typeof j.url === "string" && /^https:\/\/app\.kit\.com\//.test(j.url)) {
      return send(200, { ok: false, error: "verificar", url: j.url });
    }
    if (j && j.status && j.status !== "success") {
      console.error("Kit no aceptó el correo", JSON.stringify(j).slice(0, 300));
      return send(400, { ok: false, error: "correo" });
    }
    return send(200, { ok: true });
  } catch (e) {
    console.error("Error con Kit", e && e.message);
    return send(502, { ok: false, error: "red" });
  }
};
