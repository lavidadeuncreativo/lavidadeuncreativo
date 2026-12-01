/* Entre vivos y muertos: linterna que revela notas y aparición de secciones */
(function () {
  "use strict";
  var d = document, reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hero = d.querySelector(".ev-hero"), dark = d.querySelector(".ev-dark");
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  if (hero && dark) {
    var tx = 50, ty = 45, x = 50, y = 45, t0 = performance.now(), manual = false, lastMove = 0;
    if (fine) {
      hero.addEventListener("pointermove", function (e) {
        var r = hero.getBoundingClientRect();
        tx = (e.clientX - r.left) / r.width * 100; ty = (e.clientY - r.top) / r.height * 100;
        manual = true; lastMove = performance.now();
      }, {passive: true});
    } else {
      /* En celular la luz sigue tu dedo, y si no tocas se pasea sola */
      hero.addEventListener("touchmove", function (e) {
        var r = hero.getBoundingClientRect(), t = e.touches[0];
        tx = (t.clientX - r.left) / r.width * 100; ty = (t.clientY - r.top) / r.height * 100;
        manual = true; lastMove = performance.now();
      }, {passive: true});
    }
    dark.style.setProperty("--lr", (fine ? 260 : 170) + "px");
    function loop(now) {
      if (!manual || now - lastMove > 2500) {
        manual = false;
        var k = (now - t0) / 1000;
        tx = 50 + Math.sin(k * 0.55) * 34 + Math.sin(k * 1.3) * 6;
        ty = 48 + Math.cos(k * 0.42) * 28 + Math.sin(k * 1.7) * 5;
      }
      var ease = reduce ? 1 : 0.12;
      x += (tx - x) * ease; y += (ty - y) * ease;
      /* Pequeño temblor de linterna */
      var j = reduce ? 0 : (Math.random() - 0.5) * 0.25;
      dark.style.setProperty("--lx", (x + j).toFixed(2) + "%");
      dark.style.setProperty("--ly", (y + j).toFixed(2) + "%");
      requestAnimationFrame(loop);
    }
    if (!reduce) requestAnimationFrame(loop); else { dark.style.setProperty("--lr", "320px"); }
  }

  function reveal() {
    if (reduce || !("IntersectionObserver" in window)) return;
    var items = Array.prototype.slice.call(d.querySelectorAll(".ev-hero-in > *, .ev-sec-h, .ev-file, .ev-steps li, .ev-ask > *, .ev-foot, .ev-case-h > *, .ev-ficha, .ev-prose > *, .ev-timeline li, .ev-banned li, .ev-split-g > div, .ev-stats > div, .ev-diagram"));
    items.forEach(function (el, i) { el.classList.add("ev-ri"); el.style.transitionDelay = (el.closest(".ev-hero") ? i * 120 : (i % 3) * 90) + "ms"; });
    d.documentElement.classList.add("ev-rv");
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, {rootMargin: "0px 0px -6% 0px"});
    items.forEach(function (el) { io.observe(el); });
  }
  if (d.documentElement.classList.contains("pl-on")) window.addEventListener("pl:done", reveal, {once: true}); else reveal();

  /* Barra roja de progreso en los expedientes */
  var bar = d.querySelector(".ev-prog i");
  if (bar) {
    var tick = false;
    var upd = function () { tick = false; var h = d.documentElement.scrollHeight - innerHeight; bar.style.setProperty("--p", h > 0 ? Math.min(1, scrollY / h).toFixed(4) : 0); };
    addEventListener("scroll", function () { if (!tick) { tick = true; requestAnimationFrame(upd); } }, {passive: true}); upd();
  }
})();

/* Expedientes: indice y desbloqueo para la comunidad */
(function () {
  var d = document, root = d.documentElement, HASH = "91b47de7eccbc402a3085ac800633508d0ab1bc580cce5d753ad9a4771b90ba0";
  var toc = d.querySelector(".ev-toc");
  if (toc && innerWidth < 1280) toc.removeAttribute("open");
  var links = toc ? [].slice.call(toc.querySelectorAll("a")) : [];
  var gateEl = d.getElementById("desbloquear");
  links.forEach(function (a) {
    a.addEventListener("click", function (e) {
      var t = d.getElementById(a.getAttribute("href").slice(1));
      if (!t) return;
      e.preventDefault();
      if (!root.classList.contains("evym-open") && gateEl && t.closest(".ev-locked")) t = gateEl;
      t.scrollIntoView({behavior: "smooth", block: "start"});
      if (innerWidth < 1280 && toc) toc.removeAttribute("open");
    });
  });
  if ("IntersectionObserver" in window && links.length) {
    var map = {};
    links.forEach(function (a) { map[a.getAttribute("href").slice(1)] = a; });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (en.isIntersecting) { links.forEach(function (a) { a.classList.remove("on"); }); var a = map[en.target.id]; if (a) a.classList.add("on"); }
      });
    }, {rootMargin: "-20% 0px -70% 0px"});
    Object.keys(map).forEach(function (id) { var h = d.getElementById(id); if (h) io.observe(h); });
  }
  var f = d.querySelector(".ev-gate-f");
  if (!f) return;
  var msg = d.querySelector(".ev-gate-msg");
  var norm = function (v) { return v.trim().toUpperCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, ""); };
  var hex = function (buf) { return [].map.call(new Uint8Array(buf), function (b) { return ("0" + b.toString(16)).slice(-2); }).join(""); };
  f.addEventListener("submit", function (e) {
    e.preventDefault();
    var v = norm(f.k.value);
    if (!v) { msg.textContent = "Escribe la clave primero."; return; }
    if (!window.crypto || !crypto.subtle) { msg.textContent = "Tu navegador no pudo revisar la clave. Prueba con otro."; return; }
    crypto.subtle.digest("SHA-256", new TextEncoder().encode(v)).then(function (b) {
      if (hex(b) === HASH) {
        try { localStorage.setItem("evym-key", HASH); } catch (err) {}
        root.classList.add("evym-open");
        msg.textContent = "Listo. Bienvenido al archivo.";
      } else {
        msg.textContent = "Esa no es. La clave está en nuestra bio de Instagram.";
        f.classList.remove("shake"); void f.offsetWidth; f.classList.add("shake");
      }
    });
  });
})();
