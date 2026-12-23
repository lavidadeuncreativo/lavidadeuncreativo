// CodeDaw · estudio de house hipnótico en el navegador
{
'use strict';
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const still = matchMedia('(prefers-reduced-motion: reduce)');
const darkQ = matchMedia('(prefers-color-scheme: dark)');
const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r4 = v => Math.round(v * 1e4) / 1e4;
const LS = 'sintetiko-beats-v1', TMK = 'sintetiko-beats-tema', TOURK = 'codedaw-recorrido-v1';
const { evaluate, splitBlocks, frac, mini, scaleNote } = window.SBE;
const A = window.SBA, EL = window.SB_EL, GROUPS = window.SB_GROUPS, ROOTS = window.SB_ROOTS, SCALES = window.SB_SCALES, PROGS = window.SB_PROGS, SECS = window.SB_SECS, DEFSECS = window.SB_DEFSECS;
const secLabel = t => (SECS.find(s => s[0] === t) || [t, t])[1];
const secName = s => (typeof s.name === 'string' && s.name.trim()) || secLabel(s.type);
const cleanName = v => String(v || '').replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 24);
const scaleLabel = s => (SCALES.find(x => x[0] === s) || [s, s])[1];
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const NOTE = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

let msgT = 0;
function say(t) { const m = $('msg'); m.classList.remove('bout'); m.textContent = ''; void m.offsetWidth; m.textContent = t; clearTimeout(msgT); msgT = setTimeout(() => { m.classList.add('bout'); setTimeout(() => { if (m.classList.contains('bout')) m.textContent = ''; }, 400); }, 2800); }
const uid = p => (p || 't') + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// ---------- modelo ----------
const defSections = () => DEFSECS.map(([type, bars]) => ({ id: uid('s'), type, bars }));
const defMix = () => ({ rev: .5, dly: .5, low: 0, high: 0, filt: 0 });
const defMaster = () => ({ on: true, char: 'calido', amt: 50 });
function newTrack(name) {
  const now = Date.now();
  return { v: 2, id: uid('t'), name, named: false, root: 'E', scale: 'hijaz', prog: 'ondas', bpm: 122, trans: true, vinyl: false, sections: defSections(), els: [], mix: defMix(), master: defMaster(), c: now, t: now, dirty: false, synced: false };
}
const parseSteps = s => [...s].map(c => c === 'x');
const progOf = t => t.prog === 'azar' && t.progStr ? t.progStr : (PROGS.find(p => p[0] === t.prog) || PROGS[0])[2];
// ---------- bloques en la línea de tiempo: cada sonido suena en sus bloques (at = compás donde empieza, len = cuántos compases) ----------
function regsFromOn(t, on) {
  const out = []; let a = 0;
  for (const s of t.sections) { if (on.includes(s.id)) { const l = out[out.length - 1]; if (l && Math.abs(l.at + l.len - a) < 1e-6) l.len += s.bars; else out.push({ id: uid('r'), at: a, len: s.bars }); } a += s.bars; }
  return out;
}
// automatización de un bloque: g = volumen, au = curva (sube, baja, abre, cierra)
const AUTOS = [['sube', 'Sube poco a poco'], ['baja', 'Baja poco a poco'], ['abre', 'Filtro que abre'], ['cierra', 'Filtro que cierra']];
function regExtra(n, r) { if (r && isFinite(r.g) && r.g > 0) n.g = clamp(+r.g, .06, 4); if (r && AUTOS.some(x => x[0] === r.au)) n.au = r.au; return n; }
function autoAt(r, b) {
  const p = clamp((b - r.at) / Math.max(1e-6, r.len), 0, 1), o = {};
  let g = r.g != null ? r.g : 1;
  if (r.au === 'sube') g *= .06 + .94 * p * p; else if (r.au === 'baja') g *= .06 + .94 * (1 - p) * (1 - p);
  if (r.au === 'abre') o.lpf = 220 * Math.pow(2, p * 6.4); else if (r.au === 'cierra') o.lpf = 220 * Math.pow(2, (1 - p) * 6.4);
  o.g = g; return o;
}
function withAuto(el, ev) {
  if (!el.regs) return ev;
  const r = el.regs.find(x => (x.g != null || x.au) && ev.b >= x.at - 1e-9 && ev.b < x.at + x.len - 1e-9); if (!r || !ev.v || typeof ev.v !== 'object') return ev;
  const A2 = autoAt(r, ev.b), v = Object.assign({}, ev.v);
  if (A2.g !== 1) v.gain = (v.gain != null ? v.gain : 1) * A2.g;
  if (A2.lpf) v.lpf = Math.min(v.lpf != null ? v.lpf : 20000, A2.lpf);
  return { b: ev.b, e: ev.e, v, l: ev.l };
}
function secLayout() { const m = new Map(); let a = 0; for (const s of T.sections) { m.set(s.id, { a, b: s.bars }); a += s.bars; } return m; }
// Cuando cambian las partes (mover, alargar, duplicar, borrar), los bloques se van con su parte.
function remapRegs(old, src, fresh) {
  const nw = secLayout();
  for (const el of T.els) {
    if (!el.regs) continue;
    const pieces = [];
    for (const [nid, n] of nw) {
      const oid = old.has(nid) ? nid : src && src.get(nid), o = oid && old.get(oid); if (!o) continue;
      for (const r of el.regs) {
        const s0 = Math.max(r.at, o.a), s1 = Math.min(r.at + r.len, o.a + o.b); if (s1 - s0 < 1e-6) continue;
        const todo = s0 <= o.a + 1e-6 && s1 >= o.a + o.b - 1e-6;
        const st = n.a + (s0 - o.a), ln = todo ? n.b : Math.min(s1 - s0, Math.max(0, n.b - (s0 - o.a)));
        if (ln > 1e-6) pieces.push({ rid: r.id + (src && src.get(nid) && !old.has(nid) ? '+' : ''), at: st, len: ln, g: r.g, au: r.au });
      }
    }
    if (fresh) for (const sid of fresh) { const n = nw.get(sid), sc = T.sections.find(x => x.id === sid); if (n && sc && EL[el.type].on.includes(sc.type)) pieces.push({ rid: uid('r'), at: n.a, len: n.b }); }
    pieces.sort((x, y) => x.at - y.at);
    const out = [];
    for (const p of pieces) { const l = out[out.length - 1]; if (l && l._rid === p.rid && Math.abs(l.at + l.len - p.at) < 1e-6) l.len += p.len; else out.push({ id: uid('r'), at: p.at, len: p.len, _rid: p.rid, g: p.g, au: p.au }); }
    el.regs = out.map(r => regExtra({ id: r.id, at: r.at, len: r.len }, r));
  }
}
function newEl(type, t) {
  const d = EL[type];
  const e = { id: uid('e'), type, name: d.n, inst: d.snd.length ? d.snd[0][0] : '', v: 0, vol: 1, mute: false, oct: 0, fx: {}, notes: null, on: t.sections.filter(s => d.on.includes(s.type)).map(s => s.id) };
  e.regs = regsFromOn(t, e.on);
  if (d.kind === 'drum') e.steps = parseSteps(d.steps[0]);
  if (d.kind === 'gen') { e.seed = (Math.random() * 1e9) | 0; e.vowel = 'a'; e.v = d.vars.length > 1 ? 1 : 0; }
  if (d.kind === 'code') e.expr = d.expr;
  if (d.kind === 'sample') Object.assign(e, { sname: 'audio' + Math.random().toString(36).slice(2, 7), audio: null, smode: 'steps', steps: parseSteps(d.steps[0]), every: 2, fit: true, pitch: 0, begin: 0, end: 1, reverse: false, voice: 'normal', tune: false, harm: 0, chop: 0, stut: 0, cseed: (Math.random() * 1e9) | 0 });
  const used = new Set(t.els.map(x => x.name)); let n = e.name, i = 2; while (used.has(n)) n = `${e.name} ${i++}`; e.name = n;
  return e;
}
// los tracks de la versión anterior eran puro código: cada capa se vuelve un elemento de código
function migrate(o) {
  const t = newTrack(o.name || 'Track');
  Object.assign(t, { id: o.id, named: !!o.named, c: o.c || Date.now(), t: o.t || Date.now(), mix: Object.assign(defMix(), o.mix || {}), master: Object.assign(defMaster(), o.master || {}), dirty: true, synced: !!o.synced });
  const code = typeof o.code === 'string' ? o.code : '';
  try { const r = evaluate(code); if (r.bpm) t.bpm = Math.round(r.bpm); t.vinyl = r.vinyl > 0; } catch (e) {}
  for (const b of splitBlocks(code).blocks) {
    const expr = code.slice(b.exprStart, b.end).trim();
    if (expr) t.els.push({ id: uid('e'), type: 'codigo', name: b.name === '$' ? 'Código' : b.name, inst: '', v: 0, vol: (o.vol && o.vol[b.key]) || 1, mute: b.muted, expr, fx: {}, oct: 0, notes: null, on: t.sections.map(s => s.id) });
  }
  return t;
}
function fixTrack(t) {
  if (!t.v) return migrate(t);
  t.sections = Array.isArray(t.sections) && t.sections.length ? t.sections : defSections();
  for (const sc of t.sections) { sc.bars = clamp(Math.round(+sc.bars || 8), 1, 64); if (sc.name != null) { sc.name = cleanName(sc.name); if (!sc.name) delete sc.name; } }
  t.els = Array.isArray(t.els) ? t.els.filter(e => EL[e.type]) : [];
  for (const e of t.els) {
    const d = EL[e.type];
    e.on = Array.isArray(e.on) ? e.on : [];
    e.regs = Array.isArray(e.regs) ? e.regs.filter(r => r && isFinite(r.at) && isFinite(r.len) && r.len > 0).map(r => regExtra({ id: String(r.id || uid('r')), at: Math.max(0, +r.at), len: +r.len }, r)) : regsFromOn(t, e.on);
    e.fx = e.fx || {}; e.oct = e.oct || 0; e.vol = e.vol == null ? 1 : e.vol;
    if ((d.kind === 'drum' || d.kind === 'sample') && !Array.isArray(e.steps)) e.steps = parseSteps(d.steps[0]);
    if (d.kind === 'sample') { e.clips = Array.isArray(e.clips) ? e.clips.filter(c => c && isFinite(c.at) && isFinite(c.off) && isFinite(c.len) && c.len > 0).map(c => ({ id: String(c.id || uid('c')), at: Math.max(0, +c.at), off: Math.max(0, +c.off), len: +c.len, fi: Math.max(0, +c.fi || 0), fo: Math.max(0, +c.fo || 0), g: c.g == null ? 1 : clamp(+c.g, 0, 2) })) : []; if (e.smode === 'clips' && !e.clips.length) e.smode = 'steps';
      e.sname = e.sname || 'audio' + Math.random().toString(36).slice(2, 7); e.smode = e.smode || 'steps'; e.every = e.every || 2; e.pitch = e.pitch || 0; e.begin = e.begin || 0; e.end = e.end == null ? 1 : e.end; e.voice = e.voice || 'normal'; e.harm = e.harm || 0; e.chop = e.chop || 0; e.stut = e.stut || 0; e.cseed = e.cseed || 1; e.tune = !!e.tune; }
    if (e.notes && !Array.isArray(e.notes)) e.notes = null;
  }
  t.mix = Object.assign(defMix(), t.mix || {}); t.master = Object.assign(defMaster(), t.master || {});
  if (!ROOTS.includes(t.root)) t.root = 'E';
  if (!SCALES.some(s => s[0] === t.scale)) t.scale = 'hijaz';
  if (!PROGS.some(p => p[0] === t.prog) && !(t.prog === 'azar' && /^<[-\d ]+>$/.test(t.progStr || ''))) t.prog = 'ondas';
  t.bpm = clamp(+t.bpm || 122, 60, 180);
  return t;
}
let store = lsGet(LS, null);
if (!store || !Array.isArray(store.tracks) || !store.tracks.length) { const t = newTrack('Mi primera canción'); store = { tracks: [t], cur: t.id }; }
store.tracks = store.tracks.map(fixTrack);
let T = store.tracks.find(t => t.id === store.cur) || store.tracks[0];
if (!lsGet('sintetiko-v2', false)) { lsSet('sintetiko-v2', true); if (T.els.length) { const t = newTrack('Mi primera canción'); store.tracks.push(t); T = t; } }
let mode = 'els', sel = null, exWhich = 'song';
const solo = new Set(), openFx = new Set();
let lsT = 0;
const saveLocal = () => { clearTimeout(lsT); lsT = setTimeout(() => lsSet(LS, { tracks: store.tracks, cur: T.id }), 300); };
function touch() { T.t = Date.now(); T.dirty = true; saveLocal(); queueWrite(T); }

// ---------- melodías generadas en tu escala ----------
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function motif(seed, dens, long) {
  const r = rng(seed), out = [];
  let d = r() < .5 ? 0 : 4;
  for (let k = 0; k < 16; k++) {
    const strong = long ? k % 4 === 0 : k % 4 === 0;
    if (k === 0 || r() < dens * (strong ? 1.35 : (long ? .35 : .8))) {
      if (k > 0) { let st = [-2, -1, -1, 1, 1, 2, 0, 3, -3][Math.floor(r() * 9)]; if (d + st > 6 || d + st < -3) st = -st; d += st; if (st === 0 && r() < .5) d += d > 2 ? -1 : 1; }
      if (k >= 14 && r() < .6) d = 0;
      out.push(String(d));
    } else out.push('~');
  }
  return out.join(' ');
}

// ---------- notas editables ----------
const ROLL = { lo: -3, hi: 9 };
let ROLLDUR = 1; // duración de las notas nuevas en pasos (1 = 1/16)
const DURS = [[1, '1/16'], [2, '1/8'], [4, '1/4'], [8, '1/2'], [16, '1 compás']];
// pasos que siguen sonando después de cada nota (por su duración)
function heldOf(el) { const ns = notesOf(el), ls = el.lens || [], h = new Array(16).fill(null); ns.forEach((n, s) => { if (n == null) return; const L = clamp(ls[s] | 0, 1, 16); for (let k = 1; k < L && s + k < 16 && ns[s + k] == null; k++) h[s + k] = n; }); return h; }
const isRoll = el => { const d = EL[el.type]; return (d.kind === 'mel' && el.type !== 'pad' && !d.chords) || d.kind === 'gen'; };
const span = el => EL[el.type].kind === 'gen' ? 2 : 1;
function basePattern(el) { const d = EL[el.type], v = d.vars[clamp(el.v, 0, d.vars.length - 1)]; return d.kind === 'gen' ? motif(el.seed, v[1], d.long) : v[1]; }
function notesOf(el) {
  if (el.notes) return el.notes;
  const st = new Array(16).fill(null);
  try { for (const ev of mini(basePattern(el), -1).q(0, 1)) { if (ev.b < -1e-9 || ev.b >= 1) continue; const x = ev.b * 16, r = Math.round(x); if (Math.abs(x - r) < 1e-4 && r < 16) { const n = parseFloat(ev.v); if (!isNaN(n)) st[r] = n; } } } catch (e) {}
  return st;
}
function notesStr(el) {
  const ns = notesOf(el), long = EL[el.type].long, tk = [];
  let held = false;
  const hd = el.lens ? heldOf(el) : null;
  ns.forEach((n, s) => { if (n == null) { tk.push((long && held) || (hd && hd[s] != null) ? '_' : '~'); } else { tk.push(String(n)); held = true; } });
  if (long) { const first = tk.findIndex(x => x !== '_' && x !== '~'); for (let i = 0; i < first; i++) tk[i] = '~'; }
  return tk.join(' ');
}
function noteName(deg, el) {
  try { const m = scaleNote(deg, `${T.root}${EL[el.type].oct + (el.oct || 0)}:${T.scale}`); return NOTE[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1); } catch (e) { return String(deg); }
}

// ---------- de elementos a código ----------
function stepsStr(snd, on) {
  if (!on.some(Boolean)) return `s("${snd}").struct("~")`;
  for (const N of [1, 2, 4, 8, 16]) {
    const w = 16 / N, tk = []; let ok = true;
    for (let k = 0; k < N && ok; k++) { for (let j = 1; j < w; j++) if (on[k * w + j]) ok = false; tk.push(on[k * w] ? snd : '~'); }
    if (!ok) continue;
    if (tk.every(x => x === snd)) return `s("${N === 1 ? snd : snd + '*' + N}")`;
    if (N >= 8) for (const bl of [2, 4]) { const head = tk.slice(0, bl); if (tk.every((x, k) => x === head[k % bl])) return `s("[${head.join(' ')}]*${N / bl}")`; }
    return `s("${tk.join(' ')}")`;
  }
}
// redobles: un paso puede sonar 2, 3 o 4 veces (los rolls de hats del trap)
function rollStr(el) {
  const r = el.rolls || [];
  return `s("${el.steps.map((on, j) => !on ? '~' : (r[j] | 0) > 1 ? `[${Array(clamp(r[j] | 0, 2, 4)).fill(el.inst).join(' ')}]` : el.inst).join(' ')}")`;
}
// extras de los estilos: sidechain del bombo, 808 largo y su glide
const extraStr = el => (el.duck > 0 ? `.duck(${r4(clamp(+el.duck, 0, .9))})` : '') + (el.leg > 0 ? `.legato(${r4(clamp(+el.leg, .1, 16))})` : '') + (el.glide > 0 ? `.glide(${r4(clamp(+el.glide, .01, .4))})` : '') + (el.swing > 0 ? `.swing(${r4(clamp(+el.swing, 0, 1))})` : '');
const ident = n => { let s = n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ''); if (!/^[a-z]/.test(s)) s = 'capa' + s; return s; };
// efectos por elemento: valores de 0 a 1 que se traducen a parámetros reales
const FX = [
  ['cut', 'Filtro', 1, v => v >= .99 ? 'Abierto' : Math.round(80 * Math.pow(2, v * 7.8)) + ' Hz', v => v < .99 ? `.lpf(${Math.round(80 * Math.pow(2, v * 7.8))})` : ''],
  ['res', 'Resonancia', 0, v => Math.round(v * 100), v => v > .01 ? `.lpq(${r4(.5 + v * 18)})` : '', 'mel'],
  ['env', 'Envolvente', .3, v => Math.round(v * 100), v => `.lpenv(${r4(v * 9)})`, 'bajo'],
  ['att', 'Ataque', 0, v => Math.round(v * 2000) + ' ms', v => v > .005 ? `.attack(${r4(v * 2)})` : '', 'mel'],
  ['rel', 'Release', .1, v => Math.round(v * 3000) + ' ms', v => `.release(${r4(Math.max(.02, v * 3))})`, 'mel'],
  ['room', 'Reverb', 0, v => Math.round(v * 100), v => v > .01 ? `.room(${r4(v)})` : ''],
  ['delay', 'Eco', 0, v => Math.round(v * 100), v => v > .01 ? `.delay(${r4(v)})` : ''],
  ['drive', 'Distorsión', 0, v => Math.round(v * 100), v => v > .01 ? `.shape(${r4(v * .9)})` : ''],
  ['crush', 'Lo-fi', 0, v => v > .02 ? Math.round(16 - v * 12) + ' bits' : 'Limpio', v => v > .02 ? `.crush(${Math.round(16 - v * 12)})` : ''],
  ['pan', 'Paneo', .5, v => v < .48 ? 'Izq ' + Math.round((.5 - v) * 200) : v > .52 ? 'Der ' + Math.round((v - .5) * 200) : 'Centro', v => Math.abs(v - .5) > .02 ? `.pan(${r4(v)})` : '']
];
const fxFor = el => { const d = EL[el.type], mel = d.kind === 'mel' || d.kind === 'gen'; return FX.filter(f => !f[5] || (f[5] === 'mel' && mel) || (f[5] === 'bajo' && el.type === 'bajo')); };
const fxStr = el => fxFor(el).map(f => el.fx[f[0]] != null ? f[4](el.fx[f[0]]) : '').join('');
const trimDur = el => { const b = A.SAMPLES.get(el.sname); return b ? b.duration * Math.max(.01, el.end - el.begin) : 1; };
function sampleSpeed(el, t) { let sp = Math.pow(2, (el.pitch || 0) / 12); if (el.smode === 'loop' && el.fit) sp *= trimDur(el) / (el.every * 240 / t.bpm); return r4(clamp(sp, .05, 8)); }
function exprOf(el, t) {
  const d = EL[el.type], prog = progOf(t), sc = () => `.scale("${t.root}${d.oct + (el.oct || 0)}:${t.scale}")`;
  if (d.kind === 'drum') return `${el.rolls && el.rolls.some(n => n > 1) ? rollStr(el) : stepsStr(el.inst, el.steps)}${d.accent || ''}.gain(${d.gain})${d.fx || ''}${fxStr(el)}${extraStr(el)}`;
  if (d.kind === 'mel') {
    const v = d.vars[clamp(el.v, 0, d.vars.length - 1)], pat = el.notes ? notesStr(el) : v[1];
    const vfx = el.inst.startsWith('i_') ? v[2].replace(/\.lpf\([^)]*\)/g, '') : v[2];
    return `n("${pat}")${d.prog && prog !== '0' ? `.add("${prog}")` : ''}${sc()}.s("${el.inst}")${vfx}.gain(${d.gain})${fxStr(el)}${extraStr(el)}`;
  }
  if (d.kind === 'gen') { const v = d.vars[clamp(el.v, 0, d.vars.length - 1)]; return `n("${el.notes ? notesStr(el) : motif(el.seed, v[1], d.long)}").slow(2)${sc()}.s("${el.inst}")${d.vowel ? `.vowel("${el.vowel || 'a'}")` : ''}${v[2]}.gain(${d.gain})${fxStr(el)}${extraStr(el)}`; }
  if (d.kind === 'sample') {
    if (!A.SAMPLES.get(el.sname)) return 'silence';
    if (el.smode === 'clips') return `s("${el.sname}").struct("~")`; // los clips se tocan aparte, en songEvents
    const nm = el.reverse ? el.sname + 'r' : el.sname, vc = VOICES.find(v => v[0] === (el.voice || 'normal')) || VOICES[0];
    const sp0 = sampleSpeed(el, t) * Math.pow(2, vc[2] / 12), shifts = voiceShifts(el);
    const b0 = el.reverse ? 1 - el.end : el.begin, b1 = el.reverse ? 1 - el.begin : el.end;
    let range = `.begin(${r4(b0)}).end(${r4(b1)})`;
    if (el.smode === 'steps' && el.chop) { const r = rng(el.cseed || 1), N = el.chop, w = (b1 - b0) / N, bs = [], es = []; for (let j = 0; j < 16; j++) { const k = Math.floor(r() * N); bs.push(r4(b0 + k * w)); es.push(r4(b0 + (k + 1) * w)); } range = `.begin("${bs.join(' ')}").end("${es.join(' ')}")`; }
    const head = el.smode === 'loop' ? `s("${nm}").struct("x").slow(${el.every})` : stepsStr(nm, el.steps);
    const one = (st, g, i) => `${head}${range}.speed(${r4(clamp(sp0 * Math.pow(2, st / 12), .05, 8))})${el.stut ? `.ply(${el.stut})` : ''}${el.smode === 'loop' ? `.cut(${i + 1})` : ''}${vc[3]}${fxStr(el)}.gain(${r4(g)})`;
    return shifts.length === 1 ? one(shifts[0], d.gain, 0) : `stack(\n${shifts.map((st, i) => one(st, d.gain * (i ? .5 : .85), i)).join(',\n')}\n)`;
  }
  return el.expr || 'silence';
}
function compile(t) {
  const used = new Set(), keys = new Map(), lines = [];
  lines.push(`// ${t.name} · ${t.root} ${scaleLabel(t.scale).toLowerCase()}`);
  lines.push(`// ${t.sections.map(s => `${secLabel(s.type).toLowerCase()} ${s.bars}`).join(' · ')}`);
  lines.push(`bpm(${t.bpm})`);
  if (t.vinyl) lines.push('vinyl(.4)');
  lines.push('');
  for (const el of t.els) {
    let k = ident(el.name), base = k, i = 2;
    while (used.has(k)) k = base + (i++);
    used.add(k); keys.set(k, el); el._k = k;
    lines.push(`${el.mute ? '_' : ''}${k}: ${String(exprOf(el, t)).replace(/\n(?=[^\s])/g, '\n  ')}`);
  }
  return { code: lines.join('\n') + '\n', keys };
}

// ---------- evaluar ----------
let R = { bpm: 122, blocks: [], code: '' }, CODE = '';
function run() {
  const { code, keys } = compile(T);
  CODE = code;
  let r;
  try { r = evaluate(code); } catch (e) { showErr(e.message); return false; }
  for (const el of T.els) el._err = null;
  for (const b of r.blocks) { b.el = keys.get(b.name); if (b.el && b.err) b.el._err = b.err; b.play = b.pat; }
  R = r;
  const bad = T.els.filter(e => e._err);
  showErr(bad.length ? bad.map(e => `${e.name}: ${e._err}`).join(' · ') : '');
  syncAudio();
  return true;
}
function showErr(t) { $('err').textContent = t; }

// ---------- estructura ----------
const total = () => T.sections.reduce((a, s) => a + s.bars, 0);
function secAt(bar) { let a = 0; for (let i = 0; i < T.sections.length; i++) { const s = T.sections[i]; if (bar < a + s.bars) return { i, s, start: a }; a += s.bars; } return null; }
const secStart = id => { let a = 0; for (const s of T.sections) { if (s.id === id) return a; a += s.bars; } return 0; };
function sweepAt(p) { if (!T.trans) return 0; const sc = secAt(Math.floor(p)); if (!sc || sc.s.type !== 'subida') return 0; const f = (p - sc.start) / sc.s.bars; return 72 * f * f; }
const strumOf = el => { const d = EL[el.type]; if (d.kind !== 'mel') return 0; const v = d.vars[clamp(el.v, 0, d.vars.length - 1)]; return v[3] || 0; };
const elOn = (el, b) => !!el.regs && el.regs.some(r => b >= r.at - 1e-9 && b < r.at + r.len - 1e-9);
function songEvents(from, to, edge) {
  const out = [];
  clipEvents(from, to, edge, out);
  for (const b of R.blocks) {
    const el = b.el;
    if (!b.play || !el || el.mute || b.muted || (solo.size && !solo.has(el.id))) continue;
    let evs; try { evs = b.play.q(from, to); } catch (e) { continue; }
    const keep = evs.filter(ev => ev.b >= from - 1e-9 && ev.b < to - 1e-9 && elOn(el, ev.b + 1e-6)), st = strumOf(el);
    if (!st) { for (const ev of keep) out.push({ key: b.name, ev: withAuto(el, ev) }); continue; }
    const g = new Map(), cpsS = T.bpm / 240;
    for (const ev of keep) { const k = Math.round(ev.b * 1e5); if (!g.has(k)) g.set(k, []); g.get(k).push(ev); }
    for (const arr of g.values()) { arr.sort((p, q) => ((p.v && p.v.note) || 0) - ((q.v && q.v.note) || 0)); arr.forEach((ev, i) => out.push({ key: b.name, ev: withAuto(el, i ? { b: ev.b + i * st * cpsS, e: ev.e, v: ev.v, l: ev.l } : ev) })); }
  }
  if (T.trans) {
    let a = 0;
    T.sections.forEach((s, i) => {
      const nx = T.sections[i + 1];
      if (i > 0 && (s.type === 'groove' || s.type === 'drop') && a >= from && a < to) out.push({ key: '__fx', ev: { b: a, e: a + 1, v: { s: 'k_crash', gain: .2, hpf: 700, room: .25 }, l: [] } }); // platillo real y suave: el sintetizado sonaba a campana
      if (nx && (nx.type === 'drop' || nx.type === 'groove') && (s.type === 'subida' || s.type === 'break') && s.bars >= 2) { const r0 = a + s.bars - 2; if (r0 >= from && r0 < to) out.push({ key: '__fx', ev: { b: r0, e: r0 + 2, v: { s: 'riser', gain: .45 }, l: [] } }); }
      a += s.bars;
    });
  }
  return out;
}

