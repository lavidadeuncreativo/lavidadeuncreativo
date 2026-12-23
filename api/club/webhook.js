// Notificaciones de Mercado Pago (Tus integraciones → Webhooks, eventos "Pagos" y "Planes y suscripciones").
// Se valida la firma, se consulta el pago o la suscripción directo a Mercado Pago y se guarda en la fila de Notion.
// Nunca se confía en lo que diga el cuerpo de la notificación.
const C = require("../_club");
const N = require("../_notion");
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
      const m = /^club\|(.+)$/.exec(String(p.external_reference || "")), email = m && m[1];
      if (!email || !C.correoValido(email) || !ETIQUETA[p.status]) { console.warn("Preapproval sin datos válidos", p.id); return C.enviar(res, 200, { ok: true }); }
      const ar = p.auto_recurring || {};
      const bien = +ar.transaction_amount === C.PLANES.club.monto && (!ar.currency_id || ar.currency_id === "MXN");
      const estado = p.status === "authorized" && !bien ? "Pausado" : ETIQUETA[p.status];
      const antes = await N.buscar(email);
      if (antes && C.planDe(antes, email) === "vida") return C.enviar(res, 200, { ok: true, ignorado: "ya-vida" });
      // Una suscripción vieja que se cancela no pisa a la nueva.
      if (antes && antes.mp && antes.mp !== p.id && estado !== "Activo" && antes.estado === "Activo") return C.enviar(res, 200, { ok: true, ignorado: "otra" });
      await N.guardar(email, { plan: C.NOMBRES_PLAN.club, estado, vence: p.next_payment_date || null, mp: p.id });
      console.log("Suscripción actualizada", { estado });
      return C.enviar(res, 200, { ok: true });
    }
    if (tipo === "payment") {
      const r = await C.mp("/v1/payments/" + encodeURIComponent(dataId));
      if (!r.ok) { console.error("MP payment GET", r.status); return C.enviar(res, 502, { ok: false }); }
      const p = await r.json();
      const m = /^vida\|(\d{1,3})\|(.+)$/.exec(String(p.external_reference || ""));
      if (!m) return C.enviar(res, 200, { ok: true, ignorado: "no-es-vida" }); // cobros del mensual u otros
      const lote = C.LOTES.find(l => l.lote === +m[1]), email = m[2];
      if (!lote || !C.correoValido(email)) return C.enviar(res, 200, { ok: true });
      if ((p.currency_id && p.currency_id !== "MXN") || +p.transaction_amount !== lote.precio) { console.warn("Pago con monto distinto al del lote", p.id); return C.enviar(res, 200, { ok: true }); }
      const antes = await N.buscar(email);
      if (p.status === "approved") {
        if (antes && antes.plan === C.NOMBRES_PLAN.vida && antes.estado === "Activo" && antes.mp !== String(p.id)) console.warn("Ya tenía de por vida: revisar y devolver", p.id);
        else await N.guardar(email, { plan: C.NOMBRES_PLAN.vida, estado: "Activo", lote: lote.lote, vence: null, mp: String(p.id) });
        N.olvidarConteo();
      } else if ((p.status === "refunded" || p.status === "charged_back") && antes && antes.mp === String(p.id)) {
        await N.actualizar(antes.id, { estado: "Reembolsado" }); N.olvidarConteo();
      }
      console.log("Pago de por vida", { estado: p.status, lote: lote.lote });
      return C.enviar(res, 200, { ok: true });
    }
    return C.enviar(res, 200, { ok: true, ignorado: tipo });
  } catch (e) { console.error("webhook", e && e.message); return C.enviar(res, 502, { ok: false }); }
};
