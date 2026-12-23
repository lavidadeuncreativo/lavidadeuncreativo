/* Cámara de Sintétiko Lab.
   - Pide permiso de la cámara solo cuando tocas "Tomar foto", nunca antes.
   - Ves el look de rollo en vivo mientras encuadras; lo cambias tocando los nombres de abajo o deslizando de lado.
   - El disparador suena como una cámara de rollo (un clic suave) y la pantalla parpadea.
   - La foto se guarda tal cual en tu biblioteca de este navegador, con el look ya puesto como ajuste,
     así que después lo puedes cambiar o quitar en el editor. Nada se sube a ningún lado.
   - Cuando la pestaña se oculta o cierras la cámara, la cámara se apaga. */
(function () {
  "use strict";
  var K = window.SKLab;
  if (!K) return;
  var LK = "sk-cam-look", FK = "sk-cam-cara", FLK = "sk-cam-flash";
  var md = navigator.mediaDevices;

  var ui, video, view, msg, strip, shutter, flip, thumb, count, flash, retry, fileBtn, fileIn, nameEl, flBtn, luz;
  /* Flash: "auto" (solo si está oscuro), "si" o "no".
     Cámara de atrás con linterna (Android/Chrome): prende la linterna real al disparar.
     Cámara de enfrente: la pantalla se pone blanca y cálida al disparar, como el flash de las selfies.
     Si el navegador no deja usar la linterna (iPhone): la foto lleva un efecto de flash de cámara desechable. */
  var flMode = lsGet(FLK) || "auto";
  if (["auto", "si", "no"].indexOf(flMode) < 0) flMode = "auto";
  var FL_TXT = { auto: "Auto", si: "Sí", no: "No" }, FL_ARIA = { auto: "Flash automático", si: "Flash encendido", no: "Flash apagado" };
  var stream = null, raf = 0, vfc = 0, open = false, busy = false, shots = 0, trigger = null, ac = null;
  var facing = lsGet(FK) || (matchMedia("(pointer:coarse)").matches ? "environment" : "user");
  var look = lsGet(LK) || "portra400";
  if (!K.FM[look]) look = "portra400";
  var work = document.createElement("canvas"), wctx = work.getContext("2d", { willReadFrequently: true });
  var side = 1280, slowCount = 0;

  function lsGet(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function build() {
    ui = document.createElement("div");
    ui.className = "cam";
    ui.id = "camUI";
    ui.hidden = true;
    ui.setAttribute("role", "dialog");
    ui.setAttribute("aria-modal", "true");
    ui.setAttribute("aria-label", "Cámara");
    ui.innerHTML =
      '<video class="cam-src" playsinline muted autoplay></video>' +
      '<canvas class="cam-view" aria-hidden="true"></canvas>' +
      '<div class="cam-flash" aria-hidden="true"></div>' +
      '<div class="cam-top">' +
        '<button type="button" class="cam-ib" data-x aria-label="Cerrar la cámara"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button>' +
        '<p class="cam-name" aria-live="polite"></p>' +
        '<div class="cam-tr"><button type="button" class="cam-fl" data-fl aria-label="Flash"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M13 3 5 13.5h6L10 21l8-10.5h-6Z"/></svg><b></b></button>' +
        '<button type="button" class="cam-ib" data-flip aria-label="Cambiar de cámara" hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4Z"/><path d="M9.2 12.2a3 3 0 0 1 5.3-1.4M14.8 13.8a3 3 0 0 1-5.3 1.4"/><path d="M14.6 9.2v1.7h-1.7M9.4 16.8v-1.7h1.7"/></svg></button></div>' +
      '</div>' +
      '<div class="cam-luz" aria-hidden="true"></div>' +
      '<div class="cam-msg" role="status"><p></p><div class="cam-msg-bt"><button type="button" class="cam-pill" data-retry hidden>Intentar de nuevo</button><button type="button" class="cam-pill ghost" data-file hidden>Usar la cámara del celular</button></div></div>' +
      '<div class="cam-bot">' +
        '<div class="cam-strip" role="listbox" aria-label="Look de rollo"></div>' +
        '<div class="cam-row">' +
          '<button type="button" class="cam-thumb" data-thumb aria-label="Ver tus fotos en el editor" disabled><span class="cam-count"></span></button>' +
          '<button type="button" class="cam-shut" data-shut aria-label="Tomar foto" disabled><span></span></button>' +
          '<button type="button" class="cam-done" data-done>Listo</button>' +
        '</div>' +
      '</div>' +
      '<input type="file" accept="image/*" capture="environment" hidden data-filein>';
    document.body.appendChild(ui);
    video = ui.querySelector(".cam-src");
    view = ui.querySelector(".cam-view");
    msg = ui.querySelector(".cam-msg");
    strip = ui.querySelector(".cam-strip");
    shutter = ui.querySelector("[data-shut]");
    flip = ui.querySelector("[data-flip]");
    thumb = ui.querySelector("[data-thumb]");
    count = ui.querySelector(".cam-count");
    flash = ui.querySelector(".cam-flash");
    retry = ui.querySelector("[data-retry]");
    fileBtn = ui.querySelector("[data-file]");
    fileIn = ui.querySelector("[data-filein]");
    nameEl = ui.querySelector(".cam-name");
    flBtn = ui.querySelector("[data-fl]");
    luz = ui.querySelector(".cam-luz");
    pintaFlash();
    flBtn.addEventListener("click", function () {
      flMode = flMode === "auto" ? "si" : flMode === "si" ? "no" : "auto";
      lsSet(FLK, flMode); pintaFlash();
      K.say(FL_ARIA[flMode] + (flMode !== "no" && !tieneLinterna() && facing !== "user" ? ": tu navegador no deja usar la linterna, así que la foto lleva efecto de flash" : ""));
    });

    strip.innerHTML = K.F.map(function (f) {
      return '<button type="button" role="option" data-look="' + esc(f.id) + '" aria-selected="false">' + esc(f.n) + "</button>";
    }).join("");

    ui.querySelector("[data-x]").addEventListener("click", close);
    ui.querySelector("[data-done]").addEventListener("click", close);
    thumb.addEventListener("click", close);
    shutter.addEventListener("click", shoot);
    flip.addEventListener("click", function () { facing = facing === "user" ? "environment" : "user"; lsSet(FK, facing); start(); });
    retry.addEventListener("click", start);
    fileBtn.addEventListener("click", function () { fileIn.click(); });
    fileIn.addEventListener("change", function () {
      var f = fileIn.files && fileIn.files[0];
      fileIn.value = "";
      if (f) { K.addPhoto(f, look); shots++; close(); K.say("Foto agregada con el look " + K.FM[look].n); }
    });
    strip.addEventListener("click", function (e) {
      var b = e.target.closest("[data-look]");
      if (b) setLook(b.dataset.look, true);
    });
    swipe();
    ui.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { e.preventDefault(); close(); }
      else if (e.key === "ArrowRight" || e.key === "ArrowLeft") { if (e.target.closest(".cam-strip") || e.target === shutter) { e.preventDefault(); step(e.key === "ArrowRight" ? 1 : -1); } }
      else if (e.key === "Tab") trap(e);
    });
    document.addEventListener("visibilitychange", function () {
      if (!open) return;
      if (document.hidden) stop(); else start();
    });
  }

  // Deslizar de lado sobre la imagen cambia de look
  function swipe() {
    var x0 = null, y0 = 0;
    view.addEventListener("pointerdown", function (e) { x0 = e.clientX; y0 = e.clientY; });
    view.addEventListener("pointerup", function (e) {
      if (x0 === null) return;
      var dx = e.clientX - x0, dy = e.clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) step(dx < 0 ? 1 : -1);
    });
    view.addEventListener("pointercancel", function () { x0 = null; });
  }

  function step(d) {
    var i = K.F.findIndex(function (f) { return f.id === look; });
    i = (i + d + K.F.length) % K.F.length;
    setLook(K.F[i].id, true);
  }

  function setLook(id, user) {
    if (!K.FM[id]) return;
    look = id;
    lsSet(LK, id);
    strip.querySelectorAll("[data-look]").forEach(function (b) {
      var on = b.dataset.look === id;
      b.setAttribute("aria-selected", on);
      if (on && user !== false) b.scrollIntoView({ inline: "center", block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    });
    nameEl.textContent = K.FM[id].n;
    nameEl.classList.remove("pop"); void nameEl.offsetWidth; nameEl.classList.add("pop");
  }

  function trap(e) {
    var f = [].slice.call(ui.querySelectorAll("button:not([disabled]):not([hidden])")).filter(function (b) { return b.offsetParent !== null; });
    if (!f.length) return;
    var a = f[0], z = f[f.length - 1];
    if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  }

  function say(t, opts) {
    opts = opts || {};
    msg.querySelector("p").textContent = t || "";
    msg.classList.toggle("on", !!t);
    retry.hidden = !opts.retry;
    fileBtn.hidden = !opts.file;
  }

  function show(from) {
    if (!ui) build();
    trigger = from || document.activeElement;
    open = true;
    shots = 0;
    count.textContent = "";
    thumb.style.backgroundImage = "";
    thumb.disabled = true;
    ui.hidden = false;
    document.documentElement.classList.add("cam-on");
    setLook(look, false);
    requestAnimationFrame(function () {
      ui.classList.add("in");
      var b = strip.querySelector('[aria-selected="true"]');
      if (b) b.scrollIntoView({ inline: "center", block: "nearest" });
    });
    shutter.focus();
    start();
  }

  function close() {
    open = false;
    stop();
    ui.classList.remove("in");
    document.documentElement.classList.remove("cam-on");
    setTimeout(function () { if (!open) ui.hidden = true; }, 220);
    if (trigger && trigger.focus && trigger.isConnected) trigger.focus();
    if (shots > 1) K.say(shots + " fotos guardadas en tu biblioteca");
  }

  function stop() {
    if (raf) cancelAnimationFrame(raf);
    if (vfc && video.cancelVideoFrameCallback) video.cancelVideoFrameCallback(vfc);
    raf = vfc = 0;
    if (luz) luz.classList.remove("go");
    if (stream) stream.getTracks().forEach(function (t) { t.stop(); });
    stream = null;
    video.srcObject = null;
    shutter.disabled = true;
  }

  function start() {
    stop();
    if (!window.isSecureContext || !md || !md.getUserMedia) {
      say("Este navegador no deja usar la cámara aquí. Prueba en Safari o Chrome, o usa la cámara de tu celular.", { file: true });
      return;
    }
    say("Abriendo la cámara…");
    var want = { video: { facingMode: { ideal: facing }, width: { ideal: 1920 }, height: { ideal: 1440 } }, audio: false };
    md.getUserMedia(want).then(function (s) {
      if (!open) { s.getTracks().forEach(function (t) { t.stop(); }); return; }
      stream = s;
      video.srcObject = s;
      var p = video.play();
      return (p && p.then ? p : Promise.resolve()).then(function () {
        var st = s.getVideoTracks()[0].getSettings ? s.getVideoTracks()[0].getSettings() : {};
        if (st.facingMode) facing = st.facingMode === "user" ? "user" : "environment";
        ui.classList.toggle("selfie", facing === "user");
        say("");
        shutter.disabled = false;
        loop();
        return md.enumerateDevices ? md.enumerateDevices() : [];
      }).then(function (list) {
        var n = (list || []).filter(function (d) { return d.kind === "videoinput"; }).length;
        flip.hidden = n < 2;
      });
    }).catch(function (e) {
      if (!open) return;
      var n = e && e.name;
      if (n === "NotAllowedError" || n === "SecurityError") say("No tengo permiso para usar la cámara. Puedes darlo en los ajustes del navegador para este sitio, o usar la cámara de tu celular.", { retry: true, file: true });
      else if (n === "NotFoundError" || n === "OverconstrainedError") say("No encontré una cámara en este equipo.", { file: true });
      else if (n === "NotReadableError" || n === "AbortError") say("La cámara la está usando otra app. Ciérrala y vuelve a intentar.", { retry: true });
      else say("No pude abrir la cámara.", { retry: true, file: true });
    });
  }

  // Vista previa en vivo con el look, a la resolución real de la cámara.
  // El look se calcula una vez como un cubo de color (32×32×32) con el mismo motor del editor, y la tarjeta
  // de video lo aplica a cada cuadro (WebGL), con grano y viñeta. Si no hay WebGL, uso el camino lento en 2D.
  var G = null, cubeKey = "";
  var VS = "attribute vec2 p;varying vec2 uv;void main(){uv=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}";
  var FS = "#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nvarying vec2 uv;uniform sampler2D v;uniform sampler2D lut;uniform float gr;uniform float vg;uniform float tm;uniform vec2 res;" +
    "const float N=32.;" +
    "float h(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}" +
    "void main(){vec3 c=texture2D(v,uv).rgb;" +
    "float b=c.b*(N-1.),b0=floor(b),b1=min(b0+1.,N-1.),t=b-b0;" +
    "vec2 o=vec2((c.r*(N-1.)+.5)/(N*N),(c.g*(N-1.)+.5)/N);" +
    "c=mix(texture2D(lut,o+vec2(b0/N,0.)).rgb,texture2D(lut,o+vec2(b1/N,0.)).rgb,t);" +
    "if(gr>.005){vec2 px=floor(uv*res/max(1.,max(res.x,res.y)/2600.));float n=(h(px+tm)+h(px*1.7-tm)+h(px*.6+tm*2.))/3.;n=.5+(n-.5)*1.6;" +
    "vec3 ov=mix(2.*c*n,1.-2.*(1.-c)*(1.-n),step(.5,c));c=mix(c,ov,min(1.,gr*.85));}" +
    "if(vg>.005){vec2 d=(uv-.5)*res;float R=length(res)*.5,r=length(d);c*=1.-min(.95,vg*.8)*smoothstep(R*.35,R,r);}" +
    "gl_FragColor=vec4(c,1.);}";

  function glInit() {
    if (G !== null) return G;
    try {
      var gl = view.getContext("webgl", { alpha: false, antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: true }) || view.getContext("experimental-webgl");
      if (!gl) return (G = false);
      var sh = function (type, src) { var o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
      var pr = gl.createProgram();
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error("link");
      gl.useProgram(pr);
      var bf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      var loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      var tex = function (unit) { var t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
      var tv = tex(0), tl = tex(1);
      gl.uniform1i(gl.getUniformLocation(pr, "v"), 0); gl.uniform1i(gl.getUniformLocation(pr, "lut"), 1);
      G = { gl: gl, tv: tv, tl: tl, u: { gr: gl.getUniformLocation(pr, "gr"), vg: gl.getUniformLocation(pr, "vg"), tm: gl.getUniformLocation(pr, "tm"), res: gl.getUniformLocation(pr, "res") } };
    } catch (e) { G = false; }
    return G;
  }
  // el look como cubo de color: cada pixel de esta imagen es un color de entrada, revelado con el motor del editor
  function cube(f, s) {
    var N = 32, d = new Uint8ClampedArray(N * N * N * 4), i = 0;
    for (var g = 0; g < N; g++) for (var b = 0; b < N; b++) for (var r = 0; r < N; r++) { d[i] = r * 255 / (N - 1); d[i + 1] = g * 255 / (N - 1); d[i + 2] = b * 255 / (N - 1); d[i + 3] = 255; i += 4; }
    if (f.id !== "orig") K.pixels(d, f, s);
    return d;
  }
  function lookParams() {
    var f = K.FM[look] || K.F[0], s = K.DEF(); s.look = f.id;
    var k = (s.k == null ? 100 : s.k) / 100;
    return { f: f, s: s, gr: f.id === "orig" ? 0 : (s.grain || 0) / 100 + (f.gr || 0) * k, vg: f.id === "orig" ? 0 : (s.vig || 0) / 100 + (f.vg || 0) * k };
  }

  function loop() {
    var go = function () {
      if (!stream) return;
      frame();
      if (video.requestVideoFrameCallback) vfc = video.requestVideoFrameCallback(go);
      else raf = requestAnimationFrame(go);
    };
    go();
  }

  function frame() {
    var vw = video.videoWidth, vh = video.videoHeight;
    if (!vw || !vh) return;
    var g = glInit();
    if (g) {
      var gl = g.gl, L = lookParams();
      if (view.width !== vw || view.height !== vh) { view.width = vw; view.height = vh; }
      gl.viewport(0, 0, vw, vh);
      if (cubeKey !== look) {
        cubeKey = look;
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, g.tl);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1024, 32, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(cube(L.f, L.s).buffer));
      }
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, g.tv);
      try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video); }
      catch (e) { G = false; return; }
      gl.uniform1f(g.u.gr, L.gr); gl.uniform1f(g.u.vg, L.vg); gl.uniform1f(g.u.tm, (performance.now() % 1000) / 37); gl.uniform2f(g.u.res, vw, vh);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      return;
    }
    frame2d(vw, vh);
  }

  // camino sin WebGL: revela cada cuadro a tamaño medio con el motor del editor
  function frame2d(vw, vh) {
    var t0 = performance.now();
    var sc = Math.min(1, side / Math.max(vw, vh)), w = Math.round(vw * sc), h = Math.round(vh * sc);
    if (work.width !== w || work.height !== h) { work.width = w; work.height = h; }
    wctx.drawImage(video, 0, 0, w, h);
    var L = lookParams();
    if (L.f.id !== "orig") {
      var id = wctx.getImageData(0, 0, w, h);
      K.pixels(id.data, L.f, L.s);
      wctx.putImageData(id, 0, 0);
      K.effects(wctx, w, h, Object.assign({}, L.f, { ha: 0 }), L.s);
    }
    if (view.width !== w || view.height !== h) { view.width = w; view.height = h; }
    view.getContext("2d").drawImage(work, 0, 0);
    var dt = performance.now() - t0;
    if (dt > 60) { if (++slowCount > 10 && side > 640) { side -= 160; slowCount = 0; } } else slowCount = 0;
  }

  function pintaFlash() {
    if (!flBtn) return;
    flBtn.querySelector("b").textContent = FL_TXT[flMode];
    flBtn.setAttribute("aria-label", FL_ARIA[flMode] + ". Toca para cambiar");
    flBtn.classList.toggle("on", flMode === "si");
    flBtn.classList.toggle("off", flMode === "no");
  }
  function pista() { return stream && stream.getVideoTracks ? stream.getVideoTracks()[0] : null; }
  function tieneLinterna() {
    var t = pista();
    try { return !!(t && t.getCapabilities && t.getCapabilities().torch); } catch (e) { return false; }
  }
  function linterna(on) {
    var t = pista();
    if (!t || !t.applyConstraints) return Promise.resolve(false);
    return t.applyConstraints({ advanced: [{ torch: !!on }] }).then(function () { return true; }, function () { return false; });
  }
  // ¿Está oscuro? Promedio de luz de un cuadro chiquito del video.
  function oscuro() {
    try {
      var c = document.createElement("canvas"); c.width = 32; c.height = 24;
      var x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(video, 0, 0, 32, 24);
      var d = x.getImageData(0, 0, 32, 24).data, s = 0;
      for (var i = 0; i < d.length; i += 4) s += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
      return s / (d.length / 4) / 255 < 0.26;
    } catch (e) { return false; }
  }
  function esperar(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  // Flash de cámara desechable: luz fuerte al centro que cae hacia las orillas, sombras más claras y un toque frío.
  function flashDesechable(x, w, h) {
    // Tablas por nivel de luz para que sea rápido aun en fotos grandes
    var N = 24, T = [];
    for (var n = 0; n < N; n++) {
      var g = 0.75 + 0.8 * n / (N - 1), t = new Uint8ClampedArray(256);
      for (var v = 0; v < 256; v++) t[v] = 255 * (1 - Math.pow(1 - v / 255, g));
      T.push(t);
    }
    var img = x.getImageData(0, 0, w, h), d = img.data, cx = w / 2, cy = h * 0.46, R2 = Math.pow(Math.hypot(w, h) * 0.55, 2);
    for (var y = 0; y < h; y++) {
      var dy = (y - cy) * (y - cy);
      for (var X = 0; X < w; X++) {
        var i = (y * w + X) * 4, r2 = ((X - cx) * (X - cx) + dy) / R2;
        var t2 = T[Math.round((N - 1) * (1 - Math.min(1, r2)))];
        d[i] = t2[d[i]] * 0.99; d[i + 1] = t2[d[i + 1]]; d[i + 2] = Math.min(255, t2[d[i + 2]] * 1.03);
      }
    }
    x.putImageData(img, 0, 0);
  }

  function shoot() {
    if (busy || !stream) return;
    var vw = video.videoWidth, vh = video.videoHeight;
    if (!vw || !vh) return;
    busy = true;
    var usar = flMode === "si" || (flMode === "auto" && oscuro());
    var modo = !usar ? "" : facing === "user" ? "pantalla" : tieneLinterna() ? "linterna" : "efecto";
    var antes = modo === "pantalla" ? (luz.classList.add("go"), esperar(380)) : modo === "linterna" ? linterna(true).then(function (ok) { if (!ok) modo = "efecto"; return esperar(ok ? 450 : 0); }) : Promise.resolve();
    antes.then(function () { capturar(vw, vh, modo); });
  }
  function capturar(vw, vh, modo) {
    vw = video.videoWidth || vw; vh = video.videoHeight || vh;
    click();
    if (navigator.vibrate) navigator.vibrate(12);
    shutter.classList.remove("snap"); void shutter.offsetWidth; shutter.classList.add("snap");
    flash.classList.remove("go"); void flash.offsetWidth; flash.classList.add("go");
    var c = document.createElement("canvas");
    c.width = vw; c.height = vh;
    var x = c.getContext("2d");
    if (facing === "user") { x.translate(vw, 0); x.scale(-1, 1); } // la selfie se guarda como la viste
    x.drawImage(video, 0, 0, vw, vh);
    if (modo === "pantalla") setTimeout(function () { luz.classList.remove("go"); }, 120);
    if (modo === "linterna") linterna(false);
    if (modo === "efecto") { try { flashDesechable(x, vw, vh); } catch (e) {} }
    var chosen = look;
    c.toBlob(function (b) {
      busy = false;
      if (!b) { say("No pude guardar la foto. Intenta otra vez.", { retry: false }); return; }
      var d = new Date(), p = function (n) { return String(n).padStart(2, "0"); };
      var name = "Foto " + d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + p(d.getHours()) + "." + p(d.getMinutes()) + "." + p(d.getSeconds());
      var file;
      try { file = new File([b], name + ".jpg", { type: "image/jpeg", lastModified: Date.now() }); }
      catch (e) { file = b; file.name = name + ".jpg"; }
      K.addPhoto(file, chosen);
      shots++;
      count.textContent = shots;
      thumb.disabled = false;
      var tc = document.createElement("canvas"), tq = 160 / Math.max(vw, vh); tc.width = Math.round(vw * tq); tc.height = Math.round(vh * tq); tc.getContext("2d").drawImage(view, 0, 0, tc.width, tc.height); thumb.style.backgroundImage = "url(" + tc.toDataURL("image/jpeg", 0.7) + ")";
      K.say("Foto guardada con " + K.FM[chosen].n + (modo === "efecto" ? " y efecto de flash" : modo ? " y flash" : ""));
      thumb.classList.remove("pop"); void thumb.offsetWidth; thumb.classList.add("pop");
    }, "image/jpeg", 0.92);
  }

  // Clic de cámara de rollo: un golpe corto de obturador y el espejo regresando, suave y sin archivos de audio.
  function click() {
    try {
      var A = window.AudioContext || window.webkitAudioContext;
      if (!A) return;
      ac = ac || new A();
      if (ac.state === "suspended") ac.resume();
      var now = ac.currentTime;
      var hit = function (t, gain, freq, len) {
        var n = Math.round(ac.sampleRate * len), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
        for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 4);
        var src = ac.createBufferSource(); src.buffer = buf;
        var bp = ac.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = freq; bp.Q.value = 0.9;
        var g = ac.createGain(); g.gain.value = gain;
        src.connect(bp); bp.connect(g); g.connect(ac.destination);
        src.start(t);
      };
      hit(now, 0.55, 2400, 0.035);
      hit(now + 0.075, 0.32, 1300, 0.05);
      var o = ac.createOscillator(), og = ac.createGain();
      o.type = "sine"; o.frequency.setValueAtTime(180, now + 0.07); o.frequency.exponentialRampToValueAtTime(70, now + 0.16);
      og.gain.setValueAtTime(0.0001, now + 0.07); og.gain.exponentialRampToValueAtTime(0.18, now + 0.08); og.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      o.connect(og); og.connect(ac.destination); o.start(now + 0.07); o.stop(now + 0.2);
    } catch (e) {}
  }

  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-cam]");
    if (!b) return;
    e.preventDefault();
    e.stopPropagation();
    show(b);
  }, true);
})();
