/* /club: muestra el estado de la cuenta, manda el enlace para entrar, inicia la suscripción en Mercado Pago
   y la cancela. Todo pasa por assets/club.js; el servidor decide planes, precios y permisos. */
(function () {
  "use strict";
  var d = document; if (!window.Club) return;
  function $(s) { return d.querySelector(s); }
  function $$(s) { return Array.prototype.slice.call(d.querySelectorAll(s)); }
  var NOMBRES = { gratis: "Gratis", comunidad: "Comunidad", club: "Club", anual: "Club anual", fundador: "Fundador" };
  var ERR = { correo: "Revisa tu correo, parece que le falta algo.", muchos: "Fueron muchos intentos. Espera unos minutos.", "club-sin-configurar": "El Club todavía no está conectado en esta versión.", sesion: "Entra con tu correo primero.", "ya-suscrito": "Ya tienes el Club activo.", "sin-cupo": "Ya se ocuparon los 50 lugares de Fundador.", "pagos-sin-configurar": "Los pagos todavía no están conectados.", "pagos-bloqueado": "Los pagos reales están apagados en esta versión.", mercadopago: "Mercado Pago no respondió. Intenta otra vez.", red: "Algo falló. Intenta otra vez." };
  function err(j) { return ERR[j && j.error] || ERR.red; }

  function fecha(iso) { try { return new Date(iso).toLocaleDateString("es-MX", { day: "numeric", month: "long" }); } catch (e) { return "—"; } }
  async function pintar() {
    var est = await Club.estado();
    var aviso = $("[data-aviso]");
    if (est && est.modo === "prueba") { aviso.hidden = false; aviso.textContent = "Vista previa: los pagos están en modo de prueba y no se cobra nada de verdad."; }
    else if (est && est.error === "club-sin-configurar") { aviso.hidden = false; aviso.textContent = "Vista previa: el Club todavía no está conectado, así que los botones aún no funcionan."; }
    if (est && est.ok) {
      var cupo = $("[data-cupo]"); if (cupo) cupo.textContent = est.fundador_libres > 0 ? "Quedan " + est.fundador_libres + " de 50" : "Sin lugares";
    }
    var con = !!(est && est.sesion);
    $("[data-sin-sesion]").hidden = con; $("[data-con-sesion]").hidden = !con;
    if (!con) return;
    $("[data-email]").textContent = est.email || "";
    $("[data-plan-actual]").textContent = NOMBRES[est.plan] || est.plan;
    var club = est.plan !== "comunidad";
    $("[data-restantes]").textContent = club ? "Sin límite" : "3 al mes";
    $("[data-cobro]").textContent = club && est.proximo_cobro ? fecha(est.proximo_cobro) : "—";
    $("[data-cancelar]").hidden = !(club && est.estado === "authorized");
  }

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
      if (!Club.sesion()) { alertar("Primero entra con tu correo y luego elige tu plan."); return; }
      var old = b.textContent; b.disabled = true; b.textContent = "Abriendo Mercado Pago…";
      var j = await Club.suscribir(b.getAttribute("data-plan"));
      if (!j.ok) { b.disabled = false; b.textContent = old; alertar(err(j)); }
    });
  });
  $$("[data-ir]").forEach(function (b) { b.addEventListener("click", function () { $("#cuenta").scrollIntoView({ behavior: "smooth" }); var i = $("#cl-email"); if (i) setTimeout(function () { i.focus(); }, 400); }); });

  var cancelar = $("[data-cancelar]");
  if (cancelar) cancelar.addEventListener("click", async function () {
    var msg = $("[data-msg2]");
    if (cancelar.getAttribute("data-seguro") !== "1") { cancelar.setAttribute("data-seguro", "1"); cancelar.textContent = "Sí, cancelar mi suscripción"; msg.textContent = "Tu Club sigue activo hasta el final del periodo que ya pagaste."; return; }
    cancelar.disabled = true;
    var j = await Club.cancelar();
    msg.textContent = j.ok ? "Listo, cancelaste tu suscripción." : err(j);
    cancelar.disabled = false; pintar();
  });
  var salir = $("[data-salir]");
  if (salir) salir.addEventListener("click", function () { Club.salir(); pintar(); });

  if (/[?&]pago=listo/.test(location.search)) alertar("Gracias. En cuanto Mercado Pago confirme el pago, tu Club se activa aquí.");
  pintar();
})();
