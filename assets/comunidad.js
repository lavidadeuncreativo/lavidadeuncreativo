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
    error: "No se pudo ahorita. Intenta otra vez en un momento.",
    verificar: "Falta un paso: Kit quiere confirmar que no eres un robot. "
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
          if (x.ok) { try { localStorage.setItem("lvdc-comunidad", JSON.stringify({ t: Date.now() })); } catch (er) {} f.classList.add("hecho"); email.value = ""; decir(MSG.ok, "ok"); }
          else if (x.j && x.j.error === "verificar" && /^https:\/\/app\.kit\.com\//.test(x.j.url || "")) {
            try { localStorage.setItem("lvdc-comunidad", JSON.stringify({ t: Date.now() })); } catch (er) {}
            decir(MSG.verificar, "ok");
            var a = document.createElement("a"); a.href = x.j.url; a.target = "_blank"; a.rel = "noopener";
            a.textContent = "Confirmar aquí ↗"; a.style.fontWeight = "700"; a.style.textDecoration = "underline";
            if (msg) msg.appendChild(a);
          }
          else decir(x.j && x.j.error === "correo" ? MSG.correo : MSG.error, "error");
        })
        .catch(function () { decir(MSG.error, "error"); })
        .then(function () { btn.disabled = false; });
    });
  });
  /* Prueba social: cuántos hay en la comunidad (api/comunidad.js lee el total real de Kit).
     Desde 100 se muestra el número; antes, "Sé de los primeros 100"; si no hay dato, no se muestra nada. */
  var proof = document.querySelectorAll("[data-kit-proof]");
  if (proof.length) {
    fetch("/api/comunidad").then(function (r) { return r.json(); }).then(function (j) {
      var n = j && typeof j.total === "number" ? j.total : null;
      if (n === null) return;
      var txt = n >= 100 ? "Ya somos " + n.toLocaleString("es-MX") : "Sé de los primeros 100";
      Array.prototype.forEach.call(proof, function (el) { el.textContent = txt; el.hidden = false; });
    }).catch(function () {});
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-apoyo]"); if (!b || !window.Apoyo) return;
    e.preventDefault(); window.Apoyo.abrir();
  });
})();
