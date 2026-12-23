// Inicia el pago en Mercado Pago y regresa el enlace para pagar.
//   plan "club": suscripción mensual (preapproval) de $99 MXN.
//   plan "vida": pago único de la licencia de por vida, al precio del lote que está a la venta.
// Los montos salen del servidor y de Supabase, nunca del navegador. En modo prueba solo se aceptan tokens TEST-.
const C = require("../_club");
module.exports = async (req, res) => {
  if (!C.revisarPedido(req, res, "POST")) return;
  const modo = C.modoPago();
  if (modo !== "prueba" && modo !== "real") return C.enviar(res, 503, { ok: false, error: "pagos-" + modo });
  const plan = String(C.cuerpo(req).plan || "");
  if (plan !== "club" && plan !== "vida") return C.enviar(res, 400, { ok: false, error: "plan" });
  try {
    const u = await C.usuario(req);
    if (!u) return C.enviar(res, 401, { ok: false, error: "sesion" });
    await C.registrarMiembro(u);
    const actual = await C.planDe(u);
    if (actual === "vida") return C.enviar(res, 409, { ok: false, error: "ya-vida" });
    const host = "https://" + (req.headers.host || "lavidadeuncreativo.com");

    if (plan === "club") {
      if (actual === "club") return C.enviar(res, 409, { ok: false, error: "ya-suscrito" });
      const P = C.PLANES.club;
      const r = await C.mp("/preapproval", { method: "POST", body: JSON.stringify({
        reason: P.etiqueta,
        external_reference: u.id + "|club",
        payer_email: u.email,
        back_url: host + "/club?pago=listo",
        status: "pending",
        auto_recurring: { frequency: P.cada, frequency_type: "months", transaction_amount: P.monto, currency_id: "MXN" }
      }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.init_point) { console.error("MP preapproval", r.status, JSON.stringify(j).slice(0, 300)); return C.enviar(res, 502, { ok: false, error: "mercadopago" }); }
      await C.guardarSuscripcion({ user_id: u.id, plan: "club", estado: "pending", mp_preapproval_id: j.id });
      return C.enviar(res, 200, { ok: true, url: j.init_point, modo });
    }

    // De por vida: se aparta un lugar del lote actual por 30 minutos y se crea el cobro único.
    const lic = await C.rpc("club_reservar_licencia", { p_user: u.id });
    if (lic.error) return C.enviar(res, 409, { ok: false, error: lic.error });
    const vence = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    const r = await C.mp("/checkout/preferences", { method: "POST", body: JSON.stringify({
      items: [{ id: "vida-lote-" + lic.tanda, title: C.NOMBRE.vida + " · lote " + lic.tanda, quantity: 1, unit_price: +lic.precio, currency_id: "MXN" }],
      payer: { email: u.email },
      external_reference: "lic|" + lic.id,
      back_urls: { success: host + "/club?pago=listo", pending: host + "/club?pago=pendiente", failure: host + "/club?pago=fallo" },
      auto_return: "approved",
      expires: true, expiration_date_to: vence, date_of_expiration: vence,
      payment_methods: { installments: 1 },
      statement_descriptor: "LOSINQUIETOS"
    }) });
    const j = await r.json().catch(() => ({}));
    const url = modo === "prueba" ? (j.sandbox_init_point || j.init_point) : j.init_point;
    if (!r.ok || !url) {
      console.error("MP preference", r.status, JSON.stringify(j).slice(0, 300));
      await C.guardarLicencia(lic.id, { estado: "expired" }).catch(() => {});
      return C.enviar(res, 502, { ok: false, error: "mercadopago" });
    }
    await C.guardarLicencia(lic.id, { mp_preference_id: j.id });
    return C.enviar(res, 200, { ok: true, url, modo, tanda: lic.tanda, precio: +lic.precio });
  } catch (e) { console.error("suscribir", e && e.message); return C.enviar(res, 502, { ok: false, error: "red" }); }
};
