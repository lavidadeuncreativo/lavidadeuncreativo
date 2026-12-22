/* /sintetiko: grano de película animado, entrada escalonada, selector de rollos, ajustes que se mueven solos,
   fecha de desechable con el día de hoy y antes y después con deslizador ([data-ba]).
   Pausa fuera de pantalla y con la pestaña oculta; con "reducir movimiento" todo queda quieto. Sin librerías. */
(function () {
  "use strict";
  var d = document, html = d.documentElement;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var oculto = d.hidden;
  d.addEventListener("visibilitychange", function () { oculto = d.hidden; });
  function $$(s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); }

  /* ---------- Entrada escalonada por sección ---------- */
  if (!reduce && "IntersectionObserver" in window) {
    html.classList.add("rv-on");
    $$("[data-rv-grupo]").forEach(function (g) { $$("[data-rv]", g).forEach(function (el, i) { el.style.setProperty("--i", i); }); });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        $$("[data-rv]", e.target).forEach(function (el) { el.classList.add("in"); });
        io.unobserve(e.target);
      });
    }, { threshold: 0.12 });
    $$("[data-rv-grupo]").forEach(function (g) { io.observe(g); });
  }

  /* ---------- Grano de película: 4 cuadros de ruido que se alternan a 12 por segundo ---------- */
  var TAM = 160, cuadros = [];
  for (var k = 0; k < 4; k++) {
    var c = d.createElement("canvas"); c.width = c.height = TAM;
    var x = c.getContext("2d"), img = x.createImageData(TAM, TAM), px = img.data;
    for (var i = 0; i < px.length; i += 4) { var v = 128 + (Math.random() - 0.5) * 255; px[i] = px[i + 1] = px[i + 2] = v; px[i + 3] = 255; }
    x.putImageData(img, 0, 0); cuadros.push(c);
  }
  $$("canvas.grano").forEach(function (cv) {
    var ctx = cv.getContext("2d"), visible = false, timer = 0, n = 0;
    function pinta() {
      var pat = ctx.createPattern(cuadros[n % 4], "repeat");
      ctx.fillStyle = pat; ctx.save(); ctx.translate((n * 37) % TAM, (n * 53) % TAM);
      ctx.fillRect(-TAM, -TAM, cv.width + TAM, cv.height + TAM); ctx.restore();
    }
    function medir() {
      var r = cv.getBoundingClientRect();
      /* Un punto por pixel CSS, así el grano se ve fino */
      cv.width = Math.max(1, Math.round(r.width)); cv.height = Math.max(1, Math.round(r.height));
      pinta();
    }
    function revisar() {
      if (reduce) return;
      if (visible && !oculto && !timer) timer = setInterval(function () { n++; pinta(); }, 83);
      else if ((!visible || oculto) && timer) { clearInterval(timer); timer = 0; }
    }
    medir();
    if ("ResizeObserver" in window) new ResizeObserver(medir).observe(cv);
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; revisar(); }).observe(cv);
    d.addEventListener("visibilitychange", revisar);
  });

  /* ---------- Selector de rollos: muestra lo que dice el editor de cada uno ---------- */
  (function () {
    var bs = $$(".rl-b button"), visor = d.querySelector(".visor"); if (!bs.length || !visor) return;
    var nombre = visor.querySelector(".visor-n"), desc = visor.querySelector(".visor-d");
    var actual = bs.filter(function (b) { return b.getAttribute("aria-pressed") === "true"; })[0] || bs[0];
    var tocado = false, enVista = false, timer = 0;
    function elegir(b) {
      if (b === actual) return;
      actual.setAttribute("aria-pressed", "false"); b.setAttribute("aria-pressed", "true"); actual = b;
      visor.classList.add("cambia");
      setTimeout(function () {
        nombre.textContent = b.textContent;
        desc.textContent = "";
        var cat = d.createElement("span"); cat.textContent = b.getAttribute("data-c");
        desc.appendChild(cat); desc.appendChild(d.createTextNode(b.getAttribute("data-d")));
        visor.classList.toggle("cambia", false);
      }, reduce ? 0 : 220);
    }
    function parar() { if (timer) { clearInterval(timer); timer = 0; } }
    bs.forEach(function (b) {
      b.addEventListener("click", function () { tocado = true; parar(); elegir(b); });
      b.addEventListener("mouseenter", function () { if (window.matchMedia("(hover:hover)").matches) { tocado = true; parar(); elegir(b); } });
    });
    /* Mientras nadie lo toca, cambia solo y despacio (cada 3.5 s) */
    function revisar() {
      if (reduce || tocado) { parar(); return; }
      if (enVista && !oculto && !timer) timer = setInterval(function () { elegir(bs[(bs.indexOf(actual) + 1) % bs.length]); }, 3500);
      else if ((!enVista || oculto) && timer) parar();
    }
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { enVista = es[0].isIntersecting; revisar(); }).observe(visor.closest(".rl"));
    d.addEventListener("visibilitychange", revisar);
  })();

  /* ---------- Intensidad y recorte que se mueven solos, despacio ---------- */
  (function () {
    if (reduce) return;
    var int = d.querySelector(".v-int"), crop = $$(".v-crop span");
    var valores = [0.7, 0.35, 0.9, 0.55], j = 0, c = 1;
    setInterval(function () {
      if (oculto) return;
      j = (j + 1) % valores.length;
      if (int) { int.style.setProperty("--int", (valores[j] * 100) + "%"); int.style.setProperty("--intn", valores[j]); }
      if (crop.length) { crop[c].classList.toggle("on", false); c = (c + 1) % crop.length; crop[c].classList.toggle("on", true); }
    }, 2800);
  })();

  /* ---------- Fecha de desechable con el día de hoy, como en el editor ---------- */
  $$("[data-hoy]").forEach(function (el) {
    var f = new Date(), p = function (n) { return (n < 10 ? "0" : "") + n; };
    el.textContent = "'" + String(f.getFullYear()).slice(2) + " " + p(f.getMonth() + 1) + " " + p(f.getDate());
  });

  /* ---------- Antes y después ---------- */
  $$("[data-ba]").forEach(function (ba) {
    var r = ba.querySelector("input[type=range]"); if (!r) return;
    function poner() { ba.style.setProperty("--p", r.value + "%"); }
    r.addEventListener("input", poner); poner();
  });
})();
