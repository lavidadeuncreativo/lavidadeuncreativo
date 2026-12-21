/* Artículo: índice lateral, aparición con blur, borde de progreso estilo Siri */
(function () {
  "use strict";
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var prose = document.querySelector(".prose");
  if (!prose) return;

  $$("[data-pgcopy]").forEach(function (b) {
    b.addEventListener("click", function () {
      var done = function () { var t = b.textContent; b.textContent = "¡Copiado!"; setTimeout(function () { b.textContent = t; }, 1600); };
      if (navigator.clipboard) navigator.clipboard.writeText(location.href.split("#")[0]).then(done, done); else done();
    });
  });

  /* Barra de navegación con línea al bajar */
  var nav = document.querySelector(".pg-nav");

  /* Índice */
  var heads = $$(".prose #asistente, .prose h2[id], .prose details.full[id]").filter(function (h) {
    return !(h.tagName === "H2" && h.closest("details.full"));
  });
  function label(h) {
    if (h.tagName === "DETAILS") return "Guía completa paso a paso";
    if (h.id === "asistente") return "Empieza aquí: tu paso a paso";
    return h.textContent.replace(/\s+/g, " ").trim();
  }
  $$("[data-toc]").forEach(function (ul) {
    ul.innerHTML = heads.map(function (h) {
      return '<li><a href="#' + h.id + '">' + label(h).replace(/</g, "&lt;") + "</a></li>";
    }).join("");
  });
  $$(".pg-mtoc a").forEach(function (a) { a.addEventListener("click", function () { a.closest("details").open = false; }); });
  var links = $$("[data-toc] a");
  var current = "";
  function spy() {
    var id = "";
    for (var i = 0; i < heads.length; i++) {
      if (heads[i].getBoundingClientRect().top < 140) id = heads[i].id; else break;
    }
    if (id === current) return;
    current = id;
    links.forEach(function (a) { a.classList.toggle("on", a.getAttribute("href") === "#" + id); });
    var on = document.querySelector(".pg-side [data-toc] a.on");
    if (on) { var box = on.closest("[data-toc]"); var t = on.offsetTop - box.clientHeight / 2; box.scrollTo({top: t, behavior: reduce ? "auto" : "smooth"}); }
  }

  /* Aparición con blur */
  if (!reduce && "IntersectionObserver" in window) {
    var items = $$(".post-head > *, .post-cover, .prose > *, .pg-side .pg-card, .pg-side .pg-block, .post-end > *");
    items.forEach(function (el) { el.classList.add("rv-i"); });
    document.documentElement.classList.add("rv");
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, {rootMargin: "0px 0px -6% 0px"});
    items.forEach(function (el) { io.observe(el); });
    /* Si alguien salta a una sección, que lo de arriba no quede invisible */
    window.addEventListener("hashchange", function () {
      var t = document.getElementById(location.hash.slice(1));
      if (!t) return;
      items.forEach(function (el) { if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add("in"); });
    });
  }

  /* Borde de progreso estilo Siri: crece desde arriba al centro por ambos lados y se junta abajo */
  var NS = "http://www.w3.org/2000/svg";
  var svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", "pg-edge"); svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = '<defs><linearGradient id="pgG" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ff4fd8"/><stop offset=".35" stop-color="#7b5cff"/><stop offset=".65" stop-color="#3fa9ff"/><stop offset="1" stop-color="#ff8a3d"/></linearGradient></defs>' +
    '<path class="track"/><path class="glow a" stroke="url(#pgG)"/><path class="glow b" stroke="url(#pgG)"/><path class="bar a" stroke="url(#pgG)"/><path class="bar b" stroke="url(#pgG)"/>';
  document.body.appendChild(svg);
  var grad = svg.querySelector("#pgG"), track = svg.querySelector(".track");
  var cw = $$(".a", svg), ccw = $$(".b", svg), W = 0, H = 0, L = 1;

  function shape() {
    W = document.documentElement.clientWidth; H = window.innerHeight;
    var i = 1.5, r = Math.min(18, W / 10), x0 = i, y0 = i, x1 = W - i, y1 = H - i, cx = W / 2;
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    var right = "M" + cx + " " + y0 + " H" + (x1 - r) + " Q" + x1 + " " + y0 + " " + x1 + " " + (y0 + r) + " V" + (y1 - r) + " Q" + x1 + " " + y1 + " " + (x1 - r) + " " + y1 + " H" + cx;
    var left = "M" + cx + " " + y0 + " H" + (x0 + r) + " Q" + x0 + " " + y0 + " " + x0 + " " + (y0 + r) + " V" + (y1 - r) + " Q" + x0 + " " + y1 + " " + (x0 + r) + " " + y1 + " H" + cx;
    cw.forEach(function (p) { p.setAttribute("d", right); });
    ccw.forEach(function (p) { p.setAttribute("d", left); });
    track.setAttribute("d", right + " " + left);
    L = cw[0].getTotalLength() || 1;
    grad.setAttribute("x1", 0); grad.setAttribute("y1", 0); grad.setAttribute("x2", W); grad.setAttribute("y2", H);
    progress();
  }
  var end = document.querySelector(".post-end") || prose;
  function progress() {
    var top = prose.getBoundingClientRect().top + window.scrollY - H * 0.3;
    var bottom = end.getBoundingClientRect().bottom + window.scrollY - H;
    var p = (window.scrollY - top) / Math.max(1, bottom - top);
    p = p < 0 ? 0 : p > 1 ? 1 : p;
    cw.concat(ccw).forEach(function (el) { el.style.strokeDasharray = (L * p) + " " + (L + 10); });
    svg.style.opacity = p > 0 ? 1 : 0;
    document.documentElement.style.setProperty("--pgp", p.toFixed(4));
  }
  var liveT, ang = 0, last = 0;
  function spin(t) {
    if (!reduce) {
      var dt = last ? t - last : 16; last = t;
      ang = (ang + dt * (svg.classList.contains("live") ? 0.12 : 0.03)) % 360;
      grad.setAttribute("gradientTransform", "rotate(" + ang.toFixed(1) + " " + W / 2 + " " + H / 2 + ")");
    }
    requestAnimationFrame(spin);
  }

  var ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      if (nav) nav.classList.toggle("scrolled", window.scrollY > 8);
      progress(); spy();
      svg.classList.add("live"); clearTimeout(liveT);
      liveT = setTimeout(function () { svg.classList.remove("live"); }, 700);
    });
  }
  svg.style.transition = "opacity .4s";
  window.addEventListener("scroll", onScroll, {passive: true});
  window.addEventListener("resize", shape);
  shape(); spy();
  if (!reduce) requestAnimationFrame(spin);
})();

