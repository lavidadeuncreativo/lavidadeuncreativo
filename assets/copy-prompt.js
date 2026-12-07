/* Botones "Copiar prompt": copian el texto del bloque indicado en data-copyprompt */
(function () {
  "use strict";
  var btns = document.querySelectorAll("[data-copyprompt]");
  Array.prototype.forEach.call(btns, function (b) {
    b.addEventListener("click", function () {
      var el = document.getElementById(b.getAttribute("data-copyprompt"));
      if (!el) return;
      var text = el.textContent;
      var label = b.textContent;
      var done = function () {
        b.textContent = "¡Copiado!";
        setTimeout(function () { b.textContent = label; }, 1600);
      };
      var fallback = function () {
        var r = document.createRange();
        r.selectNodeContents(el);
        var s = window.getSelection();
        s.removeAllRanges();
        s.addRange(r);
        try { document.execCommand("copy"); } catch (e) {}
        done();
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, fallback);
      } else {
        fallback();
      }
    });
  });
})();
