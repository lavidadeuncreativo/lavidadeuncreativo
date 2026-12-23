/* RawCast · estudio de grabación en el navegador.
   Todo corre en tu equipo: la cámara, el micrófono y las tomas no se suben a ningún servidor. */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const body = document.body;
function fmt(ms, hours) {
  const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
  const p = n => String(n).padStart(2, '0');
  return hours || h ? `${p(h)}:${p(m)}:${p(x)}` : `${p(m)}:${p(x)}`;
}
function stamp() {
  const d = new Date(), p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}-${p(d.getMinutes())}-${p(d.getSeconds())}`;
}
let toastT = null;
function toast(t, ms = 1800) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), ms); }

/* ---------------- Ajustes ---------------- */
const KEY = 'rawcast-v1', SKEY = 'rawcast-guion';
const EXAMPLE = `## Gancho
Este es un guion de ejemplo. Bórralo y pega el tuyo.
Cada línea que empieza con dos gatos y un espacio se vuelve un bloque.
[pausa, mira a la cámara]

## La idea principal
Escribe frases cortas: se leen mejor y suenan más naturales frente a cámara.
Lo que va entre corchetes sale en gris y no se lee en voz alta.

## Ejemplo o historia
Usa las flechas izquierda y derecha para saltar entre bloques.
Si te equivocas, presiona R y el bloque vuelve a empezar.

