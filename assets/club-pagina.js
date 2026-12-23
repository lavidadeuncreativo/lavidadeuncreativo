/* /backstage · Backstage: estado de la cuenta, enlace para entrar, pago mensual o de por vida en Mercado Pago,
   cancelación y contador del lote de por vida. Todo pasa por assets/club.js; el servidor decide planes y precios. */
(function () {
  "use strict";
  var d = document; if (!window.Club) return;
  var N = window.CLUB_NOMBRE || {};
  function $(s) { return d.querySelector(s); }
  function $$(s) { return Array.prototype.slice.call(d.querySelectorAll(s)); }
  $$("[data-club]").forEach(function (el) { var k = el.getAttribute("data-club"); if (N[k]) el.textContent = N[k]; });
  var ERR = {
    correo: "Revisa tu correo, parece que le falta algo.", muchos: "Fueron muchos intentos. Espera unos minutos.",
    "club-sin-configurar": "Backstage todavía no está conectado en esta versión.", sesion: "Entra con tu correo primero.",
    "ya-suscrito": "Ya tienes el mensual activo.", "ya-vida": "Ya eres " + (N.vida || "de por vida") + ".", "ya-tiene": "Ya eres " + (N.vida || "de por vida") + ".",
    agotado: "Se acabaron los lugares de por vida por ahora.", "pagos-sin-configurar": "Los pagos todavía no están conectados.",
    "pagos-bloqueado": "Los pagos reales todavía están apagados.", "correo-sin-configurar": "El correo para entrar todavía no está conectado.", "correo-fallo": "No pude mandar el correo. Intenta otra vez.", enlace: "Ese enlace ya venció. Pide otro.", "sin-suscripcion": "No encontré tu suscripción mensual.", mercadopago: "Mercado Pago no respondió. Intenta otra vez.", red: "Algo falló. Intenta otra vez."
  };
  function err(j) { return ERR[j && j.error] || ERR.red; }
  function dinero(n) { return "$" + Number(n).toLocaleString("es-MX", { maximumFractionDigits: 0 }); }
  function fecha(iso) { try { return new Date(iso).toLocaleDateString("es-MX", { day: "numeric", month: "long" }); } catch (e) { return "—"; } }

  function lote(t) {
    var btn = $("[data-plan=vida]");
    if (!t) { $("[data-lote]").textContent = "Agotado por ahora"; $("[data-quedan]").textContent = "Avísame y te escribo cuando salga otro lote."; $("[data-barra]").style.width = "100%"; if (btn) btn.disabled = true; return; }
    $("[data-lote]").textContent = "Lote " + t.tanda + " · " + t.cupo + " lugares";
    $("[data-precio-vida]").textContent = dinero(t.precio);
    $("[data-quedan]").textContent = "Quedan " + t.quedan + " de " + t.cupo + " en este lote";
    $("[data-barra]").style.width = Math.round(100 * (t.cupo - t.quedan) / t.cupo) + "%";
  }

  async function pintar() {
    var lleg = Club.llegada && Club.llegada();
    if (lleg) { var lj = await lleg; if (lj && !lj.ok) alertar(lj.error === "enlace" ? "Ese enlace ya venció. Pide otro." : err(lj)); }
    var est = await Club.estado();
    var aviso = $("[data-aviso]");
    if (est && est.modo === "prueba") { aviso.hidden = false; aviso.textContent = "Vista previa: los pagos están en modo de prueba y no se cobra nada de verdad."; }
    else if (est && est.error === "club-sin-configurar") { aviso.hidden = false; aviso.textContent = "Vista previa: Backstage todavía no está conectado, así que los botones aún no funcionan."; }
    if (est && est.ok) lote(est.tanda);
    var con = !!(est && est.sesion);
    $("[data-sin-sesion]").hidden = con; $("[data-con-sesion]").hidden = !con;
    if (!con) return;
    $("[data-email]").textContent = est.email || "";
    $("[data-plan-actual]").textContent = est.nombre_plan || est.plan;
    $("[data-restantes]").textContent = est.plan === "gratis" ? "3 al mes" : "Sin límite";
    $("[data-cobro]").textContent = est.plan === "club" ? "Cada mes" : "—";
    $("[data-cancelar]").hidden = est.plan !== "club";
    $$("[data-plan]").forEach(function (b) {
      var p = b.getAttribute("data-plan");
      if (est.plan === "vida" || (est.plan === "club" && p === "club")) { b.disabled = true; b.textContent = "Ya lo tienes"; }
    });
  }

  /* Mientras Backstage no abre: los botones piden avisar y la cuenta se cambia por un formulario de "te aviso". */
  var CERRADO = false;
  function pronto() {
    CERRADO = true;
    var aviso = $("[data-aviso]");
    aviso.hidden = false; aviso.textContent = "Backstage abre muy pronto. Deja tu correo y te aviso el día que abra. Mientras, las herramientas siguen completas y gratis.";
    $$("[data-plan],[data-ir]").forEach(function (b) { b.disabled = false; b.textContent = "Avísame cuando abra"; });
    var h = $("#cuh"); if (h) h.textContent = "Te aviso cuando abra";
    $("[data-sin-sesion]").hidden = true; $("[data-con-sesion]").hidden = true;
    var p = $("[data-pronto]"); if (p) p.hidden = false;
  }
  function irAvisar() { $("#cuenta").scrollIntoView({ behavior: "smooth" }); var i = $("#cl-aviso"); if (i) setTimeout(function () { i.focus(); }, 400); }

  var f = $("[data-entrar]");
  if (f) f.addEventListener("submit", async function (e) {
    e.preventDefault();
    var msg = $("[data-msg]"), btn = f.querySelector("button");
    if (f.sitio.value) return;
    btn.disabled = true; msg.textContent = "Mandando…";
    var j = await Club.entrar(f.email.value.trim());
    btn.disabled = false;
    msg.textContent = j.ok ? "Listo. Revisa tu correo y abre el enlace desde este mismo navegador." : err(j);
  });

  function alertar(t) { var m = $("[data-con-sesion]").hidden ? $("[data-msg]") : $("[data-msg2]"); m.textContent = t; $("#cuenta").scrollIntoView({ behavior: "smooth" }); }
  $$("[data-plan]").forEach(function (b) {
    b.addEventListener("click", async function () {
      if (CERRADO) { irAvisar(); return; }
      if (!Club.sesion()) { alertar("Primero entra con tu correo y luego elige tu plan."); return; }
      var old = b.textContent; b.disabled = true; b.textContent = "Abriendo Mercado Pago…";
      var j = await Club.suscribir(b.getAttribute("data-plan"));
      if (!j.ok) { b.disabled = false; b.textContent = old; alertar(err(j)); pintar(); }
    });
  });
  $$("[data-ir]").forEach(function (b) { b.addEventListener("click", function () { if (CERRADO) { irAvisar(); return; } $("#cuenta").scrollIntoView({ behavior: "smooth" }); var i = $("#cl-email"); if (i) setTimeout(function () { i.focus(); }, 400); }); });

  var cancelar = $("[data-cancelar]");
  if (cancelar) cancelar.addEventListener("click", async function () {
    var msg = $("[data-msg2]");
    if (cancelar.getAttribute("data-seguro") !== "1") { cancelar.setAttribute("data-seguro", "1"); cancelar.textContent = "Sí, cancelar mi suscripción"; msg.textContent = "Tu mensual sigue activo hasta el final del periodo que ya pagaste."; return; }
    cancelar.disabled = true;
    var j = await Club.cancelar();
    msg.textContent = j.ok ? "Listo, cancelaste tu suscripción." : err(j);
    cancelar.disabled = false; pintar();
  });
  var salir = $("[data-salir]");
  if (salir) salir.addEventListener("click", function () { Club.salir(); pintar(); });

  var q = location.search;
  if (/[?&]pago=listo/.test(q)) {
    alertar("Gracias. En cuanto Mercado Pago confirme el pago, tu plan se activa aquí.");
    // Revisa unas veces si ya llegó el aviso de pago, para que el plan se vea sin esperar la hora de la sesión.
    var veces = 0, revisar = async function () { if (!Club.sesion() || ++veces > 6) return; var n = await Club.renovar(); if (n && n.plan !== "gratis") { pintar(); alertar("Listo, ya eres " + (n.plan === "vida" ? (N.vida || "de por vida") : (N.mensual || "de Backstage")) + "."); } else setTimeout(revisar, 5000); };
    setTimeout(revisar, 3000);
  }
  else if (/[?&]pago=pendiente/.test(q)) alertar("Tu pago quedó pendiente. Cuando Mercado Pago lo confirme, se activa aquí.");
  else if (/[?&]pago=fallo/.test(q)) alertar("El pago no se completó. Puedes intentarlo otra vez.");
  fetch("/api/club/abierto", { headers: { Accept: "application/json" } })
    .then(function (r) { return r.json(); })
    .then(function (j) { if (j && j.ok && j.abierto) pintar(); else pronto(); })
    .catch(function () { pronto(); });
})();
