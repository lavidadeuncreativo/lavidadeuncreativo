/* Barra de apoyo · lavidadeuncreativo.com
   Una barra abajo, estilo Wikipedia, para que quien use una herramienta o lea una guía pueda invitarte algo.
   Se agrega con una línea en cualquier página del sitio:

     <script src="/assets/apoyo.js" data-nombre="Bruma" defer></script>

   Atributos opcionales en esa misma etiqueta:
     data-nombre    Nombre de la herramienta o guía ("Bruma", "La guía del Kindle"). Por defecto: "Esto".
     data-tipo      "herramienta" o "guia". Cambia un poco el texto. Por defecto: "herramienta".
     data-espera    Segundos de uso antes de que aparezca. Por defecto: 60.
     data-visitas   Desde qué visita aparece (1 = desde la primera). Por defecto: 2.
     data-scroll    Para guías: aparece al leer este porcentaje de la página (0 a 100). Por defecto: no se usa.
     data-auto      "no" para que nunca salga sola; solo con un botón que llame a window.Apoyo.abrir() (como en el inicio).

   Para verla sin esperar: agrega ?apoyo al final de la dirección.
   Desde el código de la página: window.Apoyo.mostrar(), window.Apoyo.abrir() (muestra la barra con las opciones abiertas)
   y window.Apoyo.esconder(). En el sitio, cualquier botón con [data-apoyo] llama a abrir() (assets/comunidad.js).
   Avisa a la página con el evento "apoyo:cambio" y deja la clase "apoyo-on" en <html> mientras se ve,
   con su alto en la variable CSS --apoyo-h, para que la página acomode lo que tenga abajo. */
