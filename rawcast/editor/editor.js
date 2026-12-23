/* RawCast · editor de video en el navegador. Tus archivos no se suben a ningún servidor. */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 9);
const KEY = 'rawcast-editor-v1', FPS = 30;
function fmtT(t, cs = true) { t = Math.max(0, t || 0); const m = Math.floor(t / 60), s = Math.floor(t % 60), c = Math.floor((t % 1) * 100); return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}${cs ? '.' + String(c).padStart(2, '0') : ''}`; }
let toastT; function toast(t, ms = 1800) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), ms); }

/* ================= Proyecto ================= */
const COLS = ['#F2B33D', '#FF453A', '#3DDC84', '#4DA3FF', '#B07CFF', '#FFFFFF'];
const COL_NAME = { '#F2B33D': 'Ámbar', '#FF453A': 'Rojo', '#3DDC84': 'Verde', '#4DA3FF': 'Azul', '#B07CFF': 'Morado', '#FFFFFF': 'Blanco' };
const blank = () => ({ v: 1, name: 'Proyecto sin título', fmt: '169', brand: { handle: '@tuusuario', col: '#F2B33D' }, media: [], vt: [], at: [], st: [], tt: [] });
let P = blank();
try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d && d.v === 1) P = { ...blank(), ...d, brand: { ...blank().brand, ...(d.brand || {}) } }; } catch (e) { /* sin almacenamiento */ }
const RT = {};
let sel = null, undo = [], redo = [], saveT;
function save() { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) { /* lleno */ } }, 300); }
function change(fn, prev) {
  const before = prev || JSON.stringify(P); fn && fn(); const after = JSON.stringify(P);
  if (after === before) { renderAll(); return; }
  undo.push(before); if (undo.length > 150) undo.shift(); redo = []; save(); renderAll();
}
function doUndo() { if (!undo.length) return; redo.push(JSON.stringify(P)); P = JSON.parse(undo.pop()); afterRestore(); toast('Deshecho', 800); }
function doRedo() { if (!redo.length) return; undo.push(JSON.stringify(P)); P = JSON.parse(redo.pop()); afterRestore(); toast('Rehecho', 800); }
function afterRestore() { stopSfx(); if (sel && !findClip(sel.t, sel.id)) sel = null; applyFmt(); save(); renderAll(); }
const TR = { v: 'vt', a: 'at', s: 'st', t: 'tt' };
const arr = t => P[TR[t]];
const findClip = (t, id) => arr(t).find(c => c.id === id);
const lenOf = (t, c) => t === 't' ? c.dur : c.out - c.in;
const mediaMeta = id => P.media.find(m => m.id === id);
function vStarts() { let s = 0; return P.vt.map(c => { const r = s; s += c.out - c.in; return r; }); }
function vAt(t) { let s = 0; for (let i = 0; i < P.vt.length; i++) { const c = P.vt[i], l = c.out - c.in; if (t >= s && t < s + l) return { c, i, start: s }; s += l; } return null; }
const vEnd = () => P.vt.reduce((a, c) => a + c.out - c.in, 0);
function totalDur() { let d = vEnd(); for (const c of P.at) d = Math.max(d, c.start + c.out - c.in); for (const c of P.st) d = Math.max(d, c.start + c.out - c.in); for (const c of P.tt) d = Math.max(d, c.start + c.dur); return d; }
function startOf(t, c) { if (t !== 'v') return c.start; return vStarts()[P.vt.indexOf(c)] || 0; }

/* ================= Audio ================= */
let AC = null, mix, monitor, recDest;
function ensureAudio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  AC = new (window.AudioContext || window.webkitAudioContext)();
  mix = AC.createGain(); monitor = AC.createGain(); mix.connect(monitor); monitor.connect(AC.destination);
  recDest = AC.createMediaStreamDestination(); mix.connect(recDest);
  for (const id in RT) attachAudio(RT[id]);
}
function attachAudio(r) { if (!AC || !r.el || r.type === 'image' || r.src) return; try { r.src = AC.createMediaElementSource(r.el); r.gain = AC.createGain(); r.src.connect(r.gain); r.gain.connect(mix); r.el.volume = 1; } catch (e) { /* ya conectado */ } }
function setGain(r, g) { if (r.gain) r.gain.gain.value = g; else if (r.el) r.el.volume = clamp(g, 0, 1); }

/* ================= Sonidos generados ================= */
const SFX = {
  whoosh: { name: 'Whoosh', sub: 'Transición rápida', dur: 1.2 },
  impacto: { name: 'Impacto', sub: 'Golpe grave para un dato fuerte', dur: 2.6 },
  riser: { name: 'Subida', sub: 'Tensión antes de revelar algo', dur: 3.6 },
  pop: { name: 'Pop', sub: 'Para textos y apariciones', dur: .35 },
  ding: { name: 'Ding', sub: 'Acierto, dato importante', dur: 1.4 },
  drone: { name: 'Fondo oscuro', sub: 'Ambiente tenso, en loop', dur: 10 },
  latido: { name: 'Latido', sub: 'Suspenso', dur: 4 },
  estatica: { name: 'Estática', sub: 'Radio, archivo, interferencia', dur: 3 },
  glitch: { name: 'Glitch', sub: 'Corte digital', dur: .8 },
  tictac: { name: 'Reloj', sub: 'Cuenta regresiva', dur: 4 }
};
const SFXBUF = {};
async function genSfx(key) {
  if (SFXBUF[key]) return SFXBUF[key];
  const sr = 44100, d = SFX[key].dur, ac = new OfflineAudioContext(2, Math.ceil(sr * d), sr);
  const out = ac.createGain(); out.connect(ac.destination);
  const noise = (len, brown) => { const b = ac.createBuffer(1, Math.ceil(sr * len), sr), x = b.getChannelData(0); let l = 0; for (let i = 0; i < x.length; i++) { const w = Math.random() * 2 - 1; if (brown) { l = (l + .02 * w) / 1.02; x[i] = l * 3.5; } else x[i] = w; } const s = ac.createBufferSource(); s.buffer = b; return s; };
  const env = (g, pts) => { g.gain.setValueAtTime(pts[0][1], pts[0][0]); for (let i = 1; i < pts.length; i++) g.gain.linearRampToValueAtTime(pts[i][1], pts[i][0]); };
  if (key === 'whoosh') {
    const n = noise(d), bp = ac.createBiquadFilter(), g = ac.createGain(), pan = ac.createStereoPanner();
    bp.type = 'bandpass'; bp.Q.value = 1.3; bp.frequency.setValueAtTime(250, 0); bp.frequency.exponentialRampToValueAtTime(3800, .55); bp.frequency.exponentialRampToValueAtTime(500, d);
    env(g, [[0, 0], [.45, .9], [d, 0]]); pan.pan.setValueAtTime(-.9, 0); pan.pan.linearRampToValueAtTime(.9, d);
    n.connect(bp); bp.connect(g); g.connect(pan); pan.connect(out); n.start();
  } else if (key === 'impacto') {
    const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(95, 0); o.frequency.exponentialRampToValueAtTime(32, .7);
    g.gain.setValueAtTime(.0001, 0); g.gain.exponentialRampToValueAtTime(1, .01); g.gain.exponentialRampToValueAtTime(.001, d); o.connect(g); g.connect(out); o.start(); o.stop(d);
    const n = noise(.6), lp = ac.createBiquadFilter(), g2 = ac.createGain(); lp.type = 'lowpass'; lp.frequency.value = 900; g2.gain.setValueAtTime(.7, 0); g2.gain.exponentialRampToValueAtTime(.001, .5); n.connect(lp); lp.connect(g2); g2.connect(out); n.start();
  } else if (key === 'riser') {
    const n = noise(d), hp = ac.createBiquadFilter(), g = ac.createGain(); hp.type = 'highpass'; hp.frequency.setValueAtTime(300, 0); hp.frequency.exponentialRampToValueAtTime(7000, d - .1);
    env(g, [[0, 0], [d - .15, .55], [d, 0]]); n.connect(hp); hp.connect(g); g.connect(out); n.start();
    const o = ac.createOscillator(), lp = ac.createBiquadFilter(), g2 = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(110, 0); o.frequency.exponentialRampToValueAtTime(880, d); lp.type = 'lowpass'; lp.frequency.value = 1800;
    env(g2, [[0, 0], [d - .15, .14], [d, 0]]); o.connect(lp); lp.connect(g2); g2.connect(out); o.start(); o.stop(d);
  } else if (key === 'pop') {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(380, 0); o.frequency.exponentialRampToValueAtTime(900, .06);
    g.gain.setValueAtTime(.0001, 0); g.gain.exponentialRampToValueAtTime(.8, .008); g.gain.exponentialRampToValueAtTime(.001, .3); o.connect(g); g.connect(out); o.start(); o.stop(d);
  } else if (key === 'ding') {
    [[1318.5, .6], [2637, .18], [3951, .08]].forEach(([f, a]) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.0001, 0); g.gain.exponentialRampToValueAtTime(a, .005); g.gain.exponentialRampToValueAtTime(.0005, d); o.connect(g); g.connect(out); o.start(); o.stop(d); });
  } else if (key === 'drone') {
    const lp = ac.createBiquadFilter(), g = ac.createGain(); lp.type = 'lowpass'; lp.frequency.value = 320; lp.Q.value = 4;
    const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = .15; lg.gain.value = 160; lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
    [[55, 'sawtooth'], [55.6, 'sawtooth'], [110.3, 'sine'], [82.4, 'triangle']].forEach(([f, t]) => { const o = ac.createOscillator(); o.type = t; o.frequency.value = f; o.connect(lp); o.start(); o.stop(d); });
    env(g, [[0, 0], [1.5, .22], [d - 1.5, .22], [d, 0]]); lp.connect(g); g.connect(out);
  } else if (key === 'latido') {
    for (let k = 0; k < 4; k++) [0, .28].forEach((off, j) => { const t = k * .86 + off, o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(62, t); o.frequency.exponentialRampToValueAtTime(38, t + .14); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(j ? .6 : .95, t + .012); g.gain.exponentialRampToValueAtTime(.001, t + .28); o.connect(g); g.connect(out); o.start(t); o.stop(t + .3); });
  } else if (key === 'estatica') {
    const b = ac.createBuffer(2, Math.ceil(sr * d), sr);
    for (let ch = 0; ch < 2; ch++) { const x = b.getChannelData(ch); let a = .3; for (let i = 0; i < x.length; i++) { if (i % 2205 === 0) a = .12 + Math.random() * .35; x[i] = (Math.random() * 2 - 1) * a + (Math.random() < .0009 ? (Math.random() * 2 - 1) * .9 : 0); const t = i / sr; if (t < .05) x[i] *= t / .05; if (t > d - .2) x[i] *= (d - t) / .2; } }
    const s = ac.createBufferSource(), bp = ac.createBiquadFilter(); s.buffer = b; bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = .4; s.connect(bp); bp.connect(out); s.start();
  } else if (key === 'glitch') {
    const b = ac.createBuffer(2, Math.ceil(sr * d), sr);
    for (let ch = 0; ch < 2; ch++) { const x = b.getChannelData(ch); let f = 200, mode = 0; for (let i = 0; i < x.length; i++) { if (i % Math.floor(sr * .05) === 0) { f = 80 + Math.random() * 1800; mode = Math.random() < .4 ? 1 : Math.random() < .5 ? 2 : 0; } const t = i / sr; x[i] = mode === 1 ? (Math.random() * 2 - 1) * .5 : mode === 2 ? 0 : (Math.sin(2 * Math.PI * f * t) > 0 ? .35 : -.35); } }
    const s = ac.createBufferSource(); s.buffer = b; s.connect(out); s.start();
  } else if (key === 'tictac') {
    for (let k = 0; k < 8; k++) { const t = k * .5, n = noise(.03), bp = ac.createBiquadFilter(), g = ac.createGain(); bp.type = 'bandpass'; bp.frequency.value = k % 2 ? 2200 : 3200; bp.Q.value = 8; g.gain.setValueAtTime(.9, t); g.gain.exponentialRampToValueAtTime(.001, t + .03); n.connect(bp); bp.connect(g); g.connect(out); n.start(t); }
  }
  const buf = await ac.startRendering(); SFXBUF[key] = buf; return buf;
}
Object.keys(SFX).forEach(k => genSfx(k).catch(() => {}));
let previewNode = null;
async function previewSfx(k) { ensureAudio(); const b = await genSfx(k); if (previewNode) try { previewNode.stop(); } catch (e) { /* ya paró */ } const s = AC.createBufferSource(); s.buffer = b; s.connect(AC.destination); s.start(); previewNode = s; }

/* ================= Plantillas de texto ================= */
const TPL = {
  titulo: { name: 'Título', sub: 'Grande y al centro', text: 'Tu título aquí', dur: 3 },
  rotulo: { name: 'Nombre y cargo', sub: 'Para presentar a alguien', text: 'Tu nombre\nLo que haces', dur: 4 },
  subtitulo: { name: 'Subtítulo', sub: 'Texto abajo, fácil de leer', text: 'Escribe aquí lo que dices', dur: 3 },
  etiqueta: { name: 'Dato', sub: 'Primera línea: etiqueta. Segunda: el dato', text: 'DATO\nEscribe aquí el dato', dur: 4 },
  aviso: { name: 'Aviso', sub: 'Pequeño, arriba: patrocinado, recreación', text: 'Patrocinado', dur: 4 },
  firma: { name: 'Tu usuario', sub: 'Esquina, todo el video', text: '', dur: 6 },
  intro: { name: 'Intro', sub: 'Pantalla negra con título', text: 'Nombre del video\nEpisodio 1', dur: 3.5 },
  cierre: { name: 'Cierre', sub: 'Llamado a seguirte', text: 'Sígueme para más\n', dur: 5 }
};

/* ================= Medios ================= */
const host = $('#media-host');
function typeOf(f) { const t = f.type || ''; return t.startsWith('video') ? 'video' : t.startsWith('audio') ? 'audio' : t.startsWith('image') ? 'image' : /\.(mp4|mov|m4v|webm|mkv)$/i.test(f.name) ? 'video' : /\.(mp3|wav|m4a|aac|ogg)$/i.test(f.name) ? 'audio' : /\.(jpe?g|png|webp|gif)$/i.test(f.name) ? 'image' : null; }
function loadEl(type, url) {
  return new Promise((res, rej) => {
    if (type === 'image') { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = url; return; }
    const el = document.createElement(type === 'video' ? 'video' : 'audio');
    el.preload = 'auto'; el.playsInline = true; el.crossOrigin = 'anonymous';
    el.onloadedmetadata = () => {
      if (el.duration === Infinity) { el.currentTime = 1e7; el.ondurationchange = () => { if (isFinite(el.duration)) { el.ondurationchange = null; el.currentTime = 0; res(el); } }; return; }
      res(el);
    };
    el.onerror = () => rej(el.error); el.src = url; host.appendChild(el);
  });
}
function thumbOf(el, type) {
  return new Promise(res => {
    const mk = () => { try { const c = document.createElement('canvas'), w = 160, h = 90; c.width = w; c.height = h; const g = c.getContext('2d'), sw = el.videoWidth || el.naturalWidth, sh = el.videoHeight || el.naturalHeight, r = w / h; let cw = sw, ch = sw / r; if (ch > sh) { ch = sh; cw = sh * r; } g.drawImage(el, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, w, h); res(c.toDataURL('image/jpeg', .7)); } catch (e) { res(''); } };
    if (type === 'image') return mk();
    const done = () => { el.removeEventListener('seeked', done); mk(); el.currentTime = 0; };
    el.addEventListener('seeked', done); el.currentTime = Math.min(1, (el.duration || 2) / 3);
    setTimeout(() => { el.removeEventListener('seeked', done); res(''); }, 4000);
  });
}
async function addFile(f, opts = {}) {
  const type = typeOf(f);
  if (!type) { toast(`No reconozco el tipo de “${f.name}”`); return null; }
  let meta = opts.tomaId ? P.media.find(m => m.tomaId === opts.tomaId) : P.media.find(m => m.name === f.name && m.size === f.size);
  const url = URL.createObjectURL(f);
  let el;
  try { el = await loadEl(type, url); } catch (e) { toast(`No se pudo abrir “${f.name}”. Si es .MOV o HEVC, conviértelo a MP4 o prueba en Chrome.`, 4200); URL.revokeObjectURL(url); return null; }
  const w = el.videoWidth || el.naturalWidth || 0, h = el.videoHeight || el.naturalHeight || 0;
  const duration = type === 'image' ? 0 : (isFinite(el.duration) ? el.duration : 0);
  const fresh = !meta;
  if (fresh) meta = { id: uid(), name: f.name, size: f.size, type, duration, w, h };
  Object.assign(meta, { duration, w, h, type });
  if (opts.tomaId) { meta.tomaId = opts.tomaId; meta.toma = true; }
  if (RT[meta.id] && RT[meta.id].url) { try { URL.revokeObjectURL(RT[meta.id].url); RT[meta.id].el.remove && RT[meta.id].el.remove(); } catch (e) { /* nada */ } }
  RT[meta.id] = { type, el, url, w, h, thumb: '' };
  attachAudio(RT[meta.id]);
  if (type !== 'audio') RT[meta.id].thumb = await thumbOf(el, type);
  if (fresh) change(() => P.media.push(meta)); else { save(); renderAll(); if (!opts.quiet) toast(`Reconectado: ${f.name}`, 1300); }
  if (opts.insert) insertMedia(meta.id);
  return meta;
}
async function addFiles(list) { ensureAudio(); for (const f of list) await addFile(f); }
function insertMedia(mid) {
  const m = mediaMeta(mid); if (!m) return;
  if (!RT[mid]) { toast('Primero vuelve a importar ese archivo'); return; }
  if (m.type === 'audio') { change(() => { const c = { id: uid(), mid, start: T, in: 0, out: m.duration, vol: .6, fadeIn: .5, fadeOut: 1 }; P.at.push(c); sel = { t: 'a', id: c.id }; }); return; }
  const c = m.type === 'image'
    ? { id: uid(), mid, in: 0, out: 5, cropX: .5, filter: 'none', grain: false, vignette: true, kb: true, fadeIn: 0, fadeOut: 0, fadeCol: 'black', vol: 1, mute: true }
    : { id: uid(), mid, in: 0, out: m.duration, cropX: .5, filter: 'none', grain: false, vignette: false, kb: false, fadeIn: 0, fadeOut: 0, fadeCol: 'black', vol: 1, mute: false };
  change(() => { insertV(c); sel = { t: 'v', id: c.id }; });
}
function insertV(c) {
  const hit = vAt(T); if (!hit) { P.vt.push(c); return; }
  const off = T - hit.start; if (off < .05) { P.vt.splice(hit.i, 0, c); return; }
  if (hit.c.out - hit.c.in - off < .05) { P.vt.splice(hit.i + 1, 0, c); return; }
  const [a, b] = splitV(hit.c, off); P.vt.splice(hit.i, 1, a, c, b);
}
function splitV(c, off) {
  const a = { ...c, id: uid(), out: c.in + off, fadeOut: 0 }, b = { ...c, id: uid(), in: c.in + off, fadeIn: 0 };
  const m = mediaMeta(c.mid); if (m && m.type === 'image') { a.in = 0; a.out = off; b.in = 0; b.out = c.out - c.in - off; }
  return [a, b];
}

/* ================= Edición ================= */
function splitAt() {
  let tg = sel && findClip(sel.t, sel.id), t = sel && sel.t;
  if (tg) { const s = startOf(t, tg), l = lenOf(t, tg); if (T <= s + .05 || T >= s + l - .05) tg = null; }
  if (!tg) { const h = vAt(T); if (!h) { toast('No hay ningún clip en el cursor'); return; } tg = h.c; t = 'v'; }
  change(() => {
    if (t === 'v') { const i = P.vt.indexOf(tg), off = T - vStarts()[i], [a, b] = splitV(tg, off); P.vt.splice(i, 1, a, b); sel = { t: 'v', id: b.id }; }
    else if (t === 't') { const off = T - tg.start, b = { ...tg, id: uid(), start: T, dur: tg.dur - off }; tg.dur = off; P.tt.push(b); sel = { t, id: b.id }; }
    else { const off = T - tg.start, b = { ...tg, id: uid(), start: T, in: tg.in + off, fadeIn: 0 }; tg.out = tg.in + off; tg.fadeOut = 0; arr(t).push(b); sel = { t, id: b.id }; }
  });
  toast('Cortado', 700);
}
function delSel() { if (!sel) { toast('Selecciona un clip primero'); return; } const a = arr(sel.t), i = a.findIndex(c => c.id === sel.id); if (i < 0) return; change(() => { a.splice(i, 1); sel = null; }); }
function dupSel() {
  if (!sel) return; const c = findClip(sel.t, sel.id); if (!c) return;
  change(() => { const d = { ...JSON.parse(JSON.stringify(c)), id: uid() }; if (sel.t === 'v') P.vt.splice(P.vt.indexOf(c) + 1, 0, d); else { d.start = c.start + lenOf(sel.t, c); arr(sel.t).push(d); } sel = { t: sel.t, id: d.id }; });
}
function addText(key) {
  const tp = TPL[key];
  change(() => {
    const c = { id: uid(), tpl: key, text: key === 'firma' ? (P.brand.handle || '@tuusuario') : key === 'cierre' ? 'Sígueme para más\n' + (P.brand.handle || '') : tp.text, start: key === 'firma' ? 0 : T, dur: key === 'firma' ? Math.max(3, vEnd() || tp.dur) : tp.dur, pos: 'auto' };
    P.tt.push(c); sel = { t: 't', id: c.id };
  });
}
async function addSfx(key) { ensureAudio(); await genSfx(key); change(() => { const c = { id: uid(), sfx: key, start: T, in: 0, out: SFX[key].dur, vol: .8, fadeIn: 0, fadeOut: 0 }; P.st.push(c); sel = { t: 's', id: c.id }; }); }
function cuts() { const r = [...vStarts(), vEnd()]; P.tt.forEach(c => r.push(c.start, c.start + c.dur)); return [...new Set(r.map(x => +x.toFixed(3)))].sort((a, b) => a - b); }

/* ================= Reproducción ================= */
let T = 0, playing = false, lastNow = performance.now(), exporting = false;
function play() { ensureAudio(); if (T >= totalDur() - .02) T = 0; if (!totalDur()) { toast('Agrega algo a la línea de tiempo'); return; } playing = true; $('#playBtn').textContent = '❚❚ Pausa'; }
function pause() { playing = false; stopSfx(); $('#playBtn').textContent = '▶ Reproducir'; for (const id in RT) { const r = RT[id]; if (r.el && r.type !== 'image' && !r.el.paused) r.el.pause(); } }
const togglePlay = () => playing ? pause() : play();
function seek(t) { T = clamp(t, 0, Math.max(0, totalDur())); stopSfx(); }
const sfxNodes = new Map();
function stopSfx() { sfxNodes.forEach(n => { try { n.src.stop(); } catch (e) { /* ya paró */ } }); sfxNodes.clear(); }
function fadeK(c, o, len) { let k = 1; if (c.fadeIn > 0) k = Math.min(k, clamp(o / c.fadeIn, 0, 1)); if (c.fadeOut > 0) k = Math.min(k, clamp((len - o) / c.fadeOut, 0, 1)); return k; }
function sync() {
  const active = new Set(), h = vAt(T);
  if (h) {
    const c = h.c, r = RT[c.mid];
    if (r && r.type === 'video') {
      const el = r.el, want = c.in + (T - h.start); active.add(el);
      if (playing) { if (!el.seeking && Math.abs(el.currentTime - want) > .3) el.currentTime = want; if (el.paused) el.play().catch(() => {}); }
      else { if (!el.paused) el.pause(); if (!el.seeking && Math.abs(el.currentTime - want) > .02) el.currentTime = want; }
      setGain(r, c.mute ? 0 : c.vol * fadeK(c, T - h.start, c.out - c.in));
    }
    const nx = P.vt[h.i + 1];
    if (nx && h.start + (c.out - c.in) - T < 1) { const nr = RT[nx.mid]; if (nr && nr.type === 'video' && (!r || nr.el !== r.el)) { active.add(nr.el); if (!nr.el.paused) nr.el.pause(); setGain(nr, 0); if (!nr.el.seeking && Math.abs(nr.el.currentTime - nx.in) > .05) nr.el.currentTime = nx.in; } }
  }
  for (const a of P.at) {
    const r = RT[a.mid]; if (!r || !r.el) continue;
    const len = a.out - a.in, o = T - a.start;
    if (o >= 0 && o < len) { active.add(r.el); const want = a.in + o; if (playing) { if (!r.el.seeking && Math.abs(r.el.currentTime - want) > .3) r.el.currentTime = want; if (r.el.paused) r.el.play().catch(() => {}); } else if (!r.el.paused) r.el.pause(); setGain(r, a.vol * fadeK(a, o, len)); }
  }
  for (const id in RT) { const r = RT[id]; if (r.el && r.type !== 'image' && !active.has(r.el)) { if (!r.el.paused) r.el.pause(); setGain(r, 0); } }
  if (!playing || !AC) { if (sfxNodes.size) stopSfx(); return; }
  for (const c of P.st) {
    const buf = SFXBUF[c.sfx]; if (!buf) continue;
    const len = c.out - c.in, o = T - c.start, on = o >= 0 && o < len;
    if (on && !sfxNodes.has(c.id)) { const src = AC.createBufferSource(), g = AC.createGain(); src.buffer = buf; src.loop = c.sfx === 'drone'; g.gain.value = c.vol * (c.fadeIn ? .0001 : 1); src.connect(g); g.connect(mix); src.start(0, (c.in + o) % buf.duration); sfxNodes.set(c.id, { src, g }); }
    else if (!on && sfxNodes.has(c.id)) { try { sfxNodes.get(c.id).src.stop(); } catch (e) { /* nada */ } sfxNodes.delete(c.id); }
    if (on && sfxNodes.has(c.id)) sfxNodes.get(c.id).g.gain.value = c.vol * fadeK(c, o, len);
  }
}

/* ================= Render ================= */
const cv = $('#cv'), g = cv.getContext('2d');
const FILTERS = { none: 'none', cine: 'contrast(1.12) saturate(.85) brightness(.96)', noche: 'contrast(1.18) brightness(.84) saturate(.6)', byn: 'grayscale(1) contrast(1.2) brightness(.95)', archivo: 'sepia(.55) contrast(1.08) brightness(.92) saturate(.85)', contraste: 'contrast(1.35) saturate(1.1)', frio: 'saturate(.65) contrast(1.1) brightness(.92) hue-rotate(-12deg)', calido: 'sepia(.18) saturate(1.15) brightness(1.02)' };
const FILTER_NAME = { none: 'Original', cine: 'Cine', noche: 'Noche', byn: 'Blanco y negro', archivo: 'Archivo viejo', contraste: 'Contraste alto', frio: 'Frío', calido: 'Cálido' };
const grainTiles = [...Array(4)].map(() => { const c = document.createElement('canvas'); c.width = c.height = 220; const x = c.getContext('2d'), d = x.createImageData(220, 220); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); return c; });
let grainPats = null, vigCache = null, frameN = 0;
const srcReady = r => r && r.el && (r.type === 'image' ? r.el.complete : r.el.readyState >= 2);
const acc = () => P.brand.col || '#F2B33D';
function draw() {
  const W = cv.width, H = cv.height; frameN++;
  const h = vAt(T);
  if (h) {
    const c = h.c, r = RT[c.mid];
    if (r && !srcReady(r) && playing) return;
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    if (r && srcReady(r)) {
      const o = T - h.start, len = c.out - c.in;
      const sw = r.w || r.el.videoWidth || r.el.naturalWidth, sh = r.h || r.el.videoHeight || r.el.naturalHeight, ratio = W / H;
      let cw, ch; if (sw / sh > ratio) { ch = sh; cw = sh * ratio; } else { cw = sw; ch = sw / ratio; }
      if (r.type === 'image' && c.kb) { const s = 1 + .12 * clamp(o / len, 0, 1); cw /= s; ch /= s; }
      const sx = (sw - cw) * clamp(c.cropX ?? .5, 0, 1), sy = (sh - ch) / 2;
      g.filter = FILTERS[c.filter] || 'none';
      try { g.drawImage(r.el, sx, sy, cw, ch, 0, 0, W, H); } catch (e) { /* cuadro omitido */ }
      g.filter = 'none';
      if (c.vignette) { if (!vigCache || vigCache.w !== W || vigCache.h !== H) { const gr = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .35, W / 2, H / 2, Math.hypot(W, H) * .55); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.7)'); vigCache = { w: W, h: H, gr }; } g.fillStyle = vigCache.gr; g.fillRect(0, 0, W, H); }
      if (c.grain) { if (!grainPats) grainPats = grainTiles.map(t => g.createPattern(t, 'repeat')); g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = .22; g.fillStyle = grainPats[frameN % 4]; g.fillRect(0, 0, W, H); g.restore(); }
      const k = fadeK(c, o, len);
      if (k < 1) { g.globalAlpha = 1 - k; g.fillStyle = c.fadeCol === 'brand' ? acc() : c.fadeCol === 'white' ? '#fff' : '#000'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    } else {
      const m = mediaMeta(c.mid), u = Math.min(W, H);
      g.fillStyle = '#F2B33D'; g.font = `600 ${Math.round(u * .035)}px Archivo, sans-serif`; g.textAlign = 'center';
      g.fillText(r ? 'Cargando…' : `Falta el archivo: ${m ? m.name : ''}`, W / 2, H / 2);
      if (!r) { g.fillStyle = '#9AA1AB'; g.font = `400 ${Math.round(u * .025)}px Archivo, sans-serif`; g.fillText('Vuelve a importarlo en Medios y se reconecta solo', W / 2, H / 2 + u * .06); }
    }
  } else {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    if (!P.vt.length && !P.tt.length) {
      const u = Math.min(W, H); g.textAlign = 'center';
      g.fillStyle = '#ECEAE4'; g.font = `700 ${Math.round(u * .05)}px Archivo, sans-serif`; g.fillText('RawCast Editor', W / 2, H / 2);
      g.fillStyle = '#9AA1AB'; g.font = `400 ${Math.round(u * .026)}px Archivo, sans-serif`; g.fillText('Importa tus tomas en Medios para empezar', W / 2, H / 2 + u * .065);
    }
  }
  for (const c of P.tt) { const o = T - c.start; if (o >= 0 && o < c.dur) drawText(c, o); }
}
function wrap(text, maxW) {
  const out = [];
  for (const para of String(text).split('\n')) { const ws = para.split(/\s+/); let line = ''; for (const w of ws) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; } out.push(line); }
  return out;
}
function drawText(c, o) {
  const W = cv.width, H = cv.height, V = H > W, u = Math.min(W, H) / 1080, A = acc();
  const a = (!playing && !exporting) ? 1 : clamp(Math.min(o / .3, (c.dur - o) / .3), 0, 1), slide = (1 - a) * 24 * u;
  const F = (w, s, wd = 100) => `${w} ${Math.round(s * u)}px Archivo, "Helvetica Neue", Arial, sans-serif`;
  const yFor = def => c.pos === 'top' ? (V ? 300 * u : 90 * u) : c.pos === 'center' ? H / 2 : c.pos === 'bottom' ? (V ? H * .64 : H - 230 * u) : def;
  g.save(); g.globalAlpha = a; g.textBaseline = 'top'; g.textAlign = 'left';
  const k = c.tpl;
  if (k === 'aviso') {
    g.font = F(700, 30); const t = c.text, tw = g.measureText(t).width, x = 60 * u - slide, y = yFor(V ? 260 * u : 60 * u);
    g.fillStyle = 'rgba(0,0,0,.72)'; roundR(x, y, tw + 56 * u, 58 * u, 10 * u); g.fill();
    g.fillStyle = A; g.beginPath(); g.arc(x + 24 * u, y + 29 * u, 7 * u, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.fillText(t, x + 40 * u, y + 14 * u);
  } else if (k === 'etiqueta') {
    const [lab, ...rest] = c.text.split('\n'), maxW = V ? W - 140 * u : W * .42;
    g.font = F(500, 40); const lines = wrap(rest.join('\n') || ' ', maxW - 50 * u);
    const bh = 76 * u + lines.length * 50 * u + 18 * u, x = 60 * u - slide, y = yFor(V ? H * .6 : H - 120 * u - bh);
    let bw = 0; lines.forEach(l => bw = Math.max(bw, g.measureText(l).width)); g.font = F(800, 26); bw = Math.max(bw, g.measureText(lab).width) + 64 * u;
    g.fillStyle = 'rgba(10,10,12,.82)'; roundR(x, y, bw, bh, 12 * u); g.fill();
    g.fillStyle = A; g.fillRect(x, y + 16 * u, 6 * u, bh - 32 * u);
    g.fillText(lab.toUpperCase(), x + 32 * u, y + 26 * u);
    g.font = F(500, 40); g.fillStyle = '#fff'; lines.forEach((l, i) => g.fillText(l, x + 32 * u, y + 74 * u + i * 50 * u));
  } else if (k === 'rotulo') {
    const [l1, ...rest] = c.text.split('\n'), x = 70 * u - slide, y = yFor(V ? H * .66 : H - 260 * u);
    g.font = F(700, 52); const w1 = g.measureText(l1).width; g.font = F(500, 32); const l2 = rest.join(' '), w2 = l2 ? g.measureText(l2).width : 0;
    const bw = Math.max(w1, w2) + 60 * u;
    g.fillStyle = 'rgba(10,10,12,.85)'; roundR(x, y, bw, 80 * u, 10 * u); g.fill();
    g.fillStyle = '#fff'; g.font = F(700, 52); g.fillText(l1, x + 30 * u, y + 13 * u);
    if (l2) { g.fillStyle = A; roundR(x, y + 88 * u, w2 + 48 * u, 52 * u, 8 * u); g.fill(); g.fillStyle = luma(A) > .6 ? '#111' : '#fff'; g.font = F(500, 32); g.fillText(l2, x + 24 * u, y + 97 * u); }
  } else if (k === 'titulo') {
    g.textAlign = 'center'; g.font = F(800, V ? 82 : 78);
    const lines = wrap(c.text, W - (V ? 140 : 300) * u), lh = (V ? 96 : 92) * u, tot = lines.length * lh, y0 = yFor(H / 2) - tot / 2 + slide;
    g.fillStyle = '#fff'; g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = 22 * u;
    lines.forEach((l, i) => g.fillText(l, W / 2, y0 + i * lh));
    g.shadowBlur = 0; g.fillStyle = A; g.fillRect(W / 2 - 60 * u, y0 + tot + 20 * u, 120 * u, 7 * u);
  } else if (k === 'firma') {
    g.textAlign = 'right'; g.font = F(700, 30);
    const x = W - 60 * u, y = c.pos === 'auto' ? (V ? H - 430 * u : H - 92 * u) : yFor(0), tw = g.measureText(c.text).width;
    g.fillStyle = 'rgba(0,0,0,.55)'; roundR(x - tw - 64 * u, y - 14 * u, tw + 84 * u, 60 * u, 30 * u); g.fill();
    g.fillStyle = A; g.beginPath(); g.arc(x - tw - 34 * u, y + 16 * u, 8 * u, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.fillText(c.text, x, y + slide * .3);
  } else if (k === 'intro' || k === 'cierre') {
    g.fillStyle = '#0B0B0C'; g.fillRect(0, 0, W, H);
    const [l1, ...rest] = c.text.split('\n');
    g.textAlign = 'center'; g.font = F(800, k === 'intro' ? (V ? 84 : 100) : (V ? 64 : 72));
    const lines = wrap(l1, W - 160 * u), lh = (k === 'intro' ? (V ? 100 : 118) : 86) * u, y0 = H / 2 - lines.length * lh / 2 - 30 * u + slide;
    g.fillStyle = '#fff'; lines.forEach((l, i) => g.fillText(l, W / 2, y0 + i * lh));
    const yy = y0 + lines.length * lh + 26 * u; g.fillStyle = A; g.fillRect(W / 2 - 50 * u, yy, 100 * u, 6 * u);
    const sub = rest.join(' ').trim(); if (sub) { g.font = F(500, 34); g.fillStyle = '#B8BDC4'; g.fillText(sub, W / 2, yy + 34 * u); }
  } else {
    g.textAlign = 'center'; g.font = F(700, 56);
    const lines = wrap(c.text, W - 160 * u), lh = 70 * u, y0 = yFor(V ? H * .62 : H - 160 * u - lines.length * lh) + slide;
    g.fillStyle = '#fff'; g.lineWidth = 9 * u; g.strokeStyle = 'rgba(0,0,0,.85)'; g.lineJoin = 'round';
    lines.forEach((l, i) => { g.strokeText(l, W / 2, y0 + i * lh); g.fillText(l, W / 2, y0 + i * lh); });
  }
  g.restore();
}
function roundR(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function luma(hex) { const n = parseInt(hex.slice(1), 16); return (.2126 * (n >> 16 & 255) + .7152 * (n >> 8 & 255) + .0722 * (n & 255)) / 255; }

/* ================= Bucle ================= */
function tick(now) {
  const dt = Math.min(.1, (now - lastNow) / 1000); lastNow = now;
  if (playing) {
    const h = vAt(T); let adv = false;
    if (h) { const r = RT[h.c.mid]; if (r && r.type === 'video' && !r.el.paused && !r.el.seeking && r.el.readyState >= 2) { const nt = h.start + (r.el.currentTime - h.c.in); if (nt >= T - .05 && nt <= T + .5) { T = nt; adv = true; } } }
    if (!adv) T += dt;
    const D = totalDur(); if (T >= D) { T = D; pause(); if (exporting) finishExport(); }
  }
  sync(); draw(); uiTick();
  requestAnimationFrame(tick);
}

/* ================= Línea de tiempo ================= */
let pps = 40;
const tlInner = $('#tlInner'), tlScroll = $('#tlScroll');
const trackEl = t => tlInner.querySelector(`.trk[data-t="${t}"]`);
function renderTL() {
  const D = totalDur(), W = Math.max(tlScroll.clientWidth, (D + 30) * pps);
  tlInner.style.width = W + 'px';
  const step = [.5, 1, 2, 5, 10, 15, 30, 60, 120, 300].find(s => s * pps >= 70) || 600;
  let rh = ''; for (let t = 0; t * pps < W; t += step) rh += `<div class="tick" style="left:${t * pps}px">${fmtT(t, step < 1)}</div>`;
  $('#ruler').innerHTML = rh;
  const starts = vStarts(), lanes = {};
  for (const t of ['a', 's', 't']) {
    const ends = [], sorted = [...arr(t)].sort((x, y) => x.start - y.start);
    for (const c of sorted) { let ln = ends.findIndex(e => e <= c.start + .001); if (ln < 0) { ln = ends.length; ends.push(0); } ends[ln] = c.start + lenOf(t, c); lanes[c.id] = ln; }
    lanes['n_' + t] = Math.max(1, ends.length);
  }
  const clipHtml = (t, c, s) => {
    const l = lenOf(t, c), sl = sel && sel.t === t && sel.id === c.id ? ' sel' : '';
    let cls = 'clip c-' + t + sl, label = '', style = `left:${s * pps}px;width:${Math.max(3, l * pps)}px;`;
    if (t !== 'v') { const n = lanes['n_' + t], ln = lanes[c.id] || 0, Ht = trackEl(t).clientHeight - 8, hh = Ht / n; style += `top:${4 + ln * hh}px;bottom:auto;height:${hh - 2}px;`; }
    if (t === 'v') { const m = mediaMeta(c.mid), r = RT[c.mid]; if (!r) cls += ' missing'; if (m && m.type === 'image') cls += ' img'; if (r && r.thumb) style += `background-image:url(${r.thumb});`; label = (m ? m.name : '?') + (c.filter && c.filter !== 'none' ? ' · ' + FILTER_NAME[c.filter] : ''); }
    else if (t === 'a') { const m = mediaMeta(c.mid); if (!RT[c.mid]) cls += ' missing'; label = '♪ ' + (m ? m.name : ''); }
    else if (t === 's') label = SFX[c.sfx] ? SFX[c.sfx].name : c.sfx;
    else label = (TPL[c.tpl] ? TPL[c.tpl].name + ': ' : '') + c.text.replace(/\n/g, ' ');
    const fi = c.fadeIn > 0 ? `<i class="fi" style="width:${c.fadeIn * pps}px"></i>` : '', fo = c.fadeOut > 0 ? `<i class="fo" style="width:${c.fadeOut * pps}px"></i>` : '';
    return `<div class="${cls}" data-t="${t}" data-id="${c.id}" style="${style}">${t === 'v' ? '<i class="shade"></i>' : ''}${fi}${fo}<span>${esc(label)}</span></div>`;
  };
  trackEl('v').innerHTML = P.vt.map((c, i) => clipHtml('v', c, starts[i])).join('');
  trackEl('a').innerHTML = P.at.map(c => clipHtml('a', c, c.start)).join('');
  trackEl('s').innerHTML = P.st.map(c => clipHtml('s', c, c.start)).join('');
  trackEl('t').innerHTML = P.tt.map(c => clipHtml('t', c, c.start)).join('');
}
function setZoom(v, keepT) { const an = keepT ?? T, before = an * pps - tlScroll.scrollLeft; pps = clamp(v, 2, 300); $('#zoom').value = pps; renderTL(); tlScroll.scrollLeft = an * pps - before; }
function fitZoom() { const D = totalDur() || 30; setZoom((tlScroll.clientWidth - 40) / D, 0); tlScroll.scrollLeft = 0; }
let lastTc = '';
function uiTick() {
  $('#ph').style.left = T * pps + 'px';
  const s = `${fmtT(T)} <small>/ ${fmtT(totalDur())}</small>`; if (s !== lastTc) { lastTc = s; $('#tc').innerHTML = s; }
  if (playing) { const x = T * pps; if (x > tlScroll.scrollLeft + tlScroll.clientWidth - 60 || x < tlScroll.scrollLeft) tlScroll.scrollLeft = x - 60; }
  if (exporting) { const D = totalDur(); $('#progTxt').textContent = `${fmtT(T, false)} / ${fmtT(D, false)}`; $('#progBar').style.width = (D ? T / D * 100 : 0) + '%'; }
}
let drag = null, scrub = false;
const xToT = e => { const r = tlInner.getBoundingClientRect(); return Math.max(0, (e.clientX - r.left) / pps); };
function snap(v, ex) { const pts = [0, T, ...vStarts(), vEnd()]; for (const k of ['a', 's', 't']) for (const c of arr(k)) if (c.id !== ex) pts.push(c.start, c.start + lenOf(k, c)); const th = 8 / pps; let best = v, bd = th; for (const p of pts) { const d = Math.abs(p - v); if (d < bd) { bd = d; best = p; } } return best; }
tlInner.addEventListener('pointerdown', e => {
  if (e.button !== 0) return;
  const el = e.target.closest('.clip'); tlInner.setPointerCapture(e.pointerId);
  if (!el) { scrub = true; if (playing) pause(); seek(xToT(e)); if (!e.target.closest('#ruler')) { sel = null; renderTL(); renderInsp(); } return; }
  const t = el.dataset.t, id = el.dataset.id, c = findClip(t, id); if (!c) return;
  sel = { t, id };
  const r = el.getBoundingClientRect(), x = e.clientX - r.left, mode = x < 8 ? 'l' : x > r.width - 8 ? 'r' : 'm';
  drag = { t, id, mode, x0: e.clientX, o: JSON.parse(JSON.stringify(c)), snap: JSON.stringify(P), moved: false, idx: P.vt.indexOf(c) };
  renderTL(); renderInsp(); drag.el = tlInner.querySelector(`.clip[data-id="${id}"]`);
});
tlInner.addEventListener('pointermove', e => {
  if (scrub) { seek(xToT(e)); return; }
  if (!drag) return;
  const dx = e.clientX - drag.x0; if (Math.abs(dx) > 3) drag.moved = true; if (!drag.moved) return;
  const d = dx / pps, c = findClip(drag.t, drag.id), o = drag.o, t = drag.t; if (!c) return;
  const m = c.mid ? mediaMeta(c.mid) : null, isImg = m && m.type === 'image';
  const maxOut = t === 's' ? (c.sfx === 'drone' ? 600 : SFX[c.sfx].dur) : isImg ? 3600 : (m ? m.duration || 3600 : 3600);
  if (t === 'v') {
    if (drag.mode === 'm') {
      if (drag.el) { drag.el.style.transform = `translateX(${dx}px)`; drag.el.style.opacity = .75; drag.el.style.zIndex = 9; }
      const st = vStarts(), mid = st[drag.idx] + d + (o.out - o.in) / 2;
      let ni = 0; P.vt.forEach((k, i) => { if (i !== drag.idx && mid > st[i] + (k.out - k.in) / 2) ni++; }); drag.ni = ni;
      let mk = tlInner.querySelector('.dropmark'); if (!mk) { mk = document.createElement('div'); mk.className = 'dropmark'; trackEl('v').appendChild(mk); }
      const others = P.vt.filter((_, i) => i !== drag.idx); let x = 0; for (let i = 0; i < ni; i++) x += others[i].out - others[i].in; mk.style.left = x * pps + 'px';
      return;
    }
    if (drag.mode === 'l') { if (isImg) c.out = clamp(o.out - d, .2, 3600); else c.in = clamp(o.in + d, 0, o.out - .1); }
    else c.out = clamp(o.out + d, c.in + .1, maxOut);
  } else if (t === 't') {
    if (drag.mode === 'm') c.start = Math.max(0, snap(o.start + d, c.id));
    else if (drag.mode === 'l') { const ns = clamp(snap(o.start + d, c.id), 0, o.start + o.dur - .2); c.dur = o.dur - (ns - o.start); c.start = ns; }
    else c.dur = Math.max(.2, snap(o.start + o.dur + d, c.id) - o.start);
  } else {
    if (drag.mode === 'm') c.start = Math.max(0, snap(o.start + d, c.id));
    else if (drag.mode === 'l') { let dd = snap(o.start + d, c.id) - o.start; dd = clamp(dd, -o.in, (o.out - o.in) - .1); dd = Math.max(dd, -o.start); c.start = o.start + dd; c.in = o.in + dd; }
    else c.out = clamp(snap(o.start + (o.out - o.in) + d, c.id) - o.start + o.in, o.in + .1, maxOut);
  }
  renderTL(); drag.el = tlInner.querySelector(`.clip[data-id="${drag.id}"]`);
});
function endDrag() {
  if (scrub) { scrub = false; return; }
  if (!drag) return; const d = drag; drag = null;
  const mk = tlInner.querySelector('.dropmark'); if (mk) mk.remove();
  if (!d.moved) return;
  if (d.t === 'v' && d.mode === 'm') { const c = P.vt[d.idx]; if (d.ni != null && d.ni !== d.idx) change(() => { P.vt.splice(d.idx, 1); P.vt.splice(d.ni, 0, c); }, d.snap); else renderTL(); return; }
  change(null, d.snap);
}
tlInner.addEventListener('pointerup', endDrag); tlInner.addEventListener('pointercancel', endDrag);
tlScroll.addEventListener('wheel', e => { if (e.ctrlKey || e.metaKey) { e.preventDefault(); setZoom(pps * (e.deltaY < 0 ? 1.15 : 1 / 1.15)); } }, { passive: false });

/* ================= Propiedades ================= */
const insp = $('#insp'); let inspSnap = null;
const field = (label, html, val) => `<label class="fld"><span>${label}${val != null ? ` <b>${val}</b>` : ''}</span>${html}</label>`;
const chk = (f, on, label) => `<label class="chk"><input type="checkbox" data-f="${f}"${on ? ' checked' : ''}> ${label}</label>`;
const opts = (list, v) => list.map(([k, n]) => `<option value="${k}"${v === k ? ' selected' : ''}>${n}</option>`).join('');
function renderInsp() {
  const c = sel && findClip(sel.t, sel.id);
  if (!c) {
    insp.innerHTML = `<h2>Proyecto</h2><p class="note strong">Duración ${fmtT(totalDur(), false)} · ${P.vt.length} clips · ${P.tt.length} textos · ${P.at.length} canciones · ${P.st.length} sonidos</p>
      <h2>Acciones rápidas</h2>
      <button class="b sm wide" id="qFade" type="button">Fundido suave en todos los cortes</button>
      <button class="b sm wide" id="qLook" type="button">Mismo look en todo el video</button>
      <button class="b sm wide" id="qSign" type="button">Poner tu usuario en todo el video</button>
      <hr><p class="note">Selecciona un clip en la línea de tiempo para editarlo aquí.</p>`;
    $('#qFade').onclick = () => change(() => P.vt.forEach((k, i) => { if (i > 0) k.fadeIn = .25; if (i < P.vt.length - 1) k.fadeOut = .25; }));
    $('#qLook').onclick = () => change(() => { const f = (P.vt.find(k => k.filter && k.filter !== 'none') || {}).filter || 'cine'; P.vt.forEach(k => { k.filter = f; }); });
    $('#qSign').onclick = () => { T = 0; addText('firma'); };
    return;
  }
  const t = sel.t; let h = '';
  if (t === 'v') {
    const m = mediaMeta(c.mid) || {}, img = m.type === 'image';
    h += `<div class="ihead">${esc(m.name || 'Clip')}</div><div class="isub">${img ? 'Foto' : 'Video'} · ${fmtT(c.out - c.in)}${img ? '' : ` · de ${fmtT(c.in)} a ${fmtT(c.out)}`}</div>`;
    if (img) h += field('Duración (s)', `<input type="number" step="0.5" min="0.5" data-f="dur" value="${(c.out - c.in).toFixed(1)}">`);
    h += `<h2>Look</h2>` + field('Filtro', `<select data-f="filter">${opts(Object.keys(FILTERS).map(k => [k, FILTER_NAME[k]]), c.filter)}</select>`);
    h += chk('grain', c.grain, 'Grano') + chk('vignette', c.vignette, 'Viñeta, bordes oscuros') + (img ? chk('kb', c.kb, 'Zoom lento, efecto documental') : '');
    if (P.fmt !== '169') h += field('Reencuadre', `<input type="range" min="0" max="1" step="0.01" data-f="cropX" value="${c.cropX ?? .5}">`, Math.round((c.cropX ?? .5) * 100) + '%');
    h += `<h2>Transición</h2><div class="two">${field('Entrada (s)', `<input type="number" step="0.1" min="0" max="5" data-f="fadeIn" value="${c.fadeIn || 0}">`)}${field('Salida (s)', `<input type="number" step="0.1" min="0" max="5" data-f="fadeOut" value="${c.fadeOut || 0}">`)}</div>`;
    h += field('Color del fundido', `<select data-f="fadeCol">${opts([['black', 'Negro'], ['white', 'Blanco, como flash'], ['brand', 'Tu color']], c.fadeCol)}</select>`);
    if (!img) h += `<h2>Audio</h2>` + field('Volumen', `<input type="range" min="0" max="2" step="0.05" data-f="vol" value="${c.vol}">`, Math.round(c.vol * 100) + '%') + chk('mute', c.mute, 'Silenciar este clip');
  } else if (t === 'a' || t === 's') {
    const nm = t === 'a' ? (mediaMeta(c.mid) || {}).name : SFX[c.sfx].name;
    h += `<div class="ihead">${esc(nm || '')}</div><div class="isub">${t === 'a' ? 'Música' : 'Sonido'} · ${fmtT(c.out - c.in)} · empieza en ${fmtT(c.start)}</div>`;
    h += field('Volumen', `<input type="range" min="0" max="2" step="0.05" data-f="vol" value="${c.vol}">`, Math.round(c.vol * 100) + '%');
    h += `<div class="two">${field('Entrada (s)', `<input type="number" step="0.1" min="0" max="10" data-f="fadeIn" value="${c.fadeIn || 0}">`)}${field('Salida (s)', `<input type="number" step="0.1" min="0" max="10" data-f="fadeOut" value="${c.fadeOut || 0}">`)}</div>`;
    if (t === 's' && c.sfx === 'drone') h += `<p class="note">Arrastra su orilla derecha para alargarlo: se repite solo.</p>`;
  } else {
    h += `<div class="ihead">${esc((TPL[c.tpl] || TPL.subtitulo).name)}</div><div class="isub">Texto · ${fmtT(c.dur)} · empieza en ${fmtT(c.start)}</div>`;
    h += field('Plantilla', `<select data-f="tpl">${opts(Object.keys(TPL).map(k => [k, TPL[k].name]), c.tpl)}</select>`);
    h += field('Texto', `<textarea rows="4" data-f="text">${esc(c.text)}</textarea>`);
    h += `<div class="two">${field('Duración (s)', `<input type="number" step="0.5" min="0.5" data-f="dur" value="${c.dur.toFixed(1)}">`)}${field('Posición', `<select data-f="pos">${opts([['auto', 'Automática'], ['top', 'Arriba'], ['center', 'Centro'], ['bottom', 'Abajo']], c.pos)}</select>`)}</div>`;
    h += `<p class="note">${esc((TPL[c.tpl] || {}).sub || '')}. En Intro, Cierre, Nombre y Dato, la segunda línea sale aparte.</p>`;
  }
  h += `<hr><div class="two"><button class="b sm" id="iDup" type="button">Duplicar</button><button class="b sm ghost" id="iDel" type="button">Borrar</button></div>`;
  insp.innerHTML = h;
  $('#iDup').onclick = dupSel; $('#iDel').onclick = delSel;
  insp.querySelectorAll('[data-f]').forEach(el => {
    const f = el.dataset.f, pre = () => { if (!inspSnap) inspSnap = JSON.stringify(P); };
    el.addEventListener('focus', pre); el.addEventListener('pointerdown', pre);
    el.addEventListener('input', () => {
      pre(); const cc = findClip(sel.t, sel.id); if (!cc) return;
      let v = el.type === 'checkbox' ? el.checked : el.type === 'number' || el.type === 'range' ? parseFloat(el.value) : el.value;
      if (typeof v === 'number' && isNaN(v)) return;
      if (f === 'dur' && sel.t === 'v') { cc.in = 0; cc.out = Math.max(.5, v); }
      else if (f === 'dur') cc.dur = Math.max(.5, v);
      else if (f === 'tpl') { const was = Object.values(TPL).some(x => x.text === cc.text); cc.tpl = v; if (was) cc.text = v === 'firma' ? P.brand.handle : TPL[v].text; }
      else cc[f] = v;
      if (el.type === 'range') { const b = el.closest('.fld').querySelector('span b'); if (b) b.textContent = Math.round(v * 100) + '%'; }
      renderTL(); save();
    });
    el.addEventListener('change', () => {
      if (inspSnap && inspSnap !== JSON.stringify(P)) { undo.push(inspSnap); if (undo.length > 150) undo.shift(); redo = []; }
      inspSnap = null; save(); if (el.tagName === 'SELECT' || el.type === 'checkbox') renderInsp();
    });
  });
}

/* ================= Paneles ================= */
function renderMedia() {
  $('#mList').innerHTML = P.media.map(m => {
    const r = RT[m.id], ico = m.type === 'audio' ? '♪' : m.type === 'image' ? '▣' : '▶';
    const info = r ? (m.type === 'image' ? `Foto ${m.w}×${m.h}` : `${fmtT(m.duration, false)}${m.w ? ` · ${m.w}×${m.h}` : ''}`) : 'Falta: vuelve a importarlo';
    return `<div class="mitem${r ? '' : ' missing'}"><div class="th" style="${r && r.thumb ? `background-image:url(${r.thumb})` : ''}">${r && r.thumb ? '' : ico}</div><div><b title="${esc(m.name)}">${esc(m.name)}</b><small>${m.toma ? 'Toma del estudio · ' : ''}${info}</small></div><div class="acts">${m.toma ? `<button class="b sm ghost add" data-rm="${m.id}" type="button" title="Quitar esta toma del navegador">×</button>` : ''}<button class="b sm add" data-add="${m.id}" type="button" title="Poner en el cursor">+</button></div></div>`;
  }).join('') || '<p class="note">Todavía no hay medios. Importa tus archivos o graba en el estudio.</p>';
}
$('#mList').addEventListener('click', async e => {
  const b = e.target.closest('[data-add]'); if (b) { insertMedia(b.dataset.add); return; }
  const x = e.target.closest('[data-rm]'); if (!x) return;
  const m = mediaMeta(x.dataset.rm); if (!m) return;
  if (!x.dataset.sure) { x.dataset.sure = '1'; x.textContent = '¿Seguro?'; x.style.width = 'auto'; x.style.padding = '0 8px'; setTimeout(() => { if (x.isConnected) renderMedia(); }, 3000); return; }
  const used = P.vt.some(c => c.mid === m.id) || P.at.some(c => c.mid === m.id);
  try { await Tomas.del(m.tomaId); } catch (er) { /* nada */ }
  change(() => { m.toma = false; delete m.tomaId; if (!used) P.media.splice(P.media.indexOf(m), 1); });
  toast(used ? 'Toma quitada. En tu línea de tiempo queda como archivo faltante' : 'Toma quitada', 2600);
});
$('#sList').innerHTML = Object.keys(SFX).map(k => `<div class="sfx"><button class="b sm add ghost" data-play="${k}" type="button" title="Escuchar">▶</button><div><b>${SFX[k].name}</b><small>${SFX[k].sub} · ${SFX[k].dur} s</small></div><button class="b sm add" data-sfx="${k}" type="button" title="Poner en el cursor">+</button></div>`).join('');
$('#sList').addEventListener('click', e => { const p = e.target.closest('[data-play]'), a = e.target.closest('[data-sfx]'); if (p) previewSfx(p.dataset.play); if (a) addSfx(a.dataset.sfx); });
$('#tList').innerHTML = Object.keys(TPL).map(k => `<button class="tpl" data-tpl="${k}" type="button"><span>${TPL[k].name}<small>${TPL[k].sub}</small></span><b>+</b></button>`).join('');
$('#tList').addEventListener('click', e => { const t = e.target.closest('[data-tpl]'); if (t) addText(t.dataset.tpl); });
$$('.tabs button').forEach(b => b.onclick = () => { $$('.tabs button').forEach(x => x.classList.toggle('on', x === b)); $$('.pane').forEach(p => p.classList.toggle('on', p.id === 'p-' + b.dataset.tab)); });
function renderBrand() {
  $('#brandHandle').value = P.brand.handle || '';
  $('#brandCols').innerHTML = COLS.map(c => `<button type="button" data-col="${c}" style="--c:${c}" class="${P.brand.col === c ? 'on' : ''}" title="${COL_NAME[c]}" aria-label="${COL_NAME[c]}" aria-pressed="${P.brand.col === c}"></button>`).join('');
}
$('#brandHandle').addEventListener('change', e => change(() => { const v = e.target.value.trim(); P.brand.handle = v; P.tt.forEach(c => { if (c.tpl === 'firma') c.text = v; }); }));
$('#brandCols').addEventListener('click', e => { const b = e.target.closest('[data-col]'); if (b) change(() => { P.brand.col = b.dataset.col; }); });
function renderAll() { renderTL(); renderInsp(); renderMedia(); renderBrand(); $('#pName').value = P.name; $('#undoBtn').disabled = !undo.length; $('#redoBtn').disabled = !redo.length; }
const FMT = { '169': [1920, 1080], '916': [1080, 1920], '45': [1080, 1350], '11': [1080, 1080] };
function applyFmt() { const [w, h] = FMT[P.fmt] || FMT['169']; cv.width = w; cv.height = h; grainPats = null; vigCache = null; $$('#fmtSeg button').forEach(b => b.classList.toggle('on', b.dataset.f === P.fmt)); }
$$('#fmtSeg button').forEach(b => b.onclick = () => { change(() => { P.fmt = b.dataset.f; }); applyFmt(); });
$('#pName').addEventListener('change', e => change(() => { P.name = e.target.value.trim() || 'Proyecto sin título'; }));

/* Importar */
const fileIn = $('#fileIn');
$('#drop').onclick = () => fileIn.click();
fileIn.onchange = () => { addFiles([...fileIn.files]); fileIn.value = ''; };
['dragenter', 'dragover'].forEach(ev => addEventListener(ev, e => { e.preventDefault(); $('#drop').classList.add('over'); }));
['dragleave', 'drop'].forEach(ev => addEventListener(ev, e => { e.preventDefault(); if (ev === 'drop' || e.target === document.documentElement) $('#drop').classList.remove('over'); }));
addEventListener('drop', e => { const fs = [...(e.dataTransfer && e.dataTransfer.files || [])]; if (fs.length) addFiles(fs); });

/* Botones */
$('#playBtn').onclick = togglePlay;
$('#toStart').onclick = () => { seek(0); tlScroll.scrollLeft = 0; };
function jumpCut(dir) { const cs = cuts(), n = dir > 0 ? cs.find(x => x > T + .01) : [...cs].reverse().find(x => x < T - .01); if (n != null) seek(n); }
$('#prevCut').onclick = () => jumpCut(-1); $('#nextCut').onclick = () => jumpCut(1);
$('#splitBtn').onclick = splitAt; $('#delBtn').onclick = delSel; $('#dupBtn').onclick = dupSel;
$('#undoBtn').onclick = doUndo; $('#redoBtn').onclick = doRedo;
$('#zoom').oninput = e => setZoom(+e.target.value); $('#fitBtn').onclick = fitZoom;
$('#newBtn').onclick = e => {
  const b = e.currentTarget;
  if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = '¿Borrar esta edición?'; b.classList.add('on'); setTimeout(() => { delete b.dataset.sure; b.textContent = 'Nuevo'; b.classList.remove('on'); }, 3000); return; }
  delete b.dataset.sure; b.textContent = 'Nuevo'; b.classList.remove('on');
  pause(); undo = []; redo = []; const keep = P.media.filter(m => m.toma), brand = P.brand; P = blank(); P.brand = brand; P.media = keep; sel = null; T = 0; afterRestore(); toast('Proyecto nuevo. Tus tomas del estudio siguen en Medios', 2400);
};
document.addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.closest('.modal')) b.blur(); });
function openModal(id) { const m = $(id); m.classList.add('on'); m.setAttribute('aria-hidden', 'false'); }
function closeModal(id) { const m = $(id); m.classList.remove('on'); m.setAttribute('aria-hidden', 'true'); }

/* Teclado */
addEventListener('keydown', e => {
  const tag = e.target.tagName;
  if ($('.modal.on')) { if (e.key === 'Escape' && !exporting) $$('.modal.on').forEach(m => closeModal('#' + m.id)); return; }
  if ((tag === 'INPUT' && !['range', 'checkbox'].includes(e.target.type)) || tag === 'TEXTAREA' || tag === 'SELECT') return;
  const mod = e.metaKey || e.ctrlKey;
  if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? doRedo() : doUndo(); return; }
  if (mod) return;
  let h = true;
  switch (e.key) {
    case ' ': togglePlay(); break;
    case 's': case 'S': splitAt(); break;
    case 'd': case 'D': dupSel(); break;
    case 'Delete': case 'Backspace': delSel(); break;
    case 'ArrowLeft': if (playing) pause(); seek(T - (e.shiftKey ? 1 : 1 / FPS)); break;
    case 'ArrowRight': if (playing) pause(); seek(T + (e.shiftKey ? 1 : 1 / FPS)); break;
    case 'ArrowUp': jumpCut(-1); break;
    case 'ArrowDown': jumpCut(1); break;
    case 'Home': seek(0); tlScroll.scrollLeft = 0; break;
    case '+': case '=': setZoom(pps * 1.25); break;
    case '-': case '_': setZoom(pps / 1.25); break;
    case 'Escape': sel = null; renderTL(); renderInsp(); break;
    default: h = false;
  }
  if (h) e.preventDefault();
}, true);

/* ================= Exportar ================= */
let rec = null, recChunks = [], expHidden = false;
function pickMime() { const c = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']; return c.find(m => { try { return MediaRecorder.isTypeSupported(m); } catch (e) { return false; } }) || ''; }
const FMT_NAME = { '169': '16:9 horizontal, 1920×1080', '916': '9:16 vertical, 1080×1920', '45': '4:5, 1080×1350', '11': '1:1 cuadrado, 1080×1080' };
$('#expBtn').onclick = () => {
  const D = totalDur(); if (!D) { toast('Todavía no hay nada que exportar'); return; }
  const miss = P.vt.some(c => !RT[c.mid]) || P.at.some(c => !RT[c.mid]);
  $('#expInfo').innerHTML = `Formato ${FMT_NAME[P.fmt]}, a 30 cuadros por segundo. Duración ${fmtT(D, false)}, así que tarda más o menos lo mismo.${miss ? '<br><span style="color:var(--rec)">Faltan archivos por reconectar: saldrán como pantalla con aviso.</span>' : ''}`;
  openModal('#expModal');
};
$('#expCancel').onclick = () => closeModal('#expModal');
$('#expGo').onclick = async () => {
  closeModal('#expModal');
  if (!window.MediaRecorder) { toast('Este navegador no puede exportar video'); return; }
  ensureAudio(); await AC.resume(); pause(); seek(0); sel = null; renderTL(); renderInsp();
  await new Promise(r => setTimeout(r, 600)); draw();
  const vs = cv.captureStream(FPS), stream = new MediaStream([...vs.getVideoTracks(), ...recDest.stream.getAudioTracks()]);
  const mime = pickMime(), op = { videoBitsPerSecond: 12e6, audioBitsPerSecond: 192000 }; if (mime) op.mimeType = mime;
  try { rec = new MediaRecorder(stream, op); } catch (e) { rec = new MediaRecorder(stream); }
  recChunks = []; expHidden = false;
  rec.ondataavailable = e => { if (e.data && e.data.size) recChunks.push(e.data); };
  rec.onstop = () => {
    const type = rec.mimeType || mime || 'video/webm', blob = new Blob(recChunks, { type }), ext = /mp4/.test(type) ? 'mp4' : 'webm';
    const safe = (P.name || 'proyecto').replace(/[^\p{L}\p{N} _-]/gu, '').trim().replace(/\s+/g, '_') || 'proyecto';
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${safe}_${({ '169': 'horizontal', '916': 'vertical', '45': '4x5', '11': 'cuadrado' })[P.fmt]}.${ext}`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 120000);
    monitor.gain.value = 1; closeModal('#progModal');
    toast(expHidden ? 'Video exportado, pero la pestaña se ocultó en algún momento: revísalo' : `Video exportado (${(blob.size / 1048576).toFixed(0)} MB)`, 4000);
    rec = null;
  };
  monitor.gain.value = $('#expListen').checked ? 1 : 0;
  openModal('#progModal'); exporting = true; rec.start(1000); play();
};
function finishExport() { exporting = false; if (rec && rec.state !== 'inactive') setTimeout(() => rec.stop(), 300); }
$('#progStop').onclick = () => { pause(); finishExport(); };
document.addEventListener('visibilitychange', () => { if (exporting && document.hidden) expHidden = true; });
addEventListener('beforeunload', e => { if (exporting) { e.preventDefault(); e.returnValue = ''; } });

