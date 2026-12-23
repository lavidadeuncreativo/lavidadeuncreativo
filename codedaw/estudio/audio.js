// Sintétiko Beats · sonido
// Batería y sintes hechos con Web Audio (sin samples), reverb, eco y un master automático.
// Todo recibe el contexto, así que sirve igual para tocar en vivo y para exportar.
(function (G) {
'use strict';
const mtof = n => 440 * Math.pow(2, (n - 69) / 12);
const dbg = d => Math.pow(10, d / 20);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const RES = new WeakMap();
const res = ctx => { let r = RES.get(ctx); if (!r) { r = {}; RES.set(ctx, r); } return r; };
const CURVES = new Map();
function curve(key, fn) {
  let c = CURVES.get(key);
  if (!c) { const n = 2048; c = new Float32Array(n); for (let i = 0; i < n; i++) c[i] = fn(i / (n - 1) * 2 - 1); CURVES.set(key, c); }
  return c;
}
function shaper(ctx, key, fn, os) { const w = ctx.createWaveShaper(); w.curve = curve(key, fn); w.oversample = os || 'none'; return w; }
function noiseBuf(ctx) {
  const r = res(ctx);
  if (!r.nb) { const n = ctx.sampleRate * 2, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; r.nb = b; }
  return r.nb;
}
const Gn = (ctx, v) => { const g = ctx.createGain(); g.gain.value = v == null ? 1 : v; return g; };
const bq = (ctx, type, f, Q) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; if (Q != null) b.Q.value = Q; return b; };
function osc(ctx, type, f, t, stop, det) { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (det) o.detune.value = det; o.start(t); o.stop(stop); return o; }
function noise(ctx, t, stop) { const s = ctx.createBufferSource(); s.buffer = noiseBuf(ctx); s.loop = true; s.start(t, Math.random() * 1.5); s.stop(stop); return s; }
// envolvente percusiva: sube en a y cae exponencialmente hasta end
function perc(g, t, a, peak, end) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0008, Math.max(t + a + .005, end)); }
function adsr(g, t, dur, a, d, s, r, peak) {
  a = Math.max(.002, a); const off = t + Math.max(dur, a + .003);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a);
  g.gain.setTargetAtTime(peak * s, t + a, Math.max(.004, d / 3));
  g.gain.setTargetAtTime(0, off, Math.max(.004, r / 4));
  return off + r * 1.4 + .03;
}
function vib(ctx, t, stop, rate, cents, delay, targets) {
  const l = osc(ctx, 'sine', rate, t, stop), g = Gn(ctx, 0);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(cents, t + delay + .25);
  l.connect(g); for (const o of targets) g.connect(o.detune);
}
const kitOf = c => { const b = String(c.bank || '').toLowerCase(); return /808/.test(b) ? '808' : /909|house/.test(b) ? '909' : /mpc|sp|boom|dust|lofi|vinyl/.test(b) ? 'dusty' : ''; };

// ---------- batería ----------
const KP = [
  { f0: 150, f1: 50, sw: .065, dec: .45, cl: .45, dr: .15, lp: 0 },
  { f0: 120, f1: 47, sw: .05, dec: .34, cl: .3, dr: .55, lp: 3200 },
  { f0: 95, f1: 45, sw: .1, dec: 1.05, cl: .12, dr: .25, lp: 0 },
  { f0: 112, f1: 42, sw: .12, dec: .6, cl: .2, dr: .3, lp: 1600 }
];
const SP = [
  { tf: 185, td: .12, tl: .5, nf: 1800, nq: .8, nd: .2, nl: .7, lp: 0 },
  { tf: 172, td: .09, tl: .45, nf: 1400, nq: .6, nd: .24, nl: .85, lp: 6000 },
  { tf: 240, td: .06, tl: .5, nf: 3000, nq: 1.1, nd: .11, nl: .75, lp: 0 },
  { tf: 200, td: .16, tl: .55, nf: 2600, nq: .7, nd: .18, nl: .55, lp: 0 }
];
const HF = [205.3, 304.4, 369.6, 522.7, 540, 800];
// sonido metálico (6 cuadradas desafinadas, como una 808) precalculado una vez por contexto
function metalBuf(ctx, mul) {
  const r = res(ctx); r.mb = r.mb || {};
  if (!r.mb[mul]) {
    const sr = ctx.sampleRate, n = sr * 2, b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0), w = HF.map(f => 2 * Math.PI * f * mul / sr);
    for (let i = 0; i < n; i++) { let v = 0; for (const k of w) v += Math.sin(k * i) >= 0 ? 1 : -1; d[i] = v * .16; }
    r.mb[mul] = b;
  }
  return r.mb[mul];
}
function tap(e, mul, t, stop, gn) { const ctx = e.ctx, s = ctx.createBufferSource(), g = Gn(ctx, gn || 10); s.buffer = metalBuf(ctx, mul || 1); s.loop = true; s.start(t, Math.random()); s.stop(stop); s.connect(g); return g; }
const pick = (c, def, map) => c.n != null ? Math.round(c.n) : (map[kitOf(c)] != null ? map[kitOf(c)] : def);

