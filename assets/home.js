/* Inicio y blog: aparición con blur, reloj, brillo de borde y filtros */
(function () {
  "use strict";
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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
