/* Preloader de Entre vivos y muertos: "Archivo vivo del miedo" letra por letra con parpadeo.
   Una vez por visita, menos de 3 s, se salta con clic o tecla y no sale con "reducir movimiento". */
(function () {
  "use strict";
  var d = document, html = d.documentElement, KEY = "pl-seen-evym";
  try { if (sessionStorage.getItem(KEY)) return; } catch (e) {}
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var lang = "es";
  try { lang = localStorage.getItem("lang") === "en" ? "en" : "es"; } catch (e) {}
  var text = lang === "en" ? "Living archive of fear" : "Archivo vivo del miedo";

  html.classList.add("pl-on");
  var st = d.createElement("style");
  st.textContent =
    "html.pl-on body{visibility:hidden;overflow:hidden}" +
    ".evpl{visibility:visible;position:fixed;inset:0;z-index:2147483645;background:#000;color:#e9e3d7;display:grid;place-items:center;padding:6vw;transition:opacity .9s ease}" +
    ".evpl.out{opacity:0}" +
    ".evpl p{margin:0;white-space:nowrap;font:italic 400 min(8.6vw,96px)/1 \"Instrument Serif\",Georgia,serif;letter-spacing:-.02em;position:relative}" +
    ".evpl i{font-style:inherit;opacity:0;display:inline-block;filter:blur(6px);transition:opacity .25s,filter .6s}" +
    ".evpl i.on{opacity:1;filter:none}" +
    ".evpl p::after{content:\"\";position:absolute;left:0;right:0;bottom:-.25em;height:2px;background:#b3121d;transform:scaleX(0);transform-origin:0 50%;transition:transform 1.4s cubic-bezier(.7,0,.2,1) .2s}" +
    ".evpl.go p::after{transform:scaleX(1)}" +
    ".evpl.blink{animation:evplB .45s steps(2) 1}" +
    "@keyframes evplB{0%{opacity:1}25%{opacity:.15}50%{opacity:1}75%{opacity:.3}100%{opacity:1}}" +
    ".evpl small{position:absolute;bottom:28px;left:0;right:0;text-align:center;font:400 11px/1 \"Special Elite\",monospace;letter-spacing:.24em;text-transform:uppercase;color:#5d5850}";
  d.head.appendChild(st);

  var done = false, pl;
  function finish() {
    if (done) return; done = true;
    try { sessionStorage.setItem(KEY, "1"); } catch (e) {}
    if (!pl) { html.classList.remove("pl-on"); window.dispatchEvent(new Event("pl:done")); return; }
    pl.classList.add("blink");
    setTimeout(function () {
      html.classList.remove("pl-on");
      window.dispatchEvent(new Event("pl:done"));
      pl.classList.add("out");
      setTimeout(function () { pl.remove(); }, 950);
    }, 450);
  }
  function start() {
    pl = d.createElement("div");
    pl.className = "evpl"; pl.setAttribute("role", "presentation");
    pl.innerHTML = "<p>" + text.split("").map(function (c) { return c === " " ? " " : "<i>" + c + "</i>"; }).join("") + "</p><small>" + (lang === "en" ? "Tap to enter" : "Toca para entrar") + "</small>";
    d.body.appendChild(pl);
    var p = pl.querySelector("p"), max = Math.min(window.innerWidth * 0.86, 1200);
    if (p.scrollWidth > max) p.style.fontSize = (parseFloat(getComputedStyle(p).fontSize) * max / p.scrollWidth).toFixed(1) + "px";
    /* Letras en orden aleatorio, como si se encendieran */
    var ls = Array.prototype.slice.call(pl.querySelectorAll("i"));
    ls.map(function (l, i) { return [l, Math.random() * 900 + i * 18]; }).forEach(function (x) { setTimeout(function () { x[0].classList.add("on"); }, x[1] + 150); });
    requestAnimationFrame(function () { requestAnimationFrame(function () { pl.classList.add("go"); }); });
    pl.addEventListener("click", finish);
    d.addEventListener("keydown", finish, {once: true});
    setTimeout(finish, 2500);
  }
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", start); else start();
  setTimeout(finish, 5000);
})();
