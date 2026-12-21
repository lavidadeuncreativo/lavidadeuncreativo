/* Cursor tipo puntero redondeado. Al pasar por links y botones se vuelve un círculo grande (120 px) que invierte los colores de lo que tiene abajo, con una chispa al dar clic (anillo rojo de la marca + rayitas que salen). La punta va exactamente donde está el mouse (sin retraso);
   solo la inclinación y la etiqueta usan suavizado. Se apaga en pantallas táctiles. */
(function () {
  "use strict";
  if (!window.matchMedia || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var st = document.createElement("style");
  st.textContent =
    "html.cur,html.cur *{cursor:none!important}html.cur :is(input,textarea,select,[contenteditable]){cursor:auto!important}" +
    ".cur-a{position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;width:34px;height:34px;margin:-5px 0 0 -5px;opacity:0;transition:opacity .18s;will-change:transform;contain:layout style}" +
    ".cur-a i{display:block;width:100%;height:100%;transform-origin:5px 5px;transition:transform .45s cubic-bezier(.34,1.56,.64,1)}" +
    ".cur-a svg{display:block;width:100%;height:100%;overflow:visible;filter:drop-shadow(0 2px 4px rgba(0,0,0,.22)) drop-shadow(0 8px 18px rgba(0,0,0,.12))}" +
    ".cur-a.hov i{transform:scale(.55)}.cur-a.down i{transform:scale(.86);transition-duration:.12s}.cur-b{position:fixed;left:0;top:0;z-index:2147483646;pointer-events:none;width:120px;height:120px;margin:-60px 0 0 -60px;border-radius:50%;background:#fff;mix-blend-mode:difference;transform:translate3d(-200px,-200px,0) scale(0);will-change:transform}.cur-b.on{transition:none}.cur-a.off{opacity:0!important}" +
    ".cur-l{position:fixed;left:0;top:0;z-index:2147483646;pointer-events:none;padding:7px 12px 7px 11px;border-radius:999px;background:#111;color:#fff;" +
    "font:500 12.5px/1 Figtree,ui-sans-serif,system-ui,sans-serif;letter-spacing:.01em;white-space:nowrap;box-shadow:0 6px 20px rgba(0,0,0,.18);" +
    "opacity:0;transform-origin:0 0;will-change:transform}" +
    ".cur-l b{display:inline-block;font-weight:500;transform:scale(.6);opacity:0;transition:transform .4s cubic-bezier(.34,1.56,.64,1),opacity .2s}" +
    ".cur-l.on{opacity:1}.cur-l.on b{transform:none;opacity:1}" +
    ".cur-k{position:fixed;left:0;top:0;z-index:2147483645;pointer-events:none;width:0;height:0}" +
    ".cur-k b{position:absolute;left:-22px;top:-22px;width:44px;height:44px;border-radius:50%;border:2.5px solid #c8402a}" +
    ".cur-k i{position:absolute;left:-1.5px;top:-7px;width:3px;height:14px;border-radius:3px;background:#111}";
  document.head.appendChild(st);

  var el = document.createElement("div");
  el.className = "cur-a"; el.setAttribute("aria-hidden", "true");
  el.innerHTML = '<i><svg viewBox="0 0 32 32"><path d="M5.6 4.3c-.9-.4-1.7.4-1.3 1.3l7.4 20.7c.3.9 1.6.9 1.9 0l2.8-8.3c.1-.3.4-.6.7-.7l8.3-2.8c.9-.3.9-1.6 0-1.9Z" fill="#111" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/></svg></i>';
  var tilt = el.firstChild;
  var big = document.createElement("div");
  big.className = "cur-b"; big.setAttribute("aria-hidden", "true");
  document.body.appendChild(big);
  var bx = -200, by = -200, bs = 0, bsT = 0;
  var lab = document.createElement("div");
  lab.className = "cur-l"; lab.setAttribute("aria-hidden", "true"); lab.innerHTML = "<b></b>";
  var labText = lab.firstChild;
  document.body.appendChild(lab); document.body.appendChild(el);
  document.documentElement.classList.add("cur");

  var mx = -100, my = -100, lx = -100, ly = -100, px = -100, vx = 0, rot = 0, seen = false, dirty = true, label = "";

  function labelFor(t) {
    if (!t.closest) return "";
    var d = t.closest("[data-cursor]");
    if (d) return d.getAttribute("data-cursor");
    if (t.closest(".hm-vinyl, .hm-disc")) return "Dale play";
    var c = t.closest(".hm-card, .hb-card");
    if (c) { var a = c.closest("a") || c.querySelector("a"); return a && a.target === "_blank" ? "Abrir ↗" : "Leer"; }
    return "";
  }

  window.addEventListener("pointermove", function (e) {
    if (e.pointerType && e.pointerType !== "mouse") return;
    mx = e.clientX; my = e.clientY; dirty = true;
    if (!seen) { seen = true; lx = mx; ly = my; px = mx; el.style.opacity = 1; }
  }, {passive: true});
  document.addEventListener("pointerleave", function () { el.style.opacity = 0; bsT = 0; lab.classList.remove("on"); seen = false; });
  document.addEventListener("pointerenter", function () { if (seen) el.style.opacity = 1; });
  /* Chispa al dar clic: un anillo que se abre y 8 rayitas que salen disparadas */
  function spark(x, y) {
    if (reduce || !document.body.animate) return;
    var k = document.createElement("div"); k.className = "cur-k"; k.setAttribute("aria-hidden", "true");
    k.style.transform = "translate3d(" + x + "px," + y + "px,0)";
    var ring = document.createElement("b"); k.appendChild(ring);
    ring.animate([{ transform: "scale(.2)", opacity: 1 }, { transform: "scale(1.5)", opacity: 0 }],
      { duration: 520, easing: "cubic-bezier(.2,.7,.3,1)", fill: "forwards" });
    var n = 8, off = Math.random() * 45;
    for (var j = 0; j < n; j++) {
      var r = document.createElement("i"), a = off + j * 360 / n, d = 28 + Math.random() * 10;
      k.appendChild(r);
      r.animate([
        { transform: "rotate(" + a + "deg) translateY(-10px) scaleY(.4)", opacity: 1 },
        { transform: "rotate(" + a + "deg) translateY(-" + d + "px) scaleY(1)", opacity: 1, offset: .55 },
        { transform: "rotate(" + a + "deg) translateY(-" + (d + 6) + "px) scaleY(.2)", opacity: 0 }
      ], { duration: 480, easing: "cubic-bezier(.2,.8,.3,1)", fill: "forwards" });
    }
    document.body.appendChild(k);
    setTimeout(function () { k.remove(); }, 600);
  }
  window.addEventListener("pointerdown", function (e) {
    el.classList.add("down");
    if (e.pointerType === "mouse" && e.button === 0 && !(e.target.closest && e.target.closest("input,textarea,select,[contenteditable]"))) spark(e.clientX, e.clientY);
  });
  window.addEventListener("pointerup", function () { el.classList.remove("down"); });
  document.addEventListener("pointerover", function (e) {
    var t = e.target;
    var hv = !!(t.closest && t.closest("a,button,label,summary,[role=button]"));
    el.classList.toggle("hov", hv); bsT = hv ? 1 : 0;
    el.classList.toggle("off", !!(t.closest && t.closest("input,textarea,select,[contenteditable]")));
    var l = labelFor(t);
    if (l !== label) { label = l; if (l) labText.textContent = l; lab.classList.toggle("on", !!l); }
  });

  function frame() {
    /* Punta pegada al mouse: cero retraso */
    if (dirty) { el.style.transform = "translate3d(" + mx + "px," + my + "px,0)"; dirty = false; }
    if (!reduce) {
      /* Inclinación ligera según la velocidad horizontal */
      vx += ((mx - px) - vx) * 0.25; px = mx;
      var target = Math.max(-12, Math.min(12, vx * 0.9));
      rot += (target - rot) * 0.18;
      if (Math.abs(rot) > 0.05) tilt.style.rotate = rot.toFixed(2) + "deg"; else if (rot) { rot = 0; tilt.style.rotate = "0deg"; }
      /* Etiqueta: sigue con suavizado */
      lx += (mx - lx) * 0.2; ly += (my - ly) * 0.2;
    } else { lx = mx; ly = my; }
    bx += (mx - bx) * (reduce ? 1 : 0.28); by += (my - by) * (reduce ? 1 : 0.28);
    bs += (bsT * (el.classList.contains("down") ? .85 : 1) - bs) * (reduce ? 1 : 0.2);
    if (bs > 0.002 || bsT) big.style.transform = "translate3d(" + bx.toFixed(1) + "px," + by.toFixed(1) + "px,0) scale(" + bs.toFixed(3) + ")";
    else if (big.style.transform.indexOf("scale(0)") < 0) big.style.transform = "translate3d(-200px,-200px,0) scale(0)";
    if (label) lab.style.transform = "translate3d(" + (lx + 30).toFixed(1) + "px," + (ly + 36).toFixed(1) + "px,0)";
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
