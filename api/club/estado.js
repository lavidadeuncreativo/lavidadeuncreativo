// Qué plan tiene la persona, cuántas exportaciones completas le quedan y cuántos lugares de Fundador hay.
const C = require("../_club");
module.exports = async (req, res) => {
  if (!C.revisarPedido(req, res, "GET")) return;
  try {
    const ocupados = await C.rpc("club_fundadores");
    const base = { ok: true, modo: C.modoPago(), fundador_libres: Math.max(0, C.CUPO_FUNDADOR - (+ocupados || 0)) };
    const u = await C.usuario(req);
    if (!u) return C.enviar(res, 200, Object.assign(base, { sesion: false, plan: "gratis" }));
    const s = await C.suscripcionDe(u.id);
    const activa = s && s.estado === "authorized";
    return C.enviar(res, 200, Object.assign(base, { sesion: true, email: u.email, plan: activa ? s.plan : "comunidad", estado: s ? s.estado : null, proximo_cobro: s ? s.proximo_cobro : null }));
  } catch (e) { console.error("estado", e && e.message); return C.enviar(res, 502, { ok: false, error: "red" }); }
};
