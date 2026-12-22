// Crea la suscripción en Mercado Pago (preapproval) y regresa el enlace para pagar.
// El monto sale de PLANES en el servidor. En modo prueba solo acepta tokens TEST-.
const C = require("../_club");
module.exports = async (req, res) => {
  if (!C.revisarPedido(req, res, "POST")) return;
  const modo = C.modoPago();
  if (modo !== "prueba" && modo !== "real") return C.enviar(res, 503, { ok: false, error: "pagos-" + modo });
  const plan = String(C.cuerpo(req).plan || "");
  const P = C.PLANES[plan];
  if (!P) return C.enviar(res, 400, { ok: false, error: "plan" });
  try {
    const u = await C.usuario(req);
    if (!u) return C.enviar(res, 401, { ok: false, error: "sesion" });
    const s = await C.suscripcionDe(u.id);
    if (s && s.estado === "authorized") return C.enviar(res, 409, { ok: false, error: "ya-suscrito" });
    if (plan === "fundador" && (await C.rpc("club_fundadores")) >= C.CUPO_FUNDADOR && !(s && s.plan === "fundador")) return C.enviar(res, 409, { ok: false, error: "sin-cupo" });
    const volver = new URL("/club?pago=listo", "https://" + (req.headers.host || "lavidadeuncreativo.com")).toString();
    const r = await C.mp("/preapproval", { method: "POST", body: JSON.stringify({
      reason: P.etiqueta,
      external_reference: u.id + "|" + plan,
      payer_email: u.email,
      back_url: volver,
      status: "pending",
      auto_recurring: { frequency: P.cada, frequency_type: "months", transaction_amount: P.monto, currency_id: "MXN" }
    }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.init_point) { console.error("MP preapproval", r.status, JSON.stringify(j).slice(0, 300)); return C.enviar(res, 502, { ok: false, error: "mercadopago" }); }
    await C.guardarSuscripcion({ user_id: u.id, plan, estado: "pending", mp_preapproval_id: j.id });
    return C.enviar(res, 200, { ok: true, url: j.init_point, modo });
  } catch (e) { console.error("suscribir", e && e.message); return C.enviar(res, 502, { ok: false, error: "red" }); }
};