## Cierre
Aquí va tu llamado a la acción y tu despedida.`;
const DEF = {
  layout: 'cam', fmt: '169', corner: 'br', pipSize: 26, pipRound: true, follow: true,
  thirds: false, safe: false, sensor: false, mirror: true,
  look: 'natural', lookMix: 100, split: false, exp: 0, con: 0, sat: 0, temp: 0, sharp: 0, prof: '709',
  gain: 100, leveler: false, aProc: false, monitor: false, sysGain: 100,
  prompt: true, fs: 52, speed: 60, pw: 70, ph: 40, pbg: 60, pos: 'top', pFlip: false, pAuto: false,
  blockMode: false, target: 10, wpm: 150,
  q: '10', countIn: true, autoDl: true, keep: true,
  camId: '', micId: 'default', tab: 'img', scenes: [null, null, null]
};
let S = { ...DEF };
let script = EXAMPLE;
try {
  const d = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (d && typeof d === 'object') S = { ...DEF, ...d };
  const g = localStorage.getItem(SKEY); if (typeof g === 'string' && g.trim()) script = g;
} catch (e) { /* sin almacenamiento */ }
if (!Array.isArray(S.scenes) || S.scenes.length !== 3) S.scenes = [null, null, null];
if (S.micId === 'demo') S.micId = 'default';
let saveT = null, saveWarned = false;
function save() {
  clearTimeout(saveT);
  saveT = setTimeout(() => {
    try { localStorage.setItem(KEY, JSON.stringify(S)); localStorage.setItem(SKEY, script); }
    catch (e) { if (!saveWarned) { saveWarned = true; toast('Este navegador no deja guardar tus ajustes'); } }
  }, 250);
}

/* ---------------- Fuentes: cámara, micrófono, pantalla, demo ---------------- */
const camV = $('#camV'), scrV = $('#scrV');
let camStream = null, scrStream = null, demo = null;
const isDemo = () => !!demo;
const STAR = /usb video|capture|cam link|hdmi|elgato|uvc|sony|canon|nikon|fuji|panasonic|lumix|imaging edge|obs virtual/i;

function camMsg(t, bad) {
  $('#camInfo').textContent = t;
  const e = $('#emptyMsg'); e.textContent = t; e.classList.toggle('bad', !!bad);
}
async function camErr(e) {
  const n = e && e.name;
  let st = '';
  try { if (navigator.permissions) st = (await navigator.permissions.query({ name: 'camera' })).state; } catch (x) { /* sin API */ }
  const m = (n === 'NotAllowedError' || n === 'SecurityError')
    ? (/system/i.test((e && e.message) || '') ? 'Tu sistema está bloqueando la cámara para este navegador. Revisa el paso 2 o 3 de abajo.'
      : st === 'denied' ? 'La cámara está bloqueada para esta página. Desbloquéala con el paso 1 de abajo y recarga.'
      : 'El navegador no dio permiso para la cámara. Revisa los pasos de abajo.')
    : ({ NotReadableError: 'Otra app está usando la cámara. Ciérrala y vuelve a intentar.',
      NotFoundError: 'No encontré ninguna cámara. Si usas capturadora, revisa el cable y que la cámara esté encendida.',
      OverconstrainedError: 'Esa cámara no acepta esta configuración. Elige otra en la lista.' })[n] || `No se pudo abrir la cámara (${n || 'error desconocido'}).`;
  camMsg(m, true); showEmpty(true); $('#permHelp').open = true;
}
function showEmpty(on) { $('#empty').hidden = !on; }
function stopCam() { if (camStream) camStream.getTracks().forEach(t => t.stop()); camStream = null; }

async function listDevices() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
  let ds = [];
  try { ds = await navigator.mediaDevices.enumerateDevices(); } catch (e) { return; }
  const vids = ds.filter(d => d.kind === 'videoinput'), mics = ds.filter(d => d.kind === 'audioinput');
  const cs = $('#camSel');
  let h = vids.map((d, i) => { const l = d.label || `Cámara ${i + 1}`; return `<option value="${esc(d.deviceId)}">${STAR.test(l) ? '★ ' : ''}${esc(l)}</option>`; }).join('');
  if (isDemo()) h = '<option value="demo">Cámara de prueba</option>' + h;
  cs.innerHTML = h || '<option value="">Sin cámaras</option>';
  const tr = camStream && camStream.getVideoTracks()[0];
  const cur = isDemo() ? 'demo' : (tr && tr.getSettings().deviceId) || S.camId;
  if ([...cs.options].some(o => o.value === cur)) cs.value = cur;
  const real = mics.filter(d => d.deviceId && d.deviceId !== 'default' && d.deviceId !== 'communications');
  const defL = (mics.find(d => d.deviceId === 'default') || {}).label;
  const ms = $('#micSel');
  ms.innerHTML = '<option value="none">Sin audio</option>' + (isDemo() ? '<option value="demo">Micrófono de prueba</option>' : '') +
    `<option value="default">Predeterminado del sistema${defL ? ` (${esc(defL.replace(/^(Default|Predeterminado)\s*-\s*/i, ''))})` : ''}</option>` +
    real.map((d, i) => { const l = d.label || `Micrófono ${i + 1}`; return `<option value="${esc(d.deviceId)}">${/dji|rode|shure|wireless|usb|interface|scarlett|focusrite|yeti/i.test(l) ? '★ ' : ''}${esc(l)}</option>`; }).join('');
  ms.value = [...ms.options].some(o => o.value === S.micId) ? S.micId : 'default';
}

async function startCamera(id) {
  if (rec.on) { toast('Detén la grabación antes de cambiar de cámara'); return; }
  if (id === 'demo') { startDemoCam(); return; }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { camMsg('Este navegador no permite usar la cámara aquí. Abre la página en Chrome, Edge o Safari actualizados.', true); return; }
  camMsg('Conectando…');
  const v = { width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 } };
  if (id) v.deviceId = { exact: id };
  let st = null;
  try { st = await navigator.mediaDevices.getUserMedia({ video: v, audio: false }); }
  catch (e) {
    if (id && (e.name === 'OverconstrainedError' || e.name === 'NotFoundError')) {
      try { st = await navigator.mediaDevices.getUserMedia({ video: true, audio: false }); } catch (e2) { camErr(e2); return; }
    } else { camErr(e); return; }
  }
  stopCam(); stopDemoCam();
  camStream = st; camV.srcObject = st;
  try { await camV.play(); } catch (e) { /* autoplay */ }
  const tr = st.getVideoTracks()[0], set = tr.getSettings();
  S.camId = set.deviceId || id || ''; save();
  camMsg(`${set.width || '?'}×${set.height || '?'} · ${set.frameRate ? Math.round(set.frameRate) : '?'} fps`);
  tr.onended = () => { camMsg('Se perdió la señal de la cámara. Revisa el cable o la batería y elígela de nuevo.', true); camStream = null; };
  showEmpty(false); wake(); ensureSensor();
  await listDevices();
}
async function startAll() {
  await startCamera(S.camId);
  if (camStream && S.micId !== 'none') await openMic();
}

/* Fuente de prueba: una cámara y un micrófono sintéticos para conocer el estudio sin equipo */
function startDemoCam() {
  stopCam();
  if (!demo) demo = { cv: document.createElement('canvas'), t0: performance.now() };
  const c = demo.cv; c.width = 1280; c.height = 720;
  const g = c.getContext('2d');
  demo.draw = () => {
    const t = (performance.now() - demo.t0) / 1000, W = c.width, H = c.height;
    const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#3a3f48'); bg.addColorStop(.55, '#6a5a4c'); bg.addColorStop(1, '#2a2622');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,210,150,.18)'; g.beginPath(); g.arc(W * .8, H * .25, 160, 0, 7); g.fill();
    g.fillStyle = '#26303a'; g.fillRect(W * .08, H * .55, W * .2, H * .45);
    const x = W * .5 + Math.sin(t * .7) * 40, y = H * .42 + Math.sin(t * 1.3) * 6;
    g.fillStyle = '#1f2a33'; g.beginPath(); g.ellipse(x, y + 300, 230, 190, 0, Math.PI, 0); g.fill();
    g.fillStyle = '#c99a7a'; g.beginPath(); g.ellipse(x, y, 92, 116, 0, 0, 7); g.fill();
    g.fillStyle = '#2b1d16'; g.beginPath(); g.ellipse(x, y - 70, 98, 60, 0, Math.PI, 0); g.fill();
    g.fillStyle = '#1d1512'; const bl = Math.sin(t * 2.1) > .97 ? 2 : 9;
    g.beginPath(); g.ellipse(x - 32, y - 8, 9, bl, 0, 0, 7); g.ellipse(x + 32, y - 8, 9, bl, 0, 0, 7); g.fill();
    g.fillStyle = '#7a3b33'; g.beginPath(); g.ellipse(x, y + 52, 22, 5 + Math.abs(Math.sin(t * 9)) * 9, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '600 22px Archivo, sans-serif'; g.fillText('Cámara de prueba', 28, H - 28);
  };
  demo.draw();
  demo.stream = c.captureStream(30);
  camStream = demo.stream; camV.srcObject = camStream; camV.play().catch(() => {});
  S.camId = ''; camMsg('Cámara de prueba · 1280×720 · 30 fps');
  showEmpty(false); listDevices();
}
function stopDemoCam() { if (demo && demo.stream && camStream === demo.stream) { camStream = null; } }
function demoMicStream() {
  ensureAC();
  if (demo && demo.mic) return demo.mic.stream;
  const d = AU.ac.createMediaStreamDestination();
  const o = AU.ac.createOscillator(), f = AU.ac.createBiquadFilter(), g = AU.ac.createGain(), l = AU.ac.createOscillator(), lg = AU.ac.createGain();
  o.type = 'sawtooth'; o.frequency.value = 130; f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 2;
  l.frequency.value = 3.2; lg.gain.value = .12; g.gain.value = .12; l.connect(lg); lg.connect(g.gain);
  o.connect(f); f.connect(g); g.connect(d); o.start(); l.start();
  demo = demo || {}; demo.mic = d; return d.stream;
}

/* Pantalla */
async function toggleScreen() {
  if (scrStream) { stopScreen(); return; }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) { toast('Este navegador no puede compartir pantalla. Usa Chrome o Edge en una compu.', 3000); return; }
  try { scrStream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { ideal: 30 } }, audio: true }); }
  catch (e) { if (e.name !== 'NotAllowedError') toast('No se pudo compartir la pantalla'); return; }
  scrV.srcObject = scrStream; scrV.play().catch(() => {});
  const vt = scrStream.getVideoTracks()[0];
  vt.onended = () => stopScreen();
  if (scrStream.getAudioTracks().length) attachSys(scrStream);
  $('#screenBtn').textContent = 'Dejar de compartir'; $('#screenBtn').classList.add('on');
  $('#screenInfo').textContent = `Compartiendo ${vt.label ? '“' + vt.label.slice(0, 40) + '”' : 'pantalla'}${scrStream.getAudioTracks().length ? ' con su audio' : ''}.`;
  if (S.layout === 'cam') setLayout(camStream ? 'pip' : 'screen');
  showEmpty(false);
}
function stopScreen() {
  if (rec.on && (S.layout !== 'cam')) toast('Se dejó de compartir la pantalla: la grabación sigue con lo que haya', 2600);
  if (scrStream) scrStream.getTracks().forEach(t => t.stop());
  scrStream = null; scrV.srcObject = null; detachSys();
  $('#screenBtn').textContent = 'Compartir pantalla'; $('#screenBtn').classList.remove('on');
  $('#screenInfo').textContent = 'Opcional: para tutoriales, reacciones o clases.';
  if (S.layout !== 'cam') setLayout('cam');
}

/* ---------------- Audio ---------------- */
const AU = { ac: null, bus: null, an: null, dest: null, mon: null, mic: null, micSrc: null, gain: null, comp: null, sys: null, sysSrc: null, sysG: null, data: null, level: -90, hold: -90, holdT: 0, txtT: 0, live: false };
function ensureAC() {
  if (AU.ac) { if (AU.ac.state === 'suspended') AU.ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  const a = AU.ac = new AC();
  AU.bus = a.createGain(); AU.an = a.createAnalyser(); AU.an.fftSize = 2048; AU.data = new Float32Array(AU.an.fftSize);
  AU.dest = a.createMediaStreamDestination(); AU.mon = a.createGain(); AU.mon.gain.value = S.monitor ? 1 : 0;
  AU.bus.connect(AU.an); AU.bus.connect(AU.dest); AU.bus.connect(AU.mon); AU.mon.connect(a.destination);
  AU.gain = a.createGain(); AU.comp = a.createDynamicsCompressor();
  AU.comp.threshold.value = -24; AU.comp.knee.value = 12; AU.comp.ratio.value = 3.5; AU.comp.attack.value = .005; AU.comp.release.value = .2;
  routeMic();
}
function routeMic() {
  try { AU.gain.disconnect(); AU.comp.disconnect(); } catch (e) { /* sin conexión */ }
  AU.gain.gain.value = S.gain / 100;
  if (S.leveler) { AU.gain.connect(AU.comp); AU.comp.connect(AU.bus); } else AU.gain.connect(AU.bus);
}
function setAInfo(t, c) { const e = $('#aInfo'); e.textContent = t; e.className = 'note ' + (c || 'strong'); }
async function openMic() {
  ensureAC();
  closeMic();
  if (S.micId === 'none') { setAInfo('Sin audio. Elige un micrófono para grabar con sonido.', 'warn'); return; }
  let st = null;
  if (S.micId === 'demo') st = demoMicStream();
  else {
    const p = !!S.aProc, base = { echoCancellation: p, noiseSuppression: p, autoGainControl: false };
    try { st = await navigator.mediaDevices.getUserMedia({ audio: S.micId === 'default' ? base : { ...base, deviceId: { exact: S.micId } } }); }
    catch (e) {
      if (e.name === 'NotAllowedError' || e.name === 'SecurityError') { setAInfo('El micrófono está bloqueado. Permítelo en el ícono junto a la dirección y en la privacidad de tu sistema.', 'bad'); return; }
      try { st = await navigator.mediaDevices.getUserMedia({ audio: base }); S.micId = 'default'; save(); toast('Ese micrófono no respondió: uso el predeterminado', 2600); }
      catch (e2) { setAInfo('No se pudo abrir ningún micrófono. Revisa que esté conectado.', 'bad'); return; }
    }
    const tr = st.getAudioTracks()[0];
    if (tr) tr.onended = () => { setAInfo('Se desconectó el micrófono. Vuelve a elegirlo.', 'bad'); closeMic(); };
  }
  AU.mic = st; AU.micSrc = AU.ac.createMediaStreamSource(st); AU.micSrc.connect(AU.gain); AU.live = true;
  AU.level = -90; AU.hold = -90; setAInfo('Habla para ver tu nivel.', 'strong');
  listDevices();
}
function closeMic() {
  try { AU.micSrc && AU.micSrc.disconnect(); } catch (e) { /* ya desconectado */ }
  if (AU.mic && !(demo && demo.mic && AU.mic === demo.mic.stream)) AU.mic.getTracks().forEach(t => t.stop());
  AU.mic = null; AU.micSrc = null; AU.live = false;
}
function attachSys(st) {
  ensureAC(); detachSys();
  AU.sysSrc = AU.ac.createMediaStreamSource(st); AU.sysG = AU.ac.createGain(); AU.sysG.gain.value = S.sysGain / 100;
  AU.sysSrc.connect(AU.sysG); AU.sysG.connect(AU.an); AU.sysG.connect(AU.dest);
  $('#sysAud').hidden = false;
}
function detachSys() { try { AU.sysSrc && AU.sysSrc.disconnect(); AU.sysG && AU.sysG.disconnect(); } catch (e) { /* nada */ } AU.sysSrc = null; AU.sysG = null; $('#sysAud').hidden = true; }
const dbPct = db => clamp((db + 60) / 60 * 100, 0, 100);
function audioTick(t) {
  if (!AU.an || (!AU.live && !AU.sysSrc)) { return; }
  if (AU.ac.state !== 'running') { if (t - AU.txtT > 500) { AU.txtT = t; setAInfo('Da un clic en la página para activar el medidor.', 'warn'); } return; }
  AU.an.getFloatTimeDomainData(AU.data);
  let pk = 0; for (let i = 0; i < AU.data.length; i++) { const a = Math.abs(AU.data[i]); if (a > pk) pk = a; }
  const db = 20 * Math.log10(Math.max(pk, 1e-5));
  AU.level = db > AU.level ? db : Math.max(db, AU.level - 0.9);
  if (db > AU.hold || t - AU.holdT > 1800) { AU.hold = db; AU.holdT = t; }
  const pct = dbPct(AU.level), cls = AU.level > -1 ? 'bad' : AU.level > -6 ? 'warn' : '';
  $('#mFill').style.width = pct + '%'; $('#mPk').style.left = dbPct(AU.hold) + '%';
  const hl = $('#hudLvl'); hl.style.width = pct + '%'; hl.className = cls;
  if (t - AU.txtT > 400) {
    AU.txtT = t; const h = AU.hold;
    if (h > -1) setAInfo('Saturando: baja la ganancia o aleja un poco el micrófono.', 'bad');
    else if (h > -6) setAInfo('Alto. Está bien si solo pasa en los picos.', 'warn');
    else if (h > -18) setAInfo('Buen nivel. Así grábalo.', 'ok');
    else if (h > -34) setAInfo('Un poco bajo. Sube la ganancia o acerca el micrófono.', 'warn');
    else setAInfo('Muy bajo o en silencio. ¿Está encendido tu micrófono?', 'bad');
  }
}

/* ---------------- Imagen: looks, LUT y ajustes (WebGL2) ---------------- */
const LOOKS = [
  { id: 'natural', name: 'Natural', p: {} },
  { id: 'calido', name: 'Cálido', p: { temp: .3, sat: .06, con: .05, hi: [.03, .012, -.02] } },
  { id: 'frio', name: 'Frío', p: { temp: -.3, sat: -.12, con: .06, sh: [-.02, .01, .04] } },
  { id: 'cine', name: 'Cine', p: { con: .14, sat: -.1, fade: .12, vig: .25, sh: [-.035, .015, .05], hi: [.05, .02, -.035] } },
  { id: 'noche', name: 'Noche', p: { exp: -.25, con: .2, sat: -.38, temp: -.12, fade: .16, vig: .45, sh: [0, .006, .025] } },
  { id: 'pelicula', name: 'Película', p: { fade: .32, sat: -.14, temp: .14, con: -.04, hi: [.045, .02, 0], sh: [0, .02, .03], vig: .15 } },
  { id: 'byn', name: 'Blanco y negro', p: { bw: 1, con: .22, vig: .2 } },
  { id: 'evym', name: 'EVYM', p: { exp: -.2, con: .24, sat: -.5, temp: -.06, fade: .14, vig: .55, sh: [.025, -.006, -.006], hi: [.02, 0, -.005] } }
];
const lookOf = id => LOOKS.find(l => l.id === id) || LOOKS[0];
const CUBES = {}; // id -> {name, size, data}
const GL = { cv: document.createElement('canvas'), gl: null, ok: null, tex: null, lut: null, loc: {}, lutId: null, w: 0, h: 0 };
const VS = `#version 300 es
in vec2 p; out vec2 v; void main(){ v = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;
const FS = `#version 300 es
precision highp float; precision highp sampler3D;
uniform sampler2D img; uniform sampler3D lut;
uniform vec2 px; uniform float sharp; uniform int prof;
uniform vec4 uA; uniform vec4 lA; uniform vec4 lB; uniform vec3 lSh; uniform vec3 lHi;
uniform float useLut; uniform float lutSz; uniform float mixv; uniform float split;
in vec2 v; out vec4 o;
float s3(float t){ float x = t * 1023.; return x >= 171.2102946929 ? pow(10., (x - 420.) / 261.5) * .19 - .01 : (x - 95.) * .01125 / (171.2102946929 - 95.); }
float hl(float e){ return e <= .5 ? e * e / 3. : (exp((e - .55991073) / .17883277) + .28466892) / 12.; }
vec3 tm(vec3 x){ x = max(x, 0.); vec3 y = (x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14); return pow(clamp(y, 0., 1.), vec3(1. / 2.2)); }
float L(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
vec3 adj(vec3 c, vec4 a){ c *= exp2(a.x); c = (c - .5) * (1. + a.y) + .5; c = clamp(c, 0., 1.); c = mix(vec3(L(c)), c, 1. + a.z); c.r *= 1. + a.w * .14; c.b *= 1. - a.w * .14; return clamp(c, 0., 1.); }
void main(){
  vec3 raw = texture(img, v).rgb; vec3 c = raw;
  if (sharp > 0.) { vec3 b = (texture(img, v + vec2(px.x, 0.)).rgb + texture(img, v - vec2(px.x, 0.)).rgb + texture(img, v + vec2(0., px.y)).rgb + texture(img, v - vec2(0., px.y)).rgb) * .25; c = clamp(c + (c - b) * sharp * 2.2, 0., 1.); }
  if (prof == 1) c = tm(vec3(s3(c.r), s3(c.g), s3(c.b)) * .9);
  else if (prof == 2) c = tm(vec3(hl(c.r), hl(c.g), hl(c.b)) * 2.2);
  c = adj(c, uA);
  vec3 k;
  if (useLut > .5) { k = texture(lut, c * ((lutSz - 1.) / lutSz) + .5 / lutSz).rgb; }
  else {
    k = adj(c, lA);
    float l = L(k);
    k += lSh * (1. - smoothstep(0., .6, l)) + lHi * smoothstep(.4, 1., l);
    float b0 = lB.x * .2, w0 = 1. - lB.x * .06; k = b0 + k * (w0 - b0);
    k = mix(k, vec3(L(k)), lB.y);
    k *= 1. - lB.z * smoothstep(.35, .95, length(v - .5) * 1.4);
  }
  c = mix(c, clamp(k, 0., 1.), mixv);
  if (split > 0. && v.x < split) c = raw;
  o = vec4(c, 1.);
}`;
function glInit() {
  if (GL.ok !== null) return GL.ok;
  try {
    const gl = GL.cv.getContext('webgl2', { premultipliedAlpha: false, preserveDrawingBuffer: true });
    if (!gl) return (GL.ok = false);
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    gl.useProgram(pr);
    const bf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const lp = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 0, 0);
    ['img', 'lut', 'px', 'sharp', 'prof', 'uA', 'lA', 'lB', 'lSh', 'lHi', 'useLut', 'lutSz', 'mixv', 'split'].forEach(k => GL.loc[k] = gl.getUniformLocation(pr, k));
    GL.tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, GL.tex);
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(p => gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR));
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(p => gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE));
    GL.lut = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_3D, GL.lut);
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(p => gl.texParameteri(gl.TEXTURE_3D, p, gl.LINEAR));
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R].forEach(p => gl.texParameteri(gl.TEXTURE_3D, p, gl.CLAMP_TO_EDGE));
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGB16F, 2, 2, 2, 0, gl.RGB, gl.FLOAT, new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0, 0, 0, 1, 1, 0, 1, 0, 1, 1, 1, 1, 1]));
    gl.uniform1i(GL.loc.img, 0); gl.uniform1i(GL.loc.lut, 1); gl.uniform1f(GL.loc.lutSz, 2);
    GL.gl = gl; return (GL.ok = true);
  } catch (e) { console.warn('WebGL2 no disponible', e); return (GL.ok = false); }
}
function uploadCube(id) {
  const gl = GL.gl, L = CUBES[id]; if (!gl || !L || GL.lutId === id) return;
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_3D, GL.lut);
  gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGB16F, L.size, L.size, L.size, 0, gl.RGB, gl.FLOAT, L.data);
  gl.uniform1f(GL.loc.lutSz, L.size); GL.lutId = id;
}
const isCube = () => S.look.startsWith('cube:') && !!CUBES[S.look.slice(5)];
function needsGL() {
  return S.look !== 'natural' || S.exp || S.con || S.sat || S.temp || S.sharp > 0 || S.prof !== '709' || S.split;
}
let glFail = false;
/* Sin WebGL2: una versión simple de los looks con filtros del navegador */
function cssLook() {
  const lk = isCube() ? {} : lookOf(S.look).p, m = S.look === 'natural' ? 0 : S.lookMix / 100;
  const br = 2 ** (S.exp / 100) * 2 ** ((lk.exp || 0) * m) * (1 + (lk.fade || 0) * m * .08);
  const ct = (1 + S.con / 100 * .6) * (1 + (lk.con || 0) * m) * (1 - (lk.fade || 0) * m * .3);
  const st = (1 + S.sat / 100) * (1 + (lk.sat || 0) * m) * (1 - (lk.bw || 0) * m);
  const tp = S.temp / 100 + (lk.temp || 0) * m;
  return `brightness(${br.toFixed(3)}) contrast(${ct.toFixed(3)}) saturate(${Math.max(0, st).toFixed(3)})${tp > 0 ? ` sepia(${(tp * .35).toFixed(3)})` : tp < 0 ? ` hue-rotate(${(tp * 14).toFixed(1)}deg)` : ''}`;
}
function glFrame(src, w, h) {
  if (!glInit()) { if (!glFail) { glFail = true; toast('Tu navegador no tiene WebGL2: uso una versión simple de los looks, sin LUT ni nitidez', 3800); } return null; }
  const gl = GL.gl;
  const sc = Math.min(1, 1920 / w); const W = Math.round(w * sc), H = Math.round(h * sc);
  if (GL.w !== W || GL.h !== H) { GL.cv.width = W; GL.cv.height = H; GL.w = W; GL.h = H; gl.viewport(0, 0, W, H); }
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, GL.tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); } catch (e) { return null; }
  const lk = lookOf(S.look).p, cube = isCube();
  if (cube) uploadCube(S.look.slice(5));
  gl.uniform2f(GL.loc.px, 1 / W, 1 / H); gl.uniform1f(GL.loc.sharp, S.sharp / 100);
  gl.uniform1i(GL.loc.prof, S.prof === 'slog3' ? 1 : S.prof === 'hlg' ? 2 : 0);
  gl.uniform4f(GL.loc.uA, S.exp / 100, S.con / 100 * .6, S.sat / 100, S.temp / 100);
  gl.uniform4f(GL.loc.lA, lk.exp || 0, lk.con || 0, lk.sat || 0, lk.temp || 0);
  gl.uniform4f(GL.loc.lB, lk.fade || 0, lk.bw || 0, lk.vig || 0, 0);
  gl.uniform3fv(GL.loc.lSh, lk.sh || [0, 0, 0]); gl.uniform3fv(GL.loc.lHi, lk.hi || [0, 0, 0]);
  gl.uniform1f(GL.loc.useLut, cube ? 1 : 0); gl.uniform1f(GL.loc.mixv, S.look === 'natural' ? 0 : S.lookMix / 100);
  gl.uniform1f(GL.loc.split, S.split && !rec.on ? .5 : 0);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  return GL.cv;
}
/* Copia en JS del mismo look, solo para las miniaturas */
function lookPx(r, g, b, lk) {
  const Lm = (r, g, b) => .2126 * r + .7152 * g + .0722 * b, C = x => clamp(x, 0, 1);
  const a = (c, e, k, s, t) => { let [x, y, z] = c.map(v => C(((v * 2 ** e) - .5) * (1 + k) + .5)); const l = Lm(x, y, z); [x, y, z] = [x, y, z].map(v => C(l + (v - l) * (1 + s))); return [C(x * (1 + t * .14)), y, C(z * (1 - t * .14))]; };
  let c = a([r, g, b], lk.exp || 0, lk.con || 0, lk.sat || 0, lk.temp || 0);
  const l = Lm(...c), s0 = 1 - Math.min(1, Math.max(0, l / .6)), s1 = Math.min(1, Math.max(0, (l - .4) / .6));
  const sh = lk.sh || [0, 0, 0], hi = lk.hi || [0, 0, 0];
  c = c.map((v, i) => v + sh[i] * s0 + hi[i] * s1);
  const b0 = (lk.fade || 0) * .2, w0 = 1 - (lk.fade || 0) * .06; c = c.map(v => b0 + v * (w0 - b0));
  const l2 = Lm(...c); c = c.map(v => v + (l2 - v) * (lk.bw || 0));
  return c.map(C);
}
let thumbBase = null;
function thumbSrc() {
  if (thumbBase) return thumbBase;
  const c = document.createElement('canvas'); c.width = 60; c.height = 45; const g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, 60, 45); bg.addColorStop(0, '#5d6b7a'); bg.addColorStop(.6, '#b08a66'); bg.addColorStop(1, '#3a2c22');
  g.fillStyle = bg; g.fillRect(0, 0, 60, 45);
  g.fillStyle = '#e8c29c'; g.beginPath(); g.ellipse(30, 20, 9, 11, 0, 0, 7); g.fill();
  g.fillStyle = '#29404f'; g.beginPath(); g.ellipse(30, 46, 20, 15, 0, Math.PI, 0); g.fill();
  g.fillStyle = '#f5e2b8'; g.beginPath(); g.arc(50, 8, 5, 0, 7); g.fill();
  return (thumbBase = g.getImageData(0, 0, 60, 45));
}
function drawThumb(cv, lk) {
  const src = thumbSrc(), out = new ImageData(60, 45), d = src.data, o = out.data;
  for (let i = 0; i < d.length; i += 4) {
    const x = (i / 4) % 60, y = Math.floor(i / 240);
    let [r, g, b] = lookPx(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255, lk);
    const vg = 1 - (lk.vig || 0) * Math.min(1, Math.max(0, (Math.hypot(x / 60 - .5, y / 45 - .5) * 1.4 - .35) / .6));
    o[i] = r * vg * 255; o[i + 1] = g * vg * 255; o[i + 2] = b * vg * 255; o[i + 3] = 255;
  }
  cv.width = 60; cv.height = 45; cv.getContext('2d').putImageData(out, 0, 0);
}
function renderLooks() {
  const box = $('#looks');
  const cubes = Object.keys(CUBES).map(id => ({ id: 'cube:' + id, name: CUBES[id].name, cube: true }));
  box.innerHTML = [...LOOKS, ...cubes].map(l => `<button type="button" data-look="${esc(l.id)}" class="${S.look === l.id ? 'on' : ''}" title="${esc(l.name)}"><canvas></canvas><span>${esc(l.name.length > 14 ? l.name.slice(0, 13) + '…' : l.name)}</span></button>`).join('');
  box.querySelectorAll('button').forEach(b => {
    const id = b.dataset.look, cv = b.querySelector('canvas');
    if (id.startsWith('cube:')) { const g = cv.getContext('2d'); cv.width = 60; cv.height = 45; const L = CUBES[id.slice(5)]; drawCubeThumb(g, L); }
    else drawThumb(cv, lookOf(id).p);
  });
  $('#lutDel').hidden = !isCube();
}
function drawCubeThumb(g, L) {
  const src = thumbSrc(), out = new ImageData(60, 45), d = src.data, o = out.data, N = L.size;
  for (let i = 0; i < d.length; i += 4) {
    const ri = Math.round(d[i] / 255 * (N - 1)), gi = Math.round(d[i + 1] / 255 * (N - 1)), bi = Math.round(d[i + 2] / 255 * (N - 1));
    const k = (bi * N * N + gi * N + ri) * 3;
    o[i] = clamp(L.data[k], 0, 1) * 255; o[i + 1] = clamp(L.data[k + 1], 0, 1) * 255; o[i + 2] = clamp(L.data[k + 2], 0, 1) * 255; o[i + 3] = 255;
  }
  g.putImageData(out, 0, 0);
}
$('#looks').addEventListener('click', e => { const b = e.target.closest('[data-look]'); if (b) setLook(b.dataset.look); });
function setLook(id) { S.look = id; renderLooks(); save(); }
function nextLook() {
  const ids = [...LOOKS.map(l => l.id), ...Object.keys(CUBES).map(k => 'cube:' + k)];
  const id = ids[(ids.indexOf(S.look) + 1) % ids.length]; setLook(id);
  toast(id.startsWith('cube:') ? CUBES[id.slice(5)].name : lookOf(id).name, 900);
}
function parseCube(txt) {
  let size = 0; const vals = [];
  for (const raw of txt.split(/\r?\n/)) {
    const l = raw.trim(); if (!l || l[0] === '#') continue;
    const m = l.match(/^LUT_3D_SIZE\s+(\d+)/i); if (m) { size = +m[1]; continue; }
    if (/^[A-Za-z]/.test(l)) continue;
    const p = l.split(/\s+/).map(Number); if (p.length >= 3 && p.slice(0, 3).every(isFinite)) vals.push(p[0], p[1], p[2]);
  }
  if (!size || size < 2 || size > 128 || vals.length !== size * size * size * 3) return null;
  return { size, data: new Float32Array(vals) };
}
$('#lutLoad').onclick = () => $('#lutFile').click();
$('#lutFile').onchange = async e => {
  for (const f of [...e.target.files]) {
    const L = parseCube(await f.text());
    if (!L) { toast(`“${f.name}” no es un LUT 3D .cube válido`, 2800); continue; }
    const id = Tomas.uid(), name = f.name.replace(/\.cube$/i, '');
    CUBES[id] = { name, size: L.size, data: L.data };
    try { await Tomas.lutPut({ id, name, size: L.size, data: L.data }); } catch (er) { /* solo en esta sesión */ }
    S.look = 'cube:' + id;
  }
  e.target.value = ''; renderLooks(); save();
};
$('#lutDel').onclick = async () => {
  if (!isCube()) return; const id = S.look.slice(5);
  delete CUBES[id]; if (GL.lutId === id) GL.lutId = null;
  try { await Tomas.lutDel(id); } catch (e) { /* nada */ }
  S.look = 'natural'; renderLooks(); save(); toast('LUT quitado');
};
async function loadCubes() {
  try { (await Tomas.lutAll() || []).forEach(l => { CUBES[l.id] = { name: l.name, size: l.size, data: l.data instanceof Float32Array ? l.data : new Float32Array(l.data) }; }); } catch (e) { /* sin IDB */ }
  if (S.look.startsWith('cube:') && !CUBES[S.look.slice(5)]) S.look = 'natural';
  renderLooks();
}