/* ================= Tomas del estudio ================= */
let tomasBusy = null;
function loadTomas(announce) { if (!tomasBusy) tomasBusy = loadTomasNow(announce).finally(() => { tomasBusy = null; }); return tomasBusy; }
async function loadTomasNow(announce) {
  let items = [];
  try { items = (await Tomas.all()) || []; } catch (e) { return 0; }
  items.sort((a, b) => a.created - b.created);
  let n = 0;
  for (const it of items) {
    if (RT[(P.media.find(m => m.tomaId === it.id) || {}).id]) continue;
    const f = new File([it.blob], it.name, { type: it.type || it.blob.type });
    if (await addFile(f, { quiet: true, tomaId: it.id })) n++;
  }
  if (announce && n) toast(`Llegaron ${n} toma(s) del estudio`, 2600);
  return n;
}

/* ================= Arranque ================= */
applyFmt(); renderAll(); setZoom(40, 0);
requestAnimationFrame(t => { lastNow = t; tick(t); });
(async () => {
  const n = await loadTomas(false);
  const missing = P.media.filter(m => !RT[m.id]).length;
  if (n) toast(`${n} toma(s) del estudio listas en Medios${missing ? ` · faltan ${missing} archivo(s) por reimportar` : ''}`, 3200);
  else if (missing) toast('Proyecto recuperado. Vuelve a importar tus archivos para reconectarlos', 3800);
})();
Tomas.on(m => { if (m && m.t === 'toma') loadTomas(true); });
addEventListener('focus', () => loadTomas(true));
new ResizeObserver(() => renderTL()).observe(tlScroll);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => draw());
window.__rawcastEditor = { get P() { return P; }, TPL, FILTERS };
})();
