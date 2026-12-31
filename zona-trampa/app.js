/* Zona Trampa. Todo corre en el navegador: nada de lo que escribe la persona sale de su celular.
   Para actualizar precios: UMA (cada febrero) y PRECIOS (cada enero). Horarios: PQ y estado(). */
"use strict";
{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const UMA=117.31,PRECIOS={2026:[3.4,340],2027:[3.5,353]},mx=n=>'$'+n.toLocaleString('es-MX',{minimumFractionDigits:2,maximumFractionDigits:2});
const quieto=matchMedia('(prefers-reduced-motion:reduce)').matches;
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem('zt.'+k))??d}catch{return d}},put=(k,v)=>{try{localStorage.setItem('zt.'+k,JSON.stringify(v))}catch{}};
let placas=get('placas','cdmx');

/* Hora de la Ciudad de México */
const DF=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Mexico_City',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
function hoy(ms=Date.now()){const p=Object.fromEntries(DF.formatToParts(ms).map(x=>[x.type,+x.value]));return{y:p.year,m:p.month,d:p.day,h:p.hour+p.minute/60,w:new Date(Date.UTC(p.year,p.month-1,p.day)).getUTCDay()}}
const precio=()=>PRECIOS[hoy().y]||PRECIOS[2027],arana=()=>precio()[1];
/* Descansos oficiales: 1 ene, primer lunes de feb, tercer lunes de mar, 1 may, 16 sep, tercer lunes de nov, 25 dic */
const fest=({m,d,w})=>[[1,1],[5,1],[9,16],[12,25]].some(f=>f[0]===m&&f[1]===d)||w===1&&(m===2&&d<8||(m===3||m===11)&&d>14&&d<22);

/* Efectos */
$('h1').innerHTML='Antes de estacionarte, mira si es zona trampa'.split(' ').map((w,i)=>`<span aria-hidden="true" style="--i:${i}">${w}</span>`).join(' ');
const conteo=b=>{const n=+b.dataset.n,s=b.dataset.s||'',t=performance.now();const f=x=>{const k=Math.min(1,(x-t)/1400);b.textContent=Math.round(n*(1-(1-k)**4)).toLocaleString('es-MX')+s;if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)};
const vista=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;e.target.classList.add('on');if(!quieto)$$('[data-n]',e.target).forEach(conteo);vista.unobserve(e.target)}),{threshold:.12});
$('#bars').innerHTML=[['Raya amarilla o letrero de no estacionarse',59014],['Banqueta, cruce peatonal o ciclovía exclusiva',22851],['Ciclovía o ciclocarril',15777],['Estacionarse en vía primaria',11337],['Doble fila',10798],['Lado izquierdo junto a camellón',7812]].map(([n,v])=>`<div class="bar"><div><b>${n}</b><span class="mut">${v.toLocaleString('es-MX')}</span></div><u style="--w:${v/59014*100}%"></u></div>`).join('');
$$('.rv').forEach(e=>vista.observe(e));
if(!quieto){let q=7200;setInterval(()=>{q=q>6600?q-1:7200;$('#demo').textContent=hms(q)},1e3)}
function hms(s){return`${s/3600|0}:${String((s/60|0)%60).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`}

