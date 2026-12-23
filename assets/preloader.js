/* Preloader: "Humain made." en blanco en el inicio y "¿Tiempo para leer?" en negro en el blog, palabra por palabra y una cortina que sube.
   Sale una vez por visita, dura menos de 3 s, se salta con clic o tecla y no aparece con "reducir movimiento". */
(function () {
  "use strict";
  var d = document, html = d.documentElement;
  var isBlog = /^\/blog\/?$/.test(location.pathname);
  var KEY = "pl-seen" + (isBlog ? "-blog" : "");
  try { if (sessionStorage.getItem(KEY)) return; } catch (e) {}
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  /* Colores: inicio en azul profundo (como su fondo predeterminado, así no hay destello), blog en negro */
  var bg = isBlog ? "#0f0f0e" : "#040A22", ink = isBlog ? "#f4f1ea" : "#F2F4FF", acc = isBlog ? "inherit" : "#FF2E9A", mut = isBlog ? "#8d8a83" : "#8C96C8";
  html.classList.add("pl-on");
  var st = d.createElement("style");
  st.textContent =
    "html.pl-on body{visibility:hidden;overflow:hidden}" +
    ".pl{visibility:visible;position:fixed;inset:0;z-index:2147483645;background:" + bg + ";color:" + ink + ";display:grid;place-items:center;padding:6vw;" +
    "transition:transform 1s cubic-bezier(.76,0,.24,1);will-change:transform}" +
    ".pl.up{transform:translateY(-100%)}" +
    ".pl p{margin:0;white-space:nowrap;text-align:center;font:400 min(7.4vw,76px)/1 Figtree,ui-sans-serif,system-ui,sans-serif;letter-spacing:-.04em}" +
    ".pl p em{font-family:\"Instrument Serif\",Georgia,serif;font-style:italic;font-weight:400;letter-spacing:-.02em;color:" + acc + "}" +
    ".pl .w{display:inline-block;overflow:hidden;vertical-align:top;padding:.04em .02em .1em;margin:-.04em -.02em -.1em}" +
    ".pl .w>span{display:inline-block;transform:translateY(110%) rotate(4deg);filter:blur(8px);opacity:0;" +
    "transition:transform 1s cubic-bezier(.16,1,.3,1),filter .8s ease,opacity .5s ease}" +
    ".pl.go .w>span{transform:none;filter:none;opacity:1}" +
    ".pl.out .w>span{transform:translateY(-40%);opacity:0;filter:blur(6px);transition-duration:.6s}" +
    ".pl small{position:absolute;bottom:28px;left:0;right:0;text-align:center;font:500 12px/1 Figtree,system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;opacity:0;transition:opacity .6s .9s;color:" + mut + "}" +
    ".pl.go small{opacity:1}";
  d.head.appendChild(st);

  var en = false;
  try { en = localStorage.getItem("lang") === "en"; } catch (e) {}
  var words = isBlog
    ? (en ? [["Time", 0], ["to", 1], ["read?", 1]] : [["¿Tiempo", 0], ["para", 1], ["leer?", 1]])
    : [["Humain", 0], ["made.", 1]];
  var done = false, pl;

  function finish() {
    if (done) return; done = true;
    try { sessionStorage.setItem(KEY, "1"); } catch (e) {}
    if (!pl) { html.classList.remove("pl-on"); window.dispatchEvent(new Event("pl:done")); return; }
    pl.classList.add("out");
    setTimeout(function () {
      html.classList.remove("pl-on");
      window.dispatchEvent(new Event("pl:done"));
      pl.classList.add("up");
      setTimeout(function () { pl.remove(); }, 1100);
    }, 260);
  }

  function start() {
    pl = d.createElement("div");
    pl.className = "pl"; pl.setAttribute("role", "presentation");
    pl.innerHTML = "<p>" + words.map(function (w) {
      var t = w[1] ? "<em>" + w[0] + "</em>" : w[0];
      return '<span class="w"><span>' + t + "</span></span>";
    }).join(" ") + "</p><small>" + (en ? "Tap to enter" : "Toca para entrar") + "</small>";
    d.body.appendChild(pl);
    /* Que la frase siempre quepa en una línea, con la fuente que sea */
    var para = pl.querySelector("p");
    function fit() {
      para.style.fontSize = "";
      var max = Math.min(window.innerWidth * 0.84, 1100), w = para.scrollWidth;
      if (w > max) para.style.fontSize = (parseFloat(getComputedStyle(para).fontSize) * max / w).toFixed(1) + "px";
    }
    fit();
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(fit);
    var spans = pl.querySelectorAll(".w>span");
    for (var i = 0; i < spans.length; i++) spans[i].style.transitionDelay = (i * 0.11) + "s";
    requestAnimationFrame(function () { requestAnimationFrame(function () { pl.classList.add("go"); }); });
    pl.addEventListener("click", finish);
    d.addEventListener("keydown", finish, {once: true});
    setTimeout(finish, 2300);
  }

  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", start); else start();
  setTimeout(finish, 5000); /* red de seguridad */
})();
