/* Onda de sonido hecha de puntos junto al botón "Abrir CodeDaw" (decorativa).
   Columnas de puntos que suben y bajan como un medidor. Con "reducir movimiento" queda quieta. */
(function () {
  "use strict";
  var cv = document.querySelector(".onda"); if (!cv) return;
  var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var c = cv.getContext("2d"), ver = true;
  if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { ver = es[0].isIntersecting; }).observe(cv);
  function cuadro(t) {
    var w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
    c.fillStyle = getComputedStyle(cv).color;
    var g = 6, cols = Math.floor(w / g), filas = Math.floor(h / g), mid = (filas - 1) / 2;
    for (var i = 0; i < cols; i++) {
      var x = i * g + g / 2, nx = i / cols;
      var a = 0.25 + 0.75 * Math.abs(Math.sin(nx * 9 + t * 2.1) * Math.sin(nx * 3.3 - t * 1.3));
      a *= Math.sin(Math.PI * nx); /* más baja en las orillas */
      for (var j = 0; j < filas; j++) {
        var d = Math.abs(j - mid) / (mid + 0.5), on = d <= a;
        c.globalAlpha = on ? 0.9 : 0.14;
        c.beginPath(); c.arc(x, j * g + g / 2, on ? 1.9 : 1.1, 0, 6.3); c.fill();
      }
    }
    c.globalAlpha = 1;
  }
  if (still) { cuadro(0.6); window.addEventListener("resize", function () { cuadro(0.6); }); return; }
  var ult = 0;
  (function loop(now) { if (ver && !document.hidden && now - ult > 40) { ult = now; cuadro(now / 1000); } requestAnimationFrame(loop); })(0);
})();