// ---------- historial ----------
const snapT = () => JSON.stringify(T, (k, v) => (k === 't' || k === 'dirty' || k === 'synced' || k[0] === '_') ? undefined : v);
let H = { st: [snapT()], i: 0, key: null };
function pushHist(key) {
  const s = snapT();
  if (H.st[H.i] === s) return;
  if (key && key === H.key && H.i === H.st.length - 1 && H.i > 0) H.st[H.i] = s;
  else { H.st = H.st.slice(0, H.i + 1); H.st.push(s); if (H.st.length > 150) H.st.shift(); H.i = H.st.length - 1; }
  H.key = key || null; histUI();
}
function histUI() { $('undo').disabled = H.i <= 0; $('redo').disabled = H.i >= H.st.length - 1; }
function restore(i) { const o = JSON.parse(H.st[i]); for (const k of Object.keys(T)) if (!['id', 't', 'dirty', 'synced', 'c'].includes(k)) delete T[k]; Object.assign(T, o); fixTrack(T); H.i = i; H.key = null; touch(); run(); renderAll(); histUI(); }
const undo = () => { if (H.i > 0) { restore(H.i - 1); say('Deshiciste el último cambio'); } };
const redo = () => { if (H.i < H.st.length - 1) restore(H.i + 1); };
function change(fn, key, parts) { fn(); pushHist(key); touch(); run(); (parts || renderAll)(); }

// ---------- audio en vivo ----------
let ctx = null, eng = null;
const L = { on: false, c0: 0, t0: 0, cps: .5, last: 0, timer: 0, vis: [], raf: 0, at: 0, start: 0, loop: null, end: Infinity, stoppedAt: 0, filt: null };
function ensureAudio() {
  if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; ctx = new AC({ latencyHint: 'interactive' }); eng = new A.Engine(ctx); eng.meters = true; syncAudio(); syncMix(); syncMaster(); }
  return ctx;
}
const cycAt = t => L.c0 + (t - L.t0) * L.cps;
const songBar = k => L.loop ? L.loop[0] + ((((k + L.start - L.loop[0]) % L.loop[1]) + L.loop[1]) % L.loop[1]) : L.start + k;
const songPos = c => songBar(Math.floor(c)) + frac(c);
const volOf = el => el.vol == null ? 1 : el.vol;
function syncAudio() {
  if (!eng) return;
  const cps = T.bpm / 240;
  if (L.on && Math.abs(cps - L.cps) > 1e-9) { const tl = L.t0 + (L.last - L.c0) / L.cps; L.c0 = L.last; L.t0 = tl; }
  L.cps = cps; eng.setBpm(T.bpm); eng.setMix({ vinyl: T.vinyl ? .4 : 0 });
  for (const el of T.els) if (el._k) eng.setLayerGain(el._k, volOf(el));
}
function syncMix() { if (eng) { eng.setMix(Object.assign({}, T.mix, { vinyl: T.vinyl ? .4 : 0 })); L.filt = null; } }
function syncMaster() { if (eng) eng.setMaster(T.master); }
function tick() {
  const now = ctx.currentTime, to = cycAt(now + .15);
  if (to <= L.last) return;
  const from = L.last; L.last = to;
  for (let k = Math.floor(from); k < to; k++) {
    const a = Math.max(from, k), b = Math.min(to, k + 1), sb = songBar(k);
    if (!L.loop && sb >= total()) { L.end = Math.min(L.end, k); break; }
    const edge = L.fresh; L.fresh = false;
    for (const x of songEvents(sb + (a - k), sb + (b - k), edge)) {
      let t = L.t0 + ((x.ev.b - sb + k) - L.c0) / L.cps; if (t < now) t = now;
      const dur = (x.ev.e - x.ev.b) / L.cps;
      try { eng.play(x.ev, t, dur, x.key); } catch (e) { console.warn(e); }
      if (x.ev.l && x.ev.l.length) L.vis.push({ t, e: t + Math.max(.06, Math.min(dur, 1.2)), l: x.ev.l });
    }
  }
  const sw = sweepAt(songPos(Math.max(0, cycAt(now)))), f = T.mix.filt !== 0 ? T.mix.filt : sw;
  if (L.filt == null || Math.abs(f - L.filt) > .5) { eng.setMix({ filt: f }); L.filt = f; }
  if (eng.unknown.size) { showErr('No conozco estos sonidos: ' + [...eng.unknown].join(', ')); eng.unknown.clear(); }
}
let starting = false;
function start() {
  ensureAudio(); if (starting) return; starting = true;
  const slow = setTimeout(() => say('Cargando instrumentos…'), 350);
  Promise.all([ctx.resume(), Promise.race([preloadInst(T), new Promise(r => setTimeout(r, 6000))])]).then(() => {
    clearTimeout(slow); starting = false;
    if (L.on) return;
    run();
    const s0 = sel && T.sections.find(x => x.id === sel), sk = seekBar != null && seekBar < total() ? secAt(seekBar) : null, s = sk ? sk.s : s0;
    L.start = sk ? seekBar : s ? secStart(s.id) : 0;
    L.loop = LOOPR && LOOPR[0] + LOOPR[1] <= total() ? LOOPR.slice() : $('loopSec').checked ? (s ? [secStart(s.id), s.bars] : [0, total()]) : null;
    if (L.loop && sk) L.start = seekBar;
    if (LOOPR && L.loop && (L.start < L.loop[0] || L.start >= L.loop[0] + L.loop[1])) L.start = L.loop[0];
    L.end = Infinity; L.on = true; L.cps = T.bpm / 240; L.c0 = 0; L.t0 = ctx.currentTime + .08; L.last = 0; L.fresh = true; L.vis = []; L.filt = null; eng.loud = null;
    tick(); L.timer = setInterval(tick, 25);
    $('play').setAttribute('aria-pressed', 'true'); $('playL').textContent = 'Detener';
    loop();
  }).catch(() => { clearTimeout(slow); starting = false; say('El navegador no dejó reproducir audio. Toca otra vez.'); });
}
function stop() {
  if (!L.on) return;
  L.on = false; clearInterval(L.timer); eng.cut(); L.vis = []; L.stoppedAt = ctx.currentTime; syncMix();
  $('play').setAttribute('aria-pressed', 'false'); $('playL').textContent = 'Reproducir';
  setNow(-1, -1); hlActive(new Set()); renderPos(L.start); renderPH(L.start); drawMeters(); loop();
}
const toggle = () => L.on ? stop() : start();

// ---------- cuadro por cuadro ----------
let lastStep = -1, lastStep2 = -1, lastBar = -1, specBuf = null;
function loop() {
  cancelAnimationFrame(L.raf);
  const f = () => {
    if (!ctx) return;
    const now = ctx.currentTime;
    if (L.on) {
      const c = Math.max(0, cycAt(now));
      if (c >= L.end + .02) { seekBar = null; stop(); renderPos(0); renderPH(0); return; }
      const p = songPos(c), bar = Math.floor(p), st = Math.floor(frac(p) * 16), st2 = Math.floor(frac(p / 2) * 16);
      if (st !== lastStep || st2 !== lastStep2) { setNow(st, st2); lastStep = st; lastStep2 = st2; }
      if (bar !== lastBar) { lastBar = bar; renderPos(bar); drawPads(bar); markSec(bar); }
      renderPH(p); clipPH(p);
      if (mode === 'code') { const on = new Set(); L.vis = L.vis.filter(v => v.e > now - .05); for (const v of L.vis) if (v.t <= now && v.e > now) for (const o of v.l) on.add(o); hlActive(on); }
      if (now - L.at > .1) { L.at = now; eng.autoTick(); meterText(); }
    }
    drawSpec(); drawMeters();
    if (L.on || now - L.stoppedAt < 1.6 || REC.on) L.raf = requestAnimationFrame(f);
  };
  L.raf = requestAnimationFrame(f);
}
function meterText() {
  const tgt = eng.target(), lv = eng.lastLoud, pos = db => clamp((db + 30) / 30, 0, 1) * 100;
  $('lvBar').style.width = pos(lv) + '%'; $('lvTgt').style.left = pos(tgt) + '%';
  if (!T.master.on) { $('lvTxt').textContent = `Sin master · ${lv.toFixed(1)} dB`; return; }
  if (eng.loud == null || lv < -50) { $('lvTxt').textContent = 'Escuchando…'; return; }
  $('lvTxt').textContent = `${Math.abs(eng.loud - tgt) < 1.5 ? 'Listo' : 'Ajustando'} · ${eng.loud.toFixed(1)} dB · ganancia ${eng.makeupDb >= 0 ? '+' : ''}${eng.makeupDb.toFixed(1)}`;
}
function drawSpec() {
  const cv = $('spec'), w = cv.clientWidth, h = cv.clientHeight; if (!w) return;
  const dpr = devicePixelRatio || 1; if (cv.width !== w * dpr) { cv.width = w * dpr; cv.height = h * dpr; }
  const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
  c.fillStyle = getComputedStyle(cv).color;
  const n = Math.floor(w / 6), a = eng && eng.ana;
  if (a) { if (!specBuf) specBuf = new Uint8Array(a.frequencyBinCount); a.getByteFrequencyData(specBuf); }
  for (let i = 0; i < n; i++) {
    let m = 0;
    if (a) { const f0 = Math.floor(Math.pow(specBuf.length, i / n)), f1 = Math.max(f0 + 1, Math.floor(Math.pow(specBuf.length, (i + 1) / n))); for (let k = f0; k < f1 && k < specBuf.length; k++) m = Math.max(m, specBuf[k]); }
    const r = 1 + (m / 255) * 2.2, rows = Math.max(1, Math.round(m / 255 * 4));
    for (let j = 0; j < rows; j++) { c.globalAlpha = m > 8 ? .35 + .65 * m / 255 : .15; c.beginPath(); c.arc(i * 6 + 3, h - 4 - j * 8, r, 0, 6.3); c.fill(); }
  }
  c.globalAlpha = 1;
}
function renderPos(bar) {
  const sc = secAt(bar) || secAt(0), tb = total(), spb = 240 / T.bpm;
  $('pos').textContent = `Compás ${Math.min(tb, bar + 1)} de ${tb} · ${sc ? secName(sc.s) : ''} · ${mmss(bar * spb)} de ${mmss(tb * spb)}`;
}

// ---------- tu canción: forma, partes y pistas en una sola vista ----------
let cur = null, seekBar = null, GEO = null, WAVE = null;
const curEl = () => T.els.find(e => e.id === cur) || null;
const KW = { drum: .55, mel: .8, gen: .5, sample: .65, code: .5 };
let dens = new Map(), denKey = '';
function densities() {
  if (denKey === CODE) return dens;
  denKey = CODE; dens = new Map();
  for (const b of R.blocks) { if (!b.el || !b.play) continue; let n = 0; try { n = b.play.q(0, 4).filter(e => e.b >= 0).length / 4; } catch (e) {} dens.set(b.el.id, n); }
  return dens;
}
const waveSig = () => CODE + JSON.stringify(T.sections) + JSON.stringify(T.els.map(e => e.clips || 0)) + T.els.map(e => JSON.stringify(e.regs) + e.mute + volOf(e)).join('|') + JSON.stringify(T.mix) + T.vinyl;
function energyBars() {
  const tb = total(), out = new Float32Array(tb), dn = densities();
  for (const el of T.els) {
    if (el.mute || (solo.size && !solo.has(el.id))) continue;
    const d = EL[el.type], w = (el.type === 'bombo' ? 1 : (KW[d.kind] || .5)) * Math.min(1.3, volOf(el)) * (.45 + .55 * Math.min(1, (dn.get(el.id) || 0) / 8));
    for (let k = 0; k < tb; k++) if (elOn(el, k + .5)) out[k] += w;
  }
  if (T.trans) { let a = 0; for (const s of T.sections) { if (s.type === 'subida') for (let k = 0; k < s.bars; k++) out[a + k] *= .5 + .5 * Math.pow((k + 1) / s.bars, 1.5); a += s.bars; } }
  let mx = 0; for (const v of out) mx = Math.max(mx, v);
  if (mx > 0) for (let i = 0; i < tb; i++) out[i] = Math.pow(out[i] / mx, .8);
  return out;
}
const sndName = el => { const d = EL[el.type]; if (d.kind === 'sample') return el.audio ? (el.audio.name || 'Tu audio') : 'Sin audio todavía'; if (d.kind === 'code') return 'Código'; const s = d.snd.find(x => x[0] === el.inst); return s ? s[1] : ''; };
function renderArr() {
  const tb = total(), secs = T.sections, real = WAVE && WAVE.sig === waveSig();
  $('tlLen').textContent = `· ${mmss(tb * 240 / T.bpm)}`;
  let h = tlbarHTML();
  h += `<div class="ar ovr"><div class="th lbl"><b>Forma</b><small>${real ? 'Audio real' : T.els.length ? 'Estimada' : ''}</small></div><div class="cw"><canvas id="ovw" role="img" aria-label="Forma de tu canción. Toca para escuchar desde ese punto"></canvas></div></div>`;
  h += `<div class="ar sr"><div class="th lbl"><b>Partes</b><small>${tb} compases<span class="sechint"> · toca una para editarla</span></small><button class="lnk secadd" type="button" data-se="end" title="Agregar una parte al final de la canción">+ Parte</button></div><div class="secs">${secs.map(s => `<button type="button" data-sec="${s.id}" draggable="true" style="--b:${s.bars}" aria-pressed="${sel === s.id}" title="Editar ${esc(secName(s))}. Arrástrala para moverla"><b>${esc(secName(s))}</b><span>${s.bars}</span></button>`).join('')}</div></div>`;
  h += rulerHTML(tb);
  h += T.els.map(el => `<div class="ar tr${el.id === cur ? ' cur' : ''}${el.mute ? ' off' : ''}" data-el="${el.id}"><div class="th"><button class="tn" type="button" data-a="pick" aria-pressed="${el.id === cur}"><b>${esc(el.name)}</b><small>${esc(sndName(el))}</small></button><canvas class="mt" data-k="${esc(el._k || '')}" aria-hidden="true"></canvas><button class="tg ms" type="button" data-a="mute" aria-pressed="${el.mute}" title="Silenciar" aria-label="Silenciar ${esc(el.name)}">M</button><button class="tg so" type="button" data-a="solo" aria-pressed="${solo.has(el.id)}" title="Solo" aria-label="Solo ${esc(el.name)}">S</button></div>${laneHTML(el, tb)}</div>`).join('');
  h += `<div class="ar addr"><div class="th"><button class="pill ${T.els.length ? 'ghost' : ''} sm" id="addBtn" type="button">+ Agregar sonido</button><button class="pill ghost sm" type="button" data-sampler title="Sube una canción, córtala en pedazos y tócalos">Sampler</button></div><div class="cells"><span class="hint">${T.els.length ? 'Cada bloque es donde suena ese sonido. Doble clic en un espacio vacío dibuja uno nuevo.' : 'Todavía no hay sonidos'}</span></div></div>`;
  const s = sel && secs.find(x => x.id === sel);
  if (s) {
    const i = secs.indexOf(s);
    h += `<div class="sed"><span class="lab">Nombre</span><input class="secnm" type="text" data-se="name" maxlength="24" value="${esc(s.name || '')}" placeholder="${esc(secLabel(s.type))}" aria-label="Nombre de la parte" autocomplete="off" spellcheck="false">
      <span class="lab">Tipo</span><div class="seg" data-se="type">${SECS.map(([k, n]) => `<button type="button" data-v="${k}" aria-pressed="${s.type === k}">${n}</button>`).join('')}</div>
      <span class="lab">Compases</span><div class="seg" data-se="bars">${[4, 8, 16, 24, 32].map(b => `<button type="button" data-v="${b}" aria-pressed="${s.bars === b}">${b}</button>`).join('')}</div><span class="stp"><button class="lnk" type="button" data-se="menos" aria-label="Un compás menos" ${s.bars <= 1 ? 'disabled' : ''}>−</button><b>${s.bars}</b><button class="lnk" type="button" data-se="mas" aria-label="Un compás más" ${s.bars >= 64 ? 'disabled' : ''}>+</button></span>
      <button class="lnk" type="button" data-se="left" ${i === 0 ? 'disabled' : ''}>‹ Mover</button><button class="lnk" type="button" data-se="right" ${i === secs.length - 1 ? 'disabled' : ''}>Mover ›</button>
      <button class="lnk" type="button" data-se="dup">Duplicar</button><button class="lnk" type="button" data-se="add">+ Parte después</button><button class="lnk" type="button" data-se="del" ${secs.length < 2 ? 'disabled' : ''}>Quitar</button></div>`;
  }
  h += '<div class="ph" id="ph"></div>';
  const ar = $('arr'); ar.innerHTML = h; ar.style.setProperty('--zoom', ZOOM); ar.classList.toggle('zoomed', ZOOM > 1);
  layoutArr();
  drawWaves();
}
function layoutArr() {
  const cv = $('ovw'); if (!cv) return;
  const r0 = cv.getBoundingClientRect(), ra = $('arr').getBoundingClientRect(), bs = [...$('arr').querySelectorAll('.secs button[data-sec]')];
  let a = 0;
  GEO = { off: r0.left - ra.left + $('arr').scrollLeft, top: cv.closest('.ovr').offsetTop, w: r0.width, secs: bs.map((b, i) => { const r = b.getBoundingClientRect(), s = T.sections[i], g = { x0: r.left - r0.left, x1: r.right - r0.left, start: a, bars: s ? s.bars : 1 }; a += g.bars; return g; }) };
  const ph = $('ph'); if (ph) ph.style.top = GEO.top + 'px';
  drawOvw();
  renderPH(L.on && ctx ? songPos(Math.max(0, cycAt(ctx.currentTime))) : seekBar != null ? seekBar : (sel ? secStart(sel) : 0));
}
function drawOvw() {
  const cv = $('ovw'); if (!cv || !GEO) return;
  const w = cv.clientWidth, h = cv.clientHeight; if (!w) return;
  const dpr = devicePixelRatio || 1; if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
  const real = WAVE && WAVE.sig === waveSig(), en = real ? WAVE.bars : energyBars(), rows = 9, gy = h / rows;
  c.fillStyle = getComputedStyle(document.body).color;
  for (const g of GEO.secs) {
    const sw = g.x1 - g.x0, cols = Math.max(1, Math.min(g.bars * 2, Math.floor(sw / 5))), cw = sw / cols;
    for (let k = 0; k < cols; k++) {
      const b0 = g.start + Math.floor(k / cols * g.bars), b1 = Math.max(b0 + 1, g.start + Math.floor((k + 1) / cols * g.bars));
      let v = 0; for (let b = b0; b < b1; b++) v = Math.max(v, en[b] || 0);
      const half = v * rows / 2, x = g.x0 + (k + .5) * cw;
      for (let j = 0; j < rows; j++) {
        const dy = Math.abs(j - (rows - 1) / 2), q = clamp(half - dy + .5, 0, 1);
        c.globalAlpha = q < .05 ? .13 : .3 + .7 * q; c.beginPath(); c.arc(x, (j + .5) * gy, q < .05 ? .8 : .9 + q * Math.min(2, cw * .32), 0, 6.3); c.fill();
      }
    }
  }
  c.globalAlpha = 1;
}
function renderPH(p) {
  const ph = $('ph'); if (!ph || !GEO) return;
  const sc = secAt(Math.floor(p)) || secAt(0); if (!sc) return;
  const g = GEO.secs[sc.i]; if (!g) return;
  ph.style.transform = `translateX(${GEO.off + g.x0 + clamp((p - g.start) / g.bars, 0, 1) * (g.x1 - g.x0)}px)`;
}
function markSec(bar) { const sc = secAt(bar); document.querySelectorAll('.secs button[data-sec]').forEach(b => b.classList.toggle('now', !!sc && b.dataset.sec === sc.s.id)); }
function seek(bar) {
  seekBar = clamp(bar, 0, total() - 1);
  if (L.on) { stop(); start(); } else { renderPos(seekBar); renderPH(seekBar); say(`Desde el compás ${seekBar + 1}: dale play`); }
}
const renderTL = () => renderArr();
function pick(id) { cur = id; renderArr(); renderEd(); }
function bindArr() {
  const box = $('arr');
  box.addEventListener('click', e => {
    if (e.target.id === 'ovw') { if (!GEO) return; const r = e.target.getBoundingClientRect(), x = e.clientX - r.left, g = GEO.secs.find(q => x >= q.x0 - 2 && x <= q.x1 + 2); if (g) seek(g.start + Math.floor(clamp((x - g.x0) / (g.x1 - g.x0), 0, .999) * g.bars)); return; }
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'addBtn') { openAdd(); return; }
    const row = b.closest('.tr'), el = row && T.els.find(x => x.id === row.dataset.el);
    if (el) {
      if (b.dataset.a === 'pick') { pick(el.id); return; }
      if (b.dataset.a === 'mute') { change(() => { el.mute = !el.mute; }, null, () => { renderArr(); renderEd(); renderCode(); }); say(el.mute ? `${el.name} en silencio` : `${el.name} suena otra vez`); return; }
      if (b.dataset.a === 'solo') { if (solo.has(el.id)) solo.delete(el.id); else solo.add(el.id); renderArr(); renderEd(); return; }
      if (b.dataset.sec) { const id = b.dataset.sec; if (cur !== el.id) { cur = el.id; renderEd(); } change(() => { el.on = el.on.includes(id) ? el.on.filter(x => x !== id) : el.on.concat(id); }, null, renderArr); return; }
    }
    if (b.dataset.sec && b.closest('.secs')) { sel = sel === b.dataset.sec ? null : b.dataset.sec; seekBar = null; renderArr(); if (!L.on) renderPos(sel ? secStart(sel) : 0); return; }
    const se = b.closest('[data-se]'); if (!se) return;
    if (se.dataset.se === 'end') { addSec(); return; }
    const s = T.sections.find(x => x.id === sel); if (!s) return;
    const i = T.sections.indexOf(s), op = se.dataset.se;
    if (op === 'type') change(() => { s.type = b.dataset.v; });
    const _o = secLayout();
    if (op === 'bars') change(() => { s.bars = +b.dataset.v; remapRegs(_o); });
    if (op === 'menos' || op === 'mas') change(() => { s.bars = clamp(s.bars + (op === 'mas' ? 1 : -1), 1, 64); remapRegs(_o); });
    if (op === 'left' || op === 'right') change(() => { const j = i + (op === 'left' ? -1 : 1); T.sections.splice(i, 1); T.sections.splice(j, 0, s); remapRegs(_o); });
    if (op === 'dup' || op === 'add') change(() => { const n = { id: uid('s'), type: op === 'dup' ? s.type : 'groove', bars: op === 'dup' ? s.bars : 16 }; if (op === 'dup' && s.name) n.name = s.name; T.sections.splice(i + 1, 0, n); for (const el of T.els) if (op === 'dup' ? el.on.includes(s.id) : EL[el.type].on.includes(n.type)) el.on.push(n.id); remapRegs(_o, op === 'dup' ? new Map([[n.id, s.id]]) : null, op === 'add' ? [n.id] : null); sel = n.id; });
    if (op === 'del') change(() => { T.sections.splice(i, 1); for (const el of T.els) el.on = el.on.filter(x => x !== s.id); remapRegs(_o); sel = null; });
  });
  // Nombre propio para cada parte ("Coro", "Verso 2"...). Solo cambia lo que ves; el tipo decide cómo suena.
  box.addEventListener('change', e => {
    const inp = e.target.closest('input[data-se="name"]'); if (!inp) return;
    const s = T.sections.find(x => x.id === sel); if (!s) return;
    const v = cleanName(inp.value);
    if (v === (s.name || '')) return;
    change(() => { if (v && v !== secLabel(s.type)) s.name = v; else delete s.name; }, null, () => {
      const lb = box.querySelector(`.secs button[data-sec="${s.id}"]`); if (lb) { lb.querySelector('b').textContent = secName(s); lb.title = `Editar ${secName(s)}. Arrástrala para moverla`; }
      inp.value = s.name || ''; say(s.name ? `La parte ahora se llama ${s.name}` : 'La parte volvió a su nombre de tipo');
    });
  });
  box.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input[data-se="name"]')) e.target.blur(); });
  // Arrastrar una parte para cambiarla de lugar; sus sonidos se van con ella.
  let drag = null;
  box.addEventListener('dragstart', e => { const b = e.target.closest && e.target.closest('.secs button[data-sec]'); if (!b) return; drag = b.dataset.sec; b.classList.add('arrastra'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', drag); } catch (_) {} });
  box.addEventListener('dragover', e => {
    if (!drag) return; const b = e.target.closest && e.target.closest('.secs button[data-sec]'); if (!b) return;
    e.preventDefault(); const r = b.getBoundingClientRect(), izq = e.clientX < r.left + r.width / 2;
    box.querySelectorAll('.secs button').forEach(x => x.classList.remove('dl', 'dr')); if (b.dataset.sec !== drag) b.classList.add(izq ? 'dl' : 'dr');
  });
  box.addEventListener('drop', e => {
    if (!drag) return; const b = e.target.closest && e.target.closest('.secs button[data-sec]'); e.preventDefault();
    const from = drag; drag = null; if (!b || b.dataset.sec === from) { renderArr(); return; }
    const r = b.getBoundingClientRect(), izq = e.clientX < r.left + r.width / 2, s = T.sections.find(x => x.id === from);
    const _o = secLayout(); change(() => { T.sections.splice(T.sections.indexOf(s), 1); let j = T.sections.findIndex(x => x.id === b.dataset.sec); if (!izq) j++; T.sections.splice(j, 0, s); remapRegs(_o); sel = s.id; });
    say(`${secName(s)} cambió de lugar`);
  });
  box.addEventListener('dragend', () => { drag = null; box.querySelectorAll('.secs button').forEach(x => x.classList.remove('arrastra', 'dl', 'dr')); });
}
function addSec() {
  let n;
  const _o = secLayout(); change(() => { n = { id: uid('s'), type: 'groove', bars: 8 }; T.sections.push(n); for (const el of T.els) if (EL[el.type].on.includes(n.type)) el.on.push(n.id); remapRegs(_o, null, [n.id]); sel = n.id; seekBar = null; });
  say('Agregaste una parte al final: elige su tipo, su nombre y cuántos compases dura');
  const inp = document.querySelector('#arr input[data-se="name"]'); if (inp && matchMedia('(pointer:fine)').matches) inp.focus({ preventScroll: true });
}

// ---------- agregar elementos e ideas para empezar ----------
const IDEAS = window.SB_IDEAS || [];
function ideasHTML(fresh) { return `<div class="ideas">${IDEAS.map(I => `<button type="button" class="idea" data-idea="${I.id}"><b>${esc(I.n)}</b><span>${esc(I.d)}</span><small>${esc(I.root)} ${esc(scaleLabel(I.scale).toLowerCase())} · ${I.bpm} bpm${fresh ? '' : ' · canción nueva'}</small></button>`).join('')}</div>`; }
function renderAdd() {
  const fresh = !T.els.length;
  $('start').innerHTML = fresh ? `<div class="start"><div class="steps3"><div><b>1</b><span><strong>Agrega sonidos</strong>Elige una idea de abajo o agrega uno por uno.</span></div><div><b>2</b><span><strong>Decide dónde suenan</strong>Prende o apaga los bloques en cada parte.</span></div><div><b>3</b><span><strong>Revisa y exporta</strong>Mira cómo suena en cada lugar y descarga.</span></div></div>
    <div class="sh"><h3>Arma un beat al azar</h3><p>Elige un estilo. Cada vez que lo tocas sale una canción distinta.</p></div>${estilosHTML(true)}<div class="sh"><h3>O empieza con una idea</h3><p>Arranca con algo que ya suena y cámbialo todo a tu gusto.</p></div>${ideasHTML(true)}<div class="hb"><button class="pill ghost" type="button" data-open-add="1">O empieza desde cero</button><span class="hint">Recomendado: empieza por el bombo.</span></div></div>` : '';
  $('add').innerHTML = GROUPS.map(([g, gn]) => `<div class="grp"><span>${gn}</span><div>${Object.entries(EL).filter(([, d]) => d.g === g).map(([k, d]) => `<button type="button" data-add="${k}">${esc(d.n)}<small>${esc(d.h || '')}</small></button>`).join('')}</div></div>`).join('') + (fresh ? '' : `<div class="grp"><span>Ideas</span><div>${IDEAS.map(I => `<button type="button" data-idea="${I.id}">${esc(I.n)}<small>Canción nueva · ${esc(I.d)}</small></button>`).join('')}</div></div>`);
}
function openAdd() { renderAdd(); const o = $('addOv'); o.classList.remove('closing'); o.classList.add('on'); const f = o.querySelector('[data-add]'); if (f) f.focus({ preventScroll: true }); }
function closeAdd() { const o = $('addOv'); if (!o.classList.contains('on')) return; o.classList.add('closing'); setTimeout(() => o.classList.remove('on', 'closing'), 300); }
// ---------- estilos al azar: cada toque arma una canción distinta dentro del estilo ----------
const ESTILOS = window.SB_ESTILOS || [];
function estilosHTML(big) { return `<div class="estilos${big ? ' big' : ''}">${big ? '' : '<span class="lab">Estilo al azar</span>'}${ESTILOS.map(E => `<button type="button" class="estilo${T.estilo === E.id ? ' on' : ''}" data-estilo="${E.id}" title="${esc(E.d)}"><b>${esc(E.n)}</b>${big ? `<small>${esc(E.d)}</small>` : ''}</button>`).join('')}</div>`; }
function elDeSpec(t, x) {
  const e = newEl(x.type, t), d = EL[x.type];
  if (x.inst) e.inst = x.inst;
  if (x.v != null && d.vars && d.vars.length) e.v = clamp(x.v, 0, d.vars.length - 1);
  if (x.steps) e.steps = parseSteps(x.steps.replace(/\s/g, '').padEnd(16, '.').slice(0, 16));
  if (x.notes) e.notes = x.notes.slice(0, 16);
  if (x.vowel) e.vowel = x.vowel;
  if (x.fx) e.fx = Object.assign({}, x.fx);
  if (x.on) { e.on = t.sections.filter(s => x.on.includes(s.type)).map(s => s.id); e.regs = regsFromOn(t, e.on); }
  if (Array.isArray(x.rolls)) e.rolls = x.rolls.slice(0, 16);
  if (x.duck) e.duck = x.duck;
  if (x.leg) e.leg = x.leg;
  if (x.glide) e.glide = x.glide;
  if (x.swing) e.swing = x.swing;
  return e;
}
function applyEstilo(id) {
  const E = ESTILOS.find(x => x.id === id); if (!E) return;
  const spec = E.gen(Math.random);
  const build = t => {
    Object.assign(t, { root: spec.root, scale: spec.scale, bpm: spec.bpm, vinyl: !!spec.vinyl, prog: 'azar', progStr: spec.prog, estilo: id });
    if (spec.master && t.master) t.master.char = spec.master;
    t.els = t.els.filter(e => EL[e.type].kind === 'sample' && e.audio); // tus audios se quedan
    for (const x of spec.els) t.els.push(elDeSpec(t, x));
  };
  const enSitio = !T.els.some(e => !(EL[e.type].kind === 'sample' && e.audio)) || !!T.estilo;
  if (enSitio) change(() => { build(T); if (!T.named) T.name = E.n; cur = T.els[0] && T.els[0].id; });
  else { const t = newTrack(E.n); build(t); store.tracks.push(t); setTrack(t); cur = t.els[0] && t.els[0].id; touch(); renderAll(); }
  SEL = []; SELB = null; LOOPR = null; preloadInst(T); syncMix(); if (typeof syncMaster === 'function') syncMaster(); renderSide && renderSide();
  say(`${E.n}: ${T.root} ${scaleLabel(T.scale).toLowerCase()}, ${T.bpm} bpm. Dale play, y si no te late, tócalo otra vez${enSitio && T.els.length ? ' (Deshacer regresa a la anterior)' : ''}`);
}
// el dado de cada sonido: otro patrón al azar, del estilo de la canción si tiene
function rndEl(el) {
  const E = ESTILOS.find(x => x.id === T.estilo), d = EL[el.type], Z = window.SB_AZAR;
  let x = null;
  if (E) for (let k = 0; k < 6 && !x; k++) x = E.gen(Math.random).els.find(y => y.type === el.type);
  change(() => {
    if (d.kind === 'drum') el.steps = parseSteps(x && x.steps ? x.steps.replace(/\s/g, '').padEnd(16, '.').slice(0, 16) : Z.adorna(Math.random, Z.pick(Math.random, d.steps), .12));
    else if (x && x.notes) el.notes = x.notes.slice(0, 16);
    else if (x && x.v != null && d.vars) el.v = clamp(x.v, 0, d.vars.length - 1);
    else if (isRoll(el)) el.notes = Z.linea(Math.random, { pasos: [0, 2, 3, 4, 6, 8, 10, 11, 12, 14], notas: [0, 2, 4, 1, -1, 7, 5], dens: .55, salto: 3 });
    else if (d.vars) el.v = Math.floor(Math.random() * d.vars.length);
  }, null, () => { renderEd(); renderArr(); renderCode(); });
  say(`${el.name}: otra versión al azar`);
}
function applyIdea(id) {
  const I = IDEAS.find(x => x.id === id); if (!I) return;
  const build = t => { Object.assign(t, { root: I.root, scale: I.scale, prog: I.prog, bpm: I.bpm, vinyl: !!I.vinyl }); for (const [type, inst, v] of I.els) { const e = newEl(type, t), d = EL[type]; e.inst = inst; e.v = v; if (d.kind === 'drum') e.steps = parseSteps(d.steps[v]); t.els.push(e); } };
  if (!T.els.length) { change(() => { build(T); if (!T.named) T.name = I.n; cur = T.els[0] && T.els[0].id; }); }
  else { const t = newTrack(I.n); build(t); store.tracks.push(t); setTrack(t); cur = t.els[0] && t.els[0].id; touch(); renderAll(); }
  preloadInst(T); say(`${I.n}: dale play y cambia lo que quieras`);
}
function bindAdd() {
  $('start').addEventListener('click', e => { const es = e.target.closest('[data-estilo]'); if (es) applyEstilo(es.dataset.estilo); });
  for (const id of ['add', 'start']) $(id).addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.openAdd) { openAdd(); return; }
    if (b.dataset.add) { closeAdd(); addEl(b.dataset.add); }
    if (b.dataset.idea) { closeAdd(); applyIdea(b.dataset.idea); }
  });
  $('addX').addEventListener('click', closeAdd);
  $('addOv').addEventListener('click', e => { if (e.target.id === 'addOv') closeAdd(); });
}

