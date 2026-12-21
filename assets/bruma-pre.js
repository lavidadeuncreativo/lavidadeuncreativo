/* Preloader de Bruma: el mismo de la página de inicio (palabra por palabra y una cortina que sube),
   pero en blanco y con su propia frase. Usa la clase .bpre para no chocar con otros estilos.
   Sale una vez por visita, dura menos de 3 s, se salta con clic o tecla y no aparece con "reducir movimiento".
   La primera vez dice "Bruma, un espacio para ti". Si el navegador ya te conoce, dice "Bienvenido de vuelta"
   sobre el fondo de colores (con tus tonos) y es más corto. */
(function () {
  "use strict";
  var d = document, html = d.documentElement, KEY = "pl-seen-bruma";
  try { if (sessionStorage.getItem(KEY)) return; } catch (e) {}
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var back = false, base = "#fbd5b5", acc = "#ff6a2b";
  try {
    back = !!localStorage.getItem("bruma-visit") || !!localStorage.getItem("bruma");
    var sv = JSON.parse(localStorage.getItem("bruma") || "{}");
    if (/^#[0-9a-f]{6}$/i.test(sv.base || "")) base = sv.base;
    if (/^#[0-9a-f]{6}$/i.test(sv.acc || "")) acc = sv.acc;
  } catch (e) {}
  html.classList.add("bpre-on");
  var st = d.createElement("style");
  st.textContent =
    "html.bpre-on body{overflow:hidden}" +
    ".bpre{position:fixed;inset:0;z-index:2147483645;background:#fbf8f3;color:#1c1712;display:grid;place-items:center;padding:6vw;" +
    "transition:transform 1s cubic-bezier(.76,0,.24,1);will-change:transform}" +
    ".bpre.up{transform:translateY(-100%)}" +
    ".bpre p{margin:0;white-space:nowrap;text-align:center;font:400 min(7.4vw,76px)/1 Figtree,ui-sans-serif,system-ui,sans-serif;letter-spacing:-.04em}" +
    ".bpre p em{font-family:\"Instrument Serif\",Georgia,serif;font-style:italic;font-weight:400;letter-spacing:-.02em}" +
    ".bpre .w{display:inline-block;overflow:hidden;vertical-align:top;padding:.04em .02em .1em;margin:-.04em -.02em -.1em}" +
    ".bpre .w>span{display:inline-block;transform:translateY(110%) rotate(4deg);filter:blur(8px);opacity:0;" +
    "transition:transform 1s cubic-bezier(.16,1,.3,1),filter .8s ease,opacity .5s ease}" +
    ".bpre.go .w>span{transform:none;filter:none;opacity:1}" +
    ".bpre.out .w>span{transform:translateY(-40%);opacity:0;filter:blur(6px);transition-duration:.6s}" +
    ".bpre small{position:absolute;bottom:28px;left:0;right:0;text-align:center;font:500 12px/1 Figtree,system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;opacity:0;transition:opacity .6s .9s;color:#8d8a83}" +
    ".bpre.go small{opacity:1}" +
    /* "Bruma" con los tonos de los fondos pasando poco a poco y puntitos de halftone encima */
    ".bpre .cw{background:radial-gradient(circle,rgba(28,23,18,.22) 30%,transparent 33%) 0 0/5px 5px," +
    "linear-gradient(100deg,#ff6a2b,#ff4f8b,#7b5cff,#2b8cff,#12a874,#f0b400,#ff6a2b) 0 50%/400% 100%;" +
    "-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent;font-weight:600;" +
    "animation:bpreHue 7s linear infinite}" +
    "@keyframes bpreHue{to{background-position:5px 5px,400% 50%}}" +
    /* Bienvenido de vuelta: tu bruma de colores moviéndose, con grano de halftone */
    ".bpre.back{background:" + base + ";overflow:hidden}" +
    ".bpre.back:before{content:'';position:absolute;inset:-30%;" +
    "background:radial-gradient(38% 42% at 22% 30%," + acc + ",transparent 70%),radial-gradient(34% 38% at 78% 70%," + acc + "cc,transparent 70%)," +
    "radial-gradient(40% 44% at 70% 18%,#fffaf3,transparent 70%),radial-gradient(36% 40% at 30% 82%," + base + ",transparent 70%);" +
    "filter:blur(30px);animation:bpreDrift 6s ease-in-out infinite alternate}" +
    ".bpre.back:after{content:'';position:absolute;inset:0;background:radial-gradient(circle,rgba(28,23,18,.13) 28%,transparent 32%) 0 0/6px 6px;mix-blend-mode:multiply;pointer-events:none}" +
    ".bpre.back p,.bpre.back small{position:relative;z-index:1}.bpre.back small{color:#1c1712;opacity:0}.bpre.back.go small{opacity:.55}" +
    "@keyframes bpreDrift{0%{transform:translate(-4%,-3%) rotate(0deg) scale(1)}100%{transform:translate(5%,4%) rotate(14deg) scale(1.12)}}";
  d.head.appendChild(st);
  var en = false;
  try { en = localStorage.getItem("lang") === "en"; } catch (e) {}
  var words = back
    ? (en ? [["Welcome", 0], ["back", 1]] : [["Bienvenido", 0], ["de", 1], ["vuelta", 1]])
    : (en ? [["Bruma", 2], [",", 3], ["a", 0], ["space", 1], ["for", 1], ["you", 1]]
          : [["Bruma", 2], [",", 3], ["un", 0], ["espacio", 1], ["para", 1], ["ti", 1]]);
  var done = false, pl;
  function finish() {
    if (done) return; done = true;
    try { sessionStorage.setItem(KEY, "1"); localStorage.setItem("bruma-visit", String(Date.now())); } catch (e) {}
    if (!pl) { html.classList.remove("bpre-on"); return; }
    pl.classList.add("out");
    setTimeout(function () { html.classList.remove("bpre-on"); pl.classList.add("up"); setTimeout(function () { pl.remove(); }, 1100); }, 260);
  }
  function start() {
    pl = d.createElement("div"); pl.className = back ? "bpre back" : "bpre"; pl.setAttribute("role", "presentation");
    pl.innerHTML = "<p>" + words.map(function (w, i) {
      var t = w[1] === 1 ? "<em>" + w[0] + "</em>" : w[0];
      var cls = w[1] === 2 ? ' class="cw"' : "";
      return (w[1] === 3 || i === 0 ? "" : " ") + '<span class="w"><span' + cls + ">" + t + "</span></span>";
    }).join("") + "</p><small>" + (en ? "Tap to enter" : "Toca para entrar") + "</small>";
    d.body.appendChild(pl);
    var para = pl.querySelector("p");
    function fit() {
      para.style.fontSize = "";
      var max = Math.min(window.innerWidth * 0.84, 1100), w = para.scrollWidth;
      if (w > max) para.style.fontSize = (parseFloat(getComputedStyle(para).fontSize) * max / w).toFixed(1) + "px";
    }
    fit(); if (d.fonts && d.fonts.ready) d.fonts.ready.then(fit);
    var spans = pl.querySelectorAll(".w>span");
    for (var i = 0; i < spans.length; i++) spans[i].style.transitionDelay = (i * 0.11) + "s";
    requestAnimationFrame(function () { requestAnimationFrame(function () { pl.classList.add("go"); }); });
    pl.addEventListener("click", finish);
    d.addEventListener("keydown", finish, { once: true });
    setTimeout(finish, back ? 1900 : 2400);
  }
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", start); else start();
  setTimeout(finish, 5000);
})();
