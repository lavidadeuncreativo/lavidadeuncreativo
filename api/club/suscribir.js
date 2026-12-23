// Inicia el pago en Mercado Pago y regresa el enlace para pagar.
//   plan "club": suscripción mensual (preapproval) de $99 MXN.
//   plan "vida": pago único de la licencia de por vida, al precio del lote que está a la venta.
// Los montos salen del servidor, nunca del navegador. En modo prueba solo se aceptan tokens TEST-.
const C = require("../_club");
const N = require("../_notion");
module.exports = async (req, res) => {
  if (!C.revisarPedido(req, res, "POST")) return;
  if (!C.abierto()) return C.enviar(res, 503, { ok: false, error: "club-cerrado" });
  const modo = C.modoPago();
  if (modo !== "prueba" && modo !== "real") return C.enviar(res, 503, { ok: false, error: "pagos-" + modo });
  const plan = String(C.cuerpo(req).plan || "");
  if (plan !== "club" && plan !== "vida") return C.enviar(res, 400, { ok: false, error: "plan" });
  const s = C.sesion(req);
  if (!s) return C.enviar(res, 401, { ok: false, error: "sesion" });
  if (C.excede(req, 10, 10 * 60 * 1000, "suscribir")) return C.enviar(res, 429, { ok: false, error: "muchos" });
  try {
    const m = await N.obtener(s.e);
    const actual = C.planDe(m, s.e);
    if (actual === "vida") return C.enviar(res, 409, { ok: false, error: "ya-vida" });
    const H = C.host(req);

    if (plan === "club") {
      if (actual === "club") return C.enviar(res, 409, { ok: false, error: "ya-suscrito" });
      const P = C.PLANES.club;
      const r = await C.mp("/preapproval", { method: "POST", body: JSON.stringify({
        reason: P.etiqueta, external_reference: "club|" + s.e, payer_email: s.e, back_url: H + "/backstage?pago=listo", status: "pending",
        auto_recurring: { frequency: P.cada, frequency_type: "months", transaction_amount: P.monto, currency_id: "MXN" }
      }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.init_point) { console.error("MP preapproval", r.status, JSON.stringify(j).slice(0, 300)); return C.enviar(res, 502, { ok: false, error: "mercadopago" }); }
      return C.enviar(res, 200, { ok: true, url: j.init_point, modo });
    }

    // De por vida: precio del lote actual (contado fresco en Notion). Va dentro de la referencia y el aviso lo revisa.
    const t = C.loteActual(await N.contarVida(C.NOMBRES_PLAN.vida, true));
    if (!t) return C.enviar(res, 409, { ok: false, error: "agotado" });
    const vence = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    const r = await C.mp("/checkout/preferences", { method: "POST", body: JSON.stringify({
      items: [{ id: "vida-lote-" + t.tanda, title: C.NOMBRE.vida + " · lote " + t.tanda, quantity: 1, unit_price: t.precio, currency_id: "MXN" }],
      payer: { email: s.e },
      external_reference: "vida|" + t.tanda + "|" + s.e,
      back_urls: { success: H + "/backstage?pago=listo", pending: H + "/backstage?pago=pendiente", failure: H + "/backstage?pago=fallo" },
      auto_return: "approved", expires: true, expiration_date_to: vence, date_of_expiration: vence,
      payment_methods: { installments: 1 }, statement_descriptor: "BACKSTAGE"
    }) });
    const j = await r.json().catch(() => ({}));
    const url = modo === "prueba" ? (j.sandbox_init_point || j.init_point) : j.init_point;
    if (!r.ok || !url) { console.error("MP preference", r.status, JSON.stringify(j).slice(0, 300)); return C.enviar(res, 502, { ok: false, error: "mercadopago" }); }
    return C.enviar(res, 200, { ok: true, url, modo, tanda: t.tanda, precio: t.precio });
  } catch (e) { console.error("suscribir", e && e.message); return C.enviar(res, 502, { ok: false, error: "red" }); }
};
