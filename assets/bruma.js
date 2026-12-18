/* Bruma · lavidadeuncreativo.com/bruma
   Fondo WebGL + widgets: Música, Sonidos, Temporizador, Ambiente y Hora. */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const pad = n => String(n).padStart(2, "0");

  // ---------- Contenido ----------
  const PLAYLISTS = [
    { id: "PLC3wJYxTjOlQ", name: "wake and make", colors: ["#fbd5b5", "#ff6a2b"] },
    { id: "PLHyaNBfmWgIA", name: "Passw*rd", colors: ["#140b1f", "#c04cff"] }
  ];
  const TONES = [
    ["Durazno", "#f6f1ea", "#ff6a2b"], ["Rosa", "#f9eff1", "#ff4f8b"], ["Lavanda", "#f2effa", "#7b5cff"],
    ["Cielo", "#eef4f9", "#2b8cff"], ["Menta", "#eef6f1", "#12a874"], ["Limón", "#f8f5e6", "#f0b400"],
    ["Arcilla", "#f3ece6", "#b5552d"], ["Pino", "#2f6b53", "#b6e3b8"], ["Uva", "#140b1f", "#c04cff"],
    ["Brasa", "#0e0b0a", "#ff5a1f"]
  ];
  const IC = {
    blanco: '<path d="M3 12h2l2-6 3 12 3-9 2 6 2-3h4"/>',
    rosa: '<path d="M3 12c2-4 4-4 6 0s4 4 6 0 4-4 6 0"/>',
    cafe: '<path d="M3 13c3-3 6-3 9 0s6 3 9 0"/><path d="M3 17c3-2 6-2 9 0s6 2 9 0" opacity=".5"/>',
    lluvia: '<path d="M7 16a4 4 0 0 1 .5-8 5.5 5.5 0 0 1 10.5 2 3 3 0 0 1-.5 6"/><path d="M9 18l-1 3M13 18l-1 3M17 18l-1 3"/>',
    mar: '<path d="M2 15c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2"/><path d="M2 19c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2"/><path d="M6 9c2-3 5-4 8-3"/>',
    viento: '<path d="M3 9h11a3 3 0 1 0-3-3M3 14h15a3 3 0 1 1-3 3M3 19h7"/>',
    fuego: '<path d="M12 21c-4 0-6-3-6-6 0-4 4-6 4-10 3 2 4 4 4 6 1-1 1.5-2 1.5-3 2 2 2.5 4 2.5 7 0 3-2 6-6 6z"/>',
    cafeteria: '<path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10h1.5a2.5 2.5 0 0 1 0 5H17M8 3v3M12 3v3"/>',
    noche: '<path d="M20 15A8 8 0 1 1 9 4a6.5 6.5 0 0 0 11 11z"/>'
  };
  const SOUNDS = [
    ["blanco", "Ruido blanco"], ["rosa", "Ruido rosa"], ["cafe", "Ruido café"],
    ["lluvia", "Lluvia"], ["mar", "Mar"], ["viento", "Viento"],
    ["fuego", "Fogata"], ["cafeteria", "Cafetería"], ["noche", "Noche"]
  ];
  const TIMES = [5, 15, 25, 45, 60, 90];
  const WIDGETS = ["musica", "sonidos", "timer", "ambiente", "reloj"];
  const mobile = () => matchMedia("(max-width:700px)").matches;
  const setT = (id, v) => { const el = $(id); el.classList.toggle("on", v); el.setAttribute("aria-pressed", v); };

  // ---------- Preferencias guardadas ----------
  const store = {
    get() { try { return JSON.parse(localStorage.getItem("bruma") || "null"); } catch (e) { return null; } },
    set(v) { try { localStorage.setItem("bruma", JSON.stringify(v)); } catch (e) {} }
  };
  const DEF = { base: TONES[0][1], acc: TONES[0][2], tone: 0, cycle: false, speed: 1, grain: .05, react: true,
    ambVol: .6, fade: true, big: true, tMin: 25, pos: {},
    open: { musica: true, sonidos: false, timer: true, ambiente: true, reloj: false } };
  const saved = store.get() || {};
  const S = Object.assign({}, DEF, saved, { open: Object.assign({}, DEF.open, saved.open || {}), pos: saved.pos || {} });
  const save = () => store.set(S);

  // ---------- Fondo (WebGL) ----------
  const cv = $("bg");
  const gl = cv.getContext("webgl", { antialias: false, premultipliedAlpha: false });
  const VS = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  const FS = `precision highp float;
  uniform vec2 r;uniform float t,amp,grain;uniform vec3 base,acc;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
  float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
  void main(){
    vec2 uv=gl_FragCoord.xy/r; float a=r.x/r.y;
    vec2 p=uv; p.x*=a;
    float tt=t*.09;
    vec2 q=p+(vec2(fbm(p*1.1+tt),fbm(p*1.1-tt+7.))-.5)*.5;
    float b=0.;
    for(int i=0;i<5;i++){float fi=float(i);
      vec2 c=vec2(a*(.5+.62*sin(tt*(.55+fi*.21)+fi*2.4)),.5+.62*cos(tt*(.43+fi*.27)+fi*1.7));
      float s=(.05+.035*fract(fi*.618))*(1.+amp*.9);
      float d=length(q-c); b+=exp(-d*d/s)*(.75+.25*sin(tt*2.+fi));}
    vec3 soft=mix(base,acc,.22), midc=mix(base,acc,.62), deep=acc*(.92+.08*base);
    vec3 col=mix(base,soft,smoothstep(.02,.32,b));
    col=mix(col,midc,smoothstep(.22,.75,b));
    col=mix(col,deep,smoothstep(.7,1.45,b));
    gl_FragColor=vec4(clamp(col,0.,1.),1.);
  }`;
  let U = {};
  if (gl) {
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    ["r", "t", "amp", "grain", "base", "acc"].forEach(k => U[k] = gl.getUniformLocation(pr, k));
  }
  const SCALE = .55;
  function resizeGL() { if (!gl) return; cv.width = Math.round(innerWidth * SCALE); cv.height = Math.round(innerHeight * SCALE); gl.viewport(0, 0, cv.width, cv.height); }
  resizeGL();
  const hex = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255);
  let curBase = hex(S.base), curAcc = hex(S.acc);

  // ---------- Audio ----------
  let actx;
  function ctx() {
    if (!actx) {
      actx = new (window.AudioContext || window.webkitAudioContext)();
      // En iPhone, que suene aunque el switch de silencio esté activado
      try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) {}
    }
    if (actx.state !== "running") actx.resume();
    return actx;
  }
  addEventListener("pointerdown", () => { if (actx && actx.state !== "running") actx.resume(); }, { passive: true });
  const mkAn = () => { const an = ctx().createAnalyser(); an.fftSize = 512; an.smoothingTimeConstant = .8; return an; };

  // ---------- Sonidos ambientales (generados en el navegador) ----------
  let bus, busAn; const bufs = {}, active = {};
  function ensureBus() {
    if (bus) return; const c = ctx();
    bus = c.createGain(); bus.gain.value = S.ambVol;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    busAn = mkAn(); bus.connect(comp); comp.connect(busAn); busAn.connect(c.destination);
  }
  function noise(kind) {
    if (bufs[kind]) return bufs[kind];
    const c = ctx(), len = c.sampleRate * 8, buf = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch); let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        if (kind === "white") d[i] = w * .35;
        else if (kind === "pink") {
          b0 = .99886 * b0 + w * .0555179; b1 = .99332 * b1 + w * .0750759; b2 = .969 * b2 + w * .153852; b3 = .8665 * b3 + w * .3104856;
          b4 = .55 * b4 + w * .5329522; b5 = -.7616 * b5 - w * .016898; d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * .5362) * .09; b6 = w * .115926;
        } else if (kind === "brown") { last = (last + .02 * w) / 1.02; d[i] = last * 3; }
        else if (kind === "crackle") { d[i] = Math.random() < .0009 ? w * (Math.random() < .3 ? .9 : .4) : 0; }
        else if (kind === "chatter") { d[i] = 0; }
      }
      if (kind === "chatter") {
        // murmullo: ráfagas de ruido rosa que suben y bajan, como voces lejanas
        let b = 0, env = 0, tgt = 0;
        for (let i = 0; i < len; i++) {
          if (i % 2400 === 0) tgt = Math.random() < .55 ? .3 + Math.random() * .7 : .08;
          env += (tgt - env) * .0007; const w = Math.random() * 2 - 1; b = .97 * b + w * .1; d[i] = b * env * 1.6;
        }
      }
      const fadeN = 2048; for (let i = 0; i < fadeN; i++) { const k = i / fadeN; d[len - fadeN + i] = d[len - fadeN + i] * (1 - k) + d[i] * k; }
    }
    return bufs[kind] = buf;
  }
  function startSound(id) {
    ensureBus(); const c = ctx(), nodes = [];
    const g = c.createGain(); g.gain.value = 0; g.connect(bus);
    const src = (kind, lvl) => { const s = c.createBufferSource(); s.buffer = noise(kind); s.loop = true; s.loopStart = Math.random(); nodes.push(s); const sg = c.createGain(); sg.gain.value = lvl == null ? 1 : lvl; s.connect(sg); s.start(0, Math.random() * 6); return sg; };
    const filt = (from, type, f, q) => { const x = c.createBiquadFilter(); x.type = type; x.frequency.value = f; if (q) x.Q.value = q; from.connect(x); return x; };
    const lfo = (rate, depth, param) => { const o = c.createOscillator(), og = c.createGain(); o.frequency.value = rate; og.gain.value = depth; o.connect(og); og.connect(param); o.start(); nodes.push(o); };
    let level = .7;
    if (id === "blanco") { filt(src("white"), "lowpass", 12000).connect(g); level = .55; }
    if (id === "rosa") { src("pink").connect(g); level = .7; }
    if (id === "cafe") { src("brown").connect(g); level = .85; }
    if (id === "lluvia") { filt(filt(src("pink"), "highpass", 500), "lowpass", 7500).connect(g); filt(src("crackle", .5), "bandpass", 3500, .8).connect(g); level = .9; }
    if (id === "mar") { filt(src("brown"), "lowpass", 1100).connect(g); level = .6; }
    if (id === "viento") { const bp = filt(src("white"), "bandpass", 450, .9); bp.connect(g); lfo(.06, 280, bp.frequency); level = 1.1; }
    if (id === "fuego") { filt(src("brown", .5), "lowpass", 600).connect(g); filt(src("crackle", 1), "highpass", 1200).connect(g); level = .9; }
    if (id === "cafeteria") { filt(filt(src("chatter"), "bandpass", 900, .7), "lowpass", 3000).connect(g); filt(src("brown", .25), "lowpass", 300).connect(g); level = 1; }
    if (id === "noche") {
      filt(src("brown", .4), "lowpass", 400).connect(g);
      // grillos: tono agudo que se prende y apaga
      const o = c.createOscillator(), og = c.createGain(), m = c.createOscillator(), mg = c.createGain();
      o.frequency.value = 4400; og.gain.value = 0; m.type = "square"; m.frequency.value = 18; mg.gain.value = .012;
      const slow = c.createOscillator(), sg = c.createGain(); slow.frequency.value = .7; sg.gain.value = .012;
      m.connect(mg); mg.connect(og.gain); slow.connect(sg); sg.connect(og.gain);
      o.connect(og); og.connect(g); o.start(); m.start(); slow.start(); nodes.push(o, m, slow); level = .8;
    }
    g.gain.setTargetAtTime(level, c.currentTime, .6);
    if (id === "mar") lfo(.085, level * .55, g.gain);
    active[id] = { stop() { g.gain.setTargetAtTime(0, c.currentTime, .25); setTimeout(() => nodes.forEach(nd => { try { nd.stop(); } catch (e) {} }), 1500); } };
  }
  function stopSound(id) { if (active[id]) { active[id].stop(); delete active[id]; } }
  function stopAllSounds() { Object.keys(active).forEach(stopSound); renderSounds(); }
  const anySound = () => Object.keys(active).length > 0;
  function renderSounds() {
    const el = $("sTiles"); el.innerHTML = "";
    SOUNDS.forEach(([id, name]) => {
      const b = document.createElement("button");
      b.className = "tile" + (active[id] ? " on" : ""); b.setAttribute("aria-pressed", !!active[id]);
      b.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${IC[id]}</svg>${name}`;
      b.onclick = () => { active[id] ? stopSound(id) : startSound(id); renderSounds(); };
      el.appendChild(b);
    });
    dockLive();
  }
  $("ambVol").value = S.ambVol;
  $("ambVol").oninput = e => { S.ambVol = +e.target.value; if (bus) bus.gain.setTargetAtTime(S.ambVol, ctx().currentTime, .05); save(); };

  // ---------- Música: cola propia (YouTube o tus archivos), aleatorio y lista ----------
  const audio = new Audio(); audio.preload = "auto";
  let source = null, fileAn, micAn, micStream, curPl = null;
  const files = [];
  // Q.items: canciones; Q.order: orden de reproducción (índices); Q.pos: posición en ese orden
  const Q = { items: [], order: [], pos: 0 };
  if (S.shuffle === undefined) S.shuffle = true;
  const shuffled = n => { const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const curItem = () => Q.items[Q.order[Q.pos]];
  function buildOrder(keepCurrent) {
    const n = Q.items.length, cur = keepCurrent && Q.order.length ? Q.order[Q.pos] : null;
    if (S.shuffle) { Q.order = shuffled(n); if (cur !== null) { Q.order.splice(Q.order.indexOf(cur), 1); Q.order.unshift(cur); } Q.pos = 0; }
    else { Q.order = [...Array(n).keys()]; Q.pos = cur !== null ? cur : 0; }
  }
  function ensureFileAn() { if (fileAn) return; const c = ctx(); const s = c.createMediaElementSource(audio); fileAn = mkAn(); s.connect(fileAn); fileAn.connect(c.destination); }
  async function setMic(on) {
    if (!on) { if (micStream) micStream.getTracks().forEach(t => t.stop()); micStream = null; micAn = null; return true; }
    try { micStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true } });
      micAn = mkAn(); micAn.smoothingTimeConstant = .6; ctx().createMediaStreamSource(micStream).connect(micAn); return true; } catch (e) { return false; }
  }

  // YouTube: el reproductor se queda visible (lo piden las reglas de YouTube), pero tú controlas la cola
  let yt = null, ytState = -1, ytApi, ytReadyP, pendingPl = null, cueTimer;
  function loadYT() {
    return ytApi || (ytApi = new Promise((res, rej) => {
      if (window.YT && YT.Player) return res();
      window.onYouTubeIframeAPIReady = res;
      const s = document.createElement("script"); s.src = "https://www.youtube.com/iframe_api"; s.onerror = rej; document.head.appendChild(s);
    }));
  }
  function ensurePlayer() {
    return ytReadyP || (ytReadyP = loadYT().then(() => new Promise(res => {
      yt = new YT.Player("ytPlayer", { width: "100%", height: "100%", playerVars: { playsinline: 1, rel: 0 },
        events: { onReady: () => res(), onStateChange: onYT } });
    })));
  }
  async function selectPlaylist(pl) {
    audio.pause(); source = "yt"; curPl = pl; pendingPl = pl;
    Q.items = []; Q.order = []; Q.pos = 0; renderSources(); renderQueue();
    $("title").textContent = pl.name; $("sub").textContent = "Cargando la lista…"; $("art").className = "art yt";
    try { await ensurePlayer(); } catch (e) { $("sub").textContent = "No se pudo cargar YouTube"; return; }
    yt.cuePlaylist({ list: pl.id, listType: "playlist", index: 0 });
    clearTimeout(cueTimer);
    cueTimer = setTimeout(() => { if (pendingPl === pl) gotPlaylist(); }, 3500); // por si YouTube no avisa
  }
  function gotPlaylist() {
    const pl = pendingPl; pendingPl = null; clearTimeout(cueTimer);
    const ids = (yt.getPlaylist && yt.getPlaylist()) || [];
    if (!ids.length) { $("sub").textContent = "No se pudo leer la playlist"; return; }
    Q.items = ids.map(id => ({ id, title: null, artist: null }));
    buildOrder(false); playCurrent(); fetchTitles(pl, ids);
  }
  async function fetchTitles(pl, ids) {
    for (let i = 0; i < ids.length; i += 50) {
      try {
        const r = await fetch("/api/yt?ids=" + ids.slice(i, i + 50).join(","));
        if (!r.ok) continue;
        const data = await r.json();
        if (curPl !== pl || source !== "yt") return;
        data.forEach(d => { const it = Q.items.find(x => x.id === d.id); if (it && d.title && !it.title) { it.title = d.title; it.artist = (d.author || "").replace(/ - Topic$/, ""); } });
      } catch (e) {}
    }
    renderQueue(); renderNow();
  }
  function onYT(e) {
    ytState = e.data;
    if (pendingPl && ytState === 5) return gotPlaylist();
    if (source !== "yt") return;
    setIcon(ytState === 1);
    if (ytState === 0) return ctl.next();
    if (ytState === 1) {
      const it = curItem(), d = yt.getVideoData && yt.getVideoData();
      if (it && d && d.title && !it.title) { it.title = d.title; it.artist = (d.author || "").replace(/ - Topic$/, ""); renderQueue(); }
      renderNow();
    }
  }

  // Tus archivos
  const fileIn = $("file");
  fileIn.onchange = e => { addFiles(e.target.files); fileIn.value = ""; };
  function parseName(n) { n = n.replace(/\.[^.]+$/, "").replace(/_/g, " ");
    const m = n.split(" - "); return m.length > 1 ? { title: m.slice(1).join(" - "), artist: m[0] } : { title: n, artist: "Tu música" }; }
  function addFiles(list) {
    const arr = [...list].filter(f => f.type.startsWith("audio/") || /\.(mp3|m4a|wav|ogg|flac|aac)$/i.test(f.name));
    if (!arr.length) return;
    arr.forEach(f => files.push(Object.assign({ url: URL.createObjectURL(f) }, parseName(f.name))));
    useFiles(true);
  }
  function useFiles(play) {
    if (!files.length) { fileIn.click(); return; }
    pendingPl = null; if (yt && yt.pauseVideo) yt.pauseVideo();
    source = "file"; curPl = null; $("art").className = "art";
    Q.items = files; buildOrder(false); renderSources(); showWidget("musica", true);
    if (play) playCurrent(); else { renderQueue(); renderNow(); }
  }
  audio.onplay = () => source === "file" && setIcon(true);
  audio.onpause = () => source === "file" && setIcon(false);
  audio.onended = () => source === "file" && ctl.next();

  function playCurrent() {
    const it = curItem(); if (!it) return;
    if (source === "yt") { yt.loadVideoById(it.id); }
    else { audio.src = it.url; ensureFileAn(); audio.play().catch(() => {}); }
    renderNow(); renderQueue();
  }
  function playIndex(i) { const p = Q.order.indexOf(i); if (p < 0) return; Q.pos = p; playCurrent(); }
  function renderNow() {
    const it = curItem();
    if (!it) return;
    const name = source === "yt" ? curPl.name : "Tus canciones";
    $("title").textContent = it.title || "Cargando…";
    $("sub").textContent = (it.artist ? it.artist + " · " : "") + name;
    $("clockSub").textContent = it.title && isPlaying() ? "♪ " + it.title : "";
    setMeta(it.title || name, it.artist || "", name);
  }
  function renderSources() {
    const el = $("pls"); el.innerHTML = "";
    PLAYLISTS.forEach(pl => {
      const b = document.createElement("button"); b.className = "pl" + (curPl === pl && source === "yt" ? " sel" : "");
      b.innerHTML = `<i style="background:radial-gradient(circle at 30% 30%,${pl.colors[1]},${pl.colors[0]} 78%)"></i><span></span>`;
      b.querySelector("span").textContent = pl.name; b.onclick = () => selectPlaylist(pl); el.appendChild(b);
    });
    const f = document.createElement("button"); f.className = "pl" + (source === "file" ? " sel" : "");
    f.innerHTML = `<span>${files.length ? "Tus canciones" : "+ Tus canciones"}</span>`;
    f.onclick = () => files.length && source !== "file" ? useFiles(true) : fileIn.click(); el.appendChild(f);
  }
  function renderQueue() {
    const el = $("queue"), wrap = $("qWrap");
    wrap.classList.toggle("on", Q.items.length > 0);
    $("qCount").textContent = Q.items.length ? `${Q.items.length} canciones` : "";
    el.innerHTML = "";
    const n = Q.order.length;
    for (let k = 0; k < n; k++) {
      const p = (Q.pos + k) % n, i = Q.order[p], it = Q.items[i];
      const li = document.createElement("li"); li.className = k === 0 ? "cur" : "";
      li.innerHTML = `<button><span class="qn">${k === 0 ? '<i class="eq"><b></b><b></b><b></b></i>' : k}</span><span class="qt"></span><span class="qa"></span></button>`;
      li.querySelector(".qt").textContent = it.title || (source === "yt" ? "Canción " + (i + 1) : "");
      li.querySelector(".qa").textContent = it.artist || "";
      li.querySelector("button").onclick = () => playIndex(i);
      el.appendChild(li);
    }
    $("qLabel").textContent = n > 1 ? "Sonando y lo que sigue" : "Sonando";
    el.scrollTop = 0;
  }
  function setShuffle(v) { S.shuffle = v; save(); setT("bShuf", v); if (Q.items.length) { buildOrder(true); renderQueue(); } }

  function isPlaying() { return source === "yt" ? ytState === 1 : source === "file" ? !audio.paused : false; }
  const ctl = {
    play() {
      if (source === "yt" && yt) { if (ytState === 5 || ytState === -1) playCurrent(); else yt.playVideo(); }
      else if (source === "file" && files.length) { ensureFileAn(); audio.play().catch(() => {}); }
      else selectPlaylist(PLAYLISTS[0]);
    },
    pause() { if (source === "yt" && yt && yt.pauseVideo) yt.pauseVideo(); else audio.pause(); },
    toggle() { isPlaying() ? ctl.pause() : ctl.play(); },
    next() { if (!Q.order.length) return; Q.pos = (Q.pos + 1) % Q.order.length; playCurrent(); },
    prev() {
      if (!Q.order.length) return;
      const [c] = ctl.times(); if (c > 3) return ctl.seek(0);
      Q.pos = (Q.pos - 1 + Q.order.length) % Q.order.length; playCurrent();
    },
    times() { if (source === "yt" && yt && yt.getDuration) return [yt.getCurrentTime() || 0, yt.getDuration() || 0];
              if (source === "file") return [audio.currentTime || 0, audio.duration || 0]; return [0, 0]; },
    seek(f) { const [, d] = ctl.times(); if (!d) return; source === "yt" ? yt.seekTo(f * d, true) : (audio.currentTime = f * d); }
  };
  const ICON_PLAY = '<path d="M8 5v14l11-7z"/>', ICON_PAUSE = '<path d="M7 5h4v14H7zM13 5h4v14h-4z"/>';
  function setIcon(p) { $("icoPlay").innerHTML = p ? ICON_PAUSE : ICON_PLAY; $("bPlay").setAttribute("aria-label", p ? "Pausa" : "Play"); $("qWrap").classList.toggle("playing", p); dockLive(); renderNowSub(); }
  function renderNowSub() { const it = curItem(); $("clockSub").textContent = it && it.title && isPlaying() ? "♪ " + it.title : ""; }
  const fmt = s => isFinite(s) && s > 0 ? `${Math.floor(s / 60)}:${pad(Math.floor(s % 60))}` : "0:00";
  function progress() { const [c, d] = ctl.times(); $("cur").textContent = fmt(c); $("dur").textContent = fmt(d); $("fill").style.width = (d ? c / d * 100 : 0) + "%"; }
  $("seek").onclick = e => { const r = e.currentTarget.getBoundingClientRect(); ctl.seek((e.clientX - r.left) / r.width); };
  $("bPlay").onclick = ctl.toggle; $("bNext").onclick = ctl.next; $("bPrev").onclick = ctl.prev;
  $("bShuf").onclick = () => setShuffle(!S.shuffle);
  function setMeta(title, artist, album) {
    if ("mediaSession" in navigator && window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({ title, artist, album: album + " · Bruma" });
  }
  if ("mediaSession" in navigator) {
    try {
      navigator.mediaSession.setActionHandler("play", ctl.play);
      navigator.mediaSession.setActionHandler("pause", ctl.pause);
      navigator.mediaSession.setActionHandler("nexttrack", ctl.next);
      navigator.mediaSession.setActionHandler("previoustrack", ctl.prev);
    } catch (e) {}
  }
  $("mic").onclick = async e => {
    const btn = e.currentTarget, on = !btn.classList.contains("on"), ok = await setMic(on);
    btn.classList.toggle("on", on && ok); btn.setAttribute("aria-pressed", on && ok);
    if (on && !ok) $("sub").textContent = "No se pudo usar el micrófono";
  };

  // ---------- Energía del sonido → manchas ----------
  // El micrófono se ajusta solo: aprende qué tan fuerte suena tu cuarto y escala a partir de ahí
  let fd, energy = 0, micPeak = .05;
  const wob = x => (Math.sin(x * 1.7) + Math.sin(x * 2.9 + 1.3) + Math.sin(x * .7 + 4)) / 6 + .5;
  function analyze(now) {
    let target = 0;
    const an = micAn || (source === "file" && !audio.paused ? fileAn : null) || (anySound() ? busAn : null);
    if (S.react && an) {
      if (!fd || fd.length !== an.frequencyBinCount) fd = new Uint8Array(an.frequencyBinCount);
      an.getByteFrequencyData(fd);
      if (an === micAn) {
        let s = 0; for (let i = 2; i < 48; i++) s += fd[i];
        const raw = s / (46 * 255);
        micPeak = Math.max(raw, micPeak * .9993, .02);
        target = Math.min(1, Math.pow(raw / micPeak, 1.6) * .95);
      } else {
        let s = 0; for (let i = 1; i < 14; i++) s += fd[i];
        target = Math.min(1, s / (13 * 255) * 1.25);
      }
    } else if (S.react && isPlaying()) {
      const s = now / 1000, ph = s * 118 / 60 * Math.PI * 2;
      target = .25 + .45 * Math.pow(Math.max(0, Math.cos(ph)), 8) + .15 * wob(s);
    }
    energy += (target - energy) * (target > energy ? .2 : .05);
  }

  // ---------- Ambiente (colores) ----------
  const lum = h => { const [r, g, b] = hex(h); return .2126 * r + .7152 * g + .0722 * b; };
  const toneBg = (b, a) => `radial-gradient(70% 90% at 80% 15%, ${a} 0%, transparent 70%), radial-gradient(60% 80% at 10% 105%, ${a}cc 0%, transparent 70%), ${b}`;
  function renderTones() {
    const el = $("tones"); el.innerHTML = "";
    TONES.forEach(([name, b, a], i) => {
      const btn = document.createElement("button");
      btn.className = "tone" + (S.base === b && S.acc === a ? " sel" : "");
      btn.style.background = toneBg(b, a); btn.setAttribute("aria-label", name);
      btn.innerHTML = `<span style="color:${lum(b) > .5 ? "#1c1712" : "#fff"}">${name}</span>`;
      btn.onclick = () => { S.tone = i; S.base = b; S.acc = a; cycleT = performance.now(); syncColors(); };
      el.appendChild(btn);
    });
  }
  function syncColors() {
    renderTones();
    $("cBase").value = S.base; $("cAcc").value = S.acc;
    $("dBase").style.background = S.base; $("dAcc").style.background = S.acc;
    document.documentElement.style.setProperty("--base", S.base);
    document.documentElement.style.setProperty("--acc", S.acc);
    document.body.classList.toggle("light", lum(S.base) > .5);
    const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = S.base;
    save();
  }
  $("cBase").oninput = e => { S.base = e.target.value; syncColors(); };
  $("cAcc").oninput = e => { S.acc = e.target.value; syncColors(); };
  setT("cycle", S.cycle); setT("react", S.react);
  $("cycle").onclick = () => { S.cycle = !S.cycle; cycleT = performance.now(); setT("cycle", S.cycle); save(); };
  $("react").onclick = () => { S.react = !S.react; setT("react", S.react); save(); };
  $("speed").value = S.speed; $("grain").value = S.grain;
  $("speed").oninput = e => { S.speed = +e.target.value; save(); };
  // Grano fino de película: textura de ruido a resolución completa, encima del fondo
  const grainEl = $("grainFx");
  (function makeGrain() {
    const c = document.createElement("canvas"), n = 192; c.width = c.height = n;
    const x = c.getContext("2d"), img = x.createImageData(n, n);
    for (let i = 0; i < img.data.length; i += 4) { const v = Math.random() * 255 | 0; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
    x.putImageData(img, 0, 0);
    grainEl.style.backgroundImage = `url(${c.toDataURL("image/png")})`;
    grainEl.style.backgroundSize = (n / (window.devicePixelRatio || 1)) + "px";
  })();
  const setGrain = () => { grainEl.style.opacity = Math.min(.5, S.grain * 4.5); };
  setGrain();
  setInterval(() => { if (!document.hidden) grainEl.style.backgroundPosition = `${Math.random() * 192 | 0}px ${Math.random() * 192 | 0}px`; }, 90);
  $("grain").oninput = e => { S.grain = +e.target.value; setGrain(); save(); };
  function hsl2hex(h, s, l) { s /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
    const f = n => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)))).toString(16).padStart(2, "0");
    return "#" + f(0) + f(8) + f(4); }
  $("rand").onclick = () => {
    const hue = Math.random() * 360, dark = Math.random() < .25;
    S.base = dark ? hsl2hex(hue, 30, 6) : hsl2hex(hue, 35, 95);
    S.acc = hsl2hex((hue + (Math.random() < .5 ? 0 : 25)) % 360, 85 + Math.random() * 15, dark ? 58 : 55);
    syncColors();
  };
  let cycleT = performance.now();
  function cycleStep(now) {
    if (!S.cycle || now - cycleT < 20000) return;
    cycleT = now; S.tone = (S.tone + 1) % TONES.length; S.base = TONES[S.tone][1]; S.acc = TONES[S.tone][2]; syncColors();
  }
  syncColors();

  // ---------- Temporizador ----------
  const C = 2 * Math.PI * 54;
  const T = { state: "idle", total: S.tMin * 60000, end: 0, left: S.tMin * 60000 };
  const fmtT = ms => { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60);
    return h ? `${h}:${pad(m)}:${pad(s % 60)}` : `${pad(m)}:${pad(s % 60)}`; };
  const endsAt = ms => { const f = new Date(Date.now() + ms); return `Termina a las ${f.getHours()}:${pad(f.getMinutes())}`; };
  function renderTimes() {
    const el = $("tChips"); el.innerHTML = "";
    TIMES.forEach(m => {
      const b = document.createElement("button"); b.className = S.tMin === m ? "sel" : ""; b.textContent = m;
      b.setAttribute("aria-label", m + " minutos");
      b.onclick = () => { setMinutes(m); }; el.appendChild(b);
    });
  }
  function setMinutes(m) {
    S.tMin = Math.max(1, Math.min(600, m)); save(); renderTimes();
    if (T.state === "idle" || T.state === "done") { T.state = "idle"; T.total = T.left = S.tMin * 60000; drawTimer(); }
  }
  function drawTimer() {
    const left = T.state === "run" ? T.end - performance.now() : T.left;
    $("tNum").textContent = fmtT(left); $("clockNum").textContent = fmtT(left);
    $("tProg").style.strokeDashoffset = T.state === "idle" ? 0 : C * (1 - Math.max(0, left) / T.total);
    $("tMain").textContent = { idle: "Iniciar", run: "Pausar", pause: "Seguir", done: "Otra vez" }[T.state];
    const lbl = { idle: "Listo para empezar", run: endsAt(Math.max(0, left)), pause: "En pausa", done: "Listo ✦" }[T.state];
    $("tLbl").textContent = lbl; $("clockLbl").textContent = T.state === "pause" ? "En pausa · toca para seguir" : lbl;
    const running = T.state === "run" || T.state === "pause";
    $("clock").classList.toggle("on", S.big && (running || T.state === "done"));
    $("clock").classList.toggle("paused", T.state === "pause");
    $("w-timer").classList.toggle("keep", running && !S.big);
    dockLive();
  }
  function timerMain() {
    ctx(); // deja listo el audio para la campana
    if (T.state === "idle" || T.state === "done") { T.total = T.left = S.tMin * 60000; T.end = performance.now() + T.total; T.state = "run"; }
    else if (T.state === "run") { T.left = T.end - performance.now(); T.state = "pause"; }
    else { T.end = performance.now() + T.left; T.state = "run"; }
    drawTimer();
  }
  function timerAdd(min) {
    if (T.state === "run") { T.end += min * 60000; T.total = Math.max(60000, T.total + min * 60000); }
    else if (T.state === "pause") { T.left = Math.max(1000, T.left + min * 60000); T.total = Math.max(T.left, T.total + min * 60000); }
    else setMinutes(S.tMin + min);
    drawTimer();
  }
  $("tMain").onclick = timerMain;
  $("tMinus").onclick = () => timerAdd(-5);
  $("tPlus").onclick = () => timerAdd(5);
  $("tReset").onclick = () => { T.state = "idle"; T.total = T.left = S.tMin * 60000; drawTimer(); };
  $("clock").onclick = () => { if (T.state === "run" || T.state === "pause") timerMain(); else if (T.state === "done") { T.state = "idle"; T.left = T.total; drawTimer(); } };
  $("clock").onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); $("clock").click(); } };
  setT("tFade", S.fade); setT("tBig", S.big);
  $("tFade").onclick = () => { S.fade = !S.fade; setT("tFade", S.fade); save(); };
  $("tBig").onclick = () => { S.big = !S.big; setT("tBig", S.big); save(); drawTimer(); };
  function chime() {
    const c = ctx();
    [0, .9, 1.8].forEach(d => [523.25, 783.99, 1046.5].forEach((f, j) => {
      const o = c.createOscillator(), g = c.createGain(), at = c.currentTime + d + j * .08;
      o.type = "sine"; o.frequency.value = f; g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(.14 / (j + 1), at + .02); g.gain.exponentialRampToValueAtTime(.0001, at + 2.4);
      o.connect(g); g.connect(c.destination); o.start(at); o.stop(at + 2.5);
    }));
  }
  function finish() {
    T.state = "done"; T.left = 0; drawTimer();
    if (S.fade && (isPlaying() || anySound())) fadeAll(8000, chime); else chime();
    setTimeout(() => { if (T.state === "done") { T.state = "idle"; T.left = T.total = S.tMin * 60000; drawTimer(); } }, 15000);
  }
  function fadeAll(ms, done) {
    const steps = ms / 100, v0 = audio.volume, y0 = yt && yt.getVolume ? yt.getVolume() : 100; let i = 0;
    if (bus) bus.gain.setTargetAtTime(0, ctx().currentTime, ms / 3000);
    const iv = setInterval(() => {
      const k = 1 - ++i / steps;
      audio.volume = Math.max(0, v0 * k); if (yt && yt.setVolume && source === "yt") yt.setVolume(y0 * k);
      if (i >= steps) {
        clearInterval(iv); ctl.pause(); stopAllSounds();
        audio.volume = v0; if (yt && yt.setVolume) yt.setVolume(y0);
        if (bus) bus.gain.setTargetAtTime(S.ambVol, ctx().currentTime + 1.6, .1);
        if (done) done();
      }
    }, 100);
  }
  renderTimes(); drawTimer();

  // ---------- Hora ----------
  function drawClock() {
    const d = new Date();
    $("rTime").textContent = `${d.getHours()}:${pad(d.getMinutes())}`;
    const s = d.toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long" });
    $("rDate").textContent = s.charAt(0).toUpperCase() + s.slice(1);
  }
  drawClock(); setInterval(drawClock, 5000);

  // ---------- Widgets: mostrar, acomodar y arrastrar ----------
  const W = id => $("w-" + id);
  let zTop = 10;
  function clampPos(id) {
    const el = W(id), p = S.pos[id]; if (!p || mobile()) return;
    const w = el.offsetWidth, h = el.offsetHeight;
    p.x = Math.max(8, Math.min(innerWidth - w - 8, p.x));
    p.y = Math.max(60, Math.min(innerHeight - h - 96, p.y));
    if (innerHeight - h - 96 < 60) p.y = 8;
    el.style.left = p.x + "px"; el.style.top = p.y + "px";
  }
  // Busca un lugar libre: columnas desde las orillas hacia el centro, sin encimarse con los widgets abiertos
  function defaultPos(id) {
    const el = W(id), w = el.offsetWidth, h = el.offsetHeight, gap = 16, top = 76, bottom = innerHeight - 96;
    const rects = WIDGETS.filter(k => k !== id && S.open[k] && S.pos[k]).map(k => ({ x: S.pos[k].x, y: S.pos[k].y, w: W(k).offsetWidth, h: W(k).offsetHeight }));
    const hit = (x, y) => rects.some(r => x < r.x + r.w + gap && x + w + gap > r.x && y < r.y + r.h + gap && y + h + gap > r.y);
    const xs = [];
    for (let x = 28; x + w < innerWidth / 2 + w / 2; x += w + gap) xs.push(x);
    for (let x = innerWidth - 28 - w; x > innerWidth / 2 - w / 2; x -= w + gap) xs.push(x);
    xs.sort((a, b) => Math.abs(a + w / 2 - innerWidth / 2) < Math.abs(b + w / 2 - innerWidth / 2) ? 1 : -1);
    if (id === "reloj") xs.unshift((innerWidth - w) / 2);
    for (const x of xs) for (let y = top; y + h <= bottom; y += 24) if (!hit(x, y)) return { x, y };
    const n = rects.length; return { x: (innerWidth - w) / 2 + (n - 2) * 24, y: top + n * 12 };
  }
  function showWidget(id, on) {
    if (on && mobile()) WIDGETS.forEach(k => { if (k !== id && S.open[k]) { S.open[k] = false; W(k).classList.remove("show"); } });
    S.open[id] = on;
    const el = W(id);
    if (on) {
      if (!S.pos[id]) S.pos[id] = defaultPos(id);
      clampPos(id); el.style.zIndex = ++zTop;
    }
    el.classList.toggle("show", on);
    document.querySelectorAll(".dock [data-w]").forEach(b => b.classList.toggle("on", !!S.open[b.dataset.w]));
    save();
  }
  function dockLive() {
    const live = { musica: isPlaying(), sonidos: anySound(), timer: T.state === "run" || T.state === "pause" };
    document.querySelectorAll(".dock [data-w]").forEach(b => b.classList.toggle("live", !!live[b.dataset.w]));
  }
  document.querySelectorAll(".dock [data-w]").forEach(b => b.onclick = () => showWidget(b.dataset.w, !S.open[b.dataset.w]));
  document.querySelectorAll("[data-close]").forEach(b => b.onclick = () => showWidget(b.dataset.close, false));
  WIDGETS.forEach(id => {
    const el = W(id), head = el.querySelector(".wd-h");
    el.addEventListener("pointerdown", () => { el.style.zIndex = ++zTop; });
    head.addEventListener("pointerdown", e => {
      if (e.target.closest("button") || mobile()) return;
      const p = S.pos[id], sx = e.clientX - p.x, sy = e.clientY - p.y;
      el.classList.add("drag"); head.setPointerCapture(e.pointerId);
      const move = ev => { p.x = ev.clientX - sx; p.y = ev.clientY - sy; clampPos(id); };
      const up = () => { el.classList.remove("drag"); head.removeEventListener("pointermove", move); head.removeEventListener("pointerup", up); head.removeEventListener("pointercancel", up); save(); };
      head.addEventListener("pointermove", move); head.addEventListener("pointerup", up); head.addEventListener("pointercancel", up);
    });
  });
  // en celular, al abrir solo deja el primero que estaba abierto
  if (mobile()) { let first = true; WIDGETS.forEach(id => { if (S.open[id] && !first) S.open[id] = false; if (S.open[id]) first = false; }); }
  renderSounds(); renderSources(); setT("bShuf", S.shuffle);
  WIDGETS.forEach(id => showWidget(id, !!S.open[id]));
  addEventListener("resize", () => { resizeGL(); WIDGETS.forEach(id => S.open[id] && clampPos(id)); });

  $("bFull").onclick = () => { document.fullscreenElement ? document.exitFullscreen() : (document.documentElement.requestFullscreen && document.documentElement.requestFullscreen()); };

  // ---------- Arrastrar canciones ----------
  let dc = 0;
  addEventListener("dragenter", e => { if (!e.dataTransfer || ![...e.dataTransfer.types].includes("Files")) return; e.preventDefault(); dc++; document.body.classList.add("dragging"); });
  addEventListener("dragleave", () => { if (--dc <= 0) { dc = 0; document.body.classList.remove("dragging"); } });
  addEventListener("dragover", e => e.preventDefault());
  addEventListener("drop", e => { e.preventDefault(); dc = 0; document.body.classList.remove("dragging"); if (e.dataTransfer) addFiles(e.dataTransfer.files); });

  // ---------- Modo screensaver ----------
  let idleT;
  function wake() { document.body.classList.remove("idle"); clearTimeout(idleT);
    idleT = setTimeout(() => { if (!document.querySelector(".wd.drag")) document.body.classList.add("idle"); }, 4000); }
  ["mousemove", "pointerdown", "keydown", "touchstart", "wheel"].forEach(ev => addEventListener(ev, wake, { passive: true }));
  wake();

  // ---------- Teclado ----------
  addEventListener("keydown", e => {
    if (e.target.tagName === "INPUT" || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (e.code === "Space" && e.target.tagName !== "BUTTON") { e.preventDefault(); ctl.toggle(); }
    else if (e.key === "ArrowRight") ctl.next();
    else if (e.key === "ArrowLeft") ctl.prev();
    else if (k === "t") timerMain();
    else if (k === "f") $("bFull").click();
  });

  // ---------- Loop ----------
  let t = Math.random() * 100, last = performance.now(), lastUI = 0;
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    analyze(now); cycleStep(now);
    t += dt * S.speed * (1 + energy * .8);
    const k = S.cycle ? .008 : .05, tb = hex(S.base), ta = hex(S.acc);
    curBase = curBase.map((v, j) => v + (tb[j] - v) * k); curAcc = curAcc.map((v, j) => v + (ta[j] - v) * k);
    if (gl) {
      gl.uniform2f(U.r, cv.width, cv.height); gl.uniform1f(U.t, t);
      gl.uniform1f(U.amp, energy); gl.uniform1f(U.grain, S.grain);
      gl.uniform3fv(U.base, curBase); gl.uniform3fv(U.acc, curAcc);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    if (now - lastUI > 250) {
      lastUI = now; progress();
      if (T.state === "run") { if (T.end - now <= 0) finish(); else drawTimer(); }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  // Si la pestaña estuvo en segundo plano, revisa el temporizador igual
  setInterval(() => { if (T.state === "run" && T.end - performance.now() <= 0) finish(); }, 1000);
})();