// ---------- instrumentos reales: se cargan cuando se usan ----------
const instName = s => s && s.startsWith('i_') ? s.slice(2) : s && s.startsWith('k_') ? 'kit' : null;
function preloadInst(t, only) {
  const names = new Set();
  for (const el of (only ? [only] : t.els)) { const n = instName(el.inst); if (n) names.add(n); }
  if (!only && t.trans) names.add('kit'); // el platillo de los cambios de parte
  return Promise.all([...names].map(n => A.loadInst(n).catch(e => { console.warn(e); say('No se pudo cargar un instrumento. Revisa tu conexión.'); })));
}

// ---------- clips de audio: cortar, mover, recortar y fades, como en un DAW ----------
// Cada clip vive en la línea de la canción: at = compás donde empieza; off = segundo del audio donde arranca;
// len = cuánto dura en segundos; fi / fo = fade de entrada y de salida en segundos. El audio no se estira con el tempo.
const CPS = () => T.bpm / 240;
const clipEnd = c => c.at + c.len * CPS();
const clipSnap = (el, bars) => el._free ? bars : Math.round(bars * 4) / 4;
function clipsInit(el) {
  const buf = A.SAMPLES.get(el.sname); if (!buf || (el.clips && el.clips.length)) return;
  const first = el.regs && el.regs[0], off = el.begin * buf.duration;
  el.clips = [{ id: uid('c'), at: first ? first.at : 0, off, len: Math.max(.05, (el.end - el.begin) * buf.duration), fi: 0, fo: 0, g: 1 }];
  el._csel = el.clips[0].id;
}
function clipPos() { return L.on && ctx ? songPos(Math.max(0, cycAt(ctx.currentTime))) : seekBar != null ? seekBar : (sel ? secStart(sel) : 0); }
function clipEvents(from, to, edge, out) {
  const cps = CPS();
  for (const el of T.els) {
    if (EL[el.type].kind !== 'sample' || el.smode !== 'clips' || !el.clips || !el._k || el.mute || (solo.size && !solo.has(el.id))) continue;
    const buf = A.SAMPLES.get(el.sname); if (!buf) continue;
    const base = {}; for (const m of fxStr(el).matchAll(/\.(\w+)\(([-\d.]+)\)/g)) base[m[1]] = +m[2];
    for (const c of el.clips) {
      const s = c.at, e = clipEnd(c); let b0 = null, skip = 0;
      if (s >= from - 1e-9 && s < to - 1e-9) b0 = s;
      else if (edge && s < from && e > from + 1e-4) { b0 = from; skip = (from - s) / cps; }
      if (b0 == null) continue;
      const off = c.off + skip, len = c.len - skip; if (len < .01) continue;
      out.push({ key: el._k, ev: { b: b0, e: b0 + len * cps, l: [], v: Object.assign({}, base, { s: el.sname, begin: off / buf.duration, end: Math.min(1, (off + len) / buf.duration), speed: 1, gain: EL.audio.gain * (c.g == null ? 1 : c.g), fi: Math.max(0, c.fi - skip), fo: Math.min(c.fo, len) }) } });
    }
  }
}
function clipsHTML(el, buf) {
  if (!el.clips || !el.clips.length) clipsInit(el);
  const tb = total(), z = el._zoom || clamp(Math.round(640 / Math.max(8, Math.min(tb, 32))), 12, 160), sc = el.clips.find(c => c.id === el._csel);
  el._zoom = z;
  let a = 0; const marks = T.sections.map(s => { const x = a; a += s.bars; return `<span style="left:${x * z}px;width:${s.bars * z}px">${esc(secName(s))}</span>`; }).join('');
  const beats = `background-size:${z}px 100%`;
  return `<div class="clipe" data-clipe>
    <div class="clbar"><button class="pill sm" type="button" data-a="csplit">Cortar en el cabezal</button><button class="lnk" type="button" data-a="cdup" ${sc ? '' : 'disabled'}>Duplicar</button><button class="lnk" type="button" data-a="cdel" ${sc ? '' : 'disabled'}>Borrar</button><button class="lnk" type="button" data-a="cadd">+ Clip en el cabezal</button><span class="sp"></span><button class="lnk" type="button" data-a="cfree" aria-pressed="${!el._free}" title="Pega los clips a los tiempos">Imán ${el._free ? 'apagado' : 'prendido'}</button><button class="lnk zm" type="button" data-a="czoom" data-v="-1" aria-label="Alejar">−</button><button class="lnk zm" type="button" data-a="czoom" data-v="1" aria-label="Acercar">+</button></div>
    <div class="cltl" tabindex="0" aria-label="Línea de tiempo de ${esc(el.name)}"><div class="clin" style="width:${tb * z + 40}px"><div class="clsecs">${marks}</div><div class="cllane" style="${beats}">${el.clips.map(c => clipDiv(el, c, z, buf)).join('')}<i class="clph" aria-hidden="true"></i></div></div></div>
    <span class="hint">Arrastra un clip para moverlo y sus orillas para recortarlo. Los puntos de arriba son los fades. Doble clic corta el clip ahí. Toca la línea para poner el cabezal.</span>
  </div>`;
}
function clipDiv(el, c, z, buf) {
  const cps = CPS(), w = c.len * cps * z, fi = c.len ? c.fi / c.len * 100 : 0, fo = c.len ? c.fo / c.len * 100 : 0;
  return `<div class="clip${c.id === el._csel ? ' on' : ''}" data-c="${c.id}" style="left:${c.at * z}px;width:${Math.max(6, w)}px" role="button" aria-label="Clip de ${c.len.toFixed(2)} s en el compás ${Math.floor(c.at) + 1}"><canvas></canvas><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polygon class="fdi" points="0,0 ${fi},0 0,100"/><polygon class="fdo" points="100,0 ${100 - fo},0 100,100"/></svg><i class="ce l"></i><i class="ce r"></i><i class="cf l" style="left:${fi}%"></i><i class="cf r" style="left:${100 - fo}%"></i></div>`;
}
function clipWave(cv, el, c) {
  const buf = A.SAMPLES.get(el.sname); if (!buf) return;
  const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
  const dpr = devicePixelRatio || 1; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0);
  const d = buf.getChannelData(0), sr = buf.sampleRate, i0 = Math.floor(c.off * sr), n = Math.floor(c.len * sr), cols = Math.max(1, Math.floor(w / 3)), per = Math.max(1, Math.floor(n / cols));
  x.fillStyle = getComputedStyle(cv).color;
  for (let i = 0; i < cols; i++) {
    let m = 0; const a = i0 + i * per; for (let k = a; k < a + per && k < d.length; k += 8) m = Math.max(m, Math.abs(d[k]));
    const hh = Math.max(1, m * (h - 6)); x.fillRect(i * 3, (h - hh) / 2, 2, hh);
  }
}
function clipsAfter(el, card) {
  card.querySelectorAll('.clip').forEach(dv => { const c = el.clips.find(x => x.id === dv.dataset.c); if (c) clipWave(dv.querySelector('canvas'), el, c); });
  const tl = card.querySelector('.cltl'), sc = el.clips.find(c => c.id === el._csel) || el.clips[0];
  if (tl && sc && el._scrolled !== sc.id) { el._scrolled = sc.id; tl.scrollLeft = Math.max(0, sc.at * el._zoom - 60); }
  clipPH(clipPos());
}
function clipPH(p) {
  const el = curEl(); if (!el || el.smode !== 'clips') return;
  const ph = document.querySelector('#ed .clph'); if (ph) ph.style.transform = `translateX(${p * (el._zoom || 20)}px)`;
}
function clipsRow(el, tb) {
  const cps = CPS();
  return `<div class="cells clrow" data-clrow="${el.id}" title="Arrastra un clip para moverlo">${(el.clips || []).map(c => `<span data-c="${c.id}" class="${c.id === el._csel ? 'on' : ''}" style="left:${c.at / tb * 100}%;width:${Math.max(.4, c.len * cps / tb * 100)}%"></span>`).join('')}</div>`;
}
function splitClip(el, c, at) {
  const cps = CPS(), cut = (at - c.at) / cps;
  if (cut < .03 || cut > c.len - .03) return null;
  const b = { id: uid('c'), at, off: c.off + cut, len: c.len - cut, fi: 0, fo: Math.min(c.fo, c.len - cut), g: c.g };
  c.len = cut; c.fi = Math.min(c.fi, cut); c.fo = 0;
  el.clips.splice(el.clips.indexOf(c) + 1, 0, b);
  return b;
}
const reClips = () => { renderEd(); renderArr(); };
const CLIPOPS = {
  csplit(el) {
    const p = clipPos(), cands = el.clips.filter(c => c.at < p && clipEnd(c) > p), c = cands.find(x => x.id === el._csel) || cands[0];
    if (!c) { say('Pon el cabezal encima de un clip para cortarlo: toca la línea donde quieras cortar'); return; }
    let nb; change(() => { nb = splitClip(el, c, p); if (nb) el._csel = nb.id; }, null, reClips);
    say(nb ? 'Cortaste el clip en dos' : 'Ahí está muy cerca de la orilla del clip');
  },
  cdup(el) {
    const c = el.clips.find(x => x.id === el._csel); if (!c) return;
    change(() => { const n = Object.assign({}, c, { id: uid('c'), at: clipSnap(el, clipEnd(c)) }); el.clips.push(n); el._csel = n.id; }, null, reClips);
    say('Duplicaste el clip justo después');
  },
  cdel(el) {
    const c = el.clips.find(x => x.id === el._csel); if (!c) return;
    if (el.clips.length < 2) { say('Es el único clip: para quitar el audio usa otro modo o borra el sonido'); return; }
    change(() => { el.clips = el.clips.filter(x => x !== c); el._csel = null; }, null, reClips);
    say('Borraste el clip');
  },
  cadd(el) {
    const buf = A.SAMPLES.get(el.sname); if (!buf) return;
    change(() => { const n = { id: uid('c'), at: clipSnap(el, clipPos()), off: el.begin * buf.duration, len: Math.max(.05, (el.end - el.begin) * buf.duration), fi: 0, fo: 0, g: 1 }; el.clips.push(n); el._csel = n.id; }, null, reClips);
  },
  cfree(el) { el._free = !el._free; renderEd(); say(el._free ? 'Imán apagado: mueves los clips libres' : 'Imán prendido: los clips se pegan a los tiempos'); },
  czoom(el, b) { el._zoom = clamp(Math.round((el._zoom || 20) * (+b.dataset.v > 0 ? 1.6 : 1 / 1.6)), 6, 320); el._scrolled = null; renderEd(); }
};
// ---------- línea de tiempo: como el arreglo de Ableton o la playlist de FL ----------
// Cada sonido es una pista. Sus bloques (o clips de audio, con su forma de onda) se editan aquí mismo:
// - Clic elige; Shift+clic o arrastrar en un espacio vacío elige varios.
// - Arrastrar mueve (Alt/Opción copia); las orillas recortan; los puntos de arriba de un clip son sus fades.
// - Doble clic corta ahí; ⌘/Ctrl+E corta en el cabezal; ⌘D duplica; ⌘C y ⌘V copian y pegan en el cabezal; Supr borra.
// - Clic derecho (o mantener presionado en el celular) abre el menú.
// - ⌘/Ctrl + rueda o pellizcar hace zoom; la regla mueve el cabezal y, arrastrándola, marca el loop.
// - Todo se pega a la cuadrícula, que se hace más fina con el zoom; mantén Shift mientras arrastras para moverlo libre.
let SEL = [], SELB = null; // SEL: [{ el, id }]; SELB es el primero, para los atajos
let ZOOM = 1, IMAN = true, LOOPR = null, CLIPB = null;
const ZMAX = 32;
const isClipEl = el => EL[el.type].kind === 'sample' && el.smode === 'clips';
const blkOf = (el, id) => isClipEl(el) ? (el.clips || []).find(c => c.id === id) : (el.regs || []).find(r => r.id === id);
const blkAt = b => b.at, blkLen = (el, b) => isClipEl(el) ? b.len * CPS() : b.len;
const listOf = el => isClipEl(el) ? (el.clips || (el.clips = [])) : (el.regs || (el.regs = []));
const gridStep = () => ZOOM >= 12 ? 1 / 16 : ZOOM >= 6 ? 1 / 8 : ZOOM >= 3 ? 1 / 4 : ZOOM >= 1.5 ? 1 / 2 : 1;
function snapB(bars, el, free) {
  if (free || !IMAN) return bars;
  const st = el && !isClipEl(el) ? Math.max(.25, gridStep()) : Math.min(.25, gridStep());
  return Math.round(bars / st) * st;
}
const isSel = (el, id) => SEL.some(s => s.el === el.id && s.id === id);
// forma de onda: picos guardados una vez por audio, a 400 por segundo
const PEAKS = new Map();
function peaksOf(el) {
  const buf = A.SAMPLES.get(el.sname); if (!buf) return null;
  let p = PEAKS.get(el.sname); if (p && p.buf === buf) return p;
  const pps = 400, n = Math.max(1, Math.ceil(buf.duration * pps)), mn = new Float32Array(n), mx = new Float32Array(n), step = buf.sampleRate / pps;
  const chs = []; for (let c = 0; c < buf.numberOfChannels; c++) chs.push(buf.getChannelData(c));
  for (let i = 0; i < n; i++) {
    let lo = 0, hi = 0; const a = Math.floor(i * step), b = Math.min(chs[0].length, Math.floor((i + 1) * step)), st = Math.max(1, Math.floor((b - a) / 48));
    for (let j = a; j < b; j += st) { let v = 0; for (const d of chs) v += d[j]; v /= chs.length; if (v < lo) lo = v; if (v > hi) hi = v; }
    mn[i] = lo; mx[i] = hi;
  }
  p = { buf, pps, mn, mx }; PEAKS.set(el.sname, p); return p;
}
function laneHTML(el, tb) {
  const cps = CPS(), clips = isClipEl(el), list = clips ? (el.clips || []) : (el.regs || []);
  return `<div class="cells lane${clips ? ' lclip' : ''}" data-lane="${el.id}">${list.map(b => {
    const len = clips ? b.len * cps : b.len, on = isSel(el, b.id);
    const fades = clips ? `<canvas class="wv" aria-hidden="true"></canvas><i class="fh fi" style="left:${(b.fi || 0) / b.len * 100}%" title="Fade de entrada: arrástralo"></i><i class="fh fo" style="right:${(b.fo || 0) / b.len * 100}%" title="Fade de salida: arrástralo"></i>` : '';
    const mid = clips ? '' : midiHTML(el, b), au = clips ? '' : autoHTML(b);
    return `<div class="blk${clips ? ' clipb' : ''}${mid ? ' hasmid' : ''}${on ? ' on' : ''}" data-b="${b.id}" style="left:${b.at / tb * 100}%;width:${len / tb * 100}%" title="${clips ? 'Clip de audio' : esc(el.name)}: arrástralo, recórtalo desde sus orillas, doble clic para cortarlo, clic derecho para volumen y automatización">${fades}${mid}${au}<i class="bh l"></i><i class="bh r"></i></div>`;
  }).join('')}</div>`;
}
// las notas o golpes de un sonido, dibujados como un clip MIDI (un compás que se repite)
function midiOf(el) {
  const d = EL[el.type], sp = span(el), pts = [];
  if (d.kind === 'drum') { (el.steps || []).forEach((on, s) => { if (on) pts.push([s, 0, 1, 0]); }); return { sp: 1, pts, drum: true }; }
  if (d.kind !== 'mel' && d.kind !== 'gen') return null;
  const ns = notesOf(el), hd = el.lens ? heldOf(el) : [];
  ns.forEach((n, s) => { if (n == null) return; let L = 1; while (s + L < 16 && hd[s + L] === n) L++; pts.push([s, n, L, 1]); });
  if (!pts.length && d.chords) pts.push([0, 0, 16, 1]);
  return { sp, pts, drum: false };
}
function midiHTML(el, b) {
  const m = midiOf(el); if (!m || !m.pts.length) return '';
  const ys = m.pts.map(p => p[1]), lo = Math.min(...ys), hi = Math.max(...ys), rg = Math.max(1, hi - lo);
  const r = m.pts.map(([s, n, L]) => m.drum ? `<rect x="${s * 4 + .6}" y="8" width="2.2" height="84" rx="1"/>` : `<rect x="${s * 4}" y="${r4(8 + (1 - (n - lo) / rg) * 74)}" width="${Math.max(2.4, L * 4 - .8)}" height="10" rx="2"/>`).join('');
  const u = `url('data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 100" preserveAspectRatio="none" fill="#000">${r}</svg>`)}')`, sz = `${r4(100 / Math.max(1e-3, b.len / m.sp))}% 100%`;
  return `<div class="midr" aria-hidden="true" style="-webkit-mask-image:${u};mask-image:${u};-webkit-mask-size:${sz};mask-size:${sz}"></div>`;
}
function autoHTML(b) {
  if (!b.au && b.g == null) return '';
  const N = 24, pts = []; for (let i = 0; i <= N; i++) { const x = i / N, A2 = autoAt({ at: 0, len: 1, g: b.g, au: b.au }, x), y = A2.lpf ? 1 - Math.log2(A2.lpf / 220) / 6.4 : 1 - clamp(A2.g / 1.6, 0, 1); pts.push(`${r4(x * 100)},${r4(4 + y * 92)}`); }
  const nm = (AUTOS.find(x => x[0] === b.au) || [0, ''])[1] + (b.g != null && Math.abs(b.g - 1) > .01 ? `${b.au ? ' · ' : ''}${(20 * Math.log10(b.g)).toFixed(0)} dB` : '');
  return `<svg class="aut" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts.join(' ')}"/></svg><em class="autl">${esc(nm)}</em>`;
}
// dibuja la forma de onda y los fades dentro de cada clip
function drawWaves() {
  const ink = getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() || '#111';
  document.querySelectorAll('#arr .lane.lclip').forEach(ln => {
    const el = T.els.find(x => x.id === ln.dataset.lane); if (!el) return;
    const pk = peaksOf(el);
    ln.querySelectorAll('.blk').forEach(bd => {
      const c = blkOf(el, bd.dataset.b), cv = bd.querySelector('canvas.wv'); if (!c || !cv) return;
      const dpr = devicePixelRatio || 1, W = Math.max(1, bd.clientWidth), H = Math.max(1, bd.clientHeight), cw = Math.min(4096, Math.round(W * dpr)), ch = Math.round(H * dpr);
      if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
      const x = cv.getContext('2d'); x.setTransform(cw / W, 0, 0, ch / H, 0, 0); x.clearRect(0, 0, W, H);
      const on = bd.classList.contains('on'), mid = H / 2 + 5, amp = (H - 14) / 2 * Math.min(2, c.g == null ? 1 : c.g);
      x.fillStyle = on ? 'rgba(255,255,255,.95)' : 'rgba(255,255,255,.8)';
      if (pk) {
        for (let px = 0; px < W; px++) {
          const t0 = c.off + px / W * c.len, t1 = c.off + (px + 1) / W * c.len, i0 = Math.floor(t0 * pk.pps), i1 = Math.max(i0 + 1, Math.floor(t1 * pk.pps));
          let lo = 0, hi = 0; for (let i = i0; i < i1 && i < pk.mn.length; i++) { if (pk.mn[i] < lo) lo = pk.mn[i]; if (pk.mx[i] > hi) hi = pk.mx[i]; }
          const tt = px / W * c.len, f = (c.fi && tt < c.fi ? tt / c.fi : 1) * (c.fo && tt > c.len - c.fo ? (c.len - tt) / c.fo : 1);
          const y0 = mid - hi * amp * f, y1 = mid - lo * amp * f; x.fillRect(px, y0, 1, Math.max(1, y1 - y0));
        }
      }
      // fades: la curva que baja el volumen
      x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 1.2; x.beginPath();
      const fi = (c.fi || 0) / c.len * W, fo = (c.fo || 0) / c.len * W;
      x.moveTo(0, H - 2); x.lineTo(fi, 6); x.lineTo(W - fo, 6); x.lineTo(W, H - 2); x.stroke();
      x.fillStyle = 'rgba(0,0,0,.28)';
      if (fi > 1) { x.beginPath(); x.moveTo(0, 0); x.lineTo(fi, 0); x.lineTo(fi, 6); x.lineTo(0, H); x.closePath(); x.fill(); }
      if (fo > 1) { x.beginPath(); x.moveTo(W, 0); x.lineTo(W - fo, 0); x.lineTo(W - fo, 6); x.lineTo(W, H); x.closePath(); x.fill(); }
      x.fillStyle = 'rgba(255,255,255,.92)'; x.font = '600 10px Inter, system-ui, sans-serif'; x.textBaseline = 'top';
      if (W > 46) x.fillText((el.audio && el.audio.name ? el.audio.name : el.name).slice(0, Math.floor(W / 6.5)), 6, 3);
    });
  });
}
function paintSel() {
  document.querySelectorAll('#arr .blk').forEach(d => { const ln = d.closest('.lane'); d.classList.toggle('on', SEL.some(s => s.el === ln.dataset.lane && s.id === d.dataset.b)); });
  drawWaves(); tlbarState();
}
function setSel(list) {
  SEL = list.filter(s => { const el = T.els.find(e => e.id === s.el); return el && blkOf(el, s.id); });
  SELB = SEL[0] || null;
  for (const s of SEL) { const el = T.els.find(e => e.id === s.el); if (el && isClipEl(el)) el._csel = s.id; }
  paintSel();
}
function selBlk(el, id) { setSel(id ? [{ el: el.id, id }] : []); }
function tlbarState() { document.querySelectorAll('#arr [data-tl="dup"],#arr [data-tl="del"]').forEach(b => b.disabled = !SEL.length); }
function selEl() { return SELB && T.els.find(e => e.id === SELB.el); }
const selItems = () => SEL.map(s => { const el = T.els.find(e => e.id === s.el); return el && { el, b: blkOf(el, s.id) }; }).filter(x => x && x.b);
const reTL = () => { renderArr(); renderEd(); };
function cortarEn(el, b, at) {
  if (isClipEl(el)) return splitClip(el, b, at);
  if (at - b.at < .25 || b.at + b.len - at < .25) return null;
  const n = { id: uid('r'), at, len: b.at + b.len - at }; b.len = at - b.at; el.regs.splice(el.regs.indexOf(b) + 1, 0, n); return n;
}
function hitAt(p, prefer) {
  let hit = null;
  for (const e of T.els) { const h = listOf(e).find(x => x.at < p && x.at + blkLen(e, x) > p); if (h && (!hit || e.id === prefer)) hit = { el: e, b: h }; }
  return hit;
}
const TLOPS = {
  split(at) {
    const p = at == null ? clipPos() : at; let items = selItems().filter(({ el, b }) => b.at < p && b.at + blkLen(el, b) > p);
    if (!items.length) { const h = hitAt(p, cur); if (h) items = [h]; }
    if (!items.length) { say('Pon el cabezal encima de un bloque para cortarlo: toca la regla donde quieras cortar'); return; }
    const made = []; change(() => { for (const { el, b } of items) { const nb = cortarEn(el, b, p); if (nb) made.push({ el: el.id, id: nb.id }); } }, null, reTL); setSel(made);
    say(made.length ? `Cortaste en el compás ${(p + 1).toFixed(p % 1 ? 2 : 0)}` : 'Ahí está muy cerca de la orilla del bloque');
  },
  dup() {
    const items = selItems(); if (!items.length) return;
    const lo = Math.min(...items.map(x => x.b.at)), hi = Math.max(...items.map(x => x.b.at + blkLen(x.el, x.b))), span = hi - lo;
    if (hi + span > total() + 1e-6) { say('No cabe otra copia antes del final: alarga la canción con + Parte'); return; }
    const made = []; change(() => { for (const { el, b } of items) { const n = Object.assign({}, b, { id: uid(isClipEl(el) ? 'c' : 'r'), at: b.at + span }); listOf(el).push(n); made.push({ el: el.id, id: n.id }); } }, null, reTL); setSel(made);
    say(items.length > 1 ? `Duplicaste ${items.length} bloques justo después` : 'Duplicaste el bloque justo después');
  },
  del() {
    const items = selItems(); if (!items.length) return;
    change(() => { for (const { el, b } of items) { if (isClipEl(el)) el.clips = el.clips.filter(x => x !== b); else el.regs = el.regs.filter(x => x !== b); } }, null, reTL); setSel([]);
    say(items.length > 1 ? `Borraste ${items.length} bloques` : 'Borraste el bloque');
  },
  copy() {
    const items = selItems(); if (!items.length) return;
    const lo = Math.min(...items.map(x => x.b.at));
    CLIPB = items.map(({ el, b }) => ({ el: el.id, b: Object.assign({}, b, { at: b.at - lo }) }));
    say(items.length > 1 ? `Copiaste ${items.length} bloques: ⌘V los pega en el cabezal` : 'Copiaste el bloque: ⌘V lo pega en el cabezal');
  },
  paste(at) {
    if (!CLIPB || !CLIPB.length) { say('Primero copia un bloque con ⌘C'); return; }
    const p = snapB(at == null ? clipPos() : at, null), made = [];
    change(() => { for (const c of CLIPB) { const el = T.els.find(e => e.id === c.el); if (!el) continue; const n = Object.assign({}, c.b, { id: uid(isClipEl(el) ? 'c' : 'r'), at: Math.min(total() - .25, p + c.b.at) }); listOf(el).push(n); made.push({ el: el.id, id: n.id }); } }, null, reTL); setSel(made);
    say('Pegaste en el compás ' + (p + 1).toFixed(p % 1 ? 2 : 0));
  },
  all() { const el = curEl(); const els = el ? [el] : T.els; setSel(els.flatMap(e => listOf(e).map(b => ({ el: e.id, id: b.id })))); },
  fade(kind) {
    const items = selItems().filter(x => isClipEl(x.el)); if (!items.length) return;
    change(() => { for (const { b } of items) { const d = Math.min(b.len / 3, .5); if (kind === 'in') b.fi = b.fi ? 0 : d; else if (kind === 'out') b.fo = b.fo ? 0 : d; else { b.fi = 0; b.fo = 0; } } }, null, reTL);
  },
  gain(db) {
    const items = selItems(); if (!items.length) return;
    change(() => { for (const { b } of items) b.g = clamp((b.g == null ? 1 : b.g) * Math.pow(10, db / 20), .06, 4); }, null, reTL);
    const g = items[0].b.g; say(`Volumen del bloque: ${(20 * Math.log10(g)).toFixed(1)} dB`);
  },
  auto(k) {
    const items = selItems().filter(x => !isClipEl(x.el)); if (!items.length) { say('Primero toca un bloque'); return; }
    change(() => { for (const { b } of items) { if (k === 'no') { delete b.au; delete b.g; } else b.au = k; } }, null, reTL);
    const A = AUTOS.find(x => x[0] === k); say(A ? `Automatización: ${A[1].toLowerCase()} en ${items.length > 1 ? items.length + ' bloques' : 'el bloque'}` : 'Quitaste la automatización');
  },
  iman() { IMAN = !IMAN; renderArr(); say(IMAN ? 'Imán prendido: los bloques se pegan a la cuadrícula' : 'Imán apagado: mueves los bloques libres'); },
  zin() { zoomTo(ZOOM * 2); },
  zout() { zoomTo(ZOOM / 2); },
  noloop() { LOOPR = null; renderArr(); if (L.on) { stop(); start(); } say('Quitaste el loop'); }
};
// zoom alrededor de un punto de la pantalla (el que tienes bajo el cursor o los dedos)
function zoomTo(z, clientX) {
  z = clamp(z, 1, ZMAX); if (Math.abs(z - ZOOM) < 1e-3) return;
  const box = $('arr'), ln = box.querySelector('.lane,.ruler'), tb = total();
  let bar = null; if (ln && clientX != null) { const r = ln.getBoundingClientRect(); bar = clamp((clientX - r.left) / r.width, 0, 1) * tb; }
  ZOOM = z; renderArr();
  const l2 = box.querySelector('.lane,.ruler');
  if (l2 && bar != null) { const r = l2.getBoundingClientRect(); box.scrollLeft += r.left + bar / tb * r.width - clientX; }
}
function tlbarHTML() {
  return `<div class="tlbar"><b class="tlt">Línea de tiempo</b><span class="tlh">Arrastra para mover, Alt copia, las orillas recortan, doble clic corta, clic derecho para más. ⌘ + rueda hace zoom</span>
    <span class="tlb"><button class="pill sm" type="button" data-tl="split" title="Cortar en el cabezal (⌘E)">Cortar</button><button class="lnk" type="button" data-tl="dup" title="Duplicar (⌘D)" ${SEL.length ? '' : 'disabled'}>Duplicar</button><button class="lnk" type="button" data-tl="del" title="Borrar (Supr)" ${SEL.length ? '' : 'disabled'}>Borrar</button><button class="lnk" type="button" data-tl="iman" aria-pressed="${IMAN}" title="Pegar a la cuadrícula">Imán</button>${LOOPR ? `<button class="lnk" type="button" data-tl="noloop" title="Quitar el loop">Loop ${LOOPR[0] + 1}–${LOOPR[0] + LOOPR[1]} ×</button>` : ''}<button class="lnk zm" type="button" data-tl="zout" aria-label="Alejar" ${ZOOM <= 1 ? 'disabled' : ''}>−</button><button class="lnk zm" type="button" data-tl="zin" aria-label="Acercar" ${ZOOM >= ZMAX ? 'disabled' : ''}>+</button></span></div>${estilosHTML()}`;
}
function rulerHTML(tb) {
  const vis = tb / ZOOM, step = vis > 64 ? 8 : vis > 24 ? 4 : vis > 10 ? 2 : 1; let h = '';
  for (let b = 0; b < tb; b += step) h += `<span style="left:${b / tb * 100}%">${b + 1}</span>`;
  if (vis <= 12) for (let b = 0; b < tb; b++) for (let q = 1; q < 4; q++) h += `<i class="bt" style="left:${(b + q / 4) / tb * 100}%"></i>`;
  const lp = LOOPR ? `<div class="lpr" style="left:${LOOPR[0] / tb * 100}%;width:${LOOPR[1] / tb * 100}%" title="Loop: doble clic en la regla para quitarlo"></div>` : '';
  return `<div class="ar rul"><div class="th lbl"><small>Compás</small></div><div class="ruler" data-ruler title="Toca para mover el cabezal. Arrastra para marcar un loop; doble clic lo quita">${lp}${h}</div></div>`;
}
// menú de clic derecho
function closeMenu() { const m = document.getElementById('tlMenu'); if (m) m.remove(); }
function openMenu(x, y, at, el) {
  closeMenu();
  const any = SEL.length, clip = selItems().some(i => isClipEl(i.el)), items = [];
  if (any) {
    items.push(['split', 'Cortar aquí', '⌘E'], ['dup', 'Duplicar', '⌘D'], ['copy', 'Copiar', '⌘C']);
  }
  items.push(['paste', 'Pegar aquí', '⌘V']);
  if (clip) items.push(['-'], ['fin', 'Fade de entrada', ''], ['fout', 'Fade de salida', ''], ['fno', 'Quitar fades', ''], ['gup', 'Más volumen', '+3 dB'], ['gdn', 'Menos volumen', '−3 dB']);
  else if (any) items.push(['-'], ['gup', 'Más volumen', '+3 dB'], ['gdn', 'Menos volumen', '−3 dB'], ['-'], ...AUTOS.map(([k, n]) => ['au_' + k, n, '']), ['au_no', 'Quitar automatización', '']);
  if (!any && el && !isClipEl(el)) items.push(['draw', 'Dibujar un bloque', '']);
  if (any) items.push(['-'], ['del', 'Borrar', 'Supr']);
  const m = document.createElement('div'); m.id = 'tlMenu'; m.className = 'tlmenu'; m.setAttribute('role', 'menu');
  m.innerHTML = items.map(([k, n, s]) => k === '-' ? '<hr>' : `<button type="button" role="menuitem" data-m="${k}"><span>${n}</span><kbd>${s}</kbd></button>`).join('');
  document.body.appendChild(m);
  const r = m.getBoundingClientRect(); m.style.left = Math.min(x, innerWidth - r.width - 8) + 'px'; m.style.top = Math.min(y, innerHeight - r.height - 8) + 'px';
  m.addEventListener('click', e => {
    const b = e.target.closest('[data-m]'); if (!b) return; const k = b.dataset.m; closeMenu();
    if (k === 'split') TLOPS.split(at); else if (k === 'dup') TLOPS.dup(); else if (k === 'copy') TLOPS.copy(); else if (k === 'paste') TLOPS.paste(at); else if (k === 'del') TLOPS.del();
    else if (k === 'fin') TLOPS.fade('in'); else if (k === 'fout') TLOPS.fade('out'); else if (k === 'fno') TLOPS.fade('none'); else if (k === 'gup') TLOPS.gain(3); else if (k === 'gdn') TLOPS.gain(-3); else if (k.startsWith('au_')) TLOPS.auto(k.slice(3));
    else if (k === 'draw' && el) { const a0 = Math.floor(at), sc = secAt(a0), len = sc ? Math.min(4, sc.start + sc.s.bars - a0) || 4 : 4; let n; change(() => { n = { id: uid('r'), at: a0, len }; el.regs.push(n); el.regs.sort((p, q) => p.at - q.at); }, null, reTL); selBlk(el, n.id); }
  });
  const f = m.querySelector('button'); if (f) f.focus({ preventScroll: true });
}
function bindLanes() {
  const box = $('arr'); let dr = null, band = null, rul = null, press = 0, pinch = null, skipClick = false;
  const barAt = (node, clientX) => { const r = node.getBoundingClientRect(); return clamp((clientX - r.left) / r.width, 0, 1) * total(); };
  const pickEl = el => { if (cur !== el.id) { cur = el.id; renderEd(); document.querySelectorAll('#arr .tr').forEach(x => x.classList.toggle('cur', x.dataset.el === cur)); } };
  box.addEventListener('click', e => {
    if (skipClick) { skipClick = false; return; }
    const t = e.target.closest('[data-tl]'); if (t && TLOPS[t.dataset.tl]) { TLOPS[t.dataset.tl](); return; }
    const es = e.target.closest('[data-estilo]'); if (es) { applyEstilo(es.dataset.estilo); return; }
    const ln = e.target.closest('.lane'); if (!ln || e.target.closest('.blk')) return;
    const el = T.els.find(x => x.id === ln.dataset.lane); if (!el) return;
    seek(clamp(barAt(ln, e.clientX), 0, total() - .01));
    if (SEL.length && !e.shiftKey) setSel([]);
    pickEl(el);
  });
  box.addEventListener('dblclick', e => {
    if (e.target.closest('[data-ruler]')) { if (LOOPR) TLOPS.noloop(); return; }
    const ln = e.target.closest('.lane'); if (!ln) return;
    const el = T.els.find(x => x.id === ln.dataset.lane); if (!el) return;
    const at = snapB(barAt(ln, e.clientX), el, e.shiftKey), bd = e.target.closest('.blk');
    if (bd && !e.target.classList.contains('fh')) { const b = blkOf(el, bd.dataset.b); let nb; change(() => { nb = b && cortarEn(el, b, at); }, null, reTL); if (nb) selBlk(el, nb.id); say(nb ? 'Cortaste el bloque ahí' : 'Muy cerca de la orilla'); return; }
    if (bd) return;
    if (isClipEl(el)) { const buf = A.SAMPLES.get(el.sname); if (!buf) return; let n; change(() => { n = { id: uid('c'), at: Math.min(at, total() - .25), off: el.begin * buf.duration, len: Math.max(.05, (el.end - el.begin) * buf.duration), fi: 0, fo: 0, g: 1 }; el.clips.push(n); }, null, reTL); selBlk(el, n.id); say('Agregaste el audio ahí como un clip nuevo'); return; }
    const a0 = Math.floor(barAt(ln, e.clientX)), sc = secAt(a0), len = sc ? Math.min(4, sc.start + sc.s.bars - a0) || 4 : 4;
    let n; change(() => { n = { id: uid('r'), at: a0, len }; el.regs.push(n); el.regs.sort((x, y) => x.at - y.at); }, null, reTL); selBlk(el, n.id);
    say(`Dibujaste un bloque de ${len} compases para ${el.name}`);
  });
  box.addEventListener('contextmenu', e => {
    const ln = e.target.closest('.lane'); if (!ln) return;
    e.preventDefault();
    const el = T.els.find(x => x.id === ln.dataset.lane); if (!el) return;
    const bd = e.target.closest('.blk'), at = snapB(barAt(ln, e.clientX), el, false);
    if (bd && !isSel(el, bd.dataset.b)) selBlk(el, bd.dataset.b); else if (!bd) setSel([]);
    openMenu(e.clientX, e.clientY, at, el);
  });
  box.addEventListener('pointerdown', e => {
    closeMenu();
    // dos dedos: pellizcar para hacer zoom
    if (e.pointerType === 'touch') { (pinch = pinch || { pts: new Map() }).pts.set(e.pointerId, e.clientX); if (pinch.pts.size === 2) { const xs = [...pinch.pts.values()]; pinch.d0 = Math.abs(xs[0] - xs[1]) || 1; pinch.z0 = ZOOM; pinch.cx = (xs[0] + xs[1]) / 2; dr = null; band = null; clearTimeout(press); return; } }
    if (e.button > 0) return;
    const ru = e.target.closest('[data-ruler]');
    if (ru) { e.preventDefault(); rul = { node: ru, a: Math.floor(barAt(ru, e.clientX)), x0: e.clientX, moved: false, id: e.pointerId }; try { ru.setPointerCapture(e.pointerId); } catch (_) {} return; }
    const bd = e.target.closest('.lane .blk'), ln = e.target.closest('.lane');
    if (!ln) return;
    const el = T.els.find(x => x.id === ln.dataset.lane); if (!el) return;
    if (!bd) { // espacio vacío: arrastrar elige varios con un recuadro
      if (e.pointerType === 'mouse') band = { x0: e.clientX, y0: e.clientY, add: e.shiftKey ? SEL.slice() : [], div: null, id: e.pointerId };
      if (e.pointerType === 'touch') { const at = snapB(barAt(ln, e.clientX), el, false), x = e.clientX, y = e.clientY; press = setTimeout(() => { skipClick = true; setSel([]); openMenu(x, y, at, el); }, 520); }
      return;
    }
    const b = blkOf(el, bd.dataset.b); if (!b) return;
    e.preventDefault(); pickEl(el);
    const h = e.target.classList, kind = h.contains('fh') ? (h.contains('fi') ? 'fi' : 'fo') : h.contains('bh') ? (h.contains('l') ? 'l' : 'r') : 'm';
    if (e.shiftKey && kind === 'm') { if (isSel(el, b.id)) { setSel(SEL.filter(s => !(s.el === el.id && s.id === b.id))); return; } setSel(SEL.concat([{ el: el.id, id: b.id }])); }
    else if (!isSel(el, b.id)) selBlk(el, b.id);
    const group = kind === 'm' ? selItems() : [{ el, b }];
    dr = { el, b, bd, kind, x0: e.clientX, y0: e.clientY, w: ln.getBoundingClientRect().width || 1, tb: total(), moved: false, id: e.pointerId, copy: e.altKey && kind === 'm',
      group: group.map(g => ({ el: g.el, b: g.b, o: Object.assign({}, g.b), bd: document.querySelector(`#arr .lane[data-lane="${g.el.id}"] .blk[data-b="${g.b.id}"]`) })),
      buf: isClipEl(el) ? A.SAMPLES.get(el.sname) : null };
    if (e.pointerType === 'touch') { const x = e.clientX, y = e.clientY, at = snapB(barAt(ln, e.clientX), el, false); press = setTimeout(() => { if (dr && !dr.moved) { dr = null; skipClick = true; openMenu(x, y, at, el); } }, 520); }
    try { bd.setPointerCapture(e.pointerId); } catch (_) {}
  });
  box.addEventListener('pointermove', e => {
    if (pinch && pinch.pts.has(e.pointerId)) { pinch.pts.set(e.pointerId, e.clientX); if (pinch.pts.size === 2 && pinch.d0) { const xs = [...pinch.pts.values()], d = Math.abs(xs[0] - xs[1]) || 1; zoomTo(pinch.z0 * d / pinch.d0, pinch.cx); } }
    if (rul && e.pointerId === rul.id) {
      const bnow = Math.floor(barAt(rul.node, e.clientX)); if (!rul.moved && Math.abs(e.clientX - rul.x0) < 5) return; rul.moved = true;
      const a = Math.min(rul.a, bnow), z = Math.max(rul.a, bnow) + 1; LOOPR = [a, Math.max(1, z - a)];
      let lp = rul.node.querySelector('.lpr'); if (!lp) { lp = document.createElement('div'); lp.className = 'lpr'; rul.node.prepend(lp); }
      lp.style.left = LOOPR[0] / total() * 100 + '%'; lp.style.width = LOOPR[1] / total() * 100 + '%'; return;
    }
    if (band && e.pointerId === band.id) {
      if (!band.div && Math.hypot(e.clientX - band.x0, e.clientY - band.y0) < 5) return;
      if (!band.div) { band.div = document.createElement('div'); band.div.className = 'tlband'; document.body.appendChild(band.div); }
      const x0 = Math.min(band.x0, e.clientX), y0 = Math.min(band.y0, e.clientY), x1 = Math.max(band.x0, e.clientX), y1 = Math.max(band.y0, e.clientY);
      Object.assign(band.div.style, { left: x0 + 'px', top: y0 + 'px', width: x1 - x0 + 'px', height: y1 - y0 + 'px' });
      const hit = []; document.querySelectorAll('#arr .lane .blk').forEach(d => { const r = d.getBoundingClientRect(); if (r.right > x0 && r.left < x1 && r.bottom > y0 && r.top < y1) hit.push({ el: d.closest('.lane').dataset.lane, id: d.dataset.b }); });
      setSel(band.add.concat(hit.filter(h => !band.add.some(a => a.el === h.el && a.id === h.id)))); return;
    }
    if (!dr || e.pointerId !== dr.id) return;
    const dx = e.clientX - dr.x0; if (!dr.moved && Math.abs(dx) < 3) return; dr.moved = true; clearTimeout(press);
    const { el, b, kind, tb } = dr, clip = isClipEl(el), cps = CPS(), db = dx / dr.w * tb, free = e.shiftKey;
    if (kind === 'm') {
      const a0 = dr.group[0].o, d0 = snapB(a0.at + db, el, free) - a0.at;
      const lo = Math.min(...dr.group.map(g => g.o.at)), hi = Math.max(...dr.group.map(g => g.o.at + blkLen(g.el, g.o))), d = clamp(d0, -lo, Math.max(0, tb - hi) );
      for (const g of dr.group) { g.b.at = g.o.at + d; if (g.bd) g.bd.style.left = g.b.at / tb * 100 + '%'; }
      box.classList.toggle('copiando', dr.copy);
    } else {
      const o = dr.group[0].o;
      if (kind === 'fi' || kind === 'fo') {
        const ds = dx / dr.w * tb / cps;
        if (kind === 'fi') b.fi = clamp((o.fi || 0) + ds, 0, b.len - (b.fo || 0)); else b.fo = clamp((o.fo || 0) - ds, 0, b.len - (b.fi || 0));
        const bdi = dr.bd.querySelector(kind === 'fi' ? '.fi' : '.fo'); if (bdi) bdi.style[kind === 'fi' ? 'left' : 'right'] = (kind === 'fi' ? b.fi : b.fo) / b.len * 100 + '%';
        drawWaves(); return;
      }
      if (!clip) {
        if (kind === 'l') { const at = clamp(snapB(o.at + db, el, free), 0, o.at + o.len - .25); b.len = o.len + (o.at - at); b.at = at; }
        else b.len = clamp(snapB(o.at + o.len + db, el, free) - o.at, .25, tb - o.at);
      } else {
        const dur = dr.buf ? dr.buf.duration : o.off + o.len;
        if (kind === 'l') { let d = (snapB(o.at + db, el, free) - o.at) / cps; d = clamp(d, -o.off, o.len - .05); b.at = o.at + d * cps; b.off = o.off + d; b.len = o.len - d; }
        else b.len = clamp((snapB(o.at + o.len * cps + db, el, free) - o.at) / cps, .05, dur - o.off);
        b.fi = Math.min(b.fi || 0, b.len); b.fo = Math.min(b.fo || 0, b.len - b.fi);
      }
      dr.bd.style.left = b.at / tb * 100 + '%'; dr.bd.style.width = blkLen(el, b) / tb * 100 + '%';
      drawWaves();
    }
  });
  const fin = e => {
    if (pinch && e && pinch.pts.has(e.pointerId)) { pinch.pts.delete(e.pointerId); if (pinch.pts.size < 2) pinch.d0 = 0; if (!pinch.pts.size) pinch = null; }
    clearTimeout(press);
    if (rul && (!e || e.pointerId === rul.id)) {
      const r = rul; rul = null; skipClick = false;
      if (!r.moved) { seek(clamp(barAt(r.node, e.clientX), 0, total() - .01)); return; }
      renderArr(); if (L.on) { stop(); start(); }
      say(`Loop del compás ${LOOPR[0] + 1} al ${LOOPR[0] + LOOPR[1]}: dale play. Doble clic en la regla lo quita`); return;
    }
    if (band && (!e || e.pointerId === band.id)) { const bd = band; band = null; if (bd.div) { bd.div.remove(); skipClick = true; setTimeout(() => { skipClick = false; }, 0); } return; }
    if (!dr || (e && e.pointerId !== dr.id)) return;
    const d = dr; dr = null; box.classList.remove('copiando');
    if (!d.moved) { if (isClipEl(d.el)) { d.el._scrolled = null; renderEd(); } return; }
    const now = d.group.map(g => Object.assign({}, g.b));
    d.group.forEach(g => Object.assign(g.b, g.o));
    if (d.copy) {
      const made = []; change(() => { d.group.forEach((g, i) => { const n = Object.assign({}, now[i], { id: uid(isClipEl(g.el) ? 'c' : 'r') }); listOf(g.el).push(n); made.push({ el: g.el.id, id: n.id }); }); }, null, reTL); setSel(made);
      say(made.length > 1 ? `Copiaste ${made.length} bloques` : 'Copiaste el bloque');
    } else change(() => d.group.forEach((g, i) => Object.assign(g.b, now[i])), null, reTL);
  };
  box.addEventListener('pointerup', fin); box.addEventListener('pointercancel', fin);
  box.addEventListener('scroll', () => layoutArr(), { passive: true });
  // ⌘/Ctrl + rueda (o pellizcar en el trackpad) hace zoom donde está el cursor
  let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(drawWaves, 120); });
  box.addEventListener('wheel', e => { if (!(e.ctrlKey || e.metaKey)) return; e.preventDefault(); zoomTo(ZOOM * Math.exp(-e.deltaY * .01), e.clientX); }, { passive: false });
  document.addEventListener('pointerdown', e => { if (!e.target.closest('#tlMenu')) closeMenu(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.getElementById('tlMenu')) { closeMenu(); e.stopPropagation(); } }, true);
}

