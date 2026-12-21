/* Comunidad: formularios de suscripción a la newsletter y botones de "Invítame algo".
   Formulario: <form data-kit> con un input[type=email] name="email", un input escondido name="sitio" (trampa para bots)
   y un elemento [data-kit-msg] para los mensajes. Manda el correo a /api/suscribir (el CSP no deja enviar formularios directo).
   Botón de apoyo: cualquier elemento con [data-apoyo] abre las opciones de la barra de apoyo (assets/apoyo.js). */
(function () {
  "use strict";
  var MSG = {
    enviando: "Un segundo…",
    ok: "¡Listo! Revisa tu correo y confirma para entrar ✦",
    correo: "Ese correo no se ve bien. Revísalo y vuelve a intentar.",
    error: "No se pudo ahorita. Intenta otra vez en un momento."
  };
  Array.prototype.forEach.call(document.querySelectorAll("form[data-kit]"), function (f) {
    var email = f.querySelector('input[name="email"]'), trampa = f.querySelector('input[name="sitio"]');
    var msg = f.querySelector("[data-kit-msg]"), btn = f.querySelector('button[type="submit"]');
    var decir = function (t, tipo) { if (msg) { msg.textContent = t; msg.dataset.tipo = tipo || ""; } };
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var v = (email.value || "").trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) { decir(MSG.correo, "error"); email.focus(); return; }
      btn.disabled = true; decir(MSG.enviando);
      fetch("/api/suscribir", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: v, sitio: trampa ? trampa.value : "" })
      }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok && j.ok, j: j }; }); })
        .then(function (x) {
          if (x.ok) { f.classList.add("hecho"); email.value = ""; decir(MSG.ok, "ok"); }
          else decir(x.j && x.j.error === "correo" ? MSG.correo : MSG.error, "error");
        })
        .catch(function () { decir(MSG.error, "error"); })
        .then(function () { btn.disabled = false; });
    });
  });
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-apoyo]"); if (!b || !window.Apoyo) return;
    e.preventDefault(); window.Apoyo.abrir();
  });
})();
