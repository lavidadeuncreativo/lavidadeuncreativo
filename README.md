
 
 

## Inicio: tarjeta grande y color de las ondas
- La tarjeta grande del inicio siempre es el artículo más reciente del blog (nunca un expediente de Entre vivos y muertos).
- Las ondas de luz del fondo usan el color de ese artículo: cambia `--glow1`, `--glow2` y `--glow3` en el `<body>` de `index.html` (hoy rojo de cuarto oscuro del artículo de Sintétiko Lab: #E5482F, #F2876B, #F9CBBE; `--g` #C8361F).

## Bruma (/bruma)
- Herramienta: fondo en movimiento (WebGL, estilos Bruma y Halftone) con widgets de Música, Sonidos, Temporizador, Ambiente, Hora, Calendario, Notas, Respira y Pendientes (agenda por horas de 6:00 a 24:00: tocar para crear, arrastrar para mover, estirar para cambiar duración, pasos de 15 min). Los widgets se mueven, cambian de tamaño (esquina inferior derecha, doble clic para regresar) y se pueden fijar con el candado del dock.
- Frase en pantalla y modo enfoque del temporizador se quedan visibles aunque se escondan los widgets.
- Video de YouTube: mini (200 x 200, el mínimo que permite YouTube) por defecto; el botón Video lo agranda. No se puede esconder del todo por las reglas de YouTube.
- Acomodo: grid de columnas tipo iOS (`arrangeAll()` en `bruma.js`). La pantalla se divide en columnas de al menos 290 px; cada widget ocupa 1 o más columnas (`SPAN`) y se acomodan en el orden de `S.order`, cada uno en la columna más alta libre, con 16 px de separación. Si no caben, sigue hacia abajo con scroll (capa `#deck`). Arrastrar un widget sobre otro cambia el orden; la esquina cambia el ancho por columnas y el alto libre. El botón Acomodar regresa orden y tamaños originales.
- Al esconderse todo se ve la hora grande; si hay temporizador activo, se ve el temporizador.
- Respira: patrones en `BREATH` dentro de `bruma.js`.
- Archivos: `bruma/index.html`, `assets/bruma.css`, `assets/bruma.js`. Todo el código va en `bruma.js` (el CSP no deja scripts en línea).
- `/bruma` tiene su propio Content-Security-Policy en `vercel.json` (permite YouTube para las playlists y `blob:` para las canciones del usuario). La regla general excluye `/bruma`.
- Cada visitante puede agregar sus propias playlists de YouTube pegando el link ("+ Tu playlist"); se guardan en `S.myPls` de su navegador.
- Pendientes: cada bloque guarda su día (`d`) y su color automático (`c`); solo se ven los de hoy y se guardan 14 días. Se crea un bloque con doble clic.
- Playlists recomendadas: arreglo `PLAYLISTS` al inicio de `bruma.js`. Bruma arma su propia cola (aleatoria por defecto) con los IDs de la playlist y pide los títulos a `api/yt.js`, que consulta el oEmbed de YouTube y guarda en caché un día. El video de YouTube se queda visible porque lo exigen sus reglas. Tonos: arreglo `TONES`. Sonidos: `SOUNDS` (se generan en el navegador, sin archivos).
- El grano es una capa aparte (`#grainFx`) a resolución completa, no está dentro del shader.
- Las preferencias de cada visitante (colores, widgets abiertos y su posición) se guardan en su navegador (localStorage `bruma`).

- Que todo quepa: ningún widget pasa del alto de la pantalla; si no caben, el grid prueba columnas de 262 px y los widgets de abajo se ajustan al espacio que queda (scroll adentro). Si aun así no caben, la vista hace scroll.
- Interruptor "Marco y fondo de los widgets" en Ambiente (clase `body.bare`).
- Vistas (botón del dock): 5 plantillas (`TPL` en `bruma.js`) y hasta 8 vistas guardadas por el visitante (`S.views`).
- Si con todo abierto no cabe, la capa `#deck` se escala con `zoom` (0.9, 0.82 o 0.75); arrastrar y cambiar tamaño dividen entre `Z`.
- Preloader propio en `assets/bruma-pre.js` ("Bruma, un espacio para ti", fondo blanco). Usa la clase `.bpre` porque `.pl` ya la usan los botones de playlist.
- Agenda: 64 px por hora; el punto de cada bloque cambia su color y los signos (!! / !) su prioridad.

## Sintétiko Lab (/sintetiko-lab)
- Editor de fotos con 25 looks de rollo, 7 marcos, recorte y exportación (Completa o Instagram, o todas en .zip con JSZip desde cdnjs). Todo en el navegador (IndexedDB y localStorage con claves `cuarto-oscuro-`, el nombre anterior; no cambiarlas).
- Archivos: `sintetiko-lab/index.html`, `app.js`, `font.css` (Figtree en base64) y `OFL.txt` (va junto a `font.css`). Rutas absolutas `/sintetiko-lab/...` porque el sitio usa `trailingSlash: false`.
- Tiene su propio Content-Security-Policy en `vercel.json` (permite cdnjs, `data:` en fuentes y `blob:` en imágenes). La regla general excluye la página `/sintetiko-lab`.
- El nombre se escribe Sintétiko Lab (con acento); la URL y los nombres de archivo van sin acento.
- Artículo: `/blog/sintetiko-lab-looks-de-rollo`.

## Comunidad (newsletter en Kit)
- El hero del inicio tiene el formulario (`form[data-kit]`). `assets/comunidad.js` manda el correo a `api/suscribir.js` con fetch (el CSP tiene `form-action 'none'`, así que no se envía como formulario normal).
- `api/suscribir.js` lo pasa al formulario público de Kit "Comunidad web" (ID 10366136; se puede cambiar con la variable de entorno `KIT_FORM_ID` en Vercel). No usa API key. Tiene un campo trampa (`sitio`) contra bots.
- Kit manda el correo de confirmación (double opt-in). Después de confirmar, Kit redirige a `/gracias` (se configura en Kit: el formulario → Settings).
- Para poner el formulario en otra página: copia el `<form class="hm-join" data-kit>` del inicio y agrega `home-v3.css` y `comunidad.js`.

## Inicio v3
- Orden: hero de pantalla completa (la marca grande "lavidadeuncreativo.", la promesa, el formulario, los botones y Sígueme en Threads, Instagram y LinkedIn; en el inicio se esconde el logo del menú para no repetirlo), Herramientas gratis, Lo último que escribí, Mis otros proyectos (Entre vivos y muertos, Antojo, Los Muertos Mezcal y la playlist). Estilos en `assets/home-v3.css`.
- La regla de "tarjeta grande = artículo más reciente" ya no aplica: el inicio no tiene tarjeta grande. El color de las ondas sigue en el `<body>`.

## Barra de apoyo (assets/apoyo.js)
- Está en: Bruma, Sintétiko Lab (60 s, desde la 2ª visita), todos los artículos de `/blog` (al leer el 60%, desde la 1ª visita) y el inicio y `/gracias` solo con el botón "Invítame algo" (`data-auto="no"`).
- No está en Entre vivos y muertos: son casos reales con víctimas y pedir donativos ahí se siente fuera de lugar.
- Cualquier botón con `data-apoyo` abre las opciones (`window.Apoyo.abrir()`, en `comunidad.js`).
## Barra de apoyo en artículos nuevos
- `assets/post.js` agrega la barra de apoyo (`assets/apoyo.js`, modo guía, al leer el 60%) a cualquier página en `/blog/<slug>` que no la traiga ya. Así los artículos que se publiquen después la tienen sin hacer nada.
- Si un artículo trae su propia línea de `apoyo.js`, se respeta esa y no se duplica.

## Cursor
- `assets/cursor.js` (cursor tipo Figma con etiquetas) ahora hace una chispa al dar clic: anillo rojo de la marca y 8 rayitas. Se apaga con "reducir movimiento" y en pantallas táctiles.

## Sintétiko Lab en celular
- En pantallas de 900 px o menos (`sintetiko-lab/mobile.js` + el bloque de estilos "Celular" en `sintetiko-lab/index.html`).
- La foto ocupa la pantalla y se acomoda en el espacio libre arriba del panel. Los controles flotan en una hoja de vidrio translúcido sobre la barra de pestañas (Looks, Luz, Color, Efectos, Recorte, Marco). Tocar la pestaña abierta la cierra y la foto crece a pantalla completa.
- Controles: se deslizan desde cualquier parte del renglón (no hay que agarrar el control). De lado cambia el valor, arriba o abajo hace scroll, doble toque regresa al valor normal; se detiene un poquito en el cero con una vibración.
- Mientras mueves un control, la hoja se vuelve transparente y solo queda ese renglón, para ver el cambio en la foto.
- Mantener presionada la foto muestra la original (la primera vez sale un aviso que lo explica).
- En compu no cambia nada: las piezas regresan a su lugar.

## Inicio: tira del blog, apariencia al azar y cursor
- **Apariencia al azar** (`assets/fondo.js`): botón 🎲 abajo a la izquierda con el motor de fondo de Bruma (solo la bruma de luz, sin halftone) y a veces grano. Cada clic alterna claro y oscuro; en oscuro el inicio cambia de colores con `html.fondo-dark` (estilos al final de `home-v3.css`). También cambia el footer (`shader-footer.js` expone `window.FooterShader.colores()` y `.original()`) con una paleta propia, a 120°–220° del tono del fondo para que nunca sean iguales. Se guarda en `localStorage` (`lvdc-apariencia`); ↺ regresa al fondo y footer originales.
- **Cursor** (`assets/cursor.js`): la flecha crece 2.4 veces (con rebote) al pasar por links y botones.
- **Lo último que hice** (`assets/lista.js`): máximo 8 artículos. En compu la sección se queda fija y la lista avanza con el scroll de la página (sin caja con scroll propio, así la rueda nunca se atora). En celular se ven los 8 completos.
- **Negocios activos:** antes "Mis otros proyectos".
- **Idioma:** se quitó el botón ES/EN (`i18n.js` ya no se carga en ninguna página; el archivo se conserva por si se regresa).

## Recursos del blog solo con correo (assets/recursos.js)
- `post.js` lo carga en cualquier artículo con descargas (`a[download]` o links a `/media/` .pdf, .md, .zip, .csv, .xlsx, .docx).
- Al dar clic pide el correo, lo suscribe a Kit por `/api/suscribir` y baja el archivo. El navegador lo recuerda (`lvdc-comunidad`) y las siguientes descargas bajan directo.
- Es un candado amable: los archivos siguen en su dirección pública.

## Prueba social de la comunidad
- `api/suscribir.js` usa la API oficial v4 de Kit con `KIT_API_KEY` (crea a la persona como "inactive" y la agrega al formulario 10366136, que manda el correo de confirmación). Sin la key cae al formulario público, que desde el servidor suele quedar en cuarentena y no da de alta a nadie.
- `api/comunidad.js` lee el total de suscriptores activos de Kit con la variable de entorno `KIT_API_KEY` (Kit → Settings → Developer → API Key v4) y lo guarda 1 hora en caché.
- En el hero (`[data-kit-proof]`): desde 100 dice "Ya somos N"; con menos, "Sé de los primeros 100"; sin la variable o si Kit no responde, no se muestra nada. Nunca se inventa un número.

## Puerta de la comunidad en las herramientas (assets/puerta.js)
- Bruma y Sintétiko Lab piden unirse a la comunidad (correo a Kit por `/api/suscribir`) antes de usarse. Se carga en el `<head>` sin `defer`, con `data-nombre`.
- Quien ya dio su correo (inicio, descarga del blog o la puerta) tiene `lvdc-comunidad` en `localStorage` y entra directo. En otro navegador basta con volver a poner el correo.
- Para una herramienta nueva: `<script src="/assets/puerta.js?v=20261221a" data-nombre="Nombre"></script>` antes de `</head>`.
- Es un candado amable, no seguridad.

## Sintétiko Lab: marcos, nitidez y 4K
- **Color del borde** (`S.fcol`): Blanco, Negro o Crema en Borde liso, Polaroid e Instax (en Polaroid negra la letra a mano sale clara).
- **Esquinas** (`S.rad`, 0 a 100): redondea la foto dentro del Borde liso, Polaroid e Instax. Sin borde no se redondea, porque el JPG no tiene transparencia.
- **Quitar el marco:** tocar el marco que está puesto lo quita, o el botón "Quitar marco".
- **Nitidez** (Efectos, `sharp`): máscara de enfoque solo sobre la luz (sin halos de color) y con umbral, para no realzar el ruido de la foto; se aplica antes del grano. Realza el detalle que hay; no lo inventa.
- **Súper HD con IA (pendiente):** en el navegador se probó ESRGAN slim con TensorFlow.js y no convenció (artefactos y minutos por foto en celular). La opción buena es Real-ESRGAN en un servidor (por ejemplo Replicate) con una función en `api/`.
- **Exportar en 4K:** el lado largo queda en 3840 px (máximo 16 MP, el límite de los iPhone). Si la foto se agrandó, se le suma nitidez y se guarda en JPG al 95%.
- **Grano nítido:** el grano se genera con un mosaico de ruido de 768 px que se repite al tamaño real de la foto (granos de ~1 px, un poco más en fotos de más de 2600 px). Antes se generaba a 1400 px y se estiraba, y en fotos de celular quedaba en manchas.
- **Guardar en Fotos (celular):** al exportar se abre la hoja de compartir del teléfono con la foto; ahí "Guardar imagen" la deja en Fotos. Una página no puede escribir directo en la galería. Si el teléfono pide otro toque (tarda en revelar), el botón se queda listo con la foto ya revelada.

## SEO, GEO y AEO (checklist por página)
- `<title>` de 60 caracteres o menos y meta description de 110 a 160.
- Open Graph completo: og:title, og:description, og:url, og:type, og:image de 1200×630 (con width, height y alt), og:locale es_MX y og:site_name. Twitter: summary_large_image con title, description, image e image:alt.
- Artículos: article:published_time, article:modified_time y article:author.
- JSON-LD de los artículos: BlogPosting (author Person con sameAs a Threads, Instagram y LinkedIn; publisher Organization "lavidadeuncreativo" con logo; image como ImageObject; dateModified; mainEntityOfPage), BreadcrumbList y FAQPage, que solo se pone si la página muestra esas preguntas. Las herramientas llevan WebApplication.
- Un solo `<h1>` por página, imágenes con alt y con width/height, y la URL en sitemap.xml (con lastmod) y en llms.txt.
- Para revisar todo de un jalón: el script de auditoría está descrito en el PR "SEO, GEO y AEO".
- **Curva** (Luz, `S.curve` = [sombras, medios, luces] en 0 a 255): tres puntos que se arrastran arriba o abajo sobre una spline monótona (sin brincos). Curvas listas: Lineal, S suave, S fuerte, Clara, Oscura, Mate. Doble clic regresa a recta.
- **Claridad** (Luz, `clar`): contraste local de los medios tonos contra una versión muy borrosa de la luz. **Viveza** (Color, `vib`): sube más los colores apagados que los saturados y cuida los tonos de piel.
- "Borde negro" (el borde quemado de rollo) ahora se llama **Borde de rollo**, para no confundirlo con el Borde liso en negro.
- Exportar: JPG al 96% en Completa y 4K, 92% en Instagram.

## Seguridad
- **Encabezados** (`vercel.json`): CSP por página (sin scripts en línea; solo YouTube en Bruma), HSTS de 2 años con subdominios, nosniff, X-Frame-Options DENY, Referrer-Policy, Cross-Origin-Opener-Policy same-origin, X-Permitted-Cross-Domain-Policies none y Permissions-Policy que apaga cámara, micrófono, ubicación, pagos, USB, etc. (Bruma sí puede usar el micrófono, porque reacciona al sonido) y `upgrade-insecure-requests`.
- **Sin scripts de terceros en Sintétiko Lab:** JSZip 3.10.1 vive en `sintetiko-lab/vendor/` (con su licencia), ya no se carga de cdnjs.
- **`api/suscribir.js`:** solo acepta POST con JSON desde lavidadeuncreativo.com o sus vistas previas de Vercel, cuerpo de máximo 2 KB, campo trampa contra bots y 5 intentos cada 10 minutos por IP (en memoria). La API key de Kit solo vive en Vercel (`KIT_API_KEY`, tipo Sensitive).
- **`api/yt.js`:** solo GET, IDs validados con regex (máximo 50) y caché de un día.
- **Pendiente (necesita tu sí):** regla de límite en el Firewall de Vercel para `/api/suscribir` y proteger `main` en GitHub contra force push y borrado.
- **`.vercelignore`:** el README no se publica. **`/.well-known/security.txt`:** contacto para reportar fallas.
- **GitHub:** secret scanning y push protection activos.

## Inicio limpio (dic 2026)
- Hero: nombre, promesa, un solo campo de correo, la cinta "Últimas creaciones" y "Desliza" con la flecha brincando. Las redes e "Invítame algo" viven en el footer.
- "Últimas creaciones": cinta de logos que se mueve sola (CSS, `.hm-cinta` en `home-v3.css`), se detiene con el mouse encima y respeta "reducir movimiento". Los logos van en un solo color (`var(--ink)`): negro en claro y blanco en oscuro. La lista va dos veces en el HTML (la segunda con `aria-hidden`) para que la vuelta sea continua; si cambias un logo, cámbialo en las dos.
- "Lo último en el blog": dial tipo sundial (`assets/dial.js`). Se arma solo con la lista `<ol>` del HTML (máximo 10); el título corto sale de `data-corto` o, si no hay, de lo que va antes de los dos puntos. Gira con el scroll de la página: la sección queda fija (sticky) y cada 190 px de scroll (150 en celular) pasa al siguiente; no intercepta la rueda. Arrastre, clic y flechas mueven el scroll. Si la pantalla es muy baja para fijarlo, gira solo cada 4.5 s.
- Portadas del dial: usa `data-portada` de cada artículo (su imagen para compartir de 1200x630); si no hay, la miniatura.
- Después del blog: bloque "La comunidad" con su propio formulario (`form[data-kit]`) y "Preguntas frecuentes" con `<details>`. Las preguntas están también en el schema `FAQPage` del `<head>`: si cambias una, cámbiala en los dos lugares.

## Preloader del inicio (dic 2026)
- **Preloader** (`assets/preloader.js`): en el inicio dice "Humain made." en fondo blanco (#fff, igual que la página, así no hay destello) con "made." en el rojo de la marca. El del blog sigue en negro con "¿Tiempo para leer?". Si cambias el JS, sube el `?v=` en `index.html` y `blog/index.html`.

## Landing de Sintétiko Lab (/sintetiko)
- `sintetiko/index.html` + `assets/sintetiko.css` + `assets/sintetiko-landing.js`. Usa el sistema del sitio (header, footer, fondo, Instrument Serif, kicker mono, rojo de la marca, `.hm-chip`, `.hm-sec`, `.hm-faq`, `.hm-unete`); lo de rollo va solo dentro de las piezas del producto. El editor sigue en `/sintetiko-lab`, sin cambios: la landing solo lleva a él.
- Toques del editor: fuga de luz sobre la captura, íconos reales de los 7 marcos y letra a mano (Caveat) en la Polaroid.
- Los rollos y los marcos se copiaron de `sintetiko-lab/app.js` (LOOKS y FRAMES). Si agregas un look o un marco, cámbialo también aquí (emulaciones, preguntas y schema).
- **Antes y después:** `sintetiko-combi-antes.jpg` es IMG_1902 (la original) y `sintetiko-combi-despues.jpg` es IMG_1969 (editada), recortadas igual para que coincidan. El deslizador hace un barrido lento la primera vez que aparece.
- **Carrusel del hero:** 13 fotos de Isra editadas con Sintétiko Lab (`sintetiko-m-*.jpg`, 640 px de alto, sin EXIF). Se acomodan al azar en cada visita y se mueven de izquierda a derecha (el JS duplica la lista para que la vuelta no se note). Se detiene al pasar el mouse y queda quieto con "reducir movimiento".
- **Precarga propia:** `assets/sintetiko-pre.js`: una foto instantánea en blanco donde se revela una de las fotos del carrusel (al azar), de lechosa a color. La de "Humain made." es solo del inicio.
- **Captura con funciones:** puntos numerados con línea y etiqueta sobre la captura (`.cos`, posiciones en % de la imagen `sintetiko-lab-portada.jpg`); aparecen uno por uno. En celular solo los números y una lista abajo (`.co-ley`).
- **Emulaciones disponibles:** una línea discreta con los 25 nombres que corre despacio. Se quitaron la tira de negativo, el selector de rollos y la fecha de desechable.
- **Polaroid:** marco hecho con CSS alrededor de una foto real (`sintetiko-polaroid-tacos.jpg`).

## Herramientas en el inicio (dic 2026)

- Nueva sección "Herramientas gratis" (`#herramientas`) entre el hero y "Lo último en el blog": tarjetas de Sintétiko Lab (→ `/sintetiko`) y Bruma (→ `/bruma`). Estilos `.hm-tool*` al final de `home-v3.css`.
- La flecha "Desliza" del hero baja a `#herramientas` en vez de al blog.
- En la cinta "Últimas creaciones", Sintétiko Lab va a su landing `/sintetiko` (antes `/sintetiko-lab`).
- La lista del blog no cambió.

### Ajustes finales de /sintetiko (22 dic 2026)

- Precarga (`assets/sintetiko-pre.js`): caen 4 Polaroids con fotos distintas al azar, una cada 0.34 s, se enciman con giros al azar y cada una se revela rápido; todo sale a los 2 s.
- Orden: hero con carrusel → captura con funciones → "Todo lo del revelado" → "Antes y después" → Polaroid → emulaciones → pasos → FAQ → comunidad.
- "Antes y después": la línea va y viene sola mientras se ve (7 s por vuelta); si la arrastras, se queda y retoma a los 4 s. Con "reducir movimiento" queda fija a la mitad.
- Emulaciones: Figtree normal, 56 px entre nombres.
- Nota de la Polaroid: "noche de taquitos".

## Revisión de seguridad (22 dic 2026)

- Encabezados en `vercel.json`: CSP por página (general, Bruma, Sintétiko Lab; CodeDaw trae la suya en su PR), HSTS, `nosniff`, `Referrer-Policy`, `X-Frame-Options: DENY` + `frame-ancestors 'none'`, `Permissions-Policy` con micrófono solo en Bruma (y CodeDaw en su PR), COOP. Sin cambios necesarios.
- Sin scripts en línea ni `onclick=` en el HTML; los JSON-LD son bloques de datos y la CSP no los bloquea.
- No hay scripts externos en el HTML. Lo único que se carga de fuera es la API de YouTube en Bruma (no admite SRI porque cambia sola) y lamejs en CodeDaw (limitado por CSP a sus dos URLs exactas).
- `/api/suscribir`: solo acepta POST JSON chico desde el propio dominio o sus vistas previas, campo trampa `sitio`, límite de 5 intentos por IP cada 10 minutos y doble confirmación en Kit.
- Nuevo: página `404.html` con un juego del avión de papel (`assets/avion-404.js`: toca o espacio para volar, récord en `lvdc-avion-record`, con "reducir movimiento" espera a que toques "Jugar") y `Disallow: /api/` en `robots.txt`. `/.well-known/security.txt` ya existía.

## Legal y aviso de cookies (dic 2026)

- `/terminos` y `/privacidad`: generadas con un script, estilos en `assets/legal.css`. Enlazadas desde el pie de todas las páginas que tienen pie (inicio, landings, blog, Entre vivos y muertos, Bruma) y desde la puerta de la comunidad (`assets/puerta.js`).
- `assets/aviso.js`: aviso de cookies informativo en todas las páginas. El sitio no pone cookies propias ni de rastreo (Vercel Web Analytics no usa cookies), así que solo dice "Entendido" y enlaza a privacidad y términos. Sale una vez (clave `lvdc-aviso`). En Bruma y Sintétiko Lab sale como pastilla (`data-modo="pastilla"`).
- Lo que se guarda en el navegador (lo que describe el aviso de privacidad): `lvdc-comunidad`, `lang`, `lvdc-apariencia`, `ldc-desk-pos`, `pl-seen*`, `apoyo-lvdc`, `lvdc-aviso`, `bruma`, `bruma-visit`, `evym-keys`, `sl-hint-orig`, `sintetiko-tema`, `cuarto-oscuro-*` y la base IndexedDB `cuarto-oscuro` (Sintétiko Lab). CodeDaw agrega `sintetiko-beats-v1`, `sintetiko-beats-tema`, `codedaw-recorrido-v1`, `sintetiko-v2` y la base IndexedDB `codedaw`.
- Si se agrega rastreo con cookies (píxeles, anuncios), el aviso tiene que pasar a pedir permiso antes de cargarlo.

## CodeDaw (/codedaw y /codedaw/estudio, dic 2026)

- `codedaw/estudio/`: el estudio tal cual vino en CodeDaw.zip (mismo orden de scripts, mismos MP3 en `s/`, `LICENSE-soundfont.txt`, mismas claves de localStorage). Solo se agregó `<base href="/codedaw/estudio/">` (con `trailingSlash:false` la URL queda sin diagonal y las rutas relativas como `s/piano.mp3` se romperían) y el favicon.
- `vercel.json`: el estudio tiene su propia CSP (`'unsafe-eval'` porque `engine.js` arma los patrones con `new Function`, lamejs solo desde sus dos URLs exactas en jsDelivr y cdnjs, `blob:` para audio) y `microphone=(self)`. Los MP3 de `s/` salen como `audio/mpeg`.
- `codedaw/index.html`: la landing original del zip (hero, estructura y estilos de Isra). Cambios: su `<script>` en línea pasó a `codedaw/landing.js` por la CSP, rutas absolutas (`/codedaw/estudio`, `/codedaw/dots.js`, capturas en `/codedaw/`), metadatos para compartir, barra arriba con el logo y el enlace al sitio, pie con enlaces a términos y privacidad, la sección de calificaciones escondida desde el HTML (`hidden`) una sección de preguntas frecuentes con su mismo estilo, captura del estudio recortada limpia dentro de una ventana de navegador, título en una línea, manchas de puntos más grandes (`codedaw/dots.js` es copia del estudio con otra escala) y el logo con el halo arcoíris moviéndose (máscara `codedaw/logo-puntos.svg`) arriba y a todo lo ancho al final.
- Logo: la palabra "CodeDaw" hecha de puntos tipo halftone (matriz de 5 × 7 por letra, puntos apagados tenues). `codedaw/logo.svg` (se adapta a modo oscuro), `codedaw/marca.svg` ("CD" para favicon), `favicon-32.png`, `apple-touch-icon.png`, `icono-512.png`. Va en la barra de la landing, la cinta y la tarjeta del inicio.
- Artículo en borrador: `blog/codedaw-estudio-de-musica-gratis/` con `noindex`; no está en el índice del blog, RSS ni sitemap.
- Inicio: CodeDaw en "Herramientas gratis" y en la cinta "Últimas creaciones".
- Efectos de la landing (`codedaw/fx.css`, `codedaw/fx.js`): página toda blanca; logo hecho de código (canvas: la matriz de puntos de "CodeDaw" con caracteres que cambian y se "decodifican" al aparecer), arriba y a todo lo ancho al final con un halo suave; números que cuentan; captura del estudio con cabezal en loop y tiempo, y 9 funciones que se señalan al bajar (lista numerada en celular); onda de puntos en el fondo del hero que sigue el micro solo si la persona toca "Activa el micro" (el audio no sale del navegador). `vercel.json` da `microphone=(self)` también a `/codedaw` para eso. Todo quieto con "reducir movimiento".
- Las capturas `codedaw/estudio-*.jpg` están recortadas limpias y sin la línea fija del cabezal (la pone `fx.js`).

## Backstage, el club (dic 2026, vista previa)

Planes: sin cuenta (Sintétiko Lab con marca de agua y CodeDaw con 30 s), Comunidad (gratis con correo: 3 descargas completas al mes, prompts y recursos), mensual de $99 MXN y "Backstage de por vida" por lotes de 20 ($500, $790, $990; `LOTES` en `api/_club.js`). El nombre vive en `assets/club-nombre.js`.

Cómo funciona:
- Miembros en una base de Notion (`api/_notion.js`); el servidor crea las columnas que falten. Solo las funciones de Vercel hablan con Notion.
- Entrar: enlace por correo con Resend (`/api/club/entrar`), ficha firmada de 20 min que `/api/club/verificar` cambia por una sesión firmada (1 h, con el plan dentro) y una ficha para renovar (30 días, `/api/club/renovar`). Así cada descarga no consulta Notion.
- Antes de cada descarga, Sintétiko Lab y CodeDaw llaman `Club.permiso()` (`/api/club/exportar`). Comunidad cuenta sus 3 al mes en su fila de Notion.
- Pagos con Mercado Pago: mensual con preapproval y de por vida con pago único al precio del lote. `/api/club/webhook` valida la firma, consulta a Mercado Pago y escribe en Notion. El contador del lote se lee de Notion y se guarda 60 s en memoria.
- `OWNER_EMAILS` da acceso de por vida solo después de entrar con el enlace del correo.
- Candado: solo se aceptan tokens de prueba (`TEST-`) hasta poner `CLUB_COBRO_REAL=si`.
- Variables en Vercel: `NOTION_TOKEN`, `NOTION_DB_ID`, `SESSION_SECRET`, `RESEND_API_KEY`, `CLUB_FROM`, `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET`, `OWNER_EMAILS`, `CLUB_COBRO_REAL`.
- Aviso de pagos en Mercado Pago: `https://lavidadeuncreativo.com/api/club/webhook`, eventos "Pagos" y "Planes y suscripciones".
- Borrador legal: `docs/club-legal-borrador.md`.

## Zona Trampa (/zona-trampa)
- Mapa de parquímetros de la CDMX por día y hora, precio legal y guía "Me están espantando". Sin puerta de comunidad, porque se usa en una emergencia.
- Archivos: `zona-trampa/index.html`, `app.css`, `app.js`, `zonas.json` (límites de colonias) y Leaflet local. Tiene su propia regla en `vercel.json` (permite el mapa de OpenStreetMap y la ubicación).
- Actualizar: `UMA` en `app.js` cada febrero y `PRECIOS` (tarifa y retiro de la araña) cada enero. También el texto de precios de `index.html`.
- Horarios: `PQ` y `estado()`. Las grúas del mapa son animación; nunca poner ubicaciones reales de policías.
- `/zona-trampa#sos` abre directo la guía de emergencia. Nada de lo que escribe la persona sale de su navegador.
- Sin internet: `zona-trampa-sw.js` (en la raíz). Al cambiar `app.js` o `app.css`, sube el número `?v=` en `index.html` y en ese archivo, y cambia el nombre `zt-N`.
- "¿Puedo dejarlo aquí?" usa la lista `SE` (artículo 30). El buscador de calles usa Nominatim, solo al pedirlo.
