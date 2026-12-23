// Cómo va el lote de por vida y, si hay sesión, qué plan tiene la persona (sale de su sesión firmada, sin leer Notion).
const C = require("../_club");
const N = require("../_notion");
module.exports = async (req, res) => {
  if (!C.revisarPedido(req, res, "GET")) return;
  try {
    const tanda = C.loteActual(await N.contarVida(C.NOMBRES_PLAN.vida));
    const base = { ok: true, abierto: C.abierto(), modo: C.modoPago(), club: C.NOMBRE, tanda };
    const s = C.sesion(req);
    if (!s) return C.enviar(res, 200, Object.assign(base, { sesion: false, plan: "gratis" }));
    return C.enviar(res, 200, Object.assign(base, { sesion: true, email: s.e, plan: s.p, nombre_plan: C.NOMBRES_PLAN[s.p] }));
  } catch (e) { console.error("estado", e && e.message); return C.enviar(res, 502, { ok: false, error: "red" }); }
};
