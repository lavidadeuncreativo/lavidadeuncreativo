// Cambia la ficha del enlace del correo por una sesión. Si la persona es nueva, queda dada de alta en Notion como Comunidad.
const C = require("../_club");
const N = require("../_notion");
module.exports = async (req, res) => {
  if (!C.revisarPedido(req, res, "POST")) return;
  if (C.excede(req, 20, 10 * 60 * 1000, "verificar")) return C.enviar(res, 429, { ok: false, error: "muchos" });
  const f = C.leerFicha(C.cuerpo(req).acceso, "l");
  if (!f || !C.correoValido(f.e)) return C.enviar(res, 401, { ok: false, error: "enlace" });
  try {
    const m = await N.obtener(f.e);
    return C.enviar(res, 200, Object.assign({ ok: true }, C.nuevaSesion(f.e, m)));
  } catch (e) { console.error("verificar", e && e.message); return C.enviar(res, 502, { ok: false, error: "red" }); }
};
