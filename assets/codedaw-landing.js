/* /codedaw: entrada escalonada, campo de puntos tipo halftone detrás de la captura, dibujitos de puntos de cada
   función (adaptados de la landing original de CodeDaw), captura en modo claro u oscuro y el código que se ilumina
   como si sonara. Pausa fuera de pantalla y con la pestaña oculta; con "reducir movimiento" todo queda quieto. */
(function () {
  "use strict";
  var d = document, html = d.documentElement;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function $$(s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); }
  var oculto = d.hidden;
  d.addEventListener("visibilitychange", function () { oculto = d.hidden; });
  function tinta(el) { return getComputedStyle(el).color; }

  /* ---------- Entrada escalonada ---------- */
  if (!reduce && "IntersectionObserver" in window) {
    html.classList.add("cd-rv");
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        $$("[data-rv]", e.target).forEach(function (el, i) { el.style.setProperty("--i", i); el.classList.add("on"); });
        io.unobserve(e.target);
      });
    }, { threshold: 0.12 });
    $$("[data-rv-grupo]").forEach(function (g) { io.observe(g); });
  }

  /* ---------- Lienzos: tamaño con buena resolución ---------- */
  function preparar(cv) {
    var w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return null;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    var c = cv.getContext("2d"); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
    return { c: c, w: w, h: h };
  }
  function visible(el, cb) {
    if (!("IntersectionObserver" in window)) { cb(true); return; }
    new IntersectionObserver(function (es) { cb(es[0].isIntersecting); }).observe(el);
  }

  /* ---------- Campo de puntos detrás de la captura ---------- */
  $$("[data-dots]").forEach(function (cv) {
    var ver = false; visible(cv, function (v) { ver = v; });
    function cuadro(t) {
      var p = preparar(cv); if (!p) return;
      var c = p.c, g = 14, cols = Math.ceil(p.w / g), rows = Math.ceil(p.h / g);
      c.fillStyle = tinta(cv);
      for (var i = 0; i < cols; i++) for (var j = 0; j < rows; j++) {
        var nx = i / cols, ny = j / rows;
        var v = 0.5 + 0.25 * Math.sin(nx * 6 + t * 0.35) + 0.25 * Math.sin(ny * 5 - t * 0.25 + nx * 3);
        v *= Math.min(1, Math.min(nx, 1 - nx, ny, 1 - ny) * 5); /* se desvanece en las orillas */
        if (v < 0.08) continue;
        c.globalAlpha = 0.15 + 0.6 * v; c.beginPath(); c.arc(i * g + g / 2, j * g + g / 2, 0.6 + v * 2.2, 0, 6.3); c.fill();
      }
      c.globalAlpha = 1;
    }
    if (reduce) { cuadro(0); window.addEventListener("resize", function () { cuadro(0); }); return; }
    var ult = 0;
    (function loop(now) { if (ver && !oculto && now - ult > 60) { ult = now; cuadro(now / 1000); } requestAnimationFrame(loop); })(0);
  });

  /* ---------- Dibujitos de puntos de cada función ---------- */
  var fcv = $$(".cd-f canvas");
  function dibujo(cv, t) {
    var p = preparar(cv); if (!p) return;
    var c = p.c, w = p.w, h = p.h, g = 8, cols = Math.floor(w / g), rows = Math.floor(h / g), k = cv.dataset.k;
    c.fillStyle = tinta(cv);
    for (var i = 0; i < cols; i++) for (var j = 0; j < rows; j++) {
      var x = i * g + g / 2, y = j * g + g / 2, nx = i / cols, ny = j / rows, v = 0;
      if (k === "wave") v = 1 - Math.abs(ny - 0.5 - 0.3 * Math.sin(nx * 7 + t * 1.2)) * 4;
      if (k === "roll") { var step = Math.floor(nx * 16), deg = [3, 5, 2, 6, 3, 1, 4, 2, 5, 3, 6, 4, 2, 5, 3, 1][step]; v = Math.abs(j - deg) < 0.6 && (i % Math.max(1, Math.round(cols / 16))) === 0 ? 1 : 0.12; if (step === Math.floor((t * 2) % 16)) v = Math.max(v, 0.45); }
      if (k === "rec") { var a = Math.abs(Math.sin(nx * 23 + t * 3)) * (0.4 + 0.6 * Math.abs(Math.sin(nx * 4 - t))); v = Math.abs(ny - 0.5) < a * 0.45 ? 0.9 : 0.1; }
      if (k === "bass") v = ny > 0.55 + 0.25 * Math.sin(nx * 3 + t) * Math.exp(-((nx * 8 + t * 2) % 8) / 3) ? 0.9 : 0.12;
      if (k === "song") { var sec = [0, 0.17, 0.25, 0.5, 0.67, 0.92, 1], si = -1; for (var q = 0; q < sec.length - 1; q++) if (nx >= sec[q] && nx < sec[q + 1]) si = q; var on = [[1, 0, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1], [1, 1, 1], [1, 0, 0]][si] || [0, 0, 0]; v = on[Math.min(2, Math.floor(ny * 3))] ? 0.9 : 0.12; if (Math.abs(nx - (t * 0.08) % 1) < 0.012) v = 1; }
      if (k === "meter") { var lvl = 0.35 + 0.45 * Math.abs(Math.sin(nx * 2.4 + t * 1.6)); v = (1 - ny) < lvl ? 0.9 : 0.12; }
      v = Math.max(0, Math.min(1, v)); if (v < 0.05) continue;
      c.globalAlpha = 0.18 + 0.82 * v; c.beginPath(); c.arc(x, y, 0.9 + v * 2.2, 0, 6.3); c.fill();
    }
    c.globalAlpha = 1;
  }
  if (fcv.length) {
    var grid = d.querySelector(".cd-grid"), verF = false;
    if (reduce) { fcv.forEach(function (cv) { dibujo(cv, 0); }); window.addEventListener("resize", function () { fcv.forEach(function (cv) { dibujo(cv, 0); }); }); }
    else {
      visible(grid, function (v) { verF = v; });
      var ultF = 0;
      (function loopF(now) { if (verF && !oculto && now - ultF > 50) { ultF = now; fcv.forEach(function (cv) { dibujo(cv, now / 1000); }); } requestAnimationFrame(loopF); })(0);
    }
  }

  /* ---------- Captura: modo claro u oscuro ---------- */
  var frame = d.querySelector(".cd-frame");
  $$("[data-ver]").forEach(function (b) {
    b.addEventListener("click", function () {
      var tema = b.getAttribute("data-ver");
      if (frame) frame.setAttribute("data-tema", tema);
      $$("[data-ver]").forEach(function (o) { o.setAttribute("aria-pressed", String(o === b)); });
    });
  });

  /* ---------- Código que se ilumina como si sonara ---------- */
  var code = d.querySelector("[data-code]");
  if (code && !reduce) {
    var at = $$("[data-a]", code), n = 0, verC = false;
    visible(code, function (v) { verC = v; });
    setInterval(function () {
      if (!verC || oculto || !at.length) return;
      at.forEach(function (a) { a.classList.remove("on"); });
      at[n % at.length].classList.add("on");
      at[(n + 5) % at.length].classList.add("on");
      n++;
    }, 260);
  }
})();
