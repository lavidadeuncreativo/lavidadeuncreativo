/* Guía Kindle: botón "Copiar" en cada bloque de comandos */
(function () {
  "use strict";
  var blocks = document.querySelectorAll(".prose pre:not(.kw-pre)");
  Array.prototype.forEach.call(blocks, function (pre) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pill copy-code";
    btn.textContent = "Copiar";
    btn.addEventListener("click", function () {
      var code = pre.querySelector("code");
      var text = code ? code.textContent : pre.textContent;
      var done = function () { btn.textContent = "¡Copiado!"; setTimeout(function () { btn.textContent = "Copiar"; }, 1600); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () {});
      } else {
        var ta = document.createElement("textarea");
        ta.value = text; document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy"); done(); } catch (e) {}
        document.body.removeChild(ta);
      }
    });
    pre.appendChild(btn);
  });
})();
/* Abre la guía completa si un enlace apunta a algo dentro de ella */
(function () {
  "use strict";
  var full = document.getElementById("guia-completa");
  if (!full) return;
  function openFor(hash) {
    if (!hash || hash.length < 2) return;
    var el = document.getElementById(decodeURIComponent(hash.slice(1)));
    if (el && full.contains(el) && !full.open) { full.open = true; setTimeout(function () { el.scrollIntoView(); }, 30); }
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (a) openFor(a.getAttribute("href"));
  });
  window.addEventListener("hashchange", function () { openFor(location.hash); });
  openFor(location.hash);
})();
