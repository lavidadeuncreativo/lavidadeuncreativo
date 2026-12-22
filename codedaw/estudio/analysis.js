// CodeDaw · revisión del master: volumen integrado (LUFS, ITU-R BS.1770), pico, dinámica, estéreo,
// balance de frecuencias y cómo se va a oír en cada tipo de dispositivo.
(function (G) {
'use strict';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const db = x => 10 * Math.log10(Math.max(x, 1e-12));

function biquad(c, x) {
  const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const v = x[i], o = c.b0 * v + c.b1 * x1 + c.b2 * x2 - c.a1 * y1 - c.a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = o; y[i] = o; }
  return y;
}
function norm(c) { return { b0: c.b0 / c.a0, b1: c.b1 / c.a0, b2: c.b2 / c.a0, a1: c.a1 / c.a0, a2: c.a2 / c.a0 }; }
// filtros K de BS.1770, calculados para la frecuencia de muestreo del audio
function kFilters(sr) {
  let G1 = 3.999843853973347, Q = 0.7071752369554196, fc = 1681.974450955533;
  let A = Math.pow(10, G1 / 40), w = 2 * Math.PI * fc / sr, al = Math.sin(w) / (2 * Q), cs = Math.cos(w), sA = 2 * Math.sqrt(A) * al;
  const shelf = norm({ b0: A * ((A + 1) + (A - 1) * cs + sA), b1: -2 * A * ((A - 1) + (A + 1) * cs), b2: A * ((A + 1) + (A - 1) * cs - sA), a0: (A + 1) - (A - 1) * cs + sA, a1: 2 * ((A - 1) - (A + 1) * cs), a2: (A + 1) - (A - 1) * cs - sA });
  fc = 38.13547087602444; Q = 0.5003270373238773; w = 2 * Math.PI * fc / sr; al = Math.sin(w) / (2 * Q); cs = Math.cos(w);
  const hp = norm({ b0: (1 + cs) / 2, b1: -(1 + cs), b2: (1 + cs) / 2, a0: 1 + al, a1: -2 * cs, a2: 1 - al });
  return [shelf, hp];
}
function lufs(chs, sr) {
  const [sh, hp] = kFilters(sr), k = chs.map(x => biquad(hp, biquad(sh, x)));
  const blk = Math.round(.4 * sr), hop = Math.round(.1 * sr), n = chs[0].length, pw = [];
  if (n < blk) return { I: -70, S: -70 };
  // potencia acumulada para sacar cada bloque rápido
  const cum = k.map(x => { const c = new Float64Array(x.length + 1); for (let i = 0; i < x.length; i++) c[i + 1] = c[i] + x[i] * x[i]; return c; });
  for (let a = 0; a + blk <= n; a += hop) { let z = 0; for (const c of cum) z += (c[a + blk] - c[a]) / blk; pw.push(z); }
  const L = z => -0.691 + db(z);
  const g1 = pw.filter(z => L(z) > -70); if (!g1.length) return { I: -70, S: -70 };
  const rel = L(g1.reduce((a, b) => a + b, 0) / g1.length) - 10;
  const g2 = g1.filter(z => L(z) > rel);
  // volumen de corto plazo (3 s) más alto, para saber cuánto empuja el drop
  const sb = Math.round(3 * sr); let S = -70;
  if (n >= sb) for (let a = 0; a + sb <= n; a += Math.round(sr)) { let z = 0; for (const c of cum) z += (c[a + sb] - c[a]) / sb; S = Math.max(S, L(z)); }
  return { I: L(g2.reduce((a, b) => a + b, 0) / g2.length), S };
}
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let j = 0; j < len / 2; j++) { const a = i + j, b = a + len / 2, tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr; re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti; const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr; } }
  }
}
// bandas: nombre, desde, hasta, nivel de referencia por octava (curva típica de un master actual)
const BANDS = [['sub', 'Sub', 20, 60, 3], ['low', 'Graves', 60, 250, 3.5], ['mid', 'Medios', 250, 2000, 0], ['pres', 'Presencia', 2000, 6000, -5], ['air', 'Brillo', 6000, 16000, -6]];
function spectrum(mono, sr) {
  const N = 4096, win = new Float64Array(N); for (let i = 0; i < N; i++) win[i] = .5 - .5 * Math.cos(2 * Math.PI * i / (N - 1));
  const acc = new Float64Array(N / 2), re = new Float64Array(N), im = new Float64Array(N), cnt = Math.min(360, Math.max(1, Math.floor(mono.length / N)));
  const step = (mono.length - N) / Math.max(1, cnt - 1); let used = 0;
  for (let w = 0; w < cnt; w++) {
    const a = Math.floor(w * step); let e = 0;
    for (let i = 0; i < N; i++) { const v = mono[a + i] || 0; re[i] = v * win[i]; im[i] = 0; e += v * v; }
    if (e / N < 1e-7) continue;
    fft(re, im); used++;
    for (let i = 0; i < N / 2; i++) acc[i] += re[i] * re[i] + im[i] * im[i];
  }
  const hz = sr / N, lv = {};
  for (const [k, , f0, f1] of BANDS) { let s = 0; for (let i = Math.max(1, Math.ceil(f0 / hz)); i <= Math.min(N / 2 - 1, Math.floor(f1 / hz)); i++) s += acc[i]; lv[k] = db(s / Math.max(1, used)) - db(Math.log2(f1 / f0)); }
  const mm = BANDS.reduce((a, b) => a + lv[b[0]], 0) / BANDS.length, mt = BANDS.reduce((a, b) => a + b[4], 0) / BANDS.length, diff = {};
  for (const [k, , , , t] of BANDS) diff[k] = (lv[k] - mm) - (t - mt);
  return diff;
}
function onePoleLP(x, sr, fc) { const a = Math.exp(-2 * Math.PI * fc / sr), y = new Float32Array(x.length); let z = 0; for (let i = 0; i < x.length; i++) { z = (1 - a) * x[i] + a * z; y[i] = z; } return y; }
function corr(l, r) { let lr = 0, ll = 0, rr = 0; for (let i = 0; i < l.length; i += 2) { lr += l[i] * r[i]; ll += l[i] * l[i]; rr += r[i] * r[i]; } return ll && rr ? lr / Math.sqrt(ll * rr) : 1; }

