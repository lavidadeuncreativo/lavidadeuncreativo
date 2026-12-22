// Notificaciones de Mercado Pago (Tus integraciones → Webhooks → evento "Planes y suscripciones").
// Se valida la firma, se consulta la suscripción directo a Mercado Pago y se guarda su estado en Supabase.
// Nunca se confía en lo que diga el cuerpo de la notificación.
const C = require("../_club");
const ESTADOS = new Set(["pending", "authorized", "paused", "cancelled"]);
module.exports = async (req, res) => {
  if (req.method !== "POST") { res.setHeader("Allow", "POST"); return C.enviar(res, 405, { ok: false }); }
  if (!C.configurado() || !process.env.MP_ACCESS_TOKEN) return C.enviar(res, 503, { ok: false });
  const b = C.cuerpo(req), q = req.query || {};
  const tipo = String(b.type || q.type || q.topic || "");
  const dataId = String((b.data && b.data.id) || q["data.id"] || q.id || "");
  if (!dataId || !/^[\w-]{1,64}$/.test(dataId)) return C.enviar(res, 400, { ok: false });
  if (!C.firmaValida(req, dataId)) { console.warn("Webhook con firma inválida"); return C.enviar(res, 401, { ok: false }); }
  if (tipo !== "subscription_preapproval") return C.enviar(res, 200, { ok: true, ignorado: tipo });
  try {
    const r = await C.mp("/preapproval/" + encodeURIComponent(dataId));
    if (!r.ok) { console.error("MP preapproval GET", r.status); return C.enviar(res, 502, { ok: false }); }
    const p = await r.json();
    const ref = String(p.external_reference || "").split("|"), userId = ref[0], plan = ref[1];
    if (!/^[0-9a-f-]{36}$/.test(userId) || !C.PLANES[plan] || !ESTADOS.has(p.status)) { console.warn("Preapproval sin datos válidos", p.id); return C.enviar(res, 200, { ok: true }); }
    // El monto cobrado tiene que ser el del plan; si no coincide, no se activa.
    const monto = p.auto_recurring && +p.auto_recurring.transaction_amount;
    const estado = p.status === "authorized" && monto !== C.PLANES[plan].monto ? "paused" : p.status;
    await C.guardarSuscripcion({ user_id: userId, plan, estado, mp_preapproval_id: p.id, proximo_cobro: p.next_payment_date || null });
    console.log("Suscripción actualizada", { plan, estado });
    return C.enviar(res, 200, { ok: true });
  } catch (e) { console.error("webhook", e && e.message); return C.enviar(res, 502, { ok: false }); }
};