const DRUM = {
  bd(e, t, c, o) {
    const ctx = e.ctx, P = KP[((pick(c, 0, { '909': 0, dusty: 1, '808': 2 }) % 4) + 4) % 4];
    let f1 = P.f1, f0 = P.f0;
    if (c.note != null) { f1 = mtof(c.note); f0 = f1 * P.f0 / P.f1; }
    const dec = c.decay != null ? c.decay : P.dec, end = t + dec;
    const os = osc(ctx, 'sine', f0, t, end + .05); os.frequency.exponentialRampToValueAtTime(f1, t + P.sw);
    const g = Gn(ctx, 0); perc(g, t, .002, .85, end); os.connect(g);
    let out = g;
    if (P.dr) { const k = 1 + P.dr * 4, w = shaper(ctx, 'kd' + P.dr, x => Math.tanh(x * k) / Math.tanh(k)); out.connect(w); out = w; }
    if (P.lp) { const f = bq(ctx, 'lowpass', P.lp, .7); out.connect(f); out = f; }
    out.connect(o);
    const nz = noise(ctx, t, t + .03), hp = bq(ctx, 'highpass', P.lp ? 1200 : 2500, .7), cg = Gn(ctx, 0);
    perc(cg, t, .001, P.cl, t + .014); nz.connect(hp); hp.connect(cg); cg.connect(o);
    return end + .05;
  },
  sd(e, t, c, o) {
    const ctx = e.ctx, P = SP[((pick(c, 0, { '909': 0, dusty: 1, '808': 3 }) % 4) + 4) % 4], sc = c.decay != null ? c.decay / P.nd : 1;
    const tn = osc(ctx, 'triangle', P.tf, t, t + P.td * sc + .05); tn.frequency.exponentialRampToValueAtTime(P.tf * .8, t + P.td);
    const tg = Gn(ctx, 0); perc(tg, t, .002, P.tl * 2.9, t + P.td * sc); tn.connect(tg); tg.connect(o);
    const nz = noise(ctx, t, t + P.nd * sc + .05), f = bq(ctx, 'bandpass', P.nf, P.nq), hp = bq(ctx, 'highpass', 600, .7), ng = Gn(ctx, 0);
    perc(ng, t, .001, P.nl * 2.9, t + P.nd * sc); nz.connect(f); f.connect(hp); hp.connect(ng);
    if (P.lp) { const lp = bq(ctx, 'lowpass', P.lp, .7); ng.connect(lp); lp.connect(o); } else ng.connect(o);
    return t + P.nd * sc + .05;
  },
  cp(e, t, c, o) {
    const ctx = e.ctx, dec = c.decay != null ? c.decay : .2, dusty = kitOf(c) === 'dusty' || c.n === 1;
    const nz = noise(ctx, t, t + .06 + dec), f = bq(ctx, 'bandpass', 1150, 1.3), hp = bq(ctx, 'highpass', 500, .7), g = Gn(ctx, 0);
    g.gain.setValueAtTime(0, t);
    for (let k = 0; k < 3; k++) { const tk = t + k * .011; g.gain.setValueAtTime(3.4, tk); g.gain.exponentialRampToValueAtTime(.45, tk + .009); }
    g.gain.setValueAtTime(3.2, t + .033); g.gain.exponentialRampToValueAtTime(.0008, t + .033 + dec);
    nz.connect(f); f.connect(hp); hp.connect(g);
    if (dusty) { const lp = bq(ctx, 'lowpass', 5000, .7); g.connect(lp); lp.connect(o); } else g.connect(o);
    return t + .06 + dec;
  },
  rim(e, t, c, o) {
    const ctx = e.ctx, end = t + (c.decay != null ? c.decay : .04), f = bq(ctx, 'bandpass', 1500, 1.5), g = Gn(ctx, 0);
    osc(ctx, 'triangle', 1650, t, end + .02).connect(f); osc(ctx, 'sine', 450, t, end + .02).connect(f);
    perc(g, t, .001, 1.6, end); f.connect(g); g.connect(o); return end + .02;
  },
  hh(e, t, c, o, open) {
    const ctx = e.ctx, dec = c.decay != null ? c.decay : (open ? .32 : .045), end = t + dec, g = Gn(ctx, 0);
    const dusty = kitOf(c) === 'dusty' || c.n === 1;
    if (dusty) { const nz = noise(ctx, t, end + .02), hp = bq(ctx, 'highpass', 7000, .7), lp = bq(ctx, 'lowpass', 11000, .5); nz.connect(hp); hp.connect(lp); lp.connect(g); }
    else { const m = tap(e, kitOf(c) === '909' ? 1.15 : 1, t, end + .02), bp = bq(ctx, 'bandpass', 10000, .7), hp = bq(ctx, 'highpass', 7000, .7); m.connect(bp); bp.connect(hp); hp.connect(g); }
    perc(g, t, .001, open ? .5 : .6, end); g.connect(o); return end + .02;
  },
  oh(e, t, c, o) { return DRUM.hh(e, t, c, o, true); },
  sh(e, t, c, o) {
    const ctx = e.ctx, end = t + .012 + (c.decay != null ? c.decay : .07), nz = noise(ctx, t, end + .02), f = bq(ctx, 'bandpass', 6500, .9), g = Gn(ctx, 0);
    perc(g, t, .012, 1, end); nz.connect(f); f.connect(g); g.connect(o); return end + .02;
  },
  conga(e, t, c, o) {
    const ctx = e.ctx, F = [[330, 265], [215, 175], [470, 390]][((Math.round(c.n || 0) % 3) + 3) % 3], end = t + (c.decay != null ? c.decay : .22);
    const os = osc(ctx, 'sine', F[0], t, end + .02); os.frequency.exponentialRampToValueAtTime(F[1], t + .03);
    const g = Gn(ctx, 0); perc(g, t, .002, .75, end); os.connect(g); g.connect(o);
    const nz = noise(ctx, t, t + .02), f = bq(ctx, 'bandpass', 2000, 1), cg = Gn(ctx, 0); perc(cg, t, .001, .15, t + .012); nz.connect(f); f.connect(cg); cg.connect(o);
    return end + .02;
  },
  tom(e, t, c, o) {
    const ctx = e.ctx, f0 = c.note != null ? mtof(c.note) * 1.6 : 150, end = t + (c.decay != null ? c.decay : .35);
    const os = osc(ctx, 'sine', f0, t, end + .02); os.frequency.exponentialRampToValueAtTime(f0 * .62, t + .08);
    const g = Gn(ctx, 0); perc(g, t, .002, .8, end); os.connect(g); g.connect(o); return end + .02;
  },
  doum(e, t, c, o) {
    const ctx = e.ctx, end = t + (c.decay != null ? c.decay : .45), os = osc(ctx, 'sine', 92, t, end + .02); os.frequency.exponentialRampToValueAtTime(64, t + .05);
    const g = Gn(ctx, 0); perc(g, t, .002, .9, end); os.connect(g); g.connect(o);
    const nz = noise(ctx, t, t + .07), lp = bq(ctx, 'lowpass', 320, .7), ng = Gn(ctx, 0); perc(ng, t, .002, .5, t + .06); nz.connect(lp); lp.connect(ng); ng.connect(o);
    return end + .02;
  },
  tek(e, t, c, o) {
    const ctx = e.ctx, end = t + (c.decay != null ? c.decay : .05), nz = noise(ctx, t, end + .02), f = bq(ctx, 'bandpass', 3800, 1.6), g = Gn(ctx, 0);
    perc(g, t, .001, 2.2, end); nz.connect(f); f.connect(g); g.connect(o);
    const tn = osc(ctx, 'sine', 720, t, t + .05), tg = Gn(ctx, 0); perc(tg, t, .001, .3, t + .03); tn.connect(tg); tg.connect(o);
    return end + .02;
  },
  ka(e, t, c, o) {
    const ctx = e.ctx, end = t + .08, nz = noise(ctx, t, end + .02), f = bq(ctx, 'bandpass', 2200, 1), g = Gn(ctx, 0);
    perc(g, t, .001, .6, end); nz.connect(f); f.connect(g); g.connect(o); return end + .02;
  },
  cb(e, t, c, o) {
    const ctx = e.ctx, end = t + (c.decay != null ? c.decay : .3), f = bq(ctx, 'bandpass', 850, 1.8), g = Gn(ctx, 0);
    osc(ctx, 'square', 540, t, end + .02).connect(f); osc(ctx, 'square', 800, t, end + .02).connect(f);
    perc(g, t, .002, .5, end); f.connect(g); g.connect(o); return end + .02;
  },
  tamb(e, t, c, o) {
    const ctx = e.ctx, end = t + .18, g = Gn(ctx, 0), nz = noise(ctx, t, end + .02), hp = bq(ctx, 'highpass', 7000, .7), m = tap(e, 7, t, end + .02, 2), bp = bq(ctx, 'bandpass', 9000, .8);
    nz.connect(hp); hp.connect(g); m.connect(bp); bp.connect(g);
    g.gain.setValueAtTime(0, t);
    for (let k = 0; k < 3; k++) { const tk = t + k * .014; g.gain.setValueAtTime(.45, tk); g.gain.exponentialRampToValueAtTime(.08, tk + .012); }
    g.gain.exponentialRampToValueAtTime(.0008, end); g.connect(o); return end + .02;
  },
  ride(e, t, c, o) {
    const ctx = e.ctx, end = t + (c.decay != null ? c.decay : 1.1), m = tap(e, 1.3, t, end + .02, 3), bp = bq(ctx, 'bandpass', 5000, .5), hp = bq(ctx, 'highpass', 2500, .7), g = Gn(ctx, 0);
    m.connect(bp); bp.connect(hp); hp.connect(g); perc(g, t, .001, .3, end); g.connect(o); return end + .02;
  },
  crash(e, t, c, o) {
    const ctx = e.ctx, end = t + (c.decay != null ? c.decay : 1.8), g = Gn(ctx, 0), nz = noise(ctx, t, end + .02), hp = bq(ctx, 'highpass', 3500, .7), m = tap(e, 1.7, t, end + .02, 2);
    nz.connect(hp); hp.connect(g); m.connect(Gn(ctx, .25)).connect(g); perc(g, t, .002, .35, end); g.connect(o); return end + .02;
  },
  snap(e, t, c, o) {
    const ctx = e.ctx, end = t + .06, nz = noise(ctx, t, end + .02), f = bq(ctx, 'bandpass', 2600, 3), g = Gn(ctx, 0);
    perc(g, t, .001, .9, end); nz.connect(f); f.connect(g); g.connect(o); return end + .02;
  },
  '808'(e, t, c, o, dur) {
    // 808 mono: si la nota anterior sigue sonando, la corta y se desliza (glide) a la nueva
    const ctx = e.ctx, f = mtof(c.note != null ? c.note : 36), dec = c.decay != null ? c.decay : 1.4;
    const len = c.legato != null ? Math.min(4, dur * c.legato + .05) : Math.min(dec, dur + .05), end = t + Math.max(.15, len);
    const mono = e.m808 || (e.m808 = new Map()), key = e._curKey || '808', prev = mono.get(key);
    const slide = prev && t < prev.end - .01 && t > prev.t + .005 && c.glide !== 0;
    const os = osc(ctx, 'sine', slide ? prev.f : f * 1.6, t, end + .05);
    if (slide) os.frequency.exponentialRampToValueAtTime(f, t + (c.glide > 0 ? c.glide : .075));
    else os.frequency.exponentialRampToValueAtTime(f, t + .04);
    const g = Gn(ctx, 0);
    if (slide) { g.gain.setValueAtTime(.34, t); prev.g.gain.cancelScheduledValues(t); prev.g.gain.setTargetAtTime(0, t, .006); }
    else { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.6, t + .003); }
    g.gain.setTargetAtTime(.32, t + .05, dec / 2); g.gain.setTargetAtTime(0, end - .04, .015);
    const sub2 = Gn(ctx, .12), h2 = osc(ctx, 'sine', slide ? prev.f * 2 : f * 2, t, end + .05);
    if (slide) h2.frequency.exponentialRampToValueAtTime(f * 2, t + (c.glide > 0 ? c.glide : .075));
    h2.connect(sub2); sub2.connect(g);
    const w = shaper(ctx, 'k808', x => Math.tanh(x * 1.8) / Math.tanh(1.8)); os.connect(g); g.connect(w); w.connect(o);
    mono.set(key, { t, end, f, g });
    return end + .05;
  },
  // bombo de festival (big room): largo, gordo y saturado
  bdx(e, t, c, o) {
    const ctx = e.ctx, dec = c.decay != null ? c.decay : .62, end = t + dec;
    const os = osc(ctx, 'sine', 230, t, end + .05); os.frequency.exponentialRampToValueAtTime(70, t + .035); os.frequency.exponentialRampToValueAtTime(46, t + .16);
    const g = Gn(ctx, 0); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.95, t + .002); g.gain.setTargetAtTime(.55, t + .03, .08); g.gain.setTargetAtTime(0, t + dec * .55, dec / 5);
    const w = shaper(ctx, 'bdx', x => Math.tanh(x * 3.2) / Math.tanh(3.2)), lp = bq(ctx, 'lowpass', 5200, .7);
    os.connect(g); g.connect(w); w.connect(lp); lp.connect(o);
    const nz = noise(ctx, t, t + .03), hp = bq(ctx, 'highpass', 3200, .8), cg = Gn(ctx, 0); perc(cg, t, .0008, .6, t + .012); nz.connect(hp); hp.connect(cg); cg.connect(o);
    const tp = osc(ctx, 'triangle', 900, t, t + .03), tg = Gn(ctx, 0); tp.frequency.exponentialRampToValueAtTime(250, t + .02); perc(tg, t, .0005, .35, t + .02); tp.connect(tg); tg.connect(o);
    return end + .05;
  },
  // bombo de trap: corto y con golpe
  bdt(e, t, c, o) {
    const ctx = e.ctx, dec = c.decay != null ? c.decay : .34, end = t + dec;
    const os = osc(ctx, 'sine', 175, t, end + .05); os.frequency.exponentialRampToValueAtTime(52, t + .045);
    const g = Gn(ctx, 0); perc(g, t, .001, .95, end);
    const w = shaper(ctx, 'bdt', x => Math.tanh(x * 2) / Math.tanh(2)); os.connect(g); g.connect(w); w.connect(o);
    const nz = noise(ctx, t, t + .025), hp = bq(ctx, 'highpass', 2600, .7), cg = Gn(ctx, 0); perc(cg, t, .0008, .5, t + .01); nz.connect(hp); hp.connect(cg); cg.connect(o);
    return end + .05;
  },
  // caja de trap: brillante, con cola
  sdt(e, t, c, o) {
    const ctx = e.ctx, dec = c.decay != null ? c.decay : .2;
    const tn = osc(ctx, 'triangle', 235, t, t + .12); tn.frequency.exponentialRampToValueAtTime(180, t + .05);
    const tg = Gn(ctx, 0); perc(tg, t, .001, 1.1, t + .09); tn.connect(tg); tg.connect(o);
    const nz = noise(ctx, t, t + dec + .05), bp = bq(ctx, 'bandpass', 3400, .6), hp = bq(ctx, 'highpass', 900, .7), ng = Gn(ctx, 0);
    perc(ng, t, .001, 2.4, t + dec); nz.connect(bp); bp.connect(hp); hp.connect(ng); ng.connect(o);
    return t + dec + .05;
  },
  // clap gordo: varias palmadas encimadas y cola larga
  cpx(e, t, c, o) {
    const ctx = e.ctx, dec = c.decay != null ? c.decay : .32;
    const nz = noise(ctx, t, t + .08 + dec), f = bq(ctx, 'bandpass', 1300, 1.1), hp = bq(ctx, 'highpass', 700, .7), g = Gn(ctx, 0);
    g.gain.setValueAtTime(0, t);
    for (let k = 0; k < 4; k++) { const tk = t + k * .0095; g.gain.setValueAtTime(3.6, tk); g.gain.exponentialRampToValueAtTime(.5, tk + .0085); }
    g.gain.setValueAtTime(3.4, t + .04); g.gain.exponentialRampToValueAtTime(.0008, t + .04 + dec);
    const w = shaper(ctx, 'cpx', x => Math.tanh(x * 1.6) / Math.tanh(1.6));
    nz.connect(f); f.connect(hp); hp.connect(g); g.connect(w); w.connect(o);
    return t + .08 + dec;
  }
};
DRUM.perc = DRUM.conga;
// barrido de ruido que sube antes del drop
DRUM.riser = function (e, t, c, o, dur) {
  const ctx = e.ctx, d = Math.max(.5, dur), end = t + d, nz = noise(ctx, t, end + .05), bp = bq(ctx, 'bandpass', 400, 2.2), hp = bq(ctx, 'highpass', 200, .7), g = Gn(ctx, 0);
  bp.frequency.setValueAtTime(350, t); bp.frequency.exponentialRampToValueAtTime(9000, end);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(1.6, end - .02); g.gain.linearRampToValueAtTime(0, end + .03);
  nz.connect(bp); bp.connect(hp); hp.connect(g); g.connect(o); return end + .05;
};

