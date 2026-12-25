{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const quieto=matchMedia('(prefers-reduced-motion:reduce)').matches,TAU=Math.PI*2;
/* Escenas: se pintan en grises en un lienzo chiquito y luego se vuelven puntos de imprenta */
const luz=(g,v,a=1)=>{const c=Math.round(v*255);g.fillStyle=g.strokeStyle=`rgba(${c},${c},${c},${a})`};
const circ=(g,x,y,r)=>{g.beginPath();g.arc(x,y,Math.max(.01,r),0,TAU);g.fill()};
const grad=(g,x0,y0,x1,y1,...s)=>{const d=g.createLinearGradient(x0,y0,x1,y1);s.forEach(([p,v,a=1])=>{const c=Math.round(v*255);d.addColorStop(p,`rgba(${c},${c},${c},${a})`)});g.fillStyle=d};
const halo=(g,x,y,r,v,a)=>{const d=g.createRadialGradient(x,y,0,x,y,r),c=Math.round(v*255);d.addColorStop(0,`rgba(${c},${c},${c},${a})`);d.addColorStop(1,`rgba(${c},${c},${c},0)`);g.fillStyle=d;g.fillRect(x-r,y-r,r*2,r*2)};
const azar=n=>{const s=Math.sin(n*127.1)*43758.5453;return s-Math.floor(s)};
function persona(g,x,y,h,paso,v){luz(g,v);g.lineCap='round';
  circ(g,x,y-h*.88,h*.11);g.lineWidth=h*.2;g.beginPath();g.moveTo(x,y-h*.64);g.lineTo(x,y-h*.46);g.stroke();
  g.lineWidth=h*.1;for(const k of[1,-1]){g.beginPath();g.moveTo(x,y-h*.42);g.lineTo(x+k*paso*h*.17,y);g.stroke()}}
const E={
carretera(g,w,h,t){const hz=h*.5,cx=w*.5;
  grad(g,0,0,0,hz,[0,.03],[1,.42]);g.fillRect(0,0,w,hz);
  const r=Math.min(w,h)*.2;halo(g,cx,hz-r*.45,r*2.6,1,.5);luz(g,1);circ(g,cx,hz-r*.45,r);
  luz(g,.13);g.beginPath();g.moveTo(0,hz);for(let i=0;i<=24;i++){const x=i/24;g.lineTo(x*w,hz-h*(.045+.05*Math.sin(x*7+.5)+.035*Math.sin(x*17)+.09*Math.abs(x-.5)))}g.lineTo(w,hz);g.fill();
  grad(g,0,hz,0,h,[0,.2],[1,.07]);g.fillRect(0,hz,w,h-hz);
  luz(g,.03);g.beginPath();g.moveTo(cx-w*.015,hz);g.lineTo(cx+w*.015,hz);g.lineTo(cx+w*.62,h);g.lineTo(cx-w*.62,h);g.fill();
  const y=z=>hz+(h-hz)*(.09/z),e=z=>.09/z;
  for(let i=0;i<14;i++){const a=((i-t*1.5)%14+14)%14*.09+.09,b=a+.04;luz(g,.95);const wa=w*.035*e(a),wb=w*.035*e(b);
    g.beginPath();g.moveTo(cx-wa,y(a));g.lineTo(cx+wa,y(a));g.lineTo(cx+wb,y(b));g.lineTo(cx-wb,y(b));g.fill();
    if(i%2==0)for(const k of[-1,1]){const p=e(a),x=cx+k*w*.72*p;luz(g,.75);g.fillRect(x-w*.012*p,y(a)-h*.2*p,Math.max(.6,w*.03*p),h*.2*p)}}},
lluvia(g,w,h,t){const s=h*.72;grad(g,0,0,0,h,[0,.06],[.7,.3],[.72,.1],[1,.22]);g.fillRect(0,0,w,h);
  const lx=w*.8;halo(g,lx,h*.2,h*.42,1,.75);luz(g,.95);circ(g,lx,h*.2,h*.028);luz(g,.03);g.fillRect(lx-1,h*.2,Math.max(1.4,h*.014),s-h*.2);
  const c=(t%6)/6,cx=w*(-.5+c*2.4),paso=Math.sin(t*4.5);
  if(c<.75){halo(g,cx+h*.34,s,h*.3,1,.8);luz(g,.02);g.beginPath();g.roundRect(cx-h*.3,s-h*.13,h*.6,h*.15,h*.04);g.roundRect(cx-h*.17,s-h*.23,h*.32,h*.14,h*.06);g.fill();luz(g,.7);g.fillRect(cx-h*.13,s-h*.2,h*.1,h*.06);g.fillRect(cx+.01*h,s-h*.2,h*.1,h*.06)}
  persona(g,w*.4,h*.9,h*.46,paso,.98);persona(g,w*.4+h*.17,h*.9,h*.31,-paso,.98);
  const k=(c-.38)/.3;if(k>0&&k<1)for(let i=0;i<90;i++){const a=2.2+azar(i)*1.5,v=.5+azar(i+99)*.8,x=w*.72+Math.cos(a)*v*k*h*.9,y=h*.88-Math.sin(a)*v*k*h*1.05+k*k*h*.75;luz(g,1,1-k*.6);circ(g,x,y,h*(.008+.014*azar(i+7)))}
  g.lineWidth=Math.max(.6,h*.005);luz(g,.85,.5);g.beginPath();for(let i=0;i<70;i++){const x=azar(i)*w*1.2,y=((azar(i+31)+t*(1.1+azar(i)*.5))%1)*h;g.moveTo(x,y);g.lineTo(x-h*.012,y+h*.06)}g.stroke();
  luz(g,.8,.6);for(let i=0;i<6;i++){const q=(t*.7+azar(i))%1;g.globalAlpha=1-q;g.beginPath();g.ellipse(azar(i+5)*w,h*(.8+.17*azar(i+9)),q*h*.09,q*h*.022,0,0,TAU);g.stroke()}g.globalAlpha=1},
osito(g,w,h,t){grad(g,0,0,0,h,[0,.05],[1,.16]);g.fillRect(0,0,w,h);const r=Math.min(w*.34,h*.3),cx=w/2+Math.sin(t*1.1)*r*.05,cy=h*.5+Math.sin(t*2.2)*r*.03,mv=Math.sin(t*7)*(Math.sin(t*.9)>.6?.08:0);
  halo(g,cx,cy,r*2.4,.5,.4);g.save();g.translate(cx,cy);g.rotate(Math.sin(t*1.1)*.07);
  luz(g,.62);g.beginPath();g.ellipse(0,r*1.75,r*.95,r*.95,0,0,TAU);g.fill();
  for(const k of[-1,1]){luz(g,.72);circ(g,k*r*.74,-r*.72+mv*r*k,r*.36);luz(g,.38);circ(g,k*r*.74,-r*.7+mv*r*k,r*.2)}
  const d=g.createRadialGradient(-r*.35,-r*.4,r*.1,0,0,r*1.1);d.addColorStop(0,'#f4f4f4');d.addColorStop(1,'#a2a2a2');g.fillStyle=d;g.beginPath();g.ellipse(0,0,r*1.06,r*.96,0,0,TAU);g.fill();
  luz(g,1);g.beginPath();g.ellipse(0,r*.34,r*.46,r*.36,0,0,TAU);g.fill();luz(g,.02);
  const ci=t%4.2,gu=ci>2.6&&ci<3.3;for(const k of[-1,1]){if((k==1&&gu)||ci<.14){g.lineWidth=r*.06;g.lineCap='round';g.beginPath();g.arc(k*r*.4,-r*.04,r*.12,Math.PI*1.1,Math.PI*1.9);g.stroke()}else circ(g,k*r*.4,-r*.1,r*.115)}
  g.beginPath();g.ellipse(0,r*.2,r*.15,r*.11,0,0,TAU);g.fill();g.lineWidth=r*.055;g.lineCap='round';g.beginPath();g.moveTo(0,r*.3);g.lineTo(0,r*.4);g.stroke();
  for(const k of[-1,1]){g.beginPath();g.arc(k*r*.13,r*.4,r*.13,k==1?0:.2,k==1?Math.PI-.2:Math.PI);g.stroke()}
  if(gu){luz(g,.45);g.beginPath();g.ellipse(r*.05,r*.6,r*.09,r*.13,0,0,TAU);g.fill()}g.restore()},
playa(g,w,h,t){const hz=h*.46,mx=w*.6,r=Math.min(w,h)*.15;grad(g,0,0,0,hz,[0,.02],[1,.3]);g.fillRect(0,0,w,hz);
  for(let i=0;i<34;i++){luz(g,.9,.3+.6*Math.abs(Math.sin(t*.7+i)));circ(g,azar(i)*w,azar(i+50)*hz*.8,h*.004+.25)}
  halo(g,mx,h*.23,r*3,1,.45);luz(g,1);circ(g,mx,h*.23,r);
  grad(g,0,hz,0,h,[0,.24],[1,.06]);g.fillRect(0,hz,w,h);
  for(let i=0;i<22;i++){const p=i/22,y=hz+(h*.8-hz)*p*p+h*.006,a=r*(.5+p*1.5)*(.65+.35*Math.sin(t*1.7+i*1.9));luz(g,.95,.9-p*.35);g.fillRect(mx-a+Math.sin(t+i)*r*.2,y,a*2,Math.max(.7,h*.009*(.5+p)))}
  const o=Math.sin(t*.8)*h*.02;const orilla=k=>{g.beginPath();g.moveTo(0,h);for(let i=0;i<=20;i++){const x=i/20;g.lineTo(x*w,h*.81+k+o+Math.sin(x*6+t*.6)*h*.014-x*h*.03)}g.lineTo(w,h);g.fill()};
  luz(g,.95);orilla(0);luz(g,.4);orilla(h*.022);
  persona(g,w*.33,h*.95,h*.37,.35,.01);persona(g,w*.33+h*.115,h*.95,h*.34,.3,.01)},
puerta(g,w,h,t){const s=h*.76,pw=Math.min(w*.5,h*.36),x=w/2-pw/2,y=h*.16,ab=Math.min(1,.12+Math.max(0,1-Math.pow(1-Math.min(1,t/5),3))),re=.94+.06*Math.sin(t*1.3);
  grad(g,0,0,0,s,[0,.05],[1,.13]);g.fillRect(0,0,w,s);luz(g,.05);g.fillRect(0,s,w,h);
  halo(g,w/2,h*.46,h*.6*ab,1,.42*re);
  g.beginPath();g.moveTo(x,s);g.lineTo(x+pw*ab,s);g.lineTo(x+pw*ab+w*.3*ab,h);g.lineTo(x-w*.2,h);grad(g,0,s,0,h,[0,.95],[1,.25]);g.fill();
  luz(g,.3);g.fillRect(x-pw*.08,y-pw*.08,pw*1.16,s-y+pw*.08);luz(g,1);g.fillRect(x,y,pw,s-y);
  const bx=x+pw*(.06+.8*ab)*0+pw*ab,k=pw*(1-ab)+pw*.06;luz(g,.2);g.beginPath();g.moveTo(x+pw,y);g.lineTo(bx,y-h*.03*ab);g.lineTo(bx,s+h*.04*ab);g.lineTo(x+pw,s);g.fill();
  if(ab>.6){g.globalAlpha=Math.min(1,(ab-.6)*3);const cx=x+pw*.45,H=(s-y)*.72;persona(g,cx,s,H,.3,.03);g.lineWidth=H*.085;g.lineCap='round';const b=(ab-.6)*2.5,m=Math.sin(t*1.6)*.03;for(const q of[-1,1]){g.beginPath();g.moveTo(cx+q*H*.05,s-H*.68);g.lineTo(cx+q*H*(.08+.2*Math.min(1,b)),s-H*(.55+.26*Math.min(1,b)+m));g.stroke()}g.globalAlpha=1}},
fiesta(g,w,h,t){grad(g,0,0,0,h,[0,.03],[1,.17]);g.fillRect(0,0,w,h);
  for(let f=0;f<3;f++){const y0=h*(.05+f*.13),c=h*(.09+f*.015),n=Math.max(5,Math.round(w/h*8)),yy=x=>y0+c*4*x*(1-x);
    g.lineWidth=Math.max(.5,h*.004);luz(g,.5);g.beginPath();for(let i=0;i<=20;i++)g.lineTo(i/20*w,yy(i/20));g.stroke();
    for(let i=0;i<n;i++){const x=(i+.5)/n,v=Math.sin(t*1.6+i*.7+f*2);if(f==1){const a=h*.085;g.save();g.translate(x*w,yy(x));g.transform(1,0,v*.22,1,0,0);luz(g,.42+.3*((i%2)));g.beginPath();g.moveTo(-a*.5,0);g.lineTo(a*.5,0);g.lineTo(a*.5,a);for(let q=1;q<=4;q++)g.lineTo(a*.5-a*q/4+a/8,a*(q%2?1.18:1.18)),g.lineTo(a*.5-a*q/4,a);g.fill();luz(g,.06);circ(g,0,a*.5,a*.17);circ(g,-a*.28,a*.25,a*.07);circ(g,a*.28,a*.25,a*.07);g.restore()}
      else{const b=.65+.35*Math.sin(t*2.3+i*2.1+f);halo(g,x*w,yy(x)+h*.018,h*.075,1,.55*b);luz(g,b);circ(g,x*w,yy(x)+h*.018,h*.014)}}}
  const q=(t%3.4)/3.4,ch=Math.exp(-Math.pow((q-.45)*9,2)),R=h*.15,cy=h*.7-ch*h*.03;
  for(const k of[-1,1]){g.save();g.translate(w/2+k*R*(1.35-ch*.42),cy);g.rotate(-k*(.05+ch*.2));luz(g,.62);g.beginPath();g.moveTo(-R*.72,-R*.62);g.lineTo(R*.72,-R*.62);g.lineTo(R*.44,R*.62);g.lineTo(-R*.44,R*.62);g.fill();luz(g,.98);g.beginPath();g.ellipse(0,-R*.6,R*.72,R*.16,0,0,TAU);g.fill();luz(g,.2);g.beginPath();g.ellipse(0,-R*.58,R*.56,R*.09,0,0,TAU);g.fill();luz(g,.92);g.fillRect(-R*.44,-R*.35,R*.12,R*.8);g.restore()}
  if(q>.45&&q<.8){const p=(q-.45)/.35;for(let i=0;i<26;i++){const a=.4+azar(i)*2.3,v=.5+azar(i+9);luz(g,1,1-p);circ(g,w/2+Math.cos(a)*v*p*R*2,cy-R*.6-Math.sin(a)*v*p*R*2+p*p*R*1.7,R*.05)}}}
};
function lienzo(cv,nombre,lleno){
  const c=cv.getContext('2d'),m=document.createElement('canvas'),g=m.getContext('2d',{willReadFrequently:true});let W,H,cel,vis=false,antes=0,t0=null,id=0;
  const medir=()=>{const b=cv.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1),aw=cv.clientWidth,ah=cv.clientHeight;if(!aw)return;cel=lleno?Math.max(5.5,Math.sqrt(aw*ah/11000)):Math.max(2.6,aw/76);W=cv.width=Math.round(aw*d);H=cv.height=Math.round(ah*d);cel*=d;m.width=Math.ceil(W/cel);m.height=Math.ceil(H/cel);pintar(quieto?6:(performance.now()-(t0||performance.now()))/1000)};
  function pintar(t){if(!W)return;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.clearRect(0,0,m.width,m.height);E[nombre](g,m.width,m.height,t);
    const p=g.getImageData(0,0,m.width,m.height).data,w=m.width,h=m.height;c.fillStyle='#0c0c0c';c.fillRect(0,0,W,H);c.fillStyle='#fbfbf8';c.beginPath();
    for(let y=0;y<h;y++){const f=lleno?Math.min(1,(1-y/h)*3.2):1;for(let x=0;x<w;x++){const r=Math.sqrt(p[(y*w+x)*4]/255)*cel*.6*f;if(r>cel*.1){const X=(x+.5)*cel,Y=(y+.5)*cel;c.moveTo(X+r,Y);c.arc(X,Y,r,0,TAU)}}}c.fill()}
  function paso(n){if(!vis)return;id=requestAnimationFrame(paso);if(n-antes<38)return;antes=n;pintar(Math.max(0,n-t0)/1000)}
  new ResizeObserver(medir).observe(cv);
  new IntersectionObserver(([e])=>{vis=e.isIntersecting&&!quieto;cancelAnimationFrame(id);if(vis){t0??=performance.now();id=requestAnimationFrame(paso)}}).observe(cv);
  cv.pintar=pintar;
}
$$('canvas[data-e]').forEach(c=>lienzo(c,c.dataset.e,c.hasAttribute('data-lleno')));
/* palabra por palabra */
function partir(el){const it=document.createTreeWalker(el,4),ns=[];while(it.nextNode())ns.push(it.currentNode);
  for(const n of ns){const f=document.createDocumentFragment();for(const s of n.data.split(/(\s+)/)){if(!s)continue;if(/^\s+$/.test(s))f.append(' ');else{const w=document.createElement('span');w.className='w';w.textContent=s;f.append(w)}}n.replaceWith(f)}
  const ws=$$('.w',el);ws.forEach((w,i)=>w.style.transitionDelay=Math.min(i*32,1500)+'ms')}