/* Celular: barra flotante abajo con Inicio, Blog e Índice, y el progreso de lectura adentro */
(function () {
  "use strict";
  var d = document;
  var heads = Array.prototype.slice.call(d.querySelectorAll(".prose h2[id]"));
  var bar = d.createElement("nav");
  bar.className = "pg-dock"; bar.setAttribute("aria-label", "Navegación del artículo");
  bar.innerHTML = '<a href="/">Inicio</a><a href="/blog">Blog</a>' +
    (heads.length ? '<button type="button" aria-expanded="false" aria-controls="pg-sheet">Índice</button>' : "");
  d.body.appendChild(bar);
  if (!heads.length) return;
  var sheet = d.createElement("div");
  sheet.className = "pg-sheet"; sheet.id = "pg-sheet"; sheet.hidden = true;
  sheet.innerHTML = '<div class="pg-sheet-bg"></div><div class="pg-sheet-in" role="dialog" aria-label="Índice"><div class="pg-sheet-h"><b>En este artículo</b><button type="button" aria-label="Cerrar">✕</button></div><ol>' +
    heads.map(function (h) { return '<li><a href="#' + h.id + '">' + h.textContent.replace(/[<>&]/g, "") + "</a></li>"; }).join("") + "</ol></div>";
  d.body.appendChild(sheet);
  var btn = bar.querySelector("button");
  function open(v) {
    if (v) { sheet.hidden = false; requestAnimationFrame(function () { sheet.classList.add("on"); }); }
    else { sheet.classList.remove("on"); setTimeout(function () { sheet.hidden = true; }, 320); }
    btn.setAttribute("aria-expanded", v ? "true" : "false");
    d.documentElement.classList.toggle("pg-lock", v);
  }
  btn.addEventListener("click", function () { open(sheet.hidden); });
  sheet.addEventListener("click", function (e) {
    if (e.target.closest(".pg-sheet-bg") || e.target.closest(".pg-sheet-h button") || e.target.closest("a")) open(false);
  });
  d.addEventListener("keydown", function (e) { if (e.key === "Escape" && !sheet.hidden) open(false); });

  /* Barra de apoyo en todos los artículos del blog, también en los que se publiquen después.
     Si la página ya trae su propia línea de apoyo.js, se respeta esa y no se agrega otra. */
  if (/^\/blog\/[^/]+/.test(location.pathname) && !document.querySelector('script[src*="/assets/apoyo.js"]')) {
    var ap = document.createElement("script");
    ap.src = "/assets/apoyo.js?v=20261221e"; ap.defer = true;
    ap.dataset.nombre = "Esta guía"; ap.dataset.tipo = "guia"; ap.dataset.visitas = "1"; ap.dataset.scroll = "60";
    document.body.appendChild(ap);
  }

  /* Recursos solo para la comunidad: si el artículo tiene descargas, se piden con correo (assets/recursos.js). */
  if (/^\/blog\/[^/]+/.test(location.pathname) && document.querySelector('.prose a[download], .prose a[href^="/media/"][href$=".pdf"], .prose a[href^="/media/"][href$=".md"], .prose a[href^="/media/"][href$=".zip"], a.dl-btn, a.dl-alt, a.dl-thumb, a.btn-r')) {
    var rc = document.createElement("script");
    rc.src = "/assets/recursos.js?v=20261221a"; rc.defer = true;
    document.body.appendChild(rc);
  }
})();
