// CodeDaw · estilos que se arman al azar. Cada vez que tocas un estilo sale una canción distinta
// (batería, bajo, acordes y melodía nuevos), siempre dentro de las reglas de ese estilo.
// Son estilos de sonido, no copias: no hay melodías, letras ni samples de canciones reales.
(function () {
  'use strict';
  // utilidades de azar
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  const chance = (r, p) => r() < p;
  const between = (r, a, b) => a + Math.floor(r() * (b - a + 1));
  const S = s => s.replace(/\s/g, '');
  // agrega golpes sueltos (ghost notes) a un patrón de 16 pasos sin tocar los que ya suenan
  function adorna(r, pat, p, solo) {
    const a = [...S(pat)];
    for (let i = 0; i < 16; i++) if (a[i] === '.' && (!solo || solo.includes(i)) && chance(r, p)) a[i] = 'x';
    return a.join('');
  }
  // notas: grados de la escala (0 = tónica del acorde del compás). null = silencio
  function linea(r, o) {
    const out = new Array(16).fill(null), pasos = o.pasos, notas = o.notas;
    let ult = pick(r, notas);
    for (const i of pasos) {
      if (i !== pasos[0] && !chance(r, o.dens == null ? .8 : o.dens)) continue;
      let n = chance(r, o.repite || .35) ? ult : pick(r, notas);
      if (o.salto && Math.abs(n - ult) > o.salto) n = ult + Math.sign(n - ult) * o.salto;
      out[i] = n; ult = n;
    }
    if (o.cierra != null && chance(r, .6)) { const k = pasos[pasos.length - 1]; out[k] = o.cierra; }
    return out;
  }
  const PROG = {
    oscuro: ['<0 -2 -3 -2>', '<0 -1 -2 -1>', '<0 0 -2 -3>', '<0 5 3 -2>', '<0 -2 0 -3>'],
    emotivo: ['<0 5 3 4>', '<0 3 5 4>', '<5 3 0 4>', '<0 4 5 3>', '<3 4 0 0>'],
    soul: ['<0 3 1 4>', '<0 -2 3 4>', '<1 4 0 0>', '<0 5 1 4>', '<0 3 -1 -2>'],
    blues: ['<0 0 0 0 3 3 0 0 4 3 0 4>', '<0 3 0 0 3 3 0 0 4 3 0 0>'],
    reggae: ['<0 3>', '<0 -2 3 4>', '<0 0 3 3>', '<0 4 3 0>', '<0 5 3 4>'],
    triste: ['<0 5 3 4>', '<0 -2 -3 -4>', '<0 3 5 3>', '<5 3 0 -1>', '<0 -2 3 -2>']
  };
  const ON = { // en qué partes entra cada sonido (tipos de parte)
    base: ['groove', 'drop'], todo: ['intro', 'subida', 'groove', 'break', 'drop', 'outro'], ritmo: ['subida', 'groove', 'drop'],
    fondo: ['intro', 'break', 'drop', 'outro'], arriba: ['groove', 'break', 'drop'], final: ['break', 'drop']
  };

  const ESTILOS = [
    { id: 'latin', n: 'Latín oscuro', d: 'Dembow lento, 808 largo, guitarra con eco y atmósfera oscura.', gen(r) {
      const bpm = between(r, 86, 96);
      return { bpm, root: pick(r, ['A', 'C', 'D', 'E', 'F#', 'G']), scale: pick(r, ['phrygian', 'minor', 'harmonicminor']), prog: pick(r, PROG.oscuro), vinyl: chance(r, .3),
        els: [
          { type: 'bombo', inst: pick(r, ['bd:0', 'bd:2', 'k_kick']), steps: pick(r, ['x...x...x...x...', 'x.....x.x...x...', 'x...x...x..x x...']), on: ON.ritmo },
          { type: 'caja', inst: pick(r, ['k_rim', 'k_snare', 'sd']), steps: adorna(r, pick(r, ['...x..x....x..x.', '...x..x...x..x..', '...x..x.......x.']), .08, [15, 9]), on: ON.base },
          { type: 'hats', inst: pick(r, ['k_hh', 'hh:1', 'k_hhp']), steps: adorna(r, pick(r, ['x.x.x.x.x.x.x.x.', '..x...x...x...x.', 'x.xxx.x.x.xxx.x.']), .15, [13, 14, 15]), on: ON.ritmo, fx: { room: .2 } },
          { type: 'shaker', inst: pick(r, ['k_maracas', 'sh', 'k_cabasa']), steps: pick(r, ['x.xxx.xxx.xxx.xx', '..x...x...x...x.']), on: ON.base },
          { type: 'bajo', inst: '808', notes: linea(r, { pasos: [0, 6, 8, 11, 14], notas: [0, 0, 0, -1, 4, -3], dens: .55, repite: .5 }), on: ON.ritmo, fx: { drive: pick(r, [0, .15, .3]) } },
          { type: 'guitarra', inst: pick(r, ['i_nylon', 'i_eguitar']), v: pick(r, [0, 3, 4]), on: ON.todo, fx: { delay: pick(r, [.25, .35, .45]), room: .45, cut: .7 } },
          { type: 'pad', inst: pick(r, ['pad', 'i_choir']), v: pick(r, [0, 1, 3]), on: ON.fondo, fx: { cut: .55, room: .7 } },
          { type: 'mel', inst: pick(r, ['pluck', 'i_flute', 'ney']), notes: linea(r, { pasos: [0, 3, 6, 8, 10, 12, 14], notas: [0, 1, 2, 4, -1, -2], dens: .5, salto: 3 }), on: ON.final, fx: { delay: .4, room: .55 } }
        ] };
    } },
    { id: 'garage', n: 'Garage emotivo', d: 'Bombo que empuja, claps, bajo grave, voces picadas y acordes que levantan.', gen(r) {
      const bpm = between(r, 128, 134);
      return { bpm, root: pick(r, ['C', 'D', 'F', 'G', 'A#', 'G#']), scale: pick(r, ['major', 'minor', 'dorian']), prog: pick(r, PROG.emotivo), vinyl: false,
        els: [
          { type: 'bombo', inst: pick(r, ['bd:3', 'bd:0']), steps: pick(r, ['x...x...x...x...', 'x.......x.x.....', 'x...x...x...x..x', 'x.....x...x.....']), on: ON.ritmo },
          { type: 'clap', inst: pick(r, ['cp', 'k_clap']), steps: adorna(r, pick(r, ['....x.......x...', '....x.......x..x']), .06, [7, 15]), on: ON.base, fx: { room: .35 } },
          { type: 'hats', inst: pick(r, ['hh', 'oh', 'k_oh']), steps: adorna(r, pick(r, ['..x...x...x...x.', '..x..xx...x..x.x', 'x.xxx.xxx.xxx.xx']), .1), on: ON.ritmo },
          { type: 'bajo', inst: pick(r, ['sub', 'reese', 'warm']), notes: linea(r, { pasos: [0, 3, 6, 8, 10, 13, 14], notas: [0, 0, 4, -3, 2, 7], dens: .6 }), on: ON.ritmo },
          { type: 'piano', inst: pick(r, ['i_piano', 'i_rhodes']), v: pick(r, [0, 1, 4]), on: ON.todo, fx: { room: .35 } },
          { type: 'voz', inst: 'vox', notes: linea(r, { pasos: [0, 2, 4, 6, 8, 10, 12, 14], notas: [0, 2, 4, 7, 4, 2], dens: .65, salto: 4 }), vowel: pick(r, ['a', 'o', 'e']), v: 1, on: ON.arriba, fx: { delay: .35, room: .5 } },
          { type: 'pad', inst: pick(r, ['strings', 'pad']), v: 1, on: ['intro', 'break', 'outro'], fx: { room: .7 } },
          { type: 'arp', inst: pick(r, ['pluck', 'keys', 'i_harp']), v: pick(r, [0, 1, 3]), on: ['subida', 'drop'], fx: { delay: .35, cut: .75 } }
        ] };
    } },
    { id: 'boombap', n: 'Boom bap soul', d: 'Batería real con swing, contrabajo, Rhodes y un solo de sax o flauta.', gen(r) {
      const bpm = between(r, 82, 92);
      return { bpm, root: pick(r, ['D', 'E', 'F', 'A', 'C#']), scale: pick(r, ['dorian', 'minor']), prog: pick(r, PROG.soul), vinyl: true,
        els: [
          { type: 'bombo', inst: 'k_kick', steps: adorna(r, pick(r, ['x.......x.x.....', 'x......xx.......', 'x.x.......x.....', 'x.......x...x..x']), .08, [3, 10, 14]), on: ON.ritmo },
          { type: 'caja', inst: pick(r, ['k_snare', 'k_snare2']), steps: adorna(r, '....x.......x...', .1, [7, 9, 15]), on: ON.base },
          { type: 'hats', inst: pick(r, ['k_hh', 'k_hhp']), steps: adorna(r, pick(r, ['x.x.x.x.x.x.x.x.', 'x.xxx.x.x.xxx.x.']), .1), on: ON.ritmo },
          { type: 'bajo', inst: pick(r, ['i_upright', 'i_ebass']), notes: linea(r, { pasos: [0, 3, 6, 8, 10, 14], notas: [0, 0, 4, 2, -1, 3], dens: .7, salto: 4 }), on: ON.ritmo },
          { type: 'piano', inst: pick(r, ['i_rhodes', 'i_piano']), v: pick(r, [0, 2, 3]), on: ON.todo, fx: { room: .3, cut: .8 } },
          { type: 'solista', inst: pick(r, ['i_tenorsax', 'i_altosax', 'i_flute', 'i_trumpet']), notes: linea(r, { pasos: [0, 2, 3, 5, 7, 8, 10, 11, 13, 15], notas: [0, 2, 3, 4, 6, 7, -1], dens: .45, salto: 3 }), on: ON.final }
        ] };
    } },
    { id: 'organo', n: 'Soul de órgano 60s', d: 'Órgano que hace el riff, blues de 12 compases, guitarra cortante y batería con swing.', gen(r) {
      const bpm = between(r, 126, 140);
      return { bpm, root: pick(r, ['F', 'G', 'A', 'C']), scale: pick(r, ['dorian', 'major']), prog: pick(r, PROG.blues), vinyl: chance(r, .5),
        els: [
          { type: 'bombo', inst: 'k_kick', steps: pick(r, ['x.......x.......', 'x.....x.x.......', 'x.......x.....x.']), on: ON.ritmo },
          { type: 'caja', inst: 'k_snare', steps: adorna(r, '....x.......x...', .08, [6, 14]), on: ON.base },
          { type: 'hats', inst: pick(r, ['k_ride', 'k_hh']), steps: pick(r, ['x.xxx.xxx.xxx.xx', 'x..xx..xx..xx..x', 'x.x.x.x.x.x.x.x.']), on: ON.ritmo },
          { type: 'bajo', inst: pick(r, ['i_upright', 'i_ebass']), notes: linea(r, { pasos: [0, 3, 4, 6, 8, 11, 12, 14], notas: [0, 2, 4, 5, 4, 2, 0], dens: .75, repite: .2, salto: 2 }), on: ON.todo },
          { type: 'solista', inst: 'i_organ', notes: linea(r, { pasos: [0, 2, 3, 6, 8, 10, 11, 14], notas: [0, 2, 3, 4, 7, 6], dens: .7, salto: 3, cierra: 0 }), on: ON.todo },
          { type: 'guitarra', inst: 'i_eguitar', v: pick(r, [1, 2]), on: ON.base, fx: { room: .25 } },
          { type: 'piano', inst: 'i_organ', v: pick(r, [0, 3]), on: ['intro', 'break', 'outro'] }
        ] };
    } },
    { id: 'reggae', n: 'Reggae', d: 'One drop, bajo que canta, guitarra a contratiempo y órgano burbujeando.', gen(r) {
      const bpm = between(r, 68, 80);
      return { bpm, root: pick(r, ['A', 'C', 'D', 'E', 'G']), scale: pick(r, ['major', 'minor', 'dorian']), prog: pick(r, PROG.reggae), vinyl: chance(r, .3),
        els: [
          { type: 'bombo', inst: pick(r, ['k_kick', 'bd:2']), steps: pick(r, ['........x.......', '........x.....x.', 'x.......x.......']), on: ON.ritmo },
          { type: 'caja', inst: 'k_rim', steps: adorna(r, '........x.......', .06, [14, 15]), on: ON.base },
          { type: 'hats', inst: 'k_hh', steps: adorna(r, pick(r, ['x.x.x.x.x.x.x.x.', '..x...x...x...x.']), .08), on: ON.ritmo },
          { type: 'bajo', inst: pick(r, ['i_ebass', 'warm', 'bass']), notes: linea(r, { pasos: [0, 2, 4, 6, 8, 10, 11, 12, 14], notas: [0, 2, 4, 5, 4, 0, -1], dens: .6, salto: 3 }), on: ON.todo, fx: { cut: .6 } },
          { type: 'guitarra', inst: pick(r, ['i_eguitar', 'i_steel']), v: 5, on: ON.todo, fx: { room: .3 } },
          { type: 'piano', inst: 'i_organ', v: 5, on: ON.arriba },
          { type: 'solista', inst: pick(r, ['i_trumpet', 'i_altosax', 'i_flute', 'i_marimba']), notes: linea(r, { pasos: [0, 3, 6, 8, 11, 14], notas: [0, 2, 4, 5, 7], dens: .5, salto: 3 }), on: ON.final, fx: { delay: .3 } }
        ] };
    } },
    { id: 'trap', n: 'Trap melancólico', d: 'Guitarra o piano triste, 808 que distorsiona, hats rápidos y mucho espacio.', gen(r) {
      const bpm = between(r, 70, 82);
      return { bpm, root: pick(r, ['C#', 'D#', 'F', 'G#', 'A', 'B']), scale: pick(r, ['minor', 'harmonicminor', 'phrygian']), prog: pick(r, PROG.triste), vinyl: chance(r, .4),
        els: [
          { type: 'bombo', inst: pick(r, ['bd:2', 'k_kick']), steps: pick(r, ['x.........x.....', 'x......x..x.....', 'x.........x..x..']), on: ON.ritmo },
          { type: 'clap', inst: pick(r, ['cp', 'k_clap', 'snap']), steps: '........x.......', on: ON.base, fx: { room: .4 } },
          { type: 'hats', inst: pick(r, ['hh', 'k_hh']), steps: adorna(r, pick(r, ['x.x.x.x.x.x.x.x.', 'x.x.x.xxx.x.x.xx', 'xxxxx.x.x.x.xxxx']), .12), on: ON.ritmo },
          { type: 'bajo', inst: '808', notes: linea(r, { pasos: [0, 7, 10], notas: [0, 0, -1, -3, 4], dens: .6, repite: .5 }), on: ON.ritmo, fx: { drive: pick(r, [.3, .45, .6]) } },
          { type: 'solista', inst: pick(r, ['i_nylon', 'i_steel', 'i_piano']), notes: linea(r, { pasos: [0, 2, 4, 6, 8, 10, 12, 14], notas: [0, 2, 4, 7, 4, 2, -1], dens: .8, salto: 4 }), on: ON.todo, fx: { room: .4, crush: pick(r, [0, .3]) } },
          { type: 'pad', inst: pick(r, ['pad', 'i_strings', 'i_choir']), v: pick(r, [0, 1]), on: ON.fondo, fx: { cut: .5, room: .7 } }
        ] };
    } }
  ];
  window.SB_ESTILOS = ESTILOS;
  window.SB_AZAR = { pick, chance, between, linea, adorna };
})();
