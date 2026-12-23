/* Pie con shader: degradado líquido que fluye despacio, con los colores --glow1/2/3 del <body>.
   Se pausa fuera de pantalla y queda quieto con "reducir movimiento". Sin WebGL, se ve el degradado de CSS. */
(function () {
  "use strict";
  var cv = document.querySelector(".sf-canvas");
  if (!cv) return;
  var gl = cv.getContext("webgl", {antialias: false, premultipliedAlpha: false});
  if (!gl) return;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function hex(v, d) {
    v = (v || d).trim().replace("#", "");
    if (v.length === 3) v = v.split("").map(function (c) { return c + c; }).join("");
    var n = parseInt(v, 16);
    return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
  }
  var cs = getComputedStyle(document.body);
  var c1 = hex(cs.getPropertyValue("--glow1"), "#7A1633");
  var c2 = hex(cs.getPropertyValue("--glow2"), "#C2457A");
  var c3 = hex(cs.getPropertyValue("--glow3"), "#8E5BB8");

  var vs = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  var fs = [
    "precision mediump float;",
    "uniform vec2 r;uniform float t;uniform vec3 a;uniform vec3 b;uniform vec3 c;uniform float k;",
    "float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}",
    "float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);",
    " return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}",
    "float fbm(vec2 p){float v=0.,m=.5;for(int k=0;k<3;k++){v+=m*n(p);p*=2.02;m*=.5;}return v;}",
    "void main(){",
    " vec2 uv=gl_FragCoord.xy/r;vec2 p=uv*vec2(r.x/r.y,1.)*.75;",
    " float s=t*.045;",
    " vec2 q=vec2(fbm(p+vec2(0.,s)),fbm(p+vec2(5.2,1.3)-s*.8));",
    " vec2 w=vec2(fbm(p+3.*q+vec2(1.7,9.2)+s*1.3),fbm(p+3.*q+vec2(8.3,2.8)-s));",
    " float f=fbm(p+2.2*w);",
    " vec3 dark=a*mix(.45,.9,k);",
    " vec3 col=mix(dark,a,smoothstep(.15,.6,f));",
    " col=mix(col,b,smoothstep(.3,.75,f*length(q)*1.2));",
    " col=mix(col,c,smoothstep(.45,.95,w.x)*.85);",
    " col+=.18*(1.-.6*k)*pow(f,2.5);",
    " col*=mix(mix(.55,.94,k),1.,smoothstep(0.,.55,uv.y));",
    " col+=(h(gl_FragCoord.xy+t)-.5)*.03;",
    " gl_FragColor=vec4(col,1.);}"
  ].join("\n");

  function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
  var pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr);
  var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  var loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  var uR = gl.getUniformLocation(pr, "r"), uT = gl.getUniformLocation(pr, "t"), uK = gl.getUniformLocation(pr, "k");
  gl.uniform3fv(gl.getUniformLocation(pr, "a"), c1);
  gl.uniform3fv(gl.getUniformLocation(pr, "b"), c2);
  gl.uniform3fv(gl.getUniformLocation(pr, "c"), c3);

  var scale = Math.min(window.devicePixelRatio || 1, 1.5) * 0.6;
  function size() {
    var w = Math.max(1, Math.round(cv.clientWidth * scale)), h = Math.max(1, Math.round(cv.clientHeight * scale));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
    gl.uniform2f(uR, w, h);
  }
  var on = false, raf = 0, t0 = performance.now(), base = 12;
  /* La Apariencia del inicio (assets/fondo.js) cambia estos colores: window.FooterShader.colores(["#..","#..","#.."]) y .original() */
  var orig = [c1, c2, c3];
  function poner(cs3) {
    gl.uniform3fv(gl.getUniformLocation(pr, "a"), cs3[0]);
    gl.uniform3fv(gl.getUniformLocation(pr, "b"), cs3[1]);
    gl.uniform3fv(gl.getUniformLocation(pr, "c"), cs3[2]);
    if (!on || reduce) draw(performance.now());
  }
  window.FooterShader = {
    colores: function (hx) { poner(hx.map(function (x) { return hex(x, "#000000"); })); },
    original: function () { poner(orig); }
  };
  function draw(now) {
    size();
    gl.uniform1f(uT, base + (reduce ? 0 : (now - t0) / 1000));
    gl.uniform1f(uK, document.documentElement.classList.contains("fondo-dark") ? 1 : 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (on && !reduce) raf = requestAnimationFrame(draw);
  }
  cv.parentElement.classList.add("sf-gl");
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) {
      on = es[0].isIntersecting;
      cancelAnimationFrame(raf);
      if (on) raf = requestAnimationFrame(draw);
    }, {rootMargin: "200px"}).observe(cv);
  } else { on = true; raf = requestAnimationFrame(draw); }
  draw(performance.now());
  window.addEventListener("resize", function () { draw(performance.now()); });
})();
