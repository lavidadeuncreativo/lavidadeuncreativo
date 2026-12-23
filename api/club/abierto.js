// ¿Backstage ya abrió? Solo revisa si están las llaves; no toca Notion ni Mercado Pago.
const C = require("../_club");
module.exports = (req, res) => {
  if (req.method !== "GET") { res.setHeader("Allow", "GET"); return C.enviar(res, 405, { ok: false, error: "metodo" }); }
  return C.enviar(res, 200, { ok: true, abierto: C.abierto() });
};