function analyze(buf) {
  const sr = buf.sampleRate, l = buf.getChannelData(0), r = buf.numberOfChannels > 1 ? buf.getChannelData(1) : l, n = l.length;
  let pk = 0, ms = 0; for (let i = 0; i < n; i++) { const a = Math.abs(l[i]), b = Math.abs(r[i]); if (a > pk) pk = a; if (b > pk) pk = b; ms += (l[i] * l[i] + r[i] * r[i]) / 2; }
  // pico real aproximado: interpola entre muestras donde la señal está cerca del tope
  let tp = pk;
  for (const x of [l, r]) for (let i = 1; i < n - 2; i++) { if (Math.abs(x[i]) < pk * .7) continue; for (const t of [.25, .5, .75]) { const p0 = x[i - 1], p1 = x[i], p2 = x[i + 1], p3 = x[i + 2], v = p1 + .5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0))); if (Math.abs(v) > tp) tp = Math.abs(v); } }
  const L = lufs([l, r], sr), mono = new Float32Array(n); for (let i = 0; i < n; i++) mono[i] = (l[i] + r[i]) * .5;
  const lowL = onePoleLP(onePoleLP(l, sr, 120), sr, 120), lowR = onePoleLP(onePoleLP(r, sr, 120), sr, 120);
  const peak = 20 * Math.log10(Math.max(tp, 1e-9));
  return { lufs: L.I, short: L.S, peak, plr: peak - L.I, rms: db(ms / n), corr: corr(l, r), lowCorr: corr(lowL, lowR), bands: spectrum(mono, sr), dur: n / sr };
}