(function () {
  "use strict";

  // ---------- Configuración: aquí cambias montos, textos y links ----------
  var LINK = "https://link.mercadopago.com.mx/lavidadeuncreativo"; // tu link personal: quien paga escribe el monto
  var OPCIONES = [
    // url: pega aquí un "Link de pago" de Mercado Pago con ese monto fijo y la opción abre directo con el monto puesto.
    // Si lo dejas vacío, se abre tu link personal y le decimos a la persona qué monto escribir.
    { monto: 20, icono: "🚌", titulo: "Mi trayecto en Metrobús", detalle: "Para llegar al trabajo", url: "" },
    { monto: 50, icono: "☕", titulo: "Un café", detalle: "El clásico", url: "" },
    { monto: 100, icono: "🍲", titulo: "Una comida completa", detalle: "Con agua de sabor", url: "" },
    { monto: 500, icono: "✨", titulo: "Un mes de Claude", detalle: "Para seguir creando herramientas", url: "" },
    { monto: 0, icono: "💛", titulo: "Lo que tú quieras", detalle: "Tú eliges el monto", url: "" }
  ];
  var CLAVE = "apoyo-lvdc";          // se comparte en todo el sitio: si apoyas o cierras en una página, aplica en todas
  var DIAS_CERRAR = 14;              // si la cierras, no vuelve en estos días
  var DIAS_APOYO = 60;               // si das clic en una opción, no vuelve en estos días
  var COMPARTIR_UTM = "compartir";

  var me = document.currentScript || document.querySelector('script[src*="apoyo.js"]');
  var ds = (me && me.dataset) || {};
  var nombre = ds.nombre || "Esto";
  var guia = ds.tipo === "guia";
  var espera = ds.espera != null ? +ds.espera : 60;
  var minVis = ds.visitas != null ? +ds.visitas : 2;
  var scrollPct = ds.scroll != null ? +ds.scroll : null;
  var auto = ds.auto !== "no";
  var forzar = /[?&]apoyo\b/.test(location.search);

  var st = {};
  try { st = JSON.parse(localStorage.getItem(CLAVE) || "{}") || {}; } catch (e) {}
  function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(st)); } catch (e) {} }
  var ruta = location.pathname.replace(/\/+$/, "") || "/";
  st.v = st.v || {}; st.v[ruta] = (st.v[ruta] || 0) + 1; guardar();

  var css =
    ".apy{position:fixed;left:0;right:0;bottom:0;z-index:2147483000;font-family:inherit;color:#1c1712;" +
    "background:#fffdf9;border-top:1px solid rgba(28,23,18,.08);box-shadow:0 -12px 40px rgba(0,0,0,.08);" +
    "transform:translateY(110%);transition:transform .7s cubic-bezier(.2,1.3,.4,1);-webkit-font-smoothing:antialiased}" +
    "html.apoyo-on .apy{transform:none}" +
    ".apy *{box-sizing:border-box;margin:0;font-family:inherit}" +
    ".apy-in{display:flex;align-items:center;gap:12px;max-width:1240px;margin:0 auto;padding:12px 20px}" +
    ".apy-i{font-size:22px;flex:none}" +
    ".apy p{flex:1;min-width:0;font-size:13.5px;line-height:1.4;color:#4a443c}" +
    ".apy p b{color:#1c1712}" +
    ".apy-b{flex:none;border:0;cursor:pointer;padding:9px 14px;border-radius:14px;font-size:13px;font-weight:600;background:#f1ece4;color:#1c1712;white-space:nowrap;transition:transform .2s}" +
    ".apy-b:hover{transform:translateY(-1px)}" +
    ".apy-b.on{background:#1c1712;color:#fff}" +
    ".apy-x{flex:none;border:0;background:none;cursor:pointer;width:32px;height:32px;border-radius:50%;font-size:14px;color:#8a8279}" +
    ".apy-x:hover{background:#f1ece4}" +
    ".apy-op{position:absolute;right:20px;bottom:calc(100% + 10px);width:min(360px,calc(100vw - 24px));padding:14px;border-radius:22px;" +
    "background:#fffdf9;box-shadow:0 24px 60px rgba(0,0,0,.22);opacity:0;transform:translateY(10px) scale(.98);pointer-events:none;" +
    "transition:opacity .25s,transform .35s cubic-bezier(.2,1.3,.4,1)}" +
    ".apy.abierto .apy-op{opacity:1;transform:none;pointer-events:auto}" +
    ".apy-op h3{font-size:17px;font-weight:700;margin:2px 4px 2px}" +
    ".apy-op>small{display:block;font-size:12.5px;color:#7a7268;margin:0 4px 10px}" +
    ".apy-o{display:flex;align-items:center;gap:12px;width:100%;border:0;background:none;cursor:pointer;text-align:left;padding:9px 10px;border-radius:14px;color:#1c1712;transition:background .2s}" +
    ".apy-o:hover,.apy-o:focus-visible{background:#f4efe7;outline:none}" +
    ".apy-o em{font-style:normal;font-size:20px;width:36px;height:36px;border-radius:12px;background:#f4efe7;display:grid;place-items:center;flex:none}" +
    ".apy-o span{flex:1;min-width:0;display:flex;flex-direction:column}" +
    ".apy-o b{font-size:14px}" +
    ".apy-o small{font-size:12px;color:#7a7268}" +
    ".apy-o i{font-style:normal;font-weight:700;font-size:14px;font-variant-numeric:tabular-nums}" +
    ".apy-msg{display:none;margin:8px 4px 2px;padding:10px 12px;border-radius:14px;background:#fff3e8;font-size:13px;line-height:1.4}" +
    ".apy-msg.on{display:block}" +
    ".apy-msg a{color:#c2410c;font-weight:700}" +
    ".apy-pie{display:block;margin:8px 4px 0;font-size:11px;color:#9a938a}" +
    "@media (max-width:700px){.apy-in{flex-wrap:wrap;gap:8px 10px;padding:12px 14px}.apy p{flex-basis:calc(100% - 70px);font-size:12.5px}.apy p span{display:none}" +
    ".apy-b{flex:1}.apy-op{right:12px}}" +
    "@media (prefers-reduced-motion:reduce){.apy,.apy-op{transition:none}}";

  var tituloTxt = nombre + " es gratis y la hago yo solito.";
  var cuerpoTxt = guia
    ? "Sin anuncios ni muros de pago. Si esta guía te ayudó, invítame algo para seguir escribiendo. Y si ahorita no se puede, compartirla también ayuda muchísimo."
    : "Sin anuncios ni cuentas. Si te está sirviendo, invítame algo para seguir mejorándola. Y si ahorita no se puede, compartirla también ayuda muchísimo.";

  var bar, opBox, msg, armado = false, visible = false;
  var fmt = function (n) { return "$" + n.toLocaleString("es-MX"); };

  function armar() {
    if (armado) return; armado = true;
    var s = document.createElement("style"); s.textContent = css; document.head.appendChild(s);
    bar = document.createElement("div"); bar.className = "apy"; bar.setAttribute("role", "region"); bar.setAttribute("aria-label", "Apoya este proyecto");
    bar.innerHTML =
      '<div class="apy-op" role="dialog" aria-label="Elige cómo apoyar"><h3>Elige cómo apoyar 🙌</h3><small>Se abre Mercado Pago en otra pestaña para pagar seguro.</small><div class="apy-list"></div>' +
      '<div class="apy-msg" aria-live="polite"></div><span class="apy-pie">Gracias por llegar hasta aquí. De verdad.</span></div>' +
      '<div class="apy-in"><span class="apy-i" aria-hidden="true">☕</span><p><b></b> <span></span></p>' +
      '<button class="apy-b on" data-a="apoyar" aria-expanded="false">Invítame algo</button><button class="apy-b" data-a="compartir">Compartir</button>' +
      '<button class="apy-x" data-a="cerrar" aria-label="Ahora no">✕</button></div>';
    bar.querySelector("p b").textContent = tituloTxt;
    bar.querySelector("p span").textContent = cuerpoTxt;
    opBox = bar.querySelector(".apy-op"); msg = bar.querySelector(".apy-msg");
    var list = bar.querySelector(".apy-list");
    OPCIONES.forEach(function (o, i) {
      var b = document.createElement("button"); b.className = "apy-o"; b.dataset.i = i;
      b.innerHTML = "<em></em><span><b></b><small></small></span><i></i>";
      b.querySelector("em").textContent = o.icono;
      b.querySelector("b").textContent = o.titulo;
      b.querySelector("small").textContent = o.detalle;
      b.querySelector("i").textContent = o.monto ? fmt(o.monto) : "";
      list.appendChild(b);
    });
    bar.addEventListener("click", function (e) {
      var o = e.target.closest(".apy-o"); if (o) return elegir(OPCIONES[+o.dataset.i]);
      var a = e.target.closest("[data-a]"); if (!a) return;
      if (a.dataset.a === "apoyar") abrir(!bar.classList.contains("abierto"));
      if (a.dataset.a === "cerrar") esconder(DIAS_CERRAR);
      if (a.dataset.a === "compartir") compartir(a);
    });
    document.addEventListener("pointerdown", function (e) { if (bar.classList.contains("abierto") && !bar.contains(e.target)) abrir(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && bar.classList.contains("abierto")) abrir(false); });
    document.body.appendChild(bar);
  }
  function abrir(v) {
    bar.classList.toggle("abierto", v);
    bar.querySelector('[data-a="apoyar"]').setAttribute("aria-expanded", v ? "true" : "false");
    if (v) { msg.className = "apy-msg"; var f = opBox.querySelector(".apy-o"); f && f.focus({ preventScroll: true }); }
  }
  function elegir(o) {
    var url = o.url || LINK;
    window.open(url, "_blank", "noopener");
    if (!o.url) {
      msg.innerHTML = o.monto
        ? "Abrimos Mercado Pago en otra pestaña. Escribe <b>" + fmt(o.monto) + "</b> como monto y listo 🙌"
        : "Abrimos Mercado Pago en otra pestaña. Escribe el monto que quieras 🙌";
      msg.innerHTML += ' <br><a href="' + LINK + '" target="_blank" rel="noopener">¿No se abrió? Da clic aquí</a>';
      msg.className = "apy-msg on";
    }
    st.hasta = Date.now() + DIAS_APOYO * 864e5; guardar();
    setTimeout(function () { esconder(); }, o.url ? 1500 : 9000);
  }
  function compartir(btn) {
    var url = location.origin + location.pathname + "?utm_source=" + COMPARTIR_UTM;
    var hecho = function () { btn.textContent = "Link copiado ✓"; setTimeout(function () { esconder(30); }, 1400); };
    if (navigator.share) navigator.share({ title: document.title, url: url }).then(function () { esconder(30); }, function () {});
    else if (navigator.clipboard) navigator.clipboard.writeText(url).then(hecho, function () { window.prompt("Copia este link:", url); });
    else window.prompt("Copia este link:", url);
  }
  function aviso() {
    var h = visible ? bar.offsetHeight : 0;
    document.documentElement.style.setProperty("--apoyo-h", h + "px");
    document.documentElement.classList.toggle("apoyo-on", visible);
    document.dispatchEvent(new CustomEvent("apoyo:cambio", { detail: { visible: visible, alto: h } }));
  }
  function mostrar() {
    armar(); if (visible) return;
    visible = true; requestAnimationFrame(function () { requestAnimationFrame(aviso); });
  }
  function esconder(dias) {
    if (dias) { st.hasta = Math.max(st.hasta || 0, Date.now() + dias * 864e5); guardar(); }
    if (!visible) return; visible = false; abrir(false); aviso();
  }
  window.Apoyo = {
    mostrar: mostrar,
    abrir: function () { mostrar(); setTimeout(function () { abrir(true); }, 380); },
    esconder: function () { esconder(); }
  };

  function puede() { return forzar || (auto && !(st.hasta > Date.now()) && st.v[ruta] >= minVis); }
  function iniciar() {
    if (!puede()) return;
    if (forzar) return setTimeout(mostrar, 1500);
    if (scrollPct != null) {
      var onS = function () {
        var max = document.documentElement.scrollHeight - innerHeight;
        if (max <= 0 || scrollY / max * 100 >= scrollPct) { removeEventListener("scroll", onS); mostrar(); }
      };
      addEventListener("scroll", onS, { passive: true });
    } else setTimeout(mostrar, espera * 1000);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
