/* Sintétiko Lab en celular: la foto siempre a la vista y los controles en una barra de pestañas abajo,
   como en las apps grandes de edición. Solo actúa en pantallas de 900 px o menos. */
(function () {
  "use strict";
  var mq = window.matchMedia("(max-width:900px)");
  var $ = function (id) { return document.getElementById(id); };
  var app = $("app"), vw = document.querySelector(".vw"), zoom = document.querySelector(".zoom");
  var zoomHome = zoom && zoom.parentNode, zoomNext = zoom && zoom.nextSibling;
  if (!app || !vw) return;

  // Las secciones del panel derecho (Luz, Color, Efectos) se vuelven pestañas
  var secs = document.querySelectorAll(".insp .g");
  var names = ["luz", "color", "efectos"];
  secs.forEach(function (s, i) { if (names[i]) s.dataset.mt = names[i]; });

  var ICON = {
    looks: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
    luz: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    color: '<path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-1 2-2 0-.6-.3-1-.6-1.4-.4-.4-.6-.8-.6-1.4 0-1 .9-1.7 2-1.7H17a4 4 0 0 0 4-4c0-4.3-4-7.5-9-7.5Z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="14.5" cy="7" r="1"/>',
    efectos: '<path d="m12 3 1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8Z"/><path d="M19 15v4M17 17h4"/>',
    crop: '<path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/>',
    frame: '<rect x="3" y="3" width="18" height="18" rx="2"/><rect x="7" y="7" width="10" height="8" rx="1"/>'
  };
  var TABS = [["looks", "Looks"], ["luz", "Luz"], ["color", "Color"], ["efectos", "Efectos"], ["crop", "Recorte"], ["frame", "Marco"]];

  var nav = document.createElement("nav");
  nav.className = "mb"; nav.setAttribute("aria-label", "Controles de edición");
  nav.innerHTML = TABS.map(function (t) {
    return '<button type="button" data-t="' + t[0] + '" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + ICON[t[0]] + "</svg><span>" + t[1] + "</span></button>";
  }).join("");
  app.appendChild(nav);

  function modeBtn(m) { return document.querySelector('#mode button[data-m="' + m + '"]'); }
  function setTab(t, keepOpen) {
    var cur = document.body.dataset.mt;
    // Tocar la pestaña abierta la cierra para ver la foto completa
    if (cur === t && !keepOpen && !document.body.classList.contains("mclosed")) document.body.classList.add("mclosed");
    else document.body.classList.remove("mclosed");
    document.body.dataset.mt = t;
    nav.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.t === t && !document.body.classList.contains("mclosed")); });
    var want = t === "crop" ? "crop" : t === "frame" ? "frame" : "look";
    var b = modeBtn(want);
    if (b && b.getAttribute("aria-pressed") !== "true") b.click();
    var p = document.querySelector(".insp"); if (p) p.scrollTop = 0;
  }
  nav.addEventListener("click", function (e) { var b = e.target.closest("button[data-t]"); if (b) setTab(b.dataset.t); });

  // Si el modo cambia por otro lado (atajos), la pestaña lo sigue
  var modeEl = $("mode");
  if (modeEl) new MutationObserver(function () {
    if (!mq.matches) return;
    var on = modeEl.querySelector('[aria-pressed="true"]'); if (!on) return;
    var m = on.dataset.m, t = document.body.dataset.mt;
    if (m === "crop" && t !== "crop") setTab("crop", true);
    else if (m === "frame" && t !== "frame") setTab("frame", true);
  }).observe(modeEl, { subtree: true, attributes: true, attributeFilter: ["aria-pressed"] });

  // El zoom y el "antes / después" flotan sobre la foto en celular
  function place() {
    if (!zoom) return;
    if (mq.matches) { if (zoom.parentNode !== vw) vw.appendChild(zoom); }
    else if (zoom.parentNode !== zoomHome) zoomHome.insertBefore(zoom, zoomNext);
  }
  function apply() {
    document.body.classList.toggle("mob", mq.matches);
    if (mq.matches && !document.body.dataset.mt) setTab("looks", true);
    place();
  }
  (mq.addEventListener ? mq.addEventListener("change", apply) : mq.addListener(apply));
  apply();
})();