// qué tan bien se va a oír en cada lugar, con un consejo concreto
function verdicts(a) {
  const b = a.bands, out = [], add = (k, n, st, t) => out.push({ k, n, st, t });
  // plataformas
  if (a.lufs > -12.5) add('spotify', 'Spotify y YouTube', a.plr < 5.8 ? 'ojo' : 'ok', `Te la van a bajar ${(a.lufs + 14).toFixed(1)} dB para igualarla con las demás.${a.plr < 5.8 ? ' Como está muy apretada, sonará más plana que otras canciones.' : ' No pasa nada: conserva su pegada.'}`);
  else if (a.lufs < -16.5) add('spotify', 'Spotify y YouTube', 'ojo', `Va a sonar más bajita que otras canciones (${a.lufs.toFixed(1)} LUFS). Sube la intensidad del master o usa el carácter Fuerte.`);
  else add('spotify', 'Spotify y YouTube', 'ok', 'En el punto. Sonará al mismo volumen que todo lo demás de la playlist.');
  // celular
  if (b.low < -5 && b.sub > -2) add('cel', 'Celular', 'ojo', 'Casi todo tu bajo vive debajo de 60 Hz y la bocina del celular no llega ahí. Prueba el bajo Goma, Ácido o Eléctrico, o súbele distorsión para que se oiga.');
  else if (b.pres < -4.5) add('cel', 'Celular', 'ojo', 'Le faltan medios-agudos: en el celular se oirá apagada. Sube Brillo en la mezcla o abre el filtro de la melodía.');
  else if (b.mid > 4.5) add('cel', 'Celular', 'ojo', 'Muchos medios: en el celular puede sonar a lata. Baja un poco los acordes o la voz.');
  else add('cel', 'Celular', 'ok', 'Se entienden el bajo, la melodía y la voz aunque la bocina sea chiquita.');
  // laptop
  if (b.sub > 5 && b.low < -3) add('laptop', 'Laptop', 'ojo', 'Gran parte de la fuerza está en el sub y las bocinas de laptop no lo reproducen: se oirá vacía.');
  else if (b.pres > 4) add('laptop', 'Laptop', 'ojo', 'Mucha presencia: en laptop puede sonar chillona. Baja Brillo o usa el master Cálido.');
  else add('laptop', 'Laptop', 'ok', 'Equilibrada para bocinas de computadora.');
  // audífonos
  if (a.corr < 0) add('audif', 'Audífonos', 'mal', 'Los canales izquierdo y derecho se cancelan entre sí. Quita el paneo extremo o los efectos de estéreo muy abiertos.');
  else if (a.corr < .25) add('audif', 'Audífonos', 'ojo', 'Muy abierta: en audífonos se siente rara y en mono pierde cosas.');
  else if (b.air > 4.5) add('audif', 'Audífonos', 'ojo', 'Muy brillante: cansa después de un rato. Baja Brillo uno o dos puntos.');
  else add('audif', 'Audífonos', 'ok', 'El estéreo y los detalles se oyen bien, sin cansar.');
  // bocina bluetooth
  if (a.peak > -.5) add('bocina', 'Bocina Bluetooth', 'ojo', 'El pico está pegado al tope: la bocina puede distorsionar. Deja al menos 1 dB de aire.');
  else if (b.sub + b.low > 8) add('bocina', 'Bocina Bluetooth', 'ojo', 'Demasiados graves: la bocina se satura y la mezcla “bombea”. Baja Graves en la mezcla.');
  else add('bocina', 'Bocina Bluetooth', 'ok', 'Aguanta bien el volumen alto de una bocina portátil.');
  // carro
  if (b.sub > 5.5) add('carro', 'Carro', 'ojo', 'En el carro va a retumbar: el sub está muy arriba. Baja el volumen del bajo o el control de Graves.');
  else if (b.sub + b.low < -6) add('carro', 'Carro', 'ojo', 'Se va a sentir delgada en el carro. Sube el bajo o el control de Graves.');
  else add('carro', 'Carro', 'ok', 'Buen golpe de graves sin que retumbe.');
  // club
  if (a.lowCorr < .85) add('club', 'Club', 'ojo', 'El bajo no está en el centro: en un sistema de club se pierde fuerza. Quita el paneo del bajo y del bombo.');
  else if (a.plr < 5.5) add('club', 'Club', 'ojo', 'Muy apretada: el DJ no podrá subirla sin que se rompa. Usa el master Limpio o baja la intensidad.');
  else if (b.sub < -6) add('club', 'Club', 'ojo', 'Le falta sub para un sistema grande. Prueba el bajo 808 o Sub.');
  else add('club', 'Club', 'ok', 'Lista para un sistema grande: bajo centrado y con espacio para respirar.');
  let sc = 100; for (const d of out) sc -= d.st === 'mal' ? 22 : d.st === 'ojo' ? 9 : 0;
  sc -= a.lufs < -16 ? (-16 - a.lufs) * 3 : a.lufs > -8 ? (a.lufs + 8) * 3 : 0;
  sc = Math.round(clamp(sc, 20, 100));
  return { score: sc, label: sc >= 88 ? 'Lista para publicar' : sc >= 72 ? 'Casi lista' : 'Hay que ajustar algunas cosas', devices: out };
}
G.SBM = { analyze, verdicts, BANDS, lufs };
})(window);