/* ---------------- Composición del programa ---------------- */
const pgm = $('#pgm'), pg = pgm.getContext('2d', { alpha: false });
const OUT = { '169': [1920, 1080], '916': [1080, 1920], '45': [1080, 1350], '11': [1080, 1080] };
const AR = { '169': 16 / 9, '916': 9 / 16, '45': 4 / 5, '11': 1 };
const CROP = { cx: .5, cy: .5 };
function sizePgm() {
  const [W, H] = OUT[S.fmt]; if (pgm.width !== W || pgm.height !== H) { pgm.width = W; pgm.height = H; }
  document.documentElement.style.setProperty('--ar', AR[S.fmt]);
}
const vidOk = v => v && v.readyState >= 2 && v.videoWidth > 0;
function camSource() {
  if (!camStream || !vidOk(camV)) return null;
  const w = camV.videoWidth, h = camV.videoHeight;
  if (needsGL() && !glFail) { const c = glFrame(camV, w, h); if (c) return { el: c, w, h }; }
  return { el: camV, w, h, filter: needsGL() ? cssLook() : '' };
}
function cover(g, src, sw, sh, x, y, w, h, cx = .5, cy = .5, filter = '') {
  const r = w / h; let cw = sw, ch = sw / r; if (ch > sh) { ch = sh; cw = sh * r; }
  const sx = clamp(cx * sw - cw / 2, 0, sw - cw), sy = clamp(cy * sh - ch / 2, 0, sh - ch);
  const k = src.width && src.width !== sw ? src.width / sw : 1;
  if (filter) g.filter = filter;
  try { g.drawImage(src, sx * k, sy * k, cw * k, ch * k, x, y, w, h); } catch (e) { /* cuadro omitido */ }
  if (filter) g.filter = 'none';
}
function contain(g, src, sw, sh, x, y, w, h) {
  const s = Math.min(w / sw, h / sh), dw = sw * s, dh = sh * s;
  try { g.drawImage(src, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh); } catch (e) { /* cuadro omitido */ }
}
function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function slate(g, W, H, t) {
  g.fillStyle = '#101114'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#5E646D'; g.textAlign = 'center'; g.font = `500 ${Math.round(Math.min(W, H) * .035)}px Archivo, sans-serif`;
  g.fillText(t, W / 2, H / 2); g.textAlign = 'left';
}
function followFace(cam) {
  const W = pgm.width, H = pgm.height, r = W / H, A = cam.w / cam.h;
  let tx = .5, ty = .5;
  if (S.follow && FACE.box && r < A - .01) { tx = (FACE.box.x0 + FACE.box.x1) / 2; }
  if (S.follow && FACE.box && r > A + .01) { ty = (FACE.box.y0 + FACE.box.y1) / 2 + .08; }
  CROP.cx += (tx - CROP.cx) * .06; CROP.cy += (ty - CROP.cy) * .06;
}
function composite() {
  sizePgm();
  const W = pgm.width, H = pgm.height, g = pg;
  const cam = camSource();
  const scr = scrStream && vidOk(scrV) ? { el: scrV, w: scrV.videoWidth, h: scrV.videoHeight } : null;
  const lay = S.layout;
  if (cam) followFace(cam);
  if (lay === 'cam' || (!scr && lay !== 'screen')) {
    if (cam) cover(g, cam.el, cam.w, cam.h, 0, 0, W, H, CROP.cx, CROP.cy, cam.filter); else slate(g, W, H, camStream ? 'Esperando imagen…' : 'Sin cámara');
    return;
  }
  if (lay === 'screen' || !cam) {
    g.fillStyle = '#0b0c0e'; g.fillRect(0, 0, W, H);
    if (scr) contain(g, scr.el, scr.w, scr.h, 0, 0, W, H); else slate(g, W, H, 'Comparte tu pantalla');
    return;
  }
  if (lay === 'split') {
    g.fillStyle = '#0b0c0e'; g.fillRect(0, 0, W, H);
    if (W > H) { const half = Math.round(W / 2); contain(g, scr.el, scr.w, scr.h, half, 0, W - half, H); cover(g, cam.el, cam.w, cam.h, 0, 0, half, H, CROP.cx, CROP.cy, cam.filter); }
    else { const half = Math.round(H / 2); cover(g, scr.el, scr.w, scr.h, 0, 0, W, half); cover(g, cam.el, cam.w, cam.h, 0, half, W, H - half, CROP.cx, CROP.cy, cam.filter); }
    return;
  }
  // Burbuja
  g.fillStyle = '#0b0c0e'; g.fillRect(0, 0, W, H);
  contain(g, scr.el, scr.w, scr.h, 0, 0, W, H);
  const m = Math.round(Math.min(W, H) * .035), base = Math.min(W, H);
  const bw = Math.round(base * S.pipSize / 100 * (S.pipRound ? 1 : 1.3)), bh = S.pipRound ? bw : Math.round(bw * 9 / 16 * 1.25);
  const x = S.corner[1] === 'l' ? m : W - m - bw, y = S.corner[0] === 't' ? m : H - m - bh;
  g.save();
  if (S.pipRound) { g.beginPath(); g.arc(x + bw / 2, y + bh / 2, bw / 2, 0, 7); } else roundRect(g, x, y, bw, bh, Math.round(bw * .06));
  g.clip(); cover(g, cam.el, cam.w, cam.h, x, y, bw, bh, CROP.cx, CROP.cy, cam.filter); g.restore();
  g.lineWidth = Math.max(2, base * .004); g.strokeStyle = 'rgba(255,255,255,.85)';
  if (S.pipRound) { g.beginPath(); g.arc(x + bw / 2, y + bh / 2, bw / 2, 0, 7); g.stroke(); } else { roundRect(g, x, y, bw, bh, Math.round(bw * .06)); g.stroke(); }
}

