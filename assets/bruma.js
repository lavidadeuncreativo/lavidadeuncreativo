/* Bruma · lavidadeuncreativo.com/bruma
   Fondo WebGL + widgets: Música, Sonidos, Temporizador, Ambiente y Hora. */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const pad = n => String(n).padStart(2, "0");

  // ---------- Contenido ----------
  const PLAYLISTS = [
    { id: "PLC3wJYxTjOlQ", name: "wake and make", colors: ["#fbd5b5", "#ff6a2b"] }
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
  const WIDGETS = ["musica", "sonidos", "timer", "ambiente", "reloj", "calendario", "notas", "respira", "pendientes", "arbol"];
  const mobile = () => matchMedia("(max-width:700px)").matches;
  const setT = (id, v) => { const el = $(id); el.classList.toggle("on", v); el.setAttribute("aria-pressed", v); };

  // ---------- Preferencias guardadas ----------
  const store = {
    get() { try { return JSON.parse(localStorage.getItem("bruma") || "null"); } catch (e) { return null; } },
    set(v) { try { localStorage.setItem("bruma", JSON.stringify(v)); } catch (e) {} }
  };
  const DEF = { base: TONES[0][1], acc: TONES[0][2], tone: 0, cycle: false, speed: 1, grain: .05, react: true,
    ambVol: .6, fade: true, big: true, tMin: 25, pos: {}, size: {}, lock: false, phrase: "", style: "bruma", video: false,
    notes: [], bare: false,
    open: { musica: true, sonidos: false, timer: true, ambiente: false, reloj: true, calendario: true, notas: true, respira: false, pendientes: true, arbol: false },
    order: ["musica", "timer", "pendientes", "reloj", "calendario", "notas", "arbol", "sonidos", "ambiente", "respira"], focusMin: 0, focusDays: [] };
  const saved = store.get() || {};
  const S = Object.assign({}, DEF, saved, { open: Object.assign({}, DEF.open, saved.open || {}), pos: saved.pos || {}, size: saved.size || {} });
  const save = () => store.set(S);

  // ---------- Fondo (WebGL) ----------
  const cv = $("bg");
  const gl = cv.getContext("webgl", { antialias: false, premultipliedAlpha: false });
  const VS = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  const FS = `precision highp float;
  uniform vec2 r;uniform float t,amp,style,cell;uniform vec3 base,acc;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
  float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
  float field(vec2 fc){
    vec2 uv=fc/r; float a=r.x/r.y;
    vec2 p=uv; p.x*=a;
    float tt=t*.09;
    vec2 q=p+(vec2(fbm(p*1.1+tt),fbm(p*1.1-tt+7.))-.5)*.5;
    float b=0.;
    for(int i=0;i<5;i++){float fi=float(i);
      vec2 c=vec2(a*(.5+.62*sin(tt*(.55+fi*.21)+fi*2.4)),.5+.62*cos(tt*(.43+fi*.27)+fi*1.7));
      float s=(.05+.035*fract(fi*.618))*(1.+amp*.9);
      float d=length(q-c); b+=exp(-d*d/s)*(.75+.25*sin(tt*2.+fi));}
    return b;
  }
  void main(){
    if(style<.5){
      float b=field(gl_FragCoord.xy);
      vec3 soft=mix(base,acc,.22), midc=mix(base,acc,.62), deep=acc*(.92+.08*base);
      vec3 col=mix(base,soft,smoothstep(.02,.32,b));
      col=mix(col,midc,smoothstep(.22,.75,b));
      col=mix(col,deep,smoothstep(.7,1.45,b));
      gl_FragColor=vec4(clamp(col,0.,1.),1.);
      return;
    }
    // Halftone: puntos en una retícula a 45°, su tamaño sale de la misma bruma
    mat2 R=mat2(.7071,.7071,-.7071,.7071);
    vec2 g=(R*gl_FragCoord.xy)/cell;
    vec2 id=floor(g)+.5, f=g-id;
    vec2 center=(id*cell)*R;
    float b=field(center);
    float k=clamp(smoothstep(.0,1.25,b),0.,1.);
    float rad=.06+.62*sqrt(k), aa=1.2/cell;
    float dotm=1.-smoothstep(rad-aa,rad+aa,length(f));
    vec3 ink=mix(mix(base,acc,.7),acc*(.9+.1*base),k);
    gl_FragColor=vec4(clamp(mix(base,ink,dotm),0.,1.),1.);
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
    ["r", "t", "amp", "style", "cell", "base", "acc"].forEach(k => U[k] = gl.getUniformLocation(pr, k));
  }
  // La bruma es suave y se dibuja a menos pixeles; el halftone necesita resolución completa para puntos nítidos
  let scale = .55;
  function resizeGL() {
    if (!gl) return;
    scale = S.style === "halftone" ? Math.min(window.devicePixelRatio || 1, 2) : .55;
    cv.width = Math.round(innerWidth * scale); cv.height = Math.round(innerHeight * scale); gl.viewport(0, 0, cv.width, cv.height);
  }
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
  let yt = null, ytState = -1, ytApi, ytReadyP, pendingPl = null, cueTimer, cueOnly = false;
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
  // play = false: deja la lista puesta y lista para sonar, sin arrancar (así entra Bruma)
  async function selectPlaylist(pl, play = true) {
    audio.pause(); source = "yt"; curPl = pl; pendingPl = pl; cueOnly = !play;
    if (S.lastPl !== pl.id) { S.lastPl = pl.id; save(); }
    Q.items = []; Q.order = []; Q.pos = 0; renderSources(); renderQueue();
    $("title").textContent = pl.name; $("sub").textContent = "Cargando la lista…"; $("art").className = "art yt" + (S.video ? " big" : "");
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
    buildOrder(false);
    if (cueOnly) { cueOnly = false; const it = curItem(); if (it && yt.cueVideoById) yt.cueVideoById(it.id); renderNow(); renderQueue(); $("sub").textContent = "Lista para sonar · dale play"; }
    else playCurrent();
    fetchTitles(pl, ids);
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
    // la incluida también se puede quitar (y regresa con "Restaurar" si la quitas)
    PLAYLISTS.filter(pl => !(S.hidePl || []).includes(pl.id)).forEach(pl => {
      const b = document.createElement("button"); b.className = "pl mine" + (curPl === pl && source === "yt" ? " sel" : "");
      b.innerHTML = `<i style="background:radial-gradient(circle at 30% 30%,${pl.colors[1]},${pl.colors[0]} 78%)"></i><span></span><em class="plx" role="button" aria-label="Quitar playlist">✕</em>`;
      b.querySelector("span").textContent = pl.name; b.style.paddingRight = "28px";
      b.onclick = e => {
        if (e.target.closest(".plx")) { S.hidePl = (S.hidePl || []).concat(pl.id); save(); renderSources(); return; }
        if (curPl === pl && source === "yt") return;
        selectPlaylist(pl);
      };
      el.appendChild(b);
    });
    (S.myPls || []).forEach((pl, k) => {
      const b = document.createElement("button"); b.className = "pl mine" + (curPl && curPl.id === pl.id && source === "yt" ? " sel" : "");
      b.innerHTML = `<i style="background:radial-gradient(circle at 30% 30%,${BLOCK_COLORS[k % BLOCK_COLORS.length]},#1c1712 78%)"></i><span></span><em class="ple" role="button" aria-label="Cambiar nombre">✎</em><em class="plx" role="button" aria-label="Quitar playlist">✕</em>`;
      b.querySelector("span").textContent = pl.name; b.title = "Doble clic para cambiarle el nombre";
      b.onclick = e => {
        if (e.target.closest(".plx")) { S.myPls.splice(k, 1); save(); renderSources(); return; }
        if (e.target.closest(".ple")) { renamePl(b); return; }
        if (e.target.closest("input")) return;
        if (curPl && curPl.id === pl.id && source === "yt") return; // ya está sonando
        selectPlaylist(pl);
      };
      b.dataset.k = k;
      el.appendChild(b);
    });
    if ((S.hidePl || []).length) { const r = document.createElement("button"); r.className = "pl"; r.innerHTML = "<span>Restaurar wake and make</span>"; r.onclick = () => { S.hidePl = []; save(); renderSources(); }; el.appendChild(r); }
    const add = document.createElement("button"); add.className = "pl"; add.innerHTML = "<span>+ Tu playlist</span>";
    add.onclick = () => { $("plAdd").classList.toggle("on"); if ($("plAdd").classList.contains("on")) $("plUrl").focus(); };
    el.appendChild(add);
    const f = document.createElement("button"); f.className = "pl" + (source === "file" ? " sel" : "");
    f.innerHTML = `<span>${files.length ? "Tus canciones" : "+ Tus canciones"}</span>`;
    f.onclick = () => files.length && source !== "file" ? useFiles(true) : fileIn.click(); el.appendChild(f);
  }
  // Cambiar el nombre de tu playlist: doble clic sobre ella
  $("pls").addEventListener("dblclick", e => {
    const b = e.target.closest(".pl.mine"); if (!b || e.target.closest(".plx,.ple,input")) return;
    e.preventDefault(); renamePl(b);
  });
  function renamePl(b) {
    const pl = S.myPls[+b.dataset.k]; if (!pl || b.querySelector("input")) return;
    const sp = b.querySelector("span"), inp = document.createElement("input");
    inp.className = "plren"; inp.value = pl.name; inp.maxLength = 28; sp.replaceWith(inp); inp.focus(); inp.select();
    let fin = false; const done = () => { if (fin) return; fin = true; pl.name = inp.value.trim() || pl.name; save(); renderSources(); if (curPl === pl) renderNow(); };
    inp.onblur = done; inp.onkeydown = ev => { ev.stopPropagation(); if (ev.key === "Enter") done(); if (ev.key === "Escape") { inp.value = pl.name; done(); } };
    inp.onclick = ev => ev.stopPropagation();
  }
  // Pegar el link de una playlist de YouTube o YouTube Music (se guarda solo en este navegador)
  function addMyPlaylist() {
    const raw = $("plUrl").value.trim(); let id = null;
    try { id = new URL(raw).searchParams.get("list"); } catch (e) { if (/^[\w-]{10,64}$/.test(raw)) id = raw; }
    if (!id || !/^[\w-]{10,64}$/.test(id)) { $("plMsg").textContent = "Ese link no tiene una playlist. Copia el link de la playlist (trae list=…)."; return; }
    S.myPls = S.myPls || [];
    if (!S.myPls.some(p => p.id === id) && !PLAYLISTS.some(p => p.id === id)) S.myPls.push({ id, name: ($("plName").value.trim() || "Mi playlist " + (S.myPls.length + 1)).slice(0, 28) });
    save(); $("plUrl").value = ""; $("plName").value = ""; $("plMsg").textContent = ""; $("plAdd").classList.remove("on");
    renderSources(); selectPlaylist(S.myPls.find(p => p.id === id) || PLAYLISTS.find(p => p.id === id));
  }
  $("plGo").onclick = addMyPlaylist;
  $("plUrl").onkeydown = e => { if (e.key === "Enter") addMyPlaylist(); };
  $("plName").onkeydown = e => { if (e.key === "Enter") addMyPlaylist(); };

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
  // Video: mini por defecto (200 x 200, lo más chico que YouTube permite) o grande
  function setVideo(v) { S.video = v; save(); $("art").classList.toggle("big", v); setT("bVid", v); }
  $("bVid").onclick = () => setVideo(!S.video);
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
      btn.onclick = () => { S.tone = i; S.base = b; S.acc = a; cycleT = performance.now(); syncColors(900); };
      el.appendChild(btn);
    });
  }
  let colFrom = null, colT0 = 0, colDur = 900;
  function syncColors(dur) {
    colFrom = { b: curBase.slice(), a: curAcc.slice() }; colT0 = performance.now(); colDur = dur || 600;
    renderTones();
    $("cBase").value = S.base; $("cAcc").value = S.acc;
    $("dBase").style.background = S.base; $("dAcc").style.background = S.acc;
    document.documentElement.style.setProperty("--base", S.base);
    document.documentElement.style.setProperty("--acc", S.acc);
    document.body.classList.toggle("light", lum(S.base) > .5);
    const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = S.base;
    if (typeof renderTree === "function" && $("treeArt")) try { renderTree(); } catch (e) {}
    save();
  }
  $("cBase").oninput = e => { S.base = e.target.value; syncColors(); };
  $("cAcc").oninput = e => { S.acc = e.target.value; syncColors(); };
  // Marco y fondo de los widgets: visibles o transparentes
  function setBare(v) { S.bare = v; save(); document.body.classList.toggle("bare", v); setT("bareT", !v); }
  $("bareT").onclick = () => setBare(!S.bare);
  setBare(!!S.bare);
  // Estilo del fondo
  function setStyle(v) { S.style = v; save(); resizeGL(); document.querySelectorAll("#styleSeg button").forEach(b => b.classList.toggle("sel", b.dataset.s === v)); }
  document.querySelectorAll("#styleSeg button").forEach(b => b.onclick = () => setStyle(b.dataset.s));
  setStyle(S.style);
  // Frase en el centro
  const phraseEl = $("phrase");
  function setPhrase(v) { S.phrase = v.slice(0, 120); phraseEl.textContent = S.phrase; document.body.classList.toggle("has-phrase", !!S.phrase.trim()); save(); }
  $("phraseIn").value = S.phrase; setPhrase(S.phrase);
  $("phraseIn").oninput = e => setPhrase(e.target.value);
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
  // Auto: cada 25 s pasa al siguiente tono de la misma familia (claro u oscuro), en una transición de 8 s
  function cycleStep(now) {
    if (!S.cycle || now - cycleT < 25000) return;
    cycleT = now;
    const light = lum(S.base) > .5;
    const fam = TONES.map((x, i) => i).filter(i => (lum(TONES[i][1]) > .5) === light);
    const at = fam.indexOf(S.tone);
    S.tone = fam[(at + 1) % fam.length]; S.base = TONES[S.tone][1]; S.acc = TONES[S.tone][2]; syncColors(8000);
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
    $("idleClock").classList.toggle("on", !(S.big && (running || T.state === "done")));
    $("w-timer").classList.toggle("keep", running && !S.big);
    dockLive();
  }
  function timerMain() {
    setTimeout(() => { try { renderTree(); } catch (e) {} });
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
    if (typeof addFocus === "function") addFocus(Math.round(T.total / 60000)); // tu árbol crece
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
    $("idleTime").textContent = $("rTime").textContent;
    $("idleSec").textContent = ":" + pad(d.getSeconds());
    const s = d.toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long" });
    $("rDate").textContent = s.charAt(0).toUpperCase() + s.slice(1);
    $("idleDate").textContent = $("rDate").textContent;
    // mini calendario del mes al lado de la hora
    const key = d.getFullYear() + "-" + d.getMonth() + "-" + d.getDate();
    if (drawClock.k !== key) {
      drawClock.k = key;
      $("idleMonth").textContent = MESES[d.getMonth()] + " " + d.getFullYear();
      const g = $("idleCal"), off = (new Date(d.getFullYear(), d.getMonth(), 1).getDay() + 6) % 7, days = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      let html = ["L", "M", "M", "J", "V", "S", "D"].map(x => `<span class="dw">${x}</span>`).join("") + "<span></span>".repeat(off);
      for (let i = 1; i <= days; i++) html += `<span${i === d.getDate() ? ' class="td"' : ""}>${i}</span>`;
      g.innerHTML = html;
    }
  }
  setInterval(drawClock, 1000);

  // ---------- Calendario ----------
  const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
  let calY, calM, calSel = null;
  const dKey = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
  function calToday() { const d = new Date(); calY = d.getFullYear(); calM = d.getMonth(); renderCal(); }
  function renderCal() {
    const now = new Date(), first = new Date(calY, calM, 1), days = new Date(calY, calM + 1, 0).getDate();
    const off = (first.getDay() + 6) % 7; // semana empieza en lunes
    $("calTitle").textContent = `${MESES[calM]} ${calY}`;
    const g = $("calGrid"); g.innerHTML = "";
    ["L", "M", "M", "J", "V", "S", "D"].forEach(d => { const s = document.createElement("span"); s.className = "dow"; s.textContent = d; g.appendChild(s); });
    for (let i = 0; i < off; i++) g.appendChild(document.createElement("span"));
    for (let d = 1; d <= days; d++) {
      const s = document.createElement("span"); s.textContent = d; s.dataset.k = dKey(calY, calM, d);
      const cls = [];
      if (d === now.getDate() && calM === now.getMonth() && calY === now.getFullYear()) cls.push("today");
      if ((S.todos || []).some(t => t.d === s.dataset.k && !t.done)) cls.push("has");
      if (calSel === s.dataset.k) cls.push("sel");
      s.className = cls.join(" "); s.title = "Agregar un pendiente a este día";
      g.appendChild(s);
    }
    const left = Math.ceil((new Date(now.getFullYear(), 11, 31) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
    $("calFoot").textContent = left > 0 ? `Faltan ${left} días para que termine el año · toca un día para agendar` : "Último día del año ✦";
    renderCalDay();
  }
  // Panel del día elegido: ves sus pendientes y agregas nuevos (aparecen en "Pendientes de hoy" ese día)
  const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
  function renderCalDay() {
    const box = $("calDay"); box.hidden = !calSel; $("calFoot").hidden = !!calSel;
    if (!calSel) return;
    const [y, m, d] = calSel.split("-").map(Number), past = calSel < today();
    $("cdTitle").textContent = calSel === today() ? "Hoy" : `${DIAS[new Date(y, m - 1, d).getDay()]} ${d} de ${MESES[m - 1].toLowerCase()}`;
    const list = $("cdList"); list.innerHTML = "";
    const items = (S.todos || []).map((t, i) => [t, i]).filter(([t]) => t.d === calSel).sort((a, b) => a[0].start - b[0].start);
    if (!items.length) list.innerHTML = `<li class="cd-empty">${past ? "No agendaste nada ese día." : "Nada agendado todavía."}</li>`;
    items.forEach(([t, i]) => {
      const li = document.createElement("li"); if (t.done) li.className = "done";
      li.innerHTML = `<i style="background:${BLOCK_COLORS[t.c || 0]}"></i><time>${fmtM(t.start)}</time><span></span><button class="cd-x" aria-label="Quitar">✕</button>`;
      li.querySelector("span").textContent = t.t;
      li.querySelector("button").onclick = () => { S.todos.splice(i, 1); save(); renderTodos(); renderCal(); };
      list.appendChild(li);
    });
    $("cdForm").hidden = past;
    const sel = $("cdTime"), keep = sel.value;
    if (!sel.options.length) for (let mm = H0 * 60; mm < H1 * 60; mm += 30) sel.add(new Option(fmtM(mm), mm));
    if (!keep || box.dataset.k !== calSel) {
      // el primer hueco libre: hoy desde ahorita, otros días desde las 9:00
      let st = calSel === today() ? Math.max(H0 * 60, Math.ceil((nowM() + 1) / 30) * 30) : 9 * 60;
      while (items.some(([t]) => st < t.start + t.dur && st + 30 > t.start) && st < H1 * 60 - 30) st += 30;
      sel.value = String(Math.min(st, H1 * 60 - 30));
    }
    box.dataset.k = calSel;
  }
  function calAdd() {
    const v = $("cdText").value.trim(); if (!v || !calSel) return;
    S.todos.push({ t: v.slice(0, 80), start: +$("cdTime").value, dur: 30, p: 2, done: false, c: nextColor(calSel), d: calSel });
    $("cdText").value = ""; $("cdTime").value = "";
    save(); renderTodos(); renderCal(); $("cdText").focus();
  }
  $("calGrid").onclick = e => {
    const c = e.target.closest("span[data-k]"); if (!c) return;
    calSel = calSel === c.dataset.k ? null : c.dataset.k; renderCal();
    if (calSel && calSel >= today()) setTimeout(() => $("cdText").focus(), 60);
  };
  $("cdClose").onclick = () => { calSel = null; renderCal(); };
  $("cdAdd").onclick = calAdd;
  $("cdText").onkeydown = e => { e.stopPropagation(); if (e.key === "Enter") calAdd(); if (e.key === "Escape") { calSel = null; renderCal(); } };
  $("calPrev").onclick = () => { calM--; if (calM < 0) { calM = 11; calY--; } renderCal(); };
  $("calNext").onclick = () => { calM++; if (calM > 11) { calM = 0; calY++; } renderCal(); };
  $("calTitle").onclick = calToday;
  calY = new Date().getFullYear(); calM = new Date().getMonth(); drawClock();

  // ---------- Notas (post-its) ----------
  const NOTE_COLORS = ["#fffdf8", "#f5eee1", "#ece2d0"]; // blanco, beige y arena
  function renderNotes() {
    const el = $("notesGrid"); el.innerHTML = "";
    S.notes.forEach((n, i) => {
      const d = document.createElement("div"); d.className = "postit"; d.style.background = NOTE_COLORS[n.c % NOTE_COLORS.length];
      d.style.setProperty("--rot", ((i * 37) % 5 - 2) * .6 + "deg");
      const ta = document.createElement("textarea"); ta.value = n.t; ta.maxLength = 280; ta.placeholder = "Escribe aquí…"; ta.setAttribute("aria-label", "Nota " + (i + 1));
      ta.oninput = () => { n.t = ta.value; save(); dockLive(); };
      const col = document.createElement("button"); col.className = "nc"; col.setAttribute("aria-label", "Cambiar color"); col.textContent = "●";
      col.onclick = () => { n.c = (n.c + 1) % NOTE_COLORS.length; save(); renderNotes(); };
      const del = document.createElement("button"); del.className = "nx"; del.setAttribute("aria-label", "Borrar nota"); del.textContent = "✕";
      del.onclick = () => { S.notes.splice(i, 1); save(); renderNotes(); dockLive(); };
      d.append(ta, col, del); el.appendChild(d);
    });
    $("noteAdd").disabled = S.notes.length >= 12;
  }
  $("noteAdd").onclick = () => {
    if (S.notes.length >= 12) return;
    S.notes.push({ t: "", c: S.notes.length % NOTE_COLORS.length }); save(); renderNotes();
    const tas = $("notesGrid").querySelectorAll("textarea"); tas[tas.length - 1].focus();
  };
  renderNotes();

  // ---------- Respira ----------
  // Ejercicios de respiración guiada: el círculo crece al inhalar y se encoge al exhalar
  const BREATH = {
    caja: [["Inhala", 4, 1], ["Sostén", 4, 1], ["Exhala", 4, 0], ["Sostén", 4, 0]],
    calma: [["Inhala", 4, 1], ["Sostén", 7, 1], ["Exhala", 8, 0]],
    simple: [["Inhala", 5, 1], ["Exhala", 5, 0]]
  };
  let br = { on: false, pat: "caja", step: 0, t0: 0, rounds: 0 };
  function brDraw(now) {
    const orb = $("brOrb");
    if (!br.on) return;
    const seq = BREATH[br.pat], [label, secs, full] = seq[br.step];
    const el = (now - br.t0) / 1000;
    if (el >= secs) { br.step = (br.step + 1) % seq.length; if (br.step === 0) br.rounds++; br.t0 = now; return brDraw(now); }
    const prev = seq[(br.step - 1 + seq.length) % seq.length][2];
    const x = el / secs, e = .5 - Math.cos(Math.PI * x) / 2;
    const v = full === prev ? full : prev + (full - prev) * e;
    orb.style.transform = `scale(${.45 + .55 * v})`;
    $("brLabel").textContent = label; $("brCount").textContent = Math.ceil(secs - el);
    $("brRounds").textContent = br.rounds ? `${br.rounds} ${br.rounds === 1 ? "vuelta" : "vueltas"}` : "";
  }
  function brSet(on) {
    br.on = on; br.step = 0; br.t0 = performance.now(); br.rounds = 0;
    $("brGo").textContent = on ? "Detener" : "Empezar";
    if (!on) { $("brOrb").style.transform = "scale(.45)"; $("brLabel").textContent = "Respira"; $("brCount").textContent = ""; $("brRounds").textContent = ""; }
    $("w-respira").classList.toggle("keep", on);
  }
  $("brGo").onclick = () => brSet(!br.on);
  document.querySelectorAll("#brSeg button").forEach(b => b.onclick = () => {
    br.pat = b.dataset.p; document.querySelectorAll("#brSeg button").forEach(x => x.classList.toggle("sel", x === b)); if (br.on) brSet(true);
  });
  brSet(false);

  // ---------- Pendientes de hoy: agenda por horas ----------
  // Toca un espacio vacío para crear un bloque. Arrástralo para moverlo, estira su borde de abajo
  // para cambiar la duración, doble clic para editar el texto. Todo se ajusta en pasos de 15 minutos.
  const PRIO = [["Alta", "#ef4444"], ["Media", "#f59e0b"], ["Baja", "#9ca3af"]];
  // Cada bloque nuevo toma un color distinto en automático (el menos usado del día)
  const BLOCK_COLORS = ["#ff6a2b", "#7b5cff", "#12a874", "#2b8cff", "#ff4f8b", "#e0a100", "#0ea5a5", "#b5552d"];
  function nextColor(k) {
    const day = (S.todos || []).filter(t => t.d === (k || today()));
    const used = BLOCK_COLORS.map((_, i) => day.filter(t => t.c === i).length);
    const last = day.length ? day[day.length - 1].c : -1;
    let best = 0;
    used.forEach((n, i) => { if (i !== last && (n < used[best] || best === last)) best = i; });
    return best;
  }
  const H0 = 6, H1 = 24, PX = 64, STEP = 15;
  const toMin = s => { if (!s) return null; const [h, m] = s.split(":").map(Number); return h * 60 + m; };
  const fmtM = m => `${Math.floor(m / 60)}:${pad(m % 60)}`;
  const snap = m => Math.round(m / STEP) * STEP;
  const nowM = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const todays = () => S.todos.filter(t => t.d === today());
  // pasa los pendientes de la versión anterior a bloques (y quita los ejemplos que puse yo)
  (function migrate() {
    const EX = ["Bloque de enfoque|10:00", "Comer sin pantalla|14:30"];
    let next = Math.max(H0 * 60, snap(nowM() + 15));
    S.todos = (Array.isArray(S.todos) ? S.todos : []).filter(t => !EX.includes(t.t + "|" + t.time)).map(t => {
      if (t.start != null) return t;
      let start = toMin(t.time); if (start == null) { start = next; next += 30; }
      return { t: t.t, start: Math.max(H0 * 60, Math.min(H1 * 60 - 30, start)), dur: 30, p: t.p == null ? 1 : t.p, done: !!t.done };
    });
    S.todos.forEach((t, i) => { if (t.c == null) t.c = i % BLOCK_COLORS.length; if (!t.d) t.d = today(); });
    // cada día empieza limpio; se guardan los últimos 14 días por si acaso
    const cut = new Date(Date.now() - 14 * 864e5); const cutK = `${cut.getFullYear()}-${pad(cut.getMonth() + 1)}-${pad(cut.getDate())}`;
    S.todos = S.todos.filter(t => t.d >= cutK);
    S.notes = (S.notes || []).filter(n => n.t !== "Toma agua 💧");
    save(); renderNotes();
  })();
  let nextC = null, editIdx = -1, scrolled = false;
  function layoutCols(items) {
    // bloques que se cruzan en el tiempo se reparten el ancho
    const sorted = items.slice().sort((a, b) => a.t.start - b.t.start || b.t.dur - a.t.dur);
    let cluster = [], end = -1; const out = [];
    const flush = () => { const cols = []; cluster.forEach(it => { let c = cols.findIndex(e => e <= it.t.start); if (c < 0) { c = cols.length; cols.push(0); } cols[c] = it.t.start + it.t.dur; it.col = c; }); cluster.forEach(it => { it.ncol = cols.length; out.push(it); }); cluster = []; };
    sorted.forEach(it => { if (it.t.start >= end) { flush(); end = -1; } cluster.push(it); end = Math.max(end, it.t.start + it.t.dur); });
    flush(); return out;
  }
  function renderTodos() {
    if (calY != null) queueMicrotask(renderCal); // los puntitos del calendario siguen a tus pendientes
    const grid = $("dayGrid"); grid.innerHTML = "";
    grid.style.height = (H1 - H0) * PX + "px";
    for (let h = H0; h < H1; h++) {
      const r = document.createElement("div"); r.className = "hr"; r.style.top = (h - H0) * PX + "px";
      r.innerHTML = `<span>${pad(h)}:00</span>`; grid.appendChild(r);
    }
    layoutCols(S.todos.map((t, i) => ({ t, i })).filter(x => x.t.d === today())).forEach(({ t, i, col, ncol }) => {
      const b = document.createElement("div");
      b.className = "blk" + (t.done ? " done" : "") + (t.dur <= 30 ? " short" : "");
      b.style.setProperty("--pc", PRIO[t.p][1]);
      b.style.setProperty("--bc", BLOCK_COLORS[t.c % BLOCK_COLORS.length]);
      b.style.top = (t.start - H0 * 60) / 60 * PX + "px";
      b.style.height = Math.max(STEP, t.dur) / 60 * PX - 2 + "px";
      b.style.left = `calc(${col / ncol * 100}% + 1px)`; b.style.width = `calc(${100 / ncol}% - 3px)`;
      b.innerHTML = `<button class="bpd" aria-label="Cambiar color"></button><button class="bpr p${t.p}" aria-label="Prioridad">${["!!", "!", "!"][t.p]}</button><div class="bm"><b class="bt"></b><span class="br">${fmtM(t.start)} – ${fmtM(t.start + t.dur)}</span></div>
        <button class="bck" aria-label="Marcar como hecho"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button>
        <button class="bx" aria-label="Borrar">✕</button><i class="bh" title="Estira para cambiar la duración"></i>`;
      b.querySelector(".bt").textContent = t.t || "Sin título";
      b.querySelector(".bpd").title = "Toca para cambiar el color";
      b.querySelector(".bpd").onclick = e => { e.stopPropagation(); t.c = (t.c + 1) % BLOCK_COLORS.length; save(); renderTodos(); };
      b.querySelector(".bpr").title = "Prioridad " + PRIO[t.p][0].toLowerCase() + " · toca para cambiar";
      b.querySelector(".bpr").onclick = e => { e.stopPropagation(); t.p = (t.p + 2) % 3; save(); renderTodos(); }; // baja → media → alta
      b.querySelector(".bck").onclick = e => { e.stopPropagation(); t.done = !t.done; save(); renderTodos(); };
      b.querySelector(".bx").onclick = e => { e.stopPropagation(); S.todos.splice(i, 1); save(); renderTodos(); };
      b.ondblclick = e => { if (!e.target.closest("button")) editBlock(i); };
      // mover
      b.addEventListener("pointerdown", e => {
        if (e.target.closest("button,input,.bh")) return;
        e.stopPropagation(); const y0 = e.clientY, s0 = t.start; let moved = false;
        b.setPointerCapture(e.pointerId);
        const mv = ev => { const dy = ev.clientY - y0; if (Math.abs(dy) > 4) moved = true; if (!moved) return;
          t.start = Math.max(H0 * 60, Math.min(H1 * 60 - t.dur, snap(s0 + dy / Z / PX * 60)));
          b.style.top = (t.start - H0 * 60) / 60 * PX + "px"; b.querySelector(".br").textContent = `${fmtM(t.start)} – ${fmtM(t.start + t.dur)}`; b.classList.add("moving"); };
        const up = () => { b.removeEventListener("pointermove", mv); b.removeEventListener("pointerup", up); if (moved) { save(); renderTodos(); } };
        b.addEventListener("pointermove", mv); b.addEventListener("pointerup", up);
      });
      // estirar o acortar
      b.querySelector(".bh").addEventListener("pointerdown", e => {
        e.stopPropagation(); e.preventDefault(); const y0 = e.clientY, d0 = t.dur, hd = e.currentTarget; hd.setPointerCapture(e.pointerId);
        const mv = ev => { t.dur = Math.max(STEP, Math.min(H1 * 60 - t.start, snap(d0 + (ev.clientY - y0) / Z / PX * 60)));
          b.style.height = t.dur / 60 * PX - 2 + "px"; b.querySelector(".br").textContent = `${fmtM(t.start)} – ${fmtM(t.start + t.dur)}`; b.classList.toggle("short", t.dur <= 30); };
        const up = () => { hd.removeEventListener("pointermove", mv); hd.removeEventListener("pointerup", up); save(); renderTodos(); };
        hd.addEventListener("pointermove", mv); hd.addEventListener("pointerup", up);
      });
      grid.appendChild(b);
    });
    const line = document.createElement("div"); line.className = "nowl"; line.id = "nowLine"; grid.appendChild(line); placeNow();
    if (!scrolled) { scrolled = true; requestAnimationFrame(() => { $("dayScroll").scrollTop = Math.max(0, (nowM() / 60 - H0 - 1) * PX); }); }
    const pend = todays().filter(t => !t.done).length;
    $("todoFoot").textContent = todays().length ? `${pend} ${pend === 1 ? "pendiente" : "pendientes"} · doble clic para editar` : "Doble clic en una hora para crear un bloque";
    $("todoClear").style.display = todays().some(t => t.done) ? "" : "none";
    if (editIdx >= 0) { const k = editIdx; editIdx = -1; editBlock(k); }
    if (typeof showNextColor === "function") showNextColor();
    try { dockLive(); } catch (e) {}
  }
  function placeNow() {
    const l = $("nowLine"); if (!l) return; const m = nowM();
    l.style.display = m >= H0 * 60 && m < H1 * 60 ? "" : "none";
    l.style.top = (m - H0 * 60) / 60 * PX + "px"; l.dataset.t = fmtM(m);
    // esconde la etiqueta de la hora que quede encimada con la de "ahora"
    $("dayGrid").querySelectorAll(".hr").forEach((r, k) => r.classList.toggle("near", Math.abs(m - (H0 + k) * 60) < 14));
  }
  function editBlock(i) {
    const t = S.todos[i]; if (!t) return;
    const blks = [...$("dayGrid").querySelectorAll(".blk")];
    const b = blks.find(x => x.style.top === (t.start - H0 * 60) / 60 * PX + "px" && x.querySelector(".bt").textContent === (t.t || "Sin título")); if (!b) return;
    const bt = b.querySelector(".bt"), inp = document.createElement("input");
    inp.className = "bti"; inp.value = t.t; inp.maxLength = 120; inp.placeholder = "¿Qué vas a hacer?";
    bt.replaceWith(inp); setTimeout(() => inp.focus(), 0);
    let fin = false; const commit = () => { if (fin) return; fin = true; t.t = inp.value.trim(); if (!t.t) S.todos.splice(S.todos.indexOf(t), 1); save(); renderTodos(); };
    inp.onblur = commit; inp.onkeydown = e => { if (e.key === "Enter") commit(); if (e.key === "Escape") { inp.value = t.t; commit(); } };
    inp.onpointerdown = e => e.stopPropagation();
  }
  function createAt(start, title) {
    const st = Math.max(H0 * 60, Math.min(H1 * 60 - 30, start));
    S.todos.push({ t: title || "", start: st, dur: 30, p: 2, done: false, c: nextC == null ? nextColor() : nextC, d: today() });
    nextC = null;
    if (!title) editIdx = S.todos.length - 1;
    save(); renderTodos();
  }
  $("dayGrid").addEventListener("dblclick", e => {
    if (e.target.closest(".blk")) return;
    e.preventDefault(); getSelection && getSelection().removeAllRanges();
    const r = $("dayGrid").getBoundingClientRect();
    createAt(H0 * 60 + Math.floor((e.clientY - r.top) / Z / PX * 60 / STEP) * STEP);
  });
  // el punto de arriba muestra el color que tendrá el siguiente bloque; tócalo para elegir otro
  function showNextColor() { const c = nextC == null ? nextColor() : nextC; $("todoPrio").style.setProperty("--pc", BLOCK_COLORS[c]); $("todoPrio").title = "Color del siguiente pendiente · toca para cambiarlo"; }
  $("todoPrio").onclick = () => { nextC = ((nextC == null ? nextColor() : nextC) + 1) % BLOCK_COLORS.length; showNextColor(); };
  function addTodo() {
    const v = $("todoText").value.trim(); if (!v) return;
    // va al siguiente hueco libre de 30 minutos a partir de ahora
    let st = Math.max(H0 * 60, Math.ceil((nowM() + 1) / STEP) * STEP);
    const busy = m => todays().some(t => !t.done && m < t.start + t.dur && m + 30 > t.start);
    while (busy(st) && st < H1 * 60 - 30) st += STEP;
    createAt(st, v); $("todoText").value = "";
  }
  $("todoAdd").onclick = addTodo;
  $("todoText").onkeydown = e => { if (e.key === "Enter") addTodo(); };
  $("todoClear").onclick = () => { S.todos = S.todos.filter(t => !(t.done && t.d === today())); save(); renderTodos(); };
  renderCal();
  let dayK = today();
  setInterval(() => { placeNow(); if (today() !== dayK) { dayK = today(); scrolled = false; renderTodos(); } }, 30000);

  // ---------- Tu árbol: crece con cada sesión del temporizador que terminas ----------
  const STAGES = [[0, "Semilla"], [25, "Brote"], [75, "Plantita"], [150, "Arbolito"], [300, "Árbol"], [600, "Árbol frondoso"], [1000, "Árbol con frutos"]];
  function stageOf(m) { let k = 0; STAGES.forEach((s, i) => { if (m >= s[0]) k = i; }); return k; }
  function streak() {
    const days = new Set(S.focusDays || []); let n = 0; const d = new Date();
    const key = x => `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
    if (!days.has(key(d))) d.setDate(d.getDate() - 1); // la racha sigue viva si ayer sí enfocaste
    while (days.has(key(d))) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function treeSVG(m) {
    const k = stageOf(m), next = STAGES[k + 1], from = STAGES[k][0];
    const g = next ? Math.min(1, (m - from) / (next[0] - from)) : 1, t = Math.min(1, (k + g) / 6); // 0 a 1, crecimiento total
    const acc = S.acc, leaf2 = "color-mix(in srgb," + acc + " 55%, #9be37a)", leaf3 = "color-mix(in srgb," + acc + " 30%, #2f8f4e)";
    const H = 18 + t * 88, trunkW = 3 + t * 9, top = 150 - H;
    let svg = `<svg viewBox="0 0 200 170" aria-hidden="true"><ellipse cx="100" cy="152" rx="${40 + t * 30}" ry="7" fill="var(--soft)"/>`;
    if (k === 0) {
      svg += `<ellipse cx="100" cy="146" rx="9" ry="6" fill="#8a5a36"/><path d="M100 141c0-6 3-9 7-10" style="stroke:${leaf3}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    } else {
      svg += `<path d="M${100 - trunkW / 2} 150 Q${100 - trunkW / 3} ${150 - H / 2} ${100 - trunkW / 5} ${top + 6} L${100 + trunkW / 5} ${top + 6} Q${100 + trunkW / 3} ${150 - H / 2} ${100 + trunkW / 2} 150Z" fill="#8a5a36"/>`;
      if (k >= 3) svg += `<path d="M100 ${150 - H * .5} q-18 -10 -26 -24M100 ${150 - H * .62} q16 -8 24 -22" stroke="#8a5a36" stroke-width="${2 + t * 3}" fill="none" stroke-linecap="round"/>`;
      const r = 8 + t * 34, cy = top + 4;
      const blobs = k === 1 ? [[0, 0, .55]] : k === 2 ? [[-6, 2, .6], [7, -2, .62]] : [[-r * .7, r * .25, .72], [r * .7, r * .25, .72], [0, -r * .35, .85], [-r * .35, -r * .15, .7], [r * .4, -r * .1, .7], [0, r * .35, .65]];
      svg += `<g class="sway" style="transform-origin:100px ${cy + r}px">`;
      blobs.forEach(([dx, dy, s], i) => { svg += `<circle cx="${100 + dx}" cy="${cy + dy}" r="${r * s}" style="fill:${[acc, leaf2, leaf3][i % 3]}" opacity=".92"/>`; });
      if (k === 6) [[-r * .5, r * .1], [r * .45, 0], [0, -r * .4], [r * .1, r * .35], [-r * .2, -r * .1]].forEach(([dx, dy]) => { svg += `<circle cx="${100 + dx}" cy="${cy + dy}" r="4" fill="#e23b3b"/>`; });
      svg += `</g>`;
    }
    return svg + `</svg>`;
  }
  function renderTree(grew) {
    const m = Math.round(S.focusMin || 0), k = stageOf(m), next = STAGES[k + 1];
    $("treeArt").innerHTML = treeSVG(m);
    $("treeName").textContent = STAGES[k][1];
    const st = streak();
    $("treeMin").textContent = `${m} min de enfoque` + (st ? ` · 🔥 ${st} ${st === 1 ? "día" : "días"} seguidos` : "");
    $("treeNext").textContent = !m ? "Cada sesión que terminas en el Temporizador lo riega: 1 minuto de enfoque es 1 gota. Planta la semilla con tu primera sesión."
      : next ? `Cada sesión que terminas lo hace crecer. Faltan ${next[0] - m} min para que sea ${next[1].toLowerCase()}.` : "Llegaste a la última etapa ✦ Sigue regándolo para mantener tu racha.";
    $("treeGo").textContent = T.state === "run" ? "Lo estás regando ahorita 💧" : "Regarlo: empezar una sesión";
    $("treeBar").style.width = (next ? (m - STAGES[k][0]) / (next[0] - STAGES[k][0]) * 100 : 100) + "%";

    if (grew) { const w = $("w-arbol"); w.classList.remove("grew"); void w.offsetWidth; w.classList.add("grew"); }
  }
  function addFocus(min) {
    const before = stageOf(S.focusMin || 0);
    S.focusMin = (S.focusMin || 0) + min;
    const d = today(); S.focusDays = (S.focusDays || []).filter(x => x !== d).concat(d).slice(-120);
    save(); renderTree(stageOf(S.focusMin) > before);
    if (stageOf(S.focusMin) > before) { $("treeName").textContent = STAGES[stageOf(S.focusMin)][1] + " ✦"; }
  }
  $("treeGo").onclick = () => {
    if (!S.open.timer) showWidget("timer", true);
    if (T.state !== "run") timerMain();
    renderTree();
  };
  renderTree();

  // ---------- Widgets: grid de columnas (tipo iOS) ----------
  // La pantalla se divide en columnas iguales. Cada widget ocupa 1 o más columnas de ancho
  // y se acomodan en orden, cada uno en la columna más alta disponible (masonry).
  // Separación fija de 16 px entre widgets y con las orillas.
  const W = id => $("w-" + id);
  const GAP = 16, TOP = 72, SIDE = 24, COLMIN = 290;
  // Si con todo abierto no cabe, la capa de widgets se escala un poco (hasta 75%) para que entre completa
  let Z = 1;
  const VW = () => innerWidth / Z, VH = () => innerHeight / Z;
  function setZ(z) { Z = z; $("deck").style.zoom = z === 1 ? "" : String(z); }
  const SPAN = { musica: 1, sonidos: 1, timer: 1, ambiente: 1, reloj: 1, calendario: 1, notas: 1, respira: 1, pendientes: 2, arbol: 1 };
  // lo más ancho que puede ser cada widget (en columnas), para que no se coma la pantalla
  const MAXSPAN = { musica: 2, sonidos: 2, timer: 2, ambiente: 2, reloj: 2, calendario: 2, notas: 3, respira: 2, pendientes: 3, arbol: 2 };
  Object.keys(S.size).forEach(k => { if (!S.size[k] || S.size[k].span === undefined) delete S.size[k]; }); // tamaños de la versión anterior
  if (!Array.isArray(S.order)) S.order = WIDGETS.slice();
  WIDGETS.forEach(id => { if (!S.order.includes(id)) S.order.push(id); });
  S.order = S.order.filter(id => WIDGETS.includes(id));
  let zTop = 10, cols = 1, colW = 300;
  function measureGrid() {
    const avail = innerWidth - SIDE * 2;
    cols = Math.max(1, Math.floor((avail + GAP) / (COLMIN + GAP)));
    colW = (avail - (cols - 1) * GAP) / cols;
  }
  // Widgets que, para que todo quepa, se muestran temporalmente a su tamaño normal (tu tamaño se queda guardado)
  let squeeze = new Set();
  const spanOf = id => Math.max(1, Math.min(cols, MAXSPAN[id] || 2, (!squeeze.has(id) && S.size[id] && S.size[id].span) || SPAN[id] || 1));
  let lastOver = 0;
  const widthOf = s => s * colW + (s - 1) * GAP;
  function applySize(id) {
    const el = W(id), z = squeeze.has(id) ? {} : (S.size[id] || {});
    if (mobile()) { el.style.width = ""; el.style.height = ""; el.classList.remove("sized"); return; }
    el.style.width = widthOf(spanOf(id)) + "px";
    if (z.h) { el.style.height = z.h + "px"; el.classList.add("sized"); } else { el.style.height = ""; el.classList.remove("sized"); }
  }
  let arranging = false;
  function measureGridWith(colmin) {
    const avail = VW() - SIDE * 2;
    cols = Math.max(1, Math.floor((avail + GAP) / (colmin + GAP)));
    colW = (avail - (cols - 1) * GAP) / cols;
  }
  // Acomoda con un ancho mínimo de columna. Si un widget no cabe completo abajo, se ajusta al espacio
  // que queda (con scroll adentro). Regresa cuánto se sale de la pantalla (0 = todo cabe).
  function layoutWith(colmin, ids) {
    measureGridWith(colmin);
    // el límite es el borde de arriba del dock, medido en pantalla (no se escala con el zoom)
    const limit = (innerHeight - 92 - (document.body.classList.contains("supon") ? 76 : 0)) / Z, maxH = Math.max(260, limit - TOP);
    ids.forEach(k => { applySize(k); const el = W(k); el.style.maxHeight = maxH + "px";
      const z = squeeze.has(k) ? null : S.size[k];
      if (z && z.h > maxH) el.style.height = maxH + "px"; });
    const heights = new Array(cols).fill(TOP), place = {}; let over = 0;
    ids.forEach(k => {
      const s = spanOf(k); let best = 0, bestTop = Infinity;
      for (let c = 0; c + s <= cols; c++) { const top = Math.max(...heights.slice(c, c + s)); if (top < bestTop - .5) { bestTop = top; best = c; } }
      const el = W(k), room = limit - bestTop; let h = el.offsetHeight;
      if (bestTop + h > limit) { if (room >= Math.max(170, h * .72)) { el.style.maxHeight = room + "px"; h = room; } else over += bestTop + h - limit; }
      place[k] = { c: best, y: bestTop, s };
      for (let c = best; c < best + s; c++) heights[c] = bestTop + h + GAP;
    });
    return { place, heights, over };
  }
  function arrangeAll(animate) {
    if (mobile()) { setZ(1); return; }
    const ids = S.order.filter(k => S.open[k]);
    squeeze = new Set();
    // primero columnas cómodas; luego más angostas; y si aun así no cabe, escala un poco todo
    const tries = [[1, 290], [1, 262], [.9, 262], [.82, 262], [.75, 262], [.68, 250], [.62, 240]];
    let best = null, last = null;
    for (const [z, cm] of tries) {
      setZ(z); const r = layoutWith(cm, ids); r.cm = cm; r.z = z; last = r;
      if (!best || r.over < best.over - 1) best = r;
      if (r.over === 0) break;
    }
    if (best !== last) { setZ(best.z); best = Object.assign(layoutWith(best.cm, ids), { cm: best.cm, z: best.z }); }
    if (best.over > 0 && !document.querySelector(".wd.rsz")) {
      const big = ids.filter(k => S.size[k]).sort((a, b) => W(b).offsetWidth * W(b).offsetHeight - W(a).offsetWidth * W(a).offsetHeight);
      for (const k of big) {
        squeeze.add(k);
        for (const [z, cm] of tries) { setZ(z); const r = layoutWith(cm, ids); r.cm = cm; r.z = z; best = r; if (r.over === 0) break; }
        if (best.over === 0) break;
      }
    }
    lastOver = best.over;
    const { place, heights } = best;
    document.body.classList.toggle("narrow", colW < 290);
    const used = ids.length ? Math.max(...ids.map(k => place[k].c + place[k].s)) : 0;
    const shift = (cols - used) * (colW + GAP) / 2;
    document.body.classList.toggle("zoomed", Z < 1);
    ids.forEach(k => {
      const p = place[k], el = W(k);
      S.pos[k] = { x: SIDE + shift + p.c * (colW + GAP), y: p.y };
      if (animate !== false && !el.classList.contains("drag")) el.classList.add("settle");
      if (!el.classList.contains("drag")) { el.style.left = S.pos[k].x + "px"; el.style.top = S.pos[k].y + "px"; }
      setTimeout(() => el.classList.remove("settle"), 600);
    });
    $("deckPad").style.top = (Math.max(TOP, ...heights) + 96) + "px"; // margen abajo para el dock
    save();
  }
  function showWidget(id, on) {
    if (on && mobile()) WIDGETS.forEach(k => { if (k !== id && S.open[k]) { S.open[k] = false; W(k).classList.remove("show"); } });
    S.open[id] = on;
    const el = W(id);
    if (on) { applySize(id); el.style.zIndex = ++zTop; }
    el.classList.toggle("show", on);
    if (!arranging) arrangeAll();
    document.querySelectorAll(".dock [data-w]").forEach(b => b.classList.toggle("on", !!S.open[b.dataset.w]));
    save();
  }
  function dockLive() {
    const live = { arbol: false, musica: isPlaying(), sonidos: anySound(), timer: T.state === "run" || T.state === "pause", notas: S.notes.some(n => n.t.trim()), pendientes: (S.todos || []).some(t => !t.done) };
    document.querySelectorAll(".dock [data-w]").forEach(b => b.classList.toggle("live", !!live[b.dataset.w]));
  }
  document.querySelectorAll(".dock [data-w]").forEach(b => b.onclick = () => showWidget(b.dataset.w, !S.open[b.dataset.w]));
  document.querySelectorAll("[data-close]").forEach(b => b.onclick = () => showWidget(b.dataset.close, false));

  // Mover: arrastra un widget encima de otro para cambiarlos de lugar en el grid
  WIDGETS.forEach(id => {
    const el = W(id), head = el.querySelector(".wd-h");
    el.addEventListener("pointerdown", () => { el.style.zIndex = ++zTop; });
    head.addEventListener("pointerdown", e => {
      if (e.target.closest("button,input") || mobile()) return;
      const p = S.pos[id], x0 = e.clientX, y0 = e.clientY, px0 = p.x, py0 = p.y;
      el.classList.add("drag"); head.setPointerCapture(e.pointerId);
      const move = ev => { el.style.left = (px0 + (ev.clientX - x0) / Z) + "px"; el.style.top = (py0 + (ev.clientY - y0) / Z) + "px"; };
      const up = ev => {
        head.removeEventListener("pointermove", move); head.removeEventListener("pointerup", up); head.removeEventListener("pointercancel", up);
        const px = ev.clientX, py = ev.clientY;
        let target = null, bd = Infinity;
        S.order.filter(k => k !== id && S.open[k]).forEach(k => {
          const r = W(k).getBoundingClientRect(), h = r.height, cx = r.left + r.width / 2, cy = r.top + h / 2;
          const d = Math.hypot(px - cx, py - cy); if (d < bd) { bd = d; target = { k, cx, cy, h }; }
        });
        if (target) {
          const before = py < target.cy - target.h / 4 || (Math.abs(py - target.cy) <= target.h / 4 && px < target.cx);
          S.order.splice(S.order.indexOf(id), 1);
          S.order.splice(S.order.indexOf(target.k) + (before ? 0 : 1), 0, id);
        }
        el.classList.remove("drag"); arrangeAll();
      };
      head.addEventListener("pointermove", move); head.addEventListener("pointerup", up); head.addEventListener("pointercancel", up);
    });
  });

  // Cambiar tamaño: el ancho brinca de columna en columna; el alto es libre. Doble clic: tamaño normal.
  WIDGETS.forEach(id => {
    const el = W(id), hd = document.createElement("i"); hd.className = "rz"; hd.title = "Arrastra para cambiar el tamaño · doble clic para regresar"; el.appendChild(hd);
    hd.addEventListener("dblclick", () => { delete S.size[id]; arrangeAll(); });
    hd.addEventListener("pointerdown", e => {
      if (mobile()) return; e.stopPropagation(); e.preventDefault();
      const w0 = el.offsetWidth, h0 = el.offsetHeight, x0 = e.clientX, y0 = e.clientY;
      el.classList.add("rsz"); hd.setPointerCapture(e.pointerId);
      let z = Object.assign({}, S.size[id] || {});
      const move = ev => {
        const span = Math.max(1, Math.min(cols, Math.round((w0 + (ev.clientX - x0) / Z + GAP) / (colW + GAP))));
        const prev = S.size[id] ? Object.assign({}, S.size[id]) : null, prevZ = Z;
        z.span = span; S.size[id] = Object.assign({}, z, { h: 0 }); applySize(id);
        const nat = el.offsetHeight, want = h0 + (ev.clientY - y0) / Z;
        z.h = want > nat + 8 ? Math.round(want) : 0; // solo crece; si lo achicas, regresa a su alto natural
        S.size[id] = Object.assign({}, z); applySize(id); arrangeAll(false);
        // si con este tamaño algo se saldría de la pantalla (o habría que achicar todo), no lo deja crecer más
        if (lastOver > 0 || Z < prevZ) {
          if (prev) S.size[id] = prev; else delete S.size[id];
          z = Object.assign({}, S.size[id] || {}); applySize(id); arrangeAll(false); el.classList.add("limit"); setTimeout(() => el.classList.remove("limit"), 400);
        }
      };
      const up = () => { el.classList.remove("rsz"); hd.removeEventListener("pointermove", move); hd.removeEventListener("pointerup", up); arrangeAll(); };
      hd.addEventListener("pointermove", move); hd.addEventListener("pointerup", up);
    });
  });

  // en celular, al abrir solo deja el primero que estaba abierto
  if (mobile()) { let first = true; WIDGETS.forEach(id => { if (S.open[id] && !first) S.open[id] = false; if (S.open[id]) first = false; }); }
  renderSounds(); renderSources(); setT("bShuf", S.shuffle); setVideo(S.video); renderTodos();
  arranging = true; WIDGETS.forEach(id => showWidget(id, !!S.open[id])); arranging = false;
  requestAnimationFrame(() => arrangeAll(false));
  // si algo cambia de alto (fuentes, portada, lista), se reacomoda
  if (window.ResizeObserver) { let ro; const obs = new ResizeObserver(() => { clearTimeout(ro); ro = setTimeout(() => { if (!document.querySelector(".wd.rsz,.wd.drag")) arrangeAll(false); }, 120); }); WIDGETS.forEach(id => obs.observe(W(id))); }
  let rzT; addEventListener("resize", () => { resizeGL(); clearTimeout(rzT); rzT = setTimeout(() => arrangeAll(), 200); });

  $("bArrange").onclick = () => { S.order = WIDGETS.slice(); S.size = {}; arrangeAll(); };

  // ---------- Vistas: plantillas listas y las tuyas ----------
  // Una vista guarda qué widgets están abiertos, su orden y tamaño, el tono, el estilo y si llevan marco.
  const TPL = [
    { name: "Enfoque", hint: "Temporizador, pendientes y sonidos", open: ["timer", "pendientes", "sonidos"], tone: 0, style: "bruma" },
    { name: "Estudio", hint: "Temporizador, notas, música y calendario", open: ["timer", "notas", "musica", "calendario"], tone: 3, style: "bruma" },
    { name: "Mi día", hint: "Pendientes, calendario, hora y notas", open: ["pendientes", "calendario", "reloj", "notas"], tone: 4, style: "bruma" },
    { name: "Calma", hint: "Respira, sonidos y hora", open: ["respira", "sonidos", "reloj"], tone: 2, style: "bruma" },
    { name: "Solo fondo", hint: "Nada abierto, puro ambiente", open: [], tone: 8, style: "halftone" }
  ];
  function snapshot(name) {
    return { name, open: WIDGETS.filter(k => S.open[k]), order: S.order.slice(), size: JSON.parse(JSON.stringify(S.size)),
      base: S.base, acc: S.acc, style: S.style, bare: !!S.bare };
  }
  function applyView(v) {
    if (v.tone != null) { S.tone = v.tone; S.base = TONES[v.tone][1]; S.acc = TONES[v.tone][2]; }
    if (v.base) { S.base = v.base; S.acc = v.acc; }
    syncColors(900); setStyle(v.style || "bruma"); setBare(!!v.bare);
    if (v.order) S.order = v.order.filter(k => WIDGETS.includes(k)).concat(WIDGETS.filter(k => !v.order.includes(k)));
    else S.order = v.open.concat(WIDGETS.filter(k => !v.open.includes(k)));
    S.size = v.size ? JSON.parse(JSON.stringify(v.size)) : {};
    arranging = true; WIDGETS.forEach(k => showWidget(k, v.open.includes(k))); arranging = false;
    arrangeAll(); closeViews();
  }
  // Compartir una vista: va en el link (#vista=...), sin servidor. Al abrirlo se agrega a "Tus vistas".
  const b64 = o => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  function cleanView(v) {
    if (!v || typeof v !== "object") return null;
    const hex = x => typeof x === "string" && /^#[0-9a-f]{6}$/i.test(x) ? x : null;
    const open = Array.isArray(v.open) ? v.open.filter(k => WIDGETS.includes(k)) : [];
    const order = Array.isArray(v.order) ? v.order.filter(k => WIDGETS.includes(k)) : null;
    const size = {};
    if (v.size && typeof v.size === "object") WIDGETS.forEach(k => { const z = v.size[k];
      if (z && typeof z === "object") size[k] = { span: Math.max(1, Math.min(4, z.span | 0)) || undefined, h: Math.max(0, Math.min(1400, z.h | 0)) || 0 }; });
    return { name: String(v.name || "Vista compartida").slice(0, 24), open, order, size,
      base: hex(v.base) || "#fbd5b5", acc: hex(v.acc) || "#ff6a2b", style: v.style === "halftone" ? "halftone" : "bruma", bare: !!v.bare };
  }
  function shareView(v, btn) {
    const url = location.origin + "/bruma#vista=" + b64(cleanView(v));
    const ok = () => { btn.textContent = "Link copiado ✓"; setTimeout(renderViews, 1400); };
    (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(ok, () => { window.prompt("Copia este link:", url); });
  }
  try {
    const m = location.hash.match(/^#vista=([\w-]+)$/);
    if (m) {
      const raw = m[1].replace(/-/g, "+").replace(/_/g, "/");
      const v = cleanView(JSON.parse(decodeURIComponent(escape(atob(raw)))));
      history.replaceState(null, "", location.pathname);
      if (v) { S.views = (S.views || []).filter(x => x.name !== v.name); S.views.push(v); if (S.views.length > 8) S.views.shift(); save();
        setTimeout(() => applyView(v), 900); }
    }
  } catch (e) {}
  function renderViews() {
    const el = $("viewList"); el.innerHTML = "";
    const row = (v, mine, k) => {
      const b = document.createElement("div"); b.className = "vrow"; b.tabIndex = 0; b.setAttribute("role", "button");
      const sw = v.tone != null ? TONES[v.tone] : [null, v.base, v.acc];
      b.innerHTML = `<i style="background:radial-gradient(circle at 70% 30%,${sw[2]},${sw[1]} 75%)"></i><span><b></b><small></small></span>` +
        (mine ? `<span class="vact"><em data-a="ren" title="Cambiar nombre">✎</em><em data-a="upd" title="Guardar lo que tienes ahora en esta vista">⟳</em><em data-a="shr" title="Copiar link para compartir">⧉</em><em data-a="del" title="Borrar vista">✕</em></span>` : "");
      b.querySelector("b").textContent = v.name;
      b.querySelector("small").textContent = mine ? `${v.open.length} widgets` : v.hint;
      b.onclick = e => {
        const a = e.target.closest("[data-a]"); if (b.querySelector("input")) return;
        if (!a) return applyView(v);
        const act = a.dataset.a, small = b.querySelector("small");
        if (act === "del") { S.views.splice(k, 1); save(); renderViews(); }
        else if (act === "upd") { S.views[k] = snapshot(v.name); save(); small.textContent = "Actualizada con lo que tienes ahora ✓"; setTimeout(renderViews, 1400); }
        else if (act === "shr") shareView(v, small);
        else if (act === "ren") {
          const inp = document.createElement("input"); inp.type = "text"; inp.maxLength = 24; inp.value = v.name; inp.className = "vren";
          const nb = b.querySelector("b"); nb.replaceWith(inp); inp.focus(); inp.select();
          const done = keep => { if (keep && inp.value.trim()) { S.views[k].name = inp.value.trim().slice(0, 24); save(); } renderViews(); };
          inp.onkeydown = ev => { ev.stopPropagation(); if (ev.key === "Enter") done(true); if (ev.key === "Escape") done(false); };
          inp.onblur = () => done(true);
        }
      };
      b.onkeydown = e => { if (e.key === "Enter" && e.target === b) applyView(v); };
      el.appendChild(b);
    };
    const h1 = document.createElement("p"); h1.className = "vh"; h1.textContent = "Plantillas"; el.appendChild(h1);
    TPL.forEach(v => row(v, false));
    const h2 = document.createElement("p"); h2.className = "vh"; h2.textContent = "Tus vistas"; el.appendChild(h2);
    if (!(S.views || []).length) { const e = document.createElement("p"); e.className = "note"; e.textContent = "Acomoda Bruma como te guste y guárdala aquí."; el.appendChild(e); }
    (S.views || []).forEach((v, k) => row(v, true, k));
  }
  function openViews() { renderViews(); $("views").classList.add("open"); $("bViews").classList.add("on"); $("viewName").value = ""; }
  function closeViews() { $("views").classList.remove("open"); $("bViews").classList.remove("on"); }
  $("bViews").onclick = e => { e.stopPropagation(); $("views").classList.contains("open") ? closeViews() : openViews(); };
  $("viewSave").onclick = () => {
    S.views = S.views || [];
    const name = ($("viewName").value.trim() || "Mi vista " + (S.views.length + 1)).slice(0, 24);
    S.views.push(snapshot(name)); if (S.views.length > 8) S.views.shift(); save(); renderViews(); $("viewName").value = "";
  };
  $("viewName").onkeydown = e => { e.stopPropagation(); if (e.key === "Enter") $("viewSave").click(); };
  document.addEventListener("pointerdown", e => { if (!e.target.closest("#views,#bViews")) closeViews(); });

  // ---------- Recorrido: te explica Bruma la primera vez (y cuando tocas "?") ----------
  const TOUR = [
    { sel: ".dock", t: "Tu dock", d: "Aquí abres y cierras los widgets. El punto de color te avisa cuáles están activos." },
    { sel: "#w-musica", t: "Música", d: "Pon wake and make, pega el link de tu playlist de YouTube o carga tus canciones." },
    { sel: "#w-pendientes", t: "Tu día", d: "Doble clic en una hora para agendar algo. Arrastra el bloque para moverlo y estíralo desde abajo." },
    { sel: "#w-timer", t: "Temporizador", d: "Cada sesión que terminas suma minutos de enfoque y hace crecer tu árbol." },
    { sel: "#w-timer .wd-h", t: "Acomoda a tu gusto", d: "Arrastra un widget desde su título para cambiarlo de lugar. La esquina de abajo a la derecha cambia su tamaño." },
    { sel: "#bViews", t: "Vistas", d: "Plantillas listas como Enfoque o Calma, y las vistas que tú guardes." },
    { sel: "#bHide", t: "Esconder todo", d: "Deja solo el fondo y la hora. Para regresar, da clic en cualquier lado o presiona H." },
    { sel: "#bLock", t: "Modo screensaver", d: "Si dejas de mover el mouse, todo se esconde solo. Con el candado los widgets se quedan fijos." },
    { sel: '[data-w="arbol"]', t: "Tu árbol", d: "Ábrelo para ver cómo va creciendo con tu enfoque. Si un día no enfocas, no se muere: solo se pausa." }
  ];
  let tourI = -1;
  const visible = el => { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el.closest(".wd") || el).opacity !== "0"; };
  function tourShow(i, dir) {
    while (i >= 0 && i < TOUR.length && !visible(document.querySelector(TOUR[i].sel))) i += dir || 1;
    if (i < 0 || i >= TOUR.length) return tourEnd();
    tourI = i; const st = TOUR[i], el = document.querySelector(st.sel), r = el.getBoundingClientRect(), pad = 8;
    const hole = $("tourHole"), card = $("tourCard");
    $("tour").classList.add("on"); document.body.classList.add("touring"); document.body.classList.remove("idle");
    Object.assign(hole.style, { left: r.left - pad + "px", top: r.top - pad + "px", width: r.width + pad * 2 + "px", height: r.height + pad * 2 + "px" });
    $("tourT").textContent = st.t; $("tourD").textContent = st.d; $("tourN").textContent = `${i + 1} de ${TOUR.length}`;
    $("tourNext").textContent = i === TOUR.length - 1 ? "Listo" : "Siguiente"; $("tourBack").style.visibility = i ? "visible" : "hidden";
    const cw = Math.min(320, innerWidth - 24), below = r.bottom + 14 + 170 < innerHeight;
    const right = r.right + 14 + cw < innerWidth && r.height > innerHeight * .45;
    let x, y;
    if (right) { x = r.right + 14; y = Math.max(12, Math.min(innerHeight - 190, r.top)); }
    else { x = Math.max(12, Math.min(innerWidth - cw - 12, r.left + r.width / 2 - cw / 2)); y = below ? r.bottom + 14 : Math.max(12, r.top - 14 - 170); }
    Object.assign(card.style, { left: x + "px", top: y + "px", width: cw + "px" });
  }
  function tourStart() { closeViews(); tourShow(0, 1); }
  function tourEnd() { tourI = -1; $("tour").classList.remove("on"); document.body.classList.remove("touring"); S.toured = true; save(); wake(); }
  $("tourNext").onclick = () => tourShow(tourI + 1, 1);
  $("tourBack").onclick = () => tourShow(tourI - 1, -1);
  $("tourSkip").onclick = tourEnd;
  $("bHelp").onclick = tourStart;
  addEventListener("resize", () => { if (tourI >= 0) tourShow(tourI, 1); });
  addEventListener("keydown", e => { if (tourI < 0) return; if (e.key === "Escape") tourEnd(); if (e.key === "ArrowRight") tourShow(tourI + 1, 1); }, true);
  if (!S.toured && !mobile()) {
    let seen = false; try { seen = !!sessionStorage.getItem("pl-seen-bruma"); } catch (e) {}
    setTimeout(() => { if (!S.toured) tourStart(); }, document.querySelector(".bpre") || !seen ? 3600 : 900);
  }
  $("bFull").onclick = () => { document.fullscreenElement ? document.exitFullscreen() : (document.documentElement.requestFullscreen && document.documentElement.requestFullscreen()); };

  // ---------- Arrastrar canciones ----------
  let dc = 0;
  addEventListener("dragenter", e => { if (!e.dataTransfer || ![...e.dataTransfer.types].includes("Files")) return; e.preventDefault(); dc++; document.body.classList.add("dragging"); });
  addEventListener("dragleave", () => { if (--dc <= 0) { dc = 0; document.body.classList.remove("dragging"); } });
  addEventListener("dragover", e => e.preventDefault());
  addEventListener("drop", e => { e.preventDefault(); dc = 0; document.body.classList.remove("dragging"); if (e.dataTransfer) addFiles(e.dataTransfer.files); });

  // ---------- Modo screensaver ----------
  let idleT, hidden = false, hiddenAt = 0;
  // Esconder todo a mano: solo queda el fondo, la hora y la frase. Mover el mouse no lo regresa; un clic o una tecla sí.
  function hideAll(v) {
    hidden = v; hiddenAt = performance.now(); clearTimeout(idleT);
    document.body.classList.toggle("idle", v); document.body.classList.toggle("hid", v);
    if (!v) wake();
  }
  $("bHide").onclick = e => { e.stopPropagation(); hideAll(true); };
  function wake(e) {
    if (hidden) { if (!e || e.type === "mousemove" || e.type === "wheel" || (e.type === "keydown" && e.key && e.key.toLowerCase() === "h") || performance.now() - hiddenAt < 400) return; hideAll(false); return; }
    document.body.classList.remove("idle"); clearTimeout(idleT);
    if (S.lock) return;
    idleT = setTimeout(() => { if (!document.querySelector(".wd.drag, .wd.rsz") && !document.body.classList.contains("touring") && !document.activeElement.matches("textarea,input[type=text]")) document.body.classList.add("idle"); }, 4000); }
  function setLock(v) {
    S.lock = v; save(); const b = $("bLock"); b.classList.toggle("on", v); b.setAttribute("aria-pressed", v);
    b.querySelector("em").textContent = v ? "Widgets fijos: no se esconden" : "Los widgets se esconden solos";
    b.querySelector("svg").innerHTML = v ? '<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>' : '<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 7.5-2"/>';
    wake();
  }
  $("bLock").onclick = () => setLock(!S.lock);
  setLock(S.lock);
  ["mousemove", "pointerdown", "keydown", "touchstart", "wheel"].forEach(ev => addEventListener(ev, wake, { passive: true }));
  wake();

  // ---------- Tamaño de la hora y el temporizador cuando se esconde todo ----------
  function applyIdleSize() {
    document.body.dataset.isz = S.idleSize || "m";
    $("iszSeg").querySelectorAll("button").forEach(b => b.classList.toggle("sel", b.dataset.z === (S.idleSize || "m")));
  }
  $("iszSeg").onclick = e => {
    const b = e.target.closest("button[data-z]"); if (!b) return;
    S.idleSize = b.dataset.z; save(); applyIdleSize();
    // vista previa: se esconde todo 2.5 s para que veas el tamaño
    if (!hidden) { document.body.classList.add("idle", "preview"); clearTimeout(applyIdleSize.t);
      applyIdleSize.t = setTimeout(() => { document.body.classList.remove("idle", "preview"); wake(); }, 2500); }
  };
  applyIdleSize();

  // ---------- Barra de apoyo (estilo Wikipedia): aparece después de un rato, nunca en tu primera visita ----------
  const COFFEE = ""; // pega aquí tu link de Buy Me a Coffee / Ko-fi / Mercado Pago y aparece el botón del café
  S.visits = (S.visits || 0) + 1; save();
  function supShow() {
    if (document.body.classList.contains("supon") || document.body.classList.contains("touring")) return;
    if (COFFEE) { $("supCoffee").href = COFFEE; $("supCoffee").hidden = false; }
    document.body.classList.add("supon"); arrangeAll(false);
  }
  function supHide(days) {
    document.body.classList.remove("supon"); arrangeAll(false);
    S.supUntil = Date.now() + days * 864e5; save();
  }
  $("supX").onclick = () => supHide(14);
  $("supCoffee").onclick = () => setTimeout(() => supHide(60), 300);
  $("supShare").onclick = async () => {
    const url = "https://lavidadeuncreativo.com/bruma?utm_source=compartir";
    try {
      if (navigator.share) await navigator.share({ title: "Bruma", text: "Un espacio para concentrarte, gratis:", url });
      else { await navigator.clipboard.writeText(url); $("supShare").textContent = "Link copiado ✓"; }
      setTimeout(() => supHide(30), 1200);
    } catch (e) {}
  };
  if (S.visits >= 2 && !(S.supUntil > Date.now()) && !mobile())
    setTimeout(supShow, /[?&]apoyo\b/.test(location.search) ? 1500 : 90000);

  // ---------- Al entrar, tu última playlist (o wake and make) ya está puesta ----------
  setTimeout(() => {
    if (source || mobile()) return;
    const all = PLAYLISTS.filter(p => !(S.hidePl || []).includes(p.id)).concat(S.myPls || []);
    const pl = all.find(p => p.id === S.lastPl) || all[0];
    if (pl) selectPlaylist(pl, false);
  }, 1200);

  // ---------- Teclado ----------
  addEventListener("keydown", e => {
    if (e.target.closest("input,textarea,select,[contenteditable]") || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === "h") { e.preventDefault(); hideAll(!hidden); }
    else if (e.code === "Space" && e.target.tagName !== "BUTTON") { e.preventDefault(); ctl.toggle(); }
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
    if (colFrom) {
      const x = Math.min(1, (now - colT0) / colDur), e = x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
      const tb = hex(S.base), ta = hex(S.acc);
      curBase = colFrom.b.map((v, j) => v + (tb[j] - v) * e); curAcc = colFrom.a.map((v, j) => v + (ta[j] - v) * e);
      if (x >= 1) colFrom = null;
    }
    if (gl) {
      gl.uniform2f(U.r, cv.width, cv.height); gl.uniform1f(U.t, t);
      gl.uniform1f(U.amp, energy); gl.uniform1f(U.style, S.style === "halftone" ? 1 : 0); gl.uniform1f(U.cell, 9 * scale);
      gl.uniform3fv(U.base, curBase); gl.uniform3fv(U.acc, curAcc);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    if (now - lastUI > 250) {
      lastUI = now; progress();
      if (T.state === "run") { if (T.end - now <= 0) finish(); else drawTimer(); }
    }
    brDraw(now);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  // Si la pestaña estuvo en segundo plano, revisa el temporizador igual
  setInterval(() => { if (T.state === "run" && T.end - performance.now() <= 0) finish(); }, 1000);
})();
