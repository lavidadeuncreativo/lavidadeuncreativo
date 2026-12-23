{
const $=i=>document.getElementById(i);
const ID=[0,64,128,192,255];
// Emulaciones aproximadas de rollos populares. t temperatura, c contraste, s saturación, f desvanecido, sh/hi tono en sombras/luces, R/G/B curvas, gr grano, vg viñeta, ha halación
const F=[
 {id:'orig',n:'Original',cat:'all',d:'tu foto sin look'},
 {id:'portra160',n:'Portra 160',cat:'color',d:'piel natural y suave',t:.08,c:-.12,s:.85,f:10,sh:[4,2,0],hi:[6,3,-2],R:[0,66,132,196,250],B:[4,64,126,188,246],gr:.08},
 {id:'portra400',n:'Portra 400',cat:'color',d:'el favorito para retrato',t:.14,c:-.06,s:.92,f:12,sh:[6,3,-1],hi:[10,5,-4],R:[0,68,134,198,252],G:[0,65,130,194,252],B:[6,62,124,186,242],gr:.12},
 {id:'portra800',n:'Portra 800',cat:'color',d:'cálido para poca luz',t:.18,s:.95,f:14,sh:[6,0,4],hi:[12,6,-6],gr:.2},
 {id:'ektar',n:'Ektar 100',cat:'color',d:'saturado y nítido',t:.05,c:.2,s:1.35,f:2,sh:[-2,0,6],hi:[6,2,-4],R:[0,62,132,202,255],gr:.04},
 {id:'gold200',n:'Gold 200',cat:'color',d:'dorado y nostálgico',t:.3,c:.08,s:1.12,f:8,sh:[6,2,-6],hi:[16,9,-12],R:[0,70,138,202,255],G:[0,66,132,196,250],B:[0,56,116,178,230],gr:.14},
 {id:'colorplus',n:'ColorPlus 200',cat:'color',d:'cálido, de rollo barato',t:.25,c:.05,s:1.05,f:12,sh:[8,2,-4],hi:[12,8,-8],gr:.16},
 {id:'ultramax',n:'UltraMax 400',cat:'color',d:'vivo, para todos los días',t:.18,c:.14,s:1.18,f:6,sh:[2,4,-2],hi:[10,6,-6],gr:.18},
 {id:'superia400',n:'Superia 400',cat:'color',d:'verdes y sombras frías',t:-.06,c:.1,s:1.05,f:8,sh:[-6,8,2],hi:[2,6,-4],G:[2,68,134,196,252],gr:.16},
 {id:'pro400h',n:'Pro 400H',cat:'color',d:'pastel y con aire',t:-.1,c:-.12,s:.85,f:18,sh:[-6,6,8],hi:[4,8,2],G:[4,68,134,198,252],B:[10,68,130,190,248],gr:.1},
 {id:'vista200',n:'Vista 200',cat:'color',d:'rojos fuertes, aire retro',t:.12,c:.12,s:1.15,f:10,sh:[8,-2,6],hi:[10,4,-6],R:[6,66,134,200,252],gr:.16},
 {id:'lomopurple',n:'Lomochrome Purple',cat:'color',d:'verdes que se vuelven morados',t:.05,c:.12,s:1.2,f:8,R:[0,70,140,205,255],G:[0,40,95,160,230],B:[20,90,150,210,255],sh:[10,-10,20],hi:[10,-6,12],gr:.2},
 {id:'polaroid600',n:'Polaroid 600',cat:'color',d:'lavado y cian en sombras',t:.12,c:-.18,s:.78,f:38,sh:[-8,6,14],hi:[14,10,-6],gr:.08,vg:.25},
 {id:'instax',n:'Instax Mini',cat:'color',d:'fresco y brillante',t:-.05,c:.05,s:1.05,f:14,sh:[-6,4,8],hi:[6,6,2],vg:.12},
 {id:'desechable',n:'Desechable',cat:'color',d:'flash y color fuerte',t:.2,c:.22,s:1.25,f:6,sh:[0,6,-2],hi:[10,6,-8],R:[0,62,132,204,255],gr:.22,vg:.35},
 {id:'velvia',n:'Velvia 50',cat:'diapo',d:'color extremo para paisaje',t:-.04,c:.3,s:1.5,sh:[-4,0,6],hi:[2,2,-2],vg:.15},
 {id:'provia',n:'Provia 100F',cat:'diapo',d:'fiel y limpio',c:.18,s:1.2,sh:[-2,0,4]},
 {id:'kodachrome',n:'Kodachrome 64',cat:'diapo',d:'rojos profundos, clásico',t:.1,c:.25,s:1.2,f:4,sh:[4,-2,6],hi:[10,4,-6],R:[0,64,136,206,255],gr:.08,vg:.1},
 {id:'cine800t',n:'CineStill 800T',cat:'cine',d:'tungsteno con halo rojo',t:-.35,c:.1,s:1,f:10,sh:[-10,4,16],hi:[16,6,-8],gr:.2,ha:.5,vg:.1},
 {id:'cine50d',n:'CineStill 50D',cat:'cine',d:'cine de día, limpio',t:.05,c:.1,s:1.08,f:6,sh:[-2,2,6],hi:[8,4,-4],gr:.06,ha:.25},
 {id:'vision250d',n:'Vision3 250D',cat:'cine',d:'tono de película de cine',t:.06,c:-.04,s:.95,f:10,sh:[-4,4,8],hi:[10,6,-4],gr:.1},
 {id:'trix',n:'Tri-X 400',cat:'bn',d:'contraste y grano de reportaje',bw:1,c:.3,f:4,gr:.35,vg:.12},
 {id:'hp5',n:'HP5 Plus',cat:'bn',d:'suave y versátil',bw:1,c:.14,f:8,gr:.28},
 {id:'tmax',n:'T-Max 100',cat:'bn',d:'fino y limpio',bw:1,c:.2,gr:.06},
 {id:'delta3200',n:'Delta 3200',cat:'bn',d:'grano extremo de noche',bw:1,c:.4,f:6,gr:.6,vg:.2},
 {id:'sepia',n:'Sepia',cat:'bn',d:'tono café antiguo',bw:1,c:.05,f:16,sh:[18,4,-14],hi:[22,12,-6],gr:.12,vg:.15}
];
const FM=Object.fromEntries(F.map(f=>[f.id,f]));
const OLD=['orig','portra160','gold200','superia400','cine800t','desechable','polaroid600','provia','colorplus','lomopurple','ektar','hp5','delta3200','sepia'];
const CATS=[['all','Todos'],['fav','★ Favoritos'],['color','Color'],['diapo','Diapo'],['cine','Cine'],['bn','B/N'],['mine','Míos']];
const SL=[
 ['k','Intensidad',0,100,100,'dial'],['ang','Enderezar',-45,45,0,'dial'],
 ['exp','Brillo',-100,100,0,'l'],['con','Contraste',-100,100,0,'l'],['hl','Luces',-100,100,0,'l'],['shd','Sombras',-100,100,0,'l'],['clar','Claridad',-100,100,0,'l'],
 ['temp','Temperatura',-100,100,0,'c'],['tint','Tinte',-100,100,0,'c'],['sat','Saturación',-100,100,0,'c'],['vib','Viveza',-100,100,0,'c'],['fade','Desvanecer',0,100,0,'c'],
 ['sharp','Nitidez',0,100,0,'e'],['grain','Grano',0,100,0,'e'],['vig','Viñeta',0,100,0,'e'],['leak','Fuga de luz',0,100,0,'e'],['hal','Halación',0,100,0,'e']
];
const SLM=Object.fromEntries(SL.map(s=>[s[0],s]));
const AR={'1:1':1,'4:5':.8,'3:2':1.5,'16:9':16/9,'9:16':9/16};
const CROPS=[['free','Libre'],['orig','Original'],['1:1','1:1'],['4:5','4:5'],['3:2','3:2'],['16:9','16:9'],['9:16','9:16']];
const FRAMES=[
 ['none','Sin marco','<rect x="6" y="5" width="28" height="22" rx="2" fill="currentColor" opacity=".35"/>'],
 ['white','Borde liso','<rect x="5" y="4" width="30" height="24" rx="2" fill="#fff" stroke="currentColor" stroke-opacity=".3"/><rect x="9" y="8" width="22" height="16" fill="currentColor" opacity=".35"/>'],
 ['polaroid','Polaroid','<rect x="9" y="2" width="22" height="28" rx="1.5" fill="#F5F2EA" stroke="currentColor" stroke-opacity=".3"/><rect x="12" y="5" width="16" height="16" fill="currentColor" opacity=".35"/><path d="M13 25.5c2-1 4 1 6 0s4 1 6 0" stroke="#2A3050" fill="none" stroke-width="1"/>'],
 ['instax','Instax','<rect x="11" y="2" width="18" height="28" rx="1.5" fill="#FAFAF7" stroke="currentColor" stroke-opacity=".3"/><rect x="13" y="5" width="14" height="18" rx="1" fill="currentColor" opacity=".35"/>'],
 ['neg','Negativo','<rect x="3" y="4" width="34" height="24" rx="2" fill="#141414"/><g fill="#E9E5DB"><rect x="6" y="6" width="3" height="3" rx=".6"/><rect x="12" y="6" width="3" height="3" rx=".6"/><rect x="18" y="6" width="3" height="3" rx=".6"/><rect x="24" y="6" width="3" height="3" rx=".6"/><rect x="30" y="6" width="3" height="3" rx=".6"/><rect x="6" y="23" width="3" height="3" rx=".6"/><rect x="12" y="23" width="3" height="3" rx=".6"/><rect x="18" y="23" width="3" height="3" rx=".6"/><rect x="24" y="23" width="3" height="3" rx=".6"/><rect x="30" y="23" width="3" height="3" rx=".6"/></g><rect x="6" y="11" width="28" height="10" fill="#8a8a8a"/>'],
 ['medio','Formato 120','<rect x="7" y="3" width="26" height="26" rx="1" fill="#141414"/><rect x="10" y="6" width="20" height="20" fill="#8a8a8a"/><path d="M10 6h20v20H10z" fill="none" stroke="#141414" stroke-width="1.5" stroke-dasharray="1.5 1"/>'],
 ['slide','Diapositiva','<rect x="5" y="2" width="30" height="28" rx="3" fill="#E6E3DC" stroke="currentColor" stroke-opacity=".3"/><rect x="10" y="8" width="20" height="14" rx="2" fill="currentColor" opacity=".45"/>'],
 ['rough','Borde de rollo','<rect x="5" y="4" width="30" height="24" fill="#141414"/><path d="M8 7h24v18H8z" fill="#8a8a8a"/><path d="M8 7l2 1 1-1 2 1 2-1 1 1 3-1 2 1 2-1 3 1 2-1 2 1 2-1v2l-1 1 1 2-1 2 1 2-1 2 1 2-1 2 1 2v1l-2-1-2 1-3-1-2 1-2-1-3 1-2-1-2 1-2-1-2 1-2-1-2 1v-2l1-2-1-2 1-2-1-2 1-2-1-2z" fill="none" stroke="#141414" stroke-width="1.2"/>']
];
const FCOL={white:'#FFFFFF',black:'#111111',cream:'#F1EBDD'};
const FRN=Object.fromEntries(FRAMES.map(f=>[f[0],f[1]]));
const pad=n=>String(n).padStart(2,'0');
const MES=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
const today=()=>{const d=new Date();return `'${String(d.getFullYear()).slice(2)} ${pad(d.getMonth()+1)} ${pad(d.getDate())}`};
const todayHand=()=>{const d=new Date();return `${d.getDate()} ${MES[d.getMonth()]} ${d.getFullYear()}`};
const DEF=()=>({look:'orig',mine:null,...Object.fromEntries(SL.map(s=>[s[0],s[4]])),date:false,dateText:today(),frame:'none',fcol:'white',rad:0,curve:[64,128,192],size:'full',ar:'orig',crop:{x:0,y:0,w:1,h:1},rot:0,pNote:'',pPlace:'',pDate:todayHand()});
const PERSONAL=['crop','rot','ang','ar','dateText','size','pNote','pPlace','pDate','mine'];
const styleOf=s=>{const o={};for(const k in s)if(!PERSONAL.includes(k))o[k]=s[k];return o};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const RK='cuarto-oscuro-recetas',CK='cuarto-oscuro-actual',PK='cuarto-oscuro-copia',FK='cuarto-oscuro-favs';
const lsGet=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const still=matchMedia('(prefers-reduced-motion:reduce)');
const narrow=matchMedia('(max-width:900px)');
const TMK='sintetiko-tema',darkQ=matchMedia('(prefers-color-scheme:dark)');
const isDark=()=>{const t=document.documentElement.dataset.theme;return t?t==='dark':darkQ.matches};
function applyTheme(t){if(t)document.documentElement.dataset.theme=t;const b=document.getElementById('theme');if(b){const d=isDark();b.setAttribute('aria-checked',d);b.title=b.ariaLabel=d?'Modo claro':'Modo oscuro'}}
{const t=lsGet(TMK);if(t)applyTheme(t)}
function migrate(s){
  s=s||{};const o={...DEF(),...s};
  if(s.look==null&&s.fi!=null)o.look=OLD[s.fi]||'orig';
  delete o.fi;delete o.wsel;
  if(!FM[o.look])o.look='orig';
  if(typeof s.crop==='string'){o.ar=s.crop;o.crop=null}
  if(o.crop&&!(o.crop.w>0&&o.crop.h>0))o.crop=null;
  return o;
}
let looks=(lsGet(RK)||[]).map((r,i)=>({id:r.id||('m'+Date.now().toString(36)+i),name:r.name||`Look ${i+1}`,s:styleOf(migrate(r.s))}));
lsSet(RK,looks);
let favs=new Set(lsGet(FK)||[]);
const saveFavs=()=>lsSet(FK,[...favs]);

let S=DEF(),src=null,srcW=0,srcH=0,cmp=false,raf=0,z=1,cur=null,lib=[],booted=false,mode='look',clip=lsGet(PK),cat='all';
const app=$('app'),out=$('out'),view=$('view'),work=document.createElement('canvas'),pv=document.createElement('canvas');
const dlP=Promise.resolve().then(()=>window.claude?.use?window.claude.use('downloads'):null).catch(()=>null);
let mt;const say=t=>{const m=$('msg');clearTimeout(mt);m.classList.remove('bout');m.textContent=t;if(t){m.style.animation='none';void m.offsetWidth;m.style.animation='';mt=setTimeout(()=>{m.classList.add('bout');mt=setTimeout(()=>{m.textContent='';m.classList.remove('bout')},400)},3000)}};
const replay=el=>{if(!el||still.matches)return;el.classList.remove('bin');void el.offsetWidth;el.classList.add('bin')};

// ---------- guardado en el navegador ----------
let db=null;
const openDB=()=>new Promise(res=>{try{const r=indexedDB.open('cuarto-oscuro',1);r.onupgradeneeded=()=>r.result.createObjectStore('fotos',{keyPath:'id'});r.onsuccess=()=>res(r.result);r.onerror=()=>res(null);r.onblocked=()=>res(null)}catch(e){res(null)}});
const tx=(m,fn)=>new Promise((res,rej)=>{if(!db)return res(null);try{const t=db.transaction('fotos',m),q=fn(t.objectStore('fotos'));t.oncomplete=()=>res(q?.result);t.onerror=t.onabort=()=>rej(t.error)}catch(e){rej(e)}});
const putRec=r=>tx('readwrite',st=>st.put(r));

// ---------- revelado ----------
const lerp=(p,v)=>{const i=Math.min(3,v>>6),x0=i*64,x1=i==3?255:x0+64;return p[i]+(p[i+1]-p[i])*(v-x0)/(x1-x0)};
const cl=v=>v<0?0:v>255?255:v;
function fLut(f){
  const t=f.t||0,c=f.c||0,fd=f.f||0,mul=[1+.1*t,1+.015*t,1-.12*t],cv=[f.R||ID,f.G||ID,f.B||ID];
  return [0,1,2].map(ch=>{const L=new Uint8ClampedArray(256);for(let v=0;v<256;v++){let x=lerp(cv[ch],cl(v*mul[ch])|0);x=(x-128)*(1+c)+128;L[v]=fd+x*(1-fd/255)}return L});
}
function uLut(s){
  const g=Math.pow(2,-s.exp/100*.9),c=1+s.con/100*.7,t=s.temp/100,ti=s.tint/100,fd=s.fade/100*70,sh=[22*t+9*ti,3*t-16*ti,-22*t+9*ti],hl=s.hl/100*45,sd=s.shd/100*45;
  return [0,1,2].map(ch=>{const L=new Uint8ClampedArray(256);for(let v=0;v<256;v++){let x=255*Math.pow(v/255,g)+sh[ch];const n=cl(x)/255;x+=hl*n*n+sd*(1-n)*(1-n);x=(x-128)*c+128;L[v]=fd+x*(1-fd/255)}return L});
}
function pixels(d,f,s){
  const k=s.k/100,fs=f.bw?0:(f.s??1),sh=f.sh||[0,0,0],hi=f.hi||[0,0,0],us=1+s.sat/100;
  const [LR,LG,LB]=fLut(f),[UR,UG,UB]=uLut(s),vb=(s.vib||0)/100,CV=curveLut(s.curve);
  for(let i=0;i<d.length;i+=4){
    const r=d[i],g=d[i+1],b=d[i+2];
    let r1=LR[r],g1=LG[g],b1=LB[b],l=.299*r1+.587*g1+.114*b1;
    r1=l+(r1-l)*fs;g1=l+(g1-l)*fs;b1=l+(b1-l)*fs;
    const n=l/255,ws=(1-n)*(1-n),wh=n*n;
    r1+=sh[0]*ws+hi[0]*wh;g1+=sh[1]*ws+hi[1]*wh;b1+=sh[2]*ws+hi[2]*wh;
    r1=UR[cl(r+(r1-r)*k)|0];g1=UG[cl(g+(g1-g)*k)|0];b1=UB[cl(b+(b1-b)*k)|0];
    if(us!==1){l=.299*r1+.587*g1+.114*b1;r1=l+(r1-l)*us;g1=l+(g1-l)*us;b1=l+(b1-l)*us}
    if(vb){ // Viveza: sube más los colores apagados que los que ya están saturados, y cuida los tonos de piel
      const mx=Math.max(r1,g1,b1),mn=Math.min(r1,g1,b1),st=(mx-mn)/255,skin=r1>g1&&g1>b1?.5:1;
      const m=1+vb*(vb>0?(1-st)*skin:1);l=.299*r1+.587*g1+.114*b1;r1=l+(r1-l)*m;g1=l+(g1-l)*m;b1=l+(b1-l)*m}
    if(CV){r1=CV[cl(r1)|0];g1=CV[cl(g1)|0];b1=CV[cl(b1)|0]}
    d[i]=r1;d[i+1]=g1;d[i+2]=b1;
  }
}
// Curva de tonos: pasa por (0,0), tus 3 puntos (sombras, medios, luces) y (255,255), sin brincos (spline monótona)
let cvKey='',cvLut=null;
function curveLut(c){
  if(!c||(c[0]===64&&c[1]===128&&c[2]===192))return null;
  const key=c.join(',');if(key===cvKey)return cvLut;
  const X=[0,64,128,192,255],Y=[0,c[0],c[1],c[2],255],n=5,dx=[],m=[],sl=[];
  for(let i=0;i<n-1;i++){dx[i]=X[i+1]-X[i];sl[i]=(Y[i+1]-Y[i])/dx[i]}
  m[0]=sl[0];m[n-1]=sl[n-2];
  for(let i=1;i<n-1;i++)m[i]=sl[i-1]*sl[i]<=0?0:3*(dx[i-1]+dx[i])/((2*dx[i]+dx[i-1])/sl[i-1]+(dx[i]+2*dx[i-1])/sl[i]);
  const L=new Uint8ClampedArray(256);
  for(let x=0;x<256;x++){let i=x>=192?3:x>=128?2:x>=64?1:0;const h=dx[i],t=(x-X[i])/h,t2=t*t,t3=t2*t;
    L[x]=(2*t3-3*t2+1)*Y[i]+(t3-2*t2+t)*h*m[i]+(-2*t3+3*t2)*Y[i+1]+(t3-t2)*h*m[i+1]}
  cvKey=key;cvLut=L;return L;
}
// Claridad: contraste local de los medios tonos, comparando cada pixel con una versión muy borrosa de su luz
function clarity(d,w,h,amt){
  const sw=Math.max(8,Math.round(w/28)),sh=Math.max(8,Math.round(h/28)),cv=document.createElement('canvas');cv.width=sw;cv.height=sh;
  const sx=cv.getContext('2d',{willReadFrequently:true}),tmp=document.createElement('canvas');tmp.width=w;tmp.height=h;
  tmp.getContext('2d').putImageData(new ImageData(d,w,h),0,0);sx.imageSmoothingQuality='high';sx.drawImage(tmp,0,0,sw,sh);
  const sd=sx.getImageData(0,0,sw,sh).data,SL2=new Float32Array(sw*sh);
  for(let i=0,p=0;p<sw*sh;p++,i+=4)SL2[p]=.299*sd[i]+.587*sd[i+1]+.114*sd[i+2];
  const a=amt*.9;
  for(let y=0;y<h;y++){const fy=Math.min(sh-1.001,Math.max(0,(y+.5)*sh/h-.5)),y0=fy|0,ty=fy-y0;
    for(let x=0;x<w;x++){const fx=Math.min(sw-1.001,Math.max(0,(x+.5)*sw/w-.5)),x0=fx|0,tx=fx-x0,q=y0*sw+x0;
      const bl=(SL2[q]*(1-tx)+SL2[q+1]*tx)*(1-ty)+(SL2[q+sw]*(1-tx)+SL2[q+sw+1]*tx)*ty;
      const i=(y*w+x)*4,L=.299*d[i]+.587*d[i+1]+.114*d[i+2],mid=1-Math.abs(L/127.5-1)**2,add=(L-bl)*a*mid;
      d[i]+=add;d[i+1]+=add;d[i+2]+=add}}
}
let nz=null;
// Grano: un mosaico de ruido fino que se repite al tamaño REAL de la foto (antes se estiraba y quedaba en manchas).
// Cada grano mide ~1 px en fotos chicas y crece apenas en fotos grandes, como en la película.
function noise(){
  if(nz)return nz;
  const N=768;nz=document.createElement('canvas');nz.width=nz.height=N;
  const c=nz.getContext('2d'),id=c.createImageData(N,N),d=id.data;
  for(let i=0;i<d.length;i+=4){const v=128+(Math.random()+Math.random()+Math.random()-1.5)*118;d[i]=d[i+1]=d[i+2]=v;d[i+3]=255}
  c.putImageData(id,0,0);return nz;
}
function grainOn(c,w,h,a){
  const pat=c.createPattern(noise(),'repeat'),gs=Math.max(1,Math.max(w,h)/2600);
  if(pat.setTransform)pat.setTransform(new DOMMatrix().scale(gs));
  c.save();c.globalCompositeOperation='overlay';c.globalAlpha=Math.min(1,a*.85);c.imageSmoothingEnabled=gs>1.2;c.fillStyle=pat;c.fillRect(0,0,w,h);c.restore();
}
const hc1=document.createElement('canvas'),hc2=document.createElement('canvas');
function halation(c,w,h,a){
  const sw=Math.max(8,Math.round(w/18)),sh=Math.max(8,Math.round(h/18));hc1.width=sw;hc1.height=sh;
  const x=hc1.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(c.canvas,0,0,sw,sh);
  const id=x.getImageData(0,0,sw,sh),d=id.data;
  for(let i=0;i<d.length;i+=4){const l=.299*d[i]+.587*d[i+1]+.114*d[i+2],v=l>165?Math.min(1,(l-165)/80):0;d[i]=255*v;d[i+1]=62*v;d[i+2]=30*v;d[i+3]=255}
  x.putImageData(id,0,0);hc2.width=sw*3;hc2.height=sh*3;const y=hc2.getContext('2d');y.imageSmoothingQuality='high';y.drawImage(hc1,0,0,hc2.width,hc2.height);
  c.save();c.globalCompositeOperation='screen';c.globalAlpha=Math.min(1,a*1.3);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(hc2,-w*.02,-h*.02,w*1.04,h*1.04);c.restore();
}
function effects(c,w,h,f,s){
  const k=s.k/100,gr=s.grain/100+(f.gr||0)*k,vg=s.vig/100+(f.vg||0)*k,lk=s.leak/100,ha=s.hal/100+(f.ha||0)*k;
  if(ha>.005)halation(c,w,h,ha);
  if(gr>.005)grainOn(c,w,h,gr);
  if(vg>.005){const r=Math.hypot(w,h)/2,g=c.createRadialGradient(w/2,h/2,r*.35,w/2,h/2,r);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,`rgba(0,0,0,${Math.min(.95,vg*.8)})`);c.fillStyle=g;c.fillRect(0,0,w,h)}
  if(lk>.005){
    c.save();c.globalCompositeOperation='screen';
    const m=Math.max(w,h),a=c.createRadialGradient(w*.96,h*.06,0,w*.96,h*.06,m*.75);
    a.addColorStop(0,`rgba(255,140,50,${.95*lk})`);a.addColorStop(.3,`rgba(255,70,30,${.5*lk})`);a.addColorStop(1,'rgba(255,40,20,0)');
    c.fillStyle=a;c.fillRect(0,0,w,h);
    const b=c.createLinearGradient(0,0,w*.18,0);b.addColorStop(0,`rgba(255,90,40,${.45*lk})`);b.addColorStop(1,'rgba(255,90,40,0)');
    c.fillStyle=b;c.fillRect(0,0,w,h);c.restore();
  }
  if(s.date&&s.dateText){
    const zz=Math.min(w,h)*.055;c.save();c.font=`${zz}px "Share Tech Mono", monospace`;c.textAlign='right';
    const x=w-zz*1.1,y=h-zz;c.shadowColor='rgba(255,80,0,.9)';c.shadowBlur=zz*.5;c.fillStyle='rgba(255,140,50,.95)';c.fillText(s.dateText,x,y);
    c.shadowBlur=0;c.fillStyle='rgba(255,200,130,.55)';c.fillText(s.dateText,x,y);c.restore();
  }
}
// geometría: marco base (proporción original, girado y escalado para no dejar esquinas vacías) y recorte dentro de él
function base(w,h,s){const odd=(s.rot&1)===1;return{W0:odd?h:w,H0:odd?w:h}}
function geo(w,h,s,full){
  const {W0,H0}=base(w,h,s),r=full||!s.crop?{x:0,y:0,w:1,h:1}:s.crop;
  const a=s.ang*Math.PI/180,C=Math.abs(Math.cos(a)),Sn=Math.abs(Math.sin(a));
  return{W0,H0,r,cw:Math.max(1,Math.round(r.w*W0)),ch:Math.max(1,Math.round(r.h*H0)),sc:Math.max((W0*C+H0*Sn)/W0,(W0*Sn+H0*C)/H0),rad:(s.rot*90+s.ang)*Math.PI/180};
}
function rectFor(ar,cx=.5,cy=.5,prev){
  if(!pv.width)return{x:0,y:0,w:1,h:1};
  const {W0,H0}=base(pv.width,pv.height,S);
  if(ar==='free')return prev||{x:0,y:0,w:1,h:1};
  const R=ar==='orig'?1:AR[ar]*H0/W0;let w=1,h=1;if(R<1)w=R;else h=1/R;
  return{x:Math.min(1-w,Math.max(0,cx-w/2)),y:Math.min(1-h,Math.max(0,cy-h/2)),w,h};
}
// marcos
function rng(seed){let s=seed>>>0||1;return()=>(s=(s*1664525+1013904223)>>>0)/4294967296}
const pads=(w,h,fr)=>{const m=Math.min(w,h);return{white:[m*.045,m*.045,m*.045],polaroid:[m*.06,m*.06,m*.26],instax:[m*.06,m*.08,m*.2],neg:[m*.05,m*.15,m*.15],medio:[m*.09,m*.09,m*.13],slide:[m*.16,m*.16,m*.16],rough:[m*.05,m*.05,m*.05]}[fr]||[0,0,0]};
function handText(o,s,x,y,wd,bh){
  if(!s.pNote&&!s.pPlace&&!s.pDate)return;
  o.save();o.translate(x,y);o.rotate(-.012);o.fillStyle=s.fcol==='black'?'rgba(242,238,230,.92)':'rgba(38,44,78,.92)';o.textBaseline='alphabetic';o.textAlign='left';
  if(s.pNote){o.font=`600 ${bh*.3}px Caveat, "Bradley Hand", cursive`;o.fillText(s.pNote,0,bh*.42,wd)}
  const sub=[s.pPlace,s.pDate].filter(Boolean).join(' · ');
  if(sub){o.font=`500 ${bh*(s.pNote?.2:.28)}px Caveat, "Bradley Hand", cursive`;o.fillText(sub,s.pNote?bh*.04:0,s.pNote?bh*.74:bh*.5,wd)}
  o.restore();
}
function roughEdge(o,x0,y0,w,h,m,seed){
  const r=rng(seed),st=Math.max(2,m*.006),dp=m*.014;o.fillStyle='#121212';
  for(let x=x0;x<x0+w;x+=st){o.fillRect(x,y0,st+1,r()*dp);o.fillRect(x,y0+h-r()*dp,st+1,dp)}
  for(let y=y0;y<y0+h;y+=st){o.fillRect(x0,y,r()*dp,st+1);o.fillRect(x0+w-r()*dp,y,dp,st+1)}
}
function compose(dst,wk,cw,ch,s){
  const p=pads(cw,ch,s.frame),W=Math.round(cw+2*p[0]),H=Math.round(ch+p[1]+p[2]),m=Math.min(cw,ch),px=Math.round(p[0]),py=Math.round(p[1]);
  dst.width=W;dst.height=H;const o=dst.getContext('2d');
  const fr=s.frame;
  if(fr==='neg'){
    o.fillStyle='#141414';o.fillRect(0,0,W,H);const bh=p[1],hw=bh*.26,hh=bh*.36,gap=bh*.62;o.fillStyle='#E9E5DB';
    for(const y0 of[bh*.14,H-bh*.14-hh])for(let x=gap*.4;x<W-hw;x+=gap){o.beginPath();o.roundRect?o.roundRect(x,y0,hw,hh,hw*.25):o.rect(x,y0,hw,hh);o.fill()}
    o.drawImage(wk,px,py);
    o.fillStyle='rgba(232,134,58,.95)';o.font=`${bh*.17}px "Share Tech Mono", monospace`;o.textBaseline='middle';
    o.textAlign='left';o.fillText('SINTÉTIKO LAB 400',p[0],bh*.78);o.fillText('▸ 13',p[0],H-bh*.78);
    o.textAlign='right';o.fillText('12A',W-p[0],bh*.78);o.fillText('13A ▸',W-p[0],H-bh*.78);return;
  }
  if(fr==='medio'||fr==='rough'){
    o.fillStyle='#121212';o.fillRect(0,0,W,H);o.drawImage(wk,px,py);roughEdge(o,px,py,cw,ch,m,fr==='medio'?7:23);
    if(fr==='medio'){o.fillStyle='rgba(240,196,90,.9)';o.font=`${p[2]*.26}px "Share Tech Mono", monospace`;o.textBaseline='middle';o.textAlign='left';o.fillText('120  ·  SINTÉTIKO LAB',px,H-p[2]*.5);o.textAlign='right';o.fillText('6',W-px,H-p[2]*.5)}
    return;
  }
  if(fr==='slide'){
    const g=o.createLinearGradient(0,0,W,H);g.addColorStop(0,'#EEEBE4');g.addColorStop(1,'#DAD6CD');o.fillStyle=g;o.fillRect(0,0,W,H);
    o.save();o.beginPath();o.roundRect?o.roundRect(px,py,cw,ch,m*.035):o.rect(px,py,cw,ch);o.clip();o.drawImage(wk,px,py);o.restore();
    o.strokeStyle='rgba(0,0,0,.18)';o.lineWidth=Math.max(1,m*.004);o.beginPath();o.roundRect?o.roundRect(px,py,cw,ch,m*.035):o.rect(px,py,cw,ch);o.stroke();
    o.fillStyle='rgba(60,58,54,.75)';o.font=`600 ${p[1]*.2}px Figtree, sans-serif`;o.textBaseline='middle';o.textAlign='center';o.fillText('SINTÉTIKO LAB',W/2,p[1]*.5);
    o.font=`${p[2]*.18}px "Share Tech Mono", monospace`;o.fillText(`${(FM[s.look]||F[0]).n.toUpperCase()}  ·  ${today().slice(1)}`,W/2,H-p[2]*.5);return;
  }
  o.fillStyle=s.fcol==='black'||s.fcol==='cream'?FCOL[s.fcol]:fr==='polaroid'?'#F5F2EA':fr==='instax'?'#FAFAF7':'#FFFFFF';o.fillRect(0,0,W,H);
  const rr=['white','polaroid','instax'].includes(fr)?Math.min(cw,ch)*.16*((s.rad||0)/100):0; // sin borde no hay esquinas redondas: el JPG no tiene transparencia
  if(fr==='polaroid'||fr==='instax'){o.fillStyle='rgba(0,0,0,.06)';if(rr>.5&&o.roundRect){o.beginPath();o.roundRect(px-1,py-1,cw+2,ch+2,rr+1);o.fill()}else o.fillRect(px-1,py-1,cw+2,ch+2)}
  if(rr>.5&&o.roundRect){o.save();o.beginPath();o.roundRect(px,py,cw,ch,rr);o.clip();o.drawImage(wk,px,py);o.restore()}
  else o.drawImage(wk,px,py);
  if(fr==='polaroid'||fr==='instax')handText(o,s,px+m*.02,py+ch+p[2]*.12,cw-m*.04,p[2]*.86);
}
function develop(el,w,h,dst,wk,s,opt={}){
  const g=geo(w,h,s,opt.full);wk.width=g.cw;wk.height=g.ch;
  const c=wk.getContext('2d',{willReadFrequently:true});
  c.save();c.translate(-g.r.x*g.W0,-g.r.y*g.H0);c.translate(g.W0/2,g.H0/2);c.rotate(g.rad);c.scale(g.sc,g.sc);c.imageSmoothingQuality='high';c.drawImage(el,-w/2,-h/2,w,h);c.restore();
  if(opt.raw){dst.width=g.cw;dst.height=g.ch;dst.getContext('2d').drawImage(wk,0,0);return}
  const id=c.getImageData(0,0,g.cw,g.ch),f=FM[s.look]||F[0];pixels(id.data,f,s);
  if(opt.hist)drawHist(id.data);
  if(Math.abs(s.clar||0)>.5)clarity(id.data,g.cw,g.ch,(s.clar||0)/100);
  const sh=(s.sharp||0)/100+(opt.up||0);if(sh>.005)sharpen(id,g.cw,g.ch,sh);
  c.putImageData(id,0,0);effects(c,g.cw,g.ch,f,s);
  if(opt.full){dst.width=g.cw;dst.height=g.ch;dst.getContext('2d').drawImage(wk,0,0);return}
  compose(dst,wk,g.cw,g.ch,s);
}
// Nitidez: realza bordes con una máscara de enfoque de 3x3 (no inventa detalle, resalta el que hay)
// Nitidez limpia: solo sobre la luz (sin halos de color) y con un umbral, para no realzar el ruido de la foto.
function sharpen(id,w,h,amt){
  const d=id.data,n=w*h,L=new Float32Array(n),a=Math.min(1.5,amt*1.2),T=3+amt*3;
  for(let p=0,i=0;p<n;p++,i+=4)L[p]=.299*d[i]+.587*d[i+1]+.114*d[i+2];
  for(let y=1;y<h-1;y++){let p=y*w+1,i=p*4;
    for(let x=1;x<w-1;x++,p++,i+=4){
      const bl=(L[p-1]+L[p+1]+L[p-w]+L[p+w]+L[p-w-1]+L[p-w+1]+L[p+w-1]+L[p+w+1]+L[p]*2)/10,df=L[p]-bl;
      if(df>-T&&df<T)continue;
      const add=a*(df>0?df-T:df+T)*1.6;d[i]+=add;d[i+1]+=add;d[i+2]+=add;
    }}
}
function drawHist(d){
  const H=[new Uint32Array(256),new Uint32Array(256),new Uint32Array(256)];
  for(let i=0;i<d.length;i+=16){H[0][d[i]]++;H[1][d[i+1]]++;H[2][d[i+2]]++}
  const cv=$('hist'),W=cv.clientWidth*2||300,Hh=52;cv.width=W;cv.height=Hh;
  const c=cv.getContext('2d');let mx=1;
  for(const a of H)for(let i=3;i<253;i++)if(a[i]>mx)mx=a[i];
  [['230,70,70',0],['40,170,90',1],['60,110,240',2]].forEach(([col,ch])=>{
    c.beginPath();c.moveTo(0,Hh);
    for(let i=0;i<256;i++)c.lineTo(i/255*W,Hh-Math.min(1,H[ch][i]/mx)*Hh*.9);
    c.lineTo(W,Hh);c.closePath();c.fillStyle=`rgba(${col},.22)`;c.fill();c.strokeStyle=`rgba(${col},.75)`;c.lineWidth=1.5;c.stroke();
  });
}

