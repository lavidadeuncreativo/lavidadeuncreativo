/* Club de lavidadeuncreativo · cliente para el navegador.
   Guarda la sesión (Supabase Auth) en este navegador y habla solo con /api/club/* del propio sitio.
   Las herramientas llaman Club.permiso("sintetiko" | "codedaw") antes de descargar: el servidor decide si la
   exportación sale completa y la cuenta. Sin cuenta o si algo falla, sale la versión gratis (marca de agua o 30 s).
   Uso: window.Club.entrar(correo), .estado(), .permiso(h), .suscribir(plan), .cancelar(), .salir(), .sesion() */
(function () {
  "use strict";
  var KEY = "lvdc-club-sesion";
  function leer() { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; } }
  function guardar(s) { try { if (s) localStorage.setItem(KEY, JSON.stringify(s)); else localStorage.removeItem(KEY); } catch (e) {} }

  /* Al volver del enlace del correo, la sesión viene en la dirección (#access_token=...). Se guarda y se borra de ahí. */
  (function () {
    var h = location.hash || "";
    if (h.indexOf("access_token=") < 0) return;
    var p = new URLSearchParams(h.slice(1));
    if (p.get("access_token") && p.get("refresh_token")) {
      guardar({ access_token: p.get("access_token"), refresh_token: p.get("refresh_token"), expira: Date.now() + (+p.get("expires_in") || 3600) * 1000 });
    }
    history.replaceState(null, "", location.pathname + location.search);
  })();

  async function renovar(s) {
    try {
      var r = await fetch("/api/club/renovar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ refresh_token: s.refresh_token }) });
      if (!r.ok) { guardar(null); return null; }
      var j = await r.json();
      var n = { access_token: j.access_token, refresh_token: j.refresh_token, expira: Date.now() + (j.expires_in || 3600) * 1000, email: j.email };
      guardar(n); return n;
    } catch (e) { return s; }
  }
  async function token() {
    var s = leer(); if (!s) return null;
    if (Date.now() > (s.expira || 0) - 60000) s = await renovar(s);
    return s && s.access_token;
  }
  async function api(ruta, metodo, datos) {
    var t = await token(), h = { "Content-Type": "application/json" };
    if (t) h.Authorization = "Bearer " + t;
    var r = await fetch("/api/club/" + ruta, { method: metodo || "GET", headers: h, body: datos ? JSON.stringify(datos) : undefined });
    var j = await r.json().catch(function () { return {}; });
    if (r.status === 401 && t) { var s = leer(); if (s && await renovar(s)) return api(ruta, metodo, datos); }
    j.status = r.status; return j;
  }

  window.Club = {
    sesion: function () { return !!leer(); },
    entrar: function (email) { return api("entrar", "POST", { email: email }); },
    estado: function () { return api("estado"); },
    permiso: async function (herramienta) {
      try {
        var j = await api("exportar", "POST", { herramienta: herramienta });
        return j && j.ok ? j : { completo: false, plan: "gratis" };
      } catch (e) { return { completo: false, plan: "gratis" }; }
    },
    suscribir: async function (plan) {
      var j = await api("suscribir", "POST", { plan: plan });
      if (j.ok && j.url && /^https:\/\/([a-z0-9-]+\.)*mercadopago\.com(\.mx)?\//.test(j.url)) { location.href = j.url; }
      return j;
    },
    cancelar: function () { return api("cancelar", "POST", {}); },
    salir: function () { guardar(null); }
  };
})();
