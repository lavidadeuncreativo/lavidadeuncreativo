/* /comunidad y /sintetiko: precarga de 9 puntos con el nombre y prepara la animación de entrada (html.fx).
   Va en el <head> sin defer. Sale una vez por visita, mínimo 900 ms, se va con un fade de 0.6 s cuando la página está lista.
   Con "reducir movimiento" no hay precarga ni animaciones. */
(function () {
  "use strict";
  var d = document, html = d.documentElement, yo = d.currentScript;
  /* El nombre que sale debajo de los puntos: data-nombre en la etiqueta del script (por defecto, lavidadeuncreativo.) */
  var nombre = (yo && yo.getAttribute("data-nombre")) || "lavidadeuncreativo";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) { html.classList.add("fx-reduce"); window.__cmPreDone = true; return; }
  html.classList.add("fx");
  /* Red de seguridad: si el script de efectos no carga, que el contenido se vea igual */
  setTimeout(function () { if (!window.cmFx) html.classList.remove("fx"); }, 3500);

  var KEY = "pl-seen" + location.pathname.replace(/\W+/g, "-"), ver = false;
  try { ver = !sessionStorage.getItem(KEY); sessionStorage.setItem(KEY, "1"); } catch (e) {}
  if (!ver) { window.__cmPreDone = true; return; }

  html.classList.add("cpre-on");
  var st = d.createElement("style");
  st.textContent =
    "html.cpre-on body{overflow:hidden}" +
    ".cpre{position:fixed;inset:0;z-index:2147483645;background:#fff;color:#111;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;transition:opacity .6s ease}" +
    ".cpre.fuera{opacity:0;pointer-events:none}" +
    ".cpre-dots{display:flex;gap:5px}" +
    ".cpre-dots i{width:6px;height:6px;border-radius:50%;background:currentColor;opacity:.15;animation:cpreLate 1.2s ease-in-out infinite}" +
    "@keyframes cpreLate{0%,100%{opacity:.15;transform:scale(1)}40%{opacity:1;transform:scale(1.3)}}" +
    ".cpre-n{margin:0;font:400 clamp(26px,5vw,40px)/1 \"Instrument Serif\",Georgia,serif;letter-spacing:-.02em;animation:cpreRv .9s cubic-bezier(.22,1,.36,1) .18s both}" +
    ".cpre-n span{color:#C8361F}" +
    "@keyframes cpreRv{from{opacity:0;transform:translateY(12px);filter:blur(6px)}to{opacity:1;transform:none;filter:none}}";
  d.head.appendChild(st);

  var t0 = Date.now(), pre, listo = false;
  function poner() {
    pre = d.createElement("div");
    pre.className = "cpre"; pre.setAttribute("role", "presentation");
    var dots = "";
    for (var i = 0; i < 9; i++) dots += '<i style="animation-delay:' + (i * 60) + 'ms"></i>';
    pre.innerHTML = '<div class="cpre-dots">' + dots + '</div><p class="cpre-n"></p>';
    var n = pre.querySelector(".cpre-n"); n.textContent = nombre; var punto = d.createElement("span"); punto.textContent = "."; n.appendChild(punto);
    d.body.appendChild(pre);
  }
  function quitar() {
    if (listo) return; listo = true;
    var espera = Math.max(0, 900 - (Date.now() - t0));
    setTimeout(function () {
      window.__cmPreDone = true;
      window.dispatchEvent(new Event("cm:listo"));
      html.classList.remove("cpre-on");
      if (pre) { pre.classList.add("fuera"); setTimeout(function () { pre.remove(); }, 650); }
    }, espera);
  }
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", poner); else poner();
  if (d.readyState === "complete") quitar(); else window.addEventListener("load", quitar);
  setTimeout(quitar, 4000); /* que nunca se quede pegada */
})();