// ---------- vista ----------
function render(){
  raf=0;if(!src)return;const cr=mode==='crop';
  if(cmp){develop(pv,pv.width,pv.height,out,work,S,{raw:true,full:cr});$('tag').textContent='Original'}
  else{develop(pv,pv.width,pv.height,out,work,S,{hist:true,full:cr});$('tag').textContent=''}
  fit();
}
const schedule=()=>{if(!raf)raf=requestAnimationFrame(render)};
function fit(){
  if(!src)return;const cs=getComputedStyle(view);
  const aw=view.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight),ah=view.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom);
  const ar=out.width/out.height,w=Math.max(40,Math.min(aw,ah*ar)),dw=w*z,dh=dw/ar;
  out.style.width=dw+'px';out.style.height=dh+'px';$('zl').textContent=Math.round(z*100)+'%';
  if(mode==='crop'){const cw=$('cwrap').style;cw.left=out.offsetLeft+'px';cw.top=out.offsetTop+'px';cw.width=dw+'px';cw.height=dh+'px';drawCrop()}
}
function drawCrop(){
  const r=S.crop||{x:0,y:0,w:1,h:1},b=$('cbox').style;b.left=r.x*100+'%';b.top=r.y*100+'%';b.width=r.w*100+'%';b.height=r.h*100+'%';
  if(srcW){const {W0,H0}=base(srcW,srcH,S);$('cdim').textContent=`${Math.round(r.w*W0)} × ${Math.round(r.h*H0)}`}
}
const ro=new ResizeObserver(()=>{fit();drawDial();layoutWheel()});ro.observe(view);
function useImage(el,animate){
  src=el;srcW=el.naturalWidth;srcH=el.naturalHeight;z=1;
  const lim=innerWidth<700?1200:1600,q=Math.min(1,lim/Math.max(srcW,srcH));
  pv.width=Math.round(srcW*q);pv.height=Math.round(srcH*q);pv.getContext('2d').drawImage(src,0,0,pv.width,pv.height);
  if(!S.crop)S.crop=rectFor(S.ar);
  app.classList.remove('empty');$('ex').disabled=false;
  $('pname').textContent=cur?.name||'Foto';$('pmeta').textContent=`${srcW} × ${srcH} px`;
  hist=[JSON.stringify(S)];hix=0;ubtn();
  syncWheel(true);sync();schedule();
  if(animate!==false){out.classList.remove('swap');void out.offsetWidth;out.classList.add('swap')}
}
function setEmpty(){src=null;cur=null;app.classList.add('empty');$('ex').disabled=true;S=DEF();hist=[];hix=-1;ubtn();sync();renderLib();$('pname').textContent='Sin foto';$('pmeta').textContent=''}
const imgFrom=blob=>new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=rej;im.src=URL.createObjectURL(blob)});