const foto=$('.foto'),cartel=$('.cartel');
if(!quieto){document.documentElement.classList.add('js');$$('[data-t]').forEach(partir)}
const mirar=()=>{const o=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');o.unobserve(e.target)}}),{rootMargin:'0px 0px -14% 0px',threshold:.08});$$('.carta [data-t],.cierre [data-t]').forEach(x=>o.observe(x));firmar()};
/* la firma se va escribiendo cuando llegas a ella */
function firmar(){const s=$('.sello');if(!s)return;let r=.35;$$('.tr,path',s).forEach(e=>{const n=e.tagName=='path'?9:e.textContent.length,d=Math.max(.55,n*(e.classList.contains('nom')?.32:.075));e.style.setProperty('--r',r+'s');e.style.setProperty('--d',d+'s');r+=d+.18});
  if(quieto){s.classList.add('escribe');return}const o=new IntersectionObserver(([e])=>{if(e.isIntersecting){s.classList.add('escribe');o.disconnect()}},{threshold:.55});o.observe(s)}
/* el cartel se alcanza a leer completo y luego llega la imagen */
function abrir(){$$('.port [data-t]').forEach((x,i)=>setTimeout(()=>x.classList.add('in'),i*180));setTimeout(()=>foto.classList.add('in'),quieto?0:3400);mirar()}
let tiempos=[];
function entrada(){const pl=$('.pl'),p=$('p',pl);tiempos.forEach(clearTimeout);if(quieto){pl.hidden=true;pl.style.display='none';abrir();return}
  document.body.style.overflow='hidden';let listo=false;
  p.style.fontSize='';const mx=Math.min(innerWidth*.84,1100);if(p.scrollWidth>mx)p.style.fontSize=parseFloat(getComputedStyle(p).fontSize)*mx/p.scrollWidth+'px';
  $$('.m>span',pl).forEach((s,i)=>s.style.transitionDelay=i*.11+'s');
  const fin=()=>{if(listo)return;listo=true;pl.classList.add('out');setTimeout(()=>{pl.classList.add('up');document.body.style.overflow='';abrir();setTimeout(()=>pl.remove(),1100)},520)};
  requestAnimationFrame(()=>requestAnimationFrame(()=>pl.classList.add('go')));pl.onclick=fin;addEventListener('keydown',fin,{once:true});setTimeout(fin,2700)}
(document.fonts?Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,900))]):Promise.resolve()).then(entrada);
$('#otra').onclick=()=>{scrollTo(0,0);location.reload()};
history.scrollRestoration='manual';
const au=$('audio'),vz=$('.voz');if(au){const p=()=>{vz.setAttribute('aria-pressed',!au.paused);$('span',vz).textContent=au.paused?'Escúchala con mi voz':'Pausar'};vz.onclick=()=>au.paused?au.play().catch(()=>{}):au.pause();au.onplay=au.onpause=au.onended=p}
}
