// Qué plan tiene la persona, cuántas descargas completas le quedan y cómo va el lote de licencias de por vida.
const C = require("../_club");
module.exports = async (req, res) => {
  if (!C.revisarPedido(req, res, "GET")) return;
  try {
    const tanda = await C.rpc("club_tanda_actual");
    const base = { ok: true, modo: C.modoPago(), club: C.NOMBRE, tanda: tanda || null };
    const u = await C.usuario(req);
    if (!u) return C.enviar(res, 200, Object.assign(base, { sesion: false, plan: "gratis" }));
    await C.registrarMiembro(u);
    const plan = await C.planDe(u);
    const s = await C.suscripcionDe(u.id);
    const restantes = plan === "gratis" ? await C.rpc("club_restantes", { p_user: u.id }) : null;
    return C.enviar(res, 200, Object.assign(base, {
      sesion: true, email: u.email, plan, nombre_plan: C.NOMBRES_PLAN[plan], restantes,
      estado: s ? s.estado : null, proximo_cobro: s ? s.proximo_cobro : null
    }));
  } catch (e) { console.error("estado", e && e.message); return C.enviar(res, 502, { ok: false, error: "red" }); }
};
