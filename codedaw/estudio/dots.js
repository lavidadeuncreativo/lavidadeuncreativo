// Sintétiko · visualizador de puntos (halftone)
// Una rejilla de puntos cuyo tamaño sale de un campo de ruido que fluye y del audio.
// Los puntos se disuelven hacia el centro para dejar libre el título.
(function (G) {
'use strict';
const D = { holes: null, cv: null, ctx: null, getAna: null, buf: null, run: false, vis: true, bands: new Float32Array(64), kick: 0, last: 0, still: false, t0: performance.now(), ink: '#111', energy: 0 };
// ruido de valor 2D barato y suave
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y) => .6 * vnoise(x, y) + .3 * vnoise(x * 2.1, y * 2.1) + .1 * vnoise(x * 4.3, y * 4.3);
function init(cv, getAna) {
  D.cv = cv; D.ctx = cv.getContext('2d'); D.getAna = getAna; D.still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  new IntersectionObserver(es => { D.vis = es[0].isIntersecting; if (D.vis) wake(); }).observe(cv);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  wake();
}
function setInk(c) { D.ink = c; wake(); }
// huecos donde no van puntos: [{ x, y, rx, ry }] en fracciones del canvas
function setHoles(h) { D.holes = h; wake(); }
function readAudio() {
  const a = D.getAna && D.getAna();
  if (!a) { for (let i = 0; i < 64; i++) D.bands[i] *= .92; D.kick *= .9; D.energy *= .95; return; }
  if (!D.buf || D.buf.length !== a.frequencyBinCount) D.buf = new Uint8Array(a.frequencyBinCount);
  a.getByteFrequencyData(D.buf);
  const n = D.buf.length; let e = 0;
  for (let i = 0; i < 64; i++) {
    const f0 = Math.floor(Math.pow(n * .7, i / 64)), f1 = Math.max(f0 + 1, Math.floor(Math.pow(n * .7, (i + 1) / 64)));
    let m = 0; for (let k = f0; k < f1; k++) m = Math.max(m, D.buf[k]);
    const v = m / 255; D.bands[i] += (v - D.bands[i]) * (v > D.bands[i] ? .5 : .12); e += D.bands[i];
  }
  D.energy = e / 64;
  const b = (D.buf[1] + D.buf[2] + D.buf[3]) / 765;
  if (b - D.last > .07) D.kick = 1;
  D.last = b; D.kick *= .88;
}
function frame() {
  const cv = D.cv, c = D.ctx, dpr = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight;
  if (!W || !H) return;
  if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
  readAudio();
  const t = D.still ? 0 : (performance.now() - D.t0) / 1000, gap = W < 600 ? 8 : 9, cols = Math.ceil(W / gap), rows = Math.ceil(H / gap), rmax = gap * .4;
  const cx = W / 2, cy = H * .46, live = D.energy > .02;
  c.fillStyle = D.ink;
  for (let j = 0; j < rows; j++) {
    const y = j * gap + gap / 2, ny = y / H;
    for (let i = 0; i < cols; i++) {
      const x = i * gap + gap / 2, nx = x / W;
      // ola de terreno que fluye hacia la derecha
      let f = fbm(nx * 3.2 - t * .06, ny * 2.4 + t * .02);
      const wave = Math.sin(nx * 5 + t * .4) * .08;
      f = (f - .46 + wave) * 2 + (1 - ny) * -.12;
      // el audio levanta las columnas según su frecuencia
      const band = D.bands[Math.min(63, Math.floor(nx * 64))] || 0;
      f += band * Math.max(0, 1 - Math.abs(ny - .55) * 1.6) * .55 + D.kick * .1 * (1 - ny);
      // hueco para el título y orillas que se desvanecen
      let hole = 1;
      if (D.holes) { for (const q of D.holes) { const hx = (x - q.x * W) / (W * q.rx), hy = (y - q.y * H) / (H * q.ry); hole = Math.min(hole, Math.sqrt(hx * hx + hy * hy)); } }
      else { const dx = (x - cx) / (W * .28), dy = (y - cy) / (H * .34); hole = Math.min(1, Math.sqrt(dx * dx + dy * dy)); }
      const edge = Math.min(1, ny * 6, (1 - ny) * 5);
      const v = f * (.08 + .92 * hole * hole) * edge;
      if (v < .2) continue;
      const r = Math.min(rmax, rmax * (v - .2) * 1.15);
      if (r < .45) continue;
      c.globalAlpha = Math.min(1, .2 + v * .8);
      c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill();
    }
  }
  c.globalAlpha = 1;
  return live;
}
function wake() {
  if (D.run || !D.cv) return;
  D.run = true;
  let last = 0;
  const loop = now => {
    if (!D.vis || document.hidden) { D.run = false; return; }
    if (now - last > 30) { last = now; frame(); }
    if (D.still) { D.run = false; return; }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
function snapshot(ink) { const old = D.ink; if (ink) D.ink = ink; frame(); const u = D.cv.toDataURL('image/png'); D.ink = old; return u; }
G.SBD = { init, setInk, setHoles, snapshot };
})(window);