function bindClips() {
  const box = $('ed');
  let dr = null;
  box.addEventListener('pointerdown', e => {
    const lane = e.target.closest('.cllane'); if (!lane || e.button > 0) return;
    const card = lane.closest('.ed'), el = card && T.els.find(x => x.id === card.dataset.el); if (!el) return;
    const dv = e.target.closest('.clip'), z = el._zoom || 20;
    if (!dv) return;
    const c = el.clips.find(x => x.id === dv.dataset.c); if (!c) return;
    e.preventDefault();
    const tg = e.target.classList, kind = tg.contains('ce') ? (tg.contains('l') ? 'tl' : 'tr') : tg.contains('cf') ? (tg.contains('l') ? 'fl' : 'fr') : 'mv';
    lane.querySelectorAll('.clip.on').forEach(x => x.classList.remove('on')); dv.classList.add('on');
    const prev = el._csel; el._csel = c.id;
    if (prev !== c.id) card.querySelectorAll('[data-a="cdup"],[data-a="cdel"]').forEach(x => x.disabled = false);
    dr = { el, c, dv, kind, x0: e.clientX, o: Object.assign({}, c), z, buf: A.SAMPLES.get(el.sname), moved: false, id: e.pointerId };
    try { dv.setPointerCapture(e.pointerId); } catch (_) {}
  });
  box.addEventListener('pointermove', e => {
    if (!dr || e.pointerId !== dr.id) return;
    const dx = e.clientX - dr.x0; if (!dr.moved && Math.abs(dx) < 3) return; dr.moved = true;
    const { el, c, o, z, buf, kind } = dr, cps = CPS(), db = dx / z, dur = buf ? buf.duration : o.off + o.len;
    if (kind === 'mv') c.at = clamp(clipSnap(el, o.at + db), 0, total() - .25);
    if (kind === 'tl') { let at = clipSnap(el, o.at + db), d = (at - o.at) / cps; d = clamp(d, -o.off, o.len - .05); c.at = o.at + d * cps; c.off = o.off + d; c.len = o.len - d; c.fi = Math.min(o.fi, c.len); c.fo = Math.min(o.fo, c.len - c.fi); }
    if (kind === 'tr') { const end = clipSnap(el, o.at + o.len * cps + db); c.len = clamp((end - o.at) / cps, .05, dur - o.off); c.fo = Math.min(o.fo, c.len); c.fi = Math.min(o.fi, c.len - c.fo); }
    if (kind === 'fl') c.fi = clamp(o.fi + db / cps, 0, c.len - c.fo);
    if (kind === 'fr') c.fo = clamp(o.fo - db / cps, 0, c.len - c.fi);
    const w = c.len * cps * z, fi = c.fi / c.len * 100, fo = c.fo / c.len * 100, dv = dr.dv;
    dv.style.left = c.at * z + 'px'; dv.style.width = Math.max(6, w) + 'px';
    dv.querySelector('.fdi').setAttribute('points', `0,0 ${fi},0 0,100`); dv.querySelector('.fdo').setAttribute('points', `100,0 ${100 - fo},0 100,100`);
    dv.querySelector('.cf.l').style.left = fi + '%'; dv.querySelector('.cf.r').style.left = (100 - fo) + '%';
  });
  const fin = e => {
    if (!dr || (e && e.pointerId !== dr.id)) return;
    const { el, c, o, moved } = dr; dr = null;
    if (!moved) return;
    const now = Object.assign({}, c); Object.assign(c, o); // vuelve al original para que deshacer guarde el antes
    change(() => Object.assign(c, now), null, reClips);
  };
  box.addEventListener('pointerup', fin); box.addEventListener('pointercancel', fin);
  box.addEventListener('click', e => {
    const lane = e.target.closest('.cllane'); if (!lane || e.target.closest('.clip')) return;
    const card = lane.closest('.ed'), el = card && T.els.find(x => x.id === card.dataset.el); if (!el) return;
    const r = lane.getBoundingClientRect(); seek(clamp((e.clientX - r.left) / (el._zoom || 20), 0, total() - .01)); clipPH(seekBar);
    if (el._csel) { el._csel = null; lane.querySelectorAll('.clip.on').forEach(x => x.classList.remove('on')); card.querySelectorAll('[data-a="cdup"],[data-a="cdel"]').forEach(x => x.disabled = true); }
  });
  box.addEventListener('dblclick', e => {
    const dv = e.target.closest('.clip'); if (!dv) return;
    const card = dv.closest('.ed'), el = card && T.els.find(x => x.id === card.dataset.el), c = el && el.clips.find(x => x.id === dv.dataset.c); if (!c) return;
    const r = dv.closest('.cllane').getBoundingClientRect(), at = clipSnap(el, (e.clientX - r.left) / (el._zoom || 20));
    let nb; change(() => { nb = splitClip(el, c, at); if (nb) el._csel = nb.id; }, null, reClips);
    say(nb ? 'Cortaste el clip ahí' : 'Muy cerca de la orilla: acércate un poco más');
  });
}

