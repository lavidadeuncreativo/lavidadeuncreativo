/* RawCast · landing: teleprompter de muestra, timecode, medidor y prueba con tu cámara */
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const LINES = [
    ['Gancho', 'Hoy te enseño cómo grabo mis videos sin instalar nada.', 'Todo pasa en esta pestaña del navegador.'],
    ['Teleprompter', 'Leo mi guion aquí arriba, junto al lente.', 'Si quiero improvisar, lo apago con la T.'],
    ['Imagen y audio', 'Le pongo un look de cine en vivo', 'y reviso que mi micrófono no sature.'],
    ['Cierre', 'Grabo, edito y exporto en vertical.', 'Y mis videos nunca salen de mi compu.']
  ];
  const pc = $('#prC');
  pc.innerHTML = LINES.map(b => `<div class="h">${b[0]}</div>` + b.slice(1).map(l => `<p>${l}</p>`).join('')).join('') + LINES.slice(0, 1).map(b => `<div class="h">${b[0]}</div>` + b.slice(1).map(l => `<p>${l}</p>`).join('')).join('');
  const looks = ['Cine', 'Cálido', 'Noche', 'Película', 'Natural', 'EVYM'];
  let y = 0, t0 = performance.now(), last = t0, lk = 0, lkT = t0, lvl = .3;
  const tc = $('#tcL'), lv = $('#lvl'), lkL = $('#lkL');
  function frame(t) {
    const dt = Math.min(80, t - last); last = t;
    if (!reduce) { y += dt * .022; const H = pc.querySelectorAll('.h')[LINES.length].offsetTop; if (y >= H) y -= H; pc.style.transform = `translate3d(0,${-y + 40}px,0)`; }
    const s = Math.floor((t - t0) / 1000), p = n => String(n).padStart(2, '0');
    tc.textContent = `00:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`;
    const target = .35 + Math.abs(Math.sin(t / 170) * Math.sin(t / 530)) * .5;
    lvl += (target - lvl) * .3; lv.style.width = (lvl * 100).toFixed(1) + '%';
    if (t - lkT > 3200) { lkT = t; lk = (lk + 1) % looks.length; lkL.textContent = 'Look: ' + looks[lk]; }
    requestAnimationFrame(frame);
  }
  if (reduce) pc.style.transform = 'translate3d(0,40px,0)';
  requestAnimationFrame(frame);

  /* Ver con mi cámara: solo vista previa local, no se graba ni se sube nada */
  const btn = $('#tryBtn'), v = $('#tryV'), box = $('#monIn');
  let st = null;
  btn.addEventListener('click', async () => {
    if (st) { st.getTracks().forEach(x => x.stop()); st = null; v.srcObject = null; box.classList.remove('live'); btn.textContent = 'Ver con mi cámara'; return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { btn.textContent = 'Tu navegador no deja usar la cámara aquí'; return; }
    try {
      st = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
      v.srcObject = st; await v.play().catch(() => {});
      box.classList.add('live'); btn.textContent = 'Apagar cámara';
    } catch (e) { btn.textContent = 'No se pudo abrir la cámara'; st = null; }
  });
})();
