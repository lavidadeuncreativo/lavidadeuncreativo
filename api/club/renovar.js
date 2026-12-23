// Renueva la sesión (dura 1 hora) con la ficha de 30 días. Aquí se vuelve a leer Notion, así un pago o una
// cancelación se nota a más tardar en una hora.
const C = require("../_club");
const N = require("../_notion");
module.exports = async (req, res) => {
  if (!C.revisarPedido(req, res, "POST")) return;
  if (C.excede(req, 60, 10 * 60 * 1000, "renovar")) return C.enviar(res, 429, { ok: false, error: "muchos" });
  const f = C.leerFicha(C.cuerpo(req).renovar, "r");
  if (!f) return C.enviar(res, 401, { ok: false, error: "sesion" });
  try {
    const m = await N.buscar(f.e);
    return C.enviar(res, 200, Object.assign({ ok: true }, C.nuevaSesion(f.e, m)));
  } catch (e) { console.error("renovar", e && e.message); return C.enviar(res, 502, { ok: false, error: "red" }); }
};