/* Parquímetros. dias: 0 domingo a 6 sábado */
const gen=['Parkum','Mueve Ciudad'],lv='Lunes a viernes, 8:00 a 20:00';
const PQ={bjn:[lv,gen],bjs:[lv,[...gen,'Blinkay']],anz:[lv,gen],flo:[lv,gen],lom:[lv,gen],
pol:['Lunes a viernes, 8:00 a 20:00. Entre Arquímedes, Horacio, Molière y Reforma: miércoles a sábado, hasta la 1:00',gen],
rom:['Lunes a miércoles, 8:00 a 20:00. Jueves a sábado, 8:00 a 1:00',gen],
gua:['No encontré su horario publicado. Revisa el letrero de la calle',gen],jua:['Aquí opera otro sistema, no ecoParq. Revisa el letrero de la calle',['Yo! Estacionándome']]};
/* si, no, parte (solo una parte de la zona) o duda. h va de 6 a 26: después de 24 es la madrugada de ese mismo día de cobro */
function estado(z,w,h,f){if(z==='gua'||z==='jua')return'duda';if(f||w===0)return'no';const d=h>=8&&h<20,n=h>=20&&h<25;
if(z==='rom')return d||n&&w>=4?'si':'no';
if(z==='pol'){if(w===6)return h>=8&&h<25?'parte':'no';return d?'si':n&&w>=3?'parte':'no'}
return w<6&&d?'si':'no'}
let vivo=true,W=0,H=12,F=false;
function reloj(){if(!vivo)return;let t=hoy();if(t.h<6){const a=hoy(Date.now()-864e5);W=a.w;F=fest(a);H=Math.min(26,t.h+24)}else{W=t.w;H=t.h;F=fest(t)}}
reloj();
const est=z=>estado(z,W,H,F),DN=['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
const hh=h=>`${Math.floor(h)%24}:${String(Math.floor(h%1*60)).padStart(2,'0')}`;

/* Mapa */
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const dentro=([y,x],r)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const[a,b]=r[i],[d,e]=r[j];if((b>x)!==(e>x)&&y<(d-a)*(x-b)/(e-b)+a)c=!c}return c};
const enZ=(p,z)=>z.g.some(q=>dentro(p,q));
let Z=[],sel=null,map,pin,capa={},marca={},borde,est0=get('est',null);
const EST={si:'#e8502f',parte:'#f2a48e',no:'#8d8d94',duda:'#8d8d94'};
const estilo=e=>({color:e==='si'||e==='parte'?'#e8502f':'#6f6f76',weight:2,dashArray:e==='si'?null:'5 5',fillColor:EST[e],fillOpacity:e==='si'?.38:e==='parte'?.28:.1});
function pinta(){for(const z of Z)if(z.z){const e=est(z.z);if(z.e===e)continue;z.e=e;capa[z.k]?.setStyle(estilo(e));const m=marca[z.k]?.getElement();if(m)m.className=m.className.replace(/ (si|no|parte|duda)\b/g,'')+' '+e}
$('#cuando').textContent=vivo?`Ahorita, ${hh(H)}`:`${DN[W]}, ${hh(H)}`;$('#ahora').hidden=vivo;if(sel?.z&&sel.eh!==H+'|'+W&&!play){sel.eh=H+'|'+W;sel.ep=null}const r=$('#hr');if(document.activeElement!==r||vivo||play)r.value=H;r.style.setProperty('--p',(H-6)/20*100+'%');
$$('#dias button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.w===W));if(sel&&sel.ep!==(sel.z?est(sel.z):'')){card(0)}}
function card(anima=1){const z=sel,c=$('#card'),pq=PQ[z.z],e=z.z?est(z.z):'',loc=placas==='cdmx',cu=vivo?'Ahorita':'A esa hora';sel.ep=e;
const T={si:`${cu} sí cobra`,no:F&&vivo?'Hoy es descanso oficial, no cobra':`${cu} no cobra`,parte:`${cu} cobra solo en una parte`,duda:'Hay parquímetro, revisa el letrero'};
const cost=pq?(loc?[mx(5*UMA),`Multa desde ese monto, sin descuento. Con placas de CDMX no te toca araña por parquímetro.`]:[mx(10*UMA+arana()),`Multa máxima de ${mx(10*UMA)} más ${mx(arana())} por quitar la araña.`]):(loc?[mx(5*UMA),`Raya amarilla: desde ${mx(10*UMA)}, a la mitad si pagas en 30 días.`]:[mx(10*UMA),`Raya amarilla: ${mx(20*UMA)}, a la mitad si pagas en 30 días.`]);
let pk='';if(est0&&vivo)pk=`<div class="reloj"><div><p class="mut sm">Se vence en</p><b data-pk></b></div><button class="lnk" data-quita>Ya me fui</button></div><div class="fila"><button class="lnk" data-ics>Alarma en mi calendario</button>${carro?`<a class="lnk" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&travelmode=walking&destination=${carro.join(',')}">Llévame a mi coche</a>`:'<button class="lnk" data-carro>Guardar dónde lo dejé</button>'}</div>`;
else if(pq&&e!=='duda'){const q=cobro(z.z,dur);pk=`<div class="mins" role="group" aria-label="Cuánto te quedas">${[30,60,120,240].map(m=>`<button data-dur="${m}" aria-pressed="${m===dur}">${m<60?m+' min':m/60+' h'}</button>`).join('')}</div><p class="paga"><b>${q.min?mx(q.min/15*precio()[0]):'Nada'}</b><span>${q.min?`por ${tm(q.min)}${q.min<dur?'. El resto del tiempo no cobra':''}${q.parte?', si te toca la parte que cobra':''}`:'A esa hora no cobra'}</span></p>${q.min&&vivo?'<button class="pill" data-pague>Ya pagué, corre el tiempo</button>':''}`}
c.classList.remove('sw');c.innerHTML=`<div><h2>${esc(z.n)}</h2><p class="mut">${esc(z.a)}</p></div><p class="est ${e}"><i></i>${pq?T[e]:'No está en las zonas de parquímetro'}</p>${pq?`<div class="row"><p class="k">Horario</p><p>${pq[0]}.</p><p class="mut sm">Se paga con monedas o en ${pq[1].join(', ')}.</p></div>`:`<div class="row"><p class="k">Aquí cuida esto</p><p>Raya amarilla, banqueta, ciclovía y doble fila: son las multas de estacionamiento más comunes de la ciudad, y ahí sí puede venir la grúa.</p></div>`}${pq&&pk?`<div class="row"><p class="k">${est0&&vivo?'Tu parquímetro':'¿Cuánto te quedas?'}</p>${pk}</div>`:''}${salida(z,e)}<div class="row"><p class="k">Lo que cuesta por la buena</p><div class="seg">${[['cdmx','Placas CDMX'],['for','De otro estado']].map(([k,t])=>`<button data-pl="${k}" aria-pressed="${placas===k}">${t}</button>`).join('')}</div><p class="big">${cost[0]}</p><p class="mut sm">${cost[1]}</p></div>`;
if(anima){void c.offsetWidth;c.classList.add('sw')}tick0()}
/* Minutos que se cobran si llegas a la hora elegida y te quedas m minutos */
let dur=get('dur',60),carro=get('carro',null),punto0=null,linea,libre;
const tm=m=>m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+m%60+' min':'');
function cobro(z,m){let n=0,parte=false,fin=0;for(let k=0;k<m;k+=15){const e=estado(z,W,H+k/60,F);if(e==='si'||e==='parte'){n+=15;fin=k+15;if(e==='parte')parte=true}}return{min:n,parte,fin}}
/* Punto más cercano fuera de las zonas de parquímetro */
const KY=110.95,KX=105.1;
function cerca(z){const p=punto0||z.c;let b=null;for(const o of Z){if(o.z||Math.abs(o.c[0]-p[0])>.04||Math.abs(o.c[1]-p[1])>.04)continue;for(const a of o.g)for(let i=1;i<a.length;i++){const[y1,x1]=a[i-1],[y2,x2]=a[i],dy=(y2-y1)*KY,dx=(x2-x1)*KX,L=dy*dy+dx*dx||1e-9,t=Math.max(0,Math.min(1,((p[0]-y1)*KY*dy+(p[1]-x1)*KX*dx)/L)),q=[y1+(y2-y1)*t,x1+(x2-x1)*t],d=Math.hypot((p[0]-q[0])*KY,(p[1]-q[1])*KX);if(!b||d<b.d)b={d,q,o}}}return b}
const met=d=>d<1?Math.max(50,Math.round(d*20)*50)+' m':d.toFixed(1)+' km';
function salida(z,e){z.s??=null;if(!z.z||e==='no'||!Z.length)return'';const b=cerca(z);return b?`<div class="row"><p class="k">¿No quieres pagar?</p><p><b>${esc(b.o.n)}</b> no está en la lista de parquímetros. Está a unos ${met(b.d)} en línea recta.</p><button class="lnk" data-libre>Ver en el mapa</button><p class="mut sm">Ahí cuida la raya amarilla y las cocheras.</p></div>`:''}
function verLibre(){const b=cerca(sel),p=punto0||sel.c;linea?.remove();libre?.remove();linea=L.polyline([p,b.q],{color:'#0f8a55',weight:4,dashArray:'2 9',lineCap:'round',interactive:false}).addTo(map);libre=L.polygon(b.o.g.map(r=>[r]),{color:'#0f8a55',weight:2,fillColor:'#0f8a55',fillOpacity:.14,interactive:false}).addTo(map);map.flyToBounds(L.latLngBounds([p,b.q]).pad(1.1),{maxZoom:16,animate:!quieto,paddingBottomRight:innerWidth>860?[380,0]:[0,0]});$('#mapa').scrollIntoView({block:'start'})}
function pick(z,fly=1,en=null){sel=z;punto0=en;linea?.remove();libre?.remove();card();put('zona',z.k);if(!map)return;borde?.remove();if(!z.z)borde=L.polygon(z.g.map(r=>[r]),{color:'#0c0c0d',weight:2,fillOpacity:.04,interactive:false}).addTo(map);
pin?.remove();pin=L.marker(en||z.c,{icon:L.divIcon({className:'pin',html:'<i></i><b><svg width="20" height="20" viewBox="0 0 20 20"><path d="M4 4l12 12M16 4L4 16" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/></svg></b>',iconSize:[0,0]}),interactive:false,zIndexOffset:900}).addTo(map);
const n=fly?15:Math.max(14,map._loaded?map.getZoom():14),p=map.project(en||z.c,n).add([innerWidth>860?180:0,innerWidth>860?0:10]),c=map.unproject(p,n);fly&&!quieto?map.flyTo(c,n,{duration:1.1}):map.setView(c,n)}
async function init(){try{const r=await fetch('/zona-trampa/zonas.json');if(!r.ok)throw 0;Z=await r.json();
map=L.map('map',{scrollWheelZoom:false,zoomControl:false,minZoom:10,maxZoom:18,maxBounds:[[18.95,-99.5],[19.75,-98.8]]});L.control.zoom({position:'topleft'}).addTo(map);map.attributionControl.setPrefix('Leaflet').setPosition('bottomleft');
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, Datos Abiertos CDMX'}).addTo(map);
for(const z of Z)if(z.z){capa[z.k]=L.polygon(z.g.map(r=>[r]),estilo('no')).addTo(map);marca[z.k]=L.marker(z.c,{icon:L.divIcon({className:'pm',html:'<i>P</i>',iconSize:[0,0]}),title:z.n,keyboard:false}).on('click',()=>pick(z)).addTo(map)}
map.on('click',e=>{const p=[e.latlng.lat,e.latlng.lng],z=Z.find(z=>enZ(p,z));if(z)pick(z,0,p)});
pick(Z.find(z=>z.k===get('zona','014-030'))||Z.find(z=>z.z),0);pinta();if(!quieto)requestAnimationFrame(pasea)}catch(e){console.error(e);$('#card').innerHTML='<h3>No cargó el mapa</h3><p class="mut">Revisa tu conexión y vuelve a abrir la página. “Me están espantando” sí funciona.</p>'}}

/* Línea del tiempo */
$('#dias').innerHTML=[1,2,3,4,5,6,0].map(w=>`<button type="button" data-w="${w}" aria-label="${DN[w]}">${DN[w].slice(0,3)}</button>`).join('');
let play=0;const para=()=>{cancelAnimationFrame(play);play=0;$('#dia').textContent='Ver el día completo'};
const fijo=()=>{vivo=false;F=false};
$('#hr').oninput=e=>{para();fijo();H=+e.target.value;pinta()};
$('#dias').onclick=e=>{const b=e.target.closest('button');if(!b)return;para();if(vivo)H=Math.round(H*2)/2;fijo();W=+b.dataset.w;pinta()};
$('#ahora').onclick=()=>{para();vivo=true;reloj();pinta()};
$('#dia').onclick=()=>{if(play)return para();fijo();if(map&&map.getZoom()>13)map.flyTo([19.405,innerWidth>860?-99.165:-99.18],13,{animate:!quieto});const t=performance.now();$('#dia').textContent='Detener';const f=x=>{H=Math.min(26,6+Math.floor((x-t)/14e3*40)/2);pinta();if(H<26)play=requestAnimationFrame(f);else para()};play=requestAnimationFrame(f)};
setInterval(()=>{if(vivo){reloj();pinta()}},3e4);

/* Cuadrillas: animación de ambiente. Salen solo en zonas que están cobrando y nunca son ubicaciones reales. */
const GRUA='<svg viewBox="0 0 34 34"><rect x="11" y="3" width="12" height="28" rx="4" fill="#0c0c0d"/><rect x="13" y="8" width="8" height="5" rx="1.5" fill="#9fd0e6"/><rect x="13" y="16" width="8" height="12" rx="1.5" fill="#f4c430"/><path d="M14 18l6 8M20 18l-6 8" stroke="#0c0c0d" stroke-width="1.6"/><circle class="t1" cx="14.4" cy="5.6" r="2" fill="#ff4a2b"/><circle class="t2" cx="19.6" cy="5.6" r="2" fill="#3c8dff"/></svg>';
const ARANA='<svg viewBox="0 0 30 30"><circle cx="15" cy="15" r="13" fill="#0c0c0d"/><circle cx="15" cy="15" r="6" fill="#d9d9dc"/><path d="M15 15 4 6M15 15 26 6M15 15v14" stroke="#f4c430" stroke-width="4.4" stroke-linecap="round"/><circle cx="15" cy="15" r="4" fill="#f4c430" stroke="#0c0c0d" stroke-width="1.4"/></svg>';
let G=[],ult=0,rev=0,ve=true;new IntersectionObserver(e=>ve=e[0].isIntersecting).observe($('#map'));
function punto(z){const r=z.g[0],a=r.map(p=>p[0]),b=r.map(p=>p[1]),y0=Math.min(...a),y1=Math.max(...a),x0=Math.min(...b),x1=Math.max(...b);for(let i=0;i<40;i++){const p=[y0+Math.random()*(y1-y0),x0+Math.random()*(x1-x0)];if(enZ(p,z))return p}return z.c}
function ruta(g){const a=g.p,b=punto(g.z);g.a=a;g.b=b;g.t=0;const d=Math.hypot((b[0]-a[0])*111,(b[1]-a[1])*105);g.v=1/Math.max(2.4,d*9);g.an=Math.atan2((b[1]-a[1])*105,(b[0]-a[0])*111)*180/Math.PI}
function pasea(x){requestAnimationFrame(pasea);if(!ve||document.hidden||!map||x-ult<33)return;const dt=Math.min(.1,(x-ult)/1e3);ult=x;
if(x-rev>700){rev=x;const bd=map.getBounds(),on=map.getZoom()>=13?Z.filter(z=>z.z&&(z.e==='si'||z.e==='parte')&&bd.contains(z.c)):[];
for(const g of G)if(!g.s&&!on.includes(g.z)){g.s=x;g.m.getElement()?.classList.add('sale')}
G=G.filter(g=>g.s&&x-g.s>850?(g.m.remove(),0):1);
for(const z of on){const k=z===sel&&map.getZoom()>=14?3:1;if(G.length<14&&G.filter(g=>g.z===z&&!g.s).length<k){const p=punto(z),g={z,p};g.m=L.marker(p,{icon:L.divIcon({className:'gr',html:`<div>${GRUA}</div>`,iconSize:[0,0]}),interactive:false,keyboard:false,zIndexOffset:400}).addTo(map);ruta(g);G.push(g);break}}}
for(const g of G){if(g.w>0){g.w-=dt;if(g.w<=0)ruta(g);continue}g.t+=dt*g.v;const k=g.t<.5?2*g.t*g.t:1-(2-2*g.t)**2/2;if(g.t>=1){g.p=g.b;g.w=1.6;if(!g.s){const m=L.marker(g.b,{icon:L.divIcon({className:'ar',html:`<div>${ARANA}</div>`,iconSize:[0,0]}),interactive:false,keyboard:false}).addTo(map);setTimeout(()=>m.remove(),4200)}continue}
g.p=[g.a[0]+(g.b[0]-g.a[0])*k,g.a[1]+(g.b[1]-g.a[1])*k];g.m.setLatLng(g.p);const s=g.m.getElement()?.querySelector('svg');if(s)s.style.transform=`rotate(${g.an}deg)`}}

/* Buscar y ubicarme */
const find=t=>{const q=norm(t.trim());return q?Z.filter(z=>norm(z.n).includes(q)).sort((a,b)=>norm(b.n).startsWith(q)-norm(a.n).startsWith(q)||!!b.z-!!a.z||a.n.length-b.n.length).slice(0,6):[]};
const hits=$('#hits');let cur=[];const dice=t=>{hits.hidden=false;hits.innerHTML=`<button type="button" disabled>${t}</button>`};
$('#q').oninput=e=>{cur=find(e.target.value);const v=e.target.value.trim();hits.hidden=!v;hits.innerHTML=cur.map((z,i)=>`<button type="button" data-i="${i}">${esc(z.n)}<span>${esc(z.a)}${z.z?', parquímetro':''}</span></button>`).join('')+(v.length>2?`<button type="button" data-calle>Buscar “${esc(v)}” como calle o lugar</button>`:'')};
/* Calles y lugares: solo cuando la persona lo pide (regla de uso de Nominatim: sin autocompletar y máximo una por segundo) */
let ultB=0;async function calle(){const v=$('#q').value.trim();if(v.length<3||Date.now()-ultB<1100)return;ultB=Date.now();dice('Buscando');try{const u='https://nominatim.openstreetmap.org/search?'+new URLSearchParams({q:v+', Ciudad de México',format:'jsonv2',limit:5,countrycodes:'mx',viewbox:'-99.37,19.6,-98.94,19.04',bounded:1,'accept-language':'es'});const r=await fetch(u);if(!r.ok)throw 0;const L0=(await r.json()).map(x=>{const p=[+x.lat,+x.lon];return{p,t:x.display_name.split(', ').slice(0,3).join(', '),z:Z.find(z=>enZ(p,z))}}).filter(x=>x.z);if(!L0.length)return dice('No lo encontré. Prueba con calle y número, o la colonia.');lug=L0;hits.hidden=false;hits.innerHTML=L0.map((x,i)=>`<button type="button" data-l="${i}">${esc(x.t)}<span>${x.z.z?'parquímetro':'sin parquímetro'}</span></button>`).join('')}catch{dice('No pude buscar calles ahorita. Escribe la colonia o toca tu calle en el mapa.')}}
let lug=[];
const go=(z,en=null)=>{hits.hidden=true;if(!en)$('#q').value=z.n;$('#q').blur();pick(z,1,en);$('#mapa').scrollIntoView({block:'start'})};
hits.onclick=e=>{const b=e.target.closest('[data-i]');if(b)return go(cur[b.dataset.i]);const l=e.target.closest('[data-l]');if(l)return go(lug[l.dataset.l].z,lug[l.dataset.l].p);if(e.target.closest('[data-calle]')){e.stopPropagation();calle()}};
$('#sf').onsubmit=e=>{e.preventDefault();cur[0]?go(cur[0]):calle()};
$('#yo').onclick=()=>{if(!navigator.geolocation)return dice('Tu navegador no da la ubicación');dice('Buscando dónde estás');navigator.geolocation.getCurrentPosition(p=>{const c=[p.coords.latitude,p.coords.longitude],z=Z.find(z=>enZ(c,z));z?go(z,c):dice('Parece que no estás en la CDMX')},()=>dice('No pude ver tu ubicación. Escribe la colonia.'),{timeout:1e4,maximumAge:6e4})};

/* Ya me estacioné */
function tick0(){const b=$('[data-pk]');if(!b||!est0)return;const q=Math.max(0,Math.ceil((est0-Date.now())/1e3));b.textContent=q?hms(q):'Se venció'}
function ics(){const f=t=>new Date(t).toISOString().replace(/[-:]|\.\d+/g,''),u=URL.createObjectURL(new Blob([['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//lavidadeuncreativo//Zona Trampa//ES','BEGIN:VEVENT','UID:'+est0+'@lavidadeuncreativo.com','DTSTAMP:'+f(Date.now()),'DTSTART:'+f(est0),'DTEND:'+f(est0+3e5),'SUMMARY:Se vence tu parquímetro','LOCATION:'+(sel?sel.n:''),'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Se vence tu parquímetro','TRIGGER:-PT10M','END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n')],{type:'text/calendar'})),a=document.createElement('a');a.href=u;a.download='parquimetro.ics';a.click();setTimeout(()=>URL.revokeObjectURL(u),5e3)}
$('#card').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.dur){dur=+d.dur;put('dur',dur);card(0)}else if('pague'in d){est0=Date.now()+cobro(sel.z,dur).fin*6e4;put('est',est0);card(0)}else if('libre'in d)verLibre();else if('carro'in d){b.textContent='Buscando dónde estás';navigator.geolocation?.getCurrentPosition(p=>{carro=[+p.coords.latitude.toFixed(6),+p.coords.longitude.toFixed(6)];put('carro',carro);card(0)},()=>b.textContent='No pude ver tu ubicación',{enableHighAccuracy:true,timeout:15e3})}else if('quita'in d){est0=null;carro=null;put('est',null);put('carro',null);card(0)}else if('ics'in d)ics();else if(d.pl){placas=d.pl;put('placas',placas);card(0);puedo()}});
document.addEventListener('click',e=>{if(!e.target.closest('.find'))hits.hidden=true;if(e.target.closest('[data-sos]'))openSos();if(e.target.closest('[data-close]'))e.target.closest('dialog').close()});

