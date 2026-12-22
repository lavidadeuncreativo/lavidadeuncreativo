/* Juego de la página 404: un avión de papel que vuela entre columnas, al estilo del dinosaurio de Chrome sin internet.
   Toca, haz clic o presiona espacio para subir. Cada columna que pasas suma un punto; el récord se guarda en el
   navegador ("lvdc-avion-record"). Con "reducir movimiento" se queda quieto y solo arranca si tocas "Jugar".
   Sin librerías y sin scripts en línea (CSP del sitio). */
(function () {
  "use strict";
  var cv = document.getElementById("avion"); if (!cv) return;
  var ctx = cv.getContext("2d");
  var btn = document.getElementById("avion-jugar");
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var KEY = "lvdc-avion-record";
  var record = 0; try { record = +localStorage.getItem(KEY) || 0; } catch (e) {}
  var css = getComputedStyle(document.body);
  var INK = (css.getPropertyValue("--ink") || "#111").trim() || "#111";
  var ROJO = (css.getPropertyValue("--g") || "#C8361F").trim() || "#C8361F";
  var MUT = (css.getPropertyValue("--mut") || "#6b6b6b").trim() || "#6b6b6b";
  var CARD = (css.getPropertyValue("--card") || "#fff").trim() || "#fff";

  /* Mundo en unidades fijas (720 x 360) y se escala al tamaño real del lienzo */
  var W = 720, H = 360, esc = 1, dpr = 1;
  function medir() {
    var w = cv.clientWidth || W; dpr = Math.min(2, window.devicePixelRatio || 1);
    esc = w / W; cv.width = Math.round(w * dpr); cv.height = Math.round(H * esc * dpr);
    cv.style.height = Math.round(H * esc) + "px";
    pintar();
  }

  var estado = "listo", avion, cols, nubes, puntos, vel, tPrev = 0, anim = 0, choque = 0;
  function reiniciar() {
    avion = { x: 150, y: H / 2, vy: 0, giro: 0 };
    cols = []; puntos = 0; vel = 170; choque = 0;
    nubes = [0, 1, 2, 3].map(function (i) { return { x: i * 220 + 60, y: 40 + (i * 53) % 120, w: 70 + (i * 37) % 50 }; });
    for (var i = 0; i < 3; i++) cols.push(nuevaCol(W + 120 + i * 260));
  }
  function nuevaCol(x) {
    var hueco = Math.max(118, 150 - puntos * 1.5);
    var c = 40 + Math.random() * (H - 80 - hueco);
    return { x: x, arriba: c, abajo: c + hueco, ancho: 54, pasada: false };
  }

  function subir() {
    if (estado === "fin") { if (Date.now() - choque < 450) return; reiniciar(); estado = "juega"; }
    else if (estado === "listo") { estado = "juega"; }
    avion.vy = -330;
    if (!anim) { tPrev = 0; anim = requestAnimationFrame(cuadro); }
  }

  function cuadro(t) {
    anim = 0;
    var dt = tPrev ? Math.min(0.033, (t - tPrev) / 1000) : 0; tPrev = t;
    if (estado === "juega" && !document.hidden) mover(dt);
    pintar();
    if (estado === "juega") anim = requestAnimationFrame(cuadro);
  }

  function mover(dt) {
    vel += dt * 3;
    avion.vy += 900 * dt; avion.y += avion.vy * dt;
    avion.giro = Math.max(-0.5, Math.min(0.9, avion.vy / 520));
    nubes.forEach(function (n) { n.x -= vel * 0.25 * dt; if (n.x + n.w < 0) { n.x = W + 20; n.y = 30 + Math.random() * 130; } });
    for (var i = 0; i < cols.length; i++) {
      var c = cols[i]; c.x -= vel * dt;
      if (!c.pasada && c.x + c.ancho < avion.x) { c.pasada = true; puntos++; }
    }
    if (cols[0].x + cols[0].ancho < -10) { cols.shift(); cols.push(nuevaCol(cols[cols.length - 1].x + 260)); }
    /* Choques: contra el suelo, el techo o una columna (caja del avión un poco más chica que el dibujo) */
    var r = 13, chocó = avion.y + r > H - 22 || avion.y - r < 0;
    cols.forEach(function (c) {
      if (avion.x + r > c.x && avion.x - r < c.x + c.ancho && (avion.y - r < c.arriba || avion.y + r > c.abajo)) chocó = true;
    });
    if (chocó) {
      estado = "fin"; choque = Date.now();
      if (puntos > record) { record = puntos; try { localStorage.setItem(KEY, String(record)); } catch (e) {} }
    }
  }

  function dibujarAvion(x, y, giro) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(giro);
    ctx.lineJoin = "round"; ctx.lineWidth = 2;
    ctx.fillStyle = CARD; ctx.strokeStyle = INK;
    ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(-20, -14); ctx.lineTo(-10, 0); ctx.lineTo(-20, 13); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = ROJO;
    ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(-10, 0); ctx.lineTo(-16, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function pintar() {
    if (!avion) reiniciar();
    ctx.setTransform(dpr * esc, 0, 0, dpr * esc, 0, 0);
    ctx.clearRect(0, 0, W, H);
    /* Puntitos de fondo, como hoja punteada */
    ctx.fillStyle = INK; ctx.globalAlpha = 0.09;
    for (var gx = 12; gx < W; gx += 24) for (var gy = 12; gy < H - 22; gy += 24) { ctx.beginPath(); ctx.arc(gx, gy, 1.1, 0, 6.3); ctx.fill(); }
    ctx.globalAlpha = 1;
    /* Nubes de línea */
    ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.globalAlpha = 0.35;
    nubes.forEach(function (n) { ctx.beginPath(); ctx.ellipse(n.x + n.w / 2, n.y, n.w / 2, 11, 0, 0, 6.3); ctx.stroke(); });
    ctx.globalAlpha = 1;
    /* Columnas: hojas apiladas con borde de tinta */
    cols.forEach(function (c) {
      [[0, c.arriba], [c.abajo, H - 22 - c.abajo]].forEach(function (p) {
        ctx.fillStyle = CARD; ctx.strokeStyle = INK; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.rect(c.x, p[0], c.ancho, p[1]); ctx.fill(); ctx.stroke();
        ctx.lineWidth = 1; ctx.globalAlpha = 0.3;
        for (var ly = p[0] + 10; ly < p[0] + p[1] - 4; ly += 10) { ctx.beginPath(); ctx.moveTo(c.x + 8, ly); ctx.lineTo(c.x + c.ancho - 8, ly); ctx.stroke(); }
        ctx.globalAlpha = 1;
      });
    });
    /* Suelo */
    ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, H - 22); ctx.lineTo(W, H - 22); ctx.stroke();
    dibujarAvion(avion.x, avion.y, avion.giro);
    /* Marcador */
    ctx.fillStyle = INK; ctx.font = "600 15px 'IBM Plex Mono', ui-monospace, monospace"; ctx.textBaseline = "top";
    ctx.textAlign = "left"; ctx.fillText(String(puntos).padStart(3, "0"), 16, 14);
    ctx.textAlign = "right"; ctx.fillStyle = MUT; ctx.fillText("Récord " + String(record).padStart(3, "0"), W - 16, 14);
    /* Mensajes */
    if (estado !== "juega") {
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillStyle = CARD; ctx.globalAlpha = 0.9; ctx.fillRect(W / 2 - 210, H / 2 - 40, 420, 80); ctx.globalAlpha = 1;
      ctx.fillStyle = INK; ctx.font = "600 17px Figtree, system-ui, sans-serif";
      ctx.fillText(estado === "listo" ? "Toca o presiona espacio para volar" : "¡Chocaste! " + puntos + (puntos === 1 ? " punto" : " puntos"), W / 2, H / 2 - 10);
      ctx.fillStyle = MUT; ctx.font = "500 13px Figtree, system-ui, sans-serif";
      ctx.fillText(estado === "listo" ? "Esquiva las columnas mientras encuentras tu camino" : "Toca para intentar de nuevo", W / 2, H / 2 + 16);
    }
  }

  cv.addEventListener("pointerdown", function (e) { e.preventDefault(); if (reduce && estado === "listo" && !jugarOk) return; subir(); });
  window.addEventListener("keydown", function (e) {
    if (e.code !== "Space" && e.code !== "ArrowUp") return;
    if (e.target && /INPUT|TEXTAREA|BUTTON|A/.test(e.target.tagName) && e.target !== cv) return;
    if (reduce && !jugarOk) return;
    e.preventDefault(); subir();
  });
  /* Con "reducir movimiento" el juego espera a que la persona lo pida */
  var jugarOk = !reduce;
  if (btn) {
    if (reduce) { btn.hidden = false; btn.addEventListener("click", function () { jugarOk = true; btn.hidden = true; cv.focus(); }); }
    else btn.hidden = true;
  }
  document.addEventListener("visibilitychange", function () { if (!document.hidden && estado === "juega" && !anim) { tPrev = 0; anim = requestAnimationFrame(cuadro); } });
  window.addEventListener("resize", medir);
  reiniciar(); medir();
})();