// ---------- sintes ----------
const VW = { a: [[800, 1150, 2900], [1, .5, .25]], e: [[400, 1700, 2600], [1, .35, .2]], i: [[300, 2300, 3000], [1, .25, .2]], o: [[450, 800, 2830], [1, .6, .15]], u: [[330, 700, 2500], [1, .4, .1]] };
function basic(type, peak) {
  return (e, t, dur, c, o, f) => {
    const ctx = e.ctx, g = Gn(ctx, 0), end = adsr(g, t, dur, c.attack != null ? c.attack : .005, c.decay != null ? c.decay : .15, c.sustain != null ? c.sustain : .75, c.release != null ? c.release : .08, peak);
    osc(ctx, type, f, t, end).connect(g); g.connect(o); return end;
  };
}
function filtEnv(ctx, t, base, depth, tau, Q) {
  const fl = bq(ctx, 'lowpass', base, Q);
  fl.frequency.setValueAtTime(clamp(base * (1 + depth), 30, 18000), t);
  fl.frequency.setTargetAtTime(base, t + .004, tau);
  return fl;
}
const SYN = {
  sine: basic('sine', .32), tri: basic('triangle', .32), saw: basic('sawtooth', .2), square: basic('square', .18),
  bass(e, t, dur, c, o, f, acid) {
    const ctx = e.ctx, base = c.lpf != null ? c.lpf : (acid ? 500 : 380), fl = filtEnv(ctx, t, base, c.lpenv != null ? c.lpenv : (acid ? 5 : 2.5), acid ? .1 : .07, c.lpq != null ? c.lpq : (acid ? 14 : 4));
    const g = Gn(ctx, 0), end = adsr(g, t, dur, c.attack != null ? c.attack : .004, c.decay != null ? c.decay : (acid ? .18 : .25), c.sustain != null ? c.sustain : (acid ? .4 : .75), c.release != null ? c.release : .06, acid ? .34 : .26);
    osc(ctx, 'sawtooth', f, t, end).connect(fl);
    if (!acid) { const sq = Gn(ctx, .45); osc(ctx, 'square', f, t, end, -8).connect(sq); sq.connect(fl); const sb = Gn(ctx, .55); osc(ctx, 'sine', f, t, end).connect(sb); sb.connect(g); }
    fl.connect(g); g.connect(o); return end;
  },
  acid(e, t, dur, c, o, f) { return SYN.bass(e, t, dur, c, o, f, true); },
  // bajo de goma: dos sierras y un sub una octava abajo por un filtro de 24 dB
  moog(e, t, dur, c, o, f) {
    const ctx = e.ctx, base = c.lpf != null ? c.lpf : 300, f1 = filtEnv(ctx, t, base, c.lpenv != null ? c.lpenv : 4, .09, c.lpq != null ? c.lpq : 6), f2 = filtEnv(ctx, t, base, c.lpenv != null ? c.lpenv : 4, .09, .7);
    const g = Gn(ctx, 0), end = adsr(g, t, dur, c.attack != null ? c.attack : .003, c.decay != null ? c.decay : .2, c.sustain != null ? c.sustain : .8, c.release != null ? c.release : .08, .32);
    osc(ctx, 'sawtooth', f, t, end, -4).connect(f1); osc(ctx, 'sawtooth', f, t, end, 4).connect(f1);
    const sb = Gn(ctx, .5); osc(ctx, 'square', f / 2, t, end).connect(sb); sb.connect(f1);
    f1.connect(f2); f2.connect(g); g.connect(o); return end;
  },
  // bajo FM: golpe metálico corto encima de un sub
  fm(e, t, dur, c, o, f) {
    const ctx = e.ctx, g = Gn(ctx, 0), end = adsr(g, t, dur, c.attack != null ? c.attack : .002, c.decay != null ? c.decay : .35, c.sustain != null ? c.sustain : .6, c.release != null ? c.release : .08, .34);
    const car = osc(ctx, 'sine', f, t, end), mod = osc(ctx, 'sine', f * 2, t, end), mg = Gn(ctx, 0);
    mg.gain.setValueAtTime(f * (c.lpenv != null ? c.lpenv : 3), t); mg.gain.exponentialRampToValueAtTime(f * .4 + 1, t + .25); mod.connect(mg); mg.connect(car.frequency);
    const sb = Gn(ctx, .45); osc(ctx, 'sine', f, t, end).connect(sb); sb.connect(g);
    car.connect(g); g.connect(o); return end;
  },
  // bajo corto y percusivo
  pluckb(e, t, dur, c, o, f) {
    const ctx = e.ctx, fl = filtEnv(ctx, t, c.lpf != null ? c.lpf : 250, c.lpenv != null ? c.lpenv : 9, .05, c.lpq != null ? c.lpq : 3), g = Gn(ctx, 0);
    const end = adsr(g, t, dur, .002, c.decay != null ? c.decay : .18, c.sustain != null ? c.sustain : 0, c.release != null ? c.release : .06, .4);
    osc(ctx, 'triangle', f, t, end).connect(fl); const s2 = Gn(ctx, .5); osc(ctx, 'sawtooth', f, t, end).connect(s2); s2.connect(fl);
    fl.connect(g); g.connect(o); return end;
  },
  // bajo cálido y redondo, casi de contrabajo
  warm(e, t, dur, c, o, f) {
    const ctx = e.ctx, fl = bq(ctx, 'lowpass', c.lpf != null ? c.lpf : 900, c.lpq != null ? c.lpq : .8), g = Gn(ctx, 0);
    const end = adsr(g, t, dur, c.attack != null ? c.attack : .01, c.decay != null ? c.decay : .3, c.sustain != null ? c.sustain : .7, c.release != null ? c.release : .12, .38);
    const w = shaper(ctx, 'warm', x => Math.tanh(x * 1.6) / Math.tanh(1.6));
    osc(ctx, 'sine', f, t, end).connect(w); const tr = Gn(ctx, .35); osc(ctx, 'triangle', f, t, end).connect(tr); tr.connect(w); const h2 = Gn(ctx, .12); osc(ctx, 'sine', f * 2, t, end).connect(h2); h2.connect(w);
    w.connect(fl); fl.connect(g); g.connect(o); return end;
  },
  sub(e, t, dur, c, o, f) {
    const ctx = e.ctx, g = Gn(ctx, 0), end = adsr(g, t, dur, c.attack != null ? c.attack : .005, .1, c.sustain != null ? c.sustain : .95, c.release != null ? c.release : .1, .3);
    const w = shaper(ctx, 'sub', x => Math.tanh(x * 1.4) / Math.tanh(1.4));
    osc(ctx, 'sine', f, t, end).connect(w); const h = Gn(ctx, .1); osc(ctx, 'sine', f * 2, t, end).connect(h); h.connect(w);
    w.connect(g); g.connect(o); return end;
  },
  reese(e, t, dur, c, o, f) {
    const ctx = e.ctx, fl = bq(ctx, 'lowpass', c.lpf != null ? c.lpf : 700, c.lpq != null ? c.lpq : 2), g = Gn(ctx, 0);
    const end = adsr(g, t, dur, c.attack != null ? c.attack : .02, .2, 1, c.release != null ? c.release : .1, .3);
    osc(ctx, 'sawtooth', f, t, end, -14).connect(fl); osc(ctx, 'sawtooth', f, t, end, 14).connect(fl);
    const sb = Gn(ctx, .5); osc(ctx, 'sine', f, t, end).connect(sb); sb.connect(g);
    fl.connect(g); g.connect(o); return end;
  },
  pad(e, t, dur, c, o, f) {
    const ctx = e.ctx, fl = bq(ctx, 'lowpass', c.lpf != null ? c.lpf : 1700, c.lpq != null ? c.lpq : .5), g = Gn(ctx, 0);
    const end = adsr(g, t, dur, c.attack != null ? c.attack : .5, .8, c.sustain != null ? c.sustain : .85, c.release != null ? c.release : 1.5, .75);
    for (const d of [-10, -3, 4, 11]) { const m = Gn(ctx, .15); osc(ctx, 'sawtooth', f, t, end, d).connect(m); m.connect(fl); }
    const tr = Gn(ctx, .06); osc(ctx, 'triangle', f * 2, t, end).connect(tr); tr.connect(fl);
    fl.connect(g); g.connect(o); return end;
  },
  strings(e, t, dur, c, o, f) {
    const ctx = e.ctx, fl = bq(ctx, 'lowpass', c.lpf != null ? c.lpf : 2600, c.lpq != null ? c.lpq : .7), g = Gn(ctx, 0);
    const end = adsr(g, t, dur, c.attack != null ? c.attack : .35, .5, c.sustain != null ? c.sustain : .9, c.release != null ? c.release : .9, .5);
    const os = [-7, 0, 7].map(d => osc(ctx, 'sawtooth', f, t, end, d));
    for (const x of os) { const m = Gn(ctx, .2); x.connect(m); m.connect(fl); }
    vib(ctx, t, end, 5.2, 5, .1, os); fl.connect(g); g.connect(o); return end;
  },
  keys(e, t, dur, c, o, f) {
    const ctx = e.ctx, g = Gn(ctx, 0), off = t + Math.max(dur, .02), rel = c.release != null ? c.release : .35, end = off + rel * 1.4 + .05;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.3, t + (c.attack != null ? c.attack : .003));
    g.gain.setTargetAtTime(.3 * (c.sustain != null ? c.sustain : .25), t + .01, c.decay != null ? c.decay / 3 : .55);
    g.gain.setTargetAtTime(0, off, rel / 4);
    const car = osc(ctx, 'sine', f, t, end), mod = osc(ctx, 'sine', f, t, end), mg = Gn(ctx, 0);
    mg.gain.setValueAtTime(f * 2.2, t); mg.gain.exponentialRampToValueAtTime(f * .15 + 1, t + .9); mod.connect(mg); mg.connect(car.frequency);
    const tine = osc(ctx, 'sine', f * 4, t, t + .3), tg = Gn(ctx, 0); perc(tg, t, .001, .07, t + .25); tine.connect(tg); tg.connect(g);
    car.connect(g); g.connect(o); return end;
  },
  pluck(e, t, dur, c, o, f) {
    const ctx = e.ctx, base = c.lpf != null ? c.lpf : 600, fl = filtEnv(ctx, t, base, c.lpenv != null ? c.lpenv : 7, .06, c.lpq != null ? c.lpq : 2), g = Gn(ctx, 0);
    const end = adsr(g, t, dur, .002, c.decay != null ? c.decay : .28, c.sustain != null ? c.sustain : .05, c.release != null ? c.release : .12, .3);
    osc(ctx, 'sawtooth', f, t, end).connect(fl); const sq = Gn(ctx, .5); osc(ctx, 'square', f, t, end, 5).connect(sq); sq.connect(fl);
    fl.connect(g); g.connect(o); return end;
  },
  gtr(e, t, dur, c, o, f) {
    const ctx = e.ctx, fl = filtEnv(ctx, t, c.lpf != null ? c.lpf : 900, 3, .12, 1), g = Gn(ctx, 0);
    const end = adsr(g, t, Math.max(dur, .5), .002, c.decay != null ? c.decay : .6, 0, c.release != null ? c.release : .2, .3);
    osc(ctx, 'triangle', f, t, end).connect(fl); const s = Gn(ctx, .3); osc(ctx, 'sawtooth', f, t, end, 3).connect(s); s.connect(fl);
    const nz = noise(ctx, t, t + .02), ng = Gn(ctx, 0), hp = bq(ctx, 'highpass', 3000, .7); perc(ng, t, .001, .08, t + .015); nz.connect(hp); hp.connect(ng); ng.connect(g);
    fl.connect(g); g.connect(o); return end;
  },
  lead(e, t, dur, c, o, f) {
    const ctx = e.ctx, fl = bq(ctx, 'lowpass', c.lpf != null ? c.lpf : 2600, c.lpq != null ? c.lpq : 2), g = Gn(ctx, 0);
    const end = adsr(g, t, dur, c.attack != null ? c.attack : .01, c.decay != null ? c.decay : .2, c.sustain != null ? c.sustain : .7, c.release != null ? c.release : .15, .22);
    const a = osc(ctx, 'square', f, t, end), b = osc(ctx, 'sawtooth', f, t, end, 6), bg = Gn(ctx, .6);
    a.connect(fl); b.connect(bg); bg.connect(fl); vib(ctx, t, end, 5.5, 9, .18, [a, b]);
    fl.connect(g); g.connect(o); return end;
  },
  vox(e, t, dur, c, o, f) {
    const ctx = e.ctx, g = Gn(ctx, 0), F = VW[String(c.vowel || 'a').toLowerCase()[0]] || VW.a;
    const end = adsr(g, t, dur, c.attack != null ? c.attack : .06, c.decay != null ? c.decay : .25, c.sustain != null ? c.sustain : .9, c.release != null ? c.release : .35, .3);
    const src = Gn(ctx, 1), a = osc(ctx, 'sawtooth', f, t, end), b = osc(ctx, 'sawtooth', f, t, end, 8), bg = Gn(ctx, .5);
    a.connect(src); b.connect(bg); bg.connect(src); vib(ctx, t, end, 5, 12, .15, [a, b]);
    F[0].forEach((ff, k) => { const bp = bq(ctx, 'bandpass', ff, 7 + k * 2), fg = Gn(ctx, F[1][k] * 5); src.connect(bp); bp.connect(fg); fg.connect(g); });
    const nz = noise(ctx, t, end), nb = bq(ctx, 'bandpass', F[0][1], 2), ng = Gn(ctx, .03); nz.connect(nb); nb.connect(ng); ng.connect(g);
    g.connect(o); return end;
  },
  bell(e, t, dur, c, o, f) {
    const ctx = e.ctx, dec = c.decay != null ? c.decay : 2, end = t + dec, g = Gn(ctx, 0);
    perc(g, t, .003, .26, end);
    const car = osc(ctx, 'sine', f, t, end + .02), mod = osc(ctx, 'sine', f * 3.5, t, end + .02), mg = Gn(ctx, 0);
    mg.gain.setValueAtTime(f * 3, t); mg.gain.exponentialRampToValueAtTime(f * .05 + 1, t + dec * .7); mod.connect(mg); mg.connect(car.frequency);
    car.connect(g); g.connect(o); return end + .02;
  },
  flute(e, t, dur, c, o, f, ney) {
    const ctx = e.ctx, g = Gn(ctx, 0), lp = bq(ctx, 'lowpass', c.lpf != null ? c.lpf : (ney ? 2200 : 3500), .7);
    const end = adsr(g, t, dur, c.attack != null ? c.attack : (ney ? .09 : .06), .2, c.sustain != null ? c.sustain : .85, c.release != null ? c.release : .18, .26);
    const a = osc(ctx, 'sine', f, t, end), tr = osc(ctx, 'triangle', f, t, end, ney ? 12 : 0), tg = Gn(ctx, ney ? .35 : .15);
    a.connect(lp); tr.connect(tg); tg.connect(lp); vib(ctx, t, end, 5, ney ? 14 : 10, .2, [a, tr]);
    const nz = noise(ctx, t, end), nb = bq(ctx, 'bandpass', f * 2, 2), ng = Gn(ctx, 0);
    ng.gain.setValueAtTime(0, t); ng.gain.linearRampToValueAtTime(ney ? .16 : .09, t + .04); ng.gain.setTargetAtTime(ney ? .06 : .025, t + .06, .1);
    nz.connect(nb); nb.connect(ng); ng.connect(lp); lp.connect(g); g.connect(o); return end;
  },
  ney(e, t, dur, c, o, f) { return SYN.flute(e, t, dur, c, o, f, true); },
  // supersaw: 7 sierras desafinadas, el sonido de los drops de festival
  supersaw(e, t, dur, c, o, f) {
    const ctx = e.ctx, fl = filtEnv(ctx, t, c.lpf != null ? c.lpf : 4200, c.lpenv != null ? c.lpenv : 1.2, .12, c.lpq != null ? c.lpq : .8), g = Gn(ctx, 0);
    const end = adsr(g, t, dur, c.attack != null ? c.attack : .004, c.decay != null ? c.decay : .25, c.sustain != null ? c.sustain : .7, c.release != null ? c.release : .2, .2);
    for (const d of [-32, -20, -9, 0, 9, 20, 32]) { const m = Gn(ctx, .17); osc(ctx, 'sawtooth', f, t, end, d).connect(m); m.connect(fl); }
    const sb = Gn(ctx, .25); osc(ctx, 'sawtooth', f / 2, t, end).connect(sb); sb.connect(fl);
    fl.connect(g); g.connect(o); return end;
  },
  // bajo bounce: corto, con caída de tono, el que rebota a contratiempo
  bounce(e, t, dur, c, o, f) {
    const ctx = e.ctx, fl = filtEnv(ctx, t, c.lpf != null ? c.lpf : 900, c.lpenv != null ? c.lpenv : 4, .05, c.lpq != null ? c.lpq : 5), g = Gn(ctx, 0);
    const end = adsr(g, t, Math.min(dur, .16), .002, c.decay != null ? c.decay : .12, c.sustain != null ? c.sustain : .15, c.release != null ? c.release : .05, .36);
    const a = osc(ctx, 'square', f * 2, t, end), b = osc(ctx, 'sawtooth', f * 2, t, end, 7);
    a.frequency.exponentialRampToValueAtTime(f, t + .045); b.frequency.exponentialRampToValueAtTime(f, t + .045);
    const bg = Gn(ctx, .6); a.connect(fl); b.connect(bg); bg.connect(fl);
    const sb = Gn(ctx, .5); osc(ctx, 'sine', f / 2, t, end).connect(sb); sb.connect(g);
    fl.connect(g); g.connect(o); return end;
  },
  // cencerro afinado de phonk: dos cuadradas desafinadas que tocan la melodía
  cowbell(e, t, dur, c, o, f) {
    const ctx = e.ctx, dec = c.decay != null ? c.decay : .28, end = t + dec, bp = bq(ctx, 'bandpass', f * 1.8, 1.6), g = Gn(ctx, 0);
    osc(ctx, 'square', f, t, end + .02).connect(bp); osc(ctx, 'square', f * 1.508, t, end + .02).connect(bp);
    perc(g, t, .001, .55, end); bp.connect(g); g.connect(o); return end + .02;
  },
  organ(e, t, dur, c, o, f) {
    const ctx = e.ctx, g = Gn(ctx, 0), end = adsr(g, t, dur, c.attack != null ? c.attack : .008, .1, 1, c.release != null ? c.release : .08, .26);
    [[1, .5], [2, .3], [3, .18], [4, .12], [6, .06]].forEach(([m, v]) => { const h = Gn(ctx, v); osc(ctx, 'sine', f * m, t, end).connect(h); h.connect(g); });
    g.connect(o); return end;
  }
};
const ALIAS = { triangle: 'tri', sawtooth: 'saw', piano: 'keys', epiano: 'keys', rhodes: 'keys', choir: 'vox', chop: 'vox', voice: 'vox', guitar: 'gtr', synth: 'saw', '808bass': '808', kick: 'bd', snare: 'sd', clap: 'cp', hat: 'hh', hihat: 'hh', openhat: 'oh', shaker: 'sh', cowbell: 'cb', tambourine: 'tamb', bongo: 'conga', strings: 'strings', pads: 'pad' };
const OWN_LPF = new Set(['bass', 'acid', 'reese', 'pad', 'strings', 'pluck', 'gtr', 'lead', 'flute', 'ney', 'moog', 'pluckb', 'warm']);
// instrumentos reales: se cargan la primera vez que se usan (s/<nombre>.mp3, varias notas seguidas)
const INSTB = new Map(), INSTP = new Map();
let decInst = null;
function loadInst(name) {
  const man = (G.SB_INST || {})[name];
  if (!man) return Promise.resolve(null);
  if (INSTB.has(name)) return Promise.resolve(INSTB.get(name));
  if (!INSTP.has(name)) INSTP.set(name, (async () => {
    const r = await fetch('s/' + name + '.mp3'); if (!r.ok) throw new Error('no cargó ' + name);
    if (!decInst) decInst = new OfflineAudioContext(1, 1, 44100);
    const ab = await r.arrayBuffer(), buf = await new Promise((ok, no) => decInst.decodeAudioData(ab, ok, no));
    const d = buf.getChannelData(0), sr = buf.sampleRate, n = (man.notes || man.keys).length, on = [];
    for (let i = 0; i < n; i++) { const a = Math.floor(i * man.slot * sr); let k = a; const lim = a + Math.floor(.4 * sr); while (k < lim && Math.abs(d[k]) < .004) k++; on.push(Math.max(a, k - 32) / sr); }
    const o = { buf, man, on }; INSTB.set(name, o); return o;
  })().catch(e => { INSTP.delete(name); throw e; }));
  return INSTP.get(name);
}
function playInst(e, t, dur, c, o, note, data) {
  const ctx = e.ctx, m = data.man, ns = m.notes; let bi = 0;
  for (let i = 1; i < ns.length; i++) if (Math.abs(ns[i] - note) < Math.abs(ns[bi] - note)) bi = i;
  const rate = Math.pow(2, (note - ns[bi]) / 12), maxLen = (m.slot - .12) / rate;
  const rel = c.release != null ? c.release : .35, hold = Math.min(maxLen, Math.max(.05, dur)), end = Math.min(t + maxLen, t + hold + rel);
  const src = ctx.createBufferSource(), g = Gn(ctx, 0), pk = Math.pow(10, (m.trim || 0) / 20);
  src.buffer = data.buf; src.playbackRate.value = rate;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(pk, t + (c.attack != null ? Math.max(.003, c.attack) : .004));
  g.gain.setValueAtTime(pk, Math.max(t + .01, t + hold)); g.gain.linearRampToValueAtTime(0, end);
  src.connect(g); g.connect(o); src.start(t, data.on[bi], (end - t) * rate + .02); src.stop(end + .03);
  return end;
}
function playKit(e, t, c, o, key, data) {
  const ctx = e.ctx, i = data.man.keys.indexOf(key); if (i < 0) return;
  const rate = clamp(c.speed != null ? c.speed : 1, .25, 4), len = Math.min((data.man.slot - .08) / rate, c.decay != null ? c.decay : 9);
  const src = ctx.createBufferSource(), g = Gn(ctx, 0), kg = Math.pow(10, ((data.man.trim || {})[key] || 0) / 20);
  src.buffer = data.buf; src.playbackRate.value = rate;
  g.gain.setValueAtTime(kg, t); g.gain.setValueAtTime(kg, t + Math.max(.01, len - .04)); g.gain.linearRampToValueAtTime(0, t + len);
  src.connect(g); g.connect(o); src.start(t, data.on[i], len * rate + .02); src.stop(t + len + .03);
}
// audios del usuario: nombre → AudioBuffer (sirve igual para tocar en vivo y para exportar)
const SAMPLES = new Map();
function playSample(e, t, c, o, dur, buf) {
  const ctx = e.ctx, src = ctx.createBufferSource(), g = Gn(ctx, 0), rate = clamp(c.speed != null ? c.speed : 1, .05, 8);
  src.buffer = buf; src.playbackRate.value = rate;
  const b0 = clamp(c.begin || 0, 0, 1) * buf.duration, b1 = Math.max(b0 + .01, clamp(c.end != null ? c.end : 1, 0, 1) * buf.duration);
  let len = (b1 - b0) / rate;
  if (c.cut) len = Math.min(len, dur * (c.legato || 1));
  len = Math.max(.02, len);
  // fades: los clips traen fi / fo en segundos; si no, una rampa mínima para que no truene
  const fi = clamp(c.fi > 0 ? c.fi : .004, .004, len), fo = clamp(c.fo > 0 ? c.fo : .015, .01, Math.max(.01, len - fi));
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + fi);
  g.gain.setValueAtTime(1, Math.max(t + fi, t + len - fo)); g.gain.linearRampToValueAtTime(0, t + len);
  src.connect(g); g.connect(o); src.start(t, b0, len * rate + .01); src.stop(t + len + .02);
  return t + len + .02;
}

