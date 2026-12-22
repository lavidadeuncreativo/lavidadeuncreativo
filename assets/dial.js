/* "Lo último en el blog" en el inicio: un dial tipo "sundial".
   Los títulos salen en arco desde un eje en la orilla izquierda, con una regla de marcas que gira con ellos,
   y la tarjeta de la derecha muestra la portada del artículo que queda frente a la aguja.
   Se arma con la lista <ol> que ya está en el HTML (si falla el JS, se ve la lista normal).
   Gira con el scroll de la página: la sección se queda fija (sticky) mientras bajas y cada tramo de scroll pasa al
   siguiente artículo; al llegar al último, la página sigue normal. No intercepta la rueda, así que nunca se atora.
   También responde a arrastre, clic en un título y flechas del teclado (todo eso mueve el scroll de la página).
   Si la pantalla es muy baja para fijarlo, queda sin fijar: se mueve arrastrando y solo cada 4.5 s. */
(function () {
  "use strict";
  var sec = document.querySelector(".hm-dial-sec");
  var ol = sec && sec.querySelector(".hm-reads-box ol");
  if (!ol) return;

  var MAX = 10;
  var items = Array.prototype.slice.call(ol.querySelectorAll("li > a"), 0, MAX).map(function (a) {
    var t = (a.querySelector(".t") || a).textContent.trim();
    var corto = a.getAttribute("data-corto") || (t.indexOf(":") > 0 ? t.split(":")[0] : t.split(" ").slice(0, 5).join(" "));
    var img = a.querySelector("img");
    return { href: a.getAttribute("href"), titulo: t, corto: corto.replace(/^Hice /, ""),
      tipo: (a.querySelector(".k") || {}).textContent || "", n: (a.querySelector(".n") || {}).textContent || "",
      img: a.getAttribute("data-portada") || (img ? img.getAttribute("src") : "") };
  });
  if (items.length < 2) return;

  var quieto = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var d = document;
  function el(tag, cls, html) { var e = d.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  // ---------- Armado ----------
  var raiz = el("div", "dl");
  raiz.tabIndex = 0;
  raiz.setAttribute("role", "group");
  raiz.setAttribute("aria-roledescription", "carrusel");
  raiz.setAttribute("aria-label", "Artículos recientes. Usa las flechas para cambiar.");
  var dial = el("div", "dl-dial");
  var arm = el("div", "dl-arm");
  var needle = el("span", "dl-needle"); needle.setAttribute("aria-hidden", "true");
  var ticks = [];
  for (var k = 0; k < 120; k++) { var tk = el("span", "dl-tick" + (k % 5 === 0 ? " big" : "")); tk.setAttribute("aria-hidden", "true"); ticks.push(tk); arm.appendChild(tk); }
  var its = items.map(function (it, i) {
    var a = el("a", "dl-it", '<span class="n">' + esc(it.n) + "</span>" + esc(it.corto));
    a.href = it.href; a.tabIndex = -1; a.setAttribute("data-i", i); a.setAttribute("aria-label", it.titulo);
    arm.appendChild(a); return a;
  });
  dial.appendChild(arm); dial.appendChild(needle);

  var card = el("a", "dl-card");
  var imgBox = el("div", "dl-img");
  var cap = el("div", "dl-cap", '<div><small></small><b></b></div><span class="dl-go" aria-hidden="true">→</span>');
  card.appendChild(imgBox); card.appendChild(cap);
  var vivo = el("p", "hm-sr"); vivo.setAttribute("aria-live", "polite");
  var lado = el("div", "dl-lado");
  lado.appendChild(card);
  lado.appendChild(el("p", "dl-ayuda", quieto ? "Toca un título para verlo." : "Arrastra el dial o toca un título."));
  raiz.appendChild(dial); raiz.appendChild(lado); raiz.appendChild(vivo);
  ol.closest(".hm-reads-box").parentNode.insertBefore(raiz, ol.closest(".hm-reads-box"));
  sec.classList.add("dial-on");
  var pin = el("div", "dl-pin");
  while (sec.firstChild) pin.appendChild(sec.firstChild);
  sec.appendChild(pin);

  // Precarga de portadas (para que el cambio no espere a la red)
  var nat = {};
  items.forEach(function (it) { if (!it.img) return; var im = new Image(); im.onload = function () { nat[it.img] = [im.naturalWidth, im.naturalHeight]; }; im.src = it.img; });

  // ---------- Geometría ----------
  var G = {}, n = items.length;
  function geometria() {
    var chico = window.innerWidth <= 860;
    G.R = chico ? 190 : 300;          // radio donde empiezan los títulos
    G.step = chico ? 15 : 12.5;       // grados entre títulos
    G.hub = chico ? -96 : -150;       // el eje queda fuera, a la izquierda
    G.fs = chico ? 19 : 26;
    dial.style.setProperty("--hub-x", G.hub + "px");
    dial.style.setProperty("--r", G.R + "px");
    dial.style.setProperty("--fs", G.fs + "px");
    dial.style.setProperty("--tk-l", (chico ? 8 : 11) + "px");
    var rt = G.R - (chico ? 44 : 56);
    ticks.forEach(function (tk, k) { tk.style.transform = "rotate(" + (k * 3) + "deg) translateX(" + rt + "px)"; });
    its.forEach(function (a, i) { a.style.transform = "rotate(" + (i * G.step) + "deg) translate(" + G.R + "px,-50%)"; });
    G.arc = G.R * G.step * Math.PI / 180; // pixeles de arrastre por título
    G.tramo = chico ? 150 : 190;               // pixeles de scroll por artículo
    sec.style.height = "";
    G.top = Math.max(12, (window.innerHeight - pin.offsetHeight) / 2);
    G.fijo = pin.offsetHeight <= window.innerHeight - 24;
    sec.classList.toggle("dl-fijo", G.fijo);
    pin.style.top = G.fijo ? G.top + "px" : "";
    if (G.fijo) sec.style.height = (pin.offsetHeight + (n - 1) * G.tramo) + "px";
  }
  // En modo fijo, la posición del dial sale del scroll de la página
  function inicioSec() { return sec.getBoundingClientRect().top + window.scrollY - G.top; }
  function scrollPara(i) { return inicioSec() + limitar(i) * G.tramo; }
  function irScroll(i) {
    if (!G.fijo) return ir(i);
    window.scrollTo({ top: scrollPara(Math.round(i)), behavior: quieto ? "auto" : "smooth" });
  }
  function alScroll() {
    if (!G.fijo || arrastre) return;
    var p = (window.scrollY - inicioSec()) / G.tramo;
    meta = limitar(p);
    if (!raf) raf = requestAnimationFrame(animar);
  }

  // ---------- Estado y movimiento ----------
  var pos = 0, meta = 0, activo = -1, raf = 0, arrastre = null, ultimoCambio = 0;
  function limitar(v) { return Math.max(0, Math.min(n - 1, v)); }
  function pintar() {
    arm.style.transform = "rotate(" + (-pos * G.step) + "deg)";
    var i = Math.round(limitar(pos));
    if (i !== activo) elegir(i);
  }
  function animar() {
    raf = 0;
    if (!arrastre) {
      var dif = meta - pos;
      pos = Math.abs(dif) < 0.002 || quieto ? meta : pos + dif * 0.16;
    }
    pintar();
    if (arrastre || pos !== meta) raf = requestAnimationFrame(animar);
  }
  function ir(i) { meta = limitar(i); if (!raf) raf = requestAnimationFrame(animar); }

  // ---------- Tarjeta con "tablillas" ----------
  var SLATS = 5, capaActual = null;
  function elegir(i) {
    var dir = activo < 0 ? 1 : (i > activo ? 1 : -1);
    var rapido = performance.now() - ultimoCambio < 260;
    ultimoCambio = performance.now();
    activo = i;
    its.forEach(function (a, j) { a.classList.toggle("on", j === i); });
    var it = items[i];
    card.href = it.href;
    cap.querySelector("small").textContent = it.tipo;
    cap.querySelector("b").textContent = it.titulo;
    vivo.textContent = it.titulo;
    var W = imgBox.clientWidth, H = imgBox.clientHeight;
    var nw = (nat[it.img] || [1200, 630])[0], nh = (nat[it.img] || [1200, 630])[1];
    var sc = Math.max(W / nw, H / nh), bw = nw * sc, bh = nh * sc, ox = (W - bw) / 2, oy = (H - bh) / 2;
    var capa = el("div", "dl-capa"), sh = Math.ceil(H / SLATS);
    for (var k = 0; k < SLATS; k++) {
      var s = el("span", "dl-slat");
      s.style.top = (k * sh) + "px"; s.style.height = (sh + 1) + "px";
      s.style.backgroundImage = it.img ? 'url("' + it.img + '")' : "none";
      s.style.backgroundSize = bw + "px " + bh + "px";
      s.style.backgroundPosition = ox + "px " + (oy - k * sh) + "px";
      s.style.setProperty("--desde", (quieto || rapido ? 0 : dir * H) + "px");
      s.style.transitionDelay = (quieto || rapido ? 0 : (dir > 0 ? k : SLATS - 1 - k) * 45) + "ms";
      capa.appendChild(s);
    }
    if (rapido && !quieto) { capa.style.opacity = "0"; }
    imgBox.appendChild(capa);
    var vieja = capaActual; capaActual = capa;
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      capa.classList.add("entra"); capa.style.opacity = "";
      if (vieja) { vieja.classList.add("vieja"); setTimeout(function () { if (vieja.parentNode) vieja.remove(); }, 900); }
    }); });
  }

  // ---------- Arrastre (mouse: arriba/abajo; dedo: a los lados, para no estorbar el scroll) ----------
  var movido = false;
  dial.addEventListener("pointerdown", function (e) {
    if (e.button !== 0) return;
    arrastre = { x: e.clientX, y: e.clientY, p: pos, tipo: e.pointerType, t: performance.now(), v: 0, lp: pos, lt: performance.now() };
    movido = false; pausa();
  });
  window.addEventListener("pointermove", function (e) {
    if (!arrastre) return;
    var dx = e.clientX - arrastre.x, dy = e.clientY - arrastre.y;
    var delta = arrastre.tipo === "mouse" ? dy : dx;
    if (!movido) {
      if (Math.abs(delta) < 6) return;
      if (arrastre.tipo !== "mouse" && Math.abs(dy) > Math.abs(dx)) { arrastre = null; return; } // es scroll de la página
      movido = true; dial.classList.add("arrastra");
      try { dial.setPointerCapture(e.pointerId); } catch (er) {}
    }
    var p = arrastre.p - delta / G.arc;
    if (p < 0) p = p * 0.35; if (p > n - 1) p = n - 1 + (p - (n - 1)) * 0.35; // resistencia en las puntas
    var now = performance.now();
    arrastre.v = (p - arrastre.lp) / Math.max(1, now - arrastre.lt); arrastre.lp = p; arrastre.lt = now;
    pos = p;
    if (!raf) raf = requestAnimationFrame(animar);
  });
  function soltar() {
    if (!arrastre) return;
    var v = arrastre.v; arrastre = null; dial.classList.remove("arrastra");
    if (movido) { var dest = Math.round(limitar(pos + v * 160)); pos = meta = dest; irScroll(dest); } // un "flick" sigue de largo y se acomoda en el título más cercano
  }
  window.addEventListener("pointerup", soltar);
  window.addEventListener("pointercancel", soltar);
  dial.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest(".dl-it");
    if (movido) { e.preventDefault(); movido = false; return; }
    if (!a) return;
    var i = +a.getAttribute("data-i");
    if (i !== activo) { e.preventDefault(); pausa(); irScroll(i); }
  });
  dial.addEventListener("dragstart", function (e) { e.preventDefault(); });

  // ---------- Teclado ----------
  raiz.addEventListener("keydown", function (e) {
    var k = e.key;
    if (k === "ArrowDown" || k === "ArrowRight") { e.preventDefault(); pausa(); irScroll(Math.round(meta) + 1); }
    else if (k === "ArrowUp" || k === "ArrowLeft") { e.preventDefault(); pausa(); irScroll(Math.round(meta) - 1); }
    else if (k === "Home") { e.preventDefault(); pausa(); irScroll(0); }
    else if (k === "End") { e.preventDefault(); pausa(); irScroll(n - 1); }
    else if (k === "Enter" && e.target === raiz) { location.href = items[activo].href; }
  });

  // ---------- Solo, cada 4.5 s, mientras se ve y nadie lo está usando ----------
  var visible = false, encima = false, quietoHasta = 0, reloj = 0;
  function pausa() { quietoHasta = performance.now() + 9000; }
  function solo() {
    if (quieto || G.fijo || !visible || encima || arrastre || document.hidden || performance.now() < quietoHasta) return;
    ir(activo >= n - 1 ? 0 : activo + 1);
  }
  raiz.addEventListener("mouseenter", function () { encima = true; });
  raiz.addEventListener("mouseleave", function () { encima = false; });
  raiz.addEventListener("focusin", function () { encima = true; });
  raiz.addEventListener("focusout", function () { encima = false; });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }, { threshold: 0.35 }).observe(raiz);
  } else visible = true;
  if (!quieto) reloj = setInterval(solo, 4500);

  geometria(); pintar(); alScroll();
  window.addEventListener("scroll", alScroll, { passive: true });
  var rs = 0;
  window.addEventListener("resize", function () {
    clearTimeout(rs);
    rs = setTimeout(function () { geometria(); var i = activo; activo = -1; elegir(i); pintar(); alScroll(); }, 120);
  });
})();