// ---------- historial ----------
let hist=[],hix=-1;
function commit(){const j=JSON.stringify(S);if(hist[hix]===j)return;hist=hist.slice(0,hix+1);hist.push(j);if(hist.length>120)hist.shift();hix=hist.length-1;ubtn()}
function ubtn(){$('undo').disabled=hix<=0;$('redo').disabled=hix<0||hix>=hist.length-1}
function travel(dir){
  const n=hix+dir;if(n<0||n>=hist.length)return;
  clearTimeout(pt);hix=n;S=JSON.parse(hist[n]);syncWheel();sync();schedule();persist(false);ubtn();say(dir<0?'Deshecho':'Rehecho');
}

// ---------- ruleta de rollos ----------
const W={pos:0,tgt:0,hr:0,items:[]};
const selKey=()=>S.mine?'m:'+S.mine:'f:'+S.look;
function wheelItems(){
  const all=F.map(f=>({key:'f:'+f.id,n:f.n,d:f.d,f})).concat(looks.map(r=>({key:'m:'+r.id,n:r.name,d:'tu preset guardado',m:r})));
  if(cat==='fav')return all.filter(it=>favs.has(it.key));
  if(cat==='mine')return all.filter(it=>it.m);
  return all.filter(it=>it.m?cat==='all':(cat==='all'||it.f.cat===cat||it.f.id==='orig'));
}
function buildCats(){$('cats').innerHTML=CATS.map(([k,n])=>`<button type="button" data-cat="${k}" aria-pressed="${k===cat}">${n}</button>`).join('')}
function buildWheel(){
  W.items=wheelItems();
  $('wheel').innerHTML=W.items.length?W.items.map((it,i)=>`<div class="wi${it.m?' mine':''}" role="option" id="wi-${i}" data-w="${i}" aria-selected="false"><span class="b">[</span><span class="t">${esc(it.n)}</span>${favs.has(it.key)?'<span class="st" aria-label="favorito">★</span>':''}<span class="b b2">]</span><span class="ds">${esc(it.d)}</span></div>`).join(''):(cat==='fav'?'<p class="wempty">Todavía no tienes favoritos. Elige un rollo y toca la estrella para traerlo aquí.</p>':'<p class="wempty">Todavía no guardas presets. Ajusta una foto y toca Guardar preset.</p>');
  syncWheel(true);wact();
}
function syncWheel(jump){const i=W.items.findIndex(it=>it.key===selKey());W.tgt=i;if(jump||i<0)W.pos=Math.max(0,i);layoutWheel();if(!jump)spin()}
function wact(naming){
  const it=W.items[W.tgt];
  $('wact').innerHTML=naming?'<input class="in" id="lkName" maxlength="24" placeholder="Nombre del preset" aria-label="Nombre del preset"><button class="btn sm" type="button" id="lkSave">Guardar</button><button class="txt" type="button" id="lkCancel">Cancelar</button>'
   :(it?`<button class="txt fav" type="button" id="lkFav" aria-pressed="${favs.has(it.key)}" title="Tecla F">${favs.has(it.key)?'★ En favoritos':'☆ Favorito'}</button>`:'')+'<button class="txt" type="button" id="lkNew">Guardar preset</button>'+(it&&it.m?'<button class="txt" type="button" id="lkDel">Borrar preset</button>':'');
  replay($('wact'));if(naming)$('lkName').focus();
}
function layoutWheel(){
  const el=$('wheel'),hz=narrow.matches,Wd=el.clientWidth,Hd=el.clientHeight;
  el.querySelectorAll('.wi').forEach((it,i)=>{
    const d=i-W.pos,ad=Math.abs(d),on=i===W.tgt;
    if(ad>8){it.style.visibility='hidden';return}
    it.style.visibility='';
    let tr;
    if(hz){const R=Wd*.95,a=d*.3;tr=`translate(-50%,0) translate(${R*Math.sin(a)}px,${R*(1-Math.cos(a))}px) rotate(${a}rad)`}
    else{const R=Hd*.62,a=d*.15;tr=`translate(${-R*(1-Math.cos(a))*.9}px,${R*Math.sin(a)}px) translateY(-50%) rotate(${a}rad)`}
    it.style.transform=tr;it.style.opacity=Math.max(0,1-ad*.13);it.style.filter=still.matches?'':`blur(${Math.min(3.5,Math.max(0,ad-.4)*.7)}px)`;
    it.classList.toggle('on',on);it.setAttribute('aria-selected',on);
  });
  if(W.tgt>=0)el.setAttribute('aria-activedescendant','wi-'+W.tgt);else el.removeAttribute('aria-activedescendant');
}
function spin(){
  if(W.hr)return;
  const step=()=>{const t=Math.max(0,W.tgt),d=t-W.pos;if(Math.abs(d)<.002||still.matches){W.pos=t;W.hr=0;layoutWheel();return}W.pos+=d*.2;layoutWheel();W.hr=requestAnimationFrame(step)};
  W.hr=requestAnimationFrame(step);
}
function pick(i){
  if(!W.items.length)return;i=Math.max(0,Math.min(W.items.length-1,i));const it=W.items[i];
  if(it.key===selKey()){W.tgt=i;spin();return}
  W.tgt=i;spin();
  if(it.m){Object.assign(S,it.m.s);S.mine=it.m.id}else{S.look=it.f.id;S.mine=null}
  sync();changed();wact();
}
function bindWheel(){
  const el=$('wheel');let acc=0,drag=null;
  el.addEventListener('wheel',e=>{e.preventDefault();acc+=Math.abs(e.deltaY)>Math.abs(e.deltaX)?e.deltaY:e.deltaX;if(Math.abs(acc)>40){pick(Math.max(0,W.tgt)+Math.sign(acc));acc=0}},{passive:false});
  el.addEventListener('pointerdown',e=>{drag={y:narrow.matches?e.clientX:e.clientY,p:Math.max(0,W.tgt),moved:false};el.setPointerCapture(e.pointerId)});
  el.addEventListener('pointermove',e=>{if(!drag)return;const v=narrow.matches?e.clientX:e.clientY,d=(drag.y-v)/(narrow.matches?60:34);if(Math.abs(drag.y-v)>4)drag.moved=true;if(!drag.moved)return;W.pos=Math.max(0,Math.min(W.items.length-1,drag.p+d));layoutWheel();const n=Math.round(W.pos);if(n!==W.tgt)pick(n)});
  const end=e=>{if(!drag)return;const wasMove=drag.moved;drag=null;if(!wasMove){const it=document.elementFromPoint(e.clientX,e.clientY)?.closest('.wi');if(it)pick(+it.dataset.w)}spin()};
  el.addEventListener('pointerup',end);el.addEventListener('pointercancel',()=>{drag=null;spin()});
  el.addEventListener('keydown',e=>{const k={ArrowUp:-1,ArrowLeft:-1,ArrowDown:1,ArrowRight:1}[e.key];if(k){e.preventDefault();pick(Math.max(0,W.tgt)+k)}if(e.key==='Home'){e.preventDefault();pick(0)}if(e.key==='End'){e.preventDefault();pick(W.items.length-1)}if(e.key.toLowerCase()==='f'&&!e.metaKey&&!e.ctrlKey){e.preventDefault();toggleFav()}});
  $('cats').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;cat=b.dataset.cat;buildCats();buildWheel();replay($('wheel'))});
  const saveLook=()=>{const n=$('lkName').value.trim()||`Preset ${looks.length+1}`,r={id:'m'+Date.now().toString(36),name:n,s:styleOf(S)};looks.push(r);lsSet(RK,looks);S.mine=r.id;buildWheel();persist();say(`Guardaste el preset ${n}`)};
  $('wact').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
    if(b.id==='lkFav')toggleFav();
    if(b.id==='lkNew')wact(true);
    if(b.id==='lkCancel')wact(false);
    if(b.id==='lkSave')saveLook();
    if(b.id==='lkDel'){const it=W.items[W.tgt];if(!it?.m)return;favs.delete(it.key);saveFavs();looks=looks.filter(r=>r.id!==it.m.id);lsSet(RK,looks);S.mine=null;buildWheel();persist();say('Preset borrado')}
  });
  $('wact').addEventListener('keydown',e=>{if(e.target.id==='lkName'){if(e.key==='Enter')saveLook();if(e.key==='Escape')wact(false)}});
}

