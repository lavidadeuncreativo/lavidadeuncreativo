// Cancela la suscripción de la persona en Mercado Pago. El webhook confirma el cambio en Supabase.
const C = require("../_club");
module.exports = async (req, res) => {
  if (!C.revisarPedido(req, res, "POST")) return;
  try {
    const u = await C.usuario(req);
    if (!u) return C.enviar(res, 401, { ok: false, error: "sesion" });
    const s = await C.suscripcionDe(u.id);
    if (!s || !s.mp_preapproval_id) return C.enviar(res, 404, { ok: false, error: "sin-suscripcion" });
    const r = await C.mp("/preapproval/" + encodeURIComponent(s.mp_preapproval_id), { method: "PUT", body: JSON.stringify({ status: "cancelled" }) });
    if (!r.ok) { console.error("MP cancelar", r.status); return C.enviar(res, 502, { ok: false, error: "mercadopago" }); }
    await C.guardarSuscripcion({ user_id: u.id, plan: s.plan, estado: "cancelled", mp_preapproval_id: s.mp_preapproval_id });
    return C.enviar(res, 200, { ok: true });
  } catch (e) { console.error("cancelar", e && e.message); return C.enviar(res, 502, { ok: false, error: "red" }); }
};