/* ---------------- Ayuda de encuadre (detección de cara en el equipo) ---------------- */
const FACE = { status: 'off', det: null, box: null, last: 0, miss: 0 };
const MPV = '0.10.14';
async function loadFace() {
  if (FACE.status === 'loading' || FACE.status === 'on') return;
  FACE.status = 'loading'; $('#sensInfo').textContent = 'Cargando la ayuda de encuadre…';
  try {
    const base = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MPV}`;
    const mp = await import(`${base}/vision_bundle.mjs`);
    const fs = await mp.FilesetResolver.forVisionTasks(`${base}/wasm`);
    const o = d => ({ baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite', delegate: d }, runningMode: 'VIDEO', minDetectionConfidence: .5 });
    try { FACE.det = await mp.FaceDetector.createFromOptions(fs, o('GPU')); } catch (e) { FACE.det = await mp.FaceDetector.createFromOptions(fs, o('CPU')); }
    FACE.status = 'on'; $('#sensInfo').textContent = 'Ayuda de encuadre activa. Tu imagen no sale de tu equipo.';
  } catch (e) {
    FACE.status = 'error'; $('#sensInfo').textContent = 'No se pudo cargar la ayuda de encuadre. Revisa tu conexión y vuelve a activarla.';
  }
}
function ensureSensor() { if ((S.sensor || (S.follow && S.fmt !== '169')) && camStream && !isDemo() && FACE.status !== 'on') loadFace(); }
function runFace(t) {
  const want = S.sensor || (S.follow && S.layout !== 'screen');
  if (FACE.status !== 'on' || !want || !camStream || !vidOk(camV) || t - FACE.last < 110) return;
  FACE.last = t;
  let b = null;
  try {
    const r = FACE.det.detectForVideo(camV, performance.now()), d = r && r.detections && r.detections[0];
    if (d && d.boundingBox) { const w = camV.videoWidth, h = camV.videoHeight, x = d.boundingBox; b = { x0: x.originX / w, y0: x.originY / h, x1: (x.originX + x.width) / w, y1: (x.originY + x.height) / h }; }
  } catch (e) { return; }
  if (!b) { if (++FACE.miss > 4) FACE.box = null; return; }
  FACE.miss = 0;
  const p = FACE.box; FACE.box = p ? { x0: p.x0 + (b.x0 - p.x0) * .5, y0: p.y0 + (b.y0 - p.y0) * .5, x1: p.x1 + (b.x1 - p.x1) * .5, y1: p.y1 + (b.y1 - p.y1) * .5 } : b;
}
const faceCv = $('#faceCv');
function drawFace() {
  const g = faceCv.getContext('2d'), w = faceCv.clientWidth, h = faceCv.clientHeight, dpr = devicePixelRatio || 1;
  if (faceCv.width !== Math.round(w * dpr)) { faceCv.width = Math.round(w * dpr); faceCv.height = Math.round(h * dpr); }
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
  const tip = $('#frameTip');
  if (!S.sensor || S.layout !== 'cam' || FACE.status !== 'on' || !camStream) { tip.hidden = true; return; }
  const f = FACE.box;
  if (!f) { tip.hidden = false; tip.className = 'tip warn'; tip.textContent = 'Ponte frente a la cámara'; return; }
  const cw = camV.videoWidth, ch = camV.videoHeight, W = pgm.width, H = pgm.height, r = W / H;
  let vw = cw, vh = cw / r; if (vh > ch) { vh = ch; vw = ch * r; }
  const sx = clamp(CROP.cx * cw - vw / 2, 0, cw - vw) / cw, sy = clamp(CROP.cy * ch - vh / 2, 0, ch - vh) / ch, kx = cw / vw, ky = ch / vh;
  const P = (x, y) => [(x - sx) * kx * w, (y - sy) * ky * h];
  const hh = f.y1 - f.y0, a = P(f.x0, f.y0 - hh * .35), b = P(f.x1, f.y1);
  const fy0 = (f.y0 - hh * .35 - sy) * ky, fy1 = (f.y1 - sy) * ky, fx0 = (f.x0 - sx) * kx, fx1 = (f.x1 - sx) * kx, fh = fy1 - fy0;
  const tips = [];
  if (fh > .72) tips.push('Aléjate un poco');
  else if (fh < .18) tips.push('Acércate un poco');
  const cx = (fx0 + fx1) / 2;
  if (cx < .3) tips.push('Muévete hacia el centro');
  else if (cx > .7) tips.push('Muévete hacia el centro');
  if (fy0 < .02) tips.push('Se corta tu cabeza: baja la cámara o aléjate');
  else if ((f.y0 + hh * .4 - sy) * ky > .55) tips.push('Sube la cámara: tus ojos quedan muy abajo');
  const ok = !tips.length, col = ok ? '#3DDC84' : '#F2B33D';
  g.strokeStyle = col; g.lineWidth = 2;
  const L = Math.min(b[0] - a[0], b[1] - a[1]) * .22;
  g.beginPath();
  [[a[0], a[1], 1, 1], [b[0], a[1], -1, 1], [a[0], b[1], 1, -1], [b[0], b[1], -1, -1]].forEach(([x, y, dx, dy]) => { g.moveTo(x + dx * L, y); g.lineTo(x, y); g.lineTo(x, y + dy * L); });
  g.stroke();
  tip.hidden = false; tip.className = 'tip ' + (ok ? 'ok' : 'warn'); tip.textContent = ok ? 'Buen encuadre' : tips[0];
}

/* ---------------- Grabación ---------------- */
const rec = { on: false, paused: false, mr: null, chunks: [], t0: 0, acc: 0, pauseAt: 0, mime: '', direct: false, hidden: false, counting: null };
const TAKES = [];
function pickMime(audio) {
  if (!window.MediaRecorder) return null;
  const c = audio ? ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
    : ['video/mp4;codecs=avc1.640028', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
  return c.find(m => { try { return MediaRecorder.isTypeSupported(m); } catch (e) { return false; } }) || '';
}
function canDirect() {
  if (S.layout !== 'cam' || needsGL() || !camStream || isDemo()) return false;
  const w = camV.videoWidth, h = camV.videoHeight; return w > 0 && Math.abs(w / h - AR[S.fmt]) < .02;
}
function recElapsed() { return rec.on ? rec.acc + (rec.paused ? 0 : performance.now() - rec.t0) : 0; }
function renderRecInfo() {
  const [W, H] = OUT[S.fmt];
  const direct = canDirect();
  const res = direct ? `${camV.videoWidth}×${camV.videoHeight}, directo de tu cámara` : `${W}×${H}`;
  const mb = Math.round(+S.q * 60 / 8 * 1.03);
  $('#recInfo').textContent = `${res} a ${S.q} Mbps, unos ${mb} MB por minuto. ${pickMime(true) && /mp4/.test(pickMime(true)) ? 'Sale en MP4.' : 'Sale en WebM; si tu editor no lo abre, conviértelo a MP4.'}`;
}
async function toggleRec() {
  if (rec.counting) { clearInterval(rec.counting); rec.counting = null; $('#recCount').hidden = true; toast('Cuenta cancelada', 900); return; }
  if (rec.on) { stopRec(); return; }
  if (!camStream && !scrStream) { toast('Primero activa tu cámara o comparte tu pantalla'); return; }
  if (!window.MediaRecorder) { toast('Este navegador no puede grabar video'); return; }
  ensureAC();
  if (S.micId !== 'none' && !AU.live) await openMic();
  if (S.countIn) {
    let n = 3; const c = $('#recCount'); c.textContent = n; c.hidden = false;
    rec.counting = setInterval(() => { n--; if (n <= 0) { clearInterval(rec.counting); rec.counting = null; c.hidden = true; startRec(); } else c.textContent = n; }, 1000);
  } else startRec();
}
function startRec() {
  const direct = canDirect();
  const vt = direct ? camStream.getVideoTracks()[0] : pgm.captureStream(30).getVideoTracks()[0];
  const tracks = [vt];
  const hasAudio = AU.live || !!AU.sysSrc;
  if (hasAudio && AU.dest) tracks.push(AU.dest.stream.getAudioTracks()[0]);
  rec.mime = pickMime(hasAudio);
  const opts = { videoBitsPerSecond: (+S.q || 10) * 1e6, audioBitsPerSecond: 192000 };
  if (rec.mime) opts.mimeType = rec.mime;
  try { rec.mr = new MediaRecorder(new MediaStream(tracks), opts); }
  catch (e) { try { rec.mr = new MediaRecorder(new MediaStream(tracks)); } catch (e2) { toast('No se pudo empezar a grabar en este navegador'); return; } }
  rec.chunks = []; rec.direct = direct; rec.hidden = false;
  rec.mr.ondataavailable = e => { if (e.data && e.data.size) rec.chunks.push(e.data); };
  rec.mr.onstop = finishRec;
  rec.mr.onerror = () => toast('La grabación tuvo un error y se detuvo', 3000);
  rec.mr.start(1000);
  rec.on = true; rec.paused = false; rec.t0 = performance.now(); rec.acc = 0;
  body.classList.add('recording'); body.classList.remove('paused');
  $('#pauseBtn').hidden = !('pause' in rec.mr); $('#recBtn span').textContent = 'Detener';
  $('#tcInfo').textContent = hasAudio ? (direct ? 'Grabando · directo' : 'Grabando') : 'Grabando sin audio';
  if (!hasAudio) toast('Ojo: estás grabando sin audio', 2600);
  wake();
  if (S.prompt && S.pAuto && !playing && blocks.length) { target = null; play(); }
}
function pauseRec() {
  if (!rec.on || !rec.mr) return;
  if (!rec.paused) { try { rec.mr.pause(); } catch (e) { return; } rec.acc += performance.now() - rec.t0; rec.paused = true; body.classList.add('paused'); $('#tcInfo').textContent = 'En pausa'; }
  else { try { rec.mr.resume(); } catch (e) { return; } rec.t0 = performance.now(); rec.paused = false; body.classList.remove('paused'); $('#tcInfo').textContent = 'Grabando'; }
}
function stopRec() { if (rec.mr && rec.mr.state !== 'inactive') { rec.dur = recElapsed(); rec.mr.stop(); } }
async function finishRec() {
  const type = (rec.mr && rec.mr.mimeType) || rec.mime || 'video/webm';
  const blob = new Blob(rec.chunks, { type }), ext = /mp4/.test(type) ? 'mp4' : 'webm';
  const name = `RawCast_${({ '169': 'horizontal', '916': 'vertical', '45': '4x5', '11': 'cuadrado' })[S.fmt]}_${stamp()}.${ext}`;
  const take = { id: Tomas.uid(), name, type, size: blob.size, dur: rec.dur || 0, created: Date.now(), fmt: S.fmt, blob, url: URL.createObjectURL(blob), stored: false };
  rec.on = false; rec.paused = false; rec.chunks = []; rec.mr = null;
  body.classList.remove('recording', 'paused'); $('#pauseBtn').hidden = true; $('#recBtn span').textContent = 'Grabar';
  $('#tcInfo').textContent = 'Listo';
  if (playing) pause();
  if (S.autoDl) download(take);
  if (S.keep) {
    try { await Tomas.put({ id: take.id, name, type, size: blob.size, dur: take.dur, created: take.created, fmt: S.fmt, blob, origen: 'Estudio' }); take.stored = true; }
    catch (e) { toast(S.autoDl ? 'La toma no cupo en el navegador, pero ya se descargó' : 'La toma no cupo en el navegador. Descárgala desde Tomas', 3500); }
  }
  TAKES.unshift(take); renderTakes();
  toast(`Toma lista · ${fmt(take.dur)} · ${(blob.size / 1048576).toFixed(0)} MB${rec.hidden ? '. Cambiaste de pestaña: revisa que el video no se haya congelado' : ''}`, rec.hidden ? 5000 : 2600);
}
function download(t) {
  const a = document.createElement('a'); a.href = t.url || URL.createObjectURL(t.blob); a.download = t.name;
  document.body.appendChild(a); a.click(); a.remove();
}
async function loadTakes() {
  try {
    const all = (await Tomas.all() || []).filter(t => t.origen === 'Estudio').sort((a, b) => b.created - a.created);
    for (const t of all) if (!TAKES.some(x => x.id === t.id)) TAKES.push({ ...t, url: '', stored: true });
  } catch (e) { /* sin IDB */ }
  renderTakes();
}
function renderTakes() {
  $('#takesCount').textContent = TAKES.length;
  const ul = $('#takeList');
  if (!TAKES.length) { ul.innerHTML = '<li class="empty-t">Todavía no grabas ninguna toma. Presiona Grabar o la tecla O.</li>'; return; }
  if (!$('#takes').classList.contains('on')) return;
  ul.innerHTML = TAKES.map(t => {
    if (!t.url && t.blob) t.url = URL.createObjectURL(t.blob);
    const d = new Date(t.created);
    return `<li data-id="${t.id}"><video src="${t.url}" controls preload="metadata" playsinline></video>
      <div class="ti"><b title="${esc(t.name)}">${esc(t.name.replace(/^RawCast_/, ''))}</b><span>${fmt(t.dur || 0)} · ${(t.size / 1048576).toFixed(0)} MB · ${d.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}</span></div>
      <div class="ta"><button class="b sm" data-a="dl" type="button">Descargar</button>${t.stored ? '<a class="b sm ghost" href="/rawcast/editor" target="rawcast-editor">Abrir en el editor</a>' : ''}<span class="grow"></span><button class="b sm ghost" data-a="del" type="button">Borrar</button></div></li>`;
  }).join('');
}
$('#takeList').addEventListener('click', async e => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const li = b.closest('li'), t = TAKES.find(x => x.id === li.dataset.id); if (!t) return;
  if (b.dataset.a === 'dl') { download(t); return; }
  if (b.dataset.a === 'del') {
    if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = '¿Borrar de verdad?'; b.classList.add('on'); setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = 'Borrar'; b.classList.remove('on'); } }, 3000); return; }
    if (t.stored) { try { await Tomas.del(t.id); } catch (er) { /* nada */ } }
    if (t.url) URL.revokeObjectURL(t.url);
    TAKES.splice(TAKES.indexOf(t), 1); renderTakes(); toast('Toma borrada');
  }
});
function openTakes() { $('#takes').classList.add('on'); $('#takes').setAttribute('aria-hidden', 'false'); renderTakes(); Tomas.quota().then(q => { if (q && q.max) $('#takesNote').textContent = `Se guardan solo en este navegador (usas ${(q.used / 1073741824).toFixed(1)} de ${(q.max / 1073741824).toFixed(0)} GB). Descarga las que quieras conservar.`; }); }
function closeTakes() { $('#takes').classList.remove('on'); $('#takes').setAttribute('aria-hidden', 'true'); $$('#takeList video').forEach(v => v.pause()); }
$('#takesBtn').onclick = openTakes; $('#takesClose').onclick = closeTakes;
$('#takes').addEventListener('click', e => { if (e.target.id === 'takes') closeTakes(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && rec.on) rec.hidden = true; if (!document.hidden && camStream) wake(); });
addEventListener('beforeunload', e => { if (rec.on) { e.preventDefault(); e.returnValue = ''; } });

/* ---------------- Teleprompter ---------------- */
const view = $('#pView'), content = $('#pContent');
let blocks = [], lastEl = null, endPos = 0, pos = 0, target = null, playing = false, state = 'idle', cdTimer = null, times = [];
const lhPx = () => S.fs * 1.36;
const guideFrac = () => (S.pos === 'top' ? .3 : .45);
const guideY = () => view.clientHeight * guideFrac();
const fmtLine = s => esc(s).replace(/\[([^\]]+)\]/g, '<span class="nt">[$1]</span>');
const countWords = s => s.replace(/\[[^\]]*\]/g, ' ').trim().split(/\s+/).filter(Boolean).length;
function parse(text) {
  const out = []; let cur = null;
  for (const raw of text.replace(/\r/g, '').split('\n')) {
    const line = raw.trimEnd();
    if (/^##\s+/.test(line)) { cur = { title: line.replace(/^##\s+/, '').trim() || `Bloque ${out.length + 1}`, words: 0, lines: [] }; out.push(cur); continue; }
    if (!line.trim()) { if (cur) cur.lines.push(''); continue; }
    if (!cur) { cur = { title: 'Inicio', words: 0, lines: [] }; out.push(cur); }
    cur.lines.push(line.trim()); cur.words += countWords(line);
  }
  return out;
}
function renderScript(keepTimes) {
  const parsed = parse(script), oldLen = blocks.length;
  blocks = []; lastEl = null;
  const fr = document.createDocumentFragment();
  for (const it of parsed) {
    const h = document.createElement('div'); h.className = 'p-h';
    h.innerHTML = `<span class="p-h-n">${String(blocks.length + 1).padStart(2, '0')}</span><span>${esc(it.title)}</span>`;
    fr.appendChild(h); lastEl = h; blocks.push({ title: it.title, words: it.words, el: h, top: 0 });
    for (const l of it.lines) {
      if (!l) { const sp = document.createElement('div'); sp.className = 'p-sp'; fr.appendChild(sp); continue; }
      const p = document.createElement('p'); p.innerHTML = fmtLine(l); fr.appendChild(p); lastEl = p;
    }
  }
  const pad = document.createElement('div'); pad.style.height = '110vh'; fr.appendChild(pad);
  content.innerHTML = ''; content.appendChild(fr);
  if (!keepTimes || oldLen !== blocks.length) times = blocks.map(() => 0);
  measure(); renderBlockList();
}
function measure() {
  blocks.forEach(b => { b.top = b.el.offsetTop; });
  endPos = lastEl ? Math.max(0, lastEl.offsetTop + lastEl.offsetHeight - lhPx()) : 0;
}
function relayout() {
  if (blocks.length > 1 && blocks.every(b => b.top === 0)) { measure(); pos = blocks[0].top; target = null; applyPos(); return; }
  const i = curIdx(target ?? pos), b = blocks[i], nt = blocks[i + 1] ? blocks[i + 1].top : endPos;
  const fr = b && nt > b.top ? clamp((pos - b.top) / (nt - b.top), 0, 1) : 0;
  measure();
  if (b) { const n2 = blocks[i + 1] ? blocks[i + 1].top : endPos; pos = b.top + fr * Math.max(0, n2 - b.top); } else pos = 0;
  target = null; applyPos();
}
function applyPos() {
  const y = guideY() - lhPx() * .9 - pos;
  content.style.transform = `translate3d(0,${Math.round(y)}px,0)${S.pFlip ? ' scaleX(-1)' : ''}`;
  $('#pProg').style.width = (endPos ? clamp(pos / endPos, 0, 1) * 100 : 0) + '%';
}
function curIdx(p = pos) { let i = 0; for (let k = 0; k < blocks.length; k++) { if (blocks[k].top <= p + 2) i = k; else break; } return i; }
let msgT = null;
function msg(t, ms) { const e = $('#pMsg'); e.textContent = t; e.classList.add('on'); clearTimeout(msgT); if (ms) msgT = setTimeout(() => e.classList.remove('on'), ms); }
function hideMsg() { clearTimeout(msgT); $('#pMsg').classList.remove('on'); }
function play() { playing = true; state = 'playing'; hideMsg(); updPlay(); }
function pause(st = 'paused') { playing = false; state = st; updPlay(); if (st === 'paused') msg('Pausa. Espacio para seguir', 1400); }
function updPlay() { $('#pPlay').textContent = state === 'countdown' ? '■ Cancelar' : playing ? '❚❚ Pausar texto' : '▶ Correr texto'; $('#pPlay').classList.toggle('on', playing); }
function countdown(cb) {
  cancelCd(); state = 'countdown'; updPlay(); hideMsg();
  let n = 3; const el = $('#pCount'); el.textContent = n; el.classList.add('on');
  cdTimer = setInterval(() => { n--; if (n <= 0) { clearInterval(cdTimer); cdTimer = null; el.classList.remove('on'); cb(); } else el.textContent = n; }, 1000);
}
function cancelCd() { if (cdTimer) { clearInterval(cdTimer); cdTimer = null; } $('#pCount').classList.remove('on'); if (state === 'countdown') { state = 'paused'; updPlay(); } }
function togglePlay() {
  if (!S.prompt) { setPrompt(true); return; }
  if (state === 'countdown') { cancelCd(); msg('Conteo cancelado', 1000); return; }
  if (playing) { pause(); return; }
  if (!blocks.length) { toast('Primero escribe tu guion (E)'); return; }
  if (pos >= endPos - 1) { msg('Fin del guion. Inicio para volver a empezar', 2200); return; }
  target = null;
  if (S.blockMode) countdown(play); else play();
}
function goBlock(i, retake) {
  if (!blocks.length) return;
  i = clamp(i, 0, blocks.length - 1);
  if (state === 'countdown') cancelCd();
  if (S.blockMode && playing) { playing = false; state = 'paused'; updPlay(); }
  if (state === 'blockEnd' || state === 'end') state = 'paused';
  target = blocks[i].top;
  if (retake) { times[i] = 0; msg(`Repetir: ${blocks[i].title}${S.blockMode ? '. Espacio para el conteo' : ''}`, 2000); } else hideMsg();
}
const prevBlock = () => goBlock(curIdx(target ?? pos) - 1);
const nextBlock = () => goBlock(curIdx(target ?? pos) + 1);
const retake = () => goBlock(curIdx(target ?? pos), true);
function toStart() { if (state === 'countdown') cancelCd(); playing = false; state = 'paused'; updPlay(); target = blocks.length ? blocks[0].top : 0; msg('Inicio del guion', 1000); }
function setSpeed(d) { S.speed = clamp(S.speed + d, 5, 300); syncInputs(); save(); }
view.addEventListener('wheel', e => { e.preventDefault(); target = null; pos = clamp(pos + e.deltaY * .6, 0, endPos); if (state === 'end' || state === 'blockEnd') state = 'paused'; }, { passive: false });
function promptTick(dt) {
  if (target !== null) { const d = target - pos; if (Math.abs(d) < .5) { pos = target; target = null; } else pos += d * Math.min(1, dt / 90); }
  else if (playing) {
    const i = curIdx(); times[i] = (times[i] || 0) + dt;
    const np = pos + S.speed * dt / 1000, nb = blocks[i + 1];
    if (S.blockMode && nb && np >= nb.top) { pos = nb.top; playing = false; state = 'blockEnd'; updPlay(); msg(`Fin de “${blocks[i].title}”. Espacio: siguiente bloque`); }
    else if (np >= endPos) { pos = endPos; playing = false; state = 'end'; updPlay(); msg('Fin del guion'); }
    else pos = np;
  }
  applyPos();
}
const totalMs = () => times.reduce((a, b) => a + (b || 0), 0);
const timeCls = ms => { const tg = S.target * 60000; return ms > tg ? 'over' : ms > tg * .85 ? 'warn' : ''; };
let hudC = '';
function updHud() {
  const i = curIdx(target ?? pos), b = blocks[i], tot = totalMs();
  const l = b ? `<b>${String(i + 1).padStart(2, '0')}/${String(blocks.length).padStart(2, '0')}</b> ${esc(b.title)}` : 'Sin guion';
  const r = `Bloque <b>${fmt(times[i] || 0)}</b> · Total <b class="${timeCls(tot)}">${fmt(tot)}</b> de ${fmt(S.target * 60000)} · ${S.speed} px/s`;
  if (l + r !== hudC) { hudC = l + r; $('#hudL').innerHTML = l; $('#hudR').innerHTML = r; }
}
function renderBlockList() {
  $('#bList').innerHTML = blocks.map((b, i) => `<li data-i="${i}"><span class="n">${String(i + 1).padStart(2, '0')}</span><span class="t" title="${esc(b.title)}">${esc(b.title)}</span><span class="tm"><b>00:00</b><small>~${fmt(b.words / S.wpm * 60000)}</small></span></li>`).join('');
  const est = blocks.reduce((a, b) => a + b.words, 0) / S.wpm * 60000;
  $('#estTotal').textContent = blocks.length ? `${blocks.length} bloques. A ${S.wpm} palabras por minuto tu guion dura unos ${fmt(est)}.` : 'Escribe tu guion para ver cuánto dura.';
  $('#tTarget').textContent = fmt(S.target * 60000); lastCur = -1;
}
$('#bList').addEventListener('click', e => { const li = e.target.closest('li'); if (li) goBlock(+li.dataset.i); });
let lastCur = -1;
function updTimers() {
  const it = $('#bList').children, cur = curIdx(target ?? pos);
  for (let i = 0; i < it.length; i++) { const b = it[i].querySelector('b'), v = fmt(times[i] || 0); if (b.textContent !== v) b.textContent = v; }
  if (cur !== lastCur && it[cur]) { if (it[lastCur]) it[lastCur].classList.remove('cur'); it[cur].classList.add('cur'); lastCur = cur; }
  const tot = totalMs(), c = timeCls(tot), tt = $('#tTotal'); tt.textContent = fmt(tot); tt.className = c;
  const m = $('#tMeter'); m.style.width = clamp(tot / (S.target * 60000), 0, 1) * 100 + '%'; m.className = c;
}
$('#resetT').onclick = () => { times = blocks.map(() => 0); toast('Cronómetros en cero'); };
function setPrompt(on) { S.prompt = on; applySettings(); save(); if (on) requestAnimationFrame(relayout); toast(on ? 'Teleprompter visible' : 'Teleprompter oculto', 900); }

/* Editor de guion */
const ed = $('#ed'); let edOpen = false;
function edStats() { const p = parse(ed.value), w = p.reduce((a, b) => a + b.words, 0); $('#edStats').textContent = `${w} palabras · ${p.length} bloques · unos ${fmt(w / S.wpm * 60000)}`; }
function openModal(id) { const m = $(id); m.classList.add('on'); m.setAttribute('aria-hidden', 'false'); }
function closeModal(id) { const m = $(id); m.classList.remove('on'); m.setAttribute('aria-hidden', 'true'); }
function openEditor() { if (playing) pause(); if (state === 'countdown') cancelCd(); ed.value = script; edStats(); openModal('#editor'); edOpen = true; setTimeout(() => ed.focus(), 40); }
function closeEditor() { closeModal('#editor'); edOpen = false; ed.blur(); }
function applyEditor() {
  const ch = ed.value !== script; script = ed.value; closeEditor();
  renderScript(!ch); pos = blocks.length ? blocks[0].top : 0; target = null; playing = false; state = 'idle'; updPlay(); hideMsg(); applyPos(); updTimers();
  if (!S.prompt) S.prompt = true; applySettings(); save(); toast(`Guion listo: ${blocks.length} bloques`);
}
ed.addEventListener('input', edStats);
ed.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); applyEditor(); } });
$('#editBtn').onclick = openEditor; $('#editBtn2').onclick = openEditor;
$('#edCancel').onclick = closeEditor; $('#edApply').onclick = applyEditor;
$('#edExample').onclick = () => { ed.value = EXAMPLE; edStats(); };
$('#edImport').onclick = () => $('#edFile').click();
$('#edFile').onchange = e => { const f = e.target.files[0]; if (!f) return; f.text().then(t => { ed.value = t; edStats(); toast(`Importado: ${f.name}`); }); e.target.value = ''; };

/* ---------------- Escenas ---------------- */
const SCN_KEYS = ['layout', 'fmt', 'corner', 'pipSize', 'pipRound', 'follow', 'look', 'lookMix', 'exp', 'con', 'sat', 'temp', 'sharp', 'prof', 'mirror', 'thirds', 'safe', 'prompt', 'fs', 'pw', 'ph', 'pbg', 'pos', 'pFlip', 'gain', 'leveler', 'camId', 'micId'];
function sceneName(d) {
  const lay = { cam: 'Cámara', screen: 'Pantalla', pip: 'Burbuja', split: 'Mitad' }[d.layout] || 'Cámara';
  const lk = d.look && d.look.startsWith('cube:') ? (CUBES[d.look.slice(5)] || {}).name || 'LUT' : lookOf(d.look).name;
  return `${lay} · ${lk} · ${({ '169': '16:9', '916': '9:16', '45': '4:5', '11': '1:1' })[d.fmt]}`;
}
function saveScene(i) { const d = {}; SCN_KEYS.forEach(k => d[k] = S[k]); S.scenes[i] = d; save(); renderScenes(); toast(`Escena ${i + 1} guardada`); }
async function loadScene(i) {
  const d = S.scenes[i]; if (!d) { saveScene(i); return; }
  if (rec.on && (d.fmt !== S.fmt)) { toast('No puedes cambiar el formato mientras grabas'); return; }
  const cam = d.camId !== S.camId, mic = d.micId !== S.micId;
  SCN_KEYS.forEach(k => { if (k in d) S[k] = d[k]; });
  if (S.look.startsWith('cube:') && !CUBES[S.look.slice(5)]) S.look = 'natural';
  applySettings(); renderLooks(); relayout(); save(); renderScenes();
  if (cam && !rec.on && S.camId && !isDemo()) await startCamera(S.camId);
  if (mic && !rec.on) await openMic();
  toast(`Escena ${i + 1}: ${sceneName(d)}`, 1400);
}
let curScene = -1;
function renderScenes() {
  curScene = S.scenes.findIndex(d => d && SCN_KEYS.every(k => d[k] === S[k]));
  $('#scenes').innerHTML = S.scenes.map((d, i) => `<button type="button" data-s="${i}" class="${d ? '' : 'vac'}${curScene === i ? ' on' : ''}" title="${d ? esc(sceneName(d)) + ' (tecla ' + (i + 1) + ')' : 'Escena vacía: clic para guardar la actual'}">${i + 1} ${d ? esc(sceneName(d).split(' · ')[0]) : 'Vacía'}</button>`).join('');
  $('#scnList').innerHTML = S.scenes.map((d, i) => `<div><b>${i + 1}</b><span title="${d ? esc(sceneName(d)) : ''}">${d ? esc(sceneName(d)) : 'Vacía'}</span>${d ? `<button class="b sm ghost" data-use="${i}" type="button">Usar</button>` : ''}<button class="b sm" data-save="${i}" type="button">${d ? 'Reemplazar' : 'Guardar'}</button></div>`).join('');
}
$('#scenes').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b) loadScene(+b.dataset.s); });
$('#scnList').addEventListener('click', e => { const u = e.target.closest('[data-use]'), s = e.target.closest('[data-save]'); if (u) loadScene(+u.dataset.use); if (s) saveScene(+s.dataset.save); });

/* ---------------- Controles y ajustes ---------------- */
const OUTF = { fs: v => v + ' px', speed: v => v + ' px/s', pw: v => v + ' %', ph: v => v + ' %', pbg: v => v + ' %', lookMix: v => v + ' %', gain: v => v + ' %', sysGain: v => v + ' %', pipSize: v => v + ' %', sharp: v => v + ' %', exp: v => (v > 0 ? '+' : '') + v, con: v => (v > 0 ? '+' : '') + v, sat: v => (v > 0 ? '+' : '') + v, temp: v => v > 0 ? `+${v} cálido` : v < 0 ? `${v} frío` : '0' };
function syncInputs() {
  $$('[data-k]').forEach(el => { const k = el.dataset.k; if (el.type === 'checkbox') el.checked = !!S[k]; else if (document.activeElement !== el || el.type === 'range') el.value = S[k]; });
  $$('[data-o]').forEach(el => { const k = el.dataset.o; el.textContent = OUTF[k] ? OUTF[k](S[k]) : S[k]; });
  $('#spdVal').textContent = S.speed;
  const seg = (id, v) => $$(id + ' [data-v]').forEach(b => { b.classList.toggle('on', b.dataset.v === v); b.setAttribute('aria-checked', b.dataset.v === v); });
  seg('#layoutSeg', S.layout); seg('#cornerSeg', S.corner); seg('#fmtSeg', S.fmt); seg('#posSeg', S.pos); seg('#qSeg', S.q);
}
function applySettings() {
  const r = document.documentElement.style;
  r.setProperty('--fs', S.fs + 'px'); r.setProperty('--pw', S.pw); r.setProperty('--ph', S.ph); r.setProperty('--pbg', S.pbg / 100); r.setProperty('--guide', guideFrac());
  const pr = $('#prompter'); pr.classList.toggle('center', S.pos === 'center'); pr.classList.toggle('bottom', S.pos === 'bottom');
  body.classList.toggle('prompt', !!S.prompt);
  body.classList.toggle('thirds', !!S.thirds); body.classList.toggle('safe', !!S.safe);
  body.classList.toggle('mirror-view', !!S.mirror && S.layout === 'cam');
  ['169', '916', '45', '11'].forEach(f => body.classList.toggle('fmt-' + f, S.fmt === f));
  $('#splitLine').hidden = !S.split || S.look === 'natural' && !needsGL();
  $('#pipOpts').hidden = S.layout !== 'pip';
  $('#promptBtn').classList.toggle('on', !!S.prompt);
  if (AU.mon) AU.mon.gain.value = S.monitor ? 1 : 0;
  if (AU.gain) routeMic();
  if (AU.sysG) AU.sysG.gain.value = S.sysGain / 100;
  sizePgm(); ensureSensor(); syncInputs(); renderRecInfo(); renderScenes();
}
$$('[data-k]').forEach(el => {
  el.addEventListener('input', () => {
    const k = el.dataset.k;
    if (el.type === 'checkbox') S[k] = el.checked;
    else if (el.type === 'range' || el.type === 'number') { const v = parseFloat(el.value); if (isNaN(v)) return; S[k] = el.type === 'number' ? clamp(v, +el.min || 0, +el.max || 9999) : v; }
    else S[k] = el.value;
    if (k === 'prompt' || k === 'pFlip') requestAnimationFrame(relayout);
    if (['fs', 'pw', 'ph'].includes(k)) { applySettings(); relayout(); } else applySettings();
    if (k === 'wpm' || k === 'target') renderBlockList();
    if (k === 'aProc' && AU.live) openMic();
    if (k === 'sensor' && S.sensor && isDemo()) $('#sensInfo').textContent = 'La ayuda de encuadre necesita tu cámara real.';
    save();
  });
});
function setLayout(v) {
  if ((v === 'screen' || v === 'pip' || v === 'split') && !scrStream) { toggleScreen(); return; }
  if ((v === 'pip' || v === 'split') && !camStream) { toast('Activa tu cámara para usar esa composición'); return; }
  S.layout = v; applySettings(); save();
}
function setFmt(v) { if (rec.on) { toast('No puedes cambiar el formato mientras grabas'); return; } S.fmt = v; CROP.cx = .5; CROP.cy = .5; applySettings(); save(); }
$('#layoutSeg').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) setLayout(b.dataset.v); });
$('#cornerSeg').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) { S.corner = b.dataset.v; applySettings(); save(); } });
$('#fmtSeg').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) setFmt(b.dataset.v); });
$('#posSeg').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) { S.pos = b.dataset.v; applySettings(); relayout(); save(); } });
$('#qSeg').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) { S.q = b.dataset.v; applySettings(); save(); } });
$$('.tabs button').forEach(b => b.addEventListener('click', () => setTab(b.dataset.tab)));
function setTab(t) { S.tab = t; $$('.tabs button').forEach(b => { b.classList.toggle('on', b.dataset.tab === t); b.setAttribute('aria-selected', b.dataset.tab === t); }); $$('.pane').forEach(p => p.classList.toggle('on', p.id === 't-' + t)); save(); }
$('#imgReset').onclick = () => { ['exp', 'con', 'sat', 'temp', 'sharp'].forEach(k => S[k] = 0); S.lookMix = 100; applySettings(); save(); toast('Ajustes de imagen restablecidos'); };
$('#camSel').addEventListener('change', e => { e.target.blur(); if (e.target.value) startCamera(e.target.value); });
$('#micSel').addEventListener('change', e => { S.micId = e.target.value; save(); e.target.blur(); if (!rec.on) openMic(); else toast('El micrófono cambia cuando detengas la grabación'); });
$('#refreshBtn').onclick = async () => { await listDevices(); toast('Lista actualizada'); };
$('#screenBtn').onclick = toggleScreen;
$('#startBtn').onclick = () => { ensureAC(); startAll(); };
$('#demoBtn').onclick = () => { ensureAC(); startDemoCam(); S.micId = 'demo'; openMic(); toast('Estás en modo de prueba: graba, cambia looks y prueba el teleprompter', 3200); };
$('#recBtn').onclick = toggleRec; $('#pauseBtn').onclick = pauseRec;
$('#pPlay').onclick = togglePlay; $('#pPrev').onclick = prevBlock; $('#pNext').onclick = nextBlock; $('#pRetake').onclick = retake;
$('#pSlow').onclick = () => setSpeed(-5); $('#pFast').onclick = () => setSpeed(5);
$('#promptBtn').onclick = () => setPrompt(!S.prompt);
$('#cleanBtn').onclick = toggleClean; $('#fsBtn').onclick = toggleFs;
$('#keysBtn').onclick = () => openModal('#keys');
$$('[data-close]').forEach(b => b.onclick = () => closeModal('#' + b.closest('.modal').id));
$$('.modal').forEach(m => m.addEventListener('click', e => { if (e.target === m && m.id !== 'editor') closeModal('#' + m.id); }));
document.addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.closest('.modal')) b.blur(); });
['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, () => { if (AU.ac && AU.ac.state === 'suspended') AU.ac.resume(); }, true));
if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) navigator.mediaDevices.addEventListener('devicechange', () => listDevices());

function toggleClean() { body.classList.toggle('clean'); setTimeout(relayout, 60); toast(body.classList.contains('clean') ? 'Pantalla limpia. H para ver los paneles' : 'Paneles visibles', 1200); }
function toggleFs() { try { if (!document.fullscreenElement) document.documentElement.requestFullscreen(); else document.exitFullscreen(); } catch (e) { toast('Pantalla completa no disponible'); } }
let idleT = null;
addEventListener('mousemove', () => { body.classList.remove('idle'); clearTimeout(idleT); idleT = setTimeout(() => body.classList.add('idle'), 2500); });
let wl = null;
async function wake() { try { if ('wakeLock' in navigator && !wl) { wl = await navigator.wakeLock.request('screen'); wl.addEventListener('release', () => { wl = null; }); } } catch (e) { /* no disponible */ } }

/* Teclado */
addEventListener('keydown', e => {
  if (edOpen) { if (e.key === 'Escape') { e.preventDefault(); closeEditor(); } return; }
  const open = $('.modal.on'); if (open) { if (e.key === 'Escape') closeModal('#' + open.id); return; }
  if ($('#takes').classList.contains('on')) { if (e.key === 'Escape') closeTakes(); return; }
  const t = e.target, tag = t.tagName;
  if (tag === 'TEXTAREA' || tag === 'SELECT' || (tag === 'INPUT' && !['range', 'checkbox', 'radio', 'button'].includes(t.type))) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  let h = true;
  switch (e.key) {
    case ' ': if (!e.repeat) togglePlay(); break;
    case 'ArrowUp': setSpeed(5); break;
    case 'ArrowDown': setSpeed(-5); break;
    case 'ArrowLeft': if (!e.repeat) prevBlock(); break;
    case 'ArrowRight': if (!e.repeat) nextBlock(); break;
    case 'r': case 'R': retake(); break;
    case 'Home': toStart(); break;
    case 'o': case 'O': if (!e.repeat) toggleRec(); break;
    case 'p': case 'P': pauseRec(); break;
    case 't': case 'T': setPrompt(!S.prompt); break;
    case 'e': case 'E': openEditor(); break;
    case 'l': case 'L': nextLook(); break;
    case 'c': case 'C': S.split = !S.split; applySettings(); save(); break;
    case 'g': case 'G': S.thirds = !S.thirds; applySettings(); save(); break;
    case 'm': case 'M': S.mirror = !S.mirror; applySettings(); save(); break;
    case 'h': case 'H': toggleClean(); break;
    case 'f': case 'F': toggleFs(); break;
    case '1': case '2': case '3': loadScene(+e.key - 1); break;
    case '?': openModal('#keys'); break;
    default: h = false;
  }
  if (h) e.preventDefault();
}, true);

/* ---------------- Bucle ---------------- */
let lastT = performance.now(), slow = 0;
function frame(t) {
  const dt = Math.min(100, t - lastT); lastT = t;
  if (demo && demo.draw && camStream === demo.stream) demo.draw();
  composite();
  runFace(t); drawFace();
  promptTick(dt);
  audioTick(t);
  const el = recElapsed();
  $('#tcTime').textContent = fmt(el, true); $('#hudTime').textContent = fmt(el);
  if (t - slow > 200) { slow = t; if (S.prompt) { updHud(); updTimers(); } }
}
function loop(t) { frame(t); requestAnimationFrame(loop); }
// Si la pestaña queda en segundo plano mientras grabas, seguimos dibujando lo mejor posible
setInterval(() => { if (document.hidden && rec.on) frame(performance.now()); }, 40);
addEventListener('resize', () => relayout());
if (window.ResizeObserver) new ResizeObserver(() => relayout()).observe(view);

/* ---------------- Arranque ---------------- */
applySettings(); setTab(S.tab || 'img');
renderScript(false); pos = blocks.length ? blocks[0].top : 0; applyPos(); updPlay();
renderLooks(); loadCubes(); loadTakes();
requestAnimationFrame(t => { lastT = t; loop(t); });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);
Tomas.on(m => { if (m && m.t === 'toma') loadTakes(); });
(async () => {
  if (/[?&]demo\b/.test(location.search)) { $('#demoBtn').click(); return; }
  try {
    if (navigator.permissions && navigator.permissions.query) {
      const p = await navigator.permissions.query({ name: 'camera' });
      if (p.state === 'granted') { startAll(); return; }
    }
  } catch (e) { /* sin API de permisos */ }
  listDevices();
})();
window.__rawcast = { S, get blocks() { return blocks; }, get rec() { return rec; }, get TAKES() { return TAKES; }, parse, parseCube, lookPx, needsGL, canDirect };
})();
