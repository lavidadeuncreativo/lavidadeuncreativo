/* Script de la landing de CodeDaw (sacado del <script> en línea del zip para cumplir la CSP del sitio). */
{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
// enlace al repositorio: cámbialo cuando exista
const REPO = '';
if (REPO) { const r = $('repo'); r.href = REPO; r.textContent = 'Ver en GitHub'; r.removeAttribute('aria-disabled'); }

if (window.SBD) { window.SBD.init($('dots'), () => null); }
const ink = () => getComputedStyle(document.body).color;
new MutationObserver(() => window.SBD && window.SBD.setInk(ink())).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => window.SBD && window.SBD.setInk(ink()));
requestAnimationFrame(() => window.SBD && window.SBD.setInk(ink()));

// funciones, cada una con su dibujito de puntos
const FEATS = [
  ['Todo en una sola vista', 'Arriba ves la forma de tu canción completa; abajo editas lo que tocaste. Empieza desde cero o con una idea: hipnótico, reggaetón alternativo, boom bap o house melódico.', 'song'],
  ['Notas sin saber teoría', 'Una rejilla de puntos en tu escala: tócala para escribir bajos y melodías. Todo lo que escribes ya está en tono.', 'roll'],
  ['Juega con tu voz', 'Grábala o súbela del celular. Afínala a la escala, hazle armonías y coros, pícala en trozos o vuélvela robot, ardilla o radio vieja.', 'rec'],
  ['Instrumentos reales', 'Piano, Rhodes, guitarras de nylon y eléctrica, sax, trompeta, cuerdas, coro, batería acústica, congas, güiro y claves, además de 11 bajos.', 'bass'],
  ['Una canción completa', 'Intro, subida, groove, break, drop y outro, con barridos, platillos y el filtro de la subida automáticos.', 'wave'],
  ['Revisa tu master', 'Mide el volumen como Spotify, el balance y el estéreo, y te dice cómo se va a oír en celular, audífonos, bocina, carro y club. Luego MP3 o WAV.', 'meter']
];
$('feats').innerHTML = FEATS.map(([t, p, k]) => `<article class="f"><canvas data-k="${k}" aria-hidden="true"></canvas><h3>${t}</h3><p>${p}</p></article>`).join('');
function drawFeat(cv, t) {
  const w = cv.clientWidth, h = cv.clientHeight; if (!w) return;
  const dpr = Math.min(2, devicePixelRatio || 1); if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h); c.fillStyle = ink();
  const g = 8, cols = Math.floor(w / g), rows = Math.floor(h / g), k = cv.dataset.k;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const x = i * g + g / 2, y = j * g + g / 2, nx = i / cols, ny = j / rows; let v = 0;
    if (k === 'wave') v = 1 - Math.abs(ny - .5 - .3 * Math.sin(nx * 7 + t * 1.2)) * 4;
    if (k === 'roll') { const step = Math.floor(nx * 16), deg = [3, 5, 2, 6, 3, 1, 4, 2, 5, 3, 6, 4, 2, 5, 3, 1][step]; v = Math.abs(j - deg) < .6 && (i % Math.max(1, Math.round(cols / 16))) === 0 ? 1 : .12; if (step === Math.floor((t * 2) % 16)) v = Math.max(v, .45); }
    if (k === 'rec') { const a = Math.abs(Math.sin(nx * 23 + t * 3)) * (.4 + .6 * Math.abs(Math.sin(nx * 4 - t))); v = Math.abs(ny - .5) < a * .45 ? .9 : .1; }
    if (k === 'bass') v = ny > .55 + .25 * Math.sin(nx * 3 + t) * Math.exp(-((nx * 8 + t * 2) % 8) / 3) ? .9 : .12;
    if (k === 'song') { const sec = [0, .17, .25, .5, .67, .92, 1], si = sec.findIndex((s, q) => nx >= s && nx < sec[q + 1]), on = [[1, 0, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1], [1, 1, 1], [1, 0, 0]][si] || [0, 0, 0]; v = on[Math.min(2, Math.floor(ny * 3))] ? .9 : .12; if (Math.abs(nx - (t * .08) % 1) < .012) v = 1; }
    if (k === 'meter') { const lvl = .35 + .45 * Math.abs(Math.sin(nx * 2.4 + t * 1.6)); v = (1 - ny) < lvl ? .9 : .12; }
    v = Math.max(0, Math.min(1, v)); if (v < .05) continue;
    c.globalAlpha = .18 + .82 * v; c.beginPath(); c.arc(x, y, .9 + v * 2.2, 0, 6.3); c.fill();
  }
  c.globalAlpha = 1;
}
const fcv = [...document.querySelectorAll('.f canvas')];
let vis = true;
new IntersectionObserver(es => { vis = es.some(e => e.isIntersecting); }).observe($('feats'));
let last = 0;
(function loopF(now) { if (vis && now - last > 50) { last = now; fcv.forEach(cv => drawFeat(cv, still ? 0 : now / 1000)); } if (!still) requestAnimationFrame(loopF); })(0);
if (still) fcv.forEach(cv => drawFeat(cv, 0));