/* ¿Puedo dejarlo aquí? Art. 30: [nombre, icono, UMA mín, UMA máx, grúa, araña, detalle] */
const SE=[['Raya amarilla','<path d="M4 34h40" stroke="#f4c430" stroke-width="9"/><path d="M4 26h40" stroke="#c9c9ce" stroke-width="3"/>',10,20,1,0,'V','Tampoco si hay letrero de no estacionarse.'],
['Raya azul exclusiva','<path d="M4 34h40" stroke="#2f6fde" stroke-width="9"/><path d="M4 26h40" stroke="#c9c9ce" stroke-width="3"/>',15,20,0,1,'XVIII','Son lugares asignados a alguien. Solo si eres tú.'],
['Discapacidad','<rect x="7" y="7" width="34" height="34" rx="7" fill="#2f6fde"/><circle cx="23" cy="14.500" r="2.800" fill="#fff"/><path d="M23 19v8h7l3 7M20 23a7 7 0 1 0 8 10" stroke="#fff" stroke-width="2.800" fill="none"/>',20,30,1,0,'XV','Solo con placas de discapacidad, o hasta 20 minutos para que baje la persona.'],
['Cochera o rampa','<path d="M8 40V18L24 8l16 10v22" fill="none" stroke="#0c0c0d" stroke-width="3"/><path d="M14 40V24h20v16M14 30h20M14 35h20" stroke="#0c0c0d" stroke-width="2.400" fill="none"/>',15,20,1,0,'X','La única excepción es tu propia casa, sin tapar la banqueta.'],
['Hidrante, banco, escuela u hospital','<path d="M17 40V20a7 7 0 0 1 14 0v20zM12 40h24M12 27h5M31 27h5M24 9v4" stroke="#e8502f" stroke-width="3.200" fill="none"/>',15,20,1,0,'X','Frente a la entrada o al hidrante no se puede.'],
['Sobre la banqueta','<path d="M3 38h20v-8h22" stroke="#0c0c0d" stroke-width="3" fill="none"/><path d="M12 26l4-8h14l4 8v5H12z" fill="#0c0c0d"/>',10,20,1,0,'I','Aunque sea una sola llanta. Cuenta también el cruce peatonal.'],
['En la esquina','<path d="M4 18h16V4M28 4v14h16M4 30h16v14M28 44V30h16" stroke="#0c0c0d" stroke-width="3" fill="none"/>',10,20,0,0,'XIV','Deja al menos 7.5 metros desde la orilla de la calle que cruza.'],
['Doble fila','<rect x="6" y="9" width="36" height="12" rx="4" fill="#c9c9ce"/><rect x="6" y="27" width="36" height="12" rx="4" fill="#e8502f"/>',10,20,1,0,'XII','Ni con intermitentes.'],
['Ciclovía','<circle cx="13" cy="31" r="8" stroke="#0c0c0d" stroke-width="3" fill="none"/><circle cx="35" cy="31" r="8" stroke="#0c0c0d" stroke-width="3" fill="none"/><path d="M13 31l7-14h11l4 14M20 17l6 14h-13M29 12h5" stroke="#0c0c0d" stroke-width="2.600" fill="none"/>',15,20,1,0,'XIX','Aplica en ciclovía y ciclocarril.'],
['Junto al camellón','<rect x="19" y="4" width="10" height="40" rx="5" fill="#9ccfae"/><rect x="6" y="14" width="9" height="19" rx="3" fill="#0c0c0d"/>',10,20,0,1,'IV','Del lado izquierdo o en glorieta, salvo que un letrero lo permita.'],
['Carril de camión','<rect x="8" y="8" width="32" height="28" rx="6" fill="#0c0c0d"/><path d="M13 14h22v10H13z" fill="#9fd0e6"/><circle cx="15" cy="38" r="4" fill="#66666b"/><circle cx="33" cy="38" r="4" fill="#66666b"/>',20,30,1,0,'VI','Es de las multas más caras y quita 6 puntos.'],
['Cajón de parquímetro','<path d="M8 42V8M40 42V8M8 8h32" stroke="#0c0c0d" stroke-width="3" fill="none"/><text x="24" y="34" text-anchor="middle" font-size="22" font-weight="700" fill="#e8502f">P</text>',5,10,0,0,'XXI','Paga y quédate dentro del cajón. Si no pagas, con placas de otro estado te pueden poner la araña.']];
let se=0;function puedo(){$('#sg').innerHTML=SE.map((x,i)=>`<button data-se="${i}" aria-pressed="${i===se}"><svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">${x[1]}</svg>${x[0]}</button>`).join('');const[n,,a,b,g,ar,f,t]=SE[se],loc=placas==='cdmx',pq=f==='XXI',c=$('#sr');c.classList.remove('sw');
c.innerHTML=`<p class="vd ${pq?'ok':''}">${pq?'Sí, pagando':'No lo dejes ahí'}</p><p>${t}</p><div class="row"><p class="k">Si te multan, placas ${loc?'CDMX':'de otro estado'}</p><p class="big">${loc?'desde '+mx(a*UMA):mx(b*UMA)}</p><p class="mut sm">${pq?'Sin descuento.':'A la mitad si pagas en 30 días.'}</p></div><div class="row"><p class="k">¿Se lo pueden llevar?</p><p>${pq?(loc?'Por no pagar el parquímetro, no.':'Solo si pasan 2 horas con la araña y no pagas.'):g?'Sí, si no estás arriba o no lo quieres mover.':ar?'Te pueden poner la araña, traigas las placas que traigas. Y si hay grúa en los primeros 15 minutos, se lo llevan.':'Este caso no está en la lista de grúa, pero la multa sí procede.'}</p></div><p class="mut sm" style="margin-top:12px">Artículo 30, fracción ${f}. Si debes multas de más de 30 días, también se lo pueden llevar.</p>`;void c.offsetWidth;c.classList.add('sw')}
$('#sg').onclick=e=>{const b=e.target.closest('[data-se]');if(!b)return;se=+b.dataset.se;puedo();$(`[data-se="${se}"]`).focus({preventScroll:true});if(innerWidth<820)$('#sr').scrollIntoView({block:'nearest'})};puedo();

