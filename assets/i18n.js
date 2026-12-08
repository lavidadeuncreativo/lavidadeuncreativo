/* Idioma del sitio: español por defecto, inglés traducido a mano y "otro idioma" con Google.
   Traduce por texto, así funciona aunque el hub vuelva a generar las páginas.
   Si un texto nuevo no está en la lista, se queda en español. */
(function () {
  "use strict";
  var d = document, html = d.documentElement;
  var EN = {
    /* Navegación y comunes */
    "Inicio": "Home", "Blog": "Blog", "Seguir en Threads": "Follow on Threads", "Correo": "Email",
    "Índice": "Contents", "En este artículo": "In this article", "Principal": "Main",
    "Lo más reciente": "Latest", "Navegación del artículo": "Article navigation",
    /* Inicio */
    "Hola, soy Isra.": "Hi, I'm Isra.",
    "Tengo": "I have", "varios proyectos": "a few projects",
    "y aquí está lo último de cada uno. Míralos aquí abajo": "and here's the latest from each one. Take a look below",
    "✉️ ¿Colaboramos? Escríbeme": "✉️ Let's work together? Write me",
    "¿Colaboramos? Escríbeme": "Let's work together? Write me",
    "Nuevo en el blog": "New on the blog",
    "Hecho con inteligencia artesanal e inteligencia artificial.": "Made with handcrafted intelligence and artificial intelligence.",
    "Guías fáciles, proyectos reales y lo que voy aprendiendo en el camino.": "Easy guides, real projects and what I learn along the way.",
    "Sitio": "Site", "Redes": "Social", "Contacto": "Contact", "¿Colaboramos?": "Let's work together?",
    "Hecho en la Ciudad de México · 2026": "Made in Mexico City · 2026",
    "El flujo básico para pasarle leads a ventas sin que se enfríen": "The basic flow to hand leads to sales before they go cold",
    "Qué es un flujo SLA y cómo armarlo en 4 pasos con el CRM que ya usas.": "What an SLA flow is and how to build it in 4 steps with the CRM you already use.",
    "✦ Lee mi blog": "✦ Read my blog", "Lee mi blog": "Read my blog",
    "¿Hiciste una web con IA? 10 cosas para proteger tu información": "Built a website with AI? 10 things to protect your information",
    "El checklist de seguridad antes de publicar, con prompts y un .md para tu IA.": "The security checklist before you publish, with prompts and a .md for your AI.",
    "Le hice jailbreak a mi Kindle: la guía paso a paso": "I jailbroke my Kindle: the step-by-step guide",
    "Personaliza tu Kindle, mide tus objetivos de lectura y más.": "Customize your Kindle, track your reading goals and more.",
    "Archivo vivo del miedo": "Living archive of fear",
    "Leyendas y casos sin resolver de México": "Legends and unsolved cases from Mexico",
    "Bebidas frías con servicio de catering para cualquier evento": "Cold drinks with catering service for any event",
    "El mezcal artesanal de mi familia": "My family's craft mezcal",
    "🎧 Mi música para trabajar": "🎧 My music for working",
    "Mi playlist para trabajar": "My playlist for working",
    "Ver el archivo: Entre vivos y muertos": "See the archive: Entre vivos y muertos",
    "Ver lo último: Entre vivos y muertos": "See the latest: Entre vivos y muertos",
    "Ver el menú: Antojo Catering Club": "See the menu: Antojo Catering Club",
    /* Blog */
    "Bienvenid@ a mi blog. Es como un": "Welcome to my blog. It's kind of a",
    "diario": "diary", ", o eso creo. Aquí publico de todo:": ", or so I think. I post a bit of everything here:",
    "pensamientos": "thoughts", "fotos": "photos", "y hasta": "and even",
    "guías para hacer cosas con IA": "guides to build things with AI",
    ". Date la vuelta, seguro hay algo que te sirva.": ". Look around, there's probably something for you.",
    "Todos": "All", "Todo": "All", "Guías": "Guides",
    "Lo último que escribí": "Latest writing", "Ver todo el blog →": "See the whole blog →",
    "Expediente 001: Bibi Aisha y la realidad de las mujeres en Afganistán.": "Case file 001: Bibi Aisha and the reality of women in Afghanistan.",
    /* Entre vivos y muertos */
    "Expedientes": "Case files", "Cómo investigamos": "How we investigate", "Redes": "Social",
    "3:33 a.m.": "3:33 a.m.", "nadie abrió la puerta": "nobody opened the door", "caso sin resolver": "unsolved case",
    "¿quién tocó?": "who knocked?", "no estaba sola": "she wasn't alone", "testigo #2": "witness #2",
    "archivo 1987": "file 1987", "no mires atrás": "don't look back",
    "Expediente 000 · México": "Case file 000 · Mexico",
    "Archivo vivo": "Living archive", "del miedo": "of fear",
    "Casos paranormales, crímenes sin resolver, leyendas y teorías de México. Los investigamos, los contamos y los dejamos aquí documentados.":
      "Paranormal cases, unsolved crimes, legends and theories from Mexico. We investigate them, tell them and keep them documented here.",
    "Ver en TikTok ↗": "Watch on TikTok ↗", "Mueve la luz": "Move the light",
    "El archivo": "The archive", "Exp. 001": "File 001", "En investigación": "Under investigation",
    "Estamos abriendo el archivo. El primer expediente escrito sale pronto. Mientras, los casos viven en nuestras redes.":
      "We're opening the archive. The first written case file is coming soon. Meanwhile, the cases live on our socials.",
    "El siguiente expediente se está armando. Mientras, los casos viven en nuestras redes.": "The next case file is being put together. Meanwhile, the cases live on our socials.",
    "Abierto": "Open", "Exp. 002": "File 002", "Exp. 003": "File 003", "Exp. 004": "File 004", "Exp. 005": "File 005", "Botín perdido": "Loot missing", "Brasil · 2005": "Brazil · 2005",
    "Mató en París, nunca lo juzgaron y se volvió celebridad": "Killed in Paris, never tried, and became a celebrity",
    "El expediente de Issei Sagawa.": "The Issei Sagawa case file.", "Expediente 004: el caso Issei Sagawa.": "Case file 004: the Issei Sagawa case.", "Nunca juzgado": "Never tried", "Francia / Japón · 1981": "France / Japan · 1981", "Expediente 004 →": "Case file 004 →",
    "Chihuahua, México · 1930": "Chihuahua, Mexico · 1930",
    "¿Maniquí francés o un cuerpo embalsamado?": "French mannequin or an embalmed body?",
    "La Pascualita de Chihuahua.": "La Pascualita of Chihuahua.",
    "México · 1930": "Mexico · 1930",
    "Leyenda viva": "Living legend",
    "La partera de la Roma y la red que horrorizó a la CDMX": "The Roma midwife and the network that horrified Mexico City",
    "El caso Felícitas Sánchez Aguillón.": "The Felícitas Sánchez Aguillón case.",
    "México · 1941": "Mexico · 1941",
    "Sin juicio": "Never tried",
    "Un volante, un club caníbal y ninguna denuncia": "A flyer, a cannibal club and zero police reports",
    "El pánico viral de Nuevo Laredo.": "The viral panic in Nuevo Laredo.",
    "México · 2022": "Mexico · 2022",
    "Desmentido": "Debunked",
    "De estadio de béisbol a morgue del 85 y a plaza comercial": "From ballpark to 1985 morgue to shopping mall",
    "Lo que esconde Parque Delta.": "What Parque Delta hides.",
    "México · 1985": "Mexico · 1985",
    "Memoria": "Memory",
    "521 días desaparecida y un mensaje en Among Us": "521 days missing and a message in Among Us",
    "El caso Kylie Arellano.": "The Kylie Arellano case.",
    "EE. UU. · 2025": "USA · 2025",
    "Rescatada": "Rescued",
    "Ocho muertos en una noche y un sobreviviente que se delató solo": "Eight dead in one night and a survivor who gave himself away",
    "El caso Fritz Angerstein.": "The Fritz Angerstein case.",
    "Alemania · 1924": "Germany · 1924",
    "Ejecutado": "Executed",
    "Siete años encerrada en una caja y controlada por el miedo": "Seven years locked in a box and ruled by fear",
    "El caso Colleen Stan.": "The Colleen Stan case.",
    "EE. UU. · 1977": "USA · 1977",
    "Sobrevivió": "Survived",
    "Expediente 004: La Pascualita de Chihuahua.": "Case file 004: La Pascualita of Chihuahua.",
    "Expediente 005: el caso Felícitas Sánchez Aguillón.": "Case file 005: the Felícitas Sánchez Aguillón case.",
    "Exp. 006": "File 006",
    "Expediente 006: el pánico viral de Nuevo Laredo.": "Case file 006: the viral panic in Nuevo Laredo.",
    "Exp. 007": "File 007",
    "Expediente 007: Lo que esconde Parque Delta.": "Case file 007: What Parque Delta hides.",
    "Exp. 008": "File 008",
    "Expediente 008: el caso Kylie Arellano.": "Case file 008: the Kylie Arellano case.",
    "Exp. 009": "File 009",
    "Expediente 009: el caso Fritz Angerstein.": "Case file 009: the Fritz Angerstein case.",
    "Exp. 010": "File 010",
    "Exp. 011": "File 011",
    "Expediente 011: el caso Colleen Stan.": "Case file 011: the Colleen Stan case.",
    "Exp. 012": "File 012",
    "Expediente 010: el caso Issei Sagawa.": "Case file 010: the Issei Sagawa case.",
    "Mándanos tu experiencia ✉": "Send us your story ✉",
    "Por Instagram ↗": "Via Instagram ↗",
    "o escríbenos directo a ": "or email us at ",
    "Si te pasó algo que no sabes explicar, o conoces una historia de tu pueblo o tu colonia, cuéntanosla. Al dar clic se abre tu correo con un formato listo: solo escribe tu experiencia y, si tienes, adjunta fotos, audios o videos.": "If something happened to you that you can't explain, or you know a story from your town, tell us. Clicking opens your email with a ready-made template: just write your story and, if you have them, attach photos, audio or video.",
    "12 lecturas · desliza para ver más": "12 reads · scroll for more",
    "Expediente 001: La Pascualita de Chihuahua.": "Case file 001: La Pascualita of Chihuahua.",
    "Expediente 002: el caso Felícitas Sánchez Aguillón.": "Case file 002: the Felícitas Sánchez Aguillón case.",
    "Expediente 003: el pánico viral de Nuevo Laredo.": "Case file 003: the viral panic in Nuevo Laredo.",
    "Expediente 004: Lo que esconde Parque Delta.": "Case file 004: What Parque Delta hides.",
    "Expediente 005: el caso Kylie Arellano.": "Case file 005: the Kylie Arellano case.",
    "Expediente 006: el caso Fritz Angerstein.": "Case file 006: the Fritz Angerstein case.",
    "Expediente 008: el caso Colleen Stan.": "Case file 008: the Colleen Stan case.",
    "Fuentes": "Sources",
    "El caso en video": "The case on video",
    "Ver en Instagram ↗": "Watch on Instagram ↗",
    "Seguir ↗": "Follow ↗",
    "Escuchar en Spotify ↗": "Listen on Spotify ↗",
    "¿Te pasó algo así?": "Has this happened to you?",
    "Cuéntanos tu experiencia o propón un caso. Te leemos.": "Tell us your story or suggest a case. We read everything.",
    "Contar mi caso ✉": "Tell my story ✉",
    "Seguir en Instagram ↗": "Follow on Instagram ↗",
    "🔒 Expediente para la comunidad": "🔒 Community case file",
    "Desbloquea el expediente completo": "Unlock the full case file",
    "Es gratis. Síguenos en cualquiera de nuestras redes: la clave está en nuestra bio de Instagram, en la descripción del canal de YouTube y en la del podcast en Spotify.": "It's free. Follow us on any of our channels: the key is in our Instagram bio, our YouTube channel description and our Spotify podcast description.",
    "Desbloquear": "Unlock",
    "Con una vez se desbloquean todos los expedientes en este dispositivo.": "Unlocking once opens every case file on this device.",
    "Propón un caso ✉": "Suggest a case ✉",
    "¿Qué caso investigamos después?": "Which case should we investigate next?",
    "El archivo →": "The archive →",
    "Ver todos los expedientes": "See all case files",
    "Expediente 009: Bibi Aisha y la realidad de las mujeres en Afganistán.": "Case file 009: Bibi Aisha and the reality of women in Afghanistan.",
    "Expediente 010: el robo al Banco Central de Fortaleza.": "Case file 010: the Fortaleza Central Bank heist.",
    "Expediente 011: el caso Cindy James.": "Case file 011: the Cindy James case.",
    "Expediente 007: el caso Issei Sagawa.": "Case file 007: the Issei Sagawa case.",
    "Para leer con uno en la mano": "Best read with a drink in hand",
    "Mezcal artesanal de familia. Comprar ↗": "Family-made artisanal mezcal. Shop ↗",
    "Consumo responsable. Solo mayores de 18 años.": "Drink responsibly. 18+ only.",
    "© 2026 Entre vivos y muertos. Investigación, textos, ilustraciones y portadas originales. Puedes citarnos con enlace a esta página; no republiques los expedientes completos.": "© 2026 Entre vivos y muertos. Original research, writing, illustrations and covers. Feel free to quote us with a link to this page; please don't republish full case files.",
    "🔒 Expediente clasificado": "🔒 Classified case file",
    "Descifra la clave para abrirlo": "Decode the key to open it",
    "Cada símbolo es una letra. La llave para descifrarlo está fijada en nuestro Instagram. Encuéntrala, descifra la palabra y escríbela aquí.": "Each symbol is a letter. The key to decode it is pinned on our Instagram. Find it, decode the word and type it here.",
    "Ver la llave en Instagram ↗": "See the key on Instagram ↗",
    "Abrir": "Open",
    "Cada expediente tiene su propia clave. Las que descifres se quedan guardadas en este dispositivo.": "Every case file has its own key. The ones you decode stay saved on this device.",
    "14 lecturas · desliza para ver más": "14 reads · scroll for more",
    "La vida de un creativo": "La vida de un creativo",
    "7 videos en español para ver en vez de puro brainrot": "7 Spanish-language videos to watch instead of brainrot",
    "Uno para cada día de la semana, para cuando quieras ver algo que te deje pensando.": "One for each day of the week, for when you want to watch something that makes you think.",
    "El reporte de redes 2027, explicado fácil: 10 dudas resueltas con datos": "The 2027 social media report, made easy: 10 questions answered with data",
    "Me aventé las 88 páginas del reporte de Metricool y te lo dejo en 10 preguntas con respuesta corta.": "I read all 88 pages of Metricool's report and turned it into 10 questions with short answers.",
    "Hice mi primera comunión a los 28: guía para adultos": "I had my First Communion at 28: a guide for adults",
    "No fue una conversión de película, pero tampoco fue solo un trámite.": "It wasn't a movie-style conversion, but it wasn't just paperwork either.",
    "Cómo fue, y la guía para hacerla de adulto: pasos, requisitos, oraciones y preguntas para reflexionar.": "How it went, plus a guide to doing it as an adult: steps, requirements, prayers and questions to reflect on.",
    "Recomendaciones": "Recommendations",
    "Personal": "Personal",
    "Guía": "Guide",
    "Un túnel perfecto de 78 metros y 11 coches pagados en efectivo": "A perfect 78-meter tunnel and 11 cars paid in cash",
    "El robo al Banco Central de Fortaleza.": "The Fortaleza Central Bank heist.", "Expediente 003: el robo al Banco Central de Fortaleza.": "Case file 003: the Fortaleza Central Bank heist.", "Expediente 003 →": "Case file 003 →", "Sin resolver": "Unsolved", "Canadá · 1989": "Canada · 1989",
    "Siete años de acoso y un final que nadie pudo explicar": "Seven years of stalking and an ending no one could explain",
    "El caso Cindy James.": "The Cindy James case.", "Expediente 002: el caso Cindy James.": "Case file 002: the Cindy James case.",
    "Expediente 001 →": "Case file 001 →", "Expediente 002 →": "Case file 002 →", "Leer expediente": "Read case file",
    "El rostro que el silencio no pudo borrar": "The face silence couldn't erase",
    "Bibi Aisha y la realidad de las mujeres en Afganistán.": "Bibi Aisha and the reality of women in Afghanistan.",
    "Afganistán · 2010": "Afghanistan · 2010", "← Archivo": "← Archive", "Sin condena": "No conviction", "Portada": "Cover", "Método": "Method", "Recopilamos": "We collect",
    "Notas de periódico, archivos, testimonios y lo que nos mandan ustedes.": "Newspaper clippings, records, testimonies and whatever you send us.",
    "Investigamos": "We investigate",
    "Cruzamos fechas y fuentes, y separamos lo comprobado de lo que es leyenda.": "We cross-check dates and sources, and separate what's proven from what's legend.",
    "Lo contamos": "We tell it",
    "En video corto en TikTok e Instagram, y aquí queda el expediente completo.": "In short videos on TikTok and Instagram, and the full case file stays here.",
    "¿Tienes un caso?": "Got a case?",
    "Si te pasó algo que no sabes explicar, o conoces una historia de tu pueblo o tu colonia, cuéntanosla.":
      "If something happened to you that you can't explain, or you know a story from your town or neighborhood, tell us.",
    "Mándanos un mensaje ↗": "Send us a message ↗",
    "Entre vivos y muertos es un proyecto de": "Entre vivos y muertos is a project by",
    ". Se escucha mejor con un": ". Best enjoyed with a", "mezcal de Los Muertos": "Los Muertos mezcal",
    /* Títulos de pestaña */
    "Entre vivos y muertos · Archivo vivo del miedo": "Entre vivos y muertos · Living archive of fear"
  };
  var UI = {
    es: {other: "Otro idioma", note: "Esta guía está en español.", read: "Leerla traducida ↗"},
    en: {other: "Other language", note: "This guide is in Spanish for now.", read: "Read it translated ↗"}
  };

  function getLang() {
    try { var l = localStorage.getItem("lang"); if (l === "es" || l === "en") return l; } catch (e) {}
    return "es";
  }
  var lang = getLang();
  var orig = new WeakMap(), origAttr = new WeakMap(), origTitle = d.title;

  function each(fn) {
    var w = d.createTreeWalker(d.body, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) { var p = n.parentElement; if (!p || p.closest("script,style,.cur-a,.cur-l,.lx,.hm-h1")) continue; fn(n); }
  }
  var heads = Array.prototype.slice.call(d.querySelectorAll(".hm-h1")).map(function (h) { return [h, h.textContent.replace(/\s+/g, " ").trim()]; });
  function setHead(h, t) {
    if (!h.classList.contains("hsplit")) { h.textContent = t; return; }
    h.innerHTML = t.split(" ").map(function (w) { return '<span class="hw"><span>' + w.replace(/[<>&]/g, "") + "</span></span>"; }).join(" ");
  }
  function apply(l) {
    html.lang = l;
    heads.forEach(function (x) { var t = l === "en" && EN[x[1]] ? EN[x[1]] : x[1]; if (x[0].textContent.replace(/\s+/g, " ").trim() !== t) setHead(x[0], t); });
    each(function (n) {
      if (!orig.has(n)) orig.set(n, n.nodeValue);
      var src = orig.get(n);
      if (l === "es") { n.nodeValue = src; return; }
      var core = src.replace(/\s+/g, " ").trim(); if (!core || !EN[core]) return;
      var lead = src.match(/^\s*/)[0], tail = src.match(/\s*$/)[0];
      n.nodeValue = lead + EN[core] + tail;
    });
    Array.prototype.forEach.call(d.querySelectorAll("[aria-label]"), function (e) {
      if (!origAttr.has(e)) origAttr.set(e, e.getAttribute("aria-label"));
      var v = origAttr.get(e); e.setAttribute("aria-label", l === "en" && EN[v] ? EN[v] : v);
    });
    d.title = l === "en" && EN[origTitle] ? EN[origTitle] : origTitle;
    var note = d.querySelector(".lx-note");
    if (note) note.hidden = l !== "en";
    Array.prototype.forEach.call(d.querySelectorAll(".lx-m [data-l]"), function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-l") === l ? "true" : "false"); });
    var btn = d.querySelector(".lx > button"); if (btn) btn.textContent = l.toUpperCase();
    var oth = d.querySelector(".lx-o"); if (oth) oth.textContent = UI[l].other + " ↗";
  }

  function gt(tl) { return "https://translate.google.com/translate?sl=es&tl=" + tl + "&u=" + encodeURIComponent(location.href); }
  var browser = (navigator.language || "en").slice(0, 2).toLowerCase();
  var otherTl = browser === "es" ? "en" : browser;

  /* Selector de idioma */
  var nav = d.querySelector(".hm-nav, .pg-nav, .ev-nav");
  var st = d.createElement("style");
  st.textContent =
    ".lx{position:relative;display:inline-flex;margin-left:auto;margin-right:10px}" +
    ".lx>button{font:600 12.5px/1 Figtree,system-ui,sans-serif;letter-spacing:.04em;padding:9px 11px;border-radius:999px;border:1px solid currentColor;background:transparent;color:inherit;opacity:.75;cursor:pointer}" +
    ".lx>button:hover{opacity:1}" +
    ".lx-m{position:absolute;top:calc(100% + 8px);right:0;min-width:170px;padding:6px;border-radius:14px;background:#fff;color:#141414;box-shadow:0 14px 40px rgba(0,0,0,.18);border:1px solid rgba(0,0,0,.08);z-index:100;display:grid}" +
    ".lx-m[hidden]{display:none}" +
    ".lx-m button,.lx-m a{all:unset;cursor:pointer;padding:10px 12px;border-radius:9px;font:500 14px/1.2 Figtree,system-ui,sans-serif;color:#141414}" +
    ".lx-m button:hover,.lx-m a:hover{background:#f1f0ed}" +
    ".lx-m [aria-pressed=true]{font-weight:700}" +
    ".lx-m [aria-pressed=true]::after{content:' ✓'}" +
    ".lx-m a{color:#6f6f6f;border-top:1px solid #eee;margin-top:4px;border-radius:0 0 9px 9px}" +
    ".lx-note{display:flex;gap:10px;align-items:center;justify-content:center;flex-wrap:wrap;margin:18px auto 0;padding:10px 16px;border-radius:999px;background:#f1f0ed;color:#141414;font:500 14px/1.3 Figtree,system-ui,sans-serif;width:max-content;max-width:100%}" +
    ".lx-note[hidden]{display:none}.lx-note a{font-weight:700}" +
    "@media (max-width:420px){.lx{margin-right:6px}.lx>button{padding:8px 9px}.hm-logo,.pg-logo{font-size:14.5px!important}}";
  d.head.appendChild(st);
  if (nav) {
    var box = d.createElement("div");
    box.className = "lx";
    box.innerHTML = '<button type="button" aria-haspopup="true" aria-expanded="false" aria-label="Idioma / Language">' + lang.toUpperCase() + "</button>" +
      '<div class="lx-m" hidden><button type="button" data-l="es">Español</button><button type="button" data-l="en">English</button>' +
      '<a class="lx-o" href="' + gt(otherTl) + '" target="_blank" rel="noopener">' + UI[lang].other + " ↗</a></div>";
    var cta = nav.querySelector(".hm-cta, .pg-cta, .ev-back");
    nav.insertBefore(box, cta || null);
    var b = box.firstChild, m = box.lastChild;
    function open(v) { m.hidden = !v; b.setAttribute("aria-expanded", v ? "true" : "false"); }
    b.addEventListener("click", function (e) { e.stopPropagation(); open(m.hidden); });
    d.addEventListener("click", function (e) { if (!box.contains(e.target)) open(false); });
    d.addEventListener("keydown", function (e) { if (e.key === "Escape") open(false); });
    Array.prototype.forEach.call(m.querySelectorAll("[data-l]"), function (x) {
      x.addEventListener("click", function () {
        lang = x.getAttribute("data-l");
        try { localStorage.setItem("lang", lang); } catch (e) {}
        apply(lang); open(false);
      });
    });
  }

  /* En el artículo: aviso de que la guía está en español, con traducción automática */
  var lede = d.querySelector("body.pg .post-lede, .ev-case-lede");
  if (lede) {
    var note = d.createElement("p");
    note.className = "lx-note"; note.hidden = true;
    note.innerHTML = "<span>" + UI.en.note + '</span><a href="' + gt("en") + '" target="_blank" rel="noopener">' + UI.en.read + "</a>";
    lede.parentNode.insertBefore(note, lede.nextSibling);
  }

  apply(lang);
  /* El indice del artículo se arma después; lo traducimos cuando aparezca */
  if (lang === "en") setTimeout(function () { apply(lang); }, 400);
})();