// ---------- editor del elemento seleccionado ----------
let stepEls = [], stepEls2 = [], pads = [];
const vr = (label, extra) => `<div class="vr"><button type="button" data-a="var" data-v="-1" aria-label="Anterior">‹</button><b>${esc(label)}</b><button type="button" data-a="var" data-v="1" aria-label="Siguiente">›</button>${extra || ''}</div>`;
function stepsHTML(el, label) { return `<div class="steps" role="group" aria-label="${esc(label)}">${el.steps.map((on, j) => `<button type="button" data-a="step" data-v="${j}" aria-pressed="${on}" aria-label="Paso ${j + 1}"><i></i></button>`).join('')}</div>`; }
function rollHTML(el) {
  const ns = notesOf(el), hd = heldOf(el), rows = [];
  for (let dg = ROLL.hi; dg >= ROLL.lo; dg--) rows.push(`<div class="rr${dg === 0 || dg === 7 ? ' tonic' : ''}"><span>${noteName(dg, el)}</span>${ns.map((n, s) => `<button type="button" data-a="note" data-d="${dg}" data-s="${s}" aria-pressed="${n === dg}"${hd[s] === dg ? ' class="hold"' : ''} aria-label="${noteName(dg, el)} en el paso ${s + 1}"><i></i></button>`).join('')}</div>`);
  const durs = `<div class="erow"><span class="lab">Duración</span><div class="seg" role="group" aria-label="Duración de las notas nuevas">${DURS.map(([v, n]) => `<button type="button" data-a="dur" data-v="${v}" aria-pressed="${ROLLDUR === v}">${n}</button>`).join('')}</div></div>`;
  return `${durs}<div class="roll2" data-span="${span(el)}">${rows.join('')}</div><div class="erow"><span class="lab">Octava</span><div class="vr"><button type="button" data-a="oct" data-v="-1" aria-label="Bajar octava">−</button><b>${el.oct > 0 ? '+' : ''}${el.oct || 0}</b><button type="button" data-a="oct" data-v="1" aria-label="Subir octava">+</button></div>${el.notes ? '<button class="lnk" type="button" data-a="clear">Restablecer notas</button>' : '<span class="hint">Toca la rejilla para escribir tus notas</span>'}</div>`;
}
function octHTML(el) { return `<div class="erow"><span class="lab">Octava</span><div class="vr"><button type="button" data-a="oct" data-v="-1" aria-label="Bajar octava">−</button><b>${el.oct > 0 ? '+' : ''}${el.oct || 0}</b><button type="button" data-a="oct" data-v="1" aria-label="Subir octava">+</button></div></div>`; }
const FXP = [['natural', 'Natural', {}], ['espacio', 'Espacio', { room: .45 }], ['eco', 'Eco', { delay: .4, room: .15 }], ['sucio', 'Sucio', { drive: .45 }], ['lofi', 'Lo-fi', { crush: .55, cut: .72 }], ['lejos', 'Lejos', { cut: .5, room: .65, delay: .25 }]];
function fxPreset(el) { const ks = Object.keys(el.fx).filter(k => k !== 'pan'); for (const [id, , v] of FXP) { const vk = Object.keys(v); if (vk.length === ks.length && vk.every(k => el.fx[k] != null && Math.abs(el.fx[k] - v[k]) < .011)) return id; } return null; }
function fxHTML(el) {
  const pr = fxPreset(el), hand = openFx.has(el.id) || !pr;
  const chips = `<div class="fxq" role="group" aria-label="Efecto rápido">${FXP.map(([id, n]) => `<button class="tg" type="button" data-a="fxp" data-v="${id}" aria-pressed="${pr === id}">${n}</button>`).join('')}</div>`;
  if (!hand) return `<div class="fxb"><div class="fxh"><span class="lab">Efecto</span><button class="lnk" type="button" data-a="fxhand">Ajustar a mano</button></div>${chips}</div>`;
  const rows = fxFor(el).map(([k, l, def, fmt]) => { const v = el.fx[k] != null ? el.fx[k] : def; return `<div class="mini"><label>${l}</label><input type="range" min="0" max="1" step=".01" value="${v}" data-a="fx" data-k="${k}" style="--p:${v}" aria-label="${l} de ${esc(el.name)}"><output>${esc(fmt(v))}</output></div>`; }).join('');
  return `<div class="fxb"><div class="fxh"><span class="lab">Efecto</span>${pr ? '<button class="lnk" type="button" data-a="fxhand">Ocultar ajustes</button>' : '<button class="lnk" type="button" data-a="fxreset">Quitar efectos</button>'}</div>${chips}<div class="fxg">${rows}</div></div>`;
}
const VOICES = [['normal', 'Natural', 0, ''], ['robot', 'Robot', 0, '.ring(64).shape(.3)'], ['ardilla', 'Ardilla', 7, '.hpf(180)'], ['gigante', 'Gigante', -6, '.lpf(4200)'], ['telefono', 'Teléfono', 0, '.hpf(500).lpf(3200).shape(.45)'], ['radio', 'Radio vieja', 0, '.hpf(650).lpf(2600).crush(6).shape(.25)'], ['fantasma', 'Fantasma', 0, '.hpf(250).room(.95).delay(.55)']];
const HARMS = [[0, 'Sin'], [1, 'Tercera'], [2, 'Coro'], [3, 'Octava']];
function voiceHTML(el) {
  const p = pitchOf(el), tn = p ? `Nota detectada: ${midiName(p.m + (el.pitch || 0) + voiceSt(el))}${el.tune ? ` → ${midiName(tuneTarget(el))}` : ''}` : (p === false ? 'No encontré una nota clara en este audio' : 'Buscando la nota…');
  return `<div class="vbox"><div class="fxh"><span class="lab">Juega con la voz</span></div>
    <div class="seg vseg" role="group" aria-label="Personaje de la voz">${VOICES.map(([k, n]) => `<button type="button" data-a="voice" data-v="${k}" aria-pressed="${(el.voice || 'normal') === k}">${n}</button>`).join('')}</div>
    <div class="erow"><label class="lp"><input class="sw" type="checkbox" data-a="tune" ${el.tune ? 'checked' : ''} ${p === false ? 'disabled' : ''}>Afinar a la escala</label><span class="hint">${esc(tn)}</span></div>
    <div class="erow"><span class="lab">Armonía</span><div class="seg">${HARMS.map(([v, n]) => `<button type="button" data-a="harm" data-v="${v}" aria-pressed="${(el.harm || 0) === v}">${n}</button>`).join('')}</div></div>
    ${el.smode === 'steps' ? `<div class="erow"><span class="lab">Picar</span><div class="seg">${[0, 4, 8, 16].map(v => `<button type="button" data-a="chop" data-v="${v}" aria-pressed="${(el.chop || 0) === v}">${v ? v + ' trozos' : 'No'}</button>`).join('')}</div>${el.chop ? '<button class="dice" type="button" data-a="cseed">Otra picada</button>' : ''}</div>` : ''}
    <div class="erow"><span class="lab">Repetir</span><div class="seg">${[[0, 'No'], [2, 'x2'], [3, 'x3'], [4, 'x4']].map(([v, n]) => `<button type="button" data-a="stut" data-v="${v}" aria-pressed="${(el.stut || 0) === v}">${n}</button>`).join('')}</div></div></div>`;
}
function sampleHTML(el) {
  const buf = A.SAMPLES.get(el.sname);
  if (REC.on && REC.el === el.id) return `<div class="smpE rec"><span class="rdot"></span><b id="recT">Grabando · 0:00</b><button class="pill" type="button" data-a="recstop">Detener</button></div>`;
  const pick = `<button class="pill ghost" type="button" data-a="rec">● Grabar</button><label class="pill ghost">Subir audio<input type="file" accept="audio/*,video/mp4,video/webm,.m4a,.mp3,.wav,.ogg,.aac" data-a="file" hidden></label>`;
  if (!el.audio) return `<div class="smpE"><p>Graba con el micrófono o sube una nota de voz, un loop o un sample de tu celular (mp3, m4a, wav). Entra a tu canción como un clip que mueves, cortas y le pones fades, como en Ableton o FL.</p><div class="hb">${pick}</div></div>`;
  if (!buf) return `<div class="smpE"><p>${el._load === 'err' ? 'No se pudo cargar este audio en este navegador. Súbelo otra vez.' : 'Cargando tu audio…'}</p><div class="hb">${pick}</div></div>`;
  return `<div class="wave"><canvas></canvas><span class="wl">${esc(el.audio.name || 'audio')} · ${buf.duration.toFixed(1)} s</span></div>
    <div class="mini"><label>Inicio</label><input type="range" min="0" max=".98" step=".002" value="${el.begin}" data-a="begin" style="--p:${el.begin / .98}" aria-label="Inicio del audio"><output>${(el.begin * buf.duration).toFixed(2)} s</output></div>
    <div class="mini"><label>Final</label><input type="range" min=".02" max="1" step=".002" value="${el.end}" data-a="end" style="--p:${(el.end - .02) / .98}" aria-label="Final del audio"><output>${(el.end * buf.duration).toFixed(2)} s</output></div>
    <div class="erow"><span class="lab">Modo</span><div class="seg"><button type="button" data-a="smode" data-v="steps" aria-pressed="${el.smode === 'steps'}">Golpes</button><button type="button" data-a="smode" data-v="loop" aria-pressed="${el.smode === 'loop'}">Loop</button><button type="button" data-a="smode" data-v="clips" aria-pressed="${el.smode === 'clips'}">Clips</button></div></div>
    ${el.smode === 'clips' ? clipsHTML(el, buf) : el.smode === 'steps' ? stepsHTML(el, 'Golpes de ' + el.name) : `<div class="erow"><span class="lab">Cada</span><div class="seg">${[1, 2, 4, 8].map(n => `<button type="button" data-a="every" data-v="${n}" aria-pressed="${el.every === n}">${n} comp.</button>`).join('')}</div></div><div class="erow"><label class="lp"><input class="sw" type="checkbox" data-a="fit" ${el.fit ? 'checked' : ''}>Ajustar al tempo</label></div>`}
    ${el.smode === 'clips' ? '' : `<div class="mini"><label>Tono</label><input type="range" min="-12" max="12" step="1" value="${el.pitch}" data-a="pitch" style="--p:${(el.pitch + 12) / 24}" aria-label="Tono"><output>${el.pitch > 0 ? '+' : ''}${el.pitch} st</output></div>`}
    <div class="erow">${el.smode === 'clips' ? '' : `<label class="lp"><input class="sw" type="checkbox" data-a="reverse" ${el.reverse ? 'checked' : ''}>Al revés</label>`}<span class="sp"></span><button class="lnk" type="button" data-a="audition">Escuchar</button><button class="lnk" type="button" data-a="rec">Grabar otro</button><label class="lnk">Cambiar<input type="file" accept="audio/*,video/mp4,video/webm,.m4a,.mp3,.wav,.ogg,.aac" data-a="file" hidden></label></div>
    <span class="hint">${el.audio.asset ? 'Guardado en tu cuenta' : 'Guardado en este navegador'}</span>`;
}
function edHTML(el) {
  const d = EL[el.type], gl = (GROUPS.find(g => g[0] === d.g) || ['', ''])[1];
  let main = '', side = '';
  if (d.snd.length > 1) main += `<div class="erow top"><span class="lab">Sonido</span><div class="seg">${d.snd.map(([k, n]) => `<button type="button" data-a="inst" data-v="${k}" aria-pressed="${el.inst === k}">${n}</button>`).join('')}</div></div>`;
  if (d.kind === 'drum') main += `<div class="erow"><span class="lab">Patrón</span>${vr(`${el.v + 1} de ${d.steps.length}`, '<button class="dice" type="button" data-a="rnd">Al azar</button>')}</div>${stepsHTML(el, 'Pasos de ' + el.name)}`;
  if (d.kind === 'mel' || d.kind === 'gen') {
    const v = d.vars[clamp(el.v, 0, d.vars.length - 1)];
    main += `<div class="erow"><span class="lab">${d.kind === 'gen' ? 'Densidad' : 'Patrón'}</span>${vr(v[0], d.kind === 'gen' ? `<button class="dice" type="button" data-a="seed">Otra ${d.long ? 'frase' : 'melodía'}</button>` : '<button class="dice" type="button" data-a="rnd">Al azar</button>')}</div>`;
    if (d.vowel) main += `<div class="erow"><span class="lab">Vocal</span><div class="seg">${['a', 'e', 'i', 'o', 'u'].map(x => `<button type="button" data-a="vowel" data-v="${x}" aria-pressed="${el.vowel === x}">${x}</button>`).join('')}</div></div>`;
    main += isRoll(el) ? rollHTML(el) : `<div class="roll"><canvas></canvas></div>${octHTML(el)}`;
  }
  if (d.kind === 'sample') { main += sampleHTML(el); if (el.audio && A.SAMPLES.get(el.sname) && el.smode !== 'clips') side += voiceHTML(el); }
  if (d.kind === 'code') main += `<textarea class="ecode" data-a="expr" spellcheck="false" aria-label="Código de ${esc(el.name)}">${esc(el.expr || '')}</textarea>${el._err ? `<span class="eerr">${esc(el._err)}</span>` : '<span class="eerr" hidden></span>'}`;
  if (d.kind !== 'code') side += fxHTML(el);
  side += `<div class="erow"><span class="lab">Volumen</span><input class="vol" type="range" min="0" max="1.5" step=".01" value="${volOf(el)}" style="--p:${volOf(el) / 1.5}" data-a="vol" aria-label="Volumen de ${esc(el.name)}"><output class="vo">${Math.round(volOf(el) * 100)}</output></div>`;
  return `<article class="ed${el.mute ? ' off' : ''}" data-el="${el.id}"><div class="eh"><input class="enm" data-a="name" value="${esc(el.name)}" maxlength="24" aria-label="Nombre del elemento"><small>${esc(gl)}</small><span class="sp"></span><button class="tg ms" type="button" data-a="mute" aria-pressed="${el.mute}" title="Silenciar">M</button><button class="tg so" type="button" data-a="solo" aria-pressed="${solo.has(el.id)}" title="Solo">S</button><button class="tg x" type="button" data-a="del" title="Quitar">Quitar</button></div><div class="eg"><div class="ec">${main}</div><div class="ec ec2">${side}</div></div></article>`;
}
function renderEd(anim) {
  if (!curEl() && T.els.length) cur = T.els[0].id;
  const el = curEl();
  $('ed').innerHTML = el ? edHTML(el) : '';
  stepEls = Array.from({ length: 16 }, () => []); stepEls2 = Array.from({ length: 16 }, () => []); pads = [];
  const c = $('ed').querySelector('.ed'); if (!c) return;
  if (anim) c.classList.add('anim');
  c.querySelectorAll('.steps button').forEach((b, j) => stepEls[j].push(b));
  const r2 = c.querySelector('.roll2');
  if (r2) { const tgt = r2.dataset.span === '2' ? stepEls2 : stepEls; r2.querySelectorAll('.rr').forEach(row => row.querySelectorAll('button').forEach((b, j) => tgt[j].push(b))); }
  const cv = c.querySelector('.roll canvas'); if (cv) pads.push({ cv, id: el.id });
  const wv = c.querySelector('.wave canvas'); if (wv) drawWave(wv, el);
  if (c.querySelector('.cllane')) clipsAfter(el, c);
  lastStep = lastStep2 = -1; drawPads(L.on && ctx ? Math.floor(songPos(Math.max(0, cycAt(ctx.currentTime)))) : (sel ? secStart(sel) : 0));
}
function renderEls(anim) { renderArr(); renderAdd(); renderEd(anim); }
function setNow(st, st2) { stepEls.forEach((arr, j) => { for (const b of arr) b.classList.toggle('now', j === st); }); stepEls2.forEach((arr, j) => { for (const b of arr) b.classList.toggle('now', j === st2); }); }
function drawPads(bar) {
  const ink = getComputedStyle(document.body).color;
  for (const r of pads) {
    const el = T.els.find(x => x.id === r.id), b = el && R.blocks.find(x => x.el === el); if (!b || !b.play) continue;
    const cv = r.cv, w = cv.clientWidth, h = cv.clientHeight; if (!w) continue;
    const dpr = devicePixelRatio || 1; if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h);
    let evs = []; try { evs = b.play.q(bar, bar + 1).filter(e => e.b >= bar - 1e-9 && e.v && e.v.note != null); } catch (e) {}
    const ns = evs.map(e => e.v.note), lo = ns.length ? Math.min(...ns) : 0, hi = ns.length ? Math.max(...ns) : 1, rg = Math.max(12, hi - lo);
    x.fillStyle = ink;
    for (const e of evs) { const x0 = (e.b - bar) * w, x1 = (e.e - bar) * w, y = h - 7 - ((e.v.note - lo) / rg) * (h - 14); for (let px = x0 + 3; px < Math.max(x0 + 4, x1 - 2); px += 6) { x.globalAlpha = px === x0 + 3 ? 1 : .4; x.beginPath(); x.arc(px, y, px === x0 + 3 ? 2.6 : 1.6, 0, 6.3); x.fill(); } }
    x.globalAlpha = 1;
  }
}
function drawWave(cv, el) {
  const buf = el && A.SAMPLES.get(el.sname); if (!buf) return;
  const w = cv.clientWidth, h = cv.clientHeight; if (!w) return;
  const dpr = devicePixelRatio || 1; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0);
  const d = buf.getChannelData(0), gap = 5, cols = Math.floor(w / gap), per = Math.floor(d.length / cols), ink = getComputedStyle(document.body).color;
  x.fillStyle = ink;
  const sl = el.smode === 'steps' && el.chop ? el.chop : 0;
  for (let i = 0; i < cols; i++) {
    let m = 0; for (let k = i * per; k < (i + 1) * per; k += 16) m = Math.max(m, Math.abs(d[k]));
    const fx = i / cols, inside = fx >= el.begin && fx <= el.end, n = Math.max(1, Math.round(m * (h / gap - 1)));
    const cut = sl && inside && Math.floor((fx - el.begin) / ((el.end - el.begin) / sl)) !== Math.floor(((i + 1) / cols - el.begin) / ((el.end - el.begin) / sl));
    x.globalAlpha = inside ? 1 : .2;
    for (let j = 0; j < n; j++) { const y = h / 2 + (j - (n - 1) / 2) * gap; x.beginPath(); x.arc(i * gap + gap / 2, y, inside ? 1.6 : 1.1, 0, 6.3); x.fill(); }
    if (cut) { x.globalAlpha = .5; x.fillRect(i * gap + gap - .5, 4, 1, h - 8); }
  }
  x.globalAlpha = 1;
}
function addEl(type) {
  const el = newEl(type, T);
  change(() => { T.els.push(el); cur = el.id; }, null, () => { renderArr(); renderAdd(); renderEd(true); renderCode(); });
  say(`Agregaste ${EL[type].n.toLowerCase()}`);
  preloadInst(T, el).then(() => { if (!L.on) preview(el); });
}
function preview(el) {
  const d = EL[el.type]; if (d.kind !== 'drum') return;
  ensureAudio(); Promise.all([ctx.resume(), preloadInst(T, el)]).then(() => { eng.play({ v: { s: el.inst.split(':')[0], n: el.inst.includes(':') ? +el.inst.split(':')[1] : undefined, gain: d.gain } }, ctx.currentTime + .01, .2, '__prev'); L.stoppedAt = ctx.currentTime; loop(); });
}
function previewNote(el, deg) {
  ensureAudio(); Promise.all([ctx.resume(), preloadInst(T, el)]).then(() => { try { const m = scaleNote(deg, `${T.root}${EL[el.type].oct + (el.oct || 0)}:${T.scale}`); eng.play({ v: { s: el.inst, note: m, gain: EL[el.type].gain, vowel: el.vowel } }, ctx.currentTime + .01, .35, '__prev'); L.stoppedAt = ctx.currentTime; loop(); } catch (e) {} });
}
function previewChord(el) {
  const d = EL[el.type]; if (d.kind !== 'mel') return;
  ensureAudio(); Promise.all([ctx.resume(), preloadInst(T, el)]).then(() => { try { const t0 = ctx.currentTime + .02, base = `${T.root}${d.oct + (el.oct || 0)}:${T.scale}`, ns = d.chords ? [0, 2, 4] : [0]; ns.forEach((g, i) => eng.play({ v: { s: el.inst, note: scaleNote(g, base), gain: d.gain * .8 } }, t0 + i * .02, .6, '__prev')); L.stoppedAt = ctx.currentTime; loop(); } catch (e) {} });
}
let codeT = 0, fxT = 0;
function bindEd() {
  const box = $('ed');
  box.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const card = b.closest('.ed'); if (!card) return;
    const el = T.els.find(x => x.id === card.dataset.el), d = el && EL[el.type]; if (!el) return;
    const a = b.dataset.a, re = () => { renderEd(); renderArr(); renderCode(); };
    if (a === 'inst') { change(() => { el.inst = b.dataset.v; }, null, re); if (d.kind === 'drum') preview(el); else if (d.kind === 'mel' || d.kind === 'gen') previewChord(el); }
    if (a === 'var') change(() => { const n = d.kind === 'drum' ? d.steps.length : d.vars.length; el.v = ((el.v + +b.dataset.v) % n + n) % n; if (d.kind === 'drum') el.steps = parseSteps(d.steps[el.v]); else el.notes = null; }, null, re);
    if (a === 'step') { const j = +b.dataset.v; change(() => { el.steps[j] = !el.steps[j]; }, null, () => { b.setAttribute('aria-pressed', el.steps[j]); renderCode(); drawOvw(); }); if (el.steps[j] && !L.on && d.kind === 'drum') preview(el); }
    if (a === 'note') {
      const dg = +b.dataset.d, s = +b.dataset.s;
      change(() => { const ns = notesOf(el).slice(), ls = (el.lens || new Array(16).fill(1)).slice(); if (ns[s] === dg) { ns[s] = null; ls[s] = 1; } else { ns[s] = dg; ls[s] = ROLLDUR; } el.notes = ns; el.lens = ls.some(x => x > 1) ? ls : null; }, null, () => { renderEd(); renderCode(); renderArr(); });
      if (el.notes[s] === dg && !L.on) previewNote(el, dg);
    }
    if (a === 'dur') { ROLLDUR = +b.dataset.v; renderEd(); say(`Las notas nuevas duran ${(DURS.find(d => d[0] === ROLLDUR) || [0, ''])[1]}`); return; }
    if (a === 'oct') change(() => { el.oct = clamp((el.oct || 0) + +b.dataset.v, -2, 2); }, null, re);
    if (a === 'clear') change(() => { el.notes = null; el.lens = null; }, null, re);
    if (a === 'seed') change(() => { el.seed = (Math.random() * 1e9) | 0; el.notes = null; }, null, re);
    if (a === 'rnd') { rndEl(el); return; }
    if (a === 'vowel') change(() => { el.vowel = b.dataset.v; }, null, re);
    if (a === 'fxreset') { openFx.delete(el.id); change(() => { el.fx = el.fx.pan != null ? { pan: el.fx.pan } : {}; }, null, re); }
    if (a === 'fxp') { const v = FXP.find(x => x[0] === b.dataset.v)[2]; change(() => { el.fx = Object.assign({}, v, el.fx.pan != null ? { pan: el.fx.pan } : {}); }, null, re); }
    if (a === 'fxhand') { if (openFx.has(el.id)) openFx.delete(el.id); else openFx.add(el.id); renderEd(); }
    if (a === 'smode') change(() => { el.smode = b.dataset.v; if (el.smode === 'clips') clipsInit(el); }, null, re);
    if (a && a[0] === 'c' && CLIPOPS[a]) { CLIPOPS[a](el, b); return; }
    if (a === 'every') change(() => { el.every = +b.dataset.v; }, null, re);
    if (a === 'voice') { change(() => { el.voice = b.dataset.v; }, null, re); if (!L.on) audition(el); }
    if (a === 'harm') { change(() => { el.harm = +b.dataset.v; }, null, re); if (!L.on) audition(el); }
    if (a === 'chop') change(() => { el.chop = +b.dataset.v; if (!el.cseed) el.cseed = (Math.random() * 1e9) | 0; }, null, re);
    if (a === 'cseed') change(() => { el.cseed = (Math.random() * 1e9) | 0; }, null, re);
    if (a === 'stut') change(() => { el.stut = +b.dataset.v; }, null, re);
    if (a === 'rec') startRec(el);
    if (a === 'recstop') stopRec();
    if (a === 'audition') audition(el);
    if (a === 'mute') { change(() => { el.mute = !el.mute; }, null, () => { renderEd(); renderArr(); renderCode(); }); say(el.mute ? `${el.name} en silencio` : `${el.name} suena otra vez`); }
    if (a === 'solo') { if (solo.has(el.id)) solo.delete(el.id); else solo.add(el.id); renderEd(); renderArr(); }
    if (a === 'del') {
      if (!b.classList.contains('arm')) { b.classList.add('arm'); b.textContent = '¿Quitar?'; setTimeout(() => { if (b.isConnected) { b.classList.remove('arm'); b.textContent = 'Quitar'; } }, 2500); return; }
      solo.delete(el.id); const i = T.els.indexOf(el); change(() => { T.els = T.els.filter(x => x !== el); const nx = T.els[Math.min(i, T.els.length - 1)]; cur = nx ? nx.id : null; }); say(`Quitaste ${el.name}`);
    }
  });
  box.addEventListener('input', e => {
    const t = e.target, card = t.closest('.ed'); if (!card) return;
    const el = T.els.find(x => x.id === card.dataset.el); if (!el) return;
    const a = t.dataset.a;
    if (a === 'name') { el.name = t.value.trim() || EL[el.type].n; touch(); pushHist('elname-' + el.id); const nb = $('arr').querySelector(`.tr[data-el="${el.id}"] .tn b`); if (nb) nb.textContent = el.name; }
    if (a === 'vol') { const v = +t.value; t.style.setProperty('--p', v / 1.5); el.vol = v; const o = card.querySelector('.vo'); if (o) o.textContent = Math.round(v * 100); touch(); pushHist('vol-' + el.id); if (eng && el._k) eng.setLayerGain(el._k, v); }
    if (a === 'fx') {
      const k = t.dataset.k, v = +t.value, f = FX.find(x => x[0] === k);
      el.fx[k] = v; openFx.add(el.id); t.style.setProperty('--p', v); t.nextElementSibling.textContent = f[3](v);
      touch(); clearTimeout(fxT); fxT = setTimeout(() => { pushHist('fx-' + el.id + k); run(); renderCode(); }, 80);
    }
    if (a === 'begin' || a === 'end' || a === 'pitch') {
      const v = +t.value, buf = A.SAMPLES.get(el.sname);
      if (a === 'begin') el.begin = Math.min(v, el.end - .02);
      if (a === 'end') el.end = Math.max(v, el.begin + .02);
      if (a === 'pitch') el.pitch = v;
      t.style.setProperty('--p', a === 'pitch' ? (v + 12) / 24 : a === 'end' ? (v - .02) / .98 : v / .98);
      t.nextElementSibling.textContent = a === 'pitch' ? `${v > 0 ? '+' : ''}${v} st` : `${(el[a] * (buf ? buf.duration : 0)).toFixed(2)} s`;
      const wv = card.querySelector('.wave canvas'); if (wv) drawWave(wv, el);
      touch(); clearTimeout(fxT); fxT = setTimeout(() => { pushHist(a + el.id); run(); renderCode(); const vb = card.querySelector('.vbox'); if (vb) vb.outerHTML = voiceHTML(el); }, 120);
    }
    if (a === 'expr') {
      el.expr = t.value; touch(); clearTimeout(codeT);
      codeT = setTimeout(() => { pushHist('code-' + el.id); run(); const er = card.querySelector('.eerr'); er.hidden = !el._err; er.textContent = el._err || ''; renderCode(); }, 600);
    }
  });
  box.addEventListener('change', e => {
    const t = e.target, card = t.closest('.ed'); if (!card) return;
    const el = T.els.find(x => x.id === card.dataset.el); if (!el) return;
    if (t.dataset.a === 'name') { run(); renderArr(); renderCode(); }
    if (t.dataset.a === 'file' && t.files && t.files[0]) loadFile(el, t.files[0]);
    if (t.dataset.a === 'fit') change(() => { el.fit = t.checked; }, null, renderCode);
    if (t.dataset.a === 'reverse') change(() => { el.reverse = t.checked; }, null, renderCode);
    if (t.dataset.a === 'tune') { change(() => { el.tune = t.checked; }, null, () => { renderEd(); renderCode(); }); if (!L.on) audition(el); }
  });
  box.addEventListener('keydown', e => { if (e.target.dataset.a === 'expr' && e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); e.target.setRangeText('  ', e.target.selectionStart, e.target.selectionEnd, 'end'); e.target.dispatchEvent(new Event('input', { bubbles: true })); } if (e.target.dataset.a === 'name' && e.key === 'Enter') e.target.blur(); });
}

