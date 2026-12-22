/* Puerta de la comunidad para las herramientas (Bruma, Sintétiko Lab…).
   Para usar una herramienta hay que unirse a la comunidad con el correo (newsletter en Kit, por /api/suscribir).
   Se carga en el <head> SIN defer, con data-nombre="Bruma": así tapa la herramienta antes de que se vea.
   Quien ya dio su correo (en el inicio, en una descarga del blog o aquí) tiene "lvdc-comunidad" en localStorage y entra directo.
   En otro navegador o celular basta con volver a poner el correo: Kit lo reconoce y no lo duplica.
   Ojo: es un candado amable, no seguridad (quien sepa borrar esto en el navegador puede entrar). */
(function () {
  "use strict";
  var KEY = "lvdc-comunidad";
  try { if (localStorage.getItem(KEY)) return; } catch (e) { return; }
  var me = document.currentScript, nombre = (me && me.dataset.nombre) || "esta herramienta";
  var html = document.documentElement;
  html.classList.add("puerta-on");

  var st = document.createElement("style");
  st.textContent =
    "html.puerta-on body>*:not(.pt-bg):not(.bpre):not(.cur-a):not(.cur-l){filter:blur(14px) saturate(.9);pointer-events:none!important;user-select:none}" +
    "html.puerta-on,html.puerta-on body{overflow:hidden!important}" +
    ".pt-bg{position:fixed;inset:0;z-index:2147483640;display:grid;place-items:center;padding:20px;background:rgba(12,12,12,.38);font-family:Figtree,system-ui,-apple-system,sans-serif;animation:ptIn .35s ease both}" +
    ".pt-box{width:min(460px,100%);background:#fff;color:#111;border:1.5px solid #111;border-radius:26px;box-shadow:8px 8px 0 #111;padding:28px 24px 20px;text-align:center;animation:ptPop .5s cubic-bezier(.2,1.3,.4,1) both}" +
    ".pt-tag{display:inline-block;padding:4px 11px;border:1px solid #111;border-radius:999px;font-size:12.5px;font-weight:600}" +
    ".pt-box h2{margin:14px 0 8px;font-size:clamp(24px,5vw,30px);line-height:1.1;letter-spacing:-.025em;font-weight:700}" +
    ".pt-box p{margin:0 auto;max-width:360px;color:#555;font-size:15px;line-height:1.45}" +
    ".pt-form{display:flex;flex-direction:column;gap:8px;margin-top:18px;text-align:left}" +
    ".pt-form input[type=email]{height:50px;border:1.5px solid #111;border-radius:15px;padding:0 15px;font:inherit;font-size:16px;outline:none;color:#111;background:#fff}" +
    ".pt-form input[type=email]:focus{box-shadow:0 0 0 4px rgba(200,54,31,.18)}" +
    ".pt-form button{height:50px;border:0;border-radius:15px;background:#111;color:#fff;font:inherit;font-size:15.5px;font-weight:600;cursor:pointer}" +
    ".pt-form button:disabled{opacity:.55}" +
    ".pt-msg{min-height:18px;font-size:13px;color:#555;text-align:center}.pt-msg[data-t=error]{color:#b4321c;font-weight:600}.pt-msg[data-t=ok]{color:#111;font-weight:600}" +
    ".pt-foot{margin-top:6px;font-size:12.5px;color:#777}.pt-foot a{color:#111}" +
    ".pt-hp{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}" +
    ".pt-bg.sale{animation:ptOut .45s ease forwards}" +
    "@keyframes ptIn{from{opacity:0}}@keyframes ptPop{from{opacity:0;transform:translateY(16px) scale(.96)}}@keyframes ptOut{to{opacity:0}}" +
    "@media (prefers-reduced-motion:reduce){.pt-bg,.pt-box{animation:none}}";
  (document.head || html).appendChild(st);

  function montar() {
    var bg = document.createElement("div");
    bg.className = "pt-bg";
    bg.innerHTML = '<div class="pt-box" role="dialog" aria-modal="true" aria-labelledby="pt-t">' +
      '<span class="pt-tag">✦ Solo para la comunidad</span>' +
      '<h2 id="pt-t"></h2>' +
      '<p>Mis herramientas son gratis para quien está en la comunidad. Pon tu correo y entras al instante. Si ya eres parte, pon el mismo correo.</p>' +
      '<form class="pt-form" novalidate><label class="pt-hp" for="pt-e">Tu correo</label>' +
      '<input id="pt-e" type="email" name="email" placeholder="tu@correo.com" autocomplete="email" inputmode="email" required>' +
      '<input class="pt-hp" type="text" name="sitio" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<button type="submit">Unirme y entrar</button><div class="pt-msg" role="status" aria-live="polite">Gratis. Sin spam. Te sales cuando quieras.</div></form>' +
      '<p class="pt-foot">Al unirte aceptas el <a href="/privacidad">aviso de privacidad</a>. <a href="/">← Regresar al inicio</a></p></div>';
    bg.querySelector("h2").textContent = "Entra a " + nombre;
    document.body.appendChild(bg);
    var f = bg.querySelector("form"), em = f.querySelector("#pt-e"), tr = f.querySelector('[name="sitio"]'), btn = f.querySelector("button"), msg = f.querySelector(".pt-msg");
    var decir = function (t, k) { msg.textContent = t; msg.dataset.t = k || ""; };
    setTimeout(function () { try { em.focus(); } catch (e) {} }, 80);
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var v = (em.value || "").trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) { decir("Ese correo no se ve bien. Revísalo.", "error"); em.focus(); return; }
      btn.disabled = true; decir("Un segundo…");
      fetch("/api/suscribir", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: v, sitio: tr.value }) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok && j.ok, j: j }; }); })
        .then(function (x) {
          // Si Kit pide verificar, igual ya dejó su correo: entra y se le avisa que confirme.
          if (x.ok || (x.j && x.j.error === "verificar")) {
            try { localStorage.setItem(KEY, JSON.stringify({ t: Date.now(), d: v.split("@")[1] || "" })); } catch (er) {}
            if (window.va) try { window.va("event", { name: "puerta", data: { herramienta: nombre } }); } catch (er) {}
            decir("¡Listo, ya estás dentro! Revisa tu correo para confirmar ✦", "ok");
            setTimeout(function () {
              bg.classList.add("sale"); html.classList.remove("puerta-on");
              setTimeout(function () { bg.remove(); dispatchEvent(new Event("resize")); }, 450);
            }, 900);
          } else decir(x.j && x.j.error === "correo" ? "Ese correo no se ve bien. Revísalo." : "No se pudo ahorita. Intenta otra vez en un momento.", "error");
        })
        .catch(function () { decir("No se pudo ahorita. Intenta otra vez en un momento.", "error"); })
        .then(function () { btn.disabled = false; });
    });
  }
  if (document.body) montar(); else document.addEventListener("DOMContentLoaded", montar);
})();
