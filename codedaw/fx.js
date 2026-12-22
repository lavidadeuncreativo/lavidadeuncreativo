/* CodeDaw · efectos de la landing.
   1. Logo hecho de código: la palabra "CodeDaw" en una matriz de 5 × 7 por letra; cada punto encendido es un
      carácter de código que va cambiando, y al aparecer se "decodifica" desde puro ruido.
   2. Números del hero que cuentan al aparecer (y "WAV" que se decodifica).
   3. El estudio "sonando": cabezal que recorre la canción en loop con su tiempo, y las funciones que se señalan
      una por una conforme bajas.
   4. Onda de puntos en el fondo del hero, siempre en movimiento suave. Si tocas "Activa el micro", sigue el
      volumen de tu micro (el audio no sale del navegador; se apaga al tocar otra vez). Nunca pide el micro sola.
   Todo se pausa fuera de pantalla y con la pestaña oculta. Con "reducir movimiento" queda quieto. */
(function () {
  "use strict";
  var d = document;
  var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function $$(s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); }
  function ve(el, cb, th) { if (!("IntersectionObserver" in window)) { cb(true); return; } new IntersectionObserver(function (es) { cb(es[0].isIntersecting); }, { threshold: th || 0 }).observe(el); }
  function ink(el) { return getComputedStyle(el).color; }
  function lienzo(cv, w, h) {
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    var c = cv.getContext("2d"); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h); return c;
  }

  /* ---------- 1. Logo hecho de código ---------- */
  var G = {
    C: [".###.", "#...#", "#....", "#....", "#....", "#...#", ".###."],
    o: [".....", ".....", ".###.", "#...#", "#...#", "#...#", ".###."],
    d: ["....#", "....#", ".####", "#...#", "#...#", "#...#", ".####"],
    e: [".....", ".....", ".###.", "#...#", "#####", "#....", ".###."],
    D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
    a: [".....", ".....", ".###.", "....#", ".####", "#...#", ".####"],
    w: [".....", ".....", "#...#", "#...#", "#.#.#", "#.#.#", ".#.#."]
  };
  var CH = "{}[]()<>/=+*;:#$%&!?~^01sdbn".split("");
  function azar() { return CH[Math.floor(Math.random() * CH.length)]; }
  var celdas = [], COLS = 0;
  "CodeDaw".split("").forEach(function (l, li) {
    G[l].forEach(function (fila, r) { fila.split("").forEach(function (v, c) { celdas.push({ x: li * 6 + c, y: r, on: v === "#" }); }); });
  });
  COLS = 6 * 7 - 1;

  $$("[data-cl]").forEach(function (cv) {
    var grande = cv.hasAttribute("data-grande");
    var cs = celdas.map(function (k) { return { x: k.x, y: k.y, on: k.on, ch: azar(), sig: 0, ret: Math.random() * 900 }; });
    var ver = false, t0 = 0;
    function medidas() {
      var w, h;
      if (grande) { w = cv.clientWidth || cv.parentNode.clientWidth; h = w * 7 / COLS; cv.style.height = h + "px"; }
      else { h = cv.clientHeight || 36; w = h * COLS / 7; cv.style.width = w + "px"; }
      return { w: w, h: h };
    }
    function pintar(ahora) {
      var m = medidas(), c = lienzo(cv, m.w, m.h), s = m.w / COLS, col = ink(cv);
      var fz = s * (grande ? 0.92 : 1.05);
      c.font = "600 " + fz + "px 'JetBrains Mono', ui-monospace, Menlo, monospace";
      c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = col;
      var dt = ahora - t0;
      cs.forEach(function (k) {
        var cx = k.x * s + s / 2, cy = k.y * s + s / 2, listo = still || dt > k.ret;
        if (!still && ahora > k.sig) { k.ch = azar(); k.sig = ahora + (listo ? 140 + Math.random() * 900 : 50 + Math.random() * 90); }
        if (!listo) { c.globalAlpha = 0.28; c.fillText(k.ch, cx, cy); return; }
        if (k.on) { c.globalAlpha = 1; c.fillText(k.ch, cx, cy); }
        else { c.globalAlpha = 0.14; c.beginPath(); c.arc(cx, cy, Math.max(0.6, s * 0.11), 0, 6.3); c.fill(); }
      });
      c.globalAlpha = 1;
    }
    if (still) { pintar(1e9); window.addEventListener("resize", function () { pintar(1e9); }); return; }
    ve(cv, function (v) { ver = v; if (v && !t0) t0 = performance.now(); });
    var ult = 0;
    (function loop(now) { if (ver && !d.hidden && now - ult > 45) { ult = now; pintar(now); } requestAnimationFrame(loop); })(0);
    window.addEventListener("resize", function () { if (t0) pintar(performance.now()); });
  });

  /* ---------- 2. Números que cuentan ---------- */
  var stat = d.querySelector(".stat");
  if (stat) {
    var hecho = false;
    function contar() {
      if (hecho) return; hecho = true; stat.classList.add("vivo");
      $$("b[data-n]", stat).forEach(function (b, i) {
        var n = +b.getAttribute("data-n");
        if (still) { b.textContent = n; return; }
        var t0 = 0, dur = 1300 + i * 150;
        b.textContent = "0";
        (function paso(t) { if (!t0) t0 = t; var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); b.textContent = Math.round(n * e); if (k < 1) requestAnimationFrame(paso); })(0);
      });
      $$("b[data-txt]", stat).forEach(function (b) {
        var fin = b.getAttribute("data-txt"); if (still) return;
        var i = 0, iv = setInterval(function () {
          i++; var out = ""; for (var j = 0; j < fin.length; j++) out += i > 8 + j * 4 ? fin[j] : azar();
          b.textContent = out; if (i > 8 + fin.length * 4) { clearInterval(iv); b.textContent = fin; }
        }, 55);
      });
    }
    if (still) contar(); else ve(stat, function (v) { if (v) setTimeout(contar, 500); }, 0.4);
  }

  /* ---------- 3. El estudio sonando + funciones señaladas ---------- */
  var frame = d.querySelector("[data-scr]");
  if (frame) {
    var scr = frame.querySelector(".scr"), tLbl = frame.querySelector("[data-t]"), cos = $$(".co", frame);
    var PER = 14000, DUR = 245; /* la canción de la captura dura 4:05 */
    function mmss(s) { s = Math.floor(s); return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2); }
    function poner(p) { scr.style.setProperty("--p", p.toFixed(4)); if (tLbl) tLbl.textContent = mmss(p * DUR); }
    if (still) poner(0.35);
    else {
      var verS = false, base = performance.now();
      ve(frame, function (v) { verS = v; });
      (function loop(now) { if (verS && !d.hidden) poner(((now - base) % PER) / PER); requestAnimationFrame(loop); })(base);
    }
    var mostrados = 0;
    function revisar() {
      var r = scr.getBoundingClientRect(), vh = window.innerHeight || 800;
      var prog = (vh * 0.9 - r.top) / (r.height * 0.95);
      var n = Math.max(0, Math.min(cos.length, Math.floor(prog * (cos.length + 1))));
      for (var i = mostrados; i < n; i++) cos[i].classList.add("ver");
      if (n > mostrados) mostrados = n;
    }
    if (still) cos.forEach(function (c) { c.classList.add("ver"); });
    else { window.addEventListener("scroll", revisar, { passive: true }); window.addEventListener("resize", revisar); revisar(); }
  }

  /* ---------- 4. Onda de puntos en el fondo + micro opcional ---------- */
  var onda = d.querySelector(".onda-bg"), btn = d.querySelector(".mic");
  if (onda) {
    var nivel = 0, objetivo = 0, mic = null, verO = true;
    function dibujarOnda(t) {
      var w = onda.clientWidth, h = onda.clientHeight; if (!w || !h) return;
      var c = lienzo(onda, w, h), g = w < 600 ? 9 : 11, cols = Math.floor(w / g), filas = Math.floor(h / g), mid = (filas - 1) / 2;
      c.fillStyle = ink(onda);
      var amp = 0.45 + nivel * 1.6, vel = 1 + nivel * 2.5;
      for (var i = 0; i < cols; i++) {
        var nx = i / cols, x = i * g + g / 2;
        var a = 0.18 + 0.82 * Math.abs(Math.sin(nx * 11 + t * 1.6 * vel) * Math.sin(nx * 3.1 - t * 0.9 * vel));
        a = Math.min(1, a * amp) * Math.pow(Math.sin(Math.PI * nx), 0.6);
        for (var j = 0; j < filas; j++) {
          var dd = Math.abs(j - mid) / (mid + 0.5), on = dd <= a;
          c.globalAlpha = on ? 0.85 : 0.1;
          c.beginPath(); c.arc(x, j * g + g / 2, on ? g * 0.2 : g * 0.1, 0, 6.3); c.fill();
        }
      }
      c.globalAlpha = 1;
    }
    function leerMic() {
      if (!mic) { objetivo = 0; return; }
      mic.an.getByteTimeDomainData(mic.buf);
      var s = 0; for (var i = 0; i < mic.buf.length; i++) { var v = (mic.buf[i] - 128) / 128; s += v * v; }
      objetivo = Math.min(1, Math.sqrt(s / mic.buf.length) * 5);
    }
    if (still) { dibujarOnda(0.8); window.addEventListener("resize", function () { dibujarOnda(0.8); }); }
    else {
      ve(onda, function (v) { verO = v; });
      var ultO = 0;
      (function loop(now) {
        if (verO && !d.hidden && now - ultO > 33) { ultO = now; leerMic(); nivel += (objetivo - nivel) * (objetivo > nivel ? 0.35 : 0.08); dibujarOnda(now / 1000); }
        requestAnimationFrame(loop);
      })(0);
    }
    if (btn) {
      var txt = btn.querySelector("span"), orig = txt.textContent;
      function apagar() {
        if (mic) { mic.st.getTracks().forEach(function (tr) { tr.stop(); }); mic.ctx.close(); mic = null; }
        btn.setAttribute("aria-pressed", "false"); txt.textContent = orig;
      }
      btn.addEventListener("click", function () {
        if (mic) { apagar(); return; }
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { txt.textContent = "Este navegador no deja usar el micro"; return; }
        txt.textContent = "Esperando permiso…";
        navigator.mediaDevices.getUserMedia({ audio: true }).then(function (st) {
          var AC = window.AudioContext || window.webkitAudioContext, ctx = new AC(), an = ctx.createAnalyser();
          an.fftSize = 1024; ctx.createMediaStreamSource(st).connect(an);
          mic = { st: st, ctx: ctx, an: an, buf: new Uint8Array(an.fftSize) };
          btn.setAttribute("aria-pressed", "true"); txt.textContent = "Micro activo · toca para apagar";
          if (still) { txt.textContent = "Micro activo (la onda está quieta por tu ajuste de movimiento)"; }
        }).catch(function () { txt.textContent = "No se pudo usar el micro"; setTimeout(function () { if (!mic) txt.textContent = orig; }, 3000); });
      });
      d.addEventListener("visibilitychange", function () { if (d.hidden && mic) apagar(); });
    }
  }
})();