// ---------- la voz: nota detectada, afinación y armonías ----------
const PITCH = new Map();
function detectPitch(buf, b0, b1) {
  const sr = buf.sampleRate, d = buf.getChannelData(0), ds = 4, a = Math.floor(b0 * d.length), z = Math.min(Math.floor(b1 * d.length), a + sr * 6);
  const x = new Float32Array(Math.max(0, Math.floor((z - a) / ds))); for (let i = 0; i < x.length; i++) { let s = 0; for (let k = 0; k < ds; k++) s += d[a + i * ds + k] || 0; x[i] = s / ds; }
  const fs = sr / ds, N = 512, lo = Math.floor(fs / 900), hi = Math.floor(fs / 70), ms = [];
  let pk = 0; for (const v of x) pk = Math.max(pk, Math.abs(v));
  for (let s = 0; s + N + hi < x.length; s += 256) {
    let e = 0; for (let i = 0; i < N; i++) e += x[s + i] * x[s + i];
    if (e / N < (pk * pk) * .004) continue;
    let best = 0, bl = 0;
    for (let l = lo; l <= hi; l++) { let c = 0, e2 = 0; for (let i = 0; i < N; i++) { c += x[s + i] * x[s + i + l]; e2 += x[s + i + l] * x[s + i + l]; } const r = c / Math.sqrt(e * e2 + 1e-12); if (r > best) { best = r; bl = l; } }
    if (best > .82 && bl > lo) ms.push(69 + 12 * Math.log2(fs / bl / 440));
  }
  if (ms.length < 3) return false;
  ms.sort((p, q) => p - q); return ms[Math.floor(ms.length / 2)];
}
function pitchOf(el) {
  const buf = A.SAMPLES.get(el.sname); if (!buf) return null;
  const k = el.sname + ':' + el.begin.toFixed(3) + ':' + el.end.toFixed(3);
  if (!PITCH.has(k)) PITCH.set(k, detectPitch(buf, el.begin, el.end));
  const m = PITCH.get(k); return m === false ? false : { m };
}
const midiName = m => { const r = Math.round(m); return NOTE[((r % 12) + 12) % 12] + (Math.floor(r / 12) - 1); };
const voiceSt = el => (VOICES.find(v => v[0] === (el.voice || 'normal')) || VOICES[0])[2];
function scaleSnap(m) { let best = null; for (let dg = -8; dg < 80; dg++) { let n; try { n = scaleNote(dg, `${T.root}0:${T.scale}`); } catch (e) { break; } if (best == null || Math.abs(n - m) < Math.abs(best.n - m)) best = { n, dg }; } return best; }
function tuneTarget(el) { const p = pitchOf(el); if (!p) return null; const s = scaleSnap(p.m + (el.pitch || 0) + voiceSt(el)); return s ? s.n : null; }
// semitonos de cada voz: la original afinada y sus armonías dentro de la escala
function voiceShifts(el) {
  const p = pitchOf(el), base = p ? p.m + (el.pitch || 0) + voiceSt(el) : null;
  const snap = base != null ? scaleSnap(base) : null;
  const t0 = el.tune && snap ? snap.n - base : 0, out = [t0], h = el.harm || 0;
  const deg = k => { try { return scaleNote(snap.dg + k, `${T.root}0:${T.scale}`) - snap.n; } catch (e) { return k === 2 ? 3 : 7; } };
  if (h === 1) out.push(t0 + (snap ? deg(2) : 3));
  if (h === 2) { out.push(t0 + (snap ? deg(2) : 3)); out.push(t0 + (snap ? deg(4) : 7)); }
  if (h === 3) out.push(t0 + 12);
  return out;
}

// ---------- tus audios: grabar, subir y guardar ----------
const REC = { on: false, el: null, mr: null, stream: null, t0: 0, chunks: [], timer: 0 };
const IDB = { db: null };
function idb() {
  if (IDB.db) return Promise.resolve(IDB.db);
  return new Promise((ok, no) => { try { const r = indexedDB.open('codedaw', 1); r.onupgradeneeded = () => r.result.createObjectStore('audios'); r.onsuccess = () => { IDB.db = r.result; ok(IDB.db); }; r.onerror = () => no(r.error); } catch (e) { no(e); } });
}
async function idbPut(k, v) { try { const db = await idb(); await new Promise((ok, no) => { const tx = db.transaction('audios', 'readwrite'); tx.objectStore('audios').put(v, k); tx.oncomplete = ok; tx.onerror = () => no(tx.error); }); } catch (e) {} }
async function idbGet(k) { try { const db = await idb(); return await new Promise((ok, no) => { const r = db.transaction('audios').objectStore('audios').get(k); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); } catch (e) { return null; } }
let ASSETS;
async function getAssets() { if (ASSETS !== undefined) return ASSETS; try { ASSETS = window.claude && window.claude.use ? await window.claude.use('assets') : null; } catch (e) { ASSETS = null; } return ASSETS; }
const b64 = bytes => { let s = ''; const c = 0x8000; for (let i = 0; i < bytes.length; i += c) s += String.fromCharCode.apply(null, bytes.subarray(i, i + c)); return btoa(s); };
const unb64 = s => { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; };
let decCtx = null;
async function decode(bytes) { if (!decCtx) decCtx = new OfflineAudioContext(2, 1, 44100); return await new Promise((ok, no) => decCtx.decodeAudioData(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), ok, no)); }
// normaliza el audio y guarda también una copia al revés
function register(el, buf) {
  let pk = 0; for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < d.length; i++) pk = Math.max(pk, Math.abs(d[i])); }
  const k = pk > 0 ? .9 / pk : 1, out = new AudioBuffer({ length: buf.length, numberOfChannels: buf.numberOfChannels, sampleRate: buf.sampleRate }), rv = new AudioBuffer({ length: buf.length, numberOfChannels: buf.numberOfChannels, sampleRate: buf.sampleRate });
  for (let c = 0; c < buf.numberOfChannels; c++) { const s = buf.getChannelData(c), d = out.getChannelData(c), r = rv.getChannelData(c), n = s.length; for (let i = 0; i < n; i++) { d[i] = s[i] * k; r[n - 1 - i] = s[i] * k; } }
  A.SAMPLES.set(el.sname, out); A.SAMPLES.set(el.sname + 'r', rv);
  return out;
}
function firstSound(buf) { const d = buf.getChannelData(0); let pk = 0; for (let i = 0; i < d.length; i++) pk = Math.max(pk, Math.abs(d[i])); const th = pk * .06; for (let i = 0; i < d.length; i++) if (Math.abs(d[i]) > th) return Math.max(0, (i - buf.sampleRate * .01) / d.length); return 0; }
async function takeAudio(el, blob, name) {
  if (blob.size > 22 * 1024 * 1024) { say('Ese audio pesa demasiado: usa uno de menos de 20 MB'); return; }
  say('Preparando tu audio…');
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let buf;
  try { buf = await decode(bytes); } catch (e) { say('No pude leer ese archivo. Prueba con mp3, m4a o wav.'); return; }
  if (buf.duration > 90) { say('Usa audios de menos de 90 segundos'); return; }
  register(el, buf);
  const key = 'a' + uid('');
  await idbPut(key, { type: blob.type || 'audio/*', bytes });
  change(() => { el.audio = { key, asset: null, name: name || 'audio', dur: buf.duration, type: blob.type || '' }; el.begin = firstSound(buf); el.end = 1; el._load = 'ok'; el.smode = 'clips'; el.clips = []; clipsInit(el); if (el.name.startsWith('Audio')) { const nn = (name || '').replace(/\.[^.]+$/, '').slice(0, 24); if (nn && nn !== 'grabación') el.name = nn; } }, null, () => { renderEls(); renderTL(); renderCode(); });
  say('Listo: tu audio ya está en la canción como clip. Arrástralo para moverlo, córtalo y ponle fades');
  // copia en tu cuenta, empaquetada como JSON porque el almacén no acepta archivos de audio
  const as = await getAssets();
  if (as) try { const r = await as.upload(new Blob([JSON.stringify({ v: 1, type: blob.type || '', data: b64(bytes) })], { type: 'application/json' }), { type: 'application/json' }); el.audio.asset = r.id; touch(); renderEls(); } catch (e) { console.warn('no se subió el audio', e); }
}
async function loadAudios(t) {
  for (const el of t.els) {
    if (EL[el.type].kind !== 'sample' || !el.audio || A.SAMPLES.get(el.sname)) continue;
    el._load = 'loading';
    (async () => {
      try {
        let rec = await idbGet(el.audio.key), bytes = rec && rec.bytes;
        if (!bytes && el.audio.asset) { const j = await (await fetch('/_blob/' + el.audio.asset)).json(); bytes = unb64(j.data); idbPut(el.audio.key, { type: j.type, bytes }); }
        if (!bytes) throw new Error('sin datos');
        register(el, await decode(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)));
        el._load = 'ok';
      } catch (e) { el._load = 'err'; }
      if (t === T) { run(); renderEls(); renderCode(); }
    })();
  }
}
function loadFile(el, file) { ensureAudio(); takeAudio(el, file, file.name); }
async function startRec(el) {
  if (REC.on) { say('Ya estás grabando'); return; }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) { say('Este navegador no puede grabar aquí. Sube un audio grabado con tu celular.'); return; }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    const type = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'].find(x => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(x)) || '';
    const mr = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
    Object.assign(REC, { on: true, el: el.id, mr, stream, chunks: [], t0: performance.now() });
    mr.ondataavailable = ev => { if (ev.data && ev.data.size) REC.chunks.push(ev.data); };
    mr.onstop = () => { const blob = new Blob(REC.chunks, { type: mr.mimeType || type || 'audio/webm' }); stream.getTracks().forEach(tr => tr.stop()); REC.on = false; clearInterval(REC.timer); const target = T.els.find(x => x.id === REC.el); renderEls(); if (target && blob.size) takeAudio(target, blob, 'grabación'); };
    mr.start(250);
    REC.timer = setInterval(() => { const s = (performance.now() - REC.t0) / 1000, tt = $('recT'); if (tt) tt.textContent = `Grabando · ${mmss(s)}`; if (s > 60) stopRec(); }, 200);
    renderEls(); say('Grabando: toca Detener cuando acabes');
  } catch (e) {
    say(e && e.name === 'NotFoundError' ? 'No encontré un micrófono' : 'No se puede usar el micrófono aquí. Sube un audio grabado con tu celular.');
  }
}
function stopRec() { if (REC.on && REC.mr && REC.mr.state !== 'inactive') REC.mr.stop(); }
function audition(el) {
  const buf = A.SAMPLES.get(el.sname); if (!buf) return;
  ensureAudio(); ctx.resume().then(() => { eng.play({ v: { s: el.reverse ? el.sname + 'r' : el.sname, begin: el.reverse ? 1 - el.end : el.begin, end: el.reverse ? 1 - el.begin : el.end, speed: sampleSpeed(el, T), gain: EL.audio.gain } }, ctx.currentTime + .01, 30, '__prev'); L.stoppedAt = ctx.currentTime + 2; loop(); });
}

// ---------- medidores de cada pista ----------
const mbuf = new Float32Array(256);
function drawMeters() {
  const ink = getComputedStyle(document.body).color;
  document.querySelectorAll('#arr canvas.mt').forEach(cv => {
    const w = cv.clientWidth, h = cv.clientHeight; if (!w) return;
    const dpr = devicePixelRatio || 1; if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
    let rms = 0; const k = cv.dataset.k, an = !eng || !L.on ? null : (eng.layers.get(k) || {}).an;
    if (an) { const buf = mbuf.length === an.fftSize ? mbuf : new Float32Array(an.fftSize); an.getFloatTimeDomainData(buf); let q = 0; for (let i = 0; i < buf.length; i++) q += buf[i] * buf[i]; rms = Math.sqrt(q / buf.length); }
    const lv = clamp((20 * Math.log10(rms + 1e-9) + 48) / 48, 0, 1), cols = Math.floor(w / 5), on = Math.round(lv * cols);
    c.fillStyle = ink;
    for (let i = 0; i < cols; i++) { c.globalAlpha = i < on ? (i > cols * .85 ? 1 : .7) : .14; c.beginPath(); c.arc(2.5 + i * 5, h / 2, i < on ? 1.7 : 1.1, 0, 6.3); c.fill(); }
    c.globalAlpha = 1;
  });
}

// ---------- código (solo lectura, con resaltado) ----------
let spans = new Map(), onSet = new Set();
function renderCode() {
  if (mode !== 'code') return;
  const code = CODE, out = [], N = code.length, keyAt = new Map(splitBlocks(code).blocks.map(b => [b.nameStart, b]));
  const push = (cls, s) => out.push(s.split('\n').map(x => cls && x ? `<span class="${cls}">${esc(x)}</span>` : esc(x)).join('\n'));
  let i = 0;
  while (i < N) {
    const c = code[i];
    if (keyAt.has(i)) { const b = keyAt.get(i), len = (b.muted ? 1 : 0) + b.name.length; push('k', code.slice(i, i + len)); i += len; continue; }
    if (c === '/' && code[i + 1] === '/') { const j = code.indexOf('\n', i), k = j < 0 ? N : j; push('c', code.slice(i, k)); i = k; continue; }
    if (c === '"' || c === '`') {
      const j = code.indexOf(c, i + 1);
      if (j < 0) { push('q', c); i++; continue; }
      push('q', c);
      const inner = code.slice(i + 1, j); let k = 0;
      while (k < inner.length) { const m = /[A-Za-z0-9#.\-^'_:]+/y; m.lastIndex = k; const mm = m.exec(inner); if (mm) { out.push(`<span class="a" data-o="${i + 1 + k}">${esc(mm[0])}</span>`); k += mm[0].length; } else { out.push(esc(inner[k])); k++; } }
      push('q', c); i = j + 1; continue;
    }
    if (/[A-Za-z_$]/.test(c)) { const m = /[\w$]+/y; m.lastIndex = i; const mm = m.exec(code); push(code[i + mm[0].length] === '(' ? 'f' : '', mm[0]); i += mm[0].length; continue; }
    out.push(esc(c)); i++;
  }
  $('hl').innerHTML = out.join('').split('\n').map(l => `<span class="l">${l}</span>`).join('');
  spans = new Map(); $('hl').querySelectorAll('.a').forEach(s => spans.set(+s.dataset.o, s)); onSet = new Set();
}
function hlActive(on) {
  for (const o of onSet) if (!on.has(o)) { const s = spans.get(o); if (s) s.classList.remove('on'); }
  for (const o of on) if (!onSet.has(o)) { const s = spans.get(o); if (s) s.classList.add('on'); }
  onSet = on;
}
function openCode() { mode = 'code'; const o = $('codeOv'); o.classList.remove('closing'); o.classList.add('on'); renderCode(); }
function closeCode() { mode = 'els'; hlActive(new Set()); const o = $('codeOv'); o.classList.add('closing'); setTimeout(() => o.classList.remove('on', 'closing'), 300); }

// ---------- panel lateral ----------
const SL = [
  ['amt', 'Intensidad', 0, 100, 1, 'g-m', v => v], ['rev', 'Reverb', 0, 1, .01, 'g-x', v => Math.round(v * 100)], ['dly', 'Eco', 0, 1, .01, 'g-x', v => Math.round(v * 100)],
  ['low', 'Graves', -6, 6, .5, 'g-x', v => (v > 0 ? '+' : '') + v + ' dB'], ['high', 'Brillo', -6, 6, .5, 'g-x', v => (v > 0 ? '+' : '') + v + ' dB'],
  ['filt', 'Filtro', -100, 100, 1, 'g-l', v => v === 0 ? 'Abierto' : (v < 0 ? 'Graves ' : 'Agudos ') + Math.abs(v)]
];
function buildSide() { for (const host of ['g-m', 'g-x', 'g-l']) $(host).innerHTML = SL.filter(d => d[5] === host).map(([id, l, mn, mx, st]) => `<div class="sl"><label for="s-${id}">${l}</label><div class="bar${mn < 0 ? ' z' : ''}" id="w-${id}"><i></i><input type="range" id="s-${id}" min="${mn}" max="${mx}" step="${st}"></div><output id="o-${id}"></output></div>`).join(''); }
function paint(id, v) { const d = SL.find(x => x[0] === id), p = (v - d[2]) / (d[3] - d[2]), z = d[2] < 0 ? .5 : 0, w = $('w-' + id); $('s-' + id).value = v; w.style.setProperty('--p', p); w.style.setProperty('--a', Math.min(z, p)); w.style.setProperty('--w', Math.abs(p - z)); $('o-' + id).textContent = d[6](v); }
function renderSide() {
  $('roots').innerHTML = ROOTS.map(r => `<button type="button" data-v="${r}" aria-pressed="${T.root === r}">${r}</button>`).join('');
  $('scale').innerHTML = SCALES.map(([k, n]) => `<button type="button" data-v="${k}" aria-pressed="${T.scale === k}">${n}</button>`).join('');
  $('prog').innerHTML = PROGS.map(([k, n]) => `<button type="button" data-v="${k}" aria-pressed="${T.prog === k}">${n}</button>`).join('') + (T.progStr ? `<button type="button" data-v="azar" aria-pressed="${T.prog === 'azar'}">Del estilo</button>` : '');
  $('trans').checked = T.trans; $('vin').checked = T.vinyl; $('mOn').checked = T.master.on;
  $('mChar').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === T.master.char));
  paint('amt', T.master.amt); for (const k of ['rev', 'dly', 'low', 'high', 'filt']) paint(k, T.mix[k]);
  drawDial();
}
function renderHero() { $('heroKey').textContent = `${T.root} ${scaleLabel(T.scale).toLowerCase()} · ${T.bpm} bpm`; if (document.activeElement !== $('trName')) $('trName').value = T.name; renderPos(sel ? secStart(sel) : 0); }
function bindSide() {
  const keyChange = () => { renderSide(); renderHero(); renderEd(); renderArr(); renderCode(); };
  $('roots').addEventListener('click', e => { const b = e.target.closest('button'); if (b) change(() => { T.root = b.dataset.v; }, null, keyChange); });
  $('scale').addEventListener('click', e => { const b = e.target.closest('button'); if (b) change(() => { T.scale = b.dataset.v; }, null, keyChange); });
  $('prog').addEventListener('click', e => { const b = e.target.closest('button'); if (b) change(() => { T.prog = b.dataset.v; }, null, () => { renderSide(); drawPads(lastBar < 0 ? 0 : lastBar); renderCode(); }); });
  $('trans').addEventListener('change', e => change(() => { T.trans = e.target.checked; }, null, () => {}));
  $('vin').addEventListener('change', e => change(() => { T.vinyl = e.target.checked; }, null, () => { syncMix(); renderCode(); }));
  $('mOn').addEventListener('change', e => { T.master.on = e.target.checked; touch(); pushHist(null); syncMaster(); say(T.master.on ? 'Master automático encendido' : 'Master apagado: escuchas la mezcla cruda'); });
  $('mChar').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; T.master.char = b.dataset.c; touch(); pushHist(null); syncMaster(); if (eng) eng.loud = null; renderSide(); });
  $('g-x').addEventListener('input', e => { const id = e.target.id.slice(2); T.mix[id] = +e.target.value; paint(id, T.mix[id]); touch(); pushHist('mix-' + id); syncMix(); });
  $('s-amt').addEventListener('input', e => { T.master.amt = +e.target.value; paint('amt', T.master.amt); touch(); pushHist('amt'); syncMaster(); });
  $('s-filt').addEventListener('input', e => { let v = +e.target.value; if (Math.abs(v) < 4) v = 0; T.mix.filt = v; paint('filt', v); touch(); pushHist('filt'); syncMix(); });
  $('w-filt').addEventListener('dblclick', () => { T.mix.filt = 0; paint('filt', 0); touch(); syncMix(); });
  $('reset').addEventListener('click', () => change(() => { T.mix = defMix(); T.master = defMaster(); for (const el of T.els) el.vol = 1; }, null, () => { syncMix(); syncMaster(); renderAll(); say('Mezcla y master como al principio'); }));
  $('trName').addEventListener('input', e => { T.name = e.target.value.trim() || 'Sin título'; T.named = true; touch(); pushHist('name'); renderTrSel(); });
  $('loopSec').addEventListener('change', () => { if (L.on) { stop(); start(); } });
}

