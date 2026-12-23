// Antes de cada descarga, la herramienta pregunta aquí si sale completa.
// Mensual, de por vida o dueño: completa, sin consultar Notion (el plan viene firmado en la sesión).
// Comunidad: 3 completas por mes, contadas en su fila de Notion. Sin cuenta: marca de agua / 30 s.
const C = require("../_club");
const N = require("../_notion");
module.exports = async (req, res) => {
  if (req.method === "POST" && !C.abierto()) return C.enviar(res, 200, { ok: true, completo: true, plan: "libre" });
  if (!C.revisarPedido(req, res, "POST")) return;
  const h = String(C.cuerpo(req).herramienta || "");
  if (!/^(sintetiko|codedaw)$/.test(h)) return C.enviar(res, 400, { ok: false, error: "herramienta" });
  const s = C.sesion(req);
  if (!s) return C.enviar(res, 200, { ok: true, completo: false, plan: "gratis" });
  if (s.p === "club" || s.p === "vida" || C.esDueno(s.e)) return C.enviar(res, 200, { ok: true, completo: true, plan: s.p });
  if (C.excede(req, 30, 60 * 1000, "exportar")) return C.enviar(res, 200, { ok: true, completo: false, plan: "gratis", restantes: 0 });
  try {
    const m = await N.obtener(s.e);
    const ahora = C.planDe(m, s.e); // por si pagó hace poco y su sesión todavía dice Comunidad
    if (ahora !== "gratis") return C.enviar(res, 200, { ok: true, completo: true, plan: ahora, renovar: true });
    const mes = C.mesActual(), usadas = m.mes === mes ? m.descargas : 0;
    if (usadas >= C.LIMITE_GRATIS) return C.enviar(res, 200, { ok: true, completo: false, plan: "gratis", restantes: 0 });
    await N.actualizar(m.id, { descargas: usadas + 1, mes });
    return C.enviar(res, 200, { ok: true, completo: true, plan: "gratis", restantes: C.LIMITE_GRATIS - usadas - 1 });
  } catch (e) { console.error("exportar", e && e.message); return C.enviar(res, 502, { ok: false, error: "red" }); }
};
