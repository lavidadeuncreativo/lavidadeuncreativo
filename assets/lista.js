/* "Lo último que hice" en el inicio: máximo 8 artículos, y en compu la lista avanza con el scroll de la página.
   La sección se queda fija (sticky) mientras bajas y la lista sube al mismo ritmo; al terminar, la página sigue normal.
   Ya no hay una caja con su propio scroll, así que el mouse nunca se queda "atorado" ahí.
   En celular, o con "reducir movimiento", se ven los 8 completos, uno debajo del otro. */
(function () {
  "use strict";
  var MAX = 8;
  var sec = document.querySelector(".hm-reads"), box = sec && sec.querySelector(".hm-reads-box"), ol = box && box.querySelector("ol");
  if (!ol) return;
  Array.prototype.slice.call(ol.children, MAX).forEach(function (li) { li.remove(); });
  var more = sec.querySelector(".hm-reads-more");
  if (more) more.innerHTML = 'Los 8 más recientes · <a href="/blog">ver todos en el blog →</a>';

  var pin = document.createElement("div");
  pin.className = "hm-pin";
  while (sec.firstChild) pin.appendChild(sec.firstChild);
  sec.appendChild(pin);
  sec.classList.add("lista-on");

  var mq = window.matchMedia("(min-width: 861px) and (prefers-reduced-motion: no-preference)");
  var extra = 0, TOP = 96, tick = false;
  function medir() {
    if (!mq.matches) { sec.classList.remove("pegada"); sec.style.height = ""; ol.style.transform = ""; return; }
    sec.classList.add("pegada");
    sec.style.height = "";
    extra = Math.max(0, ol.scrollHeight - box.clientHeight);
    sec.style.height = (pin.offsetHeight + extra) + "px";
    mover();
  }
  function mover() {
    tick = false;
    if (!sec.classList.contains("pegada")) return;
    var p = extra ? Math.min(1, Math.max(0, (TOP - sec.getBoundingClientRect().top) / extra)) : 0;
    ol.style.transform = "translate3d(0," + (-p * extra).toFixed(1) + "px,0)";
    box.classList.toggle("end", p > .985);
  }
  addEventListener("scroll", function () { if (!tick) { tick = true; requestAnimationFrame(mover); } }, { passive: true });
  addEventListener("resize", medir);
  if (mq.addEventListener) mq.addEventListener("change", medir);
  addEventListener("load", medir);
  medir();
})();