function toggleFav(){
  const it=W.items[W.tgt];if(!it)return;const on=!favs.has(it.key);
  if(on)favs.add(it.key);else favs.delete(it.key);saveFavs();
  buildWheel();say(on?`${it.n} está en tus favoritos`:`Quitaste ${it.n} de favoritos`);
}
// ---------- dial ----------
const DP={look:{id:'k',ppu:5,tick:5,step:1,cap:'Intensidad del rollo · arrastra o usa las flechas'},crop:{id:'ang',ppu:12,tick:1,step:.5,cap:'Enderezar · doble clic para volver a 0°'}};
function drawDial(){
  const P=DP[mode];if(!P)return;const cv=$('dialC'),Wd=cv.clientWidth,Hd=cv.clientHeight;if(!Wd)return;
  const dpr=devicePixelRatio||1;cv.width=Wd*dpr;cv.height=Hd*dpr;const c=cv.getContext('2d');c.scale(dpr,dpr);
  const [,,mn,mx]=SLM[P.id],v=S[P.id],cx=Wd/2,cy=Hd*.62,col=getComputedStyle($('dial')).color;
  c.fillStyle=col;const span=cx/P.ppu;
  for(let t=Math.ceil((v-span)/P.tick)*P.tick;t<=v+span;t+=P.tick){
    if(t<mn-1e-6||t>mx+1e-6)continue;
    const x=cx+(t-v)*P.ppu,dn=(x-cx)/cx,g=Math.exp(-dn*dn*3.2),major=Math.abs(t)%(P.tick*5)<1e-6,hh=(major?12:8)+30*g;
    c.globalAlpha=.1+.4*g;c.beginPath();c.roundRect?c.roundRect(x-1.25,cy-hh/2,2.5,hh,1.25):c.rect(x-1.25,cy-hh/2,2.5,hh);c.fill();
  }
  c.globalAlpha=1;
  const vs=P.step<1?(Math.round(v*10)/10).toFixed(1)+'°':String(Math.round(v));
  $('dialV').textContent=vs;const d=$('dial');d.setAttribute('aria-valuenow',v);d.setAttribute('aria-valuemin',mn);d.setAttribute('aria-valuemax',mx);d.setAttribute('aria-valuetext',vs);d.setAttribute('aria-label',P.cap);
}
function setParam(id,v){const [,,mn,mx]=SLM[id];v=Math.max(mn,Math.min(mx,v));if(v===S[id])return;S[id]=v;sync();changed()}
function bindDial(){
  const d=$('dial');let st=null;
  d.addEventListener('pointerdown',e=>{const P=DP[mode];st={x:e.clientX,v:S[P.id]};d.setPointerCapture(e.pointerId)});
  d.addEventListener('pointermove',e=>{if(!st)return;const P=DP[mode];let v=st.v-(e.clientX-st.x)/P.ppu;v=Math.round(v/P.step)*P.step;if(P.id==='ang'&&Math.abs(v)<.75)v=0;setParam(P.id,v)});
  const end=()=>{st=null};d.addEventListener('pointerup',end);d.addEventListener('pointercancel',end);
  d.addEventListener('wheel',e=>{e.preventDefault();const P=DP[mode];setParam(P.id,S[P.id]+Math.sign(e.deltaX||e.deltaY)*P.step)},{passive:false});
  d.addEventListener('keydown',e=>{const P=DP[mode],m=e.shiftKey?10:1,k={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1}[e.key];if(k){e.preventDefault();setParam(P.id,S[P.id]+k*P.step*m)}if(e.key==='Home'){e.preventDefault();setParam(P.id,SLM[P.id][2])}if(e.key==='End'){e.preventDefault();setParam(P.id,SLM[P.id][3])}});
  d.addEventListener('dblclick',()=>{const P=DP[mode];setParam(P.id,SLM[P.id][4])});
}

