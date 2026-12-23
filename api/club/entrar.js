// Manda por correo el enlace para entrar al Club (sin contraseña). El enlace lleva una ficha firmada que vale 20 minutos
// y regresa a /club; assets/club.js la cambia por una sesión en /api/club/verificar. Se manda con Resend.
const C = require("../_club");
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
module.exports = async (req, res) => {
  if (!C.revisarPedido(req, res, "POST")) return;
  if (C.excede(req, 5, 10 * 60 * 1000, "entrar")) { res.setHeader("Retry-After", "600"); return C.enviar(res, 429, { ok: false, error: "muchos" }); }
  const b = C.cuerpo(req);
  if (b.sitio) return C.enviar(res, 200, { ok: true }); // trampa para bots
  const email = String(b.email || "").trim().toLowerCase();
  if (!C.correoValido(email)) return C.enviar(res, 400, { ok: false, error: "correo" });
  if (!process.env.RESEND_API_KEY || !process.env.CLUB_FROM) return C.enviar(res, 503, { ok: false, error: "correo-sin-configurar" });
  const ficha = C.firmar({ t: "l", e: email, x: Date.now() + 20 * 60e3, n: require("crypto").randomBytes(6).toString("hex") });
  const enlace = C.host(req) + "/backstage#acceso=" + ficha;
  const html = '<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#111;max-width:480px">' +
    "<p>Hola,</p><p>Este es tu enlace para entrar a " + esc(C.NOMBRE.nombre) + ". Vale 20 minutos.</p>" +
    '<p><a href="' + esc(enlace) + '" style="display:inline-block;padding:12px 20px;border-radius:999px;background:#111;color:#fff;text-decoration:none">Entrar</a></p>' +
    "<p style=\"color:#666;font-size:13px\">Si tú no lo pediste, ignora este correo.</p></div>";
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST", signal: AbortSignal.timeout(8000),
      headers: { Authorization: "Bearer " + process.env.RESEND_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.CLUB_FROM, to: [email], subject: "Tu enlace para entrar a " + C.NOMBRE.nombre, html,
        text: "Tu enlace para entrar a " + C.NOMBRE.nombre + " (vale 20 minutos):\n" + enlace + "\n\nSi tú no lo pediste, ignora este correo." })
    });
    if (!r.ok) { console.error("Resend", r.status, (await r.text()).slice(0, 200)); return C.enviar(res, 502, { ok: false, error: "correo-fallo" }); }
    return C.enviar(res, 200, { ok: true });
  } catch (e) { console.error("entrar", e && e.message); return C.enviar(res, 502, { ok: false, error: "red" }); }
};
