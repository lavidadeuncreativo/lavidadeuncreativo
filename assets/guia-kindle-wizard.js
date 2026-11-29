/* Asistente: tu paso a paso para hacerle jailbreak a tu Kindle.
   Lógica de compatibilidad basada en el asistente de KindleModding (kindlemodding.org). */
(function () {
  "use strict";
  var root = document.getElementById("kw");
  var D = window.KW_DATA;
  if (!root || !D) return;

  var KM = "https://kindlemodding.org";
  var MTP = ["PW5", "KT5", "KS", "KT6", "PW6", "KS2", "CS", "KS3", "KSC", "KT7"];
  var FILLER_SH = "https://raw.githubusercontent.com/bastianmarin/Kindle-Filler-Disk/main/Scripts/Filler.sh";
  var FILLER_PS = "https://raw.githubusercontent.com/bastianmarin/Kindle-Filler-Disk/main/Scripts/Filler.ps1";

  var esN = function (n) { return String(n).replace(/\((\d+)(?:st|nd|rd|th) Generation\)/, "($1a generación)").replace(/(\d+)(?:st|nd|rd|th) Generation/, "$1a generación").replace(/ - (\d{4}) Release/, " ($1)").replace(/\(2026 release\)/, "(2026)"); };
  D.models.forEach(function (m) { m.name = esN(m.name); });
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]; }); };
  var code = function (t) { return '<pre class="kw-pre"><code>' + esc(t) + "</code></pre>"; };
  var a = function (url, text) { return '<a href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(text) + "</a>"; };

  /* ---------- Formulario ---------- */
  var modelOpts = D.models.filter(function (m) { return m.sv === 1; }).map(function (m) { return '<option value="' + esc(m.n) + '">' + esc(m.name) + "</option>"; }).join("");
  root.innerHTML =
    '<form class="kw-form" novalidate>' +
    '<fieldset><legend>1. ¿Qué computadora vas a usar?</legend><div class="kw-row">' +
    '<label class="kw-opt"><input type="radio" name="os" value="mac"> Mac</label>' +
    '<label class="kw-opt"><input type="radio" name="os" value="win"> Windows</label>' +
    '<label class="kw-opt"><input type="radio" name="os" value="linux"> Linux</label></div>' +
    '<p class="kw-help" style="margin-top:8px">Si tu compu tiene una manzana en la tapa, es Mac. Casi todas las demás son Windows.</p></fieldset>' +
    '<fieldset><legend>2. Número de serie de tu Kindle</legend>' +
    '<p class="kw-help">En tu Kindle: toca los 3 puntitos de arriba a la derecha &gt; Ajustes &gt; Opciones del dispositivo &gt; Información del dispositivo. Basta con escribir los primeros 6 caracteres (ejemplo: G090VB).</p>' +
    '<input class="kw-in" id="kw-serial" autocomplete="off" spellcheck="false" placeholder="G090VB" maxlength="20">' +
    '<p class="kw-status" id="kw-serial-st" aria-live="polite"></p>' +
    '<details class="kw-alt"><summary>No encuentro el número, prefiero elegir mi modelo</summary>' +
    '<select class="kw-in" id="kw-model"><option value="">Elige tu modelo</option>' + modelOpts + "</select></details></fieldset>" +
    '<fieldset><legend>3. Versión de software</legend>' +
    '<p class="kw-help">En la misma pantalla de Información del dispositivo. Escríbela completa, con todos los puntos.</p>' +
    '<input class="kw-in" id="kw-fw" inputmode="decimal" autocomplete="off" placeholder="5.18.1.1.1" maxlength="20">' +
    '<p class="kw-status" id="kw-fw-st" aria-live="polite"></p></fieldset>' +
    '<fieldset><legend>4. ¿Tu Kindle se puede registrar en una cuenta de Amazon?</legend><div class="kw-row">' +
    '<label class="kw-opt"><input type="radio" name="reg" value="1"> Sí</label>' +
    '<label class="kw-opt"><input type="radio" name="reg" value="0"> No (Amazon no lo deja)</label></div>' +
    '<p class="kw-help" style="margin-top:8px">Si ya compraste o descargaste libros de Amazon en él, la respuesta es Sí.</p></fieldset>' +
    '<fieldset><legend>5. ¿Muestra anuncios en la pantalla de bloqueo?</legend><div class="kw-row">' +
    '<label class="kw-opt"><input type="radio" name="ads" value="1"> Sí</label>' +
    '<label class="kw-opt"><input type="radio" name="ads" value="0"> No</label>' +
    '<label class="kw-opt"><input type="radio" name="ads" value="0"> No sé</label></div>' +
    '<p class="kw-help" style="margin-top:8px">Cuando lo apagas, ¿sale el anuncio de un libro? Si sale una imagen normal o un dibujo, es No.</p></fieldset>' +
    '<button type="submit" class="pill dark kw-go">Armar mi paso a paso</button>' +
    '<p class="kw-status" id="kw-form-st" aria-live="polite"></p></form>' +
    '<div class="kw-out" id="kw-out" tabindex="-1"></div>';

  var $ = function (s) { return root.querySelector(s); };
  var serialIn = $("#kw-serial"), serialSt = $("#kw-serial-st"), modelSel = $("#kw-model"), fwIn = $("#kw-fw"), fwSt = $("#kw-fw-st");
  var state = {model: null};

  function serialInfo(s) {
    if (s.length === 2 || s.length === 3) return {sv: s.length === 2 ? 0 : 1, code: s};
    if (s[0] === "G") { if (s.length < 6) return -1; return {sv: 1, code: s.substring(3, 6)}; }
    if (/^[0-9A-F]/.test(s)) { if (s.length < 4) return -1; return {sv: 0, code: s.substring(2, 4)}; }
    return -2;
  }
  function findModel(serial) {
    var info = serialInfo(serial);
    if (typeof info === "number") return info;
    for (var i = 0; i < D.models.length; i++) {
      var m = D.models[i];
      if (m.sv < info.sv) continue;
      if (m.codes.indexOf(info.code) !== -1) return m;
    }
    return null;
  }
  function setSt(el, ok, text) { el.className = "kw-status " + (ok ? "ok" : "bad"); el.textContent = text; }

  serialIn.addEventListener("input", function () {
    var s = serialIn.value.toUpperCase().replace(/\s/g, "");
    if (!s) { serialSt.textContent = ""; state.model = modelSel.value ? byNick(modelSel.value) : null; return; }
    var m = findModel(s);
    if (m === -1) { state.model = null; setSt(serialSt, false, "Escribe al menos 6 caracteres."); }
    else if (m === -2 || m === null) { state.model = null; setSt(serialSt, false, "No reconozco ese número. Revísalo o elige tu modelo abajo."); }
    else { state.model = m; modelSel.value = ""; setSt(serialSt, true, "Encontrado: " + m.name); }
  });
  function byNick(n) { for (var i = 0; i < D.models.length; i++) if (D.models[i].n === n) return D.models[i]; return null; }
  modelSel.addEventListener("change", function () {
    if (modelSel.value) { state.model = byNick(modelSel.value); serialIn.value = ""; setSt(serialSt, true, "Elegiste: " + state.model.name); }
  });
  fwIn.addEventListener("input", function () {
    fwIn.value = fwIn.value.replace(/[^0-9.]/g, "");
    if (!fwIn.value) { fwSt.textContent = ""; return; }
    if (validFw(fwIn.value)) setSt(fwSt, true, "Formato correcto. Revisa que no tenga errores.");
    else setSt(fwSt, false, "Formato incorrecto. Debe verse como 5.18.1.1.1");
  });
  function validFw(v) { return /^\d{1,2}(\.\d{1,2}){1,5}$/.test(v) && parseInt(v.split(".")[0], 10) <= 5; }
  function cmp(v1, v2) {
    var x = v1.split(".").map(Number), y = String(v2).split(".").map(Number), n = Math.max(x.length, y.length);
    for (var i = 0; i < n; i++) { var p = x[i] || 0, q = y[i] || 0; if (p > q) return 1; if (p < q) return -1; }
    return 0;
  }
  function radio(name) { var r = root.querySelector('input[name="' + name + '"]:checked'); return r ? r.value : null; }

  function findJbs(model, fw, blacklisted, ads) {
    return D.jbs.filter(function (jb) {
      if (jb.models.indexOf(model) === -1) return false;
      if (jb.reg && blacklisted) return false;
      if (jb.ads && !ads) return false;
      return jb.fw.some(function (r) {
        if (r.m.indexOf("all") === -1 && r.m.indexOf(model) === -1) return false;
        if (r.no.indexOf(fw) !== -1) return false;
        if (r.ok.indexOf(fw) !== -1) return true;
        return cmp(fw, r.min) >= 0 && cmp(fw, r.max) <= 0;
      });
    });
  }

  root.querySelector("form").addEventListener("submit", function (e) {
    e.preventDefault();
    var os = radio("os"), reg = radio("reg"), ads = radio("ads"), fw = fwIn.value, st = $("#kw-form-st");
    var missing = [];
    if (!os) missing.push("tu computadora");
    if (!state.model) missing.push("tu modelo");
    if (!validFw(fw)) missing.push("la versión de software");
    if (reg === null) missing.push("si se puede registrar");
    if (ads === null) missing.push("si tiene anuncios");
    if (missing.length) { setSt(st, false, "Me falta: " + missing.join(", ") + "."); return; }
    st.textContent = "";
    render(os, state.model, fw, reg === "0", ads === "1");
  });

  /* ---------- Resultado ---------- */
  function openKindle(os, mtp) {
    if (os === "mac" && mtp) return "Tu modelo no aparece en Finder (usa otro tipo de conexión llamado MTP). Instala " + a("https://openmtp.ganeshrvel.com", "OpenMTP") + " (gratis), ábrelo con el Kindle conectado y desde ahí ves y arrastras archivos.";
    if (os === "mac") return "Conéctalo con el cable: aparece en Finder como <strong>Kindle</strong>.";
    if (os === "win") return "Conéctalo con el cable: aparece en el Explorador de archivos, en <strong>Este equipo</strong>, como Kindle.";
    return "Conéctalo con el cable: aparece en tu gestor de archivos (Archivos, Dolphin, etc.).";
  }
  function trash(os) { return os === "mac" ? "Arrástralos a la papelera y <strong>vacíala</strong>; si no, el espacio no se libera." : os === "win" ? "Bórralos con Suprimir." : "Bórralos y vacía la papelera."; }

  function fillerStep(os, mtp) {
    var s = "<p>Así el Kindle no tiene espacio para bajar una actualización mientras usas WiFi.</p>";
    if (os === "win") {
      s += "<p>Abre <strong>PowerShell</strong> (menú Inicio, escribe PowerShell), pega esto y dale Enter:</p>" + code("irm " + FILLER_PS + " | iex");
      s += "<p>Si te pide elegir dispositivo, escoge el de tu Kindle. Luego contesta <code>1</code> (llenar), <code>2</code> (dejar 50 MB) y <code>y</code> (confirmar).</p>";
    } else if (os === "mac" && mtp) {
      s += "<p>En Mac, el script no funciona con tu modelo. Usa " + a("https://github.com/jannikac/mtp-filler", "mtp-filler") + ", una app con botones que hace lo mismo: elige tu Kindle y deja unos 50 MB libres.</p>";
    } else if (os === "mac") {
      s += "<p>Abre Terminal, pega esto y dale Enter (ojo: la última línea a veces se queda esperando, dale Enter otra vez):</p>" + code("cd /Volumes/Kindle\ncurl -fsSLO " + FILLER_SH + "\nchmod +x Filler.sh\n./Filler.sh");
      s += "<p>Contesta <code>1</code> (llenar), <code>2</code> (dejar 50 MB) y <code>y</code> (confirmar).</p>";
    } else {
      s += "<p>Abre la terminal, pega esto y dale Enter:</p>" + code("curl -fsSL " + FILLER_SH + " | bash");
      s += "<p>Contesta <code>1</code> (llenar), <code>2</code> (dejar 50 MB) y <code>y</code> (confirmar).</p>";
    }
    return s;
  }

  var unzip = function (os) { return os === "mac" ? "doble clic en el .zip" : os === "win" ? "clic derecho en el .zip &gt; Extraer todo" : "descomprímelo"; };

  function jbSteps(name, os, mtp) {
    var L = [];
    switch (name) {
      case "SpiderCat":
        L = ["Descarga " + a(KM + "/spidercat/spidercat.azw3", "spidercat.azw3") + " (es un archivo que parece libro) y arrástralo a la carpeta <code>documents</code> del Kindle. (O desde el navegador del Kindle entra a <code>kindlemodding.org/spidercat</code> y descárgalo ahí.)",
             "Expulsa el Kindle, quita el modo avión y conéctate a WiFi.",
             "Revisa en Ajustes &gt; WiFi y redes que diga <strong>Conectado</strong>. Luego abre el libro SpiderCat desde tu biblioteca. Si sale \"application error\", ignóralo.",
             "No cierres el libro. Toca el centro de la pantalla cada 30 segundos para que no se duerma, hasta que diga \"Restarting Kindle\" y se reinicie solo."];
        break;
      case "Véra":
        L = ["Quita el modo avión y conéctate a WiFi.",
             "En el Kindle abre el navegador (menú de 3 puntos &gt; Navegador web) y entra a <code>https://kindlemodding.org/vera</code>.",
             "Elige tu modelo y tu versión de software. Descarga los dos libros: <strong>Font Calibration</strong> y el libro <strong>Véra</strong> de tu modelo. Cierra el navegador.",
             "Abre Font Calibration, toca arriba y entra a <strong>Aa</strong>. En Fuente: Bookerly, negrita en 0 y tamaño al máximo. En Espaciado: interlineado 2.",
             "En Temas: Guardar ajustes actuales &gt; Guardar. Sal del libro.",
             "Abre el libro Véra y espera a que corra el texto y se reinicie. No apagues el WiFi."];
        break;
      case "Nosebleed":
        L = ["Descarga Nosebleed desde " + a(KM + "/jailbreaking/Nosebleed/", "su guía") + " y " + unzip(os) + ".",
             "Copia los dos archivos que trae a la raíz del Kindle (la carpeta principal, no dentro de documents).",
             "Expulsa el Kindle, quita el modo avión y conéctate a WiFi.",
             "En el navegador del Kindle entra a <code>https://kindlemodding.org/nosb</code> y toca la \"L\" de la imagen. Los \"application error\" son normales."];
        break;
      case "Sanctuary":
        L = ["Quita el modo avión y conéctate a WiFi.",
             "En el navegador del Kindle entra a <code>http://sanctuary.skyvincent.com/scroll</code> (con http, no https) y compara tu barra de desplazamiento con las imágenes de " + a(KM + "/jailbreaking/Sanctuary/", "la guía oficial") + ".",
             "Entra a <code>http://sanctuary.skyvincent.com/</code> y espera: el escaneo puede tardar hasta 20 minutos. Cuando salga un ID, escríbelo exacto en la caja de abajo y toca Connect.",
             "Cuando diga \"Downloads Done\", cierra el navegador.",
             "Ve a Ajustes &gt; Ayuda &gt; Primeros pasos (Getting Started). Debe aparecer texto: ese es el jailbreak."];
        break;
      case "Shadow":
        L = ["Descarga la última versión de Shadow desde " + a(KM + "/jailbreaking/Shadow/", "su guía") + ".",
             "Anota el número de compilación del Kindle: el número de 10 dígitos entre paréntesis en Información del dispositivo.",
             os === "win" ? "Cierra el Explorador de archivos, desconecta y vuelve a conectar el Kindle. Luego clic derecho en <code>shadow-windows.exe</code> &gt; Ejecutar como administrador."
             : os === "mac" ? "Cierra Finder y en Terminal, dentro de la carpeta de Shadow, corre:" + code("killall ptpcamerad\nchmod +x shadow-darwin && sudo ./shadow-darwin")
             : "Cierra tu gestor de archivos y en la terminal, dentro de la carpeta de Shadow, corre:" + code("killall kiod6 kiod5 gvfsd-mtp\nchmod +x shadow-linux && sudo ./shadow-linux"),
             "Escribe tu número de compilación exacto y dale Enter.",
             "Cuando te lo pida, desconecta y vuelve a conectar el Kindle (" + (os === "win" ? "dos veces en Windows" : "una vez") + "). Debe correr texto arriba a la izquierda del Kindle."];
        break;
      case "SpringBreak":
        L = ["Pon el modo avión y reinicia el Kindle.",
             "Conéctalo a la compu.",
             os === "win" ? "Descarga SpringBreak desde " + a(KM + "/jailbreaking/SpringBreak/", "su guía") + ", " + unzip(os) + " y haz doble clic en <code>springbreak.exe</code>."
             : os === "mac" ? "Abre Terminal y pega esto completo:" + code("curl -L https://github.com/KindleModding/SpringBreak/releases/latest/download/springbreak.zip -o springbreak.zip && unzip springbreak.zip && cd springbreak && chmod +x ./springbreak-darwin && ./springbreak-darwin")
             : "Descarga SpringBreak desde " + a(KM + "/jailbreaking/SpringBreak/", "su guía") + ", descomprímelo y corre:" + code("chmod +x ./springbreak-linux && ./springbreak-linux"),
             "Elige tu Kindle de la lista con su número. Espera: el programa llena la memoria él solo (en Windows tarda más).",
             "Desconecta, toca el ícono de la Tienda y cuando te lo pida quita el modo avión. Espera a que salga el texto de éxito.",
             "<strong>Importante:</strong> vuelve a conectar el Kindle y corre el programa otra vez para limpiar. Si no, el Kindle tarda hasta 15 minutos en prender."];
        break;
      case "AdBreak":
        L = ["Deja el Kindle conectado a internet un rato hasta que descargue anuncios (presiona el botón de encendido y debe verse uno).",
             "Pon el modo avión. Menú de arriba a la derecha &gt; Ver todos los anuncios.",
             "Descarga AdBreak desde " + a(KM + "/jailbreaking/AdBreak/", "su guía") + " y " + unzip(os) + ".",
             "Conecta el Kindle y copia su carpeta oculta <code>.assets</code> a tu compu" + (os === "mac" ? " (en Finder presiona Cmd + Shift + . para ver ocultos)" : os === "win" ? " (en el Explorador: Vista &gt; Mostrar &gt; Elementos ocultos)" : "") + ". Pon dentro el contenido de AdBreak.",
             os === "win" ? "Dentro de esa carpeta, doble clic en <code>replace.bat</code>." : "En la terminal, dentro de esa carpeta, corre:" + code("find . -name 'details.html' -exec cp adbreak.html {} \\;"),
             "Borra la <code>.assets</code> original del Kindle y pon tu copia modificada.",
             "Desconecta, toca un anuncio y sigue los avisos. Al cerrar \"Bang!\" corre el jailbreak."];
        break;
      case "WinterBreak":
        L = ["Pon el modo avión y reinicia el Kindle.",
             "Descarga WinterBreak desde " + a(KM + "/jailbreaking/WinterBreak/", "su guía") + " y descomprímelo en tu compu (no directo en el Kindle).",
             "Copia los archivos a la raíz del Kindle y reemplaza si te pregunta." + (os !== "win" ? " Asegúrate de copiar también la carpeta oculta <code>.active_content_sandbox</code>" + (os === "mac" ? " (Cmd + Shift + . para verla)." : ".") : ""),
             "Expulsa el Kindle, abre la Tienda (ícono del carrito) y acepta quitar el modo avión.",
             "Cuando cargue Mesquito, toca el ícono de WinterBreak y espera unos 30 segundos."];
        break;
      case "WinterBreak2":
        L = ["Descarga WinterBreak2 desde " + a(KM + "/jailbreaking/WinterBreak2/", "su guía") + " y extrae <code>wb2.zip</code> en la raíz del Kindle. Debe quedar una carpeta <code>winterbreak2</code>.",
             "Expulsa el Kindle y conéctalo a WiFi.",
             "Abre el Navegador experimental y entra a <code>https://penguins184.xyz/wb2</code>.",
             "Toca el botón Jailbreak y espera a que termine."];
        break;
      default:
        L = ["Tu modelo usa un método antiguo. Sigue paso a paso la guía oficial de " + a(KM + "/jailbreaking/", "kindlemodding.org") + "."];
    }
    return L;
  }

  function libraryStep(os, mtp) {
    var s = "<p>Tus compras de Amazon no salen en KOReader (traen DRM); esas se leen en el Kindle normal. Para tus PDF y EPUB, juntamos todo en una carpeta <code>Libros</code>.</p>";
    if (!mtp && os === "mac") {
      s += "<p>Con KOReader cerrado y el Kindle conectado, pega en Terminal:</p>" + code('cd /Volumes/Kindle/documents && mkdir -p Libros\nfind . -path ./Libros -prune -o -type f \\( -iname "*.pdf" -o -iname "*.epub" \\) ! -name "._*" -print | while IFS= read -r f; do\n  b=$(basename "$f"); n="${b%%-cdeKey_*}"; [ "$n" != "$b" ] && n="$n.${b##*.}"\n  mv -n "$f" "Libros/$n"\ndone\nls Libros\ncd ~ && diskutil eject /Volumes/Kindle');
    } else if (!mtp && os === "win") {
      s += "<p>Con KOReader cerrado y el Kindle conectado, pega en PowerShell:</p>" + code("$k = (Get-Volume | Where-Object FileSystemLabel -eq 'Kindle').DriveLetter\nSet-Location \"$($k):\\documents\"\nNew-Item -ItemType Directory -Force -Path Libros | Out-Null\nGet-ChildItem -Recurse -File | Where-Object { $_.Extension -match '^\\.(pdf|epub)$' -and $_.FullName -notmatch '\\\\Libros\\\\' -and $_.Name -notlike '._*' } | ForEach-Object {\n  $n = $_.Name -replace '-cdeKey_.*(\\.[^.]+)$', '$1'\n  $d = Join-Path \"$($k):\\documents\\Libros\" $n\n  if (-not (Test-Path -LiteralPath $d)) { Move-Item -LiteralPath $_.FullName -Destination $d }\n}\nGet-ChildItem Libros");
    } else {
      s += "<p>Abre el Kindle desde la compu, crea la carpeta <code>Libros</code> dentro de <code>documents</code> y arrastra ahí tus PDF y EPUB (los que mandaste con Send to Kindle suelen estar en <code>documents/Downloads</code>).</p>";
    }
    s += "<p>Luego en KOReader: Biblioteca &gt; sube de carpeta hasta ver <code>Libros</code> &gt; mantenla presionada &gt; Establecer como carpeta de inicio. Y en Ajustes (barra de abajo) &gt; Biblioteca, activa Bloquear carpeta de inicio.</p>";
    return s;
  }

  function block(cls, title, inner) { return '<div class="kw-box ' + cls + '"><p class="kw-box-t">' + title + "</p>" + inner + "</div>"; }
  function checks(items) { return '<ul class="check">' + items.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul>"; }
  function fails(pairs) { return '<ul class="kw-fail">' + pairs.map(function (p) { return "<li><strong>" + p[0] + "</strong> " + p[1] + "</li>"; }).join("") + "</ul>"; }

  function render(os, model, fw, blacklisted, ads) {
    var out = $("#kw-out"), mtp = MTP.indexOf(model.n) !== -1;
    if (window.fxSetModel) window.fxSetModel(model.n);
    var jbs = findJbs(model.n, fw, blacklisted, ads);
    var osName = {mac: "Mac", win: "Windows", linux: "Linux"}[os];
    if (!jbs.length) {
      out.innerHTML = '<div class="kw-card bad"><h3>Por ahora no hay jailbreak para tu Kindle</h3>' +
        "<p><strong>" + esc(model.name) + "</strong> con versión <strong>" + esc(fw) + "</strong> no tiene método disponible todavía.</p>" +
        "<ul><li>Deja el Kindle en modo avión para que no se actualice.</li><li>Revisa de vez en cuando el " + a(KM + "/jailbreak-wizard.html", "asistente oficial") + ": salen métodos nuevos cada cierto tiempo.</li></ul></div>";
      out.focus(); return;
    }
    var jb = jbs[0], others = jbs.slice(1).map(function (x) { return x.name; });
    var guide = KM + "/" + String(jb.url).replace(/^\/+/, "");
    var term = os === "mac" ? "Terminal" : os === "win" ? "PowerShell" : "la terminal";
    var closeTerm = os === "mac" ? "Cierra Terminal: con la ventana al frente presiona Cmd + Q." : os === "win" ? "Cierra PowerShell con la X de la ventana." : "Cierra la terminal.";
    var eject = os === "mac" ? (mtp ? "Cierra OpenMTP y quita el cable." : "Expulsa el Kindle: en Finder, ícono ⏏ junto a \"Kindle\". Luego quita el cable.")
      : os === "win" ? "Expulsa el Kindle: en el Explorador, clic derecho en Kindle &gt; Expulsar. Luego quita el cable."
      : "Expulsa el Kindle desde tu gestor de archivos y quita el cable.";
    var wifiOn = "WiFi <strong>conectado</strong>: arriba en el Kindle debe verse el ícono de WiFi, no el avión. Revísalo en Ajustes &gt; WiFi y redes: debe decir Conectado.";
    var cableMethods = ["Shadow", "SpringBreak"];
    var noFiller = jb.name === "SpringBreak";
    var S = [];

    S.push({t: "Antes de empezar",
      body: checks(["Pon el Kindle en <strong>modo avión</strong> ya: desliza desde arriba de la pantalla (o toca arriba) y toca el ícono del avión.",
        "Batería arriba del 50%.", "Usa el cable con el que lo cargas, que pase datos.", openKindle(os, mtp),
        "Respaldo: arrastra la carpeta <code>documents</code> del Kindle a tu escritorio."]),
      see: "Al conectarlo, la pantalla del Kindle puede parpadear mucho y cambiar a un modo de \"conectado a la computadora\". Es normal.",
      fail: [["¿No aparece en tu compu?", "Ese cable quizá solo carga. Prueba otro cable u otro puerto USB."],
        ["¿Mac y no sale en Finder?", "Si tu Kindle es de 2021 en adelante, es normal: usa OpenMTP."]],
      after: ["Déjalo conectado para el siguiente paso."]});

    if (noFiller) {
      S.push({t: "Bloquear actualizaciones", body: "<p>Con SpringBreak <strong>no</strong> llenes la memoria tú: el programa lo hace solo, y si ya está llena puede fallar. Sáltate este paso.</p>", after: []});
    } else {
      S.push({t: "Bloquear actualizaciones llenando la memoria",
        before: ["El Kindle conectado y visible en tu compu.", "Modo avión todavía activado."],
        body: fillerStep(os, mtp),
        see: "Una barra que avanza hasta 100% y luego <strong>\"Disk fill complete!\"</strong>. Puede tardar de 5 a 30 minutos: entre más memoria tenga tu Kindle, más tarda. No es que esté trabado.",
        fail: [["¿Dice \"No such file or directory\" o \"Failed to find disk\"?", "El Kindle no estaba conectado. Conéctalo, espera a que aparezca en tu compu y vuelve a pegar el comando."],
          ["¿La última línea se quedó escrita y no pasa nada?", "Presiona Enter otra vez."],
          os === "mac" ? ["¿Dice \"Operation not permitted\"?", "Ve a Ajustes del Sistema &gt; Privacidad y seguridad &gt; Acceso total al disco y activa Terminal. Vuelve a intentar."]
            : ["¿PowerShell no deja correr el comando?", "Ábrelo otra vez como administrador: clic derecho en PowerShell &gt; Ejecutar como administrador."],
          ["¿La barra va muy lenta?", "Mientras avance, aunque sea poco, déjala terminar."]],
        after: [closeTerm, eject, "En el Kindle revisa Ajustes &gt; Opciones del dispositivo &gt; Información del dispositivo: deben quedar entre 50 y 90 MB libres."]});
    }

    var needsCable = cableMethods.indexOf(jb.name) !== -1;
    var jbSee = jb.name === "SpiderCat"
      ? "Primero la pantalla se queda en blanco unos segundos. Luego empiezan a bajar letras. Después dice <strong>\"Running system patch script\"</strong> y se queda así un rato (es normal). Al final dice \"Restarting Kindle\" y <strong>se reinicia solo</strong>."
      : "Corre texto en la pantalla del Kindle y al final <strong>se reinicia solo</strong>.";
    var jbFail = jb.name === "SpiderCat"
      ? [["¿Se quedó en \"jailbreak in progress\" y no salen letras?", "No tiene internet. Sal del libro, conéctate a WiFi y vuelve a abrir SpiderCat."],
         ["¿Se durmió a la mitad y quedó la pantalla congelada?", "Mantén presionado el botón de encendido unos 40 segundos para reiniciarlo y vuelve a abrir SpiderCat. Esta vez toca el centro de la pantalla cada 30 segundos para que no se duerma."],
         ["¿Sale \"application error\"?", "Ignóralo y espera."],
         ["¿Sale \"abort:no-firm\"?", "Tu versión no es compatible con este método. Revisa en " + a(KM + "/jailbreak-wizard.html", "el asistente oficial") + "."]]
      : [["¿Se durmió a la mitad?", "Reinicio forzado (botón de encendido 40 segundos) y repite este paso. Toca la pantalla de vez en cuando para que no se duerma."],
         ["¿No pasa nada?", needsCable ? "Revisa que el cable esté conectado y que la compu vea el Kindle." : "Revisa que el WiFi esté conectado."],
         ["¿Algo distinto a lo que dice aquí?", "Sigue " + a(guide, "la guía oficial con imágenes") + "."]];
    S.push({t: "El jailbreak con " + esc(jb.name),
      before: needsCable ? ["Kindle conectado a la compu con el cable.", "Batería arriba del 50%."] : ["Batería arriba del 50%.", "Ten a la mano el nombre y la contraseña de tu WiFi: lo vas a necesitar.", "Antes de arrancar el jailbreak, el WiFi tiene que decir <strong>Conectado</strong> y el cable tiene que estar <strong>desconectado</strong>. Los pasos te dicen cuándo."],
      body: "<ol>" + jbSteps(jb.name, os, mtp).map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ol>",
      see: jbSee + '<p style="margin-top:8px"><strong>Señal de que funcionó:</strong> después del reinicio aparece <strong>JAILBROKEN</strong> en tu biblioteca, o al conectar el Kindle a la compu ves la carpeta <code>libkh</code> y el archivo <code>privesc_marker.txt</code>.</p>',
      fail: jbFail,
      after: ["El libro o archivo del método seguirá en tu biblioteca: es normal, se borra en el siguiente paso.", "Guía oficial con imágenes: " + a(guide, jb.name + " en kindlemodding.org") + "."]});

    S.push({t: "Limpieza",
      before: ["Ya confirmaste que funcionó (JAILBROKEN o <code>libkh</code>).", "Conecta el Kindle a la compu."],
      body: jb.name === "SpringBreak" ? "<p>Ya lo hiciste al correr SpringBreak por segunda vez. Si quedó algún archivo <code>update...bin</code> en la carpeta principal del Kindle, bórralo.</p>"
        : "<p>Abre el Kindle en tu compu y borra estas cosas si las ves:</p>" + checks(["La carpeta <code>fill_disk</code> (el relleno).", "El archivo <code>Filler.sh</code>.", "Dentro de <code>documents</code>: el libro del método (por ejemplo <code>spidercat.azw3</code>).", "Cualquier archivo que empiece con <code>update</code> y termine en <code>.bin</code>."]) + "<p>" + trash(os) + "</p><p><strong>No borres</strong> <code>libkh</code> ni <code>privesc_marker.txt</code>: son del jailbreak.</p>",
      see: "Al vaciar la papelera, el Kindle recupera su espacio. Lo puedes revisar en Información del dispositivo.",
      fail: [["¿No se liberó el espacio?", "Te faltó vaciar la papelera de tu compu con el Kindle conectado."]],
      after: [eject, "El siguiente paso se hace desde el Kindle, sin la compu."]});

    S.push({t: "Instalar KOReader",
      before: [wifiOn, "Cable desconectado."],
      body: "<ol><li>En la pantalla de inicio del Kindle, toca la barra de búsqueda de arriba (donde buscas libros).</li><li>Escribe exactamente <code>;kpm update</code> (con el punto y coma al inicio, sin espacio) y presiona Enter en el teclado de la pantalla.</li><li>Cuando regrese al inicio, escribe <code>;kpm install koreader</code> y Enter.</li></ol>",
      see: "Después de cada Enter, la pantalla puede mostrar texto un momento y regresar al inicio. Tras el segundo, en tu biblioteca aparece un \"libro\" llamado <strong>KOReader</strong> (a veces tarda unos segundos o sale más abajo en la lista).",
      fail: [["¿Se puso a buscar en la tienda?", "Revisa que empiece con punto y coma y que no tenga espacios antes."],
        ["¿No aparece KOReader?", "Espera un minuto y repite <code>;kpm install koreader</code>."],
        ["¿Nada de esto funciona?", "El jailbreak no quedó completo: vuelve al paso del jailbreak."]],
      after: ["Abre KOReader. La primera vez sale su manual (Quickstart Guide): toca la franja de arriba de la pantalla y luego el ícono de carpeta para salir.", "Ponlo en español: toca arriba &gt; engrane &gt; Language &gt; Español, y acepta reiniciar.", "Para volver al Kindle normal (tus libros de Amazon): toca arriba &gt; ☰ &gt; Salir."]});

    S.push({t: "Inicio con rachas y metas (SimpleUI)",
      before: ["<strong>KOReader cerrado</strong>: toca arriba &gt; ☰ &gt; Salir. Si queda abierto, puede borrar lo que copies.", "Kindle conectado a la compu."],
      body: "<ol><li>Descarga " + a("https://github.com/doctorhetfield-cmd/simpleui.koplugin/releases/latest", "simpleui.koplugin.zip") + " (está en la sección Assets) y " + unzip(os) + ".</li><li>Abre el Kindle en tu compu y entra a <code>koreader</code> &gt; <code>plugins</code>.</li><li>Arrastra ahí la carpeta <code>simpleui.koplugin</code>.</li></ol>",
      see: "Al abrir KOReader sale una pantalla de bienvenida de SimpleUI para elegir un diseño.",
      fail: [["¿Tu carpeta se llama <code>simpleui.koplugin-3.1.1</code>, <code>simpleui.koplugin_1</code> o algo parecido?", "KOReader solo carga carpetas que terminan exactamente en <code>.koplugin</code>. Borra las otras carpetas de SimpleUI, deja solo la que tiene <code>main.lua</code> adentro y cámbiale el nombre a <code>simpleui.koplugin</code> (clic derecho &gt; Cambiar nombre). El <code>_1</code> lo pone Windows cuando copias una carpeta repetida."],
        ["¿No sale nada nuevo?", "Entra a <code>koreader/plugins/simpleui.koplugin</code> desde la compu: adentro debe estar <code>main.lua</code> directo. Si ves otra carpeta en medio, saca su contenido. (Desde el Kindle no se ve <code>main.lua</code>: KOReader solo muestra libros.)"],
        ["¿Abriste la carpeta del plugin en el Kindle y no pasa nada?", "Es normal: el plugin no se abre tocándolo. Se activa solo al abrir KOReader."],
        ["¿Sigue sin salir?", "Cierra KOReader (☰ &gt; Salir) y ábrelo otra vez."]],
      after: [eject, "Abre KOReader, elige un diseño y en Ajustes (barra de abajo) activa Leyendo actualmente, Objetivos y Racha.", "Pon la meta diaria en minutos: que diga \"m\", no \"h\".", "Más trucos (qué se ve, mover módulos, el botón Apagar): <a href=\"#inicio\">Tu pantalla de inicio</a>."]});

    S.push({t: "Tu fondo de pantalla",
      before: ["Elige una imagen vertical que te guste (mejor si tiene buen contraste).", "<strong>KOReader cerrado</strong>: toca arriba &gt; ☰ &gt; Salir."],
      body: "<ol><li>Prepárala con " + '<a href="#fondo">la herramienta de fondos</a>' + " (ya tiene elegido tu Kindle). Elige tu imagen y toca Descargar mi fondo: se baja como <code>fondo-kindle.jpg</code>.</li>" +
        "<li>" + openKindle(os, mtp) + "</li>" +
        "<li>Entra a <code>koreader</code> y crea ahí una carpeta llamada <code>screensavers</code> (" + (os === "win" ? "clic derecho &gt; Nuevo &gt; Carpeta" : os === "mac" && !mtp ? "clic derecho &gt; Nueva carpeta" : "botón de nueva carpeta") + "). Si ya existe, solo entra.</li>" +
        "<li>Arrastra <code>fondo-kindle.jpg</code> adentro.</li>" +
        "<li>" + eject + "</li>" +
        "<li>Abre KOReader. Toca la franja de arriba &gt; engrane &gt; Pantalla &gt; Pantalla de bloqueo &gt; Fondo de pantalla.</li>" +
        "<li>Marca <strong>Mostrar una imagen personalizada o una cubierta…</strong></li>" +
        "<li>Entra a <strong>Imágenes personalizadas</strong>, elige la opción para escoger imagen y busca <code>koreader</code> &gt; <code>screensavers</code> &gt; <code>fondo-kindle.jpg</code>.</li></ol>",
      see: "Presiona una vez el botón de encendido: aparece tu imagen. Presiónalo otra vez para despertarlo.",
      fail: [["¿Sale la pantalla de Amazon?", "Tu fondo solo sale si lo duermes <strong>dentro de KOReader</strong>. Abre KOReader y prueba otra vez."],
        ["¿Sale la portada del libro?", "Quedó marcada la opción de cubierta. Marca la de imagen personalizada."],
        ["¿No encuentras tu archivo?", "Revisa que esté en <code>koreader/screensavers</code> y que lo copiaste con KOReader cerrado. Más soluciones en <a href=\"#fondo\">Tu fondo de pantalla</a>."]],
      after: ["¿Texto encima de la imagen? En el mismo menú, entra a Mensaje de la pantalla de reposo y desmárcalo."]});

    S.push({t: "Biblioteca ordenada",
      before: ["KOReader cerrado (☰ &gt; Salir).", "Kindle conectado a la compu."],
      body: libraryStep(os, mtp),
      see: "En KOReader &gt; Biblioteca solo ves tus PDF y EPUB, ordenados.",
      fail: [["¿Dice \"No hay elementos\"?", "Tus libros comprados en Amazon no salen en KOReader (traen candado DRM). Esos se leen en el Kindle normal."],
        ["¿Abriste el diccionario de Amazon y se congeló?", "Reinicio forzado (botón de encendido 40 segundos). No se pierde nada; no lo vuelvas a abrir en KOReader."]],
      after: [eject]});

    S.push({t: "Para que no se rompa",
      body: "<p>Ya quedó. Para no perder el jailbreak ni tus libros:</p>" + checks(["<strong>No</strong> restablezcas de fábrica.", "<strong>No</strong> actualices el software a mano ni copies archivos <code>update...bin</code>.", "<strong>No</strong> cierres sesión de Amazon sin respaldar tu carpeta <code>documents</code>.", "<strong>No</strong> borres <code>libkh</code>, <code>koreader</code> ni el \"libro\" KOReader."]) + "<p>Sí puedes prender el WiFi, reiniciarlo y seguir comprando en Amazon. Para revisar que sigue con jailbreak, escribe <code>;log</code> en la búsqueda del Kindle. Lista completa: <a href=\"#no-hacer\">lo que NO debes hacer</a>.</p>",
      after: []});

    S.push({t: "Lo opcional", body: "<p>Para leer cómodo (luz, letra, cómo volver a tus libros de Amazon): <a href=\"#lectura\">lo básico de KOReader</a>. IA dentro del libro con Gemini gratis: <a href=\"#paso-8\">paso 8</a>. Los plugins se instalan igual que SimpleUI: copiando su carpeta a <code>koreader/plugins</code> con KOReader cerrado.</p>", after: []});

    var howto = os === "mac" ? "Para abrir Terminal: presiona Cmd + Espacio, escribe Terminal y presiona Enter. Para pegar: Cmd + V."
      : os === "win" ? "Para abrir PowerShell: presiona la tecla Windows, escribe PowerShell y presiona Enter. Para pegar: Ctrl + V (o clic derecho)."
      : "Para abrir la terminal: Ctrl + Alt + T en la mayoría de los Linux. Para pegar: Ctrl + Shift + V.";
    var help = '<div class="calm" style="margin-top:24px"><h3>¿Te atoraste?</h3><ul><li>Lee el paso otra vez, despacio. La mayoría de los errores son por saltarse algo.</li>' +
      '<li>Revisa <a href="#errores">lo que me salió mal a mí</a>: seguro está ahí.</li>' +
      "<li>Si el Kindle se congela: mantén presionado el botón de encendido unos 40 segundos. No se pierde nada.</li>" +
      "<li>Pregúntame en Threads con una foto de la pantalla.</li></ul></div>";

    var html = S.map(function (s, i) {
      var body = s.body.indexOf("<pre") !== -1 ? '<p class="kw-howto">' + howto + "</p>" + s.body : s.body;
      return '<section class="kw-step"><h4><span>' + (i + 1) + "</span>" + s.t + "</h4>" +
        (s.before && s.before.length ? block("pre-b", "Antes de seguir", checks(s.before)) : "") +
        body +
        (s.see ? block("see", "Lo que vas a ver", "<p>" + s.see + "</p>") : "") +
        (s.fail && s.fail.length ? block("fail", "Si algo no pasa así", fails(s.fail)) : "") +
        (s.after && s.after.length ? block("after", "Al terminar", "<ol>" + s.after.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ol>") : "") +
        '<button type="button" class="pill kw-done">Ya lo hice ✓</button></section>';
    }).join("");

    out.innerHTML = '<div class="kw-card"><p class="kw-kicker">Tu guía personalizada</p>' +
      "<h3>" + esc(model.name) + " · " + esc(fw) + " · " + osName + "</h3>" +
      "<p>Tu método: <strong>" + esc(jb.name) + "</strong>." + (others.length ? " Alternativas si algo falla: " + others.map(esc).join(", ") + "." : " Es el único disponible para tu combinación, así que sigue los pasos con calma.") + "</p>" +
      (mtp ? '<p class="kw-note">Tu Kindle es de 2021 en adelante: se conecta por MTP. ' + (os === "mac" ? "En Mac no aparece en Finder; usa OpenMTP para ver sus archivos." : "En la compu no aparece como memoria USB, sino como dispositivo; igual puedes arrastrar archivos.") + "</p>" : "") +
      "<p>Ve un paso a la vez. Cuando termines uno, toca <strong>Ya lo hice ✓</strong> y te llevo al siguiente.</p></div>" +
      html + help +
      "<div class=\"cta-follow mini\"><p class=\"kw-kicker\">Cuando termines</p><h3>Mándame foto de tu Kindle</h3><p>Sígueme en Threads: ahí contesto dudas de la guía y subo la siguiente.</p><a class=\"pill dark\" href=\"https://www.threads.com/@lavidadeuncreativo\" target=\"_blank\" rel=\"noopener\">Seguir a @lavidadeuncreativo ↗</a></div>" +
      '<p class="kw-src">Datos de compatibilidad: ' + a(KM, "KindleModding") + " (CC BY-NC 4.0), copia del 20 de noviembre de 2026. Confírmalo siempre en su " + a(KM + "/jailbreak-wizard.html", "asistente oficial") + ".</p>";
    addCopy(out);
    Array.prototype.forEach.call(out.querySelectorAll(".kw-done"), function (btn) {
      btn.addEventListener("click", function () {
        var sec = btn.parentNode, done = sec.classList.toggle("done");
        btn.textContent = done ? "Hecho ✓ (toca para deshacer)" : "Ya lo hice ✓";
        if (done) { var next = sec.nextElementSibling; if (next && next.classList.contains("kw-step")) next.scrollIntoView({behavior: "smooth", block: "start"}); }
      });
    });
    out.focus();
    out.scrollIntoView({behavior: "smooth", block: "start"});
  }

  function addCopy(scope) {
    Array.prototype.forEach.call(scope.querySelectorAll("pre"), function (pre) {
      var btn = document.createElement("button");
      btn.type = "button"; btn.className = "pill copy-code"; btn.textContent = "Copiar";
      btn.addEventListener("click", function () {
        var t = pre.querySelector("code").textContent;
        var done = function () { btn.textContent = "¡Copiado!"; setTimeout(function () { btn.textContent = "Copiar"; }, 1600); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, function () {});
      });
      pre.appendChild(btn);
    });
  }
})();
