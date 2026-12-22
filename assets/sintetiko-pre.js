/* Precarga de /sintetiko: el contador de cuadros de una cámara de rollo avanza (21 a 24) sobre una tira de negativo
   que corre, y al final la pantalla "se revela" con un destello cálido y se desvanece.
   Sale una vez por visita, dura alrededor de 1.4 s, se salta con clic o tecla y no aparece con "reducir movimiento".
   Va en el <head> sin defer. La precarga "Humain made." (assets/preloader.js) es solo del inicio. */
(function () {
  "use strict";
  var d = document, html = d.documentElement, KEY = "pl-seen-sintetiko";
  function listo() { window.__skPreDone = true; window.dispatchEvent(new Event("sk:listo")); }
  var ver = true;
  try { ver = !sessionStorage.getItem(KEY); } catch (e) {}
  if (!ver || (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) { listo(); return; }
  try { sessionStorage.setItem(KEY, "1"); } catch (e) {}

  html.classList.add("skp-on");
  var st = d.createElement("style");
  st.textContent =
    "html.skp-on body{overflow:hidden}" +
    ".skp{position:fixed;inset:0;z-index:2147483645;background:#fff;color:#111;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;transition:opacity .7s ease}" +
    ".skp::after{content:'';position:absolute;inset:0;background:radial-gradient(70% 60% at 60% 40%,rgba(255,170,90,.55),rgba(255,120,60,.15) 60%,transparent);opacity:0;transition:opacity .45s ease;pointer-events:none}" +
    ".skp.revela::after{opacity:1}.skp.fuera{opacity:0;pointer-events:none}" +
    ".skp-n{font:22px/1 'Share Tech Mono',ui-monospace,Menlo,monospace;letter-spacing:.12em;color:#FF8C32;text-shadow:0 0 8px rgba(255,80,0,.55)}" +
    ".skp-t{position:relative;width:240px;height:58px;overflow:hidden;border-radius:4px;background:#141414;-webkit-mask-image:linear-gradient(90deg,transparent,#000 18%,#000 82%,transparent);mask-image:linear-gradient(90deg,transparent,#000 18%,#000 82%,transparent)}" +
    ".skp-t::before,.skp-t::after{content:'';position:absolute;left:-36px;right:-36px;height:6px;background:radial-gradient(circle,#E9E5DB 0 2px,transparent 2.4px) 0 0/12px 6px repeat-x;animation:skpAv 1.2s cubic-bezier(.65,0,.35,1) infinite}" +
    ".skp-t::before{top:4px}.skp-t::after{bottom:4px}" +
    ".skp-t i{position:absolute;top:13px;bottom:13px;width:54px;border-radius:2px;background:linear-gradient(135deg,#6b5a49,#b98a5e 60%,#e3b27a);opacity:.85;animation:skpAv 1.2s cubic-bezier(.65,0,.35,1) infinite}" +
    "@keyframes skpAv{from{transform:translateX(0)}to{transform:translateX(-60px)}}" +
    ".skp-l{margin:0;font:400 28px/1 'Instrument Serif',Georgia,serif;letter-spacing:-.01em}" +
    ".skp-l span{color:#C8361F}";
  d.head.appendChild(st);

  var t0 = Date.now(), pre, hecho = false, timer = 0;
  function poner() {
    pre = d.createElement("div");
    pre.className = "skp"; pre.setAttribute("role", "presentation");
    var cuadros = "";
    for (var i = 0; i < 6; i++) cuadros += '<i style="left:' + (8 + i * 60) + 'px"></i>';
    pre.innerHTML = '<p class="skp-n">21</p><div class="skp-t">' + cuadros + '</div><p class="skp-l">Sintétiko Lab<span>.</span></p>';
    d.body.appendChild(pre);
    var n = 21, num = pre.querySelector(".skp-n");
    timer = setInterval(function () { if (n < 24) { n++; num.textContent = String(n); } }, 300);
    pre.addEventListener("click", quitar);
    d.addEventListener("keydown", quitar, { once: true });
  }
  function quitar() {
    if (hecho) return; hecho = true;
    var espera = Math.max(0, 1250 - (Date.now() - t0));
    setTimeout(function () {
      if (timer) clearInterval(timer);
      if (!pre) { html.classList.remove("skp-on"); listo(); return; }
      pre.classList.add("revela");
      setTimeout(function () {
        html.classList.remove("skp-on"); listo();
        pre.classList.add("fuera");
        setTimeout(function () { if (pre.parentNode) pre.parentNode.removeChild(pre); }, 750);
      }, 380);
    }, espera);
  }
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", function () { poner(); quitar(); }); else { poner(); quitar(); }
  setTimeout(quitar, 3000); /* red de seguridad */
})();
