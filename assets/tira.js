/* Tira de "Lo último que escribí" en el inicio.
   Lee la lista <ol> de .hm-reads (que sigue siendo la fuente: para agregar un artículo se agrega un <li> arriba, como siempre)
   y la convierte en una tira con scroll de lado: los 7 artículos más nuevos y una tarjeta de "Artículo al azar"
   con uno de los anteriores. Las tarjetas alternan fondo blanco y negro. Sin JavaScript se ve la lista normal. */
(function () {
  "use strict";
  var sec = document.querySelector(".hm-reads");
  if (!sec) return;
  var MAX = 7;
  var items = Array.prototype.map.call(sec.querySelectorAll(".hm-reads-box li a"), function (a) {
    var q = function (s) { var e = a.querySelector(s); return e ? e.textContent.trim() : ""; };
    var img = a.querySelector("img");
    return { href: a.getAttribute("href"), k: q(".k"), t: q(".t"), img: img ? img.getAttribute("src") : "" };
  }).filter(function (x) { return x.href && x.t; });
  if (!items.length) return;
  var recientes = items.slice(0, MAX), resto = items.slice(MAX);
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };

  var tira = document.createElement("div");
  tira.className = "hm-tira";
  tira.setAttribute("role", "list");
  tira.innerHTML = recientes.map(function (x, i) {
    return '<a role="listitem" class="hm-tc ' + (i % 2 ? "negra" : "blanca") + '" href="' + esc(x.href) + '">' +
      (x.img ? '<img src="' + esc(x.img) + '" alt="" loading="lazy">' : "") +
      '<span class="hm-tc-k">' + String(i + 1).padStart(2, "0") + " · " + esc(x.k) + "</span>" +
      '<span class="hm-tc-t">' + esc(x.t) + '</span><span class="hm-tc-go" aria-hidden="true">→</span></a>';
  }).join("");

  if (resto.length) {
    var azar = document.createElement("div");
    azar.className = "hm-tc hm-tc-azar " + (recientes.length % 2 ? "negra" : "blanca");
    azar.setAttribute("role", "listitem");
    azar.innerHTML = '<a class="hm-tc-link" href="#"><img alt="" loading="lazy"><span class="hm-tc-k">🎲 Artículo al azar</span>' +
      '<span class="hm-tc-t"></span><span class="hm-tc-go" aria-hidden="true">→</span></a>' +
      '<button class="hm-tc-otro" type="button">🎲 Otro</button>';
    tira.appendChild(azar);
    var link = azar.querySelector(".hm-tc-link"), img = azar.querySelector("img"), tit = azar.querySelector(".hm-tc-t"), last = -1;
    var tirar = function () {
      var i; do { i = Math.floor(Math.random() * resto.length); } while (resto.length > 1 && i === last);
      last = i; var x = resto[i];
      link.href = x.href; tit.textContent = x.t;
      if (x.img) { img.src = x.img; img.hidden = false; } else img.hidden = true;
      azar.classList.remove("giro"); void azar.offsetWidth; azar.classList.add("giro");
    };
    azar.querySelector(".hm-tc-otro").addEventListener("click", tirar);
    tirar();
  }

  var box = sec.querySelector(".hm-reads-box");
  box.parentNode.insertBefore(tira, box);
  sec.classList.add("tira-on");

  // Flechas para escritorio
  var head = sec.querySelector("header");
  var nav = document.createElement("div");
  nav.className = "hm-tira-nav";
  nav.innerHTML = '<button type="button" aria-label="Anteriores">←</button><button type="button" aria-label="Siguientes">→</button>';
  var mover = function (d) { var c = tira.querySelector(".hm-tc"); tira.scrollBy({ left: d * (c ? c.offsetWidth + 16 : 320) * 2, behavior: "smooth" }); };
  nav.children[0].addEventListener("click", function () { mover(-1); });
  nav.children[1].addEventListener("click", function () { mover(1); });
  if (head) head.appendChild(nav);
  var upd = function () {
    nav.children[0].disabled = tira.scrollLeft < 8;
    nav.children[1].disabled = tira.scrollLeft + tira.clientWidth > tira.scrollWidth - 8;
  };
  tira.addEventListener("scroll", upd, { passive: true }); addEventListener("resize", upd); upd();

  var more = sec.querySelector(".hm-reads-more");
  if (more) more.textContent = "Lo más nuevo y uno al azar · desliza →";
})();
