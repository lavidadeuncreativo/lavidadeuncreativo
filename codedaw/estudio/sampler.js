// CodeDaw · Sampler
// Subes una canción (MP3, WAV, M4A o el texto base64 de un MP3), te digo su tempo y su tono, eliges una parte
// en la forma de onda y la corto en pedazos: por golpes o en partes iguales. Los tocas en 16 pads con el teclado
// o con el dedo, y los mandas a tu canción como clips. Todo pasa en tu navegador: el audio no se sube a ningún lado.
(function () {
'use strict';
const $ = s => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const mmss = s => { s = Math.max(0, s); const m = Math.floor(s / 60), r = s - m * 60; return m + ':' + (r < 10 ? '0' : '') + r.toFixed(r < 10 ? 2 : 2).replace(/\.?0+$/, m ? '' : ''); };
const t2 = s => { s = Math.max(0, s); const m = Math.floor(s / 60), r = s % 60; return m + ':' + String(Math.floor(r)).padStart(2, '0') + '.' + String(Math.floor((r % 1) * 10)); };
const KEYS = '1234qwerasdfzxcv';
const MAXREG = 90; // segundos que puede durar la parte que mandas a la canción
const NOTES = ['Do', 'Do♯', 'Re', 'Mi♭', 'Mi', 'Fa', 'Fa♯', 'Sol', 'La♭', 'La', 'Si♭', 'Si'];
const LET = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const yieldUI = () => new Promise(r => setTimeout(r, 0));

const S = { open: false, buf: null, name: '', bpm: 0, key: '', a: 0, b: 0, slices: [], mode: 'golpes', n: 8, play: null, ph: -1, raf: 0, peaks: null, busy: false, trigger: null };
let ui, wave, wctx;

// ---------- análisis: FFT, golpes, tempo y tono ----------
const FFTC = new Map();
function fftTables(n) {
  let t = FFTC.get(n); if (t) return t;
  const rev = new Uint32Array(n), bits = Math.log2(n), cos = new Float32Array(n / 2), sin = new Float32Array(n / 2), win = new Float32Array(n);
  for (let i = 0; i < n; i++) { let r = 0; for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b); rev[i] = r; win[i] = .5 - .5 * Math.cos(2 * Math.PI * i / (n - 1)); }
  for (let i = 0; i < n / 2; i++) { cos[i] = Math.cos(2 * Math.PI * i / n); sin[i] = -Math.sin(2 * Math.PI * i / n); }
  t = { rev, cos, sin, win }; FFTC.set(n, t); return t;
}
// magnitudes de un cuadro de n muestras que empieza en p
function mags(x, p, n, out, re, im) {
  const { rev, cos, sin, win } = fftTables(n);
  for (let i = 0; i < n; i++) { const j = rev[i], v = p + i < x.length ? x[p + i] : 0; re[j] = v * win[i]; im[j] = 0; }
  for (let size = 2; size <= n; size <<= 1) {
    const h = size >> 1, st = n / size;
    for (let i = 0; i < n; i += size) for (let j = 0, k = 0; j < h; j++, k += st) {
      const a = i + j, b = a + h, tr = re[b] * cos[k] - im[b] * sin[k], ti = re[b] * sin[k] + im[b] * cos[k];
      re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
    }
  }
  for (let i = 0; i < n / 2; i++) out[i] = Math.hypot(re[i], im[i]);
}
// pasa el audio a mono y a 22 kHz para analizar rápido
async function mono22(buf, from, len) {
  const sr = 22050, n = Math.max(1, Math.ceil(len * sr));
  try {
    const oc = new OfflineAudioContext(1, n, sr), s = oc.createBufferSource(); s.buffer = buf; s.connect(oc.destination); s.start(0, from, len);
    return { x: (await oc.startRendering()).getChannelData(0), sr };
  } catch (e) { // por si el navegador no deja esa frecuencia: promedio a mano
    const st = Math.round(buf.sampleRate / sr) || 1, o = new Float32Array(Math.ceil(len * buf.sampleRate / st)), c0 = Math.floor(from * buf.sampleRate);
    for (let ch = 0; ch < buf.numberOfChannels; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < o.length; i++) o[i] += (d[c0 + i * st] || 0) / buf.numberOfChannels; }
    return { x: o, sr: buf.sampleRate / st };
  }
}
// fuerza de los golpes en el tiempo (flujo espectral)
async function onsets(x, sr, hop) {
  const n = 1024, frames = Math.max(1, Math.floor((x.length - n) / hop) + 1), o = new Float32Array(frames);
  const re = new Float32Array(n), im = new Float32Array(n), m = new Float32Array(n / 2), prev = new Float32Array(n / 2), top = Math.min(n / 2, Math.round(9000 / (sr / n)));
  for (let f = 0; f < frames; f++) {
    mags(x, f * hop, n, m, re, im); let s = 0;
    for (let k = 1; k < top; k++) { const v = Math.log1p(m[k] * 10), d = v - prev[k]; if (d > 0) s += d; prev[k] = v; }
    o[f] = s; if ((f & 511) === 511) await yieldUI();
  }
  // le quito el promedio local para que solo queden los picos
  const w = Math.max(3, Math.round(.25 * sr / hop)), out = new Float32Array(frames); let acc = 0;
  for (let i = 0; i < frames; i++) { acc += o[i]; if (i >= 2 * w) acc -= o[i - 2 * w]; const mean = acc / Math.min(i + 1, 2 * w); out[Math.max(0, i - w)] = Math.max(0, o[Math.max(0, i - w)] - mean); }
  return out;
}
function tempo(o, fps) {
  let best = 0, bpm = 120; const sc = b => { const lag = 60 * fps / b, l0 = Math.floor(lag), fr = lag - l0; let s = 0; for (let i = 0; i + l0 + 1 < o.length; i++) s += o[i] * (o[i + l0] * (1 - fr) + o[i + l0 + 1] * fr); return s / Math.max(1, o.length - l0); };
  for (let b = 60; b <= 200; b += .5) {
    const w = Math.exp(-.5 * Math.pow(Math.log2(b / 115) / .9, 2)), s = (sc(b) + .5 * sc(b / 2)) * w;
    if (s > best) { best = s; bpm = b; }
  }
  while (bpm < 70) bpm *= 2; while (bpm >= 180) bpm /= 2;
  return Math.round(bpm);
}
const MAJ = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88], MIN = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
function corr(a, b) { const ma = a.reduce((s, v) => s + v, 0) / 12, mb = b.reduce((s, v) => s + v, 0) / 12; let n = 0, da = 0, db = 0; for (let i = 0; i < 12; i++) { n += (a[i] - ma) * (b[i] - mb); da += (a[i] - ma) ** 2; db += (b[i] - mb) ** 2; } return n / Math.sqrt(da * db || 1); }
async function keyOf(x, sr) {
  const n = 8192, hop = 4096, ch = new Float64Array(12), re = new Float32Array(n), im = new Float32Array(n), m = new Float32Array(n / 2), bw = sr / n;
  const pc = new Int8Array(n / 2).fill(-1);
  for (let k = 1; k < n / 2; k++) { const f = k * bw; if (f >= 80 && f <= 2000) pc[k] = ((Math.round(12 * Math.log2(f / 440) + 69) % 12) + 12) % 12; }
  for (let p = 0, c = 0; p + n < x.length; p += hop, c++) {
    mags(x, p, n, m, re, im); let tot = 0; for (let k = 0; k < n / 2; k++) tot += m[k];
    if (tot < 1e-3) continue;
    for (let k = 0; k < n / 2; k++) if (pc[k] >= 0) ch[pc[k]] += m[k] / tot;
    if ((c & 31) === 31) await yieldUI();
  }
  let best = -2, out = '';
  for (let r = 0; r < 12; r++) {
    const rot = i => ch[(i + r) % 12], a = Array.from({ length: 12 }, (_, i) => rot(i));
    const cM = corr(a, MAJ), cm = corr(a, MIN);
    if (cM > best) { best = cM; out = LET[r] + ' · ' + NOTES[r] + ' mayor'; }
    if (cm > best) { best = cm; out = LET[r] + 'm · ' + NOTES[r] + ' menor'; }
  }
  return out;
}

