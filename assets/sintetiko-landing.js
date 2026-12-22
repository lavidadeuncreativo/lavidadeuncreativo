/* /sintetiko: grano de película animado, entrada escalonada, selector de rollos, ajustes que se mueven solos,
   fecha de desechable con el día de hoy y antes y después con línea que se mueve sola y se puede arrastrar ([data-ba]).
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
    /* Espera a que se vaya la precarga, para que la entrada se vea */
    var observar = function () { $$("[data-rv-grupo]").forEach(function (g) { io.observe(g); }); };
    if (window.__skPreDone || !html.classList.contains("skp-on")) observar(); else window.addEventListener("sk:listo", observar, { once: true });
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
    var nombre = visor.querySelector(".visor-n"), desc = visor.querySelector(".visor-d"), catEl = visor.querySelector(".visor-c");
    var actual = bs.filter(function (b) { return b.getAttribute("aria-pressed") === "true"; })[0] || bs[0];
    var tocado = false, enVista = false, timer = 0;
    function elegir(b) {
      if (b === actual) return;
      actual.setAttribute("aria-pressed", "false"); b.setAttribute("aria-pressed", "true"); actual = b;
      visor.classList.add("cambia");
      setTimeout(function () {
        nombre.textContent = b.textContent;
        desc.textContent = b.getAttribute("data-d");
        if (catEl) catEl.textContent = b.getAttribute("data-c");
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

  /* ---------- Antes y después: la línea se mueve sola de lado a lado mientras se ve en pantalla.
     Si la persona la arrastra, se queda donde la dejó y retoma el movimiento a los 4 s sin tocarla.
     Con "reducir movimiento" se queda quieta a la mitad. ---------- */
  $$("[data-ba]").forEach(function (ba) {
    var r = ba.querySelector("input[type=range]"); if (!r) return;
    function poner() { ba.style.setProperty("--p", r.value + "%"); }
    var quieto = 0, visible = false, fase = 0, tPrev = 0, PERIODO = 7000, ESPERA = 4000;
    function tocar() { quieto = Date.now(); }
    r.addEventListener("input", function () { tocar(); poner(); });
    r.addEventListener("pointerdown", tocar);
    r.addEventListener("keydown", tocar);
    poner();
    if (reduce) { r.value = 50; poner(); return; }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }, { threshold: 0.2 }).observe(ba);
    } else visible = true;
    function cuadro(t) {
      var dt = tPrev ? Math.min(64, t - tPrev) : 0; tPrev = t;
      if (visible && !oculto && Date.now() - quieto > ESPERA) {
        /* Al retomar, arranca desde donde quedó la línea */
        if (quieto) { var v = (parseFloat(r.value) - 50) / 32; fase = Math.asin(Math.max(-1, Math.min(1, v))) / (2 * Math.PI) * PERIODO; quieto = 0; }
        fase += dt;
        r.value = (50 + 32 * Math.sin(2 * Math.PI * fase / PERIODO)).toFixed(1); poner();
      }
      requestAnimationFrame(cuadro);
    }
    requestAnimationFrame(cuadro);
  });

  /* ---------- Revelado: las fotos aparecen como en la charola, una tras otra ---------- */
  (function () {
    var fs = $$("[data-revela]"); if (!fs.length) return;
    if (reduce || !html.classList.contains("rv-on")) { fs.forEach(function (f) { f.classList.add("revelado"); }); return; }
    var cola = 0, ultima = 0;
    var io3 = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        io3.unobserve(e.target);
        var ahora = Date.now(); if (ahora - ultima > 600) cola = 0; ultima = ahora;
        setTimeout(function () { e.target.classList.add("revelado"); }, 250 + cola++ * 160);
      });
    }, { threshold: 0.25 });
    fs.forEach(function (f) { io3.observe(f); });
  })();

  /* ---------- Carrusel del hero: orden al azar en cada visita y movimiento continuo de izquierda a derecha ---------- */
  $$("[data-marq]").forEach(function (t) {
    var lis = $$("li", t);
    for (var i = lis.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), tmp = lis[i]; lis[i] = lis[j]; lis[j] = tmp; }
    lis.forEach(function (li) { t.appendChild(li); });
    if (reduce) return;
    /* Una segunda copia para que la vuelta no se note */
    lis.forEach(function (li) {
      var c = li.cloneNode(true); c.setAttribute("aria-hidden", "true");
      var im = c.querySelector("img"); if (im) { im.alt = ""; im.loading = "lazy"; }
      t.appendChild(c);
    });
    var v = t.parentNode;
    function vel() { var w = t.scrollWidth / 2; t.style.setProperty("--dur", Math.max(40, w / 28).toFixed(1) + "s"); } /* unos 28 px por segundo */
    vel(); v.classList.add("on");
    window.addEventListener("resize", vel);
    $$("img", t).forEach(function (im) { if (!im.complete) im.addEventListener("load", vel, { once: true }); });
  });

  /* ---------- Funciones señaladas sobre la captura: aparecen una por una ---------- */
  $$("[data-cos]").forEach(function (f) {
    var cos = f.querySelector(".cos"); if (!cos) return;
    if (reduce || !("IntersectionObserver" in window)) { cos.classList.add("ver"); return; }
    var io4 = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return;
      io4.disconnect(); setTimeout(function () { cos.classList.add("ver"); }, 300);
    }, { threshold: 0.45 });
    io4.observe(f);
  });

  /* ---------- El nombre del rollo en el encabezado cambia despacio ---------- */
  $$("[data-ciclo]").forEach(function (el) {
    var nombres = el.getAttribute("data-ciclo").split("|"), i = 0;
    if (reduce || nombres.length < 2) return;
    setInterval(function () {
      if (oculto) return;
      el.classList.add("fuera");
      setTimeout(function () { i = (i + 1) % nombres.length; el.textContent = nombres[i]; el.classList.toggle("fuera", false); }, 450);
    }, 2600);
  });

  /* ---------- La captura del editor se acerca un poco al hacer scroll ---------- */
  (function () {
    var f = d.querySelector("[data-acerca]"); if (!f || reduce) return;
    var pend = false;
    function calc() {
      pend = false;
      var r = f.getBoundingClientRect(), vh = window.innerHeight;
      var k = Math.max(0, Math.min(1, (vh - r.top) / (vh * 0.75)));
      f.style.setProperty("--acerca", (0.94 + 0.06 * k).toFixed(4));
    }
    window.addEventListener("scroll", function () { if (!pend) { pend = true; requestAnimationFrame(calc); } }, { passive: true });
    window.addEventListener("resize", calc);
    calc();
  })();
})();