// ---------- recorte libre ----------
function bindCrop(){
  const wrap=$('cwrap');let st=null;
  wrap.addEventListener('pointerdown',e=>{
    const h=e.target.dataset?.h||(e.target.closest('#cbox')?'move':null);if(!h)return;
    e.preventDefault();wrap.setPointerCapture(e.pointerId);st={h,x:e.clientX,y:e.clientY,r:{...S.crop},W:wrap.clientWidth,H:wrap.clientHeight};
  });
  wrap.addEventListener('pointermove',e=>{
    if(!st)return;const dx=(e.clientX-st.x)/st.W,dy=(e.clientY-st.y)/st.H,o=st.r,mn=.06;let {x,y,w,h}=o;
    if(st.h==='move'){x=Math.min(1-w,Math.max(0,o.x+dx));y=Math.min(1-h,Math.max(0,o.y+dy))}
    else{
      const {W0,H0}=base(pv.width,pv.height,S),lock=S.ar!=='free',R=S.ar==='orig'?1:lock?AR[S.ar]*H0/W0:0;
      let L=o.x,T=o.y,Rt=o.x+o.w,B=o.y+o.h;
      if(st.h.includes('w'))L=Math.min(Rt-mn,Math.max(0,o.x+dx));
      if(st.h.includes('e'))Rt=Math.max(L+mn,Math.min(1,Rt+dx));
      if(st.h.includes('n'))T=Math.min(B-mn,Math.max(0,o.y+dy));
      if(st.h.includes('s'))B=Math.max(T+mn,Math.min(1,B+dy));
      x=L;y=T;w=Rt-L;h=B-T;
      if(lock){
        if(st.h==='n'||st.h==='s'){const cx=o.x+o.w/2;w=h*R;if(w>1){w=1;h=w/R}x=Math.min(1-w,Math.max(0,cx-w/2));if(st.h==='n')y=B-h}
        else if(st.h==='e'||st.h==='w'){const cy=o.y+o.h/2;h=w/R;if(h>1){h=1;w=h*R}y=Math.min(1-h,Math.max(0,cy-h/2));if(st.h==='w')x=Rt-w}
        else{
          h=w/R;const ay=st.h.includes('n')?o.y+o.h:o.y,ax=st.h.includes('w')?o.x+o.w:o.x;
          const maxH=st.h.includes('n')?ay:1-ay,maxW=st.h.includes('w')?ax:1-ax;
          if(h>maxH){h=maxH;w=h*R}if(w>maxW){w=maxW;h=w/R}
          x=st.h.includes('w')?ax-w:ax;y=st.h.includes('n')?ay-h:ay;
        }
      }
    }
    S.crop={x,y,w,h};drawCrop();
  });
  const end=()=>{if(!st)return;st=null;persist()};wrap.addEventListener('pointerup',end);wrap.addEventListener('pointercancel',end);
}
function buildCrops(){
  $('crops').innerHTML=CROPS.map(([k,n])=>`<button type="button" data-c="${k}" aria-pressed="${k===S.ar}">${n}</button>`).join('')+'<button type="button" class="rotb" id="rot90"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>Girar</button><button type="button" id="cropReset">Restablecer</button>';
}