// ---------- master ----------
const CHAR = {
  limpio: { thr: -18, ratio: 2, atk: .02, rel: .25, drive: 0, low: 0, mud: 0, high: .5, target: -14 },
  calido: { thr: -21, ratio: 3, atk: .015, rel: .2, drive: .35, low: 1.5, mud: -1.5, high: 1, target: -11.5 },
  fuerte: { thr: -24, ratio: 4, atk: .006, rel: .12, drive: .6, low: 2, mud: -2, high: 2.5, target: -9 }
};
function impulse(ctx, secs) {
  const n = Math.floor(ctx.sampleRate * secs), b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let lp = 0; for (let i = 0; i < n; i++) { const x = i / n; lp = lp * .55 + (Math.random() * 2 - 1) * .45; d[i] = i < ctx.sampleRate * .012 ? 0 : lp * Math.pow(1 - x, 3.2); } }
  return b;
}
function crackle(ctx) {
  const sr = ctx.sampleRate, n = sr * 6, b = ctx.createBuffer(2, n, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch); let lp = 0, pop = 0, pd = 0;
    for (let i = 0; i < n; i++) {
      lp = lp * .92 + (Math.random() * 2 - 1) * .08;
      if (Math.random() < 9 / sr) { pop = (Math.random() * .5 + .1) * (Math.random() < .5 ? -1 : 1); pd = .82 + Math.random() * .12; }
      if (Math.random() < .25 / sr) { pop = .8 * (Math.random() < .5 ? -1 : 1); pd = .9; }
      pop *= pd;
      d[i] = lp * .05 + pop;
    }
  }
  return b;
}
class Engine {
  // lite: solo la cadena de master (para las pasadas rápidas al exportar)
  constructor(ctx, lite) {
    this.ctx = ctx; this.lite = !!lite;
    const c = ctx;
    this.sum = Gn(c, .5); this.gate = Gn(c, 1);
    this.djLP = bq(c, 'lowpass', 20000, .9); this.djHP = bq(c, 'highpass', 10, .9);
    this.mHP = bq(c, 'highpass', 28, .7); this.low = bq(c, 'lowshelf', 110); this.mud = bq(c, 'peaking', 320, 1); this.high = bq(c, 'highshelf', 8500);
    this.comp = c.createDynamicsCompressor(); this.comp.knee.value = 8;
    this.sat = c.createWaveShaper(); this.sat.oversample = '2x';
    this.makeup = Gn(c, 1);
    this.lim = c.createDynamicsCompressor(); this.lim.threshold.value = -2; this.lim.knee.value = 0; this.lim.ratio.value = 20; this.lim.attack.value = .001; this.lim.release.value = .06;
    this.clip = shaper(c, 'clip', x => { const a = Math.abs(x); return a < .9 ? x : Math.sign(x) * (.9 + .09 * Math.tanh((a - .9) / .09)); }, '2x');
    this.wet = Gn(c, 1); this.dry = Gn(c, 0); this.out = Gn(c, .98);
    this.sum.connect(this.gate); this.gate.connect(this.djLP); this.djLP.connect(this.djHP);
    this.djHP.connect(this.mHP); this.mHP.connect(this.low); this.low.connect(this.mud); this.mud.connect(this.high); this.high.connect(this.comp);
    this.comp.connect(this.sat); this.sat.connect(this.makeup); this.makeup.connect(this.lim); this.lim.connect(this.clip); this.clip.connect(this.wet); this.wet.connect(this.out);
    this.djHP.connect(this.dry); this.dry.connect(this.out);
    this.out.connect(c.destination);
    this.makeupDb = 0; this.loud = null; this.lastLoud = -60; this.char = 'calido'; this.amt = 50; this.on = true;
    this.layers = new Map(); this.unknown = new Set();
    if (!lite) {
      this.preA = c.createAnalyser(); this.preA.fftSize = 2048; this.makeup.connect(this.preA);
      this.ana = c.createAnalyser(); this.ana.fftSize = 1024; this.ana.smoothingTimeConstant = .75; this.out.connect(this.ana);
      // envíos de reverb y eco
      this.revIn = Gn(c, 1); const rhp = bq(c, 'highpass', 180, .7); this.conv = c.createConvolver(); this.conv.buffer = impulse(c, 2.6); this.revOut = Gn(c, .7);
      this.revIn.connect(rhp); rhp.connect(this.conv); this.conv.connect(this.revOut); this.revOut.connect(this.sum);
      this.dlyIn = Gn(c, 1); this.dly = c.createDelay(2); this.dlyFb = Gn(c, .38); this.dlyLP = bq(c, 'lowpass', 3500, .7); this.dlyOut = Gn(c, .55);
      this.dlyIn.connect(this.dly); this.dly.connect(this.dlyLP); this.dlyLP.connect(this.dlyFb); this.dlyFb.connect(this.dly); this.dlyLP.connect(this.dlyOut); this.dlyOut.connect(this.sum);
      this.vinylG = Gn(c, 0); const vs = c.createBufferSource(); vs.buffer = crackle(c); vs.loop = true; const vlp = bq(c, 'lowpass', 7000, .5);
      vs.connect(vlp); vlp.connect(this.vinylG); this.vinylG.connect(this.gate); vs.start(0);
    }
    this.setMaster({ on: true, char: 'calido', amt: 50 });
  }
  layer(key) {
    let L = this.layers.get(key);
    if (!L) { const c = this.ctx; L = { bus: Gn(c, 1), duck: Gn(c, 1), rev: Gn(c, 1), dly: Gn(c, 1) }; L.bus.connect(L.duck); L.duck.connect(this.sum); L.rev.connect(this.revIn); L.dly.connect(this.dlyIn); if (this.meters) { L.an = c.createAnalyser(); L.an.fftSize = 256; L.bus.connect(L.an); } this.layers.set(key, L); }
    return L;
  }
  setLayerGain(key, v) { const L = this.layer(key); L.bus.gain.setTargetAtTime(v, this.ctx.currentTime, .02); L.rev.gain.setTargetAtTime(v, this.ctx.currentTime, .02); L.dly.gain.setTargetAtTime(v, this.ctx.currentTime, .02); }
  // corta todo lo que ya estaba programado
  cut() {
    const now = this.ctx.currentTime, old = this.layers;
    this.gate.gain.cancelScheduledValues(now); this.gate.gain.setTargetAtTime(0, now, .015);
    this.dlyFb.gain.setValueAtTime(0, now + .06);
    this.layers = new Map();
    setTimeout(() => { for (const L of old.values()) { try { L.bus.disconnect(); if (L.duck) L.duck.disconnect(); L.rev.disconnect(); L.dly.disconnect(); } catch (e) {} } }, 90);
    this.gate.gain.setTargetAtTime(1, now + .12, .01); this.dlyFb.gain.setValueAtTime(this.fb || .38, now + .14);
  }
  setBpm(bpm) { if (this.dly) this.dly.delayTime.setTargetAtTime(Math.min(1.9, .75 * 60 / bpm), this.ctx.currentTime, .05); }
  setMix(m) {
    const t = this.ctx.currentTime, k = CHAR[this.char] || CHAR.calido;
    if (m.rev != null && this.revOut) this.revOut.gain.setTargetAtTime(m.rev * 1.4, t, .05);
    if (m.dly != null && this.dlyOut) { this.dlyOut.gain.setTargetAtTime(m.dly * 1.1, t, .05); this.fb = .22 + .3 * m.dly; this.dlyFb.gain.setTargetAtTime(this.fb, t, .05); }
    if (m.low != null) this.userLow = m.low;
    if (m.high != null) this.userHigh = m.high;
    this.low.gain.setTargetAtTime((this.on ? k.low : 0) + (this.userLow || 0), t, .05);
    this.high.gain.setTargetAtTime((this.on ? k.high : 0) + (this.userHigh || 0), t, .05);
    if (m.filt != null) {
      const f = clamp(m.filt, -100, 100);
      this.djLP.frequency.setTargetAtTime(f < 0 ? 20000 * Math.pow(2, f / 100 * 7.5) : 20000, t, .03);
      this.djHP.frequency.setTargetAtTime(f > 0 ? 20 * Math.pow(2, f / 100 * 9) : 10, t, .03);
    }
    if (m.vinyl != null && this.vinylG) this.vinylG.gain.setTargetAtTime(m.vinyl * .9, t, .1);
  }
  setMaster(m) {
    const t = this.ctx.currentTime;
    if (m.char) this.char = CHAR[m.char] ? m.char : 'calido';
    if (m.amt != null) this.amt = m.amt;
    if (m.on != null) this.on = !!m.on;
    const k = CHAR[this.char];
    this.comp.threshold.value = k.thr; this.comp.ratio.value = k.ratio; this.comp.attack.value = k.atk; this.comp.release.value = k.rel;
    const dr = k.drive * (.6 + this.amt / 125);
    this.sat.curve = dr > 0 ? curve('sat' + dr.toFixed(2), x => { const a = 1 + dr * 3; return Math.tanh(a * x) / Math.tanh(a); }) : null;
    this.mud.gain.setTargetAtTime(this.on ? k.mud : 0, t, .05);
    this.wet.gain.setTargetAtTime(this.on ? 1 : 0, t, .03); this.dry.gain.setTargetAtTime(this.on ? 0 : 1, t, .03);
    this.setMix({});
  }
  target() { return CHAR[this.char].target + (this.amt - 50) / 50 * 3; }
  setMakeup(db) { this.makeupDb = clamp(db, -20, 16); this.makeup.gain.setTargetAtTime(dbg(this.makeupDb), this.ctx.currentTime, .25); }
  // se llama ~10 veces por segundo mientras suena: acerca el volumen al objetivo
  autoTick() {
    const a = this.preA, n = a.fftSize; if (!this._buf) this._buf = new Float32Array(n);
    a.getFloatTimeDomainData(this._buf);
    let s = 0; for (let i = 0; i < n; i++) s += this._buf[i] * this._buf[i];
    const db = 10 * Math.log10(s / n + 1e-12);
    this.lastLoud = db;
    if (!this.on || db < -50) return;
    this.loud = this.loud == null ? db : this.loud + (db - this.loud) * .04;
    const err = this.target() - this.loud;
    this.setMakeup(this.makeupDb + clamp(err * .08, -.4, .4));
  }
  play(ev, t, dur, key) {
    const c = ev.v;
    if (!c || typeof c !== 'object') return;
    let s = c.s || (c.note != null || c.chord || c.n != null ? 'tri' : null);
    if (!s) return;
    s = ALIAS[s] || s;
    const smp = SAMPLES.get(s), isI = s.startsWith('i_'), isK = s.startsWith('k_');
    let idata = null;
    if (isI || isK) { const nm = isI ? s.slice(2) : 'kit'; idata = INSTB.get(nm); if (!idata) { if ((G.SB_INST || {})[nm]) { loadInst(nm).catch(() => {}); this.pending = true; } else this.unknown.add(s); return; } }
    const ctx = this.ctx, L = this.layer(key), isDrum = !!DRUM[s] || !!smp || isK, fn = DRUM[s] || SYN[s];
    if (!fn && !smp && !idata) { this.unknown.add(s); return; }
    const notes = isDrum ? [0] : (c.chord ? c.chord : c.note != null ? [c.note] : [48 + (c.n || 0)]);
    const norm = 1 / Math.sqrt(notes.length);
    // cadena de la voz: forma → crush → filtros → volumen → paneo → capa (+ envíos)
    const inp = Gn(ctx, 1); let n = inp;
    if (c.shape > 0) { const k0 = Math.min(.95, c.shape), k = 2 * k0 / (1 - k0), w = shaper(ctx, 'sh' + k0.toFixed(2), x => (1 + k) * x / (1 + k * Math.abs(x))); n.connect(w); n = w; }
    if (c.crush > 0) { const st = Math.pow(2, clamp(Math.round(c.crush), 1, 16) - 1), w = ctx.createWaveShaper(); w.curve = curve('cr' + st, x => Math.round(x * st) / st); n.connect(w); n = w; }
    if (c.lpf != null && !OWN_LPF.has(s)) { const f = bq(ctx, 'lowpass', clamp(c.lpf, 20, 20000), c.lpq != null ? c.lpq : 1); n.connect(f); n = f; }
    if (c.hpf != null) { const f = bq(ctx, 'highpass', clamp(c.hpf, 20, 20000), c.hpq != null ? c.hpq : .7); n.connect(f); n = f; }
    if (c.ring > 0) { const rm = Gn(ctx, 0), lf = ctx.createOscillator(); lf.frequency.value = c.ring; lf.connect(rm.gain); lf.start(t); lf.stop(t + dur + 4); n.connect(rm); n = rm; }
    const amp = Gn(ctx, clamp((c.gain != null ? c.gain : 1) * (c.velocity != null ? c.velocity : 1) * norm, 0, 4)); n.connect(amp);
    let last = amp;
    if (c.pan != null && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = clamp(c.pan * 2 - 1, -1, 1); amp.connect(p); last = p; }
    last.connect(L.bus);
    if (c.room > 0) { const r = Gn(ctx, Math.min(1.5, c.room)); last.connect(r); r.connect(L.rev); }
    if (c.delay > 0) { const d = Gn(ctx, Math.min(1.2, c.delay)); last.connect(d); d.connect(L.dly); }
    const d2 = dur * (c.legato != null ? c.legato : 1);
    if (!isDrum || s === '808') L.mel = true;
    // sidechain: el bombo baja un momento lo melódico para que el golpe se sienta
    if (c.duck > 0) { const amt = clamp(c.duck, 0, .9), rel = c.duckrel || .14; for (const L2 of this.layers.values()) if (L2 !== L && L2.mel && L2.duck) { L2.duck.gain.setValueAtTime(1 - amt, t); L2.duck.gain.setTargetAtTime(1, t + .015, rel / 3); } }
    this._curKey = key;
    if (smp) playSample(this, t, c, inp, dur, smp);
    else if (isK) playKit(this, t, c, inp, s.slice(2), idata);
    else if (isI) for (const note of notes) playInst(this, t, d2, c, inp, note, idata);
    else if (isDrum) fn(this, t, c, inp, dur);
    else for (const note of notes) fn(this, t, d2, c, inp, mtof(note));
  }
}

