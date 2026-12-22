// Renueva la sesión del Club con el refresh token (las sesiones de Supabase duran una hora).
const C = require("../_club");
module.exports = async (req, res) => {
  if (!C.revisarPedido(req, res, "POST")) return;
  const t = String(C.cuerpo(req).refresh_token || "");
  if (!/^[\w.-]{8,512}$/.test(t)) return C.enviar(res, 400, { ok: false, error: "token" });
  try {
    const r = await C.sbAuth("/token?grant_type=refresh_token", { method: "POST", body: JSON.stringify({ refresh_token: t }) });
    if (!r.ok) return C.enviar(res, 401, { ok: false, error: "sesion" });
    const j = await r.json();
    return C.enviar(res, 200, { ok: true, access_token: j.access_token, refresh_token: j.refresh_token, expires_in: j.expires_in, email: j.user && j.user.email });
  } catch (e) { return C.enviar(res, 502, { ok: false, error: "red" }); }
};