// ---------- cortes ----------
async function cutPoints() {
  const { buf, a, b, n, mode } = S, len = b - a;
  if (len <= .05) return [];
  if (mode === 'iguales') return Array.from({ length: n }, (_, i) => ({ off: a + len * i / n, len: len / n }));
  const { x, sr } = await mono22(buf, a, len), hop = 128, fps = sr / hop, o = await onsets(x, sr, hop);
  const gap = Math.max(.07, (S.bpm ? 60 / S.bpm / 4 : .12) * .85), gw = Math.round(gap * fps);
  let mean = 0; for (const v of o) mean += v; mean /= o.length || 1;
  const cand = [];
  for (let i = 1; i < o.length - 1; i++) {
    if (o[i] <= mean * 1.2) continue; let pk = true;
    for (let j = Math.max(0, i - gw); j <= Math.min(o.length - 1, i + gw); j++) if (o[j] > o[i]) { pk = false; break; }
    if (pk) cand.push({ t: Math.max(0, i / fps - .006), s: o[i] });
  }
  const pick = cand.filter(c => c.t > gap * .8).sort((p, q) => q.s - p.s).slice(0, n - 1).map(c => c.t).sort((p, q) => p - q);
  const st = [0].concat(pick);
  if (st.length < 2) return Array.from({ length: n }, (_, i) => ({ off: a + len * i / n, len: len / n })); // sin golpes claros: partes iguales
  return st.map((t, i) => ({ off: a + zero(a + t), len: (i + 1 < st.length ? st[i + 1] : len) - t })).map(s => ({ off: s.off, len: Math.max(.03, s.len) }));
}
// mueve un corte al cruce por cero más cercano para que no truene
function zero(t) {
  const d = S.buf.getChannelData(0), sr = S.buf.sampleRate, i0 = Math.round((t) * sr), w = Math.round(.002 * sr);
  let best = i0, bv = 1e9; for (let i = Math.max(1, i0 - w); i < Math.min(d.length, i0 + w); i++) { const v = Math.abs(d[i]); if (v < bv && Math.sign(d[i]) !== Math.sign(d[i - 1])) { bv = v; best = i; } }
  return best / sr - S.a;
}