// Exportar, paso 1: toca el patrón en un contexto offline y regresa la mezcla (sin master)
async function renderOffline(o) {
  const sr = 44100, cps = o.bpm / 240, len = o.bars / cps, secs = len + (o.tail != null ? o.tail : 2.5);
  const ctx = new OfflineAudioContext(2, Math.ceil(secs * sr), sr), e = new Engine(ctx);
  e.setMaster(Object.assign({}, o.master, { on: false })); e.wet.gain.value = 0; e.dry.gain.value = 1;
  e.setMix(Object.assign({}, o.mix, { vinyl: o.vinyl })); e.setBpm(o.bpm);
  for (const b of o.blocks) {
    const L = e.layer(b.key), g = o.gains && o.gains[b.key] != null ? o.gains[b.key] : 1; L.bus.gain.value = g; L.rev.gain.value = g; L.dly.gain.value = g;
    for (const ev of b.pat.q(0, o.bars)) if (ev.b >= 0 && ev.b < o.bars) e.play(ev, ev.b / cps, (ev.e - ev.b) / cps, b.key);
  }
  e.out.gain.setValueAtTime(1, len + .2); e.out.gain.linearRampToValueAtTime(0, secs);
  if (o.onProgress && typeof ctx.suspend === 'function') {
    try { for (let s = 1.5; s < secs - .5; s += 1.5) ctx.suspend(s).then(() => { o.onProgress(s / secs); ctx.resume(); }).catch(() => {}); } catch (x) {}
  }
  const buf = await ctx.startRendering();
  return { buf, len, unknown: [...e.unknown] };
}
// Exportar una canción completa: recibe la lista de eventos ya acomodada en el tiempo.
// Los va programando por tramos de 2 s mientras renderiza, para que el grafo de audio no crezca sin control.
async function renderEvents(o) {
  const sr = 44100, secs = o.len + (o.tail != null ? o.tail : 3), CH = 2;
  const ctx = new OfflineAudioContext(2, Math.ceil(secs * sr), sr), e = new Engine(ctx);
  e.setMaster(Object.assign({}, o.master, { on: false })); e.wet.gain.value = 0; e.dry.gain.value = 1;
  e.setMix(Object.assign({}, o.mix, { vinyl: o.vinyl })); e.setBpm(o.bpm);
  for (const [k, g] of Object.entries(o.gains || {})) { const L = e.layer(k); L.bus.gain.value = g; L.rev.gain.value = g; L.dly.gain.value = g; }
  const evs = o.events.slice().sort((a, b) => a.t - b.t);
  let ix = 0;
  const feed = upTo => { while (ix < evs.length && evs[ix].t < upTo) { const x = evs[ix++]; e.play({ v: x.v }, x.t, x.dur, x.key); } };
  if (o.hp && o.hp.length) { const f = e.djHP.frequency; f.cancelScheduledValues(0); f.setValueAtTime(o.hp[0][1], 0); for (const [t, hz] of o.hp) f.linearRampToValueAtTime(hz, t); }
  e.out.gain.setValueAtTime(1, o.len + .2); e.out.gain.linearRampToValueAtTime(0, secs);
  feed(CH + .5);
  const chunked = typeof ctx.suspend === 'function';
  if (chunked) for (let at = CH; at < secs; at += CH) {
    const a = at;
    ctx.suspend(a).then(() => { feed(a + CH + .5); if (o.onProgress) o.onProgress(a / secs); ctx.resume(); }).catch(() => { feed(Infinity); ctx.resume(); });
  } else feed(Infinity);
  const buf = await ctx.startRendering();
  return { buf, len: o.len, unknown: [...e.unknown] };
}
// Exportar, paso 2: pasa la mezcla por el master (rápido, se repite hasta llegar al volumen objetivo)
async function masterOffline(dry, o, makeupDb) {
  const ctx = new OfflineAudioContext(2, dry.length, dry.sampleRate), e = new Engine(ctx, true);
  e.setMaster(Object.assign({}, o.master, { on: true })); e.setMix({ low: o.mix.low, high: o.mix.high });
  e.makeup.gain.value = dbg(makeupDb || 0);
  const src = ctx.createBufferSource(); src.buffer = dry; src.connect(e.mHP); src.start(0);
  return ctx.startRendering();
}
function rmsDb(buf, secs) {
  const n = Math.min(buf.length, Math.floor(secs * buf.sampleRate)); let s = 0;
  for (let ch = 0; ch < buf.numberOfChannels; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < n; i += 2) s += d[i] * d[i]; }
  return 10 * Math.log10(s / (n / 2 * buf.numberOfChannels) + 1e-12);
}
function peak(buf) { let p = 0; for (let ch = 0; ch < buf.numberOfChannels; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > p) p = a; } } return p; }

G.SBA = { SAMPLES, INSTB, loadInst, Engine, renderOffline, renderEvents, masterOffline, rmsDb, peak, CHAR, DRUM, SYN, ALIAS, mtof, dbg };
})(window);
