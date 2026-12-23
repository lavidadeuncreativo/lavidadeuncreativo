// Sintétiko Beats · motor de patrones
// Mini-notación y funciones encadenables inspiradas en Strudel / TidalCycles.
// No toca el DOM ni el audio: solo convierte código en eventos en el tiempo.
(function (G) {
'use strict';
const EPS = 1e-7;
const frac = x => x - Math.floor(x);
const rnd = x => { const s = Math.sin(x * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };

// Un patrón es una función q(b, e) que regresa los eventos {b, e, v, l} cuyo
// tiempo completo [b, e) toca el rango pedido. l = posiciones en el código (para resaltar).
class Pat { constructor(q) { this.q = q; } }
const P = f => new Pat(f);
const silence = P(() => []);
function cycles(b, e, fn) { for (let c = Math.floor(b); c < e - EPS; c++) fn(c); }

function pure(v, l) {
  l = l || [];
  return P((b, e) => { const o = []; cycles(b, e, c => { if (c + 1 > b + EPS) o.push({ b: c, e: c + 1, v, l }); }); return o; });
}
function stack(...ps) { return P((b, e) => { const o = []; for (const p of ps) for (const ev of p.q(b, e)) o.push(ev); return o; }); }

function timecat(items) {
  items = items.filter(x => x.w > 0);
  if (!items.length) return silence;
  if (items.length === 1) return items[0].p;
  const W = items.reduce((a, x) => a + x.w, 0), sl = [];
  let o = 0;
  for (const it of items) { sl.push({ s: o / W, e: (o + it.w) / W, p: it.p }); o += it.w; }
  return P((b, e) => {
    const out = [];
    cycles(b, e, c => {
      for (const z of sl) {
        const s = c + z.s, en = c + z.e, ib = Math.max(b, s), ie = Math.min(e, en);
        if (ie - ib <= EPS) continue;
        const sc = en - s;
        for (const ev of z.p.q(c + (ib - s) / sc, c + (ie - s) / sc))
          out.push({ b: s + (ev.b - c) * sc, e: s + (ev.e - c) * sc, v: ev.v, l: ev.l });
      }
    });
    return out;
  });
}
function slowcat(ps) {
  if (!ps.length) return silence;
  if (ps.length === 1) return ps[0];
  const n = ps.length;
  return P((b, e) => {
    const out = [];
    cycles(b, e, c => {
      const i = ((c % n) + n) % n, sh = Math.floor(c / n) - c, ib = Math.max(b, c), ie = Math.min(e, c + 1);
      if (ie - ib <= EPS) return;
      for (const ev of ps[i].q(ib + sh, ie + sh)) out.push({ b: ev.b - sh, e: ev.e - sh, v: ev.v, l: ev.l });
    });
    return out;
  });
}
function sampleAt(p, t) {
  const evs = p.q(t, t + 1e-6);
  for (const ev of evs) if (ev.b <= t + EPS && ev.e > t + EPS) return ev;
  return evs[0] || null;
}
function bjork(k, n, r) {
  k = Math.max(0, Math.min(n, Math.round(k))); n = Math.max(1, Math.round(n));
  const bits = [];
  for (let i = 0; i < n; i++) bits.push(((i * k) % n) < k);
  r = ((Math.round(r || 0) % n) + n) % n;
  return bits.slice(r).concat(bits.slice(0, r));
}
const euclid = (p, k, n, r) => timecat(bjork(k, n, r).map(on => ({ w: 1, p: on ? p : silence })));

// ---------- mini-notación ----------
const isW = c => /[A-Za-z0-9#.\-^'_:]/.test(c);
function mini(src, base) {
  src = String(src);
  if (base == null) base = -1;
  let i = 0;
  const L = src.length;
  const bad = m => new Error(`${m} en "${src}"`);
  const ws = () => { while (i < L && /\s/.test(src[i])) i++; };
  const num = () => {
    ws(); const j = i;
    while (i < L && /[0-9.\-]/.test(src[i])) i++;
    const v = parseFloat(src.slice(j, i));
    if (isNaN(v)) throw bad('Esperaba un número');
    return v;
  };
  const expect = ch => { ws(); if (src[i] !== ch) throw bad(`Falta "${ch}"`); i++; };
  function seqs(close) {
    const all = []; let cur = [];
    for (;;) {
      ws();
      if (i >= L) { if (close) throw bad(`Falta cerrar con "${close}"`); break; }
      const c = src[i], nx = src[i + 1] || ' ';
      if (c === close) { i++; break; }
      if (c === ']' || c === '>' || c === ')') throw bad(`Sobra "${c}"`);
      if (c === ',') { i++; all.push(cur); cur = []; continue; }
      if (c === '.' && !/[0-9]/.test(nx)) { i++; continue; }
      if (c === '_' && !isW(nx)) { i++; if (cur.length) cur[cur.length - 1].w += 1; continue; }
      if (c === '!' && !/[0-9]/.test(nx)) { i++; if (cur.length) cur.push(Object.assign({}, cur[cur.length - 1])); continue; }
      const t = term();
      for (let k = 0; k < t.rep; k++) cur.push({ p: t.p, w: t.w });
    }
    all.push(cur);
    return all;
  }
  const seqPat = sq => timecat(sq.map(x => ({ w: x.w, p: x.p })));
  function term() {
    let p, w = 1, rep = 1;
    const c = src[i], nx = src[i + 1] || ' ';
    if (c === '[') { i++; p = stack(...seqs(']').map(seqPat)); }
    else if (c === '<') { i++; p = stack(...seqs('>').map(sq => slowcat(sq.map(x => x.p)))); }
    else if (c === '~' || (c === '-' && !/[0-9.]/.test(nx))) { i++; p = silence; }
    else if (isW(c)) { const j = i; while (i < L && isW(src[i])) i++; p = pure(src.slice(j, i), base >= 0 ? [base + j] : []); }
    else throw bad(`No entiendo "${c}"`);
    for (;;) {
      const d = src[i];
      if (d === '*') { i++; p = fast(p, num()); }
      else if (d === '/') { i++; p = fast(p, 1 / num()); }
      else if (d === '@') { i++; w = num(); }
      else if (d === '!' && /[0-9]/.test(src[i + 1] || '')) { i++; rep = Math.max(1, Math.round(num())); }
      else if (d === '?') { i++; let a = .5; if (/[0-9.]/.test(src[i] || '')) a = num(); const sd = i; p = p.degradeBy(a, sd); }
      else if (d === '(') { i++; const k = num(); expect(','); const n = num(); ws(); let r = 0; if (src[i] === ',') { i++; r = num(); } expect(')'); p = euclid(p, k, n, r); }
      else break;
    }
    return { p, w, rep };
  }
  const r = seqs(null);
  return stack(...r.map(seqPat));
}
function fast(p, f) {
  if (!(f > 0)) return silence;
  if (f === 1) return p;
  return P((b, e) => p.q(b * f, e * f).map(ev => ({ b: ev.b / f, e: ev.e / f, v: ev.v, l: ev.l })));
}

// ---------- notas, acordes y escalas ----------
const PC = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
function noteNum(x) {
  if (typeof x === 'number') return x;
  const s = String(x).trim();
  if (/^-?\d+(\.\d+)?$/.test(s)) return parseFloat(s);
  const m = /^([a-gA-G])([#sb]*)(-?\d+)?$/.exec(s);
  if (!m) throw new Error(`"${s}" no es una nota (prueba c3, eb2 o f#4)`);
  let v = PC[m[1].toLowerCase()];
  for (const a of m[2]) v += a === 'b' ? -1 : 1;
  return v + 12 * ((m[3] != null ? +m[3] : 3) + 1);
}
const CH = {
  '': [0, 4, 7], M: [0, 4, 7], maj: [0, 4, 7], m: [0, 3, 7], min: [0, 3, 7], '-': [0, 3, 7],
  '5': [0, 7, 12], '6': [0, 4, 7, 9], m6: [0, 3, 7, 9], '69': [0, 4, 7, 9, 14],
  '7': [0, 4, 7, 10], maj7: [0, 4, 7, 11], M7: [0, 4, 7, 11], '^7': [0, 4, 7, 11], '^': [0, 4, 7, 11],
  m7: [0, 3, 7, 10], '-7': [0, 3, 7, 10], mmaj7: [0, 3, 7, 11], m7b5: [0, 3, 6, 10], 'ø': [0, 3, 6, 10],
  dim: [0, 3, 6], o: [0, 3, 6], dim7: [0, 3, 6, 9], o7: [0, 3, 6, 9], aug: [0, 4, 8], '+': [0, 4, 8],
  sus2: [0, 2, 7], sus4: [0, 5, 7], sus: [0, 5, 7], '7sus4': [0, 5, 7, 10],
  add9: [0, 4, 7, 14], madd9: [0, 3, 7, 14], '9': [0, 4, 7, 10, 14], m9: [0, 3, 7, 10, 14], maj9: [0, 4, 7, 11, 14], '^9': [0, 4, 7, 11, 14],
  '7b9': [0, 4, 7, 10, 13], '7#9': [0, 4, 7, 10, 15], '11': [0, 7, 10, 14, 17], m11: [0, 3, 7, 10, 14, 17], '13': [0, 4, 10, 14, 21], m13: [0, 3, 10, 14, 21]
};
function chordNotes(sym) {
  const s = String(sym).trim().split('/')[0];
  const m = /^([A-Ga-g])([#b]?)(.*)$/.exec(s);
  if (!m) throw new Error(`"${sym}" no es un acorde (prueba Am7, Fmaj9 o C)`);
  const ints = CH[m[3]];
  if (!ints) throw new Error(`No conozco el acorde "${sym}"`);
  let root = 48 + PC[m[1].toLowerCase()] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  if (root > 54) root -= 12;
  return ints.map(x => root + x);
}
const SC = {
  major: [0, 2, 4, 5, 7, 9, 11], ionian: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], aeolian: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10], phrygian: [0, 1, 3, 5, 7, 8, 10], lydian: [0, 2, 4, 6, 7, 9, 11], mixolydian: [0, 2, 4, 5, 7, 9, 10],
  locrian: [0, 1, 3, 5, 6, 8, 10], harmonicminor: [0, 2, 3, 5, 7, 8, 11], melodicminor: [0, 2, 3, 5, 7, 9, 11],
  phrygiandominant: [0, 1, 4, 5, 7, 8, 10], hijaz: [0, 1, 4, 5, 7, 8, 10], doubleharmonic: [0, 1, 4, 5, 7, 8, 11],
  minorpentatonic: [0, 3, 5, 7, 10], majorpentatonic: [0, 2, 4, 7, 9], pentatonic: [0, 2, 4, 7, 9], blues: [0, 3, 5, 6, 7, 10],
  chromatic: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
};
function scaleNote(deg, name) {
  const m = /^([A-Ga-g][#b]?)(-?\d+)?\s*:\s*(.+)$/.exec(String(name).trim());
  if (!m) throw new Error(`Escribe la escala así: "A:minor" o "D4:dorian" (recibí "${name}")`);
  const st = SC[m[3].toLowerCase().replace(/[\s_\-:]/g, '')];
  if (!st) throw new Error(`No conozco la escala "${m[3]}"`);
  const root = noteNum(m[1] + (m[2] != null ? m[2] : '3'));
  const d = Math.floor(deg), n = st.length, o = Math.floor(d / n), ix = ((d % n) + n) % n;
  return root + 12 * o + st[ix];
}

// ---------- valores y controles ----------
class MiniRef { constructor(s, o) { this.s = s; this.o = o; } }
function toPat(x) {
  if (x instanceof Pat) return x;
  if (x instanceof MiniRef) return mini(x.s, x.o);
  if (typeof x === 'string') return mini(x, -1);
  if (typeof x === 'number' || typeof x === 'boolean') return pure(x);
  if (Array.isArray(x)) return seq(...x);
  if (x == null) return silence;
  throw new Error('No entiendo el valor ' + String(x));
}
const num = x => typeof x === 'number' ? x : parseFloat(x instanceof MiniRef ? x.s : x);
const seq = (...xs) => timecat(xs.map(x => ({ w: 1, p: toPat(x) })));
const cat = (...xs) => slowcat(xs.map(toPat));
const sVal = t => { const [nm, ix] = String(t).split(':'); const v = { s: nm }; if (ix != null && ix !== '') v.n = +ix; return v; };
const nVal = t => { const v = typeof t === 'number' ? t : parseFloat(t); return isNaN(v) ? { note: noteNum(t) } : { n: v }; };
const STRK = new Set(['s', 'vowel', 'bank']);
function conv(k, v) {
  if (k === 'note') return noteNum(v);
  if (STRK.has(k)) return String(v);
  const n = typeof v === 'number' ? v : parseFloat(v);
  if (isNaN(n)) throw new Error(`.${k}() espera un número y recibió "${v}"`);
  return n;
}
const truthy = v => !(v === 0 || v === false || v === '0' || v === 'false' || v === 'f' || v === '~');
function addV(v, d) {
  if (typeof v === 'number') return v + d;
  if (!v || typeof v !== 'object') return v;
  const o = Object.assign({}, v);
  if (o.note != null) o.note += d;
  else if (o.chord) o.chord = o.chord.map(x => x + d);
  else if (o.n != null) o.n += d;
  return o;
}
let seedN = 0;
const CONTROLS = {
  s: 's', sound: 's', n: 'n', note: 'note', gain: 'gain', velocity: 'velocity', lpf: 'lpf', cutoff: 'lpf', lpq: 'lpq', resonance: 'lpq',
  hpf: 'hpf', pan: 'pan', room: 'room', delay: 'delay', shape: 'shape', distort: 'shape', crush: 'crush',
  attack: 'attack', att: 'attack', decay: 'decay', sustain: 'sustain', release: 'release', rel: 'release',
  legato: 'legato', clip: 'legato', vowel: 'vowel', bank: 'bank', lpenv: 'lpenv', speed: 'speed', begin: 'begin', end: 'end', cut: 'cut', ring: 'ring', duck: 'duck', glide: 'glide'
};
const M = {
  setc(key, x) {
    const cp = toPat(x), self = this;
    return P((b, e) => self.q(b, e).map(ev => {
      const h = sampleAt(cp, ev.b);
      if (!h) return ev;
      const v = Object.assign({}, typeof ev.v === 'object' && ev.v ? ev.v : {});
      if (key === 's') { const sv = sVal(h.v); v.s = sv.s; if (sv.n != null) v.n = sv.n; }
      else v[key] = conv(key, h.v);
      return { b: ev.b, e: ev.e, v, l: h.l && h.l.length ? ev.l.concat(h.l) : ev.l };
    }));
  },
  fast(x) { return fast(this, num(x)); },
  slow(x) { return fast(this, 1 / num(x)); },
  late(t) { t = num(t); const s = this; return P((b, e) => s.q(b - t, e - t).map(ev => ({ b: ev.b + t, e: ev.e + t, v: ev.v, l: ev.l }))); },
  early(t) { return this.late(-num(t)); },
  fmap(f) { const s = this; return P((b, e) => s.q(b, e).map(ev => ({ b: ev.b, e: ev.e, v: f(ev.v), l: ev.l }))); },
  filterE(f) { const s = this; return P((b, e) => s.q(b, e).filter(f)); },
  every(n, f) {
    n = Math.max(1, Math.round(num(n))); const s = this, fp = f(this);
    return P((b, e) => { const o = []; cycles(b, e, c => { const p = (((c % n) + n) % n) === 0 ? fp : s; o.push(...p.q(Math.max(b, c), Math.min(e, c + 1))); }); return o; });
  },
  firstOf(n, f) { return this.every(n, f); },
  lastOf(n, f) {
    n = Math.max(1, Math.round(num(n))); const s = this, fp = f(this);
    return P((b, e) => { const o = []; cycles(b, e, c => { const p = (((c % n) + n) % n) === n - 1 ? fp : s; o.push(...p.q(Math.max(b, c), Math.min(e, c + 1))); }); return o; });
  },
  sometimesBy(a, f) {
    a = num(a); const sd = ++seedN * 7.31, key = t => rnd(Math.floor(t * 8 + 1e-4) * .731 + sd);
    const s = this, fp = f(this);
    return P((b, e) => s.q(b, e).filter(ev => key(ev.b) >= a).concat(fp.q(b, e).filter(ev => key(ev.b) < a)));
  },
  sometimes(f) { return this.sometimesBy(.5, f); },
  often(f) { return this.sometimesBy(.75, f); },
  rarely(f) { return this.sometimesBy(.25, f); },
  almostNever(f) { return this.sometimesBy(.1, f); },
  almostAlways(f) { return this.sometimesBy(.9, f); },
  degradeBy(a, sd) { a = num(a); const z = sd != null ? sd : ++seedN; return this.filterE(ev => rnd(ev.b * 7.13 + z * .37) >= a); },
  degrade() { return this.degradeBy(.5); },
  struct(x) {
    const cp = toPat(x), s = this;
    return P((b, e) => {
      const o = [];
      for (const se of cp.q(b, e)) {
        if (!truthy(se.v)) continue;
        for (const h of s.q(se.b, se.b + 1e-6)) if (h.b <= se.b + EPS && h.e > se.b + EPS) o.push({ b: se.b, e: se.e, v: h.v, l: se.l.concat(h.l) });
      }
      return o;
    });
  },
  mask(x) { const cp = toPat(x); return this.filterE(ev => { const h = sampleAt(cp, ev.b); return h && truthy(h.v); }); },
  euclid(k, n, r) { return this.struct(euclid(pure('x'), num(k), num(n), num(r || 0))); },
  segment(n) {
    n = Math.max(1, Math.round(num(n))); const s = this;
    return P((b, e) => {
      const o = [];
      cycles(b, e, c => { for (let k = 0; k < n; k++) { const st = c + k / n, en = st + 1 / n; if (en > b + EPS && st < e - EPS) { const h = sampleAt(s, st); if (h) o.push({ b: st, e: en, v: h.v, l: h.l || [] }); } } });
      return o;
    });
  },
  range(a, b) { a = num(a); b = num(b); return this.fmap(v => typeof v === 'number' ? a + v * (b - a) : v); },
  ply(n) {
    n = Math.max(1, Math.round(num(n))); const s = this;
    return P((b, e) => { const o = []; for (const ev of s.q(b, e)) { const d = (ev.e - ev.b) / n; for (let k = 0; k < n; k++) { const st = ev.b + k * d; if (st + d > b + EPS && st < e - EPS) o.push({ b: st, e: st + d, v: ev.v, l: ev.l }); } } return o; });
  },
  rev() {
    const s = this;
    return P((b, e) => { const o = []; cycles(b, e, c => { const ib = Math.max(b, c), ie = Math.min(e, c + 1); for (const ev of s.q(2 * c + 1 - ie, 2 * c + 1 - ib)) o.push({ b: 2 * c + 1 - ev.e, e: 2 * c + 1 - ev.b, v: ev.v, l: ev.l }); }); return o; });
  },
  off(t, f) { return stack(this, f(this.late(t))); },
  jux(f) { return stack(this.setc('pan', 0), f(this).setc('pan', 1)); },
  swing(a) {
    a = num(a); if (!(a > 0)) return this;
    const s = this, d = a / 48;
    return P((b, e) => s.q(b - 0.03, e).map(ev => {
      const p = ev.b * 16, r = Math.round(p);
      if (Math.abs(p - r) < 1e-4 && ((r % 2) + 2) % 2 === 1) return { b: ev.b + d, e: ev.e + d, v: ev.v, l: ev.l };
      return ev;
    }).filter(ev => ev.e > b + EPS && ev.b < e - EPS));
  },
  add(x) {
    const cp = toPat(x), s = this;
    return P((b, e) => s.q(b, e).map(ev => { const h = sampleAt(cp, ev.b); if (!h) return ev; const d = typeof h.v === 'number' ? h.v : parseFloat(h.v); return isNaN(d) ? ev : { b: ev.b, e: ev.e, v: addV(ev.v, d), l: ev.l.concat(h.l) }; }));
  },
  sub(x) { return this.add(toPat(x).fmap(v => -(typeof v === 'number' ? v : parseFloat(v)))); },
  transpose(x) { return this.add(x); },
  octave(o) { return this.add(12 * num(o)); },
  scale(x) {
    const cp = toPat(x), s = this;
    return P((b, e) => s.q(b, e).map(ev => {
      const v = ev.v; if (!v || v.n == null) return ev;
      const h = sampleAt(cp, ev.b); if (!h) return ev;
      return { b: ev.b, e: ev.e, v: Object.assign({}, v, { note: scaleNote(v.n, h.v) }), l: ev.l };
    }));
  },
  root(o) { o = o == null ? 2 : num(o); return this.fmap(v => v && v.chord ? Object.assign({}, v, { chord: null, note: (v.chord[0] % 12) + 12 * (o + 1) }) : v); }
};
for (const k of ['pianoroll', '_pianoroll', 'punchcard', '_punchcard', 'scope', '_scope', 'spectrum', '_spectrum', 'color', 'log', 'orbit', 'voicing', 'analyze', 'mute']) M[k] = function () { return this; };
for (const [name, key] of Object.entries(CONTROLS)) M[name] = function (x) { return this.setc(key, x); };
Object.assign(Pat.prototype, M);

// señales continuas para modular (sine.range(200, 2000).slow(4))
const sig = f => P((b, e) => [{ b, e, v: f(b), l: [] }]);
const SIG = {
  sine: sig(t => .5 + .5 * Math.sin(2 * Math.PI * t)),
  cosine: sig(t => .5 + .5 * Math.cos(2 * Math.PI * t)),
  saw: sig(t => frac(t)),
  isaw: sig(t => 1 - frac(t)),
  tri: sig(t => 1 - Math.abs(2 * frac(t) - 1)),
  square: sig(t => frac(t) < .5 ? 0 : 1),
  rand: sig(t => rnd(t * 13.37)),
  perlin: sig(t => { const i = Math.floor(t), f = t - i, s = f * f * (3 - 2 * f); return rnd(i) * (1 - s) + rnd(i + 1) * s; })
};

const API = Object.assign({
  s: x => toPat(x).fmap(sVal), sound: x => toPat(x).fmap(sVal),
  note: x => toPat(x).fmap(t => ({ note: noteNum(t) })),
  n: x => toPat(x).fmap(nVal),
  chord: x => toPat(x).fmap(t => ({ chord: chordNotes(t) })),
  stack: (...x) => stack(...x.map(toPat)), seq, fastcat: seq, cat, slowcat: cat, silence,
  run: n => seq(...Array.from({ length: Math.max(1, Math.round(num(n))) }, (_, i) => i)),
  irand: n => SIG.rand.range(0, num(n)).fmap(Math.floor)
}, SIG);

// ---------- código → capas ----------
// Una capa empieza en una línea "nombre:" o "$:". Con "_" adelante queda silenciada.
const BLK = /^([ \t]*)(_?)(\$|[A-Za-z_][\w]*)[ \t]*:(?!:)/;
const RESERVED = new Set(['default', 'case', 'http', 'https']);
function splitBlocks(code) {
  const blocks = [];
  let pos = 0, inBT = false, inCm = false;
  for (const t of code.split('\n')) {
    if (!inBT && !inCm) {
      const m = BLK.exec(t);
      if (m && !RESERVED.has(m[3])) blocks.push({ name: m[3], muted: !!m[2], lineStart: pos, nameStart: pos + m[1].length, exprStart: pos + m[0].length });
    }
    for (let k = 0; k < t.length; k++) {
      const c = t[k];
      if (inCm) { if (c === '*' && t[k + 1] === '/') { inCm = false; k++; } continue; }
      if (inBT) { if (c === '`') inBT = false; continue; }
      if (c === '/' && t[k + 1] === '/') break;
      if (c === '/' && t[k + 1] === '*') { inCm = true; k++; continue; }
      if (c === '`') inBT = true;
      else if (c === '"' || c === "'") { const j = t.indexOf(c, k + 1); k = j < 0 ? t.length : j; }
    }
    pos += t.length + 1;
  }
  blocks.forEach((b, i) => { b.end = i + 1 < blocks.length ? blocks[i + 1].lineStart : code.length; });
  let anon = 0;
  for (const b of blocks) b.key = b.name === '$' ? '$' + (++anon) : b.name;
  return { preEnd: blocks.length ? blocks[0].lineStart : code.length, blocks };
}
// Cambia cada "texto" por __m(k) para saber de dónde viene cada nota y poder resaltarla.
function prep(text, base, lits) {
  let out = '', i = 0;
  const L = text.length;
  while (i < L) {
    const c = text[i];
    if (c === '/' && text[i + 1] === '/') { const j = text.indexOf('\n', i); const k = j < 0 ? L : j; out += text.slice(i, k); i = k; continue; }
    if (c === '/' && text[i + 1] === '*') { const j = text.indexOf('*/', i + 2); const k = j < 0 ? L : j + 2; out += text.slice(i, k); i = k; continue; }
    if (c === "'") { const j = text.indexOf("'", i + 1); const k = j < 0 ? L : j + 1; out += text.slice(i, k); i = k; continue; }
    if (c === '"' || c === '`') {
      const j = text.indexOf(c, i + 1);
      if (j < 0 || (c === '"' && text.slice(i + 1, j).includes('\n'))) { out += c; i++; continue; }
      lits.push(new MiniRef(text.slice(i + 1, j), base + i + 1));
      out += `__m(${lits.length - 1})`;
      i = j + 1; continue;
    }
    out += c; i++;
  }
  return out;
}
const GLOBALS = ['bpm', 'setcpm', 'setcps', 'swing', 'vinyl', 'hush'];
function evaluate(code) {
  const R = { bpm: null, swing: 0, vinyl: 0, lits: [] };
  const sp = splitBlocks(code);
  const pre = prep(code.slice(0, sp.preEnd), 0, R.lits);
  const bodies = sp.blocks.map((b, i) => {
    const js = prep(code.slice(b.exprStart, b.end), b.exprStart, R.lits).replace(/;(?=(?:\s|\/\/[^\n]*)*$)/g, '');
    return js.trim() && !/^\s*(\/\/[^\n]*\s*)*$/.test(js) ? `__blk(${i},()=>(\n${js}\n));` : '';
  });
  const names = [...new Set(Object.keys(API).concat(GLOBALS))];
  let fn;
  try { fn = new Function('__m', '__blk', ...names, `"use strict";\n${pre}\n;\n${bodies.join('\n')}`); }
  catch (e) { throw new Error('Revisa la sintaxis: ' + e.message); }
  seedN = 0;
  const blocks = sp.blocks.map(b => Object.assign({}, b, { pat: null, err: null }));
  const glob = {
    bpm: x => { R.bpm = num(x); }, setcpm: x => { R.bpm = num(x) * 4; }, setcps: x => { R.bpm = num(x) * 240; },
    swing: x => { R.swing = num(x); }, vinyl: x => { R.vinyl = x == null ? .4 : num(x); }, hush: () => { R.hush = true; }
  };
  fn(k => R.lits[k], (i, f) => {
    try { const p = f(); blocks[i].pat = p instanceof Pat ? p : toPat(p); }
    catch (e) { blocks[i].err = e.message; }
  }, ...names.map(n => glob[n] || API[n]));
  for (const b of blocks) {
    if (!b.pat) continue;
    try { b.pat.q(0, 4); } catch (e) { b.err = e.message; b.pat = null; }
  }
  if (R.bpm != null && !(R.bpm >= 20 && R.bpm <= 300)) throw new Error('bpm() va de 20 a 300');
  return { bpm: R.bpm, swing: Math.max(0, Math.min(1, R.swing || 0)), vinyl: Math.max(0, Math.min(1, R.vinyl || 0)), hush: !!R.hush, blocks, code };
}

G.SBE = { Pat, evaluate, mini, splitBlocks, sampleAt, noteNum, chordNotes, scaleNote, pure, stack, silence, EPS, frac, rnd };
})(typeof window !== 'undefined' ? window : globalThis);
