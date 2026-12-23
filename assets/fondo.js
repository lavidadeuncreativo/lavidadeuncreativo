/* Apariencia al azar del inicio: un botón 🎲 que pone un fondo de color al azar con el motor de Bruma
   (la bruma de luz en WebGL, sin halftone) y a veces grano de película. Cada clic alterna: claro, oscuro, claro, oscuro…
   El footer también cambia (assets/shader-footer.js), con una paleta propia que nunca es igual a la del fondo.
   En oscuro el inicio cambia sus colores (clase "fondo-dark" en <html>, estilos en home-v3.css).
   La elección se guarda en el navegador (localStorage "lvdc-apariencia") y ↺ regresa al fondo original del sitio.
   El fondo original es oscuro con bruma verde azulada y grano. El footer siempre contrasta: claro si el fondo es oscuro
   (con texto oscuro, clase "fondo-dark"), y de color fuerte con texto blanco si el fondo es claro. */
(function () {
  "use strict";
  var KEY = "lvdc-apariencia";
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var lights = document.querySelector(".hm-lights");

  var st = document.createElement("style");
  st.textContent =
    "#hm-fondo{position:fixed;inset:0;width:100vw;height:100vh;z-index:0;pointer-events:none;opacity:0;transition:opacity .8s ease}" +
    "#hm-grano{position:fixed;inset:0;z-index:0;pointer-events:none;mix-blend-mode:multiply;opacity:0;transition:opacity .8s ease}html.fondo-dark #hm-grano{mix-blend-mode:screen}" +
    "html.fondo-on #hm-fondo{opacity:var(--fondo-op,.9)}html.fondo-on .hm-lights{opacity:0;transition:opacity .8s}" +
    ".hm-dado{position:fixed;left:18px;bottom:18px;z-index:50;display:flex;gap:6px;padding:5px;border-radius:999px;background:#fff;border:1.5px solid #111;box-shadow:4px 4px 0 #111}" +
    "html.apoyo-on .hm-dado{bottom:calc(18px + var(--apoyo-h,0px))}" +
    ".hm-dado button{border:0;background:none;font:inherit;font-size:14px;font-weight:600;color:#111;border-radius:999px;padding:9px 14px;cursor:pointer;display:flex;align-items:center;gap:7px;transition:background .2s}" +
    ".hm-dado button:hover{background:#f2f0ea}.hm-dado .reset{padding:9px 11px}.hm-dado .reset[hidden]{display:none}" +
    ".hm-dado .d{display:inline-block;transition:transform .6s cubic-bezier(.2,1.3,.4,1)}.hm-dado.gira .d{transform:rotate(360deg) scale(1.15)}" +
    "@media (max-width:900px){.hm-dado{position:absolute;left:clamp(16px,4vw,40px);top:calc(11px + env(safe-area-inset-top,0px));bottom:auto;padding:3px;box-shadow:3px 3px 0 #111}html.apoyo-on .hm-dado{bottom:auto}.hm-dado button{padding:6px 10px;font-size:13px}.hm-dado .reset{padding:6px 9px}.hm-dado .t{display:none}}";
  document.head.appendChild(st);

  var cv = document.createElement("canvas"); cv.id = "hm-fondo"; cv.setAttribute("aria-hidden", "true");
  var grano = document.createElement("div"); grano.id = "hm-grano"; grano.setAttribute("aria-hidden", "true");
  var ref = lights || document.body.firstChild;
  document.body.insertBefore(cv, ref); document.body.insertBefore(grano, ref);

  var gl = cv.getContext("webgl", { antialias: false, premultipliedAlpha: false });
  var U = {};
  if (gl) {
    // El mismo shader de Bruma (assets/bruma.js): bruma de luz o halftone a 45°.
    var VS = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
    var FS = "precision highp float;uniform vec2 r;uniform float t,amp,style,cell;uniform vec3 base,acc;" +
      "float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}" +
      "float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}" +
      "float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}" +
      "float field(vec2 fc){vec2 uv=fc/r;float a=r.x/r.y;vec2 p=uv;p.x*=a;float tt=t*.09;" +
      "vec2 q=p+(vec2(fbm(p*1.1+tt),fbm(p*1.1-tt+7.))-.5)*.5;float b=0.;" +
      "for(int i=0;i<5;i++){float fi=float(i);vec2 c=vec2(a*(.5+.62*sin(tt*(.55+fi*.21)+fi*2.4)),.5+.62*cos(tt*(.43+fi*.27)+fi*1.7));" +
      "float s=(.05+.035*fract(fi*.618))*(1.+amp*.9);float d=length(q-c);b+=exp(-d*d/s)*(.75+.25*sin(tt*2.+fi));}return b;}" +
      "void main(){if(style<.5){float b=field(gl_FragCoord.xy);vec3 soft=mix(base,acc,.22),midc=mix(base,acc,.62),deep=acc*(.92+.08*base);" +
      "vec3 col=mix(base,soft,smoothstep(.02,.32,b));col=mix(col,midc,smoothstep(.22,.75,b));col=mix(col,deep,smoothstep(.7,1.45,b));gl_FragColor=vec4(clamp(col,0.,1.),1.);return;}" +
      "mat2 R=mat2(.7071,.7071,-.7071,.7071);vec2 g=(R*gl_FragCoord.xy)/cell;vec2 id=floor(g)+.5,f=g-id;vec2 center=(id*cell)*R;float b=field(center);" +
      "float k=clamp(smoothstep(.0,1.25,b),0.,1.);float rad=.06+.62*sqrt(k),aa=1.2/cell;float dotm=1.-smoothstep(rad-aa,rad+aa,length(f));" +
      "vec3 ink=mix(mix(base,acc,.7),acc*(.9+.1*base),k);gl_FragColor=vec4(clamp(mix(base,ink,dotm),0.,1.),1.);}";
    var sh = function (type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    var pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) gl = null;
    else {
      gl.useProgram(pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      var loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      ["r", "t", "amp", "style", "cell", "base", "acc"].forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });
    }
  }

  // Grano de película como en Bruma
  (function () {
    var c = document.createElement("canvas"), n = 192; c.width = c.height = n;
    var x = c.getContext("2d"), img = x.createImageData(n, n);
    for (var i = 0; i < img.data.length; i += 4) { var v = Math.random() * 255 | 0; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
    x.putImageData(img, 0, 0);
    grano.style.backgroundImage = "url(" + c.toDataURL("image/png") + ")";
    grano.style.backgroundSize = (n / (window.devicePixelRatio || 1)) + "px";
  })();

  function hsl2hex(h, s, l) { s /= 100; l /= 100; var k = function (n) { return (n + h / 30) % 12; }, a = s * Math.min(l, 1 - l);
    var f = function (n) { return Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)))).toString(16).padStart(2, "0"); };
    return "#" + f(0) + f(8) + f(4); }
  var hex = function (h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16) / 255; }); };

  // Fondo predeterminado del inicio: oscuro con bruma verde azulada y grano.
  var ORIGINAL = { original: true, dark: true, hue: 168, base: "#0F1513", acc: "#3E9F95", ink: "#6FE3DC", style: "bruma", cell: 10, grain: .14 };
  var S = null, t0 = Math.random() * 100;
  function resize() {
    if (!gl || !S) return;
    var sc = .5;
    cv.width = Math.round(innerWidth * sc); cv.height = Math.round(innerHeight * sc); gl.viewport(0, 0, cv.width, cv.height);
  }
  function aplicar(s, animar) {
    var root = document.documentElement;
    if (!s) { try { localStorage.removeItem(KEY); } catch (e) {} s = ORIGINAL; }
    S = s;
    root.classList.toggle("azul", !!S.original);
    root.style.setProperty("--fondo-op", "1");
    root.classList.toggle("fondo-dark", !!S.dark);
    grano.style.mixBlendMode = S.dark ? "screen" : "multiply";
    document.body.style.setProperty("--g", S.ink);
    grano.style.opacity = S.grain;
    if (!S.pie) S.pie = pie(S);
    if (window.FooterShader) window.FooterShader.colores(S.pie);
    resize(); dibujar(performance.now());
    root.classList.add("fondo-on"); reset.hidden = !!S.original;
    if (!S.original) { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
    if (animar) { caja.classList.remove("gira"); void caja.offsetWidth; caja.classList.add("gira"); }
  }
  // El footer lleva su propia paleta: un tono lejano al del fondo (entre 120° y 220° de distancia), con el texto blanco legible.
  function pie(sel) {
    var h0 = sel && sel.hue != null ? sel.hue : Math.random() * 360, fh = (h0 + 120 + Math.random() * 100) % 360;
    if (sel && sel.dark) return [hsl2hex(fh, 55, 90), hsl2hex((fh + 25) % 360, 65, 82), hsl2hex((fh + 330) % 360, 55, 94)]; // claro sobre fondo oscuro
    return [hsl2hex(fh, 70, 30), hsl2hex((fh + 25) % 360, 80, 47), hsl2hex((fh + 330) % 360, 65, 60)];
  }
  function azar() {
    // Alterna: si lo último fue claro, ahora oscuro, y al revés. La primera vez es claro.
    var dark = !!(S && !S.dark), hue = Math.random() * 360, alt = Math.random() < .5 ? 0 : 25 + Math.random() * 20;
    var sel = {
      hue: hue,
      dark: dark,
      base: dark ? hsl2hex(hue, 25 + Math.random() * 15, 6) : hsl2hex(hue, 30 + Math.random() * 15, 95),
      acc: hsl2hex((hue + alt) % 360, 80 + Math.random() * 20, dark ? 52 + Math.random() * 8 : 55 + Math.random() * 8),
      ink: hsl2hex((hue + alt) % 360, 80, dark ? 68 : 40),
      style: "bruma",
      cell: 10,
      grain: [0, .08, .14][Math.floor(Math.random() * 3)]
    };
    sel.pie = pie(sel);
    return sel;
  }
  var last = 0;
  function dibujar(now) {
    if (!gl || !S) return;
    gl.uniform2f(U.r, cv.width, cv.height); gl.uniform1f(U.t, t0 + (reduce ? 0 : now / 1000));
    gl.uniform1f(U.amp, 0); gl.uniform1f(U.style, 0);
    gl.uniform1f(U.cell, S.cell * (cv.width / innerWidth));
    gl.uniform3fv(U.base, hex(S.base)); gl.uniform3fv(U.acc, hex(S.acc));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  function loop(now) {
    if (S && !document.hidden && !reduce && now - last > 33) { last = now; dibujar(now); }
    requestAnimationFrame(loop);
  }
  addEventListener("resize", function () { resize(); dibujar(performance.now()); });

  var caja = document.createElement("div");
  caja.className = "hm-dado";
  caja.innerHTML = '<button type="button" class="tirar" aria-label="Cambiar la apariencia al azar" data-cursor="Fondo al azar"><span class="d">🎲</span><span class="t">Apariencia</span></button>' +
    '<button type="button" class="reset" aria-label="Regresar al fondo original" data-cursor="Original" hidden>↺</button>';
  document.body.appendChild(caja);
  var reset = caja.querySelector(".reset");
  if (!gl) { caja.remove(); if (window.FooterShader) window.FooterShader.colores(pie(ORIGINAL)); return; }
  caja.querySelector(".tirar").addEventListener("click", function () { aplicar(azar(), true); });
  reset.addEventListener("click", function () { aplicar(null); });

  var guardado = null; try { guardado = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) {}
  if (guardado && guardado.base) { guardado.style = "bruma"; aplicar(guardado); } else aplicar(null);
  requestAnimationFrame(loop);
})();