// ---------- biblioteca y carga masiva ----------
async function thumbFor(rec,im){
  im=im||await imgFrom(rec.blob);const q=Math.min(1,420/Math.max(im.naturalWidth,im.naturalHeight)),w=Math.round(im.naturalWidth*q),h=Math.round(im.naturalHeight*q);
  const sm=document.createElement('canvas');sm.width=w;sm.height=h;sm.getContext('2d').drawImage(im,0,0,w,h);
  const o=document.createElement('canvas');develop(sm,w,h,o,document.createElement('canvas'),migrate(rec.S));
  const c=document.createElement('canvas');c.width=c.height=96;const m=Math.min(o.width,o.height);c.getContext('2d').drawImage(o,(o.width-m)/2,(o.height-m)/2,m,m,0,0,96,96);return c.toDataURL('image/jpeg',.72);
}
function thumbOf(){const c=document.createElement('canvas');c.width=c.height=96;const m=Math.min(out.width,out.height);c.getContext('2d').drawImage(out,(out.width-m)/2,(out.height-m)/2,m,m,0,0,96,96);return c.toDataURL('image/jpeg',.72)}
let pt;
function persist(withHistory=true){
  clearTimeout(pt);
  pt=setTimeout(async()=>{
    if(withHistory)commit();
    if(!cur||!src)return;
    cur.S={...S};if(!cmp&&mode!=='crop'){cur.thumb=thumbOf();const im=document.querySelector(`.ph [data-id="${CSS.escape(cur.id)}"] img`);if(im)im.src=cur.thumb}
    try{await putRec(cur)}catch(e){say('No hay espacio para guardar más en este navegador')}
  },420);
}
const shown=new Set();
function renderLib(){
  $('lib').innerHTML=lib.length?lib.map((r,i)=>{const nw=!shown.has(r.id);shown.add(r.id);return `<div class="ph${nw?' bin':''}" style="--i:${nw?i%12:0}"><button type="button" class="o" data-id="${esc(r.id)}" aria-current="${r.id===cur?.id}" aria-label="Abrir ${esc(r.name)}">${r.thumb?`<img src="${esc(r.thumb)}" alt="">`:''}</button><button type="button" class="d" data-del="${esc(r.id)}" aria-label="Borrar ${esc(r.name)}">×</button></div>`}).join('')+'<button type="button" class="add" id="addt" aria-label="Agregar fotos">+</button>'+(lib.length>1?`<span class="libn">${lib.length} fotos</span>`:''):'';
  $('pasteAll').disabled=!clip||lib.length<2;
}
async function addFiles(files,opt){
  files=[...files].filter(f=>/^image\//.test(f.type)||/\.(jpe?g|png|webp|heic|heif|gif|avif)$/i.test(f.name));if(!files.length)return;
  let first=null,ok=0;
  for(let i=0;i<files.length;i++){
    const file=files[i];if(files.length>1)say(`Cargando ${i+1} de ${files.length}…`);
    let im;try{im=await imgFrom(file)}catch(e){continue}
    const rec={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),name:file.name.replace(/\.[^.]+$/,'')||'foto',blob:file,S:{...DEF(),crop:null,...(opt&&opt.S||{})},c:Date.now()+i,thumb:''};
    try{rec.thumb=await thumbFor(rec,im)}catch(e){}
    try{await putRec(rec)}catch(e){say('No hay espacio para guardar más en este navegador');break}
    lib.push(rec);renderLib();ok++;if(!first)first={rec,im};
  }
  if(first){cur=first.rec;S=migrate(first.rec.S);lsSet(CK,cur.id);useImage(first.im);renderLib()}
  if(ok>1)say(`${ok} fotos cargadas`);else if(!ok)say('No pude abrir esos archivos. Si son RAW (.ARW), primero expórtalos a JPG');
  if(!db&&ok)say('Este navegador no deja guardar fotos; se pierden al cerrar');
}
async function select(id){
  const r=lib.find(x=>x.id===id);if(!r||r===cur)return;
  try{const im=await imgFrom(r.blob);cur=r;S=migrate(r.S);lsSet(CK,r.id);useImage(im);renderLib()}
  catch(e){say('No pude abrir esa foto guardada')}
}
async function remove(id){
  const i=lib.findIndex(x=>x.id===id);if(i<0)return;const was=cur?.id===id;
  lib.splice(i,1);shown.delete(id);try{await tx('readwrite',st=>st.delete(id))}catch(e){}
  if(was){cur=null;if(lib.length){const r=lib[Math.max(0,i-1)];try{const im=await imgFrom(r.blob);cur=r;S=migrate(r.S);lsSet(CK,r.id);useImage(im)}catch(e){setEmpty()}}else setEmpty()}
  renderLib();say('Foto borrada');
}
async function pasteAll(){
  if(!clip)return;let n=0;
  for(const r of lib){r.S={...migrate(r.S),...clip};if(r===cur){S={...S,...clip}}try{r.thumb=await thumbFor(r)}catch(e){}try{await putRec(r)}catch(e){}n++;say(`Pegando estilo ${n} de ${lib.length}…`)}
  syncWheel();sync();schedule();commit();renderLib();say(`Estilo pegado en ${n} fotos`);
}

