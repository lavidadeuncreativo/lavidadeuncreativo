/* Halftone animado detrás de "Lo que he creado" en el inicio.
   Es el mismo dibujo de puntos que el estilo halftone de Bruma: una retícula a 45° cuyos puntos crecen con una bruma que se mueve.
   Usa los colores de la página (y cambia con "Apariencia" en modo oscuro), solo se anima cuando la sección está en pantalla
   y con "reducir movimiento" se queda quieto. */
(function () {
  "use strict";
  var cv = document.querySelector(".hm-ht");
  if (!cv) return;
  var gl = cv.getContext("webgl", { antialias: false, premultipliedAlpha: true, alpha: true });
  if (!gl) return;
  var FS = "precision highp float;uniform vec2 r;uniform float t,cell;uniform vec3 base,acc;" +
    "float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}" +
    "float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}" +
    "float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}" +
    "float field(vec2 fc){vec2 uv=fc/r;float a=r.x/r.y;vec2 p=uv;p.x*=a;float tt=t*.09;" +
    "vec2 q=p+(vec2(fbm(p*1.1+tt),fbm(p*1.1-tt+7.))-.5)*.5;float b=0.;" +
    "for(int i=0;i<5;i++){float fi=float(i);vec2 c=vec2(a*(.5+.62*sin(tt*(.55+fi*.21)+fi*2.4)),.5+.62*cos(tt*(.43+fi*.27)+fi*1.7));" +
    "float s=(.05+.035*fract(fi*.618));float d=length(q-c);b+=exp(-d*d/s)*(.75+.25*sin(tt*2.+fi));}return b;}" +
    "void main(){mat2 R=mat2(.7071,.7071,-.7071,.7071);vec2 g=(R*gl_FragCoord.xy)/cell;vec2 id=floor(g)+.5,f=g-id;" +
    "vec2 center=(id*cell)*R;float b=field(center);float k=clamp(smoothstep(.0,1.25,b),0.,1.);" +
    "float rad=.06+.62*sqrt(k),aa=1.2/cell;float dotm=1.-smoothstep(rad-aa,rad+aa,length(f));" +
    "vec3 ink=mix(mix(base,acc,.55),acc,k);vec2 uv=gl_FragCoord.xy/r;vec2 e=(uv-.5)/vec2(.62,.58);" +
    "float m=smoothstep(.5,.98,length(e))*smoothstep(0.,.18,uv.y)*smoothstep(1.,.82,uv.y);gl_FragColor=vec4(ink*dotm*m,dotm*m);}";
  function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
  var pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}"));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  var loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  var U = {}; ["r", "t", "cell", "base", "acc"].forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });

  var html = document.documentElement, scale = 1, visible = false, raf = 0, t0 = performance.now();
  var quieto = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function colores() {
    return html.classList.contains("fondo-dark")
      ? { base: [14 / 255, 14 / 255, 14 / 255], acc: [.78, .21, .12] }
      : { base: [1, 1, 1], acc: [.96, .62, .52] };
  }
  function medir() {
    scale = Math.min(window.devicePixelRatio || 1, 2);
    var w = cv.clientWidth, h = cv.clientHeight;
    cv.width = Math.max(1, Math.round(w * scale)); cv.height = Math.max(1, Math.round(h * scale));
    gl.viewport(0, 0, cv.width, cv.height);
  }
  function dibujar(now) {
    var c = colores();
    gl.uniform2f(U.r, cv.width, cv.height);
    gl.uniform1f(U.t, quieto ? 8 : (now - t0) / 1000 + 8);
    gl.uniform1f(U.cell, 9 * scale);
    gl.uniform3fv(U.base, c.base); gl.uniform3fv(U.acc, c.acc);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  function loop(now) { raf = 0; dibujar(now); if (visible && !quieto) raf = requestAnimationFrame(loop); }
  function arrancar() { if (!raf) raf = requestAnimationFrame(loop); }
  medir(); dibujar(performance.now());
  window.addEventListener("resize", function () { medir(); dibujar(performance.now()); });
  new MutationObserver(function () { dibujar(performance.now()); }).observe(html, { attributes: true, attributeFilter: ["class"] });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; if (visible) arrancar(); }, { rootMargin: "100px" }).observe(cv);
  } else { visible = true; arrancar(); }
})();
