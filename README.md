
 
 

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

## Barra de apoyo en artículos nuevos
- `assets/post.js` agrega la barra de apoyo (`assets/apoyo.js`, modo guía, al leer el 60%) a cualquier página en `/blog/<slug>` que no la traiga ya. Así los artículos que se publiquen después la tienen sin hacer nada.
- Si un artículo trae su propia línea de `apoyo.js`, se respeta esa y no se duplica.

## Cursor
- `assets/cursor.js` (cursor tipo Figma con etiquetas) ahora hace una chispa al dar clic: anillo rojo de la marca y 8 rayitas. Se apaga con "reducir movimiento" y en pantallas táctiles.