// ---------- controles del panel ----------
const TK=29;
function build(){
  const ruler=([id,l,mn,mx,d])=>`<div class="rr"><label for="s-${id}">${l}</label><div class="rt" id="rt-${id}"><div class="tk">${'<i></i>'.repeat(TK)}</div><span class="hd2"></span><input type="range" id="s-${id}" min="${mn}" max="${mx}" value="${d}" step="1"></div><input class="rv" id="v-${id}" inputmode="numeric" aria-label="${l}, valor"></div>`;
  $('g-l').innerHTML=SL.filter(s=>s[5]=='l').map(ruler).join('');
  $('g-c').innerHTML=SL.filter(s=>s[5]=='c').map(ruler).join('');
  $('g-e').innerHTML=SL.filter(s=>s[5]=='e').map(([id,l,mn,mx,d])=>`<div class="fr" id="fr-${id}"><span class="fl"></span><span class="fd"></span><label for="s-${id}">${l}</label><output id="o-${id}" for="s-${id}"></output><input type="range" id="s-${id}" min="${mn}" max="${mx}" value="${d}" step="1"></div>`).join('');
  $('frames').innerHTML=FRAMES.map(([k,n,svg])=>`<button type="button" data-fr="${k}" aria-pressed="false"><svg viewBox="0 0 40 32" aria-hidden="true">${svg}</svg>${n}</button>`).join('');
  buildCrops();buildCats();
}
function paint(id){
  const [,,mn,mx,,gp]=SLM[id],v=S[id],p=(v-mn)/(mx-mn);
  if(gp==='l'||gp==='c'){
    const rt=$('rt-'+id),z0=(0-mn)/(mx-mn),lo=Math.min(p,z0),hi=Math.max(p,z0);rt.style.setProperty('--p',p);
    rt.querySelectorAll('.tk i').forEach((t,j)=>{const q=j/(TK-1);t.classList.toggle('on',q>=lo-1e-6&&q<=hi+1e-6&&v!==0);t.classList.toggle('z',Math.abs(q-z0)<1e-6)});
    const vi=$('v-'+id);if(document.activeElement!==vi)vi.value=v;$('s-'+id).value=v;
  }else if(gp==='e'){$('fr-'+id).style.setProperty('--p',p);$('o-'+id).textContent=v;$('s-'+id).value=v}
}
function sync(){
  SL.forEach(([id,,,,,gp])=>{if(gp!=='dial')paint(id)});
  drawCurve();
  drawDial();
  $('date').checked=S.date;if(document.activeElement!==$('dateText'))$('dateText').value=S.dateText;
  document.querySelectorAll('#size button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.sz===S.size));
  document.querySelectorAll('#crops [data-c]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.c===S.ar));
  document.querySelectorAll('#frames [data-fr]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.fr===S.frame));
  const fo=$('fopt'),round=['white','polaroid','instax'].includes(S.frame);fo.hidden=!round;
  $('fcolRow').hidden=!round;fo.querySelectorAll('[data-fc]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.fc===(S.fcol||'white')));
  $('s-rad').value=S.rad||0;$('o-rad').textContent=S.rad||0;$('frNone').hidden=S.frame==='none';
  const ph=S.frame==='polaroid'||S.frame==='instax',pt2=$('ptext');if(pt2.hidden===ph){pt2.hidden=!ph;if(ph)replay(pt2)}
  for(const k of['pNote','pPlace','pDate'])if(document.activeElement!==$(k))$(k).value=S[k]||'';
  $('paste').disabled=!clip;$('pasteAll').disabled=!clip||lib.length<2;
  if(mode==='crop')drawCrop();
}
const changed=()=>{schedule();persist()};
function setMode(m){
  const prev=mode;mode=m;document.querySelectorAll('#mode button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===m));
  $('paneDial').hidden=m==='frame';$('paneFrame').hidden=m!=='frame';$('crops').hidden=m!=='crop';app.classList.toggle('crop',m==='crop');
  $('dcap').textContent=DP[m]?.cap||'';
  replay(m==='frame'?$('paneFrame'):$('paneDial'));
  drawDial();
  if((prev==='crop')!==(m==='crop')&&src){schedule();out.classList.remove('swap');void out.offsetWidth;out.classList.add('swap')}
  fit();
}
function bind(){
  SL.forEach(([id,,,,d,gp])=>{if(gp==='dial')return;const el=$('s-'+id);
    el.addEventListener('input',()=>{S[id]=+el.value;paint(id);changed()});
    el.addEventListener('dblclick',()=>{S[id]=d;paint(id);changed()});
    const vi=$('v-'+id);
    if(vi){vi.addEventListener('change',()=>{const n=parseInt(vi.value,10);setParam(id,isNaN(n)?d:n);vi.value=S[id]});vi.addEventListener('keydown',e=>{if(e.key==='Enter')vi.blur()})}
  });
  $('frames').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;S.frame=S.frame===b.dataset.fr?'none':b.dataset.fr;sync();changed()});
  $('fopt').addEventListener('click',e=>{const b=e.target.closest('[data-fc]');if(!b)return;S.fcol=b.dataset.fc;sync();changed()});
  $('s-rad').addEventListener('input',e=>{S.rad=+e.target.value;$('o-rad').textContent=S.rad;changed()});
  $('frNone').addEventListener('click',()=>{S.frame='none';sync();changed()});
  for(const k of['pNote','pPlace','pDate'])$(k).addEventListener('input',e=>{S[k]=e.target.value;changed()});
  $('date').addEventListener('change',e=>{S.date=e.target.checked;changed()});
  $('dateText').addEventListener('input',e=>{S.dateText=e.target.value;changed()});
  $('mode').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setMode(b.dataset.m)});
  $('crops').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
    const c=S.crop||{x:0,y:0,w:1,h:1};
    if(b.id==='rot90'){S.rot=(S.rot+1)%4;S.crop=S.ar==='free'?{x:0,y:0,w:1,h:1}:rectFor(S.ar)}
    else if(b.id==='cropReset'){S.ar='orig';S.ang=0;S.rot=0;S.crop={x:0,y:0,w:1,h:1}}
    else{S.ar=b.dataset.c;S.crop=rectFor(S.ar,c.x+c.w/2,c.y+c.h/2,c)}
    sync();changed();
  });
  $('reset').addEventListener('click',()=>{const keep={look:S.look,mine:S.mine,size:S.size,dateText:S.dateText,crop:S.crop,ar:S.ar,rot:S.rot,ang:S.ang,frame:S.frame,pNote:S.pNote,pPlace:S.pPlace,pDate:S.pDate};S={...DEF(),...keep};sync();changed();say('Ajustes en cero')});
  const copy=()=>{clip=styleOf(S);lsSet(PK,clip);sync();renderLib();say('Estilo copiado. Abre otra foto y toca Pegar')};
  const paste=()=>{if(!clip)return;Object.assign(S,clip);syncWheel();sync();changed();say('Estilo pegado')};
  $('copy').addEventListener('click',copy);$('paste').addEventListener('click',paste);$('pasteAll').addEventListener('click',pasteAll);
  const pickF=()=>$('file').click();
  $('up').addEventListener('click',pickF);
  $('drop').addEventListener('click',e=>{if(!e.target.closest('[data-cam]'))pickF()});
  $('file').addEventListener('change',e=>{addFiles(e.target.files);e.target.value=''});
  $('lib').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
    if(b.id==='addt')return pickF();
    if(b.dataset.del){if(!b.classList.contains('arm')){b.classList.add('arm');b.textContent='Borrar';setTimeout(()=>{if(b.isConnected){b.classList.remove('arm');b.textContent='×'}},2600);return}remove(b.dataset.del);return}
    if(b.dataset.id)select(b.dataset.id);
  });
  addEventListener('dragover',e=>{e.preventDefault();document.body.classList.add('drag')});
  addEventListener('dragleave',e=>{if(!e.relatedTarget)document.body.classList.remove('drag')});
  addEventListener('drop',e=>{e.preventDefault();document.body.classList.remove('drag');if(e.dataTransfer?.files?.length)addFiles(e.dataTransfer.files)});
  $('zi').addEventListener('click',()=>{z=Math.min(4,+(z*1.25).toFixed(3));fit()});
  $('zo').addEventListener('click',()=>{z=Math.max(1,+(z/1.25).toFixed(3));if(z<1.01)z=1;fit()});
  const c=$('cmp'),on=()=>{cmp=true;schedule()},off=()=>{if(cmp){cmp=false;schedule()}};
  c.addEventListener('pointerdown',on);['pointerup','pointerleave','pointercancel'].forEach(t=>c.addEventListener(t,off));
  c.addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat){e.preventDefault();on()}});
  c.addEventListener('keyup',off);c.addEventListener('contextmenu',e=>e.preventDefault());
  $('undo').addEventListener('click',()=>travel(-1));$('redo').addEventListener('click',()=>travel(1));
  addEventListener('keydown',e=>{
    if(e.key==='Escape'&&$('ov').classList.contains('on')){closeExport();return}
    const t=e.target;if(t.matches?.('input:not([type=range]):not([type=checkbox])'))return;
    const mod=e.metaKey||e.ctrlKey,k=e.key.toLowerCase();
    if(mod&&k==='z'){e.preventDefault();travel(e.shiftKey?1:-1)}
    if(mod&&k==='y'){e.preventDefault();travel(1)}
    if(mod&&e.shiftKey&&k==='c'){e.preventDefault();copy()}
    if(mod&&e.shiftKey&&k==='v'){e.preventDefault();paste()}
  });
  $('ex').addEventListener('click',openExport);
  $('exX').addEventListener('click',closeExport);
  $('size').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;S.size=b.dataset.sz;sync();meta();persist(false)});
  $('dl').addEventListener('click',download);
  $('zipAll').addEventListener('click',zipAll);
  $('ov').addEventListener('click',e=>{if(e.target.id==='ov')closeExport()});
  const holo=$('holo');holo.addEventListener('pointermove',aim);holo.addEventListener('pointerdown',aim);holo.addEventListener('pointerleave',rest);holo.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')rest()});
  narrow.addEventListener('change',layoutWheel);
  $('theme').addEventListener('click',()=>{const t=isDark()?'light':'dark';applyTheme(t);lsSet(TMK,t);drawDial();schedule();say(t==='dark'?'Modo oscuro':'Modo claro')});
  darkQ.addEventListener('change',()=>{applyTheme();drawDial()});
  new MutationObserver(()=>{applyTheme();drawDial()}).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
}

// ---------- exportar ----------
function dimsFor(s,w0,h0){const g0=geo(w0,h0,s),cap=Math.sqrt(16e6/(g0.cw*g0.ch)),q=s.size=='ig'?Math.min(1,1080/g0.cw):s.size=='k4'?Math.min(cap,3840/Math.max(g0.cw,g0.ch)):Math.min(1,cap),w=w0*q,h=h0*q,g=geo(w,h,s),p=pads(g.cw,g.ch,s.frame);return{w,h,W:Math.round(g.cw+2*p[0]),H:Math.round(g.ch+p[1]+p[2])}}
function meta(){const d=dimsFor(S,srcW,srcH),it=W.items[W.tgt];$('exMeta').textContent=`${it?it.n:(FM[S.look]||F[0]).n} · ${d.W} × ${d.H} px · JPG`}
let hURL=null;
const T={rx:0,ry:0,mx:50,my:50,px:50,py:50,o:.35},H={...T};let hr=0;
function loop(){
  if(hr)return;
  const step=()=>{let moving=false;
    for(const k in T){const d=H[k]-T[k];if(Math.abs(d)>.01){T[k]+=d*.09;moving=true}else T[k]=H[k]}
    const s=$('holo').style;s.setProperty('--rx',T.rx+'deg');s.setProperty('--ry',T.ry+'deg');s.setProperty('--mx',T.mx+'%');s.setProperty('--my',T.my+'%');s.setProperty('--px',T.px+'%');s.setProperty('--py',T.py+'%');s.setProperty('--o',T.o);
    hr=moving?requestAnimationFrame(step):0;
  };hr=requestAnimationFrame(step);
}
function aim(e){
  if(still.matches)return;
  const r=$('holo').getBoundingClientRect(),x=Math.min(1,Math.max(0,(e.clientX-r.left)/r.width)),y=Math.min(1,Math.max(0,(e.clientY-r.top)/r.height));
  H.rx=(.5-y)*22;H.ry=(x-.5)*26;H.mx=x*100;H.my=y*100;H.px=50+(x-.5)*70;H.py=50+(y-.5)*70;H.o=1;loop();
}
function rest(){H.rx=0;H.ry=0;H.mx=50;H.my=50;H.px=50;H.py=50;H.o=.35;loop()}
function openExport(){
  if(!src)return;if(mode==='crop')setMode('look');
  const o=document.createElement('canvas');develop(pv,pv.width,pv.height,o,document.createElement('canvas'),S);
  const ar=o.width/o.height,mh=Math.min(innerHeight*.56,620),mw=Math.min(innerWidth-48,560),w=Math.min(mw,mh*ar),holo=$('holo');
  holo.style.width=w+'px';holo.style.height=w/ar+'px';
  o.toBlob(b=>{if(!b)return;if(hURL)URL.revokeObjectURL(hURL);hURL=URL.createObjectURL(b);$('hImg').src=hURL},'image/jpeg',.9);
  meta();$('exT').textContent='Lista para descargar';$('zipAll').hidden=lib.length<2;$('zipAll').textContent=`Todas en .zip (${lib.length})`;
  const ov=$('ov');ov.classList.remove('closing');ov.classList.add('on');$('dl').focus();
  ov.querySelectorAll('.exw>*').forEach(el=>{el.style.animation='none';void el.offsetWidth;el.style.animation=''});
  if(!still.matches){Object.assign(T,{rx:-14,ry:26,mx:10,my:10,px:20,py:20,o:1});rest()}
}
function closeExport(){const ov=$('ov');if(still.matches){ov.classList.remove('on');$('ex').focus();return}ov.classList.add('closing');setTimeout(()=>{ov.classList.remove('on','closing');$('ex').focus()},340)}
const inClaude=!!window.claude;
async function saveFile(name,blob){const dl=await dlP;if(dl){await dl.save({filename:name,data:blob});return true}if(!inClaude){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000);return true}return false}
const safeName=n=>(String(n).replace(/[^\p{L}\p{N} ._-]/gu,'')||'foto');
async function render1(rec,s){const im=rec===cur?src:await imgFrom(rec.blob),d=dimsFor(s,im.naturalWidth,im.naturalHeight),o=document.createElement('canvas'),up=d.w/im.naturalWidth;
  // En 4K, si la foto se agrandó, le sumamos nitidez para compensar el suavizado del agrandado
  develop(im,d.w,d.h,o,document.createElement('canvas'),s,{up:s.size==='k4'&&up>1.05?Math.min(.45,.18*up):0});if(!PERMISO.completo)marcaAgua(o);return new Promise(r=>o.toBlob(r,'image/jpeg',s.size==='ig'?.92:.96))}