/* Me están espantando */
const AM={arana:'“Te voy a poner la araña”',grua:'“Ya viene la grúa por tu coche”',docs:'“Te quito la placa o la licencia”',lana:'“Dame algo y lo dejamos así”',juez:'“Te voy a remitir con el juez”'};
const LU={pq:['Parquímetro',5,10],am:['Raya amarilla o letrero',10,20],bq:['Banqueta o doble fila',10,20],co:['Cochera o ciclovía',15,20],iz:['Junto a camellón o en batería',10,20]};
let am=null,lugar='pq',arriba='no',t0=get('t0',null),say='';
const LIM=72e5,gr=['am','bq','co'];
const esp='Excepción: si debes multas de más de 30 días, sí pueden remitirlo (art. 67, fracción I).',nin=' Si vas con menores, mayores de 65, personas con discapacidad o mascotas, hay reglas aparte en el mismo artículo.';
function fallo(){const loc=placas==='cdmx',pq=lugar==='pq',iz=lugar==='iz',L0=LU[lugar];let r;
if(am==='arana'){if(pq&&loc)r=['ok','No te toca araña','En parquímetro, la araña es solo para placas de otro estado. A ti te toca multa.','Art. 33, fracción II, y art. 30, fracción XXI','Mis placas son de la Ciudad de México. El artículo 33 pone la araña por parquímetro solo a placas de otro estado. Hágame mi boleta, por favor.'];
else if(pq)r=['no','Sí te la pueden poner','Aplica si no pagaste o se venció el tiempo, aunque estés presente. Pero tienes 2 horas para pagar antes del corralón.','Art. 33, fracción II','Está bien, oficial. Hágame mi boleta y yo la pago en línea. ¿Me da su nombre y número de placa?'];
else if(iz)r=['no','Sí te la pueden poner','En este lugar la araña aplica a cualquier placa. Si hay grúa en los primeros 15 minutos de la boleta, se lo pueden llevar.','Art. 33, fracción I','¿Me muestra el artículo, oficial? Hágame mi boleta y la pago en línea.'];
else r=['ok','Aquí no toca araña','Este lugar no está en la lista de araña. Lo que sí puede venir es la grúa, así que mueve el coche ya.','Art. 33, fracción I','Ya lo muevo, oficial. Si procede la multa, hágame mi boleta.']}
else if(am==='grua'){if(pq&&loc)r=['ok','Por parquímetro, no procede','No está en la lista de motivos para llevarse el coche. Te toca multa. '+esp,'Art. 67 y art. 30, fracción XXI','El parquímetro no es motivo de grúa para mis placas, oficial. ¿Me muestra el artículo? Hágame mi boleta.'];
else if(pq)r=['ok','Todavía no se lo pueden llevar','Primero va la araña, y luego tienes 2 horas para pagar. Solo si se pasan pueden llevárselo. '+esp,'Art. 33, fracción II','El artículo 33 me da dos horas para pagar, oficial. Hágame mi boleta y la pago en línea.'];
else if(iz)r=['no','Sí puede pasar, y rápido','Después de ponerte la araña, si hay grúa en los primeros 15 minutos de la boleta, se lo llevan. Pide mover el coche antes.','Art. 33','Lo muevo en este momento, oficial. Hágame mi boleta.'];
else if(arriba==='si')r=['ok','Si lo mueves ya, no procede','Contigo arriba solo se lo llevan si te niegas a moverlo. Prende el coche y muévelo en cuanto te den la boleta. '+esp+nin,'Art. 67, fracción II','Estoy a bordo y lo muevo en este momento, oficial. Hágame mi boleta.'];
else r=['no','Sí se lo pueden llevar','En este lugar la grúa procede si no estás arriba del coche. Súbete, si es seguro, y ofrece moverlo ya.','Art. 67, fracción II','Aquí estoy, oficial. Me subo y lo muevo ahorita. Hágame mi boleta.']}
else if(am==='docs')r=loc?['ok','Por estacionarte, no','Te puede pedir licencia y tarjeta para revisarlas, pero si están vigentes te las regresa.','Art. 59, fracción II, inciso h','Aquí están mis documentos, oficial. Están vigentes, así que me los regresa con mi boleta, por favor.']:['no','Sí puede, pero queda en la boleta','Con placas de otro estado debe quitar la placa delantera o retener la licencia o la tarjeta, y anotarlo. Te la devuelven al pagar.','Art. 62','De acuerdo, oficial. Anote en la boleta qué documento se queda, por favor.'];
else if(am==='lana')r=['ok','No le debes nada a él','La multa no se paga en la calle. Se paga en Tesorería, centros autorizados o en línea. Dar dinero también te mete en problemas.','Art. 62','Prefiero mi boleta, oficial. ¿Me da su nombre y número de placa?'];
else r=['ok','Por estacionarte mal, no','Te pueden presentar si insultas al agente o impides su trabajo. Baja la voz, no toques la araña y pide tu boleta.','Art. 33 y art. 59, fracción II','No me estoy negando, oficial. Solo le pido mi boleta y el artículo, por favor.'];
let a=L0[1],b=L0[2];if(!loc)a=b;const p=(a===b?mx(b*UMA):mx(a*UMA)+' a '+mx(b*UMA)),ara=pq&&!loc||iz&&am==='arana';
const pd=pq?'Esta multa no tiene descuento.':'A la mitad si pagas en los primeros 30 días.';
return{r,p,pd:(ara?`Más ${mx(arana())} si te ponen la araña. `:'')+(loc&&a!==b?'Sube si eres reincidente. ':'')+pd}}
const chip=(k,t,o,v)=>`<div class="chips"><p>${t}</p><div>${o.map(([x,y])=>`<button data-c="${k}" data-v="${x}" aria-pressed="${v===x}">${y}</button>`).join('')}</div></div>`;
function sos(){const w=$('#sosin');
if(!am){w.innerHTML=`<header><b>Respira. Vamos paso a paso.</b><button class="x" data-close>Cerrar</button></header><h2>¿Qué te dijo?</h2><div class="thr">${Object.entries(AM).map(([k,t])=>`<button data-am="${k}">${t}<svg width="10" height="16" fill="none" stroke="#8d8d94" stroke-width="2"><path d="m1 1 7 7-7 7"/></svg></button>`).join('')}</div>${t0?`<div class="clock"><p>Tienes un cronómetro corriendo</p><b data-t></b><div class="acts"><button class="pill lt" data-am="grua">Ver qué hacer</button><button class="x" data-stop>Ya pagué, detener</button></div></div>`:''}<p class="note">Si hay violencia o peligro, llama al 911. No forcejees ni quites la araña: hacerlo se multa con ${mx(40*UMA)}.</p>`;tick();return}
const{r,p,pd}=fallo();say=r[4];const ok=r[0]==='ok',reloj=lugar==='pq'&&placas==='for'&&(am==='arana'||am==='grua');
w.innerHTML=`<header><button class="x" data-back>Atrás</button><button class="x" data-close>Cerrar</button></header><h2>${AM[am]}</h2>${chip('placas','Tus placas',[['cdmx','CDMX'],['for','Otro estado']],placas)}${am==='juez'||am==='docs'?'':chip('lugar','Dónde estás parado',Object.entries(LU).map(([k,v])=>[k,v[0]]),lugar)}${am==='grua'&&gr.includes(lugar)?chip('arriba','¿Estás arriba del coche?',[['si','Sí'],['no','No']],arriba):''}
<div class="ver" aria-live="polite"><div class="hd"><svg width="34" height="34"><circle cx="17" cy="17" r="17" fill="${ok?'#0f8a55':'#e8502f'}"/><path d="${ok?'m10 17.5 5 5 9.5-10':'M17 9v10M17 24v.5'}" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg><h3>${r[1]}</h3></div><p>${r[2]}</p>${am==='juez'||am==='docs'?'':`<div class="row"><div>Precio legal de la multa</div><div class="big">${p}</div><p class="mut" style="font-size:14px">${pd}</p></div>`}<div class="row"><div>Dile esto, tranquilo</div><div class="say">“${say}”</div><div class="acts"><button class="pill" data-show>Enseñárselo</button><button class="pill lt" data-copy>Copiar</button></div></div><p class="mut" style="font-size:14px">${r[3]} del Reglamento de Tránsito</p></div>
${reloj?`<div class="clock">${t0?`<p>Te quedan para pagar</p><b data-t></b><u><i></i></u><p data-fin></p><div class="chips"><p>¿Te la pusieron antes?</p><div><button data-min="5">5 min antes</button><button data-min="15">15 min antes</button><button data-stop>Ya pagué</button></div></div>`:`<p>Tienes para pagar</p><b>2:00:00</b><div class="acts"><button class="pill lt" data-start>Ya me la pusieron, corre el tiempo</button></div>`}</div>`:''}
${reloj?pasos():''}${notas()}`;tick()}
function tick(){tick0();const el=$$('[data-t]'),f=$('#fab span');$('#fab').classList.toggle('run',!!t0);if(!t0){f.textContent='Me están espantando';return}
const q=Math.max(0,t0+LIM-Date.now()),s=Math.ceil(q/1e3),x=`${s/3600|0}:${String((s/60|0)%60).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;el.forEach(e=>e.textContent=x);f.textContent=q?`Te quedan ${x}`:'Se acabaron las 2 horas';
const i=$('.clock u i');if(i)i.style.width=q/LIM*100+'%';const e=$('[data-fin]');if(e)e.textContent=q?'Paga antes de las '+new Date(t0+LIM).toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit',hourCycle:'h23'})+' horas. Guarda tu comprobante.':'Ya pueden mandarlo al corralón. Paga y pide el retiro cuanto antes.'}
setInterval(tick,1e3);tick();
const pasos=()=>`<div class="ps"><h3>Cómo quitártela, paso por paso</h3><ol><li>Busca la boleta en el parabrisas y ubica el folio, de 8 u 11 dígitos.</li><li>Entra a la página oficial de Finanzas y paga la multa y el retiro juntos.<a class="pill lt" target="_blank" rel="noopener" href="https://data.finanzas.cdmx.gob.mx/formato_lc/multas/47">Pagar en Finanzas CDMX</a></li><li>Llama al teléfono que viene en el aviso de la araña y di que ya pagaste. Si no contestan, SEMOVI: <a href="tel:+525552099911">55 5209 9911</a>.</li><li>Guarda el comprobante. No le pagues a nadie en la calle.</li></ol></div>`;
const CAM=[['calle','Calle y colonia'],['pol','Nombre o placa del agente'],['pat','Número de patrulla o grúa'],['pid','Cuánto te pidió y qué te dijo']];
let nota=get('nota',{});
const notas=()=>`<details class="note"${nota.ab?' open':''}><summary>Guardar lo que pasó, para denunciar</summary><p>Se guarda en tu celular. Si se lo mandas a Isra por correo, va sin los datos del agente y le sirve para saber dónde está pasando.</p>${CAM.map(([k,t])=>`<label>${t}<input id="n-${k}" data-nota="${k}" value="${esc(nota[k]||'')}" autocomplete="off"></label>`).join('')}<div class="acts"><button class="pill lt" data-copian>Copiar mi reporte</button><button class="pill lt" data-manda>Mandárselo a Isra</button></div><p style="margin-top:14px">Asuntos Internos de la SSC: <a href="tel:+525552089898">55 5208 9898</a>, a toda hora. Emergencias: 911.</p></details>`;
$('#sos').addEventListener('input',e=>{const k=e.target.dataset.nota;if(!k)return;nota[k]=e.target.value;if(!nota.t)nota.t=Date.now();nota.ab=1;put('nota',nota)});
const reporte=()=>'Reporte de lo que me pasó\nFecha: '+new Date(nota.t||Date.now()).toLocaleString('es-MX',{dateStyle:'long',timeStyle:'short'})+'\n'+CAM.map(([k,t])=>t+': '+(nota[k]||'no lo anoté')).join('\n')+(am?'\nAmenaza: '+AM[am]:'');
function openSos(){am=null;sos();if(!$('#sos').open)$('#sos').showModal();$('#sos').scrollTop=0}
if(location.hash==='#sos')openSos();
$('#sos').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
if(d.am){am=d.am;if(t0&&am==='grua'){placas='for';lugar='pq'}sos();$('#sos').scrollTop=0}
else if('back'in d){am=null;sos()}
else if(d.c){if(d.c==='placas'){placas=d.v;put('placas',placas);puedo();if(sel)card(0)}else if(d.c==='lugar')lugar=d.v;else arriba=d.v;sos();$(`[data-c=${d.c}][data-v=${d.v}]`).focus()}
else if('start'in d){t0=Date.now();put('t0',t0);sos()}
else if(d.min){t0-=d.min*6e4;put('t0',t0);tick()}
else if('stop'in d){t0=null;put('t0',null);sos();tick()}
else if('show'in d){$('#show p').textContent=say;$('#show').showModal()}
else if('manda'in d){const c=CAM.filter(x=>x[0]!=='pol'&&x[0]!=='pat').map(([k,t])=>t+': '+(nota[k]||'no lo anoté')).join('\n');location.href='mailto:lavidadeuncreativo@gmail.com?subject='+encodeURIComponent('Zona Trampa: me pasó esto')+'&body='+encodeURIComponent(c+(am?'\nAmenaza: '+AM[am]:''))}
else if('copian'in d){navigator.clipboard.writeText(reporte()).then(()=>b.textContent='Copiado',()=>b.textContent='No se pudo copiar')}
else if('copy'in d){navigator.clipboard.writeText(say).then(()=>b.textContent='Copiado',()=>b.textContent='No se pudo copiar')}});
init();
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('/zona-trampa-sw.js',{scope:'/zona-trampa'}).catch(()=>{});
let inst;addEventListener('beforeinstallprompt',e=>{e.preventDefault();inst=e;$('#inst').hidden=false});$('#inst').onclick=()=>{inst?.prompt();$('#inst').hidden=true};
}
