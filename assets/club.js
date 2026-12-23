/* Backstage (el club) · cliente para el navegador.
   Guarda la sesión firmada por el servidor en este navegador y habla solo con /api/club/* del propio sitio.
   Las herramientas llaman Club.permiso("sintetiko" | "codedaw") antes de descargar: el servidor decide si la
   exportación sale completa. Sin cuenta o si algo falla, sale la versión gratis (marca de agua o 30 s).
   Uso: window.Club.entrar(correo), .estado(), .permiso(h), .suscribir(plan), .cancelar(), .salir(), .sesion(), .renovar() */
(function () {
  "use strict";
  var KEY = "lvdc-club-sesion";
  function leer() { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; } }
  function guardar(s) { try { if (s) localStorage.setItem(KEY, JSON.stringify(s)); else localStorage.removeItem(KEY); } catch (e) {} }
  function deRespuesta(j) { return { sesion: j.sesion, renovar: j.renovar, expira: Date.now() + (j.expira_en || 3600) * 1000, email: j.email, plan: j.plan }; }

  /* Al volver del enlace del correo, la ficha viene en la dirección (#acceso=...). Se cambia por una sesión y se borra de ahí. */
  var llegando = null;
  (function () {
    var m = /[#&]acceso=([\w.-]+)/.exec(location.hash || "");
    if (!m) return;
    history.replaceState(null, "", location.pathname + location.search);
    llegando = fetch("/api/club/verificar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ acceso: m[1] }) })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (j && j.ok) guardar(deRespuesta(j)); return j; })
      .catch(function () { return { ok: false, error: "red" }; });
  })();

  async function renovar(s) {
    s = s || leer(); if (!s) return null;
    try {
      var r = await fetch("/api/club/renovar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ renovar: s.renovar }) });
      if (r.status === 401) { guardar(null); return null; }
      if (!r.ok) return s;
      var n = deRespuesta(await r.json()); guardar(n); return n;
    } catch (e) { return s; }
  }
  async function token() {
    if (llegando) await llegando;
    var s = leer(); if (!s) return null;
    if (Date.now() > (s.expira || 0) - 60000) s = await renovar(s);
    return s && s.sesion;
  }
  async function api(ruta, metodo, datos, otra) {
    var t = await token(), h = { "Content-Type": "application/json" };
    if (t) h.Authorization = "Bearer " + t;
    var r = await fetch("/api/club/" + ruta, { method: metodo || "GET", headers: h, body: datos ? JSON.stringify(datos) : undefined });
    var j = await r.json().catch(function () { return {}; });
    if (r.status === 401 && t && !otra && await renovar()) return api(ruta, metodo, datos, true);
    j.status = r.status; return j;
  }

  window.Club = {
    llegada: function () { return llegando; },
    sesion: function () { return !!leer(); },
    renovar: function () { return renovar(); },
    entrar: function (email) { return api("entrar", "POST", { email: email }); },
    estado: function () { return api("estado"); },
    permiso: async function (herramienta) {
      try {
        var j = await api("exportar", "POST", { herramienta: herramienta });
        if (j && j.renovar) renovar();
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