// ---------- Club: la versión gratis sale con marca de agua; con cuenta (3 al mes) o Backstage, completa ----------
let PERMISO={completo:true};
async function pedirPermiso(){PERMISO=window.Club?await Club.permiso('sintetiko'):{completo:true};return PERMISO}
function avisoClub(){if(PERMISO.completo){if(PERMISO.restantes!==undefined)setTimeout(()=>say(PERMISO.restantes===1?'Te queda 1 descarga completa este mes':`Te quedan ${PERMISO.restantes} descargas completas este mes`),1600);return}setTimeout(()=>say('Salió con marca de agua. Entra gratis en lavidadeuncreativo.com/backstage para bajarla limpia'),1600)}
function marcaAgua(o){const c=o.getContext('2d'),w=o.width,h=o.height,f=Math.max(14,Math.round(Math.min(w,h)*.035)),txt='Sintétiko Lab · lavidadeuncreativo.com/backstage';
  c.save();c.font=`600 ${f}px Figtree, system-ui, sans-serif`;c.textBaseline='bottom';c.textAlign='right';const pad=Math.round(f*.9),tw=c.measureText(txt).width;
  c.fillStyle='rgba(0,0,0,.38)';c.fillRect(w-tw-pad*2,h-f*1.6-pad,tw+pad*2,f*1.6+pad);c.fillStyle='rgba(255,255,255,.92)';c.fillText(txt,w-pad,h-pad*.8);
  c.globalAlpha=.12;c.translate(w/2,h/2);c.rotate(-Math.PI/7);c.textAlign='center';c.textBaseline='middle';c.font=`700 ${f*2.2}px Figtree, system-ui, sans-serif`;c.fillStyle='#fff';c.fillText('Sintétiko Lab',0,0);c.restore()}
// En celular, la foto se manda a la hoja de compartir del teléfono, donde "Guardar imagen" la deja en tus Fotos.
// (Una página web no puede escribir directo en la galería.) Si el teléfono pide otro toque, el botón queda listo.
const touchy=matchMedia('(hover:none) and (pointer:coarse)').matches,DLT=()=>touchy&&!inClaude?'Guardar en Fotos':'Descargar';
if(touchy)setTimeout(()=>{try{$('dl').textContent=DLT()}catch(e){}},0);
let ready=null;
async function shareToPhotos(blob,fn){
  const file=new File([blob],fn,{type:'image/jpeg'});
  if(!(navigator.canShare&&navigator.canShare({files:[file]})))return false;
  try{await navigator.share({files:[file]});ready=null;say('Listo ✦');closeExport();return true}
  catch(e){
    if(e&&e.name==='AbortError'){ready=null;return true}
    ready={blob,fn};const btn=$('dl');btn.textContent='Guardar en Fotos';say('Tu foto está lista: toca Guardar en Fotos otra vez');return true;
  }
}
async function download(){
  if(!src)return;const btn=$('dl');
  if(ready){const r=ready;ready=null;btn.textContent=DLT();if(await shareToPhotos(r.blob,r.fn))return}
  btn.disabled=true;btn.textContent='Revelando…';
  try{
    await new Promise(r=>setTimeout(r,30));
    await pedirPermiso();
    const blob=await render1(cur||{},S);if(!blob)throw 0;avisoClub();
    const fn=safeName(cur?.name||'foto')+'-sintetiko-lab.jpg';
    if(touchy&&!inClaude){btn.disabled=false;btn.textContent=DLT();if(await shareToPhotos(blob,fn))return}
    try{if(await saveFile(fn,blob)){say('Foto descargada');closeExport()}else fallback(blob)}catch(e){if(e?.code==='rate_limited')say('Espera un momento y vuelve a intentar');else if(e?.code!=='declined')fallback(blob)}
  }catch(e){say('No se pudo revelar en este tamaño. Prueba con Instagram')}
  btn.disabled=false;if(!ready)btn.textContent=DLT();
}
let zipLib=null;
const loadZip=()=>zipLib||(zipLib=new Promise((res,rej)=>{if(window.JSZip)return res(window.JSZip);const s=document.createElement('script');s.src='/sintetiko-lab/vendor/jszip.min.js';s.onload=()=>res(window.JSZip);s.onerror=()=>{zipLib=null;rej()};document.head.appendChild(s)}));
async function zipAll(){
  const btn=$('zipAll');if(!(await dlP)&&inClaude){say('Para bajar el zip, abre esta página en el navegador de tu compu');return}
  btn.disabled=true;
  try{
    const JSZip=await loadZip(),zip=new JSZip(),names=new Set();await pedirPermiso();
    for(let i=0;i<lib.length;i++){
      const r=lib[i];btn.textContent=`Revelando ${i+1} de ${lib.length}…`;
      const s=r===cur?S:{...migrate(r.S),size:S.size},b=await render1(r,s);if(!b)continue;
      let n=safeName(r.name)+'-sintetiko-lab.jpg',j=2;while(names.has(n))n=safeName(r.name)+`-${j++}-sintetiko-lab.jpg`;names.add(n);zip.file(n,b);
    }
    btn.textContent='Armando el zip…';
    const z=await zip.generateAsync({type:'blob'});
    try{if(await saveFile('sintetiko-lab.zip',z)){say('Zip descargado');closeExport();avisoClub()}}catch(e){if(e?.code==='rate_limited')say('Espera un momento y vuelve a intentar');else if(e?.code!=='declined')say('No se pudo guardar el zip aquí')}
  }catch(e){say('No pude armar el zip. Revisa tu conexión e intenta de nuevo')}
  btn.disabled=false;btn.textContent=`Todas en .zip (${lib.length})`;
}
function fallback(blob){if(hURL)URL.revokeObjectURL(hURL);hURL=URL.createObjectURL(blob);$('hImg').src=hURL;$('exT').textContent='Mantén presionada la foto para guardarla'}

// ---------- preloader ----------
const pl=$('pl'),dur=still.matches?250:1600,t0=performance.now();let counted=false;
function count(t){const p=Math.min(1,Math.max(0,(t-t0)/dur)),e=1-Math.pow(1-p,3);$('plN').textContent=Math.round(e*100);$('plBar').style.width=e*100+'%';if(p<1)requestAnimationFrame(count);else{counted=true;leave()}}
function leave(){if(!counted||!booted||!pl.isConnected||pl.classList.contains('out'))return;setTimeout(()=>{pl.classList.add('out');document.body.classList.add('ready');pl.addEventListener('transitionend',()=>pl.remove(),{once:true});setTimeout(()=>pl.remove(),1400)},still.matches?0:250)}
requestAnimationFrame(count);
setTimeout(()=>{booted=true;leave()},5000);

// ---------- arranque ----------
async function start(d){
  applyTheme();app.classList.add('empty');build();bind();bindWheel();bindDial();bindCrop();buildWheel();setMode('look');sync();renderLib();
  db=await openDB();
  try{lib=((await tx('readonly',st=>st.getAll()))||[]).sort((a,b)=>a.c-b.c)}catch(e){lib=[]}
  lib.forEach(r=>shown.add(r.id));
  const want=d?.id||lsGet(CK),r=lib.find(x=>x.id===want)||lib[lib.length-1];
  if(r){try{const im=await imgFrom(r.blob);cur=r;S=migrate(r.S);useImage(im,false)}catch(e){}}
  renderLib();booted=true;leave();
  try{navigator.storage?.persist?.()}catch(e){}
  Promise.all([document.fonts?.load('40px "Share Tech Mono"'),document.fonts?.load('600 40px Caveat')]).then(schedule).catch(()=>{});
}
// ---------- Curva: 3 puntos (sombras, medios, luces) que se arrastran hacia arriba o abajo ----------
const CPRE=[['lin','Lineal',[64,128,192]],['s','S suave',[54,128,202]],['ss','S fuerte',[40,128,216]],['clara','Clara',[80,152,210]],['osc','Oscura',[48,104,176]],['mate','Mate',[78,128,186]]];
function drawCurve(){
  const cv=$('curveC');if(!cv||!cv.clientWidth)return;
  const dpr=Math.min(2,devicePixelRatio||1),W2=cv.clientWidth,H2=cv.clientHeight;cv.width=W2*dpr;cv.height=H2*dpr;
  const c=cv.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,W2,H2);
  const ink=getComputedStyle(cv).color,X=v=>v/255*W2,Y=v=>H2-v/255*H2;
  c.strokeStyle='rgba(128,128,128,.25)';c.lineWidth=1;
  for(let i=1;i<4;i++){c.beginPath();c.moveTo(X(i*64),0);c.lineTo(X(i*64),H2);c.moveTo(0,Y(i*64));c.lineTo(W2,Y(i*64));c.stroke()}
  c.setLineDash([3,4]);c.beginPath();c.moveTo(0,H2);c.lineTo(W2,0);c.stroke();c.setLineDash([]);
  const L=curveLut(S.curve);c.strokeStyle=ink;c.lineWidth=2;c.beginPath();
  for(let x=0;x<256;x++){const y=L?L[x]:x;x?c.lineTo(X(x),Y(y)):c.moveTo(X(x),Y(y))}c.stroke();
  (S.curve||[64,128,192]).forEach((v,i)=>{c.beginPath();c.arc(X((i+1)*64),Y(v),6,0,7);c.fillStyle=ink;c.fill();c.beginPath();c.arc(X((i+1)*64),Y(v),3,0,7);c.fillStyle=getComputedStyle(cv).backgroundColor||'#fff';c.fill()});
  const on=CPRE.find(p=>p[2].join()===(S.curve||[]).join());
  document.querySelectorAll('#cpre [data-cp]').forEach(b=>b.setAttribute('aria-pressed',!!on&&b.dataset.cp===on[0]));
}
function initCurve(){
  const cv=$('curveC');if(!cv)return;
  $('cpre').innerHTML=CPRE.map(([k,n])=>`<button type="button" data-cp="${k}">${n}</button>`).join('');
  $('cpre').addEventListener('click',e=>{const b=e.target.closest('[data-cp]');if(!b)return;S.curve=[...CPRE.find(p=>p[0]===b.dataset.cp)[2]];sync();changed()});
  let drag=null;
  // Se agarra el punto más cercano a donde tocas (en horizontal) y se mueve arriba o abajo
  cv.addEventListener('pointerdown',e=>{const r=cv.getBoundingClientRect(),fx=(e.clientX-r.left)/r.width*255;
    const i=Math.max(0,Math.min(2,Math.round(fx/64)-1));drag={i,y0:e.clientY,v0:S.curve[i],h:r.height};cv.setPointerCapture(e.pointerId);document.body.classList.add('tweak')});
  cv.addEventListener('pointermove',e=>{if(!drag)return;const lo=drag.i?S.curve[drag.i-1]+4:2,hi=drag.i<2?S.curve[drag.i+1]-4:253;
    const v=Math.round(Math.max(lo,Math.min(hi,drag.v0-(e.clientY-drag.y0)/drag.h*255)));if(v===S.curve[drag.i])return;
    const nc=[...S.curve];nc[drag.i]=v;S.curve=nc;drawCurve();schedule()});
  const end=()=>{if(!drag)return;drag=null;document.body.classList.remove('tweak');changed()};
  cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
  cv.addEventListener('dblclick',()=>{S.curve=[64,128,192];sync();changed()});
  new ResizeObserver(drawCurve).observe(cv);
}
initCurve();
// Lo que usa la cámara (camara.js): los looks, el revelado y cómo meter una foto nueva a tu biblioteca.
window.SKLab={F,FM,DEF,pixels,effects,say,addPhoto:(file,look)=>addFiles([file],{S:{look:look||'orig'}})};
window.claude?.hot?.snapshot?.(()=>({id:cur?.id}));
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});
}