/* Título del hero: el final cambia entre frases ("con look de rollo.", "con estilo retro.", ...).
   Las letras salen y entran con desenfoque, y el ancho se ajusta suave para que el renglón no brinque.
   Los lectores de pantalla leen el título fijo; con "reducir movimiento" no cambia. */
(function () {
  "use strict";
  var em = document.querySelector(".rota");
  if (!em) return;
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var frases = (em.getAttribute("data-frases") || "").split("|").filter(Boolean);
  if (frases.length < 2) return;
  var v = em.querySelector(".rota-v"), n = 0;
  function letras(t) {
    v.textContent = "";
    Array.prototype.forEach.call(t, function (c, k) {
      var i = document.createElement("i"); i.textContent = c; i.style.setProperty("--k", k); v.appendChild(i);
    });
  }
  function ancho() { return v.getBoundingClientRect().width; }
  function fijar() { em.style.width = ""; em.style.width = ancho() + "px"; }
  letras(frases[0]);
  var listo = function () { fijar(); setTimeout(paso, 3200); };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(listo); else listo();
  window.addEventListener("resize", function () { em.style.transition = "none"; fijar(); void em.offsetWidth; em.style.transition = ""; });
  function paso() {
    if (document.hidden) { setTimeout(paso, 1500); return; }
    v.classList.add("sale");
    var sal = 450 + v.children.length * 22;
    setTimeout(function () {
      n = (n + 1) % frases.length;
      v.classList.remove("sale"); v.classList.add("entra");
      letras(frases[n]);
      em.style.width = ancho() + "px";
      void v.offsetWidth;
      v.classList.remove("entra");
      setTimeout(paso, 3400);
    }, sal);
  }
})();