// ---------- sonido ----------
const AC = () => { const c = window.CDW ? window.CDW.ctx() : (S._ac || (S._ac = new (window.AudioContext || window.webkitAudioContext)())); if (c.state === 'suspended') c.resume(); return c; };
const voices = new Map();
function playPart(off, len, id, onEnd) {
  const c = AC(); stopVoice(id);
  const s = c.createBufferSource(), g = c.createGain(), t = c.currentTime + .005; s.buffer = S.buf; s.connect(g); g.connect(c.destination);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + .003); g.gain.setValueAtTime(1, t + Math.max(.004, len - .008)); g.gain.linearRampToValueAtTime(0, t + len);
  s.start(t, off, len + .01); s.onended = () => { if (voices.get(id) === s) { voices.delete(id); if (onEnd) onEnd(); } };
  voices.set(id, s); return { s, t, c };
}
function stopVoice(id) { const v = voices.get(id); if (v) { voices.delete(id); try { v.stop(); } catch (e) {} } }
function pad(i) {
  const sl = S.slices[i]; if (!sl) return;
  playPart(sl.off, sl.len, 'p' + i);
  const el = ui.querySelector(`[data-pad="${i}"]`); if (el) { el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }
}
function listen(from, to) {
  stopListen();
  const len = Math.max(.05, to - from), v = playPart(from, len, 'sel', () => { S.play = null; uiPlay(); });
  S.play = { from, to, t: v.t, c: v.c }; uiPlay(); tick();
}
function stopListen() { stopVoice('sel'); S.play = null; uiPlay(); }
function tick() {
  cancelAnimationFrame(S.raf);
  const go = () => { if (!S.play) { S.ph = -1; draw(); return; } S.ph = S.play.from + Math.max(0, S.play.c.currentTime - S.play.t); draw(); S.raf = requestAnimationFrame(go); };
  go();
}

