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
  // redobles de hats: casi todo normal, y al final de algunos medios compases 2, 3 o 4 golpes
  function rollos(r) {
    const o = new Array(16).fill(1);
    for (const j of [6, 7, 14, 15, 11, 3]) if (chance(r, .35)) o[j] = pick(r, [2, 3, 3, 4]);
    return o;
  }
  // notas fijas en pasos fijos (para bajos que no deben sonar al azar)
  function fijo(m) { const o = new Array(16).fill(null); for (const k in m) o[k] = m[k]; return o; }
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
    { id: 'latin', n: 'Latín oscuro', d: 'Dembow lento con 808 que se desliza, voces picadas con eco, campanas y atmósfera oscura.', gen(r) {
      const bpm = between(r, 88, 98), mitad = chance(r, .3);
      return { bpm, root: pick(r, ['A', 'C', 'D', 'E', 'F#', 'G', 'G#']), scale: pick(r, ['phrygian', 'minor', 'harmonicminor']), prog: pick(r, PROG.oscuro), vinyl: chance(r, .25), master: 'fuerte',
        els: [
          { type: 'bombo', inst: pick(r, ['bdt', 'bd:2']), steps: mitad ? pick(r, ['x.........x.....', 'x......x..x.....']) : pick(r, ['x...x...x...x...', 'x.....x.x...x...']), on: ON.ritmo, duck: .45 },
          { type: 'caja', inst: pick(r, ['sdt', 'k_rim', 'k_snare']), steps: mitad ? '........x.......' : adorna(r, pick(r, ['...x..x....x..x.', '...x..x...x..x..']), .06, [15, 9]), on: ON.base, fx: { room: .3 } },
          { type: 'hats', inst: pick(r, ['hh', 'k_hh']), steps: pick(r, ['x.x.x.x.x.x.x.x.', '..x...x...x...x.', 'x.xxx.x.x.xxx.x.']), rolls: mitad ? rollos(r) : null, on: ON.ritmo, fx: { room: .15 } },
          { type: 'shaker', inst: pick(r, ['k_maracas', 'sh']), steps: pick(r, ['x.xxx.xxx.xxx.xx', '..x...x...x...x.']), on: ON.base },
          { type: 'bajo', inst: '808', notes: linea(r, { pasos: [0, 3, 6, 8, 11, 14], notas: [0, 0, 0, -1, 4, -3, 7], dens: .6, repite: .45 }), leg: 6, glide: .08, on: ON.ritmo, fx: { drive: pick(r, [.25, .35, .45]) } },
          { type: 'voz', inst: 'vox', notes: linea(r, { pasos: [0, 2, 3, 6, 8, 10, 11, 14], notas: [0, 2, 4, 7, 4, 2, -1], dens: .55, salto: 4 }), vowel: pick(r, ['a', 'o', 'u']), v: 1, on: ON.arriba, fx: { delay: .45, room: .6 } },
          { type: 'arp', inst: pick(r, ['bell', 'pluck', 'i_harp']), v: pick(r, [0, 2, 3]), on: ON.final, fx: { delay: .4, room: .5, cut: .7 } },
          { type: 'pad', inst: pick(r, ['pad', 'i_choir']), v: pick(r, [0, 1, 3]), on: ON.fondo, fx: { cut: .5, room: .75 } },
          { type: 'guitarra', inst: pick(r, ['i_nylon', 'i_eguitar']), v: pick(r, [0, 3]), on: ['intro', 'break'], fx: { delay: .35, room: .5, cut: .7 } }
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
          { type: 'bajo', inst: '808', notes: linea(r, { pasos: [0, 7, 10], notas: [0, 0, -1, -3, 4], dens: .6, repite: .5 }), leg: 8, glide: .08, on: ON.ritmo, fx: { drive: pick(r, [.3, .45, .6]) } },
          { type: 'solista', inst: pick(r, ['i_nylon', 'i_steel', 'i_piano']), notes: linea(r, { pasos: [0, 2, 4, 6, 8, 10, 12, 14], notas: [0, 2, 4, 7, 4, 2, -1], dens: .8, salto: 4 }), on: ON.todo, fx: { room: .4, crush: pick(r, [0, .3]) } },
          { type: 'pad', inst: pick(r, ['pad', 'i_strings', 'i_choir']), v: pick(r, [0, 1]), on: ON.fondo, fx: { cut: .5, room: .7 } }
        ] };
    } },
    { id: 'bounce', n: 'Big room latino', d: 'Bombo de festival, bajo que rebota a contratiempo, percusión latina y un drop con supersaw.', gen(r) {
      const bpm = between(r, 126, 128);
      return { bpm, root: pick(r, ['F', 'G', 'A', 'A#', 'C', 'D']), scale: pick(r, ['minor', 'phrygian', 'harmonicminor']), prog: pick(r, ['<0 0 -2 -3>', '<0 -2 -3 -4>', '<0 5 3 4>', '<0 -3 -2 -2>']), vinyl: false, master: 'fuerte',
        els: [
          { type: 'bombo', inst: 'bdx', steps: 'x...x...x...x...', on: ['subida', 'groove', 'drop'], duck: .7 },
          { type: 'clap', inst: 'cpx', steps: adorna(r, '....x.......x...', .05, [15]), on: ['groove', 'drop'], fx: { room: .35 } },
          { type: 'hats', inst: pick(r, ['oh', 'k_oh']), steps: '..x...x...x...x.', on: ['subida', 'groove', 'drop'] },
          { type: 'latina', inst: pick(r, ['k_guiro2', 'k_cowbell', 'k_agogo']), steps: pick(r, ['x..x..x...x.x...', '..x...x...x...x.', 'x.xxx.xxx.xxx.xx']), on: ['groove', 'drop'] },
          { type: 'conga', inst: pick(r, ['k_conga', 'k_bongo', 'k_timbal']), steps: pick(r, ['x..x..x.....x...', '..x..x....x..x..']), on: ['intro', 'groove', 'break'], fx: { room: .2 } },
          { type: 'bajo', inst: 'bounce', notes: fijo(pick(r, [{ 2: 0, 6: 0, 10: 0, 14: 0 }, { 2: 0, 6: 7, 10: 0, 14: 5 }, { 2: 0, 3: 0, 6: 0, 10: 0, 11: 7, 14: 0 }])), on: ['drop'], fx: { drive: .2 } },
          { type: 'mel', inst: 'supersaw', notes: linea(r, { pasos: [0, 3, 6, 8, 10, 12, 14], notas: [0, 2, 4, 7, 4, 2, 5], dens: .7, salto: 4, cierra: 0 }), v: 2, on: ['drop'], fx: { room: .3, delay: .15 } },
          { type: 'pad', inst: pick(r, ['pad', 'strings']), v: pick(r, [0, 1]), on: ['intro', 'subida', 'break'], fx: { room: .7 } },
          { type: 'arp', inst: 'pluck', v: pick(r, [0, 1]), on: ['subida', 'break'], fx: { delay: .4, cut: .75 } }
        ] };
    } },
    { id: 'tumbada', n: 'Cumbia tumbada', d: 'Al estilo de Monterrey: acordeón al frente, güiro, bajo que camina, requinto y un 808 de corrido tumbado.', gen(r) {
      const bpm = between(r, 84, 96);
      return { bpm, root: pick(r, ['A', 'B', 'C#', 'D', 'E', 'F#']), scale: pick(r, ['minor', 'harmonicminor']), prog: pick(r, ['<0 0 4 4>', '<0 -2 -3 4>', '<0 3 4 0>', '<0 5 4 0>']), vinyl: chance(r, .2), master: 'calido',
        els: [
          { type: 'bombo', inst: pick(r, ['bdt', 'k_kick']), steps: pick(r, ['x.......x.......', 'x.....x.x.......', 'x.......x.....x.']), on: ON.ritmo, duck: .3 },
          { type: 'caja', inst: pick(r, ['k_rim', 'k_snare']), steps: pick(r, ['....x.......x...', '....x..x....x...']), on: ON.base },
          { type: 'latina', inst: 'k_guiro2', steps: pick(r, ['x.xxx.xxx.xxx.xx', 'x.x.x.xxx.x.x.xx']), on: ON.ritmo },
          { type: 'conga', inst: pick(r, ['k_conga', 'k_bongo']), steps: pick(r, ['..x..x.x..x..x.x', 'x..x..x.x..x..x.', '..x...xx..x...xx']), on: ON.todo, fx: { room: .2 } },
          { type: 'bajo', inst: pick(r, ['808', 'i_ebass']), notes: fijo(pick(r, [{ 0: 0, 6: 4, 8: 0, 14: 4 }, { 0: 0, 4: 4, 8: 0, 12: 4, 14: 5 }, { 0: 0, 3: 0, 8: 4, 11: 4 }])), leg: 3, glide: .06, on: ON.ritmo },
          { type: 'guitarra', inst: pick(r, ['i_steel', 'i_nylon']), v: pick(r, [1, 2]), on: ON.todo, fx: { room: .25 } },
          { type: 'solista', inst: pick(r, ['i_accordion', 'i_accordion', 'i_accordion', 'i_nylon']), notes: linea(r, { pasos: [0, 1, 2, 3, 4, 6, 8, 9, 10, 11, 12, 14], notas: [0, 2, 3, 4, 5, 7, 4, 2, -1], dens: .7, salto: 2 }), on: ON.final, fx: { room: .3 } },
          { type: 'piano', inst: 'i_accordion', v: pick(r, [0, 1]), on: ['intro', 'groove', 'break', 'outro'], fx: { room: .3 } }
        ] };
    } },
    { id: 'xxx', n: 'Trap oscuro', d: 'Melancólico y oscuro: campana o pluck triste, 808 distorsionado que se desliza, hats con redobles y textura lo-fi.', gen(r) {
      const bpm = between(r, 68, 80);
      return { bpm, root: pick(r, ['C', 'C#', 'D#', 'F', 'G#', 'A', 'B']), scale: pick(r, ['minor', 'phrygian', 'harmonicminor']), prog: pick(r, PROG.triste), vinyl: chance(r, .7), master: 'fuerte',
        els: [
          { type: 'bombo', inst: 'bdt', steps: pick(r, ['x.........x.....', 'x......x..x.....', 'x.........x..x..', 'x..x......x.....']), on: ON.ritmo, duck: .35 },
          { type: 'caja', inst: pick(r, ['sdt', 'k_snare']), steps: '........x.......', on: ON.base, fx: { room: .35 } },
          { type: 'clap', inst: pick(r, ['cpx', 'snap']), steps: '........x.......', on: ['drop'], fx: { room: .4 } },
          { type: 'hats', inst: pick(r, ['hh', 'k_hh']), steps: pick(r, ['xxxxxxxxxxxxxxxx', 'x.x.x.x.x.x.x.x.', 'x.xxx.x.x.xxx.x.']), rolls: rollos(r), on: ON.ritmo },
          { type: 'bajo', inst: '808', notes: linea(r, { pasos: [0, 3, 7, 10, 13], notas: [0, 0, -1, -3, 4, 7, -2], dens: .65, repite: .45 }), leg: 8, glide: .09, on: ON.ritmo, fx: { drive: pick(r, [.5, .65, .8]) } },
          { type: 'mel', inst: pick(r, ['bell', 'pluck', 'i_harp', 'i_marimba']), notes: linea(r, { pasos: [0, 3, 6, 8, 10, 12, 14], notas: [0, 2, 3, 4, 7, 4, -1, -2], dens: .7, salto: 3, cierra: 0 }), v: 1, on: ON.todo, fx: { room: .6, delay: .3, cut: .8 } },
          { type: 'solista', inst: pick(r, ['i_piano', 'i_nylon', 'i_eguitar']), notes: linea(r, { pasos: [0, 4, 8, 12], notas: [0, 2, 4, -1, -3], dens: .7, salto: 3 }), on: ['break', 'drop'], fx: { room: .5, crush: pick(r, [0, .25, .4]), cut: .7 } },
          { type: 'pad', inst: pick(r, ['pad', 'i_choir', 'i_strings']), v: pick(r, [0, 1]), on: ON.fondo, fx: { cut: .45, room: .8 } }
        ] };
    } },
    { id: 'funk', n: 'Funk brasileño', d: 'El que está de moda: tamborzão, 808 bien sucio, cencerro tipo phonk y voces cortadas.', gen(r) {
      const bpm = pick(r, [130, 130, 135, 140, 145]);
      return { bpm, root: pick(r, ['C', 'D', 'E', 'F', 'G', 'A']), scale: pick(r, ['minor', 'phrygian']), prog: pick(r, ['<0 0 0 0>', '<0 0 -2 -2>', '<0 -1 0 -2>', '<0 3 0 -2>']), vinyl: chance(r, .2), master: 'fuerte',
        els: [
          { type: 'bombo', inst: pick(r, ['bdt', 'bdx']), steps: pick(r, ['x..x..x...x..x..', 'x.....x...x.....', 'x..x..x.x..x....', 'x..x....x..x..x.']), on: ON.ritmo, duck: .5 },
          { type: 'doum', inst: 'tom', steps: pick(r, ['...x..x....x..x.', '..x..x....x..x..', '...x..x.x.....x.']), on: ON.ritmo, fx: { room: .15 } },
          { type: 'clap', inst: pick(r, ['cpx', 'k_clap']), steps: pick(r, ['....x.......x...', '....x..x....x...', '...x..x....x..x.']), on: ON.base, fx: { room: .25 } },
          { type: 'hats', inst: pick(r, ['hh', 'k_hh']), steps: pick(r, ['x.x.x.x.x.x.x.x.', '..x...x...x...x.']), on: ['groove', 'drop'] },
          { type: 'bajo', inst: '808', notes: fijo(pick(r, [{ 0: 0, 3: 0, 6: 0, 10: 0 }, { 0: 0, 6: 0, 10: -2 }, { 0: 0, 3: 0, 6: 3, 10: 0, 13: -2 }])), leg: 2, glide: .06, on: ON.ritmo, fx: { drive: pick(r, [.6, .75, .85]) } },
          { type: 'mel', inst: 'cowbell', notes: linea(r, { pasos: [0, 2, 3, 5, 6, 8, 10, 11, 13, 14], notas: [0, 2, 3, 4, 7, 5, 3, -1], dens: .8, salto: 4 }), v: 2, on: ['groove', 'drop'], fx: { room: .2, delay: .15 } },
          { type: 'voz', inst: 'vox', notes: linea(r, { pasos: [0, 4, 8, 12], notas: [0, 0, 2, -1], dens: .6 }), vowel: pick(r, ['a', 'e', 'o']), v: 0, on: ['break', 'drop'], fx: { delay: .3, room: .4 } },
          { type: 'pad', inst: 'pad', v: pick(r, [0, 1]), on: ['intro', 'break'], fx: { cut: .5, room: .7 } }
        ] };
    } },
    { id: 'boomduro', n: 'Boom bap duro', d: 'Bombo y caja que pegan, piano oscuro con polvo, contrabajo y vinilo. Para rapear encima.', gen(r) {
      const bpm = between(r, 86, 94);
      return { bpm, root: pick(r, ['C', 'D', 'E', 'F', 'G', 'A']), scale: pick(r, ['minor', 'harmonicminor', 'dorian']), prog: pick(r, ['<0 -2 -3 -2>', '<0 3 -2 4>', '<0 0 -1 -1>', '<0 5 3 -2>']), vinyl: true, master: 'fuerte',
        els: [
          { type: 'bombo', inst: pick(r, ['k_kick', 'bdt']), steps: adorna(r, pick(r, ['x.......x.x.....', 'x......xx.......', 'x.x.......x..x..', 'x.......x...x.x.']), .06, [3, 14]), on: ON.ritmo, fx: { drive: .35 } },
          { type: 'caja', inst: pick(r, ['k_snare2', 'k_snare', 'sdt']), steps: adorna(r, '....x.......x...', .05, [7, 15]), on: ON.base, fx: { room: .25, drive: .2 } },
          { type: 'hats', inst: pick(r, ['k_hh', 'k_hhp']), steps: adorna(r, pick(r, ['x.x.x.x.x.x.x.x.', 'x.xxx.x.x.xxx.x.']), .08), on: ON.ritmo, fx: { crush: .3 } },
          { type: 'bajo', inst: pick(r, ['i_upright', 'warm', 'i_ebass']), notes: linea(r, { pasos: [0, 3, 7, 8, 10, 14], notas: [0, 0, -1, 2, -3, 4], dens: .7, salto: 4 }), on: ON.ritmo, fx: { cut: .6 } },
          { type: 'piano', inst: pick(r, ['i_piano', 'i_rhodes']), v: pick(r, [0, 2, 3]), on: ON.todo, fx: { crush: pick(r, [.3, .45]), cut: .7, room: .25 } },
          { type: 'solista', inst: pick(r, ['i_strings', 'i_trumpet', 'i_flute', 'i_piano']), notes: linea(r, { pasos: [0, 4, 6, 8, 12], notas: [0, 2, 3, 4, -1], dens: .5, salto: 3 }), on: ['break', 'drop'], fx: { room: .4, crush: .3 } }
        ] };
    } },
    { id: 'relax', n: 'Relax', d: 'Muy tranquilo y cálido: guitarras con eco, congas suaves, marimba, bajo redondo y atmósfera.', gen(r) {
      const bpm = between(r, 100, 116);
      return { bpm, root: pick(r, ['D', 'E', 'F#', 'A', 'B', 'C#']), scale: pick(r, ['minor', 'dorian', 'major']), prog: pick(r, PROG.emotivo.concat(PROG.soul)), vinyl: chance(r, .3), master: 'calido',
        els: [
          { type: 'bombo', inst: pick(r, ['bd:3', 'k_kick']), steps: pick(r, ['x...x...x...x...', 'x.......x.......']), on: ['groove', 'drop'], duck: .2 },
          { type: 'conga', inst: pick(r, ['k_conga', 'k_bongo']), steps: pick(r, ['..x..x.x..x..x.x', 'x..x..x.....x...', '...x..x...x...x.']), on: ON.todo, fx: { room: .3 } },
          { type: 'shaker', inst: pick(r, ['k_maracas', 'k_cabasa', 'sh']), steps: pick(r, ['x.xxx.xxx.xxx.xx', '..x...x...x...x.']), on: ['groove', 'drop'] },
          { type: 'bajo', inst: pick(r, ['warm', 'i_upright', 'sub']), notes: linea(r, { pasos: [0, 6, 8, 11, 14], notas: [0, 0, 4, 2, -1], dens: .6, salto: 4 }), on: ['groove', 'break', 'drop'] },
          { type: 'guitarra', inst: pick(r, ['i_nylon', 'i_eguitar', 'i_steel']), v: 0, on: ON.todo, fx: { delay: .45, room: .55, cut: .8 } },
          { type: 'solista', inst: pick(r, ['i_eguitar', 'i_nylon', 'i_marimba']), notes: linea(r, { pasos: [0, 3, 6, 8, 11, 14], notas: [0, 2, 4, 7, 4, 2, 9], dens: .5, salto: 3 }), on: ['break', 'drop', 'outro'], fx: { delay: .5, room: .6 } },
          { type: 'arp', inst: pick(r, ['i_marimba', 'i_harp', 'keys']), v: pick(r, [2, 3]), on: ['groove', 'drop'], fx: { delay: .35, room: .4 } },
          { type: 'pad', inst: pick(r, ['pad', 'i_strings']), v: pick(r, [1, 3]), on: ON.fondo, fx: { room: .75, cut: .55 } }
        ] };
    } },
    { id: 'jazz20', n: 'Jazz de los 20', d: 'Charleston con swing: piano stride, sax que improvisa, contrabajo que camina, escobillas y disco viejo.', gen(r) {
      const bpm = between(r, 168, 200), sw = .9, stride = Math.max(0, (window.SB_EL && SB_EL.piano.vars.findIndex(v => v[0] === 'Stride')) || 0);
      return { bpm, root: pick(r, ['C', 'F', 'G', 'A#', 'D#']), scale: pick(r, ['major', 'dorian']), prog: pick(r, ['<0 5 1 4>', '<0 3 1 4>', '<0 0 3 3 0 0 4 4>', '<0 5 3 4>']), vinyl: true, master: 'calido',
        els: [
          { type: 'bombo', inst: 'k_kick', steps: pick(r, ['x.....x.........', 'x.......x.......']), on: ON.ritmo, fx: { cut: .6 } },
          { type: 'caja', inst: pick(r, ['k_snare', 'k_rim']), steps: adorna(r, '....x.......x...', .12, [6, 10, 14]), on: ON.base, fx: { room: .2, cut: .7 } },
          { type: 'hats', inst: 'k_ride', steps: pick(r, ['x...x.x.x...x.x.', 'x.x.x.x.x.x.x.x.']), swing: sw, on: ON.todo, fx: { cut: .75 } },
          { type: 'bajo', inst: 'i_upright', notes: fijo(pick(r, [{ 0: 0, 4: 2, 8: 4, 12: 5 }, { 0: 0, 4: 4, 8: 5, 12: 6 }, { 0: 0, 4: -1, 8: -3, 12: -2 }, { 0: 0, 4: 2, 8: 3, 12: 4 }])), on: ON.todo },
          { type: 'piano', inst: 'i_piano', v: stride, swing: sw, on: ON.todo, fx: { room: .2, crush: .25, cut: .8 } },
          { type: 'solista', inst: pick(r, ['i_tenorsax', 'i_altosax', 'i_trumpet']), notes: linea(r, { pasos: [0, 2, 3, 5, 6, 8, 10, 11, 13, 14], notas: [0, 2, 4, 5, 7, 6, 4, 2, -1], dens: .65, salto: 3 }), swing: sw, on: ['groove', 'break', 'drop'], fx: { room: .3, cut: .8 } }
        ] };
    } }
  ];
  window.SB_ESTILOS = ESTILOS;
  window.SB_AZAR = { pick, chance, between, linea, adorna };
})();
