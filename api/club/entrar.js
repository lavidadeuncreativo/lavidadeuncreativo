// Manda el enlace para entrar al Club (sin contraseña) al correo que la persona escribió.
// El enlace regresa a /club con la sesión en la dirección; assets/club.js la guarda en el navegador.
const C = require("../_club");
module.exports = async (req, res) => {
  if (!C.revisarPedido(req, res, "POST")) return;
  if (C.excede(req, 5, 10 * 60 * 1000)) { res.setHeader("Retry-After", "600"); return C.enviar(res, 429, { ok: false, error: "muchos" }); }
  const b = C.cuerpo(req);
  if (b.sitio) return C.enviar(res, 200, { ok: true }); // trampa para bots
  const email = String(b.email || "").trim().toLowerCase().slice(0, 254);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return C.enviar(res, 400, { ok: false, error: "correo" });
  const volver = new URL("/club", "https://" + (req.headers.host || "lavidadeuncreativo.com")).toString();
  try {
    const r = await C.sbAuth("/otp?redirect_to=" + encodeURIComponent(volver), { method: "POST", body: JSON.stringify({ email, create_user: true }) });
    if (r.status === 429) return C.enviar(res, 429, { ok: false, error: "muchos" });
    if (!r.ok) { console.error("Supabase otp", r.status); return C.enviar(res, 502, { ok: false, error: "supabase" }); }
    return C.enviar(res, 200, { ok: true });
  } catch (e) { console.error("entrar", e && e.message); return C.enviar(res, 502, { ok: false, error: "red" }); }
};