// ---------- WAV para guardar la parte elegida ----------
function wav(buf) {
  const ch = buf.numberOfChannels, n = buf.length, sr = buf.sampleRate, size = 44 + n * ch * 2, ab = new ArrayBuffer(size), v = new DataView(ab);
  const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, size - 8, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * ch * 2, true); v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * ch * 2, true);
  const d = []; for (let c = 0; c < ch; c++) d.push(buf.getChannelData(c));
  let o = 44; for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) { const s = clamp(d[c][i], -1, 1); v.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true); o += 2; }
  return new Uint8Array(ab);
}
function region() {
  const { buf, a, b } = S, sr = buf.sampleRate, i0 = Math.floor(a * sr), n = Math.max(1, Math.floor((b - a) * sr));
  const out = new AudioBuffer({ length: n, numberOfChannels: buf.numberOfChannels, sampleRate: sr });
  for (let c = 0; c < buf.numberOfChannels; c++) out.getChannelData(c).set(buf.getChannelData(c).subarray(i0, i0 + n));
  return out;
}

// ---------- cargar ----------
let decCtx = null;
function decode(bytes) {
  if (!decCtx) decCtx = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, 44100);
  const ab = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  return new Promise((ok, no) => { const p = decCtx.decodeAudioData(ab, ok, no); if (p && p.catch) p.catch(no); });
}
function fromB64(txt) {
  let s = String(txt || '').trim();
  const m = s.match(/^data:([^;,]*)(;base64)?,/i); if (m) s = s.slice(m[0].length);
  s = s.replace(/[\s"'`]/g, '').replace(/-/g, '+').replace(/_/g, '/');
  if (s.length < 64 || /[^A-Za-z0-9+/=]/.test(s)) throw new Error('b64');
  while (s.length % 4) s += '=';
  const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return u;
}
async function load(bytes, name) {
  if (S.busy) return; S.busy = true; stopListen();
  msg('Leyendo tu canción…');
  try {
    if (bytes.length > 80 * 1024 * 1024) throw new Error('grande');
    let buf;
    try { buf = await decode(bytes); } catch (e) { throw new Error('formato'); }
    if (buf.duration > 12 * 60) throw new Error('larga');
    Object.assign(S, { buf, name: (name || 'canción').replace(/\.[^.]+$/, '').slice(0, 40), bpm: 0, key: '', slices: [], peaks: null });
    const st = Math.min(buf.duration * .25, 30), len = Math.min(8, buf.duration);
    S.a = st >= buf.duration - len ? 0 : st; S.b = S.a + len;
    ui.classList.add('has'); render(); draw();
    msg('Escuchando el tempo y el tono…');
    const span = Math.min(buf.duration, 150), from = buf.duration > 160 ? Math.min(20, buf.duration - span) : 0;
    const { x, sr } = await mono22(buf, from, span);
    const o = await onsets(x, sr, 256);
    S.bpm = tempo(o, sr / 256);
    S.key = await keyOf(x, sr);
    render();
    await chop();
    msg('');
  } catch (e) {
    const m = e && e.message;
    msg(m === 'grande' ? 'Ese archivo pesa demasiado: usa uno de menos de 80 MB.' : m === 'larga' ? 'Usa canciones de menos de 12 minutos.' : m === 'b64' ? 'Ese texto no parece base64 de un audio. Pega todo el texto, incluso si empieza con data:audio.' : 'No pude leer ese audio. Prueba con MP3, WAV o M4A.', true);
  }
  S.busy = false;
}
async function loadFile(f) {
  if (!f) return;
  if (/^text\//.test(f.type) || /\.(txt|b64|base64)$/i.test(f.name)) { try { await load(fromB64(await f.text()), f.name); } catch (e) { msg('Ese texto no parece base64 de un audio.', true); } return; }
  await load(new Uint8Array(await f.arrayBuffer()), f.name);
}

// ---------- pantalla ----------
function build() {
  ui = document.createElement('div');
  ui.className = 'ov smp'; ui.id = 'smpOv'; ui.setAttribute('role', 'dialog'); ui.setAttribute('aria-modal', 'true'); ui.setAttribute('aria-labelledby', 'smpT');
  ui.innerHTML = `<div class="smpw">
  <div class="smp-top"><div><h2 id="smpT">Sampler</h2><p class="smp-info" id="smpInfo">Sube una canción, elige una parte y córtala en pedazos para tocarlos.</p></div><button class="lnk" type="button" data-x>Cerrar</button></div>
  <div class="smp-load">
    <label class="pill">Subir canción<input type="file" accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg,.flac,.txt" hidden data-file></label>
    <details class="smp-b64"><summary>Pegar texto base64 de un MP3</summary><textarea rows="3" spellcheck="false" placeholder="Pega aquí el texto. Puede empezar con data:audio/mpeg;base64," aria-label="Texto base64 del audio"></textarea><button class="pill ghost sm" type="button" data-b64>Cargar este texto</button></details>
  </div>
  <p class="smp-legal">Usa solo canciones que tengas derecho a usar. Tú eres responsable de los derechos de lo que subas. Todo se queda en tu navegador: no se sube nada.</p>
  <p class="smp-msg" role="status" aria-live="polite"></p>
  <div class="smp-work">
    <div class="smp-stats" id="smpStats"></div>
    <div class="smp-wave"><canvas aria-label="Forma de onda: arrastra para elegir la parte que quieres cortar" role="img"></canvas></div>
    <div class="smp-row">
      <button class="pill ghost sm" type="button" data-listen>▶ Escuchar la parte</button>
      <div class="seg" aria-label="Largo de la parte"><span class="lab">Largo</span><button type="button" data-bars="1">1 compás</button><button type="button" data-bars="2">2</button><button type="button" data-bars="4">4</button><button type="button" data-bars="8">8</button></div>
      <span class="smp-sel" id="smpSel"></span>
    </div>
    <div class="smp-row">
      <div class="seg" aria-label="Cómo cortar"><span class="lab">Cortar</span><button type="button" data-mode="golpes">Por golpes</button><button type="button" data-mode="iguales">Partes iguales</button></div>
      <div class="seg" aria-label="Cuántos pedazos"><button type="button" data-n="4">4</button><button type="button" data-n="8">8</button><button type="button" data-n="16">16</button></div>
    </div>
    <div class="smp-pads" id="smpPads" aria-label="Pads: toca o usa el teclado"></div>
    <div class="smp-row end"><span class="smp-hint">Teclas 1 2 3 4 · Q W E R · A S D F · Z X C V</span><button class="pill glow" type="button" data-send disabled>Mandar a la canción</button></div>
  </div></div>`;
  document.body.appendChild(ui);
  wave = ui.querySelector('.smp-wave canvas'); wctx = wave.getContext('2d');
  ui.querySelector('[data-x]').addEventListener('click', close);
  ui.addEventListener('click', e => {
    if (e.target === ui) return close();
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.b64 !== undefined) { const t = ui.querySelector('.smp-b64 textarea').value; try { load(fromB64(t), 'canción base64'); } catch (er) { msg('Ese texto no parece base64 de un audio. Pega todo el texto, incluso si empieza con data:audio.', true); } }
    else if (b.dataset.listen !== undefined) { if (S.play) stopListen(); else if (S.buf) listen(S.a, S.b); }
    else if (b.dataset.bars) { if (!S.buf || !S.bpm) return; const len = +b.dataset.bars * 4 * 60 / S.bpm; S.b = Math.min(S.buf.duration, S.a + Math.min(len, MAXREG)); changedSel(); }
    else if (b.dataset.bpmx) { S.bpm = clamp(Math.round(S.bpm * +b.dataset.bpmx), 40, 240); render(); if (S.mode === 'golpes') chop(); }
    else if (b.dataset.mode) { S.mode = b.dataset.mode; chop(); }
    else if (b.dataset.n) { S.n = +b.dataset.n; chop(); }
    else if (b.dataset.pad) pad(+b.dataset.pad);
    else if (b.dataset.send !== undefined) send();
  });
  ui.querySelector('[data-file]').addEventListener('change', e => { const f = e.target.files && e.target.files[0]; e.target.value = ''; loadFile(f); });
  ui.addEventListener('pointerdown', e => { const b = e.target.closest('[data-pad]'); if (b && e.pointerType !== 'mouse') { e.preventDefault(); pad(+b.dataset.pad); b.dataset.tap = '1'; } });
  ui.addEventListener('click', e => { const b = e.target.closest('[data-pad]'); if (b && b.dataset.tap) { delete b.dataset.tap; e.stopImmediatePropagation(); } }, true);
  ui.addEventListener('dragover', e => { e.preventDefault(); e.stopPropagation(); });
  ui.addEventListener('drop', e => { e.preventDefault(); e.stopPropagation(); const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; loadFile(f); });
  bindWave();
  new ResizeObserver(() => { S.peaks = null; draw(); }).observe(wave);
}
function msg(t, bad) { const m = ui.querySelector('.smp-msg'); m.textContent = t || ''; m.classList.toggle('bad', !!bad); }
function render() {
  const has = !!S.buf;
  ui.querySelector('#smpInfo').textContent = has ? S.name : 'Sube una canción, elige una parte y córtala en pedazos para tocarlos.';
  ui.querySelector('#smpStats').innerHTML = has ? `<span><b>${S.bpm || '…'}</b> bpm${S.bpm ? ' <button type="button" class="lnk" data-bpmx="2" title="Si suena al doble">×2</button><button type="button" class="lnk" data-bpmx=".5" title="Si suena a la mitad">÷2</button>' : ''}</span><span><b>${esc(S.key || '…')}</b></span><span><b>${t2(S.buf.duration)}</b> de duración</span>` : '';
  ui.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === S.mode));
  ui.querySelectorAll('[data-n]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.n === S.n));
  ui.querySelectorAll('[data-bars]').forEach(b => { b.disabled = !S.bpm; b.setAttribute('aria-pressed', S.bpm ? Math.abs((S.b - S.a) - +b.dataset.bars * 240 / S.bpm) < .02 : false); });
  ui.querySelector('#smpSel').textContent = has ? `${t2(S.a)} a ${t2(S.b)} · ${(S.b - S.a).toFixed(2)} s${S.bpm ? ` · ${((S.b - S.a) * S.bpm / 60).toFixed(1)} tiempos` : ''}` : '';
  ui.querySelector('#smpPads').innerHTML = Array.from({ length: 16 }, (_, i) => { const s = S.slices[i]; return `<button type="button" class="smp-pad" data-pad="${i}" ${s ? '' : 'disabled'} aria-label="Pad ${i + 1}${s ? `, ${s.len.toFixed(2)} segundos` : ', vacío'}, tecla ${KEYS[i].toUpperCase()}"><b>${i + 1}</b><kbd>${KEYS[i].toUpperCase()}</kbd>${s ? `<small>${s.len.toFixed(2)} s</small>` : ''}</button>`; }).join('');
  ui.querySelector('[data-send]').disabled = !S.slices.length || !window.CDW;
  uiPlay();
}
function uiPlay() { if (!ui) return; const b = ui.querySelector('[data-listen]'); b.textContent = S.play ? '■ Detener' : '▶ Escuchar la parte'; b.disabled = !S.buf; }
let chopT = 0;
async function chop() {
  if (!S.buf) { render(); return; }
  const my = ++chopT; render();
  const sl = await cutPoints(); if (my !== chopT) return;
  S.slices = sl.slice(0, 16); render(); draw();
}
let selT = 0;
function changedSel() { S.slices = []; render(); draw(); clearTimeout(selT); selT = setTimeout(chop, 220); }

// forma de onda: arrastra para elegir; arrastra las orillas para ajustar; un toque escucha desde ahí
function peaks(w) {
  if (S.peaks && S.peaks.length === w * 2) return S.peaks;
  const p = new Float32Array(w * 2), d = S.buf.getChannelData(0), d2 = S.buf.numberOfChannels > 1 ? S.buf.getChannelData(1) : d, step = d.length / w;
  for (let x = 0; x < w; x++) { let mn = 1, mx = -1; const i0 = Math.floor(x * step), i1 = Math.min(d.length, Math.floor((x + 1) * step)), st = Math.max(1, Math.floor((i1 - i0) / 400)); for (let i = i0; i < i1; i += st) { const v = (d[i] + d2[i]) / 2; if (v < mn) mn = v; if (v > mx) mx = v; } p[2 * x] = mn; p[2 * x + 1] = mx; }
  return (S.peaks = p);
}
function draw() {
  if (!wave) return;
  const dpr = devicePixelRatio || 1, W = wave.clientWidth, H = wave.clientHeight;
  if (!W || !H) return;
  if (wave.width !== Math.round(W * dpr)) { wave.width = Math.round(W * dpr); wave.height = Math.round(H * dpr); }
  const c = wctx; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
  const cs = getComputedStyle(ui), ink = cs.getPropertyValue('--ink').trim() || '#111', sub = cs.getPropertyValue('--ter').trim() || '#aaa';
  if (!S.buf) { c.fillStyle = sub; c.font = '13px Inter, system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('Aquí aparece la forma de tu canción', W / 2, H / 2); return; }
  const p = peaks(Math.round(W)), D = S.buf.duration, xa = S.a / D * W, xb = S.b / D * W, mid = H / 2;
  c.fillStyle = 'rgba(160,160,170,.14)'; c.fillRect(xa, 0, xb - xa, H);
  for (let x = 0; x < W; x++) { const inSel = x >= xa && x <= xb; c.fillStyle = inSel ? ink : sub; const top = mid - p[2 * x + 1] * mid * .92, bot = mid - p[2 * x] * mid * .92; c.fillRect(x, top, 1, Math.max(1, bot - top)); }
  c.fillStyle = ink; c.fillRect(xa - 1, 0, 2, H); c.fillRect(xb - 1, 0, 2, H);
  c.fillRect(xa - 5, 0, 10, 6); c.fillRect(xb - 5, H - 6, 10, 6);
  c.globalAlpha = .9; c.fillStyle = '#1FD1B4';
  S.slices.forEach((s, i) => { const x = s.off / D * W; if (i) c.fillRect(x - .5, 6, 1.5, H - 12); });
  c.globalAlpha = 1;
  if (S.ph >= 0) { c.fillStyle = '#FF5FA2'; c.fillRect(S.ph / D * W - 1, 0, 2, H); }
}
function bindWave() {
  let drag = null;
  const tAt = e => { const r = wave.getBoundingClientRect(); return clamp((e.clientX - r.left) / r.width, 0, 1) * S.buf.duration; };
  wave.addEventListener('pointerdown', e => {
    if (!S.buf) return; e.preventDefault(); wave.setPointerCapture(e.pointerId);
    const t = tAt(e), px = S.buf.duration / wave.clientWidth * 12;
    drag = Math.abs(t - S.a) < px ? { k: 'a' } : Math.abs(t - S.b) < px ? { k: 'b' } : { k: 'new', t0: t, x0: e.clientX, moved: false };
  });
  wave.addEventListener('pointermove', e => {
    if (!drag) return; const t = tAt(e);
    if (drag.k === 'a') S.a = clamp(t, Math.max(0, S.b - MAXREG), S.b - .05);
    else if (drag.k === 'b') S.b = clamp(t, S.a + .05, Math.min(S.buf.duration, S.a + MAXREG));
    else { if (Math.abs(e.clientX - drag.x0) < 4 && !drag.moved) return; drag.moved = true; const lo = Math.min(drag.t0, t), hi = Math.max(drag.t0, t); S.a = lo; S.b = clamp(hi, lo + .05, lo + MAXREG); }
    S.slices = []; render(); draw();
  });
  const end = e => { if (!drag) return; const d = drag; drag = null; if (d.k === 'new' && !d.moved) { const t = d.t0; listen(t, t < S.b && t >= S.a ? S.b : Math.min(S.buf.duration, t + 8)); return; } changedSel(); };
  wave.addEventListener('pointerup', end); wave.addEventListener('pointercancel', end);
  wave.tabIndex = 0;
  wave.addEventListener('keydown', e => {
    if (!S.buf) return; const st = e.shiftKey ? 1 : .05;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); const d = (e.key === 'ArrowRight' ? 1 : -1) * st, len = S.b - S.a; S.a = clamp(S.a + d, 0, S.buf.duration - len); S.b = S.a + len; changedSel(); }
  });
}
async function send() {
  if (!S.slices.length || !window.CDW) return;
  stopListen();
  const buf = region(), a = S.a, bytes = wav(buf), sl = S.slices.map(s => ({ off: Math.max(0, s.off - a), len: s.len }));
  await window.CDW.addSampler(buf, S.name, sl, bytes);
  close();
}

