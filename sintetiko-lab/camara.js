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
  /* Zoom y exposición (dic 23).
     Zoom 1×, 1.5×, 2× y 3×: si la cámara deja hacer zoom real (Android/Chrome, Safari reciente) lo usa;
     si no, recorta el centro de la imagen a la resolución completa. 0.5× solo sale cuando hay lente
     ultra gran angular de verdad (iPhone la muestra como otra cámara) o el zoom real baja de 1.
     Exposición de -2 a +2: real donde el navegador la deja mover, y si no, se aplica a la imagen.
     Velocidad de obturación: solo donde el navegador deja fijar el tiempo de exposición (algunos Android). */
  var ZOOMS = [1, 1.5, 2, 3], SPEEDS = [1000, 500, 250, 125, 60, 30, 15, 8];
  var zoom = 1, dz = 1, hwZ = 1, ev = 0, swEv = 0, speed = 0, uwId = null, lens = "", caps = {};
  var zoomRow, evBtn, evPanel, evRange, evVal, spRow;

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
        '<div class="cam-ev" hidden><div class="cam-ev-h"><span>Exposición</span><b data-evval>0.0</b><button type="button" class="cam-ev-r" data-evreset>Restablecer</button></div>' +
          '<input type="range" min="-2" max="2" step="0.1" value="0" aria-label="Exposición" data-ev>' +
          '<div class="cam-sp" data-sp hidden><span>Obturación</span><div class="cam-sp-l"></div></div></div>' +
        '<div class="cam-ctl"><span></span><div class="cam-zoom" role="group" aria-label="Zoom"></div>' +
          '<button type="button" class="cam-evb" data-evb aria-label="Exposición" aria-expanded="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></svg><b></b></button></div>' +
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
    zoomRow = ui.querySelector(".cam-zoom");
    evBtn = ui.querySelector("[data-evb]");
    evPanel = ui.querySelector(".cam-ev");
    evRange = ui.querySelector("[data-ev]");
    evVal = ui.querySelector("[data-evval]");
    spRow = ui.querySelector("[data-sp]");
    zoomRow.addEventListener("click", function (e) {
      var b = e.target.closest("[data-z]");
      if (b) setZoom(parseFloat(b.dataset.z));
    });
    evBtn.addEventListener("click", function () {
      var on = evPanel.hidden;
      evPanel.hidden = !on;
      evBtn.setAttribute("aria-expanded", on ? "true" : "false");
      if (on) evRange.focus();
    });
    evRange.addEventListener("input", function () { setEv(parseFloat(evRange.value) || 0); });
    ui.querySelector("[data-evreset]").addEventListener("click", function () { setEv(0); setSpeed(0); });
    spRow.addEventListener("click", function (e) {
      var b = e.target.closest("[data-speed]");
      if (b) setSpeed(parseInt(b.dataset.speed, 10) || 0);
    });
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
    flip.addEventListener("click", function () { facing = facing === "user" ? "environment" : "user"; lsSet(FK, facing); zoom = 1; lens = ""; speed = 0; start(); });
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
    var f = [].slice.call(ui.querySelectorAll("button:not([disabled]):not([hidden]),input[type=range]")).filter(function (b) { return b.offsetParent !== null; });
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
    zoom = 1; lens = ""; ev = 0; speed = 0; evRange.value = "0"; evPanel.hidden = true; evBtn.setAttribute("aria-expanded", "false");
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
    var vc = { width: { ideal: 1920 }, height: { ideal: 1440 } };
    if (lens === "uw" && uwId) vc.deviceId = { exact: uwId }; else vc.facingMode = { ideal: facing };
    var want = { video: vc, audio: false };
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
        leeCaps();
        loop();
        return md.enumerateDevices ? md.enumerateDevices() : [];
      }).then(function (list) {
        var cams = (list || []).filter(function (d) { return d.kind === "videoinput"; });
        flip.hidden = cams.length < 2;
        // iPhone muestra la ultra gran angular como otra cámara ("Back Ultra Wide Camera" o en español)
        var uw = cams.filter(function (d) { return /ultra\s*-?\s*(wide|gran|amplio)|ultrawide/i.test(d.label || ""); })[0];
        uwId = uw ? uw.deviceId : null;
        pintaZoom();
      });
    }).catch(function (e) {
      if (!open) return;
      if (lens === "uw") { lens = ""; zoom = 1; uwId = null; start(); return; }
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
  var FS = "#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nvarying vec2 uv;uniform sampler2D v;uniform sampler2D lut;uniform float gr;uniform float vg;uniform float tm;uniform vec2 res;uniform float zm;uniform float ev;" +
    "const float N=32.;" +
    "float h(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}" +
    "void main(){vec3 c=texture2D(v,vec2(.5)+(uv-vec2(.5))/max(zm,1.)).rgb;" +
    "if(abs(ev)>.01)c=pow(min(pow(c,vec3(2.2))*exp2(ev),vec3(1.)),vec3(1./2.2));" +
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
      G = { gl: gl, tv: tv, tl: tl, u: { gr: gl.getUniformLocation(pr, "gr"), vg: gl.getUniformLocation(pr, "vg"), tm: gl.getUniformLocation(pr, "tm"), res: gl.getUniformLocation(pr, "res"), zm: gl.getUniformLocation(pr, "zm"), ev: gl.getUniformLocation(pr, "ev") } };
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

  // ---------- zoom ----------
  function leeCaps() {
    var t = pista();
    try { caps = t && t.getCapabilities ? t.getCapabilities() || {} : {}; } catch (e) { caps = {}; }
    hwZ = 1;
    aplicaZoom();
    aplicaExpo();
    pintaSpeeds();
  }
  function rango(k) { var r = caps[k]; return r && typeof r.min === "number" && typeof r.max === "number" && r.max > r.min ? r : null; }
  function zoomReal() { var r = rango("zoom"); return r && r.max > 1 ? r : null; }
  function tieneMedio() { var r = zoomReal(); return facing !== "user" && (!!uwId || !!(r && r.min <= 0.6)); }
  function opcionesZoom() { return (tieneMedio() ? [0.5] : []).concat(ZOOMS); }
  function etiqueta(z) { return (z === 0.5 ? ".5" : String(z)) + "×"; }
  function pintaZoom() {
    if (!zoomRow) return;
    zoomRow.innerHTML = opcionesZoom().map(function (z) {
      var on = Math.abs(z - zoom) < 0.01;
      return '<button type="button" data-z="' + z + '" aria-pressed="' + on + '" aria-label="Zoom ' + etiqueta(z) + '"' + (on ? ' class="on"' : "") + ">" + etiqueta(z) + "</button>";
    }).join("");
  }
  function setZoom(z) {
    if (Math.abs(z - zoom) < 0.01) return;
    var r = zoomReal(), antes = lens;
    zoom = z;
    lens = z === 0.5 && uwId && !(r && r.min <= 0.6) ? "uw" : "";
    pintaZoom();
    if (lens !== antes) { start(); return; }
    aplicaZoom();
    if (navigator.vibrate) navigator.vibrate(6);
  }
  function aplicaZoom() {
    var t = pista(), r = zoomReal();
    if (lens === "uw") { dz = 1; return; }
    if (r && t && t.applyConstraints) {
      var want = Math.max(r.min, Math.min(r.max, zoom));
      dz = Math.max(1, zoom / hwZ);
      t.applyConstraints({ advanced: [{ zoom: want }] }).then(function () { hwZ = want; dz = Math.max(1, zoom / want); }, function () { hwZ = 1; dz = Math.max(1, zoom); });
    } else dz = Math.max(1, zoom);
  }
  // la parte del cuadro que se ve con el zoom digital
  function recorte(vw, vh) { var k = Math.max(1, dz), sw = vw / k, sh = vh / k; return { x: (vw - sw) / 2, y: (vh - sh) / 2, w: sw, h: sh }; }

  // ---------- exposición ----------
  function setEv(v) {
    ev = Math.max(-2, Math.min(2, Math.round(v * 10) / 10));
    evRange.value = String(ev);
    aplicaExpo();
  }
  function txtEv(v) { return (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(1); }
  function aplicaExpo() {
    var t = pista(), r = rango("exposureCompensation");
    if (speed) swEv = ev;
    else if (r && t && t.applyConstraints) {
      var want = Math.max(r.min, Math.min(r.max, ev));
      swEv = ev - want;
      t.applyConstraints({ advanced: [{ exposureCompensation: want }] }).catch(function () { swEv = ev; });
    } else swEv = ev;
    evVal.textContent = txtEv(ev);
    evBtn.querySelector("b").textContent = ev ? txtEv(ev) : "";
    evBtn.classList.toggle("on", !!ev || !!speed);
  }
  // velocidad de obturación real: el navegador cuenta el tiempo en unidades de 100 microsegundos
  function obturacion() {
    var r = rango("exposureTime");
    return r && caps.exposureMode && caps.exposureMode.indexOf("manual") >= 0 && facing !== "user" ? r : null;
  }
  function pintaSpeeds() {
    var r = obturacion();
    spRow.hidden = !r;
    if (!r) { speed = 0; return; }
    var ok = SPEEDS.filter(function (d) { var u = 10000 / d; return u >= r.min && u <= r.max; });
    spRow.querySelector(".cam-sp-l").innerHTML = [0].concat(ok).map(function (d) {
      var on = d === speed;
      return '<button type="button" data-speed="' + d + '" aria-pressed="' + on + '"' + (on ? ' class="on"' : "") + ">" + (d ? "1/" + d : "Auto") + "</button>";
    }).join("");
  }
  function setSpeed(d) {
    var t = pista(), r = obturacion();
    speed = r ? d : 0;
    if (r && t && t.applyConstraints) {
      var c = speed ? { exposureMode: "manual", exposureTime: Math.max(r.min, Math.min(r.max, 10000 / speed)) } : { exposureMode: "continuous" };
      t.applyConstraints({ advanced: [c] }).catch(function () { speed = 0; pintaSpeeds(); });
    }
    pintaSpeeds();
    aplicaExpo();
  }
  // exposición aplicada a los pixeles (cuando la cámara no la deja mover): en luz lineal, como abrir pasos
  var evTab = null, evTabK = null;
  function tablaEv(v) {
    if (evTabK === v) return evTab;
    var t = new Uint8ClampedArray(256), g = Math.pow(2, v);
    for (var i = 0; i < 256; i++) t[i] = Math.round(Math.min(1, Math.pow(Math.pow(i / 255, 2.2) * g, 1 / 2.2)) * 255);
    evTab = t; evTabK = v; return t;
  }
  function pixelesEv(d, v) {
    var t = tablaEv(v);
    for (var i = 0; i < d.length; i += 4) { d[i] = t[d[i]]; d[i + 1] = t[d[i + 1]]; d[i + 2] = t[d[i + 2]]; }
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
      gl.uniform1f(g.u.gr, L.gr); gl.uniform1f(g.u.vg, L.vg); gl.uniform1f(g.u.tm, (performance.now() % 1000) / 37); gl.uniform2f(g.u.res, vw, vh); gl.uniform1f(g.u.zm, dz); gl.uniform1f(g.u.ev, swEv);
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
    var rc = recorte(vw, vh);
    wctx.drawImage(video, rc.x, rc.y, rc.w, rc.h, 0, 0, w, h);
    var L = lookParams();
    if (L.f.id !== "orig" || swEv) {
      var id = wctx.getImageData(0, 0, w, h);
      if (swEv) pixelesEv(id.data, swEv);
      if (L.f.id !== "orig") K.pixels(id.data, L.f, L.s);
      wctx.putImageData(id, 0, 0);
      if (L.f.id !== "orig") K.effects(wctx, w, h, Object.assign({}, L.f, { ha: 0 }), L.s);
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
    var rc = recorte(vw, vh);
    x.drawImage(video, rc.x, rc.y, rc.w, rc.h, 0, 0, vw, vh);
    if (swEv) { try { var ed = x.getImageData(0, 0, vw, vh); pixelesEv(ed.data, swEv); x.putImageData(ed, 0, 0); } catch (e) {} }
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
      K.say("Foto guardada con " + K.FM[chosen].n + (zoom !== 1 ? " a " + etiqueta(zoom) : "") + (modo === "efecto" ? " y efecto de flash" : modo ? " y flash" : ""));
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
