// Cancela la suscripción mensual en Mercado Pago. El aviso de Mercado Pago confirma el cambio en Notion,
// y el mensual sigue activo hasta el final del periodo pagado.
const C = require("../_club");
const N = require("../_notion");
module.exports = async (req, res) => {
  if (!C.revisarPedido(req, res, "POST")) return;
  const s = C.sesion(req);
  if (!s) return C.enviar(res, 401, { ok: false, error: "sesion" });
  try {
    const m = await N.buscar(s.e);
    if (!m || m.plan !== C.NOMBRES_PLAN.club || !m.mp) return C.enviar(res, 404, { ok: false, error: "sin-suscripcion" });
    const r = await C.mp("/preapproval/" + encodeURIComponent(m.mp), { method: "PUT", body: JSON.stringify({ status: "cancelled" }) });
    if (!r.ok) { console.error("MP cancelar", r.status); return C.enviar(res, 502, { ok: false, error: "mercadopago" }); }
    await N.actualizar(m.id, { estado: "Cancelado" });
    return C.enviar(res, 200, { ok: true });
  } catch (e) { console.error("cancelar", e && e.message); return C.enviar(res, 502, { ok: false, error: "red" }); }
};