function open(from) {
  if (!ui) build();
  S.trigger = from || document.activeElement; S.open = true;
  ui.classList.remove('closing'); ui.classList.add('on'); render(); requestAnimationFrame(draw);
  const f = ui.querySelector('label.pill') ; if (f) f.focus && f.focus({ preventScroll: true });
}
function close() {
  if (!ui || !S.open) return; S.open = false; stopListen(); for (const k of [...voices.keys()]) stopVoice(k);
  ui.classList.add('closing'); setTimeout(() => ui.classList.remove('on', 'closing'), 300);
  if (S.trigger && S.trigger.isConnected && S.trigger.focus) S.trigger.focus({ preventScroll: true });
}
// el teclado toca los pads mientras el Sampler está abierto (y no deja que el estudio reaccione detrás)
window.addEventListener('keydown', e => {
  if (!S.open) return;
  const inField = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
  if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); return; }
  if (inField || e.metaKey || e.ctrlKey || e.altKey || e.key === 'Tab') return;
  const i = KEYS.indexOf(e.key.toLowerCase());
  if (i >= 0) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) pad(i); return; }
  if (e.code === 'Space' && !/^(BUTTON|SUMMARY)$/.test(e.target.tagName)) { e.preventDefault(); e.stopImmediatePropagation(); if (S.play) stopListen(); else if (S.buf) listen(S.a, S.b); return; }
  if (e.target.tagName !== 'BUTTON' && e.target.tagName !== 'SUMMARY' && e.target !== wave) e.stopImmediatePropagation();
}, true);
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-sampler]'); if (b) { e.preventDefault(); open(b); } });
window.CDSampler = { open, close, _S: S, _fromB64: fromB64, _tempo: tempo, _onsets: onsets, _keyOf: keyOf };
})();
