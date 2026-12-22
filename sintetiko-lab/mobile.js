/* Sintétiko Lab en celular, pensado para editar sin estorbos:
   - La foto ocupa toda la pantalla y los controles flotan encima en vidrio translúcido, con pestañas abajo.
   - Mientras mueves un control, el panel casi desaparece y solo queda ese control, para que veas el cambio.
   - Los controles se deslizan desde cualquier parte del renglón, sin tener que "agarrar" nada primero.
     Deslizar de lado cambia el valor; deslizar hacia arriba o abajo hace scroll. Doble toque lo regresa a su valor normal.
   - Mantén presionada la foto para ver la original.
   Solo actúa en pantallas de 900 px o menos; en compu todo queda igual. */
(function () {
  "use strict";
  var mq = window.matchMedia("(max-width:900px)");
  var $ = function (id) { return document.getElementById(id); };
  var app = $("app"), stage = document.querySelector(".stage"), vw = document.querySelector(".vw"), view = $("view");
  var wcol = document.querySelector(".wcol"), tools = document.querySelector(".tools"), insp = document.querySelector(".insp");
  var zoom = document.querySelector(".zoom"), cmpBtn = $("cmp");
  if (!app || !stage || !vw) return;

  // Lugar original de cada pieza, para regresarlas cuando la pantalla vuelve a ser grande
  var home = [wcol, tools, insp, zoom].filter(Boolean).map(function (el) { return [el, el.parentNode, el.nextSibling]; });

  var secs = document.querySelectorAll(".insp .g"), names = ["luz", "color", "efectos"];
  secs.forEach(function (s, i) { if (!s.dataset.mt && names[i]) s.dataset.mt = names[i]; }); // las secciones ya traen su pestaña

  var ICON = {
    looks: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
    luz: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    color: '<path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-1 2-2 0-.6-.3-1-.6-1.4-.4-.4-.6-.8-.6-1.4 0-1 .9-1.7 2-1.7H17a4 4 0 0 0 4-4c0-4.3-4-7.5-9-7.5Z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="14.5" cy="7" r="1"/>',
    efectos: '<path d="m12 3 1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8Z"/><path d="M19 15v4M17 17h4"/>',
    crop: '<path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/>',
    frame: '<rect x="3" y="3" width="18" height="18" rx="2"/><rect x="7" y="7" width="10" height="8" rx="1"/>'
  };
  var TABS = [["looks", "Looks"], ["luz", "Luz"], ["color", "Color"], ["efectos", "Efectos"], ["crop", "Recorte"], ["frame", "Marco"]];

  var sheet = document.createElement("div"); sheet.className = "msheet";
  var nav = document.createElement("nav"); nav.className = "mb"; nav.setAttribute("aria-label", "Controles de edición");
  nav.innerHTML = TABS.map(function (t) {
    return '<button type="button" data-t="' + t[0] + '" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + ICON[t[0]] + "</svg><span>" + t[1] + "</span></button>";
  }).join("");
  var hint = document.createElement("div"); hint.className = "mhint"; hint.textContent = "Mantén presionada la foto para ver la original";

  function modeBtn(m) { return document.querySelector('#mode button[data-m="' + m + '"]'); }
  function setTab(t, keepOpen) {
    var cur = document.body.dataset.mt, closed = document.body.classList.contains("mclosed");
    // Tocar la pestaña abierta la cierra para ver la foto completa
    document.body.classList.toggle("mclosed", cur === t && !keepOpen && !closed);
    document.body.dataset.mt = t;
    nav.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.t === t && !document.body.classList.contains("mclosed")); });
    var want = t === "crop" ? "crop" : t === "frame" ? "frame" : "look";
    var b = modeBtn(want);
    if (b && b.getAttribute("aria-pressed") !== "true") b.click();
    sheet.scrollTop = 0;
  }
  nav.addEventListener("click", function (e) { var b = e.target.closest("button[data-t]"); if (b) setTab(b.dataset.t); });

  var modeEl = $("mode");
  if (modeEl) new MutationObserver(function () {
    if (!mq.matches) return;
    var on = modeEl.querySelector('[aria-pressed="true"]'); if (!on) return;
    var m = on.dataset.m, t = document.body.dataset.mt;
    if (m === "crop" && t !== "crop") setTab("crop", true);
    else if (m === "frame" && t !== "frame") setTab("frame", true);
  }).observe(modeEl, { subtree: true, attributes: true, attributeFilter: ["aria-pressed"] });

  // ---------- Mientras ajustas, el panel se vuelve transparente ----------
  var tweakT;
  function tweak(on, row) {
    clearTimeout(tweakT);
    if (on) { document.body.classList.add("tweak"); if (row) row.classList.add("act"); }
    else tweakT = setTimeout(function () {
      document.body.classList.remove("tweak");
      document.querySelectorAll(".msheet .act").forEach(function (r) { r.classList.remove("act"); });
    }, 220);
  }

  // ---------- Deslizar desde cualquier parte del renglón ----------
  var g = null, lastTap = { t: 0, row: null };
  sheet.addEventListener("pointerdown", function (e) {
    if (!mq.matches) return;
    var row = e.target.closest(".rr, .fr"); if (!row || e.target.closest(".rv")) return;
    var inp = row.querySelector('input[type="range"]'); if (!inp) return;
    var track = row.querySelector(".rt") || row;
    g = { row: row, inp: inp, x: e.clientX, y: e.clientY, v: +inp.value, on: false, id: e.pointerId,
          min: +inp.min, max: +inp.max, step: +inp.step || 1, w: Math.max(120, track.getBoundingClientRect().width) };
  });
  sheet.addEventListener("pointermove", function (e) {
    if (!g || e.pointerId !== g.id) return;
    var dx = e.clientX - g.x, dy = e.clientY - g.y;
    if (!g.on) {
      if (Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx)) { g = null; return; } // es scroll
      if (Math.abs(dx) < 6) return;
      g.on = true; g.x = e.clientX; dx = 0;
      try { g.row.setPointerCapture(e.pointerId); } catch (x) {}
      tweak(true, g.row);
    }
    e.preventDefault();
    // Casi dos anchos de renglón recorren todo el rango: más fino, y se detiene un poquito en el cero
    var v = g.v + dx * (g.max - g.min) / (g.w * 1.8);
    v = Math.round(v / g.step) * g.step;
    if (g.min < 0 && Math.abs(v) < (g.max - g.min) * 0.012) v = 0;
    v = Math.max(g.min, Math.min(g.max, v));
    if (v !== +g.inp.value) {
      if (v === 0 && +g.inp.value !== 0 && navigator.vibrate) navigator.vibrate(6);
      g.inp.value = v; g.inp.dispatchEvent(new Event("input", { bubbles: true }));
    }
  }, { passive: false });
  function endDrag(e) {
    if (!g) return;
    var wasDrag = g.on, row = g.row, inp = g.inp; g = null;
    if (wasDrag) { inp.dispatchEvent(new Event("change", { bubbles: true })); tweak(false); return; }
    // Doble toque: regresa el control a su valor normal
    var now = Date.now();
    if (e && e.type === "pointerup" && lastTap.row === row && now - lastTap.t < 320) {
      var d = inp.defaultValue !== "" ? +inp.defaultValue : 0;
      inp.value = d; inp.dispatchEvent(new Event("input", { bubbles: true })); inp.dispatchEvent(new Event("change", { bubbles: true }));
      lastTap = { t: 0, row: null };
    } else lastTap = { t: now, row: row };
  }
  sheet.addEventListener("pointerup", endDrag);
  sheet.addEventListener("pointercancel", endDrag);
  // El disco del recorte y la rueda de rollos también vuelven transparente el panel
  sheet.addEventListener("pointerdown", function (e) { if (mq.matches && e.target.closest("#dial, #wheel")) tweak(true); });
  addEventListener("pointerup", function () { if (document.body.classList.contains("tweak") && !g) tweak(false); });
  addEventListener("pointercancel", function () { if (!g) tweak(false); });

  // ---------- Mantén presionada la foto para ver la original ----------
  var lp = null;
  function cmpOn() { if (cmpBtn) cmpBtn.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })); document.body.classList.add("orig"); }
  function cmpOff() { if (cmpBtn) cmpBtn.dispatchEvent(new PointerEvent("pointerup", { bubbles: true })); document.body.classList.remove("orig"); }
  if (view) {
    view.addEventListener("pointerdown", function (e) {
      if (!mq.matches || document.body.dataset.mt === "crop" || e.target.closest(".zoom")) return;
      lp = { x: e.clientX, y: e.clientY, on: false, t: setTimeout(function () { if (lp) { lp.on = true; cmpOn(); hideHint(); } }, 180) };
    });
    view.addEventListener("pointermove", function (e) {
      if (lp && !lp.on && Math.hypot(e.clientX - lp.x, e.clientY - lp.y) > 10) { clearTimeout(lp.t); lp = null; }
    });
    ["pointerup", "pointercancel", "pointerleave"].forEach(function (t) {
      view.addEventListener(t, function () { if (!lp) return; clearTimeout(lp.t); if (lp.on) cmpOff(); lp = null; });
    });
    view.addEventListener("contextmenu", function (e) { if (mq.matches) e.preventDefault(); });
  }
  var HK = "sl-hint-orig";
  function hideHint() { hint.classList.remove("on"); try { localStorage.setItem(HK, "1"); } catch (x) {} }
  function maybeHint() {
    var seen = false; try { seen = !!localStorage.getItem(HK); } catch (x) {}
    if (seen || app.classList.contains("empty")) return;
    hint.classList.add("on"); setTimeout(function () { hint.classList.remove("on"); }, 4200);
  }

  // ---------- Acomodo ----------
  // La foto se acomoda en el espacio libre arriba del panel; con el panel cerrado usa toda la pantalla
  var navObs = window.ResizeObserver ? new ResizeObserver(function () {
    app.style.setProperty("--mbh", nav.offsetHeight + "px");
    app.style.setProperty("--shh", sheet.offsetHeight + "px");
  }) : null;
  function apply() {
    var m = mq.matches;
    document.body.classList.toggle("mob", m);
    if (m) {
      if (!sheet.parentNode) app.appendChild(sheet);
      if (!nav.parentNode) app.appendChild(nav);
      if (!hint.parentNode) vw.appendChild(hint);
      [wcol, tools, insp].forEach(function (el) { if (el && el.parentNode !== sheet) sheet.appendChild(el); });
      if (zoom && zoom.parentNode !== vw) vw.appendChild(zoom);
      if (navObs) { navObs.observe(nav); navObs.observe(sheet); }
      app.style.setProperty("--mbh", nav.offsetHeight + "px");
      if (!document.body.dataset.mt) setTab("looks", true);
    } else {
      home.forEach(function (h) { if (h[0].parentNode !== h[1]) h[1].insertBefore(h[0], h[2] && h[2].parentNode === h[1] ? h[2] : null); });
      if (sheet.parentNode) sheet.remove();
      if (nav.parentNode) nav.remove();
    }
  }
  (mq.addEventListener ? mq.addEventListener("change", apply) : mq.addListener(apply));
  apply();
  // La primera vez que carga una foto, explicamos el gesto de ver la original
  new MutationObserver(function () { if (mq.matches && !app.classList.contains("empty")) setTimeout(maybeHint, 900); })
    .observe(app, { attributes: true, attributeFilter: ["class"] });
})();
