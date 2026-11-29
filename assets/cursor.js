/* Cursor de flecha grande que sigue al mouse con resorte y gira hacia donde se mueve. Se apaga en pantallas táctiles. */
(function () {
  "use strict";
  if (!window.matchMedia || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var st = document.createElement("style");
  st.textContent = "html.cur,html.cur *{cursor:none!important}html.cur :is(input,textarea,select,[contenteditable]){cursor:auto!important}" +
    ".cur-a{position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;width:26px;height:26px;margin:0;transform-origin:0 0;will-change:transform;opacity:0;transition:opacity .2s}" +
    ".cur-a svg{display:block;width:100%;height:100%;overflow:visible;filter:drop-shadow(0 3px 6px rgba(0,0,0,.28));transition:transform .25s cubic-bezier(.3,1.6,.5,1)}" +
    ".cur-a.hov svg{transform:scale(1.25)}.cur-a.down svg{transform:scale(.85)}.cur-a.off{opacity:0!important}";
  document.head.appendChild(st);
  var el = document.createElement("div");
  el.className = "cur-a"; el.setAttribute("aria-hidden", "true");
  /* Flecha apuntando a la derecha con la punta en (0,0) */
  el.innerHTML = '<svg viewBox="0 0 34 34"><path d="M2 2 L2 26 L9 19.5 L14 30 L18.5 27.8 L13.6 17.6 L23 17.6 Z" fill="#141414" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/></svg>';
  document.body.appendChild(el);
  document.documentElement.classList.add("cur");

  var mx = -100, my = -100, x = -100, y = -100, vx = 0, vy = 0, ang = 0, seen = false;
  var K = reduce ? 1 : 0.26, D = reduce ? 0 : 0.7;
  window.addEventListener("pointermove", function (e) {
    if (e.pointerType && e.pointerType !== "mouse") return;
    mx = e.clientX; my = e.clientY;
    if (!seen) { x = mx; y = my; seen = true; el.style.opacity = 1; }
  }, {passive: true});
  document.addEventListener("pointerleave", function () { el.style.opacity = 0; seen = false; });
  document.addEventListener("pointerenter", function () { if (seen) el.style.opacity = 1; });
  window.addEventListener("pointerdown", function () { el.classList.add("down"); });
  window.addEventListener("pointerup", function () { el.classList.remove("down"); });
  document.addEventListener("pointerover", function (e) {
    var t = e.target;
    el.classList.toggle("hov", !!(t.closest && t.closest("a,button,label,summary,[role=button]")));
    el.classList.toggle("off", !!(t.closest && t.closest("input,textarea,select,[contenteditable]")));
  });

  function frame() {
    /* Resorte: acelera hacia el mouse y se frena con amortiguación */
    vx = (vx + (mx - x) * K) * D; vy = (vy + (my - y) * K) * D;
    if (reduce) { x = mx; y = my; } else { x += vx; y += vy; }
    var sp = Math.sqrt(vx * vx + vy * vy);
    var target = sp > 1.2 ? Math.max(-14, Math.min(14, Math.atan2(vy, vx) * 180 / Math.PI * 0.12)) : 0;
    if (sp <= 1.2) target = 0;
    var diff = ((target - ang + 540) % 360) - 180;
    ang += reduce ? 0 : diff * (sp > 1.2 ? 0.12 : 0.08);
    el.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px) rotate(" + ang.toFixed(1) + "deg)";
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
