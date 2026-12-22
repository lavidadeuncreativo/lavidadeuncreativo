/* Precarga de /sintetiko: caen 4 fotos instantáneas, una tras otra, y se enciman con giros al azar.
   Cada una trae una foto editada en Sintétiko Lab (al azar) que se revela rápido, de lechosa a color.
   Luego todo se desvanece. Dura alrededor de 2 s, sale una vez por visita, se salta con clic o tecla
   y no aparece con "reducir movimiento". Va en el <head> sin defer.
   La precarga "Humain made." (assets/preloader.js) es solo del inicio. */
(function () {
  "use strict";
  var d = document, html = d.documentElement, KEY = "pl-seen-sintetiko";
  var FOTOS = ["billar", "pastor", "micheladas", "virgen", "lampara", "auto-beige", "helados", "tacos", "coyoacan", "atardecer"];
  var N = 4, PASO = 340, SALIDA = 2000;
  function listo() { window.__skPreDone = true; window.dispatchEvent(new Event("sk:listo")); }
  var ver = true;
  try { ver = !sessionStorage.getItem(KEY); } catch (e) {}
  if (!ver || (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) { listo(); return; }
  try { sessionStorage.setItem(KEY, "1"); } catch (e) {}

  /* 4 fotos distintas al azar, con giro y desplazamiento al azar */
  var pool = FOTOS.slice(), elegidas = [];
  for (var i = 0; i < N; i++) elegidas.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  var imgs = elegidas.map(function (n) { var im = new Image(); im.decoding = "async"; im.alt = ""; im.src = "/media/2026-12/sintetiko-m-" + n + ".jpg"; return im; });
  function azar(a, b) { return a + Math.random() * (b - a); }

  html.classList.add("skp-on");
  var st = d.createElement("style");
  st.textContent =
    "html.skp-on body{overflow:hidden}" +
    ".skp{position:fixed;inset:0;z-index:2147483645;background:#ECEBE7;display:grid;place-items:center;transition:opacity .5s ease}" +
    ".skp.fuera{opacity:0;pointer-events:none}" +
    ".skp-m{position:relative;width:min(200px,50vw);aspect-ratio:.84}" +
    ".skp-c{position:absolute;inset:0;padding:9px 9px 0;background:#F4F0E8;border-radius:3px;" +
    "box-shadow:0 22px 44px -22px rgba(0,0,0,.45),0 2px 6px rgba(0,0,0,.08);" +
    "transform:translate(var(--x),-60px) rotate(var(--r0)) scale(1.08);opacity:0;" +
    "transition:transform .55s cubic-bezier(.22,1.25,.4,1),opacity .25s ease}" +
    ".skp-c.in{transform:translate(var(--x),var(--y)) rotate(var(--r));opacity:1}" +
    ".skp-f{position:relative;aspect-ratio:1;overflow:hidden;background:#3a3836}" +
    ".skp-f img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform:scale(1.12);" +
    "filter:brightness(1.85) saturate(0) contrast(.45) blur(3px);transition:filter .8s cubic-bezier(.33,0,.2,1)}" +
    ".skp-c.rev .skp-f img{filter:none}" +
    ".skp-f::after{content:'';position:absolute;inset:0;background:#E9E6DF;opacity:.92;transition:opacity .8s cubic-bezier(.33,0,.2,1)}" +
    ".skp-c.rev .skp-f::after{opacity:0}" +
    ".skp-n{height:38px;display:grid;place-items:center;font:400 16px/1 'Instrument Serif',Georgia,serif;color:#2A3050;letter-spacing:-.01em}";
  d.head.appendChild(st);

  var t0 = Date.now(), pre, hecho = false;
  function poner() {
    pre = d.createElement("div");
    pre.className = "skp"; pre.setAttribute("role", "presentation");
    var m = d.createElement("div"); m.className = "skp-m"; pre.appendChild(m);
    var cartas = imgs.map(function (im, k) {
      var c = d.createElement("div"); c.className = "skp-c";
      var r = (k % 2 ? 1 : -1) * azar(3, 9);
      c.style.setProperty("--r", r.toFixed(1) + "deg");
      c.style.setProperty("--r0", (r * 1.8).toFixed(1) + "deg");
      c.style.setProperty("--x", azar(-18, 18).toFixed(0) + "px");
      c.style.setProperty("--y", azar(-10, 10).toFixed(0) + "px");
      c.innerHTML = '<div class="skp-f"></div><div class="skp-n">' + (k === N - 1 ? "Sintétiko Lab" : "") + "</div>";
      c.querySelector(".skp-f").appendChild(im);
      m.appendChild(c);
      return c;
    });
    d.body.appendChild(pre);
    /* Cada foto cae a su turno y se revela al llegar */
    cartas.forEach(function (c, k) {
      setTimeout(function () {
        c.classList.add("in");
        setTimeout(function () { c.classList.add("rev"); }, 160);
      }, 60 + k * PASO);
    });
    pre.addEventListener("click", function () { quitar(true); });
    d.addEventListener("keydown", function () { quitar(true); }, { once: true });
  }
  var fuera = false, tSalida = 0;
  function salir() {
    if (fuera) return; fuera = true;
    html.classList.remove("skp-on"); listo();
    if (!pre) return;
    pre.classList.add("fuera");
    setTimeout(function () { if (pre.parentNode) pre.parentNode.removeChild(pre); }, 550);
  }
  function quitar(ya) {
    if (ya === true) { clearTimeout(tSalida); salir(); return; }
    if (hecho) return; hecho = true;
    tSalida = setTimeout(salir, Math.max(0, SALIDA - (Date.now() - t0)));
  }
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", function () { poner(); quitar(); }); else { poner(); quitar(); }
  setTimeout(function () { quitar(true); }, 3200); /* red de seguridad */
})();
