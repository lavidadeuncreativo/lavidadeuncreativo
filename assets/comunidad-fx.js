/* /comunidad: efectos de puntos (halftone) en un solo color de tinta.
   1. Fondo animado del hero: degradados grandes de puntos con ruido fbm que fluyen despacio, hueco suave para el título y reacción al cursor, al toque y un poco al scroll.
   2. Mini animaciones de puntos en tarjetas ([data-dots="nivel|secuenciador|grabando|ola|cabezal|rebote"]).
   3. Entrada escalonada (reveal) por sección, una sola vez.
   4. Resaltado al ritmo ([data-beat]), aviso flotante al unirse y antes y después ([data-ba]).
   Lo usan /comunidad y /sintetiko.
   Reglas: devicePixelRatio máx. 2, ResizeObserver, pausa fuera de pantalla y con la pestaña oculta,
   relee la tinta si cambia el tema y con "reducir movimiento" dibuja un solo cuadro fijo (t = 0). Sin librerías. */
(function () {
  "use strict";
  window.cmFx = true;
  var d = document, html = d.documentElement;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var DPR = function () { return Math.min(2, window.devicePixelRatio || 1); };
  var tinta = "#111";
  function leerTinta() { tinta = getComputedStyle(d.body).color || "#111"; }
  leerTinta();
  var oculto = d.hidden;
  var redibujos = [];
  function redibujarTodo() { redibujos.forEach(function (f) { f(); }); }

  /* ---------- Ruido ---------- */
  function fract(x) { return x - Math.floor(x); }
  function hash(x, y) { return fract(Math.sin(x * 127.1 + y * 311.7) * 43758.5453); }
  function sm(t) { return t * t * (3 - 2 * t); }
  function noise(x, y) {
    var ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    var a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), e = hash(ix + 1, iy + 1);
    var ux = sm(fx), uy = sm(fy);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + e) * ux * uy;
  }
  function fbm(x, y) { return 0.6 * noise(x, y) + 0.3 * noise(2.1 * x, 2.1 * y) + 0.1 * noise(4.3 * x, 4.3 * y); }

  /* Dibuja puntos agrupados por opacidad (10 niveles) para no cambiar de estilo en cada punto */
  var CUBOS = 10;
  function nuevosCubos() { var c = []; for (var i = 0; i < CUBOS; i++) c.push([]); return c; }
  function pintar(ctx, cubos) {
    ctx.fillStyle = tinta;
    for (var i = 0; i < CUBOS; i++) {
      var l = cubos[i]; if (!l.length) continue;
      ctx.globalAlpha = (i + 1) / CUBOS;
      ctx.beginPath();
      for (var k = 0; k < l.length; k += 3) { ctx.moveTo(l[k] + l[k + 2], l[k + 1]); ctx.arc(l[k], l[k + 1], l[k + 2], 0, 6.2832); }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function cubo(a) { return Math.max(0, Math.min(CUBOS - 1, Math.round(a * CUBOS) - 1)); }

  /* ---------- 1. Fondo del hero ---------- */
  (function () {
    var cv = d.querySelector(".cm-dots-hero"); if (!cv) return;
    var hero = cv.parentElement, ctx = cv.getContext("2d");
    var W = 0, H = 0, visible = true, raf = 0, t0 = performance.now();
    var mx = -1e4, my = -1e4, cx = -1e4, cy = -1e4, fuerza = 0, dentro = false, scrollFase = 0, ultScroll = window.scrollY;
    function medir() {
      var r = hero.getBoundingClientRect(), p = DPR();
      W = r.width; H = r.height;
      cv.width = Math.round(W * p); cv.height = Math.round(H * p);
      ctx.setTransform(p, 0, 0, p, 0, 0);
    }
    /* Degradados grandes y suaves: ruido fbm de baja frecuencia en pixeles (no estirado al ancho), normalizado por cuadro
       con un mínimo y máximo que cambian despacio, para que siempre haya manchas amplias que van de puntos chicos a grandes. */
    var F = null, mn = -1, mx2 = -1;
    function cuadro(t) {
      ctx.clearRect(0, 0, W, H);
      var movil = W < 600, paso = movil ? 8 : 9, rMax = paso * 0.42, cubos = nuevosCubos();
      var SX = Math.max(W, 700), SY = Math.max(H, 760), tt = t + scrollFase;
      var cols = Math.ceil(W / paso), filas = Math.ceil(H / paso), n = cols * filas;
      if (!F || F.length !== n) F = new Float32Array(n);
      var lo = 1, hi = 0, i = 0, x, y;
      for (y = 0; y < filas; y++) for (x = 0; x < cols; x++, i++) {
        var px = x * paso + paso / 2, py = y * paso + paso / 2;
        var f = fbm(px / SX * 1.5 - tt * 0.05, py / SY * 1.2 + tt * 0.02);
        F[i] = f; if (f < lo) lo = f; if (f > hi) hi = f;
      }
      if (mn < 0) { mn = lo; mx2 = hi; } else { mn += (lo - mn) * 0.05; mx2 += (hi - mx2) * 0.05; }
      var rango = Math.max(0.05, mx2 - mn);
      cx += (mx - cx) * 0.12; cy += (my - cy) * 0.12;
      fuerza = dentro ? Math.min(1, fuerza + 0.08) : fuerza * 0.94;
      var hw = movil ? 0.5 : 0.3;
      i = 0;
      for (y = 0; y < filas; y++) {
        var py2 = y * paso + paso / 2, ny = py2 / H;
        var dy = (py2 - H * 0.46) / (H * 0.26);
        for (x = 0; x < cols; x++, i++) {
          var px2 = x * paso + paso / 2, nx = px2 / W;
          var orilla = Math.min(1, ny * 4, (1 - ny) * 4, nx * 25, (1 - nx) * 25);
          if (orilla <= 0) continue;
          var fn = (F[i] - mn) / rango;
          var v = (fn - 0.3 + Math.sin(px2 / SX * 3 + tt * 0.3) * 0.08) * 1.5 + ny * 0.15;
          var dx = (px2 - W * 0.5) / (W * hw), dd = Math.min(1, Math.sqrt(dx * dx + dy * dy));
          v *= (0.25 + 0.75 * dd * dd) * orilla;
          if (fuerza > 0.01) {
            var ex = px2 - cx, ey = py2 - cy, dist = Math.sqrt(ex * ex + ey * ey);
            if (dist < 180) { var q = 1 - dist / 180; v += 0.5 * fuerza * q * q * (3 - 2 * q); }
          }
          var k = (v - 0.06) / 0.94; if (k <= 0) continue; if (k > 1) k = 1; k = k * k * (3 - 2 * k);
          var r = rMax * k; if (r < 0.45) continue;
          cubos[cubo(0.18 + 0.5 * k)].push(px2, py2, r);
        }
      }
      pintar(ctx, cubos);
    }
    var ultimo = 0;
    function loop(now) {
      raf = 0;
      if (!visible || oculto) return;
      if (now - ultimo > 30) { ultimo = now; cuadro((now - t0) / 1000); } /* ~30 cuadros por segundo: el flujo es lento y así cuida la batería */
      raf = requestAnimationFrame(loop);
    }
    function arrancar() { if (reduce) { cuadro(0); return; } if (!raf && visible && !oculto) raf = requestAnimationFrame(loop); }
    medir();
    new ResizeObserver(function () { medir(); if (reduce) cuadro(0); }).observe(hero);
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; arrancar(); }).observe(hero);
    redibujos.push(function () { if (reduce) cuadro(0); arrancar(); });
    if (reduce) { cuadro(0); return; }
    function pos(px, py) { var r = hero.getBoundingClientRect(); mx = px - r.left; my = py - r.top; if (cx < -1e3) { cx = mx; cy = my; } dentro = true; }
    hero.addEventListener("pointermove", function (e) { pos(e.clientX, e.clientY); });
    hero.addEventListener("pointerleave", function () { dentro = false; });
    hero.addEventListener("touchstart", function (e) { var p = e.touches[0]; pos(p.clientX, p.clientY); }, { passive: true });
    hero.addEventListener("touchmove", function (e) { var p = e.touches[0]; pos(p.clientX, p.clientY); }, { passive: true });
    hero.addEventListener("touchend", function () { dentro = false; }, { passive: true });
    window.addEventListener("scroll", function () { var y = window.scrollY; scrollFase += (y - ultScroll) * 0.004; ultScroll = y; }, { passive: true });
    arrancar();
  })();

  /* ---------- 2. Mini animaciones de puntos ---------- */
  var ALTURAS = []; for (var c = 0; c < 16; c++) ALTURAS.push(0.15 + 0.7 * hash(c * 3.7, 9.1));
  var RECETAS = {
    ola: function (nx, ny, t) { return 1 - Math.abs(ny - 0.5 - 0.3 * Math.sin(nx * 7 + t * 1.2)) * 4; },
    grabando: function (nx, ny, t) { var a = Math.abs(Math.sin(nx * 23 + t * 3)) * (0.4 + 0.6 * Math.abs(Math.sin(nx * 4 - t))); return Math.abs(ny - 0.5) < a * 0.45 ? 0.9 : 0.1; },
    rebote: function (nx, ny, t) { var m = ((nx * 8 + t * 2) % 8 + 8) % 8; return ny > 0.55 + 0.25 * Math.sin(nx * 3 + t) * Math.exp(-m / 3) ? 0.9 : 0.12; },
    nivel: function (nx, ny, t) { var n = 0.35 + 0.45 * Math.abs(Math.sin(nx * 2.4 + t * 1.6)); return (1 - ny) < n ? 0.9 : 0.12; },
    secuenciador: function (nx, ny, t, pasoY) {
      var col = Math.min(15, Math.floor(nx * 16)), paso = Math.floor(t * 2) % 16;
      if (Math.abs(ny - ALTURAS[col]) < pasoY * 0.6) return col === paso ? 1 : 0.9;
      return col === paso ? 0.45 : 0.08;
    },
    cabezal: function (nx, ny, t, pasoY) {
      var cab = (t * 0.08) % 1;
      if (Math.abs(nx - cab) < 0.012) return 1;
      var fila = Math.floor(ny * 3), tramos = [[0, .18, .3, .52, .6, .85, 1], [0, .1, .34, .45, .72, .8, 1], [0, .26, .38, .64, .7, .92, 1]][Math.min(2, fila)];
      var y0 = fila / 3, enFila = (ny - y0) * 3; if (enFila < 0.2 || enFila > 0.8) return 0.08;
      for (var i = 0; i < tramos.length - 1; i++) if (nx >= tramos[i] && nx < tramos[i + 1]) return i % 2 ? 0.12 : 0.85;
      return 0.08;
    }
  };
  Array.prototype.forEach.call(d.querySelectorAll("canvas[data-dots]"), function (cv) {
    var receta = RECETAS[cv.getAttribute("data-dots")] || RECETAS.ola;
    var ctx = cv.getContext("2d"), W = 0, H = 0, visible = false, timer = 0, t0 = performance.now();
    function medir() {
      var r = cv.getBoundingClientRect(), p = DPR();
      W = r.width; H = r.height || 120;
      cv.width = Math.round(W * p); cv.height = Math.round(H * p);
      ctx.setTransform(p, 0, 0, p, 0, 0);
    }
    function cuadro(t) {
      ctx.clearRect(0, 0, W, H);
      var paso = 8, cubos = nuevosCubos(), py = paso / H;
      for (var y = paso / 2; y < H; y += paso) for (var x = paso / 2; x < W; x += paso) {
        var v = receta(x / W, y / H, t, py);
        if (v < 0.05) continue;
        v = Math.min(1, v);
        cubos[cubo(0.18 + 0.82 * v)].push(x, y, 0.9 + v * 2.2);
      }
      pintar(ctx, cubos);
    }
    function parar() { if (timer) { clearInterval(timer); timer = 0; } }
    function arrancar() {
      if (reduce) { cuadro(0); return; }
      if (visible && !oculto && !timer) { cuadro((performance.now() - t0) / 1000); timer = setInterval(function () { cuadro((performance.now() - t0) / 1000); }, 50); }
      if ((!visible || oculto)) parar();
    }
    medir(); cuadro(0);
    new ResizeObserver(function () { medir(); cuadro(reduce ? 0 : (performance.now() - t0) / 1000); }).observe(cv);
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; arrancar(); }).observe(cv);
    redibujos.push(function () { parar(); arrancar(); if (reduce || !visible) cuadro(0); });
  });

  /* ---------- 3. Entrada escalonada ---------- */
  function revelar() {
    var grupos = d.querySelectorAll("[data-rv-grupo]");
    Array.prototype.forEach.call(grupos, function (g) {
      Array.prototype.forEach.call(g.querySelectorAll("[data-rv]"), function (el, i) { el.style.setProperty("--i", i); });
    });
    if (reduce || !html.classList.contains("fx")) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        Array.prototype.forEach.call(e.target.querySelectorAll("[data-rv]"), function (el) { el.classList.add("in"); });
        io.unobserve(e.target);
      });
    }, { threshold: 0.12 });
    Array.prototype.forEach.call(grupos, function (g) { io.observe(g); });
  }
  if (window.__cmPreDone) revelar(); else window.addEventListener("cm:listo", revelar, { once: true });

  /* ---------- 6. Resaltado al ritmo ---------- */
  (function () {
    var ws = d.querySelectorAll("[data-beat]"); if (!ws.length || reduce) return;
    var n = ws.length, k = 0, timer = 0, zona = ws[0].closest("p");
    /* Despacio: cada palabra se queda prendida 1.6 s y al final de la vuelta hay una pausa */
    function tic() {
      for (var i = 0; i < n; i++) ws[i].classList.toggle("on", i === k);
      k = (k + 1) % (n + 1);
    }
    function revisar() { if (!oculto && enVista && !timer) { tic(); timer = setInterval(tic, 1600); } else if ((oculto || !enVista) && timer) { clearInterval(timer); timer = 0; } }
    var enVista = false;
    new IntersectionObserver(function (es) { enVista = es[0].isIntersecting; revisar(); }).observe(zona);
    redibujos.push(revisar);
  })();

  /* ---------- Aviso flotante al unirse ---------- */
  (function () {
    var aviso = null;
    function mostrar(txt) {
      if (aviso) aviso.remove();
      aviso = d.createElement("div"); aviso.className = "cm-aviso"; aviso.setAttribute("role", "status"); aviso.textContent = txt;
      d.body.appendChild(aviso);
      var a = aviso;
      setTimeout(function () { a.classList.add("fuera"); setTimeout(function () { a.remove(); }, 400); }, 2800);
    }
    Array.prototype.forEach.call(d.querySelectorAll("form[data-kit]"), function (f) {
      new MutationObserver(function () { if (f.classList.contains("hecho") && !f.dataset.avisado) { f.dataset.avisado = "1"; mostrar("¡Listo! Revisa tu correo ✦"); } })
        .observe(f, { attributes: true, attributeFilter: ["class"] });
    });
  })();

  /* ---------- Antes y después con deslizador ([data-ba] con dos <img> y un <input type=range>) ---------- */
  Array.prototype.forEach.call(d.querySelectorAll("[data-ba]"), function (ba) {
    var r = ba.querySelector("input[type=range]"); if (!r) return;
    function poner() { ba.style.setProperty("--p", r.value + "%"); }
    r.addEventListener("input", poner); poner();
  });

  /* ---------- Pausa con la pestaña oculta y cambio de tema ---------- */
  d.addEventListener("visibilitychange", function () { oculto = d.hidden; redibujarTodo(); });
  new MutationObserver(function () { var antes = tinta; leerTinta(); if (antes !== tinta) redibujarTodo(); })
    .observe(html, { attributes: true, attributeFilter: ["class"] });
})();
