// Notificaciones de Mercado Pago (Tus integraciones → Webhooks, eventos "Pagos" y "Planes y suscripciones").
// Se valida la firma, se consulta el pago o la suscripción directo a Mercado Pago y se guarda en Supabase.
// Nunca se confía en lo que diga el cuerpo de la notificación. La copia a Notion no frena nada.
const C = require("../_club");
const ESTADOS = new Set(["pending", "authorized", "paused", "cancelled"]);
const ETIQUETA = { authorized: "Activo", pending: "Pendiente", paused: "Pausado", cancelled: "Cancelado" };
module.exports = async (req, res) => {
  if (req.method !== "POST") { res.setHeader("Allow", "POST"); return C.enviar(res, 405, { ok: false }); }
  if (!C.configurado() || !process.env.MP_ACCESS_TOKEN) return C.enviar(res, 503, { ok: false });
  const b = C.cuerpo(req), q = req.query || {};
  const tipo = String(b.type || q.type || q.topic || "");
  const dataId = String((b.data && b.data.id) || q["data.id"] || q.id || "");
  if (!dataId || !/^[\w-]{1,64}$/.test(dataId)) return C.enviar(res, 400, { ok: false });
  if (!C.firmaValida(req, dataId)) { console.warn("Webhook con firma inválida"); return C.enviar(res, 401, { ok: false }); }
  try {
    if (tipo === "subscription_preapproval") {
      const r = await C.mp("/preapproval/" + encodeURIComponent(dataId));
      if (!r.ok) { console.error("MP preapproval GET", r.status); return C.enviar(res, 502, { ok: false }); }
      const p = await r.json();
      const ref = String(p.external_reference || "").split("|"), userId = ref[0], plan = ref[1];
      if (!/^[0-9a-f-]{36}$/.test(userId) || plan !== "club" || !ESTADOS.has(p.status)) { console.warn("Preapproval sin datos válidos", p.id); return C.enviar(res, 200, { ok: true }); }
      // El monto y la moneda tienen que ser los del plan; si no coinciden, no se activa.
      const ar = p.auto_recurring || {};
      const bien = +ar.transaction_amount === C.PLANES.club.monto && (!ar.currency_id || ar.currency_id === "MXN");
      const estado = p.status === "authorized" && !bien ? "paused" : p.status;
      await C.guardarSuscripcion({ user_id: userId, plan: "club", estado, mp_preapproval_id: p.id, proximo_cobro: p.next_payment_date || null });
      console.log("Suscripción actualizada", { estado });
      const email = await C.correoDe(userId).catch(() => null);
      if (email) await C.copiarMiembro(email, C.NOMBRES_PLAN.club, ETIQUETA[estado] || estado);
      return C.enviar(res, 200, { ok: true });
    }
    if (tipo === "payment") {
      const r = await C.mp("/v1/payments/" + encodeURIComponent(dataId));
      if (!r.ok) { console.error("MP payment GET", r.status); return C.enviar(res, 502, { ok: false }); }
      const p = await r.json();
      const m = /^lic\|(\d{1,18})$/.exec(String(p.external_reference || ""));
      if (!m) return C.enviar(res, 200, { ok: true, ignorado: "sin-licencia" }); // cobros del mensual u otros
      if (p.currency_id && p.currency_id !== "MXN") { console.warn("Pago en otra moneda", p.id); return C.enviar(res, 200, { ok: true }); }
      const out = await C.rpc("club_licencia_pago", { p_id: +m[1], p_payment: String(p.id), p_status: String(p.status || ""), p_monto: +p.transaction_amount });
      console.log("Licencia actualizada", { estado: out && out.estado, antes: out && out.antes });
      if (out && out.user_id && out.estado !== out.antes) {
        const email = await C.correoDe(out.user_id).catch(() => null);
        const et = { approved: "Activo", refunded: "Reembolsado", rejected: "Rechazado" }[out.estado] || out.estado;
        if (email) await C.copiarMiembro(email, C.NOMBRES_PLAN.vida + " · lote " + out.tanda, et);
      }
      return C.enviar(res, 200, { ok: true });
    }
    return C.enviar(res, 200, { ok: true, ignorado: tipo });
  } catch (e) { console.error("webhook", e && e.message); return C.enviar(res, 502, { ok: false }); }
};
