// Antes de cada descarga, la herramienta pregunta aquí si sale completa.
// El servidor decide y lo cuenta (función club_exportar en Supabase). Sin cuenta: sale con marca de agua / 30 s.
const C = require("../_club");
module.exports = async (req, res) => {
  if (!C.revisarPedido(req, res, "POST")) return;
  const h = String(C.cuerpo(req).herramienta || "");
  if (!/^(sintetiko|codedaw)$/.test(h)) return C.enviar(res, 400, { ok: false, error: "herramienta" });
  try {
    const u = await C.usuario(req);
    if (!u) return C.enviar(res, 200, { ok: true, completo: false, plan: "gratis" });
    if (C.esDueno(u)) return C.enviar(res, 200, { ok: true, completo: true, plan: "vida" });
    const r = await C.rpc("club_exportar", { p_user: u.id, p_herramienta: h });
    return C.enviar(res, 200, Object.assign({ ok: true }, r));
  } catch (e) { console.error("exportar", e && e.message); return C.enviar(res, 502, { ok: false, error: "red" }); }
};
