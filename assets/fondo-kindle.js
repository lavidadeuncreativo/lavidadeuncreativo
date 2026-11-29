/* Prepara un fondo de pantalla al tamaño exacto del Kindle. Todo pasa en el navegador: la imagen no se sube a ningún lado. */
(function () {
  var box = document.getElementById("fx");
  if (!box) return;
  var SIZES = {
    s600: [600, 800], s758: [758, 1024], s1072: [1072, 1448],
    s1236: [1236, 1648], s1264: [1264, 1680], s1860: [1860, 2480]
  };
  var BY_MODEL = {
    K4: "s600", KT: "s600", KT2: "s600", KT3: "s600", KT4: "s600", KM: "s600",
    PW: "s758", PW2: "s758",
    KV: "s1072", PW3: "s1072", KOA: "s1072", PW4: "s1072", KT5: "s1072", KT6: "s1072", KT7: "s1072",
    PW5: "s1236",
    KOA2: "s1264", KOA3: "s1264", PW6: "s1264", CS: "s1264",
    KS: "s1860", KS2: "s1860", KS3: "s1860", KSC: "s1860"
  };
  var sel = document.getElementById("fx-model"), file = document.getElementById("fx-file"),
      bw = document.getElementById("fx-bw"), cv = document.getElementById("fx-canvas"),
      dl = document.getElementById("fx-dl"), st = document.getElementById("fx-st"), img = null;

  window.fxSetModel = function (n) { if (BY_MODEL[n]) { sel.value = BY_MODEL[n]; draw(); } };

  function fit() { var r = box.querySelector('input[name="fx-fit"]:checked'); return r ? r.value : "fill"; }

  function draw() {
    if (!img) return;
    var wh = SIZES[sel.value] || SIZES.s1072, W = wh[0], H = wh[1];
    cv.width = W; cv.height = H;
    var c = cv.getContext("2d");
    c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
    var s = fit() === "fill" ? Math.max(W / img.width, H / img.height) : Math.min(W / img.width, H / img.height);
    var w = img.width * s, h = img.height * s;
    c.imageSmoothingQuality = "high";
    c.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
    if (bw.checked) {
      var d = c.getImageData(0, 0, W, H), p = d.data;
      for (var i = 0; i < p.length; i += 4) {
        var y = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2];
        y = (y - 128) * 1.12 + 128;
        y = y < 0 ? 0 : y > 255 ? 255 : y;
        p[i] = p[i + 1] = p[i + 2] = y;
      }
      c.putImageData(d, 0, 0);
    }
    cv.hidden = false; dl.disabled = false;
    st.textContent = "Listo: " + W + " x " + H + " píxeles, justo para tu pantalla.";
  }

  file.addEventListener("change", function () {
    var f = file.files && file.files[0];
    if (!f) return;
    st.textContent = "Cargando…";
    var rd = new FileReader();
    rd.onload = function () {
      var i = new Image();
      i.onload = function () { img = i; draw(); };
      i.onerror = function () { st.textContent = "No pude abrir esa imagen. Si es una foto de iPhone (HEIC), tómale captura de pantalla y usa la captura."; };
      i.src = rd.result;
    };
    rd.readAsDataURL(f);
  });
  [sel, bw].forEach(function (el) { el.addEventListener("change", draw); });
  box.querySelectorAll('input[name="fx-fit"]').forEach(function (el) { el.addEventListener("change", draw); });

  dl.addEventListener("click", function () {
    cv.toBlob(function (b) {
      var a = document.createElement("a");
      a.href = URL.createObjectURL(b);
      a.download = "fondo-kindle.jpg";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      st.textContent = "Descargado como fondo-kindle.jpg (en tu carpeta de Descargas). Ahora cópialo al Kindle.";
    }, "image/jpeg", 0.92);
  });
})();
