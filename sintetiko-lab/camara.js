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
  var LK = "sk-cam-look", FK = "sk-cam-cara";
  var md = navigator.mediaDevices;

  var ui, video, view, msg, strip, shutter, flip, thumb, count, flash, retry, fileBtn, fileIn, nameEl;
  var stream = null, raf = 0, vfc = 0, open = false, busy = false, shots = 0, trigger = null, ac = null;
  var facing = lsGet(FK) || (matchMedia("(pointer:coarse)").matches ? "environment" : "user");
  var look = lsGet(LK) || "portra400";
  if (!K.FM[look]) look = "portra400";
  var work = document.createElement("canvas"), wctx = work.getContext("2d", { willReadFrequently: true });
  var side = 640, slowCount = 0;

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
        '<button type="button" class="cam-ib" data-flip aria-label="Cambiar de cámara" hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4Z"/><path d="M9.2 12.2a3 3 0 0 1 5.3-1.4M14.8 13.8a3 3 0 0 1-5.3 1.4"/><path d="M14.6 9.2v1.7h-1.7M9.4 16.8v-1.7h1.7"/></svg></button>' +
      '</div>' +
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

  // Vista previa en vivo con el look: cada cuadro se revela a tamaño chico con el mismo motor del editor.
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
    var t0 = performance.now();
    var sc = Math.min(1, side / Math.max(vw, vh)), w = Math.round(vw * sc), h = Math.round(vh * sc);
    if (work.width !== w || work.height !== h) { work.width = w; work.height = h; }
    wctx.drawImage(video, 0, 0, w, h);
    var f = K.FM[look] || K.F[0];
    if (f.id !== "orig") {
      var s = K.DEF(); s.look = f.id;
      var id = wctx.getImageData(0, 0, w, h);
      K.pixels(id.data, f, s);
      wctx.putImageData(id, 0, 0);
      var fx = Object.assign({}, f, { ha: 0 }); // la halación es pesada para video; en la foto final sí va
      K.effects(wctx, w, h, fx, s);
    }
    if (view.width !== w || view.height !== h) { view.width = w; view.height = h; }
    view.getContext("2d").drawImage(work, 0, 0);
    // Si el teléfono no alcanza, bajo un poco la resolución de la vista previa (la foto se guarda completa)
    var dt = performance.now() - t0;
    if (dt > 45) { if (++slowCount > 8 && side > 360) { side -= 80; slowCount = 0; } } else slowCount = 0;
  }

  function shoot() {
    if (busy || !stream) return;
    var vw = video.videoWidth, vh = video.videoHeight;
    if (!vw || !vh) return;
    busy = true;
    click();
    if (navigator.vibrate) navigator.vibrate(12);
    shutter.classList.remove("snap"); void shutter.offsetWidth; shutter.classList.add("snap");
    flash.classList.remove("go"); void flash.offsetWidth; flash.classList.add("go");
    var c = document.createElement("canvas");
    c.width = vw; c.height = vh;
    var x = c.getContext("2d");
    if (facing === "user") { x.translate(vw, 0); x.scale(-1, 1); } // la selfie se guarda como la viste
    x.drawImage(video, 0, 0, vw, vh);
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
      thumb.style.backgroundImage = "url(" + view.toDataURL("image/jpeg", 0.6) + ")";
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
