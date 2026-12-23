/* Inicio y blog: aparición con blur, reloj, brillo de borde y filtros */
(function () {
  "use strict";
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Título que entra palabra por palabra */
  function splitWords(h) {
    var out = [];
    Array.prototype.slice.call(h.childNodes).forEach(function (n) {
      if (n.nodeType === 3) {
        n.textContent.split(/(\s+)/).forEach(function (w) {
          if (!w) return;
          if (/^\s+$/.test(w)) { out.push(document.createTextNode(w)); return; }
          var o = document.createElement("span"); o.className = "hw"; var i = document.createElement("span"); i.textContent = w; o.appendChild(i); out.push(o);
        });
      } else { var o2 = document.createElement("span"); o2.className = "hw"; var i2 = document.createElement("span"); i2.appendChild(n.cloneNode(true)); o2.appendChild(i2); out.push(o2); }
    });
    h.textContent = ""; out.forEach(function (n) { h.appendChild(n); });
    h.querySelectorAll(".hw>span").forEach(function (sp, k) { sp.style.transitionDelay = (0.08 + k * 0.09) + "s"; });
    h.classList.add("hsplit");
  }
  var heads = $$(".hm-h1, .hb-head h1");
  if (!reduce) heads.forEach(splitWords);

  function go() {
  heads.forEach(function (h) { h.classList.add("hgo"); });
  if (!reduce && "IntersectionObserver" in window) {
    var items = $$(".hm-wrap > header > *, .hm-card, .hb-head > *, .hb-filters, .hb-card, .hm-foot");
    items.forEach(function (el, i) { el.classList.add("rv-i"); el.style.transitionDelay = Math.min(i * 60, 600) + "ms"; });
    document.documentElement.classList.add("rv");
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, {rootMargin: "0px 0px -4% 0px"});
    items.forEach(function (el) { io.observe(el); });
    setTimeout(function () { items.forEach(function (el) { el.style.transitionDelay = ""; }); }, 1500);
    var s = document.createElement("div"); s.className = "hm-siri"; s.setAttribute("aria-hidden", "true");
    document.body.appendChild(s); setTimeout(function () { s.remove(); }, 2600);
  }
  }
  if (document.documentElement.classList.contains("pl-on")) window.addEventListener("pl:done", go, {once: true}); else go();

  /* Luz suave que sigue al mouse dentro de cada tarjeta */
  if (!reduce && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    $$(".hm-card, .hb-card").forEach(function (c) {
      c.addEventListener("pointermove", function (e) {
        var r = c.getBoundingClientRect();
        c.style.setProperty("--mx", (e.clientX - r.left) + "px"); c.style.setProperty("--my", (e.clientY - r.top) + "px");
      }, {passive: true});
    });
  }

  /* Marca la página actual en el menú */
  $$(".hm-links a").forEach(function (a) {
    try { var u = new URL(a.href, location.href);
      if (u.origin === location.origin && u.pathname.replace(/\/$/, "") === location.pathname.replace(/\/$/, "")) a.setAttribute("aria-current", "page");
    } catch (e) {}
  });

  $$("[data-clock]").forEach(function (el) {
    var tz = el.getAttribute("data-tz") || "America/Mexico_City";
    function tick() {
      try { el.textContent = new Date().toLocaleTimeString("es-MX", {hour: "2-digit", minute: "2-digit", timeZone: tz}); }
      catch (e) { el.textContent = new Date().toLocaleTimeString("es-MX", {hour: "2-digit", minute: "2-digit"}); }
    }
    tick(); setInterval(tick, 15000);
  });

  var btns = $$(".hb-filters button");
  btns.forEach(function (b) {
    b.addEventListener("click", function () {
      var t = b.getAttribute("data-tag");
      btns.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      $$(".hb-card").forEach(function (c) {
        var tags = (c.getAttribute("data-tags") || "").split("|");
        c.style.display = !t || tags.indexOf(t) !== -1 ? "" : "none";
      });
    });
  });
})();

(function(){var b=document.querySelector('.hm-reads-box');if(!b)return;function f(){b.classList.toggle('end',b.scrollTop+b.clientHeight>=b.scrollHeight-4)}b.addEventListener('scroll',f,{passive:true});f();})();
/* Celular: la barra de abajo se esconde al bajar y regresa al subir, para no tapar lo que lees */
(function(){var nav=document.querySelector('.hm-links');if(!nav||!window.matchMedia)return;var mq=window.matchMedia('(max-width:640px)'),last=window.scrollY,ticking=false;
function f(){ticking=false;var y=window.scrollY,dy=y-last;if(!mq.matches||y<80){nav.classList.remove('esconde');last=y;return;}
var fin=y+window.innerHeight>=document.documentElement.scrollHeight-4;
if(fin){nav.classList.remove('esconde');}else if(dy>6){nav.classList.add('esconde');}else if(dy<-6){nav.classList.remove('esconde');}
if(Math.abs(dy)>6)last=y;}
window.addEventListener('scroll',function(){if(!ticking){ticking=true;requestAnimationFrame(f);}},{passive:true});
nav.addEventListener('focusin',function(){nav.classList.remove('esconde');});})();
