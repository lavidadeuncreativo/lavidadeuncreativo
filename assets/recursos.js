/* Recursos del blog solo para la comunidad.
   Cualquier link de descarga dentro de un artículo (a[download], o un link a /media/ que termina en .pdf, .md, .zip, .csv, .xlsx o .docx)
   pide el correo antes de bajar el archivo. El correo se suscribe a la newsletter en Kit por /api/suscribir
   (el mismo camino que el formulario del inicio). Después de dar su correo una vez, el navegador lo recuerda
   (localStorage "lvdc-comunidad") y las demás descargas bajan directo.
   Ojo: es un candado amable, no seguridad. Los archivos siguen en su dirección pública.
   Se carga solo desde post.js en cualquier artículo que tenga descargas. */
(function () {
  "use strict";
  var KEY = "lvdc-comunidad";
  var esRecurso = function (a) {
    if (!a || a.closest(".rc")) return false;
    if (a.hasAttribute("download")) return true;
    var h = a.getAttribute("href") || "";
    return /^\/media\/.+\.(pdf|md|zip|csv|xlsx|docx)(\?|$)/i.test(h);
  };
  var dentro = function () { try { return !!localStorage.getItem(KEY); } catch (e) { return false; } };
  var marcar = function (email) { try { localStorage.setItem(KEY, JSON.stringify({ t: Date.now(), d: (email.split("@")[1] || "") })); } catch (e) {} };
  var bajar = function (a) {
    var b = document.createElement("a");
    b.href = a.href; if (a.hasAttribute("download")) b.setAttribute("download", a.getAttribute("download") || "");
    b.rel = "noopener"; b.style.display = "none"; b.className = "rc";
    document.body.appendChild(b); b.click(); setTimeout(function () { b.remove(); }, 1000);
  };

  var st = document.createElement("style");
  st.textContent =
    ".rc-bg{position:fixed;inset:0;z-index:2147483600;background:rgba(10,10,10,.45);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);display:grid;place-items:center;padding:20px;animation:rcIn .3s ease both}" +
    ".rc-box{width:min(440px,100%);background:#fff;color:#111;border:1.5px solid #111;border-radius:24px;box-shadow:8px 8px 0 #111;padding:26px 24px 22px;position:relative;font-family:Figtree,system-ui,sans-serif;animation:rcPop .45s cubic-bezier(.2,1.3,.4,1) both}" +
    ".rc-box h3{margin:0 0 6px;font-size:24px;line-height:1.15;letter-spacing:-.02em;font-weight:700}" +
    ".rc-box p{margin:0;color:#555;font-size:15px;line-height:1.45}" +
    ".rc-file{display:inline-flex;align-items:center;gap:8px;margin:14px 0 4px;padding:7px 12px;border-radius:999px;background:#f2f0ea;font-size:13px;font-weight:600;color:#111;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}" +
    ".rc-form{display:flex;flex-direction:column;gap:8px;margin-top:14px}" +
    ".rc-form input[type=email]{height:48px;border:1.5px solid #111;border-radius:14px;padding:0 14px;font:inherit;font-size:16px;outline:none}" +
    ".rc-form input[type=email]:focus{box-shadow:0 0 0 4px rgba(200,54,31,.18)}" +
    ".rc-form button{height:48px;border:0;border-radius:14px;background:#111;color:#fff;font:inherit;font-size:15px;font-weight:600;cursor:pointer}" +
    ".rc-form button:disabled{opacity:.55}" +
    ".rc-msg{min-height:18px;font-size:13px;color:#555;margin-top:2px}.rc-msg[data-t=error]{color:#b4321c;font-weight:600}.rc-msg[data-t=ok]{color:#111;font-weight:600}" +
    ".rc-x{position:absolute;top:12px;right:12px;width:34px;height:34px;border-radius:50%;border:0;background:#f2f0ea;font-size:16px;cursor:pointer}" +
    ".rc-hp{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}" +
    "@keyframes rcIn{from{opacity:0}}@keyframes rcPop{from{opacity:0;transform:translateY(14px) scale(.96)}}" +
    "@media (prefers-reduced-motion:reduce){.rc-bg,.rc-box{animation:none}}";
  document.head.appendChild(st);

  var abierto = null;
  function cerrar() { if (abierto) { abierto.remove(); abierto = null; document.removeEventListener("keydown", esc); } }
  function esc(e) { if (e.key === "Escape") cerrar(); }

  function pedir(a) {
    cerrar();
    var nombre = (a.getAttribute("download") || (a.getAttribute("href") || "").split("/").pop() || "el archivo").split("?")[0];
    var bg = document.createElement("div");
    bg.className = "rc-bg";
    bg.innerHTML = '<div class="rc-box" role="dialog" aria-modal="true" aria-labelledby="rc-t">' +
      '<button class="rc-x" type="button" aria-label="Cerrar">✕</button>' +
      '<h3 id="rc-t">Descárgalo gratis ✦</h3>' +
      '<p>Los recursos del blog son para la comunidad. Déjame tu correo y se baja al instante. Te aviso cuando salga algo nuevo, sin spam.</p>' +
      '<span class="rc-file">⬇︎ <span></span></span>' +
      '<form class="rc-form" novalidate><label class="rc-hp" for="rc-e">Tu correo</label>' +
      '<input id="rc-e" type="email" name="email" placeholder="tu@correo.com" autocomplete="email" inputmode="email" required>' +
      '<input class="rc-hp" type="text" name="sitio" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<button type="submit">Unirme y descargar</button><div class="rc-msg" role="status" aria-live="polite"></div></form></div>';
    bg.querySelector(".rc-file span").textContent = nombre;
    document.body.appendChild(bg); abierto = bg;
    document.addEventListener("keydown", esc);
    bg.addEventListener("click", function (e) { if (e.target === bg || e.target.closest(".rc-x")) cerrar(); });
    var f = bg.querySelector("form"), em = f.querySelector("#rc-e"), tr = f.querySelector('[name="sitio"]'), btn = f.querySelector("button"), msg = f.querySelector(".rc-msg");
    var decir = function (t, k) { msg.textContent = t; msg.dataset.t = k || ""; };
    setTimeout(function () { em.focus(); }, 60);
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var v = (em.value || "").trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) { decir("Ese correo no se ve bien. Revísalo.", "error"); em.focus(); return; }
      btn.disabled = true; decir("Un segundo…");
      fetch("/api/suscribir", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: v, sitio: tr.value }) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok && j.ok, j: j }; }); })
        .then(function (x) {
          // Si Kit pide verificar, igual ya dejó su correo: se descarga y se le avisa que confirme.
          if (x.ok || (x.j && x.j.error === "verificar")) {
            marcar(v); decir("¡Listo! Ya se está bajando. Revisa tu correo para confirmar ✦", "ok");
            if (window.va) try { window.va("event", { name: "recurso", data: { archivo: nombre } }); } catch (er) {}
            bajar(a); setTimeout(cerrar, 2600);
          } else decir(x.j && x.j.error === "correo" ? "Ese correo no se ve bien. Revísalo." : "No se pudo ahorita. Intenta otra vez en un momento.", "error");
        })
        .catch(function () { decir("No se pudo ahorita. Intenta otra vez en un momento.", "error"); })
        .then(function () { btn.disabled = false; });
    });
  }

  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a");
    if (!esRecurso(a) || dentro()) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) { /* abrir en otra pestaña también pasa por el correo */ }
    e.preventDefault();
    pedir(a);
  }, true);
})();