// fragmento de código que se ilumina como si sonara
const SNIP = [
  ['c', '// Ojos de arena · E hijaz'], ['', 'bpm(122)'], ['', ''],
  ['k', 'bombo', ': s("', ['bd:3*4'], '").gain(1)'],
  ['k', 'darbuka', ': s("', ['doum', '~', '~', 'doum', '~', '~', 'doum', '~'], '").gain(.6)'],
  ['k', 'bajo', ': n("', ['~', '0', '~', '0', '~', '0', '~', '0'], '").scale("E1:hijaz").s("moog")'],
  ['k', 'ney', ': n("', ['0', '1', '4', '~', '5', '4', '1', '~'], '").slow(2).s("ney").room(.5)'],
  ['k', 'voz', ': s("', ['audio1'], '").struct("x").slow(2).speed(.98)']
];
let atoms = [];
$('snip').innerHTML = SNIP.map(l => {
  if (l[0] === 'c') return `<span class="c">${esc(l[1])}</span>`;
  if (l.length < 4) return esc(l[1]);
  const ids = l[3].map(a => { atoms.push(a); return `<span class="a" data-i="${atoms.length - 1}">${esc(a)}</span>`; }).join(' ');
  return `<span class="k">${esc(l[1])}</span>${esc(l[2])}${ids}${esc(l[4])}`;
}).join('\n');
const spans = [...$('snip').querySelectorAll('.a')];
let tk = 0;
if (!still) setInterval(() => {
  tk++; spans.forEach(s => s.classList.remove('on'));
  let base = 0;
  for (const l of SNIP) { if (l.length < 4) continue; const n = l[3].length, step = l[1] === 'ney' ? Math.floor(tk / 2) : tk; const i = n === 1 ? (tk % 4 === 0 ? 0 : -1) : step % n; if (i >= 0 && l[3][i] !== '~') spans[base + i].classList.add('on'); base += n; }
}, 246);

// calificaciones: cada persona guarda la suya en ratings/<su id>
let stars = 0, db = null, me = null, mine = null;
$('stars').innerHTML = [1, 2, 3, 4, 5].map(n => `<button type="button" role="radio" aria-checked="false" aria-label="${n} de 5" data-n="${n}"><i></i></button>`).join('');
function paintStars() { $('stars').querySelectorAll('button').forEach(b => { const n = +b.dataset.n; b.classList.toggle('on', n <= stars); b.setAttribute('aria-checked', n === stars); }); $('send').disabled = !stars || !db || !me; }
$('stars').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; stars = +b.dataset.n; paintStars(); $('rMsg').textContent = db && me ? `${stars} de 5 · listo para enviar` : 'Inicia sesión en claude.ai para calificar'; });
$('stars').addEventListener('keydown', e => { const k = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (!k) return; e.preventDefault(); stars = Math.max(1, Math.min(5, (stars || 0) + k)); paintStars(); $('stars').querySelector(`[data-n="${stars}"]`).focus(); });
function render(rows) {
  const list = rows.filter(r => r && r.stars >= 1 && r.stars <= 5);
  if (!list.length) { $('avg').textContent = '–'; $('cnt').textContent = 'Todavía no hay calificaciones. Sé la primera persona.'; $('bars').innerHTML = ''; $('cm').innerHTML = ''; return; }
  const sum = list.reduce((a, r) => a + r.stars, 0), avg = sum / list.length;
  $('avg').textContent = avg.toFixed(1).replace('.', ',');
  $('cnt').textContent = `de 5 · ${list.length} ${list.length === 1 ? 'calificación' : 'calificaciones'}`;
  $('bars').innerHTML = [5, 4, 3, 2, 1].map(n => { const c = list.filter(r => r.stars === n).length; return `<div><span>${n}</span><i><b style="width:${c / list.length * 100}%"></b></i><span>${c}</span></div>`; }).join('');
  const com = list.filter(r => typeof r.text === 'string' && r.text.trim()).sort((a, b) => (b.t || 0) - (a.t || 0)).slice(0, 4);
  $('cm').innerHTML = com.map(r => `<div><span>${'●'.repeat(r.stars)}${'○'.repeat(5 - r.stars)}</span>${esc(r.text.trim().slice(0, 280))}</div>`).join('');
}
$('form').addEventListener('submit', async e => {
  e.preventDefault();
  if (!stars || !db || !me) return;
  $('send').disabled = true; $('rMsg').textContent = 'Guardando…';
  try { await db.doc('ratings/' + me).set({ stars, text: $('txt').value.trim().slice(0, 280), t: Date.now() }); $('rMsg').textContent = mine ? 'Actualizaste tu calificación. ¡Gracias!' : '¡Gracias! Tu calificación ya cuenta.'; mine = true; }
  catch (err) { $('rMsg').textContent = 'No se pudo guardar. Puede que tu acceso a esta página sea solo de lectura.'; }
  $('send').disabled = false;
});
(async () => {
  try {
    if (!window.claude || !window.claude.use) { const sec = document.querySelector('section.rate'); if (sec) sec.hidden = true; return; }
    const [d, u] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
    if (!d) { $('rMsg').textContent = 'Inicia sesión en claude.ai para ver y dejar calificaciones'; return; }
    db = d; me = u ? await u.id() : null;
    const timer = setTimeout(() => { if ($('cnt').textContent.startsWith('Todavía')) $('cnt').textContent = 'No se pudieron cargar las calificaciones ahora'; }, 10000);
    db.collection('ratings').onSnapshot(snap => {
      clearTimeout(timer);
      const rows = snap.docs.map(x => { try { return x.data(); } catch (e) { return null; } });
      render(rows);
      if (me && !mine) { const doc = snap.docs.find(x => x.id === me); if (doc) { const r = doc.data(); mine = true; stars = r.stars || 0; $('txt').value = r.text || ''; $('rMsg').textContent = 'Ya calificaste. Puedes cambiar tu calificación.'; } }
      paintStars();
    }, () => { clearTimeout(timer); $('cnt').textContent = 'No se pudieron cargar las calificaciones'; });
    paintStars();
  } catch (e) { $('rMsg').textContent = 'Las calificaciones no están disponibles aquí'; }
})();
}