// ---------- tempo ----------
const DP = { mn: 60, mx: 180, ppu: 7, tick: 2, major: 10 };
function drawDial() {
  const cv = $('dialC'), Wd = cv.clientWidth, Hd = cv.clientHeight; if (!Wd) return;
  const dpr = devicePixelRatio || 1; cv.width = Wd * dpr; cv.height = Hd * dpr;
  const c = cv.getContext('2d'); c.scale(dpr, dpr);
  const v = T.bpm, cx = Wd / 2, span = cx / DP.ppu;
  c.fillStyle = getComputedStyle($('dial')).color; c.font = '500 10px Inter, sans-serif'; c.textAlign = 'center';
  for (let t = Math.ceil((v - span) / DP.tick) * DP.tick; t <= v + span; t += DP.tick) {
    if (t < DP.mn || t > DP.mx) continue;
    const x = cx + (t - v) * DP.ppu, dn = Math.abs(x - cx) / cx, major = t % DP.major === 0;
    c.globalAlpha = Math.max(.12, 1 - dn); c.beginPath(); c.arc(x, 30, major ? 2.2 : 1.3, 0, 6.3); c.fill();
    if (major && Math.abs(x - cx) > 24) c.fillText(String(t), x, Hd - 6);
  }
  c.globalAlpha = 1;
  $('dialV').textContent = v; $('dcap').textContent = v < 80 ? 'Lento: baladas, R&B y trap en medio tiempo.' : v < 100 ? 'Reggaetón y boom bap viven entre 85 y 100.' : v < 116 ? 'Medio: afro house, downtempo y moombahton.' : v < 128 ? 'House hipnótico y melódico: entre 118 y 124.' : 'Rápido: techno, drum and bass a medio tiempo.';
  const d = $('dial'); d.setAttribute('aria-valuenow', v); d.setAttribute('aria-valuemin', DP.mn); d.setAttribute('aria-valuemax', DP.mx); d.setAttribute('aria-label', 'Tempo en bpm');
}
function setBpm(v) { v = clamp(Math.round(v), DP.mn, DP.mx); if (v === T.bpm) return; T.bpm = v; touch(); pushHist('bpm'); run(); drawDial(); renderHero(); renderTL(); renderCode(); }
function bindDial() {
  const d = $('dial'); let st = null;
  d.addEventListener('pointerdown', e => { st = { x: e.clientX, v: T.bpm }; d.setPointerCapture(e.pointerId); });
  d.addEventListener('pointermove', e => { if (st) setBpm(st.v - (e.clientX - st.x) / DP.ppu); });
  const end = () => { st = null; }; d.addEventListener('pointerup', end); d.addEventListener('pointercancel', end);
  d.addEventListener('wheel', e => { e.preventDefault(); setBpm(T.bpm + Math.sign(e.deltaX || e.deltaY)); }, { passive: false });
  d.addEventListener('keydown', e => { const k = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]; if (k) { e.preventDefault(); setBpm(T.bpm + k * (e.shiftKey ? 10 : 1)); } });
  d.addEventListener('dblclick', () => setBpm(120));
}

// ---------- tracks ----------
function renderTrSel() { $('trSel').innerHTML = store.tracks.slice().sort((a, b) => a.c - b.c).map(t => `<option value="${t.id}"${t.id === T.id ? ' selected' : ''}>${esc(t.name)}</option>`).join(''); }
function renderAll() { renderHero(); renderArr(); renderAdd(); renderEd(); renderSide(); renderCode(); renderTrSel(); histUI(); }
function setTrack(t) {
  stop(); solo.clear(); sel = null; seekBar = null; cur = t.els[0] ? t.els[0].id : null;
  T = t; store.cur = t.id; saveLocal();
  H = { st: [snapT()], i: 0, key: null };
  loadAudios(T); preloadInst(T); run(); renderAll(); syncMix(); syncMaster(); snap();
}
function bindTracks() {
  $('trSel').addEventListener('change', e => { const t = store.tracks.find(x => x.id === e.target.value); if (t) setTrack(t); });
  $('new').addEventListener('click', () => { const t = newTrack(`Canción ${store.tracks.length + 1}`); store.tracks.push(t); setTrack(t); say('Canción nueva, en blanco'); });
  $('dup').addEventListener('click', () => { const t = fixTrack(JSON.parse(JSON.stringify(T, (k, v) => k[0] === '_' ? undefined : v))); t.id = uid('t'); t.name = T.name + ' (copia)'; t.named = true; t.c = t.t = Date.now(); t.synced = false; store.tracks.push(t); setTrack(t); touch(); say('Duplicaste la canción'); });
  $('del').addEventListener('click', e => {
    const b = e.currentTarget;
    if (store.tracks.length < 2) { say('Es tu única canción: crea otra antes de borrar esta'); return; }
    if (!b.classList.contains('arm')) { b.classList.add('arm'); b.textContent = '¿Borrar esta canción?'; setTimeout(() => { b.classList.remove('arm'); b.textContent = 'Borrar'; }, 3000); return; }
    b.classList.remove('arm'); b.textContent = 'Borrar';
    const gone = T; store.tracks = store.tracks.filter(x => x !== gone); deleteRemote(gone); setTrack(store.tracks[0]); saveLocal(); say(`Borraste ${gone.name}`);
  });
}

