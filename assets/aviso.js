/* Aviso de cookies · lavidadeuncreativo.com
   El sitio no usa cookies propias ni de rastreo (la analítica de Vercel no usa cookies). Lo único que se guarda en el
   navegador son preferencias y el trabajo de las herramientas, así que el aviso es informativo: "Entendido" y enlaces a
   /privacidad y /terminos. Sale una vez (clave "lvdc-aviso" en localStorage), abajo y compacto, sin tapar la página.
   En las herramientas de pantalla completa (data-modo="pastilla") sale como una pastilla chica en la esquina.
   Respeta "reducir movimiento". Si algún día se agrega rastreo con cookies, este aviso debe pasar a pedir permiso. */
(function () {
  "use strict";
  var KEY = "lvdc-aviso", d = document;
  try { if (localStorage.getItem(KEY)) return; } catch (e) { return; }
  var me = d.currentScript, pastilla = me && me.dataset.modo === "pastilla";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var css =
    ".avc{position:fixed;left:16px;bottom:calc(16px + var(--apoyo-h,0px));z-index:2147483000;max-width:min(440px,calc(100vw - 32px));" +
    "display:flex;align-items:center;gap:12px;padding:12px 12px 12px 16px;border:1.5px solid #111;border-radius:18px;background:#fff;color:#111;" +
    "box-shadow:5px 5px 0 #111;font:500 13.5px/1.45 Figtree,system-ui,-apple-system,sans-serif;transition:opacity .35s ease,transform .35s ease}" +
    ".avc.fuera{opacity:0;transform:translateY(10px)}" +
    ".avc p{margin:0}.avc a{color:#111;text-underline-offset:2px}" +
    ".avc button{flex:none;border:0;border-radius:12px;background:#111;color:#fff;font:600 13px/1 Figtree,system-ui,sans-serif;padding:10px 14px;cursor:pointer}" +
    ".avc button:focus-visible{outline:3px solid #C8361F;outline-offset:2px}" +
    ".avc.p{left:12px;bottom:12px;max-width:none;padding:6px 6px 6px 12px;border-radius:999px;box-shadow:3px 3px 0 #111;font-size:12px;gap:8px}" +
    ".avc.p button{padding:7px 11px;border-radius:999px;font-size:12px}" +
    ".avc .c{display:none}" +
    "@media (max-width:520px){.avc{left:12px;right:auto;bottom:calc(12px + var(--apoyo-h,0px) + var(--nav-h,0px) + env(safe-area-inset-bottom));max-width:calc(100vw - 24px);padding:6px 6px 6px 14px;border-radius:999px;box-shadow:3px 3px 0 #111;font-size:12.5px;gap:10px}" +
    ".avc .l{display:none}.avc .c{display:inline}.avc button{padding:8px 12px;border-radius:999px;font-size:12.5px}}" +
    (reduce ? ".avc{transition:none}" : "");
  function montar() {
    var st = d.createElement("style"); st.textContent = css; d.head.appendChild(st);
    var el = d.createElement("div");
    el.className = "avc" + (pastilla ? " p" : "");
    el.setAttribute("role", "region"); el.setAttribute("aria-label", "Aviso de cookies");
    el.innerHTML = pastilla
      ? '<p>Sin cookies de rastreo · <a href="/privacidad">Privacidad</a></p><button type="button">Entendido</button>'
      : '<p><span class="l">Este sitio no usa cookies de rastreo. Solo guarda en tu navegador lo necesario para que todo funcione. <a href="/privacidad">Privacidad</a> · <a href="/terminos">Términos</a></span><span class="c">Sin cookies de rastreo · <a href="/privacidad">Privacidad</a></span></p><button type="button">Entendido</button>';
    if (!reduce) el.classList.add("fuera");
    d.body.appendChild(el);
    if (!reduce) requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.remove("fuera"); }); });
    el.querySelector("button").addEventListener("click", function () {
      try { localStorage.setItem(KEY, JSON.stringify({ t: Date.now() })); } catch (e) {}
      if (reduce) { el.remove(); return; }
      el.classList.add("fuera"); setTimeout(function () { el.remove(); }, 400);
    });
  }
  /* Espera a que pase la animación de entrada del sitio para no taparla */
  function luego() { setTimeout(montar, 2600); }
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", luego); else luego();
})();
