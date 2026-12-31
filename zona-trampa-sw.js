/* Zona Trampa sin internet: guarda la página, no el mapa de calles. Primero red, si falla, lo guardado. */
const C='zt-2',A=['/zona-trampa','/zona-trampa/app.css?v=2','/zona-trampa/app.js?v=2','/zona-trampa/leaflet.css','/zona-trampa/leaflet.js','/zona-trampa/zonas.json','/zona-trampa/icono.svg'];
addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(A)).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('zt-')&&x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||!u.pathname.startsWith('/zona-trampa'))return;
e.respondWith(fetch(e.request).then(r=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put(e.request,k))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:e.request.mode==='navigate'}).then(r=>r||Response.error())))});