// ---------- master: revisar cómo se oye en cada lugar y exportar ----------
let DL = null, exRes = null, exDry = null, pvSrc = null, pvChain = null, exJob = 0, simK = 'orig';
const SIM = [['orig', 'Tal cual'], ['spotify', 'Spotify'], ['cel', 'Celular'], ['laptop', 'Laptop'], ['audif', 'Audífonos'], ['bocina', 'Bocina'], ['carro', 'Carro'], ['club', 'Club']];
async function getDL() { if (DL) return DL; try { DL = window.claude && window.claude.use ? await window.claude.use('downloads') : null; } catch (e) { DL = null; } return DL; }
function exRange() { const s = sel && T.sections.find(x => x.id === sel); return exWhich === 'sec' && s ? [secStart(s.id), secStart(s.id) + s.bars] : [0, total()]; }
function openEx() {
  if (!T.els.length) { say('Agrega algún elemento antes de revisar el master'); return; }
  run(); stop();
  const ov = $('ov'); ov.classList.remove('closing'); ov.classList.add('on');
  if (exWhich === 'sec' && !sel) exWhich = 'song';
  $('len').querySelectorAll('button').forEach(b => { b.setAttribute('aria-pressed', b.dataset.b === exWhich); if (b.dataset.b === 'sec') b.disabled = !sel; });
  $('sim').innerHTML = SIM.map(([k, n]) => `<button type="button" data-s="${k}" aria-pressed="${simK === k}">${n}</button>`).join('');
  renderMx(); renderEx();
}
function closeEx() { stopPv(); exJob++; const ov = $('ov'); ov.classList.add('closing'); setTimeout(() => ov.classList.remove('on', 'closing'), 320); }
function renderMx() {
  $('xChar').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === T.master.char));
  const v = T.master.amt, s = $('xAmt'); s.value = v; s.style.setProperty('--p', v / 100); $('xAmtO').textContent = v; $('xOn').checked = T.master.on;
}
const drySig = () => waveSig() + JSON.stringify(exRange());
function exBusy(t) { $('hImg').hidden = true; $('hBusy').hidden = false; $('hBusy').textContent = t; $('dl').disabled = $('dlW').disabled = $('pv').disabled = true; $('anW').classList.add('busy'); }
async function renderEx() {
  const job = ++exJob; exRes = null; stopPv();
  exBusy('0%');
  await preloadInst(T);
  if (job !== exJob) return;
  const [a, b] = exRange(), cps = T.bpm / 240, len = (b - a) / cps, sig = drySig();
  $('exMeta').textContent = `${T.name} · ${mmss(len)} · ${T.root} ${scaleLabel(T.scale).toLowerCase()} · ${T.bpm} bpm`;
  if (!exDry || exDry.sig !== sig) {
    exDry = null;
    const events = songEvents(a, b, true).map(x => ({ key: x.key, v: x.ev.v, t: (x.ev.b - a) / cps, dur: (x.ev.e - x.ev.b) / cps }));
    const gains = {}; for (const el of T.els) if (el._k) gains[el._k] = volOf(el);
    let hp = null;
    if (T.trans && T.mix.filt === 0) { hp = []; for (let p = a; p <= b; p += .25) { const f = sweepAt(p); hp.push([(p - a) / cps, f > 0 ? 20 * Math.pow(2, f / 100 * 9) : 10]); } }
    const base = { events, gains, bpm: T.bpm, len, mix: T.mix, master: T.master, vinyl: T.vinyl ? .4 : 0, hp };
    try {
      $('exHint').textContent = 'Tocando tu canción completa · 0%';
      const dry = await A.renderEvents(Object.assign({}, base, { onProgress: p => { if (job === exJob) { $('hBusy').textContent = `${Math.round(p * 100)}%`; $('exHint').textContent = `Tocando tu canción completa · ${Math.round(p * 100)}%`; } } }));
      if (job !== exJob) return;
      exDry = { sig, dry, base, len, a, b };
    } catch (e) { console.error(e); if (job === exJob) { $('hBusy').textContent = 'No se pudo'; $('exHint').textContent = 'No se pudo renderizar: ' + e.message; } return; }
  }
  await masterIt(job);
}
async function masterIt(job) {
  const { dry, base, len, a, b } = exDry;
  let buf = dry.buf;
  exBusy('Masterizando');
  try {
    base.master = T.master;
    if (T.master.on) {
      const tgt = A.CHAR[T.master.char].target + (T.master.amt - 50) / 50 * 3;
      let mk = clamp(tgt - A.rmsDb(dry.buf, len) - 6, -20, 16);
      for (let p = 0; p < 4; p++) {
        $('exHint').textContent = `Masterizando · pasada ${p + 1}`;
        buf = await A.masterOffline(dry.buf, base, mk);
        if (job !== exJob) return;
        const db = A.rmsDb(buf, len);
        if (Math.abs(db - tgt) < .7 || db < -60) break;
        mk = clamp(mk + (tgt - db) * 1.15, -20, 16);
      }
    } else {
      // sin master: copia limpia para no tocar el render guardado
      const cp = new AudioBuffer({ length: dry.buf.length, numberOfChannels: dry.buf.numberOfChannels, sampleRate: dry.buf.sampleRate });
      for (let ch = 0; ch < cp.numberOfChannels; ch++) cp.copyToChannel(dry.buf.getChannelData(ch), ch); buf = cp;
    }
    // deja 1 dB de aire, como piden Spotify y Apple Music
    const pk = A.peak(buf), ceil = .891;
    if (pk > ceil) for (let ch = 0; ch < buf.numberOfChannels; ch++) { const d = buf.getChannelData(ch), k = ceil / pk; for (let i = 0; i < d.length; i++) d[i] *= k; }
    $('exHint').textContent = 'Revisando cómo se oye…';
    await new Promise(r => setTimeout(r, 20));
    const an = window.SBM.analyze(buf), vd = window.SBM.verdicts(an);
    if (job !== exJob) return;
    exRes = { buf, an, vd };
    if (a === 0 && b === total()) { const bars = new Float32Array(b), spb = 240 / T.bpm * buf.sampleRate, l = buf.getChannelData(0), r = buf.getChannelData(1); let mx = 1e-9; for (let k = 0; k < b; k++) { let s = 0, c = 0; for (let i = Math.floor(k * spb); i < Math.min(buf.length, (k + 1) * spb); i += 8) { s += l[i] * l[i] + r[i] * r[i]; c++; } bars[k] = Math.sqrt(s / Math.max(1, c)); mx = Math.max(mx, bars[k]); } for (let k = 0; k < b; k++) bars[k] = Math.pow(bars[k] / mx, 1.4); WAVE = { sig: waveSig(), bars }; renderArr(); }
    try { await document.fonts.load('500 80px "Inter"'); } catch (e) {}
    $('hImg').src = cover(buf, len); $('hImg').hidden = false; $('hBusy').hidden = true;
    $('exMeta').textContent = `${T.name} · ${mmss(buf.duration)} · ${T.bpm} bpm`;
    renderAn();
    $('pv').disabled = false;
    const dl = await getDL();
    $('dl').disabled = $('dlW').disabled = false;
    $('exHint').textContent = 'El MP3 es para compartir. Para Spotify o Apple Music, sube el WAV con tu distribuidora.';
    if (dry.unknown.length) $('exHint').textContent = 'Ojo: no conozco ' + dry.unknown.join(', ') + ' y no suenan.';
  } catch (e) { console.error(e); if (job === exJob) { $('hBusy').textContent = 'No se pudo'; $('exHint').textContent = 'No se pudo masterizar: ' + e.message; } }
}
function renderAn() {
  const { an, vd } = exRes, B = window.SBM.BANDS, st = { ok: 'Bien', ojo: 'Ojo', mal: 'Revisar' };
  $('anW').classList.remove('busy');
  $('scN').textContent = vd.score; $('scT').textContent = vd.label;
  $('scD').style.setProperty('--p', vd.score / 100);
  const stereo = an.corr > .9 ? 'Casi mono' : an.corr > .6 ? 'Abierta' : an.corr > .25 ? 'Muy abierta' : 'Fuera de fase';
  $('nums').innerHTML = [['Volumen', `${an.lufs.toFixed(1)}`, 'LUFS · lo normal es −14'], ['Pico', `${an.peak.toFixed(1)}`, 'dB · mejor −1 o menos'], ['Dinámica', `${an.plr.toFixed(1)}`, 'dB · entre 7 y 12 respira'], ['Estéreo', stereo, `correlación ${an.corr.toFixed(2)}`]].map(([n, v, h]) => `<div class="num"><span>${n}</span><b>${esc(v)}</b><small>${esc(h)}</small></div>`).join('');
  $('bands').innerHTML = B.map(([k, n, f0, f1]) => { const d = clamp(an.bands[k], -9, 9), w = d > 4 ? 'De más' : d < -4 ? 'Falta' : 'Bien'; return `<div class="bd${Math.abs(d) > 4 ? ' warn' : ''}"><span>${n}<small>${f0 < 1000 ? f0 : f0 / 1000 + 'k'}–${f1 < 1000 ? f1 : f1 / 1000 + 'k'} Hz</small></span><div class="bt" style="--d:${(d + 9) / 18}"><i></i></div><b>${w}</b></div>`; }).join('');
  $('devs').innerHTML = vd.devices.map(d => `<div class="dv ${d.st}"><div class="dvh"><b>${esc(d.n)}</b><span class="vd">${st[d.st]}</span><button class="lnk" type="button" data-sim="${d.k}">Escuchar así</button></div><p>${esc(d.t)}</p></div>`).join('');
}
// simulador: filtros que imitan cada bocina, para escuchar antes de publicar
function simChain(k) {
  const c = ctx, inp = c.createGain(); let n = inp;
  const chain = x => { n.connect(x); n = x; };
  const mono = () => { const g = c.createGain(); g.channelCount = 1; g.channelCountMode = 'explicit'; g.channelInterpretation = 'speakers'; chain(g); };
  const f = (type, freq, q, gain) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = freq; if (q != null) b.Q.value = q; if (gain != null) b.gain.value = gain; chain(b); };
  if (k === 'spotify' && exRes) { const g = c.createGain(); g.gain.value = Math.min(1, Math.pow(10, (-14 - exRes.an.lufs) / 20)); chain(g); }
  if (k === 'cel') { mono(); f('highpass', 330, .8); f('highpass', 330, .8); f('peaking', 2600, 1, 4); f('lowpass', 9500, .7); }
  if (k === 'laptop') { f('highpass', 170, .8); f('highpass', 170, .8); f('peaking', 900, 1, -2); f('peaking', 3500, 1, 2.5); f('lowpass', 15000, .7); }
  if (k === 'audif') { f('lowshelf', 90, null, 3); f('highshelf', 9000, null, 2); }
  if (k === 'bocina') { mono(); f('highpass', 80, .9); f('highpass', 80, .9); f('peaking', 120, 1.2, 5); f('lowpass', 12000, .7); const cp = c.createDynamicsCompressor(); cp.threshold.value = -20; cp.ratio.value = 4; cp.knee.value = 6; chain(cp); }
  if (k === 'carro') { f('lowshelf', 80, null, 6); f('peaking', 250, 1, 2); f('lowpass', 11000, .7); }
  if (k === 'club') { f('lowshelf', 60, null, 5); f('highshelf', 8000, null, -2); }
  const out = c.createGain(); chain(out); out.connect(c.destination);
  return { inp, out };
}
function setSim(k) {
  simK = k; $('sim').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === k));
  if (pvSrc) { const old = pvChain; pvChain = simChain(k); pvSrc.disconnect(); pvSrc.connect(pvChain.inp); if (old) old.out.disconnect(); }
}
function playPv() {
  if (!exRes) return;
  ensureAudio(); ctx.resume();
  pvChain = simChain(simK); pvSrc = ctx.createBufferSource(); pvSrc.buffer = exRes.buf; pvSrc.connect(pvChain.inp); pvSrc.start();
  pvSrc.onended = () => { pvSrc = null; if (pvChain) pvChain.out.disconnect(); pvChain = null; $('pv').textContent = 'Escuchar'; };
  $('pv').textContent = 'Pausar';
}
function cover(buf, len) {
  const S = 1080, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const c = cv.getContext('2d'), dark = isDark(), bg = dark ? '#0E0E0F' : '#FFFFFF', ink = dark ? '#F2F2F2' : '#111111', sub = dark ? '#5A5A5E' : '#BDBDC1', UI = '"Inter", -apple-system, sans-serif';
  c.fillStyle = bg; c.fillRect(0, 0, S, S);
  const d0 = buf.getChannelData(0), d1 = buf.getChannelData(1), n = Math.min(buf.length, Math.floor(len * buf.sampleRate)), gap = 14, cols = Math.floor((S - 120) / gap), rows = 30, top = 140, per = Math.floor(n / cols);
  const amp = []; let mx = 1e-6;
  for (let i = 0; i < cols; i++) { let s = 0, k0 = i * per; for (let k = k0; k < k0 + per; k += 32) s += Math.abs(d0[k]) + Math.abs(d1[k]); const v = s / (per / 32); amp.push(v); mx = Math.max(mx, v); }
  c.fillStyle = ink;
  for (let i = 0; i < cols; i++) {
    const a = amp[i] / mx, half = a * rows / 2;
    for (let j = 0; j < rows; j++) { const dy = Math.abs(j - (rows - 1) / 2), v = clamp(half - dy + .5, 0, 1) * (.55 + .45 * a); if (v < .05) continue; c.globalAlpha = .3 + .7 * v; c.beginPath(); c.arc(60 + i * gap + gap / 2, top + j * gap, 1 + v * 4.6, 0, 6.3); c.fill(); }
  }
  c.globalAlpha = 1; c.textBaseline = 'alphabetic';
  c.font = `500 34px ${UI}`; c.fillStyle = sub; c.fillText(`${T.root} ${scaleLabel(T.scale).toLowerCase()} · ${T.bpm} bpm`, 72, S - 200);
  c.font = `500 86px ${UI}`; c.fillStyle = ink;
  let name = T.name; while (c.measureText(name).width > S - 144 && name.length > 4) name = name.slice(0, -2) + '…';
  c.fillText(name, 68, S - 110);
  c.font = `500 26px ${UI}`; c.fillStyle = sub; c.fillText('CodeDaw', 72, 92);
  return cv.toDataURL('image/jpeg', .92);
}
function stopPv() { if (pvSrc) { try { pvSrc.stop(); } catch (e) {} pvSrc = null; } if (pvChain) { pvChain.out.disconnect(); pvChain = null; } $('pv').textContent = 'Escuchar'; }
const fileBase = () => (T.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w\s-]/g, '').trim() || 'cancion');
function plainSave(name, b) { const u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
async function saveFile(name, blob, btn, busy) {
  const dl = await getDL();
  const old = btn.textContent; btn.disabled = true; btn.textContent = busy;
  try { const b = await blob(); if (dl) await dl.save({ filename: name, data: b }); else plainSave(name, b); say('Listo, se descargó'); }
  catch (e) { const c = e && e.code; say(c === 'declined' ? 'Cancelaste la descarga' : c === 'rate_limited' ? 'Espera un momento y vuelve a intentar' : 'No se pudo descargar' + (e && e.message ? ': ' + e.message : '')); }
  btn.textContent = old; btn.disabled = false;
}
function bindEx() {
  $('ex').addEventListener('click', openEx);
  $('revBtn').addEventListener('click', openEx);
  $('exX').addEventListener('click', closeEx);
  $('ov').addEventListener('click', e => { if (e.target.id === 'ov') closeEx(); });
  $('len').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; exWhich = b.dataset.b; $('len').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); renderEx(); });
  $('sim').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setSim(b.dataset.s); });
  $('devs').addEventListener('click', e => { const b = e.target.closest('[data-sim]'); if (!b) return; setSim(b.dataset.sim); if (!pvSrc) playPv(); });
  $('pv').addEventListener('click', () => { if (pvSrc) stopPv(); else playPv(); });
  const reM = () => { if (!exDry) return; T.master = Object.assign({}, T.master); touch(); pushHist('master'); syncMaster(); renderSide(); renderMx(); stopPv(); masterIt(++exJob); };
  $('xChar').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; T.master.char = b.dataset.c; if (eng) eng.loud = null; reM(); });
  let amtT = 0;
  $('xAmt').addEventListener('input', e => { T.master.amt = +e.target.value; e.target.style.setProperty('--p', T.master.amt / 100); $('xAmtO').textContent = T.master.amt; clearTimeout(amtT); amtT = setTimeout(reM, 350); });
  $('xOn').addEventListener('change', e => { T.master.on = e.target.checked; reM(); });
  $('dl').addEventListener('click', () => exRes && saveFile(fileBase() + '.mp3', async () => toMp3(await bufPermitido()), $('dl'), 'Codificando…'));
  $('dlW').addEventListener('click', async () => { if (!exRes) return; if (await getDL()) saveFile(fileBase() + ' WAV.zip', async () => zip(fileBase() + '.wav', wav(await bufPermitido())), $('dlW'), 'Preparando…'); else saveFile(fileBase() + '.wav', async () => new Blob([wav(await bufPermitido())], { type: 'audio/wav' }), $('dlW'), 'Preparando…'); });
}
// ---------- Club de lavidadeuncreativo: la versión gratis exporta los primeros 30 s (con salida suave);
// con cuenta (3 al mes) o con Backstage, la canción completa. El servidor decide y lo cuenta (assets/club.js). ----------
async function bufPermitido() {
  const p = window.Club ? await window.Club.permiso('codedaw') : { completo: true };
  if (p.completo) {
    if (p.restantes !== undefined) setTimeout(() => say(p.restantes === 1 ? 'Te queda 1 descarga completa este mes' : `Te quedan ${p.restantes} descargas completas este mes`), 1800);
    return exRes.buf;
  }
  setTimeout(() => say('Se bajaron los primeros 30 s. Entra gratis en lavidadeuncreativo.com/backstage para bajarla completa'), 1800);
  const src = exRes.buf, sr = src.sampleRate, n = Math.min(src.length, Math.floor(30 * sr)), fade = Math.floor(2 * sr);
  const out = new AudioBuffer({ length: n, numberOfChannels: src.numberOfChannels, sampleRate: sr });
  for (let ch = 0; ch < src.numberOfChannels; ch++) {
    const a = src.getChannelData(ch).subarray(0, n), b = new Float32Array(a);
    for (let i = Math.max(0, n - fade); i < n; i++) b[i] *= (n - i) / fade;
    out.copyToChannel(b, ch);
  }
  return out;
}
let lameP = null;
function loadLame() {
  if (window.lamejs) return Promise.resolve();
  const add = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  if (!lameP) lameP = add('https://cdn.jsdelivr.net/npm/lamejs@1.2.1/lame.min.js').catch(() => add('https://cdnjs.cloudflare.com/ajax/libs/lamejs/1.2.1/lame.min.js')).catch(() => { lameP = null; throw new Error('no cargó el codificador MP3'); });
  return lameP;
}
async function toMp3(buf) {
  await loadLame();
  const enc = new window.lamejs.Mp3Encoder(2, buf.sampleRate, 320), l = buf.getChannelData(0), r = buf.getChannelData(1), n = buf.length, B = 1152, parts = [];
  const L16 = new Int16Array(B), R16 = new Int16Array(B);
  for (let i = 0; i < n; i += B) {
    const m = Math.min(B, n - i);
    for (let k = 0; k < m; k++) { L16[k] = clamp(l[i + k], -1, 1) * 32767; R16[k] = clamp(r[i + k], -1, 1) * 32767; }
    const o = enc.encodeBuffer(m === B ? L16 : L16.subarray(0, m), m === B ? R16 : R16.subarray(0, m));
    if (o.length) parts.push(new Uint8Array(o));
    if ((i / B) % 300 === 0) await new Promise(res => setTimeout(res, 0));
  }
  const f = enc.flush(); if (f.length) parts.push(new Uint8Array(f));
  return new Blob(parts, { type: 'audio/mpeg' });
}
function wav(buf) {
  const n = buf.length, ch = 2, sr = buf.sampleRate, out = new DataView(new ArrayBuffer(44 + n * ch * 2)), l = buf.getChannelData(0), r = buf.getChannelData(1);
  const w = (o, s) => { for (let i = 0; i < s.length; i++) out.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); out.setUint32(4, 36 + n * ch * 2, true); w(8, 'WAVE'); w(12, 'fmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, ch, true);
  out.setUint32(24, sr, true); out.setUint32(28, sr * ch * 2, true); out.setUint16(32, ch * 2, true); out.setUint16(34, 16, true); w(36, 'data'); out.setUint32(40, n * ch * 2, true);
  let o = 44; for (let i = 0; i < n; i++) { out.setInt16(o, clamp(l[i], -1, 1) * 32767, true); out.setInt16(o + 2, clamp(r[i], -1, 1) * 32767, true); o += 4; }
  return new Uint8Array(out.buffer);
}
let CRC = null;
function crc32(d) { if (!CRC) { CRC = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRC[i] = c >>> 0; } } let c = 0xFFFFFFFF; for (let i = 0; i < d.length; i++) c = CRC[(c ^ d[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function zip(name, data) {
  const nm = new TextEncoder().encode(name), crc = crc32(data), sz = data.length;
  const lh = new DataView(new ArrayBuffer(30)); lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint32(14, crc, true); lh.setUint32(18, sz, true); lh.setUint32(22, sz, true); lh.setUint16(26, nm.length, true);
  const cd = new DataView(new ArrayBuffer(46)); cd.setUint32(0, 0x02014b50, true); cd.setUint16(4, 20, true); cd.setUint16(6, 20, true); cd.setUint16(8, 0x0800, true); cd.setUint32(16, crc, true); cd.setUint32(20, sz, true); cd.setUint32(24, sz, true); cd.setUint16(28, nm.length, true);
  const off = 30 + nm.length + sz, cdl = 46 + nm.length;
  const end = new DataView(new ArrayBuffer(22)); end.setUint32(0, 0x06054b50, true); end.setUint16(8, 1, true); end.setUint16(10, 1, true); end.setUint32(12, cdl, true); end.setUint32(16, off, true);
  return new Blob([lh.buffer, nm, data, cd.buffer, nm, end.buffer], { type: 'application/zip' });
}

// ---------- recorrido guiado ----------
const TOUR = [
  [null, 'Bienvenido a CodeDaw', 'Aquí haces canciones completas en el navegador, todo en una sola pantalla. Te enseño lo básico en un minuto; puedes salir cuando quieras.'],
  ['.ideas', 'Empieza con una idea o desde cero', 'Cada idea arma algo que ya suena: hipnótico, reggaetón alternativo, boom bap o house melódico. Luego cambias todo a tu gusto.'],
  ['#roots', 'Elige tu tonalidad', 'La tónica y la escala deciden cómo suenan el bajo, los acordes y las melodías. Si las cambias, todo se transpone solo.'],
  ['#arr', 'Tu canción, completa', 'Arriba ves la forma de tu canción: tócala para escuchar desde ese punto. Cada fila es un elemento y cada columna una parte; toca los bloques para decidir qué suena dónde.'],
  ['#ed', 'Edita lo que tocaste', 'Toca el nombre de un sonido y aquí abajo cambias cómo suena, su ritmo, sus notas, un efecto y su volumen.'],
  ['#addBtn', 'Agrega más sonidos', 'Se abre una lista con lo que hace cada uno: piano, guitarras, sax, cuerdas y coro reales, batería, percusión latina, bajos o tu voz.'],
  ['#play', 'Escucha', 'Reproduce desde el principio, desde la parte seleccionada o desde donde tocaste la forma. También con la barra espaciadora.'],
  ['#revBtn', 'Revisa tu master', 'Te dice cómo va a sonar en celular, laptop, audífonos, bocina, carro y club, y te deja escucharlo así antes de publicar.'],
  ['#ex', 'Exporta', 'Descarga tu canción masterizada en MP3 para compartir o en WAV para subirla a plataformas con tu distribuidora.']
];
let tourI = -1, tourBusy = 0, tourTok = 0;
// Un paso visible: el primero (bienvenida) va al centro, sin objetivo. Los que no se ven en esta pantalla se saltan
// en la dirección en la que vas, así "Atrás" nunca te regresa hacia adelante.
function tourTgt(i) { const st = TOUR[i]; if (!st || !st[0]) return null; const t = document.querySelector(st[0]); return t && t.offsetParent && t.getBoundingClientRect().width > 0 ? t : false; }
function tourOpen(i, dir) {
  dir = dir || 1;
  while (i >= 0 && i < TOUR.length && tourTgt(i) === false) i += dir;
  if (i < 0) i = 0;
  if (i >= TOUR.length) { tourClose(true); return; }
  const primera = tourI < 0, tok = ++tourTok, tv = $('tour'), card = $('tCard'), hole = $('tHole'), tgt = tourTgt(i), st = TOUR[i];
  tourI = i; tourBusy = performance.now() + 450;
  tv.hidden = false; tv.classList.toggle('sin', !tgt);
  card.classList.add('fuera');
  if (primera) { tv.classList.add('nuevo'); hole.style.cssText = ''; card.style.cssText = ''; }
  const poner = () => {
    if (tok !== tourTok || tourI < 0) return;
    $('tT').textContent = st[1]; $('tP').textContent = st[2]; $('tN').textContent = `${i + 1} de ${TOUR.length}`;
    $('tBack').disabled = i === 0; $('tNext').textContent = i === TOUR.length - 1 ? 'Listo' : 'Siguiente';
    tourPlace(tgt);
    requestAnimationFrame(() => { if (tok !== tourTok) return; tv.classList.remove('nuevo'); card.classList.remove('fuera'); $('tNext').focus({ preventScroll: true }); });
  };
  if (!tgt) { setTimeout(poner, primera ? 0 : 180); return; }
  const r = tgt.getBoundingClientRect(), dentro = r.top >= 70 && r.bottom <= innerHeight - 40;
  if (!dentro) tgt.scrollIntoView({ block: 'center', behavior: still.matches ? 'auto' : 'smooth' });
  // Espera a que el scroll termine (la posición deja de moverse) antes de mostrar la tarjeta.
  let last = null, quietos = 0, t0 = performance.now();
  (function esperar() {
    if (tok !== tourTok) return;
    const y = tgt.getBoundingClientRect().top;
    quietos = last !== null && Math.abs(y - last) < .5 ? quietos + 1 : 0; last = y;
    if (quietos >= 3 || performance.now() - t0 > 900) poner(); else requestAnimationFrame(esperar);
  })();
}
function tourPlace(tgt) {
  if (tourI < 0) return;
  const hole = $('tHole'), card = $('tCard'), cw = Math.min(360, innerWidth - 24);
  card.style.width = cw + 'px';
  const ch = card.offsetHeight || 180;
  if (!tgt) {
    Object.assign(hole.style, { left: innerWidth / 2 + 'px', top: innerHeight / 2 + 'px', width: '0px', height: '0px' });
    Object.assign(card.style, { left: (innerWidth - cw) / 2 + 'px', top: Math.max(12, (innerHeight - ch) / 2) + 'px' });
    return;
  }
  const r = tgt.getBoundingClientRect(), pad = 8, h = Math.min(r.height, innerHeight * .6);
  Object.assign(hole.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + pad * 2 + 'px', height: h + pad * 2 + 'px' });
  const below = r.top + h + pad + 14;
  let top = below + ch < innerHeight - 12 ? below : r.top - pad - 14 - ch;
  if (top < 12) top = Math.max(12, innerHeight - ch - 12); // ni arriba ni abajo: hasta abajo, sin tapar la orilla
  const left = innerWidth < 600 ? (innerWidth - cw) / 2 : clamp(r.left, 12, innerWidth - cw - 12);
  Object.assign(card.style, { left: left + 'px', top: top + 'px' });
}
function tourClose(done) { tourI = -1; tourTok++; $('tour').hidden = true; $('tour').classList.remove('sin', 'nuevo'); if (done) lsSet(TOURK, true); }
function tourStep(d) {
  if (tourI < 0 || performance.now() < tourBusy) return; // evita que un doble clic o una tecla se salte un paso
  if (d > 0 && tourI >= TOUR.length - 1) { tourClose(true); say('Listo. Puedes ver el recorrido otra vez desde arriba.'); return; }
  if (d < 0 && tourI === 0) return;
  tourOpen(tourI + d, d);
}
function bindTour() {
  $('tNext').addEventListener('click', () => tourStep(1));
  $('tBack').addEventListener('click', () => tourStep(-1));
  $('tSkip').addEventListener('click', () => tourClose(true));
  $('tourBtn').addEventListener('click', () => { if (mode === 'code') closeCode(); tourOpen(0); });
  let raf = 0;
  const re = () => { if (tourI < 0 || raf) return; raf = requestAnimationFrame(() => { raf = 0; if (tourI >= 0 && !$('tCard').classList.contains('fuera')) tourPlace(tourTgt(tourI) || null); }); };
  addEventListener('resize', re); addEventListener('scroll', re, { passive: true });
}

// ---------- guardar en la cuenta ----------
const DB = { db: null, uid: null, ok: false, timers: new Map(), busy: new Set(), again: new Set() };
const ser = t => JSON.parse(JSON.stringify(t, (k, v) => (k === 'dirty' || k === 'synced' || k[0] === '_') ? undefined : v));
function saveStatus() { $('saveSt').textContent = DB.ok ? 'Tus canciones se guardan en tu cuenta' : 'Tus canciones se guardan en este navegador'; }
function queueWrite(t) { if (!DB.ok || !t.dirty) return; clearTimeout(DB.timers.get(t.id)); DB.timers.set(t.id, setTimeout(() => doWrite(t), 1200)); }
async function doWrite(t) {
  if (!DB.ok) return;
  if (DB.busy.has(t.id)) { DB.again.add(t.id); return; }
  DB.busy.add(t.id); const stamp = t.t;
  try { await DB.db.doc(`data/users/${DB.uid}/${t.id}`).set(ser(t)); if (t.t === stamp) { t.dirty = false; t.synced = true; saveLocal(); } } catch (e) { console.warn('no se guardó en la cuenta', e); }
  DB.busy.delete(t.id); if (DB.again.delete(t.id)) doWrite(t);
}
async function deleteRemote(t) { if (!DB.ok || !t.synced) return; try { await DB.db.doc(`data/users/${DB.uid}/${t.id}`).delete(); } catch (e) {} }
function mergeRemote(list) {
  let cur = false, changed = false;
  const byId = new Map(store.tracks.map(t => [t.id, t])), seen = new Set();
  for (const r0 of list) {
    if (!r0 || !r0.id) continue;
    seen.add(r0.id);
    const r = fixTrack(Object.assign({}, r0)), l = byId.get(r0.id);
    if (!l) { store.tracks.push(Object.assign(r, { dirty: !r0.v, synced: true })); changed = true; }
    else if ((r0.t || 0) > l.t) { Object.assign(l, r, { dirty: !r0.v, synced: true }); changed = true; if (l === T) cur = true; }
    else l.synced = true;
  }
  for (const l of store.tracks.slice()) {
    if (seen.has(l.id)) { if (l.dirty) queueWrite(l); continue; }
    if (l.synced && !l.dirty) { store.tracks = store.tracks.filter(x => x !== l); changed = true; if (l === T) cur = true; }
    else if (l.dirty) queueWrite(l);
  }
  if (!store.tracks.length) store.tracks.push(newTrack('Mi primera canción'));
  if (changed) { saveLocal(); if (cur || !store.tracks.includes(T)) setTrack(store.tracks.includes(T) ? T : store.tracks[0]); else renderTrSel(); }
}
async function initDB() {
  try {
    if (!window.claude || !window.claude.use) return;
    const db = await window.claude.use('db'), user = await window.claude.use('user');
    if (!db || !user) return;
    const id = await user.id(); if (!id) return;
    DB.db = db; DB.uid = id; DB.ok = true; saveStatus();
    db.collection(`data/users/${id}`).onSnapshot(snap => { if (!snap || (snap.metadata && snap.metadata.fromCache)) return; mergeRemote(snap.docs.map(d => { try { return d.data(); } catch (e) { return null; } })); }, () => {});
    for (const t of store.tracks) if (t.dirty) queueWrite(t);
  } catch (e) { console.warn(e); }
}

// ---------- tema, atajos y arranque ----------
const isDark = () => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : darkQ.matches; };
function applyTheme(t) {
  if (t) document.documentElement.dataset.theme = t;
  const b = $('theme'), d = isDark(); b.setAttribute('aria-checked', d); b.title = b.ariaLabel = d ? 'Modo claro' : 'Modo oscuro';
  requestAnimationFrame(() => { if (window.SBD) window.SBD.setInk(getComputedStyle(document.body).color); drawDial(); drawPads(lastBar < 0 ? 0 : lastBar); drawOvw(); drawMeters(); document.querySelectorAll('.wave canvas').forEach(cv => drawWave(cv, curEl())); });
}
function dotHoles() {
  const top = document.querySelector('.top'); if (!top || !window.SBD) return;
  const R0 = top.getBoundingClientRect(); if (!R0.width) return;
  window.SBD.setHoles(['.tl', '.tc', '.tr2'].map(q => { const r = document.querySelector(q).getBoundingClientRect(); return { x: (r.left + r.width / 2 - R0.left) / R0.width, y: (r.top + r.height / 2 - R0.top) / R0.height, rx: (r.width / 2 + 18) / R0.width, ry: (r.height / 2 + 14) / R0.height }; }));
}
function snap() { try { window.claude && window.claude.hot && window.claude.hot.snapshot && window.claude.hot.snapshot(() => ({ mode })); } catch (e) {} }
function bindKeys() {
  document.addEventListener('keydown', e => {
    const mod = e.metaKey || e.ctrlKey, inField = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type !== 'range';
    if ($('hola').classList.contains('on')) { if (e.key === 'Escape') { e.preventDefault(); $('hola').click(); } return; }
    if (e.key === 'Escape') { if (tourI >= 0) { tourClose(true); return; } if ($('ov').classList.contains('on')) { closeEx(); return; } if (mode === 'code') { closeCode(); return; } if ($('addOv').classList.contains('on')) { closeAdd(); return; } }
    if (tourI >= 0 && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); tourStep(e.key === 'ArrowRight' ? 1 : -1); return; }
    if (tourI >= 0) return; // mientras está el recorrido, las teclas no tocan el estudio
    if (inField) return;
    if (e.code === 'Space' && !mod) { e.preventDefault(); toggle(); return; }
    if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
    if (mod && e.key.toLowerCase() === 'e') { e.preventDefault(); TLOPS.split(); }
    if (mod && e.key.toLowerCase() === 'd') { e.preventDefault(); TLOPS.dup(); }
    if (!mod && (e.key === 'Delete' || e.key === 'Backspace') && SELB) { e.preventDefault(); TLOPS.del(); }
    if (mod && e.key.toLowerCase() === 'c' && SEL.length && !String(window.getSelection())) { e.preventDefault(); TLOPS.copy(); }
    if (mod && e.key.toLowerCase() === 'v' && CLIPB) { e.preventDefault(); TLOPS.paste(); }
    if (mod && e.key.toLowerCase() === 'a' && T.els.length) { e.preventDefault(); TLOPS.all(); }
    if (e.key === 'Escape' && SEL.length) setSel([]);
  });
}
function start0(data) {
  data = data || {};
  const th = lsGet(TMK, null); applyTheme(th || undefined);
  buildSide(); bindArr(); bindAdd(); bindEd(); bindSide(); bindDial(); bindTracks(); bindEx(); bindKeys(); bindTour(); bindHola(); bindClips(); bindLanes(); bindVista();
  $('play').addEventListener('click', toggle);
  $('undo').addEventListener('click', undo); $('redo').addEventListener('click', redo);
  $('more').addEventListener('click', e => { if (e.target.closest('.menu button') && e.target.id !== 'del') $('more').open = false; });
  document.addEventListener('click', e => { if (!e.target.closest('#more')) $('more').open = false; });
  $('codeBtn').addEventListener('click', openCode); $('codeX').addEventListener('click', closeCode); $('codeOv').addEventListener('click', e => { if (e.target.id === 'codeOv') closeCode(); });
  $('copy').addEventListener('click', () => { if (navigator.clipboard) navigator.clipboard.writeText(CODE).then(() => say('Código copiado'), () => say('No se pudo copiar')); });
  $('theme').addEventListener('click', () => { const t = isDark() ? 'light' : 'dark'; applyTheme(t); lsSet(TMK, t); });
  darkQ.addEventListener('change', () => applyTheme());
  new MutationObserver(() => applyTheme()).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  new ResizeObserver(() => { dotHoles(); drawDial(); drawPads(lastBar < 0 ? 0 : lastBar); layoutArr(); drawMeters(); }).observe($('app'));
  if (window.SBD) { window.SBD.init($('dots'), () => eng ? eng.ana : null); dotHoles(); }
  cur = T.els[0] ? T.els[0].id : null; loadAudios(T); preloadInst(T); run(); renderAll(); if (data.mode === 'code') openCode(); saveStatus();
  booted = true; leave();
  initDB(); getDL(); getAssets();
}
const pl = $('pl');
let booted = false, counted = false;
setTimeout(() => { counted = true; leave(); }, still.matches ? 0 : 900);
function leave() {
  if (!counted || !booted || !pl.isConnected || pl.classList.contains('out')) return;
  pl.classList.add('out'); document.body.classList.add('ready'); setTimeout(() => pl.remove(), 700);
  requestAnimationFrame(() => { drawDial(); applyTheme(); });
  setTimeout(holaOpen, still.matches ? 0 : 450);
}
function tourAuto() {
  if (!lsGet(TOURK, false)) setTimeout(() => { if (tourI < 0 && document.visibilityState === 'visible' && !$('addOv').classList.contains('on') && !$('hola').classList.contains('on')) requestAnimationFrame(() => requestAnimationFrame(() => tourOpen(0))); }, still.matches ? 200 : 600);
}
// ---------- vista: completa (todo se ve, la página baja) o fija (el estudio llena la pantalla) y paneles plegables ----------
function bindVista() {
  const VK = 'codedaw-vista', PK = 'codedaw-plegados', b = $('vista');
  const poner = v => { document.body.classList.toggle('fija', v === 'fija'); b.textContent = v === 'fija' ? 'Vista: fija' : 'Vista: completa'; requestAnimationFrame(() => { layoutArr(); drawDial(); }); };
  poner(lsGet(VK, 'completa'));
  b.addEventListener('click', () => { const v = document.body.classList.contains('fija') ? 'completa' : 'fija'; lsSet(VK, v); poner(v); say(v === 'fija' ? 'Vista fija: el estudio llena la pantalla y cada panel baja por su cuenta' : 'Vista completa: todo se ve y la página baja'); });
  const secs = [...document.querySelectorAll('.side>section')], pl = lsGet(PK, []);
  secs.forEach((sc, i) => {
    const h = sc.querySelector('h2'); if (!h) return;
    h.setAttribute('role', 'button'); h.tabIndex = 0;
    const set = on => { sc.classList.toggle('plegada', on); h.setAttribute('aria-expanded', String(!on)); };
    set(Array.isArray(pl) && pl.includes(i));
    const tog = () => { set(!sc.classList.contains('plegada')); lsSet(PK, secs.map((x, j) => x.classList.contains('plegada') ? j : -1).filter(j => j >= 0)); if (!sc.classList.contains('plegada')) requestAnimationFrame(drawDial); };
    h.addEventListener('click', tog); h.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tog(); } });
  });
}
// ---------- bienvenida: te saluda y te pregunta si sigues con una canción o empiezas otra ----------
const vacia = t => !t.els.length && !t.named;
function hace(ms) {
  const m = Math.round((Date.now() - ms) / 60000);
  try {
    const rt = new Intl.RelativeTimeFormat('es', { numeric: 'auto' });
    if (m < 1) return 'ahora';
    if (m < 60) return rt.format(-m, 'minute');
    if (m < 1440) return rt.format(-Math.round(m / 60), 'hour');
    return rt.format(-Math.round(m / 1440), 'day');
  } catch (e) { return ''; }
}
function holaOpen() {
  const ov = $('hola'); if (!ov || ov.classList.contains('on')) return;
  holaPaint();
  ov.classList.add('on');
  setTimeout(() => ($('holaSeguir').hidden ? $('holaNueva') : $('holaSeguir')).focus({ preventScroll: true }), 60);
}
function holaPaint() {
  const h = new Date().getHours(), saludo = h < 6 ? 'Buenas noches' : h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
  const llenas = store.tracks.filter(t => !vacia(t)).sort((a, b) => (b.t || 0) - (a.t || 0)), ult = llenas[0];
  $('holaK').textContent = saludo + (llenas.length ? '. Qué gusto verte de vuelta.' : '. Te doy la bienvenida a CodeDaw.');
  $('holaT').textContent = llenas.length ? '¿Qué hacemos hoy?' : '¿Hacemos tu primera canción?';
  $('holaS').textContent = llenas.length ? 'Sigue donde te quedaste o empieza algo nuevo. Tus canciones se guardan en este navegador.' : 'Empieza con una idea que ya suena o desde cero. Todo se guarda solo en este navegador.';
  const seguir = $('holaSeguir');
  seguir.hidden = !ult; if (ult) { seguir.textContent = `Seguir con ${ult.name}`; seguir.dataset.id = ult.id; }
  $('holaNueva').textContent = llenas.length ? 'Crear una canción nueva' : 'Empezar mi canción';
  $('holaNueva').className = 'pill' + (ult ? ' ghost' : '');
  const lista = llenas.slice(0, 12);
  $('holaLista').innerHTML = lista.length ? `<p class="lt">Tus canciones</p>` + lista.map(t => { const b = t.sections.reduce((a, x) => a + x.bars, 0); return `<div class="hit"><button type="button" data-id="${t.id}"><b>${esc(t.name)}</b><span>${mmss(b * 240 / t.bpm)} · ${esc(hace(t.t || t.c))}</span></button><button type="button" class="hdel" data-del="${t.id}" aria-label="Borrar ${esc(t.name)}">Borrar</button></div>`; }).join('') : '';
}
function holaBorrar(b) {
  const t = store.tracks.find(x => x.id === b.dataset.del); if (!t) return;
  if (!b.classList.contains('arm')) { $('holaLista').querySelectorAll('.hdel.arm').forEach(x => { x.classList.remove('arm'); x.textContent = 'Borrar'; }); b.classList.add('arm'); b.textContent = '¿Seguro? Toca otra vez'; setTimeout(() => { if (b.isConnected) { b.classList.remove('arm'); b.textContent = 'Borrar'; } }, 3500); return; }
  store.tracks = store.tracks.filter(x => x !== t); deleteRemote(t);
  if (!store.tracks.length) store.tracks.push(newTrack('Mi primera canción'));
  if (t === T) setTrack(store.tracks.slice().sort((a, c) => (c.t || 0) - (a.t || 0))[0]);
  saveLocal(); renderTrSel(); holaPaint(); say(`Borraste ${t.name}`);
}
function holaClose() {
  const ov = $('hola'); if (!ov.classList.contains('on')) return;
  ov.classList.add('closing'); setTimeout(() => { ov.classList.remove('on', 'closing'); tourAuto(); }, still.matches ? 0 : 280);
}
function holaElegir(id) {
  if (id === 'nueva') {
    if (vacia(T)) { say('Tu canción nueva está lista'); }
    else { const libre = store.tracks.find(vacia); const t = libre || newTrack(`Canción ${store.tracks.length + 1}`); if (!libre) store.tracks.push(t); setTrack(t); say('Canción nueva, en blanco: empieza con una idea o agrega un sonido'); }
  } else {
    const t = store.tracks.find(x => x.id === id); if (t && t !== T) setTrack(t); if (t) say(`Abriste ${t.name}`);
  }
  holaClose();
}
function bindHola() {
  $('holaSeguir').addEventListener('click', e => holaElegir(e.currentTarget.dataset.id));
  $('holaNueva').addEventListener('click', () => holaElegir('nueva'));
  $('holaLista').addEventListener('click', e => { const d = e.target.closest('button[data-del]'); if (d) { holaBorrar(d); return; } const b = e.target.closest('button[data-id]'); if (b) holaElegir(b.dataset.id); });
  $('hola').addEventListener('click', e => { if (e.target.id === 'hola') holaElegir($('holaSeguir').hidden ? 'nueva' : $('holaSeguir').dataset.id); });
}
// ---------- Sampler (sampler.js): mete los cortes de una canción como clips en una pista nueva ----------
async function addSampler(buf, name, slices, bytes) {
  const el = newEl('audio', T), used = new Set(T.els.map(x => x.name));
  let nm = ('Sampler ' + (name || '')).trim().slice(0, 24), n = nm, i = 2; while (used.has(n)) n = `${nm.slice(0, 21)} ${i++}`; el.name = n;
  register(el, buf);
  const key = 'a' + uid('');
  await idbPut(key, { type: 'audio/wav', bytes });
  const cps = CPS(); let at = snapB(clipPos(), el); const start0 = at;
  change(() => {
    el.audio = { key, asset: null, name: 'Sampler · ' + (name || 'canción'), dur: buf.duration, type: 'audio/wav' };
    el.begin = 0; el.end = 1; el._load = 'ok'; el.smode = 'clips';
    el.clips = slices.map(s => { const c = { id: uid('c'), at, off: s.off, len: s.len, fi: .003, fo: .008, g: 1 }; at += s.len * cps; return c; });
    T.els.push(el); cur = el.id;
  }, null, () => { renderEls(); renderTL(); renderCode(); });
  setSel(el.clips.map(c => ({ el: el.id, id: c.id })));
  say(at > total() ? `Listo: ${slices.length} cortes desde el compás ${Math.floor(start0) + 1}. Algunos pasan del final; alarga la canción con + Parte` : `Listo: ${slices.length} cortes en la canción como clips. Muévelos, cópialos o córtalos en la línea de tiempo`);
  const as = await getAssets();
  if (as) try { const r = await as.upload(new Blob([JSON.stringify({ v: 1, type: 'audio/wav', data: b64(bytes) })], { type: 'application/json' }), { type: 'application/json' }); el.audio.asset = r.id; touch(); } catch (e) { console.warn('no se subió el audio', e); }
}
window.CDW = { ctx: () => ensureAudio(), addSampler };
const hot = window.claude && window.claude.hot;
if (hot && hot.ready) hot.ready(start0); else start0(hot && hot.data ? hot.data : {});
}
