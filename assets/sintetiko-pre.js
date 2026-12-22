/* Precarga de /sintetiko: aparece una foto instantánea en blanco y una de las fotos editadas en Sintétiko Lab
   (al azar) se revela despacio, de lechosa a color, como una Polaroid. Después la foto se va.
   Sale una vez por visita, dura alrededor de 2 s, se salta con clic o tecla y no aparece con "reducir movimiento".
   Va en el <head> sin defer. La precarga "Humain made." (assets/preloader.js) es solo del inicio. */
(function () {
  "use strict";
  var d = document, html = d.documentElement, KEY = "pl-seen-sintetiko";
  var FOTOS = ["billar", "pastor", "micheladas", "virgen", "lampara", "auto-beige", "helados", "tacos", "coyoacan", "atardecer"];
  function listo() { window.__skPreDone = true; window.dispatchEvent(new Event("sk:listo")); }
  var ver = true;
  try { ver = !sessionStorage.getItem(KEY); } catch (e) {}
  if (!ver || (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) { listo(); return; }
  try { sessionStorage.setItem(KEY, "1"); } catch (e) {}

  var src = "/media/2026-12/sintetiko-m-" + FOTOS[Math.floor(Math.random() * FOTOS.length)] + ".jpg";
  var img = new Image(); img.decoding = "async"; img.src = src;

  html.classList.add("skp-on");
  var st = d.createElement("style");
  st.textContent =
    "html.skp-on body{overflow:hidden}" +
    ".skp{position:fixed;inset:0;z-index:2147483645;background:#fff;display:grid;place-items:center;transition:opacity .6s ease}" +
    ".skp.fuera{opacity:0;pointer-events:none}" +
    ".skp-c{width:min(210px,52vw);padding:10px 10px 0;background:#F4F0E8;border-radius:3px;box-shadow:0 24px 50px -24px rgba(0,0,0,.45),0 2px 6px rgba(0,0,0,.08);" +
    "transform:translateY(14px) rotate(-3deg);opacity:0;transition:transform .9s cubic-bezier(.22,1,.36,1),opacity .5s ease}" +
    ".skp.in .skp-c{transform:rotate(-3deg);opacity:1}" +
    ".skp.fuera .skp-c{transform:translateY(-16px) rotate(-1deg)}" +
    ".skp-f{position:relative;aspect-ratio:1;overflow:hidden;background:#3a3836}" +
    ".skp-f img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform:scale(1.14);" +
    "filter:brightness(1.85) saturate(0) contrast(.45) blur(3px);transition:filter 1.3s cubic-bezier(.33,0,.2,1)}" +
    ".skp.rev .skp-f img{filter:none}" +
    ".skp-f::after{content:'';position:absolute;inset:0;background:#E9E6DF;opacity:.92;transition:opacity 1.3s cubic-bezier(.33,0,.2,1)}" +
    ".skp.rev .skp-f::after{opacity:0}" +
    ".skp-n{height:42px;display:grid;place-items:center;font:400 17px/1 'Instrument Serif',Georgia,serif;color:#2A3050;letter-spacing:-.01em}";
  d.head.appendChild(st);

  var t0 = Date.now(), pre, hecho = false;
  function poner() {
    pre = d.createElement("div");
    pre.className = "skp"; pre.setAttribute("role", "presentation");
    pre.innerHTML = '<div class="skp-c"><div class="skp-f"></div><div class="skp-n">Sintétiko Lab</div></div>';
    pre.querySelector(".skp-f").appendChild(img);
    d.body.appendChild(pre);
    requestAnimationFrame(function () { requestAnimationFrame(function () { pre.classList.add("in"); }); });
    /* La foto se revela cuando ya cargó (o a los 0.9 s, lo que pase primero) */
    var revelada = false;
    function revelar() { if (revelada) return; revelada = true; setTimeout(function () { pre.classList.add("rev"); }, 250); }
    if (img.complete) revelar(); else { img.addEventListener("load", revelar); img.addEventListener("error", revelar); }
    setTimeout(revelar, 900);
    pre.addEventListener("click", function () { quitar(true); });
    d.addEventListener("keydown", function () { quitar(true); }, { once: true });
  }
  var fuera = false, tSalida = 0;
  function salir() {
    if (fuera) return; fuera = true;
    html.classList.remove("skp-on"); listo();
    if (!pre) return;
    pre.classList.add("fuera");
    setTimeout(function () { if (pre.parentNode) pre.parentNode.removeChild(pre); }, 650);
  }
  function quitar(ya) {
    if (ya === true) { clearTimeout(tSalida); salir(); return; }
    if (hecho) return; hecho = true;
    tSalida = setTimeout(salir, Math.max(0, 2300 - (Date.now() - t0)));
  }
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", function () { poner(); quitar(); }); else { poner(); quitar(); }
  setTimeout(function () { quitar(true); }, 3500); /* red de seguridad */
})();
