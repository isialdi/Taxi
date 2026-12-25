/* ===== Taxi por España 2.0: coche, rutas reales, pasajeros y mandos ===== */
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const eur=n=>n.toLocaleString('es-ES',{minimumFractionDigits:2,maximumFractionDigits:2})+'\u00a0€',ent=n=>Math.round(n).toLocaleString('es-ES',{useGrouping:'always'});
const kmt=m=>m<950?ent(Math.max(10,Math.round(m/10)*10))+'\u00a0m':m<9950?(m/1000).toFixed(1).replace('.',',')+'\u00a0km':ent(m/1000)+'\u00a0km';
const hms=s=>{const m=Math.round(s/60);return m<60?m+'\u00a0min':Math.floor(m/60)+'\u00a0h'+(m%60?' '+m%60+'\u00a0min':'')},mss=s=>{s=Math.round(s);return s<60?s+'\u00a0s':Math.floor(s/60)+'\u00a0min'+(s%60>4?' '+s%60+'\u00a0s':'')};
let G={d:0,v:new Set,pos:-1,up:0,lib:0,n:0,rit:2},modo='menu',pausa=false,enMapa=false,tm=0,tac=matchMedia('(pointer:coarse)').matches;
if(tac)document.body.classList.add('tac');addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&!tac){tac=true;document.body.classList.add('tac')}});
let ultG=0;function guarda(ya){const h=Date.now();if(!ya&&h-ultG<8000)return;ultG=h;try{localStorage.setItem('taxi-espana-2',JSON.stringify({...G,d:Math.round(G.d*100)/100,v:[...G.v].map(i=>P[i].lo.toFixed(3)+','+P[i].la.toFixed(3)+'|'+i)}))}catch{}}
try{const r=JSON.parse(localStorage.getItem('taxi-espana-2'));if(r)G={d:+r.d||0,v:new Set((r.v||[]).map(s=>+String(s).split('|').pop()).filter(i=>P[i])),pos:P[r.pos]?r.pos:-1,up:cl(r.up|0,0,4),lib:cl(r.lib|0,0,5),n:r.n|0,rit:r.rit===1?1:2}}catch{}

/* ---------- sonido ---------- */
let ac,mas,mot,son=true;
function audio(){if(ac){ac.resume?.();return}try{ac=new(window.AudioContext||window.webkitAudioContext)();mas=ac.createGain();mas.gain.value=son?1:0;mas.connect(ac.destination);const f=ac.createBiquadFilter(),g=ac.createGain();f.type='lowpass';f.frequency.value=380;g.gain.value=0;f.connect(g);g.connect(mas);const o=[1,1.5,2.02].map((k,i)=>{const q=ac.createOscillator();q.type=i?'sawtooth':'triangle';q.frequency.value=40*k;q.connect(f);q.start();return[q,k]});
  const b=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const n=ac.createBufferSource(),w=ac.createGain(),h=ac.createBiquadFilter();n.buffer=b;n.loop=true;h.type='bandpass';h.frequency.value=600;h.Q.value=.5;w.gain.value=0;n.connect(h);h.connect(w);w.connect(mas);n.start();mot={o,f,g,w}}catch{ac=null}}
function nota(f,t=.14,tp='triangle',v=.14,w=0,to=f){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime+w;o.type=tp;o.frequency.setValueAtTime(f,n);o.frequency.exponentialRampToValueAtTime(to,n+t);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+t);o.connect(g);g.connect(mas);o.start(n);o.stop(n+t)}
const claxon=()=>{audio();nota(415,.34,'square',.05);nota(523,.34,'square',.05)};
$('son').onclick=()=>{son=!son;$('son').setAttribute('aria-pressed',son);audio();if(mas)mas.gain.value=son?1:0};

/* ---------- el taxi ---------- */
const LIB=[{b:'#f7f7f4',r:'#d6232b'},{b:'#15181b',p:'#ffc21a'},{b:'#f7f7f4',r:'#1c7ac2'},{b:'#ffc21a',r:'#15181b'},{b:'#b81f27',r:'#ffffff'},{b:'#17704f',r:'#ffffff'}];
let taxi,ruedas=[],luzT,envT,esV,somb;const MM={};
function mats(){
  const c=document.createElement('canvas');c.width=256;c.height=128;const g=c.getContext('2d'),l=g.createLinearGradient(0,0,0,128);l.addColorStop(0,'#5f9fd8');l.addColorStop(.46,'#eef5f8');l.addColorStop(.5,'#c9c2ae');l.addColorStop(1,'#6d6656');g.fillStyle=l;g.fillRect(0,0,256,128);g.fillStyle='#fff';g.beginPath();g.arc(60,24,9,0,TAU);g.fill();
  const t=new THREE.CanvasTexture(c);t.mapping=THREE.EquirectangularReflectionMapping;const pm=new THREE.PMREMGenerator(rd3);envT=pm.fromEquirectangular(t).texture;pm.dispose();
  const S=(o)=>new THREE.MeshStandardMaterial(Object.assign({envMap:envT},o));
  MM.vid=S({color:'#16222c',metalness:.55,roughness:.06,envMapIntensity:1.1,side:THREE.DoubleSide});MM.gom=S({color:'#191b1d',roughness:.9,envMapIntensity:.3});MM.lla=S({color:'#c3c8cc',metalness:.9,roughness:.25});MM.neg=S({color:'#1b1e21',roughness:.6,envMapIntensity:.4,side:THREE.DoubleSide});MM.far=new THREE.MeshBasicMaterial({color:'#fffbe8'});MM.pil=new THREE.MeshBasicMaterial({color:'#e3202a'});MM.bla=new THREE.MeshBasicMaterial({color:'#ffffff'});MM.S=S}
const itp=(T,z)=>{if(z>=T[0][0])return T[0][1];for(let i=0;i<T.length-1;i++)if(z<=T[i][0]&&z>=T[i+1][0]){let u=(T[i][0]-z)/(T[i][0]-T[i+1][0]);u=u*u*(3-2*u);return lerp(T[i][1],T[i+1][1],u)}return T[T.length-1][1]};
const YB=[[2.3,.6],[2.18,.72],[1.35,.92],[.9,.97],[-1.6,1.02],[-2.12,1],[-2.3,.82]],WB=[[2.3,.62],[2.18,.77],[1.85,.875],[.9,.92],[-1.8,.92],[-2.15,.85],[-2.3,.7]],Y0=[[2.3,.36],[2,.26],[-2,.27],[-2.3,.42]],YR=[[.98,.96],[.3,1.4],[-.55,1.485],[-1.2,1.42],[-2.02,1.01]],WR=[[.98,.72],[.3,.62],[-1.2,.62],[-2.02,.7]];
function geoCoche(){
  const N=46,M=26,ps=[],ix=[];for(let i=0;i<=N;i++){const z=2.3-4.6*i/N,w=itp(WB,z),y1=itp(YB,z),y0=itp(Y0,z);for(let j=0;j<=M;j++){const a=j/M*TAU,c=Math.cos(a),s=Math.sin(a);ps.push(w*Math.sign(c)*Math.abs(c)**.3,(y0+y1)/2+(y1-y0)/2*Math.sign(s)*Math.abs(s)**.55,z)}}
  for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*(M+1)+j,b=a+M+1;ix.push(a,a+1,b,b,a+1,b+1)}
  for(const e of[0,N]){const o=e*(M+1);for(let j=1;j<M-1;j++)e?ix.push(o,o+j,o+j+1):ix.push(o,o+j+1,o+j)}
  const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(ps,3));g.setIndex(ix);g.computeVertexNormals();
  // cabina: cristal y techo
  const cab=(z1,z2,n,f)=>{const q=[],k=[],m=f(0).length;for(let i=0;i<=n;i++)for(const v of f(z1+(z2-z1)*i/n))q.push(...v);for(let i=0;i<n;i++)for(let j=0;j<m-1;j++){const a=i*m+j,b=a+m;k.push(a,b,a+1,b,b+1,a+1)}const h=new THREE.BufferGeometry;h.setAttribute('position',new THREE.Float32BufferAttribute(q,3));h.setIndex(k);h.computeVertexNormals();return h};
  const per=(z,d=0)=>{const yb=itp(YB,z)-.05,yr=itp(YR,z)+d,w=itp(WR,z)+d,wb=Math.min(.83,w+.2)+d;return[[-wb,yb,z],[-w-.02,yr-.09,z],[-w+.12,yr-.02,z],[0,yr,z],[w-.12,yr-.02,z],[w+.02,yr-.09,z],[wb,yb,z]]};
  const cr=cab(.98,-2.02,22,z=>per(z)),te=cab(.24,-1.24,12,z=>{const p=per(z,.012);return p.slice(1,6)}),mo=[];
  for(const[z,a]of[[.62,.05],[-.42,.07],[-1.42,.1]])mo.push(cab(z+a/2,z-a/2,1,q=>{const p=per(q,.014);return[p[0],p[1],p[2]]}),cab(z+a/2,z-a/2,1,q=>{const p=per(q,.014);return[p[4],p[5],p[6]]}));
  return{g,cr,te,mo};
}
let GC=null,GR=null;
function coche(L,esT){
  GC=GC||geoCoche();const q=new THREE.Group,m=MM.S({color:L.b,metalness:.15,roughness:.28,envMapIntensity:.95,side:THREE.DoubleSide}),me=(g,t,x=0,y=0,z=0)=>{const e=new THREE.Mesh(g,t);e.position.set(x,y,z);q.add(e);return e},bx=(a,b,c)=>new THREE.BoxGeometry(a,b,c);
  me(GC.g,m);me(GC.cr,MM.vid);me(GC.te,m);for(const o of GC.mo)me(o,m);
  if(!GR){const n=new THREE.CylinderGeometry(.335,.335,.23,26);n.rotateZ(Math.PI/2);const l=new THREE.CylinderGeometry(.215,.215,.24,10);l.rotateZ(Math.PI/2);const e=bx(.25,.37,.06);GR={n,l,e}}
  q.ru=[];for(const[x,z]of[[.82,1.4],[-.82,1.4],[.82,-1.42],[-.82,-1.42]]){const r=new THREE.Group;r.add(new THREE.Mesh(GR.n,MM.gom),new THREE.Mesh(GR.l,MM.lla));for(let i=0;i<3;i++){const e=new THREE.Mesh(GR.e,MM.neg);e.rotation.x=i*Math.PI/3;r.add(e)}r.position.set(x,.335,z);r.rotation.order='YXZ';q.add(r);q.ru.push(r);const a=me(new THREE.CircleGeometry(.4,22,0,Math.PI),MM.neg,Math.sign(x)*.927,.34,z);a.rotation.y=Math.sign(x)*Math.PI/2}
  for(const s of[-1,1]){me(bx(.36,.13,.16),MM.far,s*.56,.7,2.13).rotation.y=s*.28;me(bx(.4,.13,.12),MM.pil,s*.6,.84,-2.22).rotation.y=-s*.2;me(bx(.2,.13,.12),m,s*.99,1.05,.72);
    for(const z of[.25,-.75])me(bx(.02,.03,.17),MM.lla,s*.932,.86,z);
    const pn=(v,c)=>{const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(v.flat(),3));g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();me(g,MM.S({color:c,roughness:.35,side:THREE.DoubleSide}))};const X=s*.934;
    if(L.p)pn([[X,.36,.72],[X,.36,-1.02],[X,.96,-1.02],[X,.96,.72]],L.p);if(L.r&&esT)pn([[X,.36,.62],[X,.36,.18],[X,.96,-.24],[X,.96,.2]],L.r)}
  me(bx(1.25,.2,.08),MM.neg,0,.5,2.28);me(bx(1.3,.16,.08),MM.neg,0,.42,-2.28);me(bx(.5,.11,.03),MM.bla,0,.5,2.33);me(bx(.5,.11,.03),MM.bla,0,.72,-2.31);
  if(esT){const c=document.createElement('canvas');c.width=256;c.height=64;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,256,64);g.fillStyle='#14202b';g.font='900 50px Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('TAXI',128,35);const t=new THREE.CanvasTexture(c),h=new THREE.MeshBasicMaterial({map:t});me(bx(.78,.2,.2),[MM.bla,MM.bla,MM.bla,MM.bla,h,h],0,1.6,-.35);q.lz=me(bx(.13,.13,.13),new THREE.MeshBasicMaterial({color:'#25d366'}),.52,1.57,-.35)}
  return q;
}
const sombraG=()=>{const c=document.createElement('canvas');c.width=64;c.height=128;const g=c.getContext('2d');g.filter='blur(7px)';g.fillStyle='rgba(0,0,0,.72)';g.fillRect(12,14,40,100);const m=new THREE.Mesh(new THREE.PlaneGeometry(2.9,5.7),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(.12,.03,0);return m};
function pintaTaxi(){if(!esV)return;if(taxi)esV.remove(taxi);taxi=coche(LIB[G.lib],true);taxi.add(sombraG());taxi.rotation.order='YXZ';esV.add(taxi);ruedas=taxi.ru;luzT=taxi.lz}
let autos=[];const COL=['#b9242c','#2c5f9e','#e6e8ea','#2e3439','#8b959c','#d9dbd8','#5b6f52','#a9b4ba'];
function creaAutos(){for(let i=0;i<8;i++){const m=coche({b:COL[i]},false);m.add(sombraG());m.rotation.order='YXZ';m.visible=false;esV.add(m);autos.push({m,on:false,s:0,l:0,k:1,p:0})}}

/* ---------- capa 3D del mapa ---------- */
const capa={id:'edif3d',type:'custom',renderingMode:'3d',
  onAdd(m,gl){rd3=new THREE.WebGLRenderer({canvas:m.getCanvas(),context:gl,antialias:true});rd3.autoClear=false;es3=new THREE.Scene;esV=new THREE.Scene;cam3=new THREE.Camera;
    for(const e of[es3,esV]){e.add(new THREE.HemisphereLight('#eef5ff','#a89a80',e===es3?.78:.55));const s=new THREE.DirectionalLight('#fff0d4',e===es3?.62:.85);s.position.set(-.55,.8,.5);e.add(s)}
    mats();fachadas();pintaTaxi();creaAutos();rd3.resetState()},
  render(gl,a){
    const M=new THREE.Matrix4().fromArray(a.defaultProjectionData?a.defaultProjectionData.mainMatrix:a.modelViewProjectionMatrix),s=ori.s;
    M.multiply(new THREE.Matrix4().set(s,0,0,ori.x,0,0,s,ori.y,0,s,0,0,0,0,0,1));
    cam3.matrixWorld.copy(VISTA);cam3.matrixWorldInverse.copy(VISTA).invert();cam3.matrixAutoUpdate=false;cam3.matrixWorldNeedsUpdate=false;cam3.projectionMatrix.copy(M).multiply(VISTA);cam3.projectionMatrixInverse.copy(cam3.projectionMatrix).invert();
    const c=m2();rd3.resetState();rd3.setViewport(0,0,c.width,c.height);rd3.render(es3,cam3);rd3.resetState();
  }};
// el taxi va en otra capa, por encima de los rótulos y nunca tapado por las casas
const capaT={id:'taxi3d',type:'custom',renderingMode:'3d',render(){const c=m2();rd3.resetState();rd3.setViewport(0,0,c.width,c.height);rd3.clearDepth();rd3.render(esV,cam3);rd3.resetState()}};
const m2=()=>map.getCanvas(),VISTA=new THREE.Matrix4;

/* ---------- rutas reales por carretera (OSRM) ---------- */
const SRV=['https://routing.openstreetmap.de/routed-car/route/v1/driving/','https://router.project-osrm.org/route/v1/driving/'];
let ulR=0;const duerme=t=>new Promise(r=>setTimeout(r,t));
async function pideRuta(a,b,rum){
  const f=t=>ilo(t.x).toFixed(6)+','+ila(t.y).toFixed(6),q='?overview=false&steps=true&geometries=polyline6',e=Math.max(0,ulR+1100-performance.now());ulR=performance.now()+e;if(e)await duerme(e);
  for(const s of SRV)for(const h of rum==null?['']:['&bearings='+((Math.round(rum*180/Math.PI)%360+360)%360)+',60;','']){try{const c=new AbortController,t=setTimeout(()=>c.abort(),14000),r=await fetch(s+f(a)+';'+f(b)+q+h,{signal:c.signal});clearTimeout(t);const j=await r.json();if(j.code==='Ok'&&j.routes[0].distance>3)return arma(j.routes[0]);if(j.code==='NoRoute'&&!h)return null}catch{if(!h)break}}
  return null;
}
const GIR={left:'Gira a la izquierda',right:'Gira a la derecha','sharp left':'Gira a la izquierda','sharp right':'Gira a la derecha','slight left':'Mantente a la izquierda','slight right':'Mantente a la derecha',straight:'Sigue recto',uturn:'Cambia de sentido'},ANG={left:-90,right:90,'sharp left':-130,'sharp right':130,'slight left':-35,'slight right':35,straight:0,uturn:180};
function arma(r){
  const X=[],Y=[],S=[],Q=[],st=[];let L=0;
  for(const l of r.legs)for(const e of l.steps){const g=e.geometry;let i=0,la=0,lo=0,n=0;const m=e.maneuver,t=m.type,ref=(e.ref||'').split(';')[0].trim(),via=ref||e.name||(e.destinations||'').split(':').pop().split(',')[0].trim();
    const tx=t==='arrive'?'Llegas a tu destino':t==='depart'||/^exit/.test(t)?'Sigue':/roundabout|rotary/.test(t)?`En la rotonda, salida ${m.exit||1}`:t==='on ramp'?'Toma el acceso':t==='off ramp'?'Toma la salida':t==='merge'?'Incorpórate':GIR[m.modifier]||'Sigue';
    const o={tx,via,ref,ang:/roundabout|rotary/.test(t)?0:ANG[m.modifier]||0,s0:L,vs:e.duration?e.distance/e.duration:9,fer:e.mode==='ferry'};st.push(o);
    const de=()=>{let b,s=0,v=0;do{b=g.charCodeAt(i++)-63;v|=(b&31)<<s;s+=5}while(b>=32);return v&1?~(v>>1):v>>1};
    while(i<g.length){la+=de();lo+=de();const x=mx(lo/1e6),y=my(la/1e6),k=X.length-1;if(k>=0){const d=dist(X[k],Y[k],x,y);if(d<.4)continue;L+=d}X.push(x);Y.push(y);S.push(L);Q.push(st.length-1)}o.s1=L}
  if(X.length<2)return null;const R={X,Y,S,Q,st,tot:L,dur:r.duration*.85,i:0,cu:null};
  // curvas cerradas de ciudad
  const cu=R.cu=new Float32Array(X.length).fill(99);for(let i=1;i<X.length-1;i++){if(Math.min(S[i],L-S[i])>4000)continue;let a=i,b=i;while(a>0&&S[i]-S[a]<11)a--;while(b<X.length-1&&S[b]-S[i]<11)b++;const h=Math.abs(dang(Math.atan2(X[i]-X[a],-(Y[i]-Y[a])),Math.atan2(X[b]-X[i],-(Y[b]-Y[i]))));if(h>.45)cu[i]=lerp(17,6.5,cl((h-.45)/1,0,1))}
  perfil(R);return R;
}
// reparte la duración del juego: ciudad despacio, autopista larga y rápida
function perfil(R){
  R.g=.06+.14*Math.min(1,R.tot/40000);R.T=R.dur*G.rit/60;let a=20,b=6000;const D=[];for(let s=0;s<Math.min(6000,R.tot);s+=15)D.push([s,15]);for(let i=0,h=Math.max(0,R.tot-6000)/500;i<500&&h>0;i++)D.push([6000+i*h,h]);
  const t=V=>{R.V=V;let c=0;for(const[s,d]of D)c+=d/Math.max(3,vel(R,s));return c};for(let i=0;i<26;i++){const m=Math.sqrt(a*b);t(m)>R.T?a=m:b=m}R.V=Math.sqrt(a*b);R.T=t(R.V);
}
function vel(R,s){let i=busca(R,s);const x=Math.min(s,R.tot-s),f=cl(R.st[R.Q[i+1]].vs/29,.5,1.1);return Math.min(R.V*f,18+R.g*x,2.5+1.05*(R.tot-s))}
function busca(R,s){let i=R.i;if(R.S[i]<=s&&R.S[i+1]>=s)return i;let a=0,b=R.S.length-2;while(a<b){const m=a+b+1>>1;R.S[m]<=s?a=m:b=m-1}return R.i=a}
function en(R,s){s=cl(s,0,R.tot);const i=busca(R,s),l=R.S[i+1]-R.S[i]||1,u=(s-R.S[i])/l;return{x:lerp(R.X[i],R.X[i+1],u),y:lerp(R.Y[i],R.Y[i+1],u),i}}
function rumboR(R,s,e){const a=en(R,s-e),b=en(R,s+e);return Math.atan2(b.x-a.x,-(b.y-a.y))}

/* ---------- estado ---------- */
const p={x:ID['Vitoria-Gasteiz'].x,y:ID['Vitoria-Gasteiz'].y,a:0,v:0,l:.5,s:0,md:'libre',st:0,ca:0,z:16.5,h:0,bx:0,by:0,bl:0,w:0};
let man=0,R=null,job=null,cli=null,gps=null,auto=false,giro=0,lejos=0,ulT=0,cG=0,pide=false;const E={s:0,g:0,f:0};let tec={};
const mpp=z=>C0*kos(p.y)/512/2**z;
function pone(r){ // empezar a seguir una ruta, con una transición suave
  R=r;const c=en(r,0);p.bx=p.x-c.x;p.by=p.y-c.y;p.bl=Math.hypot(p.bx,p.by)*C0<400?1:0;p.s=0;p.md='ruta';giro=lejos=0;
  const L=r.X.map((x,i)=>[ilo(x),ila(r.Y[i])]);map.getSource('ruta').setData({type:'Feature',properties:{},geometry:{type:'LineString',coordinates:L}});for(const a of autos){a.on=false;a.m.visible=false}
}
const sinRuta=()=>{R=null;map.getSource('ruta')?.setData({type:'FeatureCollection',features:[]});p.md='libre'};
const meta=()=>job?job.a:gps||cli;
async function traza(girar){const o=meta();if(!o||pide)return;pide=true;ulT=tm;const r=await pideRuta(p,o,girar?null:p.a);pide=false;if(o!==meta())return;if(r){if(o===cli){cli.x=r.X[r.X.length-1];cli.y=r.Y[r.Y.length-1];pines()}if(job)r.fT=1;pone(r)}else aviso('No llega la ruta. Comprueba la conexión.',3000)}

/* ---------- conducir ---------- */
let vias=[],tVias=0;
async function juntaVias(){const n=16384,L=[];const a=p.x*n,b=p.y*n;for(const[i,j]of[[0,0],[a%1>.5?1:-1,0],[0,b%1>.5?1:-1],[a%1>.5?1:-1,b%1>.5?1:-1]]){try{const T=await tesela(14,(a|0)+i,(b|0)+j);L.push(...T.vi)}catch{}}
  const r=320/(C0*kos(p.y)),o=[];for(const v of L){const g=v.g;for(let i=0;i<g.length-2;i+=2){const x1=g[i],y1=g[i+1],x2=g[i+2],y2=g[i+3];if(Math.min(x1,x2)>p.x+r||Math.max(x1,x2)<p.x-r||Math.min(y1,y2)>p.y+r||Math.max(y1,y2)<p.y-r)continue;o.push([x1,y1,x2,y2,v.w])}}vias=o;return o}
function calle(){const e=C0*kos(p.y);let b=1e9,r=null;for(const q of vias){const dx=q[2]-q[0],dy=q[3]-q[1],u=cl(((p.x-q[0])*dx+(p.y-q[1])*dy)/(dx*dx+dy*dy||1e-30),0,1),d=Math.hypot(q[0]+dx*u-p.x,q[1]+dy*u-p.y)*e,m=[4.5,6,8,11][q[4]];if(d>m+4)continue;let h=Math.atan2(dx,-dy);if(Math.abs(dang(p.a,h))>1.57)h+=Math.PI;const k=Math.abs(dang(p.a,h)),c=d+k*9;if(c<b){b=c;const o=((p.x-q[0])*Math.cos(h)+(p.y-q[1])*Math.sin(h))*e;r={d,m,h:k<.95?h+cl((1.7-o)*.06,-.4,.4):null}}}return r}
function golpe(){if(cG>0)return;cG=1.1;nota(110,.22,'square',.16,0,42);if(job){job.go++;aviso(uno(['¡Ay, cuidado!','¡Que me mareo!','Con calma, por favor…','¡Ese no se ha apartado, eh!']),1900,'pas')}}
const wM=()=>1.84*esc();let kE=1.7;const esc=()=>kE;
function conduce(dt){
  const gas=E.g||tec.g,fre=E.f||tec.f,st=cl(E.s+(tec.r?1:0)-(tec.l?1:0),-1,1);p.st+=(st-p.st)*Math.min(1,dt*9);cG=Math.max(0,cG-dt);
  if(p.md==='ruta'&&R){
    if(gas)auto=true;if(fre)auto=false;const vo=vel(R,p.s),i=busca(R,p.s);let vt=auto?vo*(1+G.up*.07)*(gas?1.12:1):0;
    // frena antes de los giros
    for(let j=i;j<R.cu.length&&R.S[j]-p.s<60;j++)if(R.cu[j]<90&&R.S[j]-p.s>-7)vt=Math.min(vt,Math.max(R.cu[j],R.cu[j]+(R.S[j]-p.s-4)*.75));
    if(fre)p.v=Math.max(0,p.v-(p.v*2.6+9)*dt);else if(vt>p.v)p.v+=Math.min((vt-p.v)*1.6,8+p.v*.75)*dt;else p.v+=(vt-p.v)*Math.min(1,dt*(auto?3.4:.8));if(p.v<.25&&!auto)p.v=0;
    p.s+=p.v*dt;
    // con el joystick suelto adelanta solo a quien va más despacio
    if(Math.abs(st)>.12){p.l=cl(p.l+p.st*dt*2.8,-1.35,1.5);man=1.4}else if((man-=dt)<0){const z=mpp(p.z),L=4.6*kE,oc=(l,q)=>autos.some(a=>a.on&&!a.op&&Math.abs(a.l-l)<1.02&&a.s-p.s>-L*1.15&&a.s-p.s<q);let q=p.l>-.1?.6:-.7;if(oc(q,L+z*190)&&!oc(q>0?-.7:.6,L+z*230))q=q>0?-.7:.6;else if(q<0&&!oc(.6,L+z*330))q=.6;p.l+=cl(q-p.l,-dt*2.3,dt*2.3)}
    // soltar la ruta girando a tope a poca velocidad
    if(Math.abs(p.st)>.8&&p.v<26&&p.v>1&&Math.abs(p.l)>1.3){giro+=dt;if(giro>.55){p.md='libre';giro=0;auto=false;aviso('Conducción libre. Vuelve a la línea azul para seguir la ruta.',2600)}}else giro=0;
    const e=Math.max(3.5,mpp(p.z)*24),h=rumboR(R,p.s,e),c=en(R,p.s),k=1/(C0*kos(c.y)),of=p.l*wM()*.62*k;p.bl=Math.max(0,p.bl-dt/1.4);const b=p.bl*p.bl*(3-2*p.bl);
    p.x=c.x+Math.cos(h)*of+p.bx*b;p.y=c.y+Math.sin(h)*of+p.by*b;const ha=h+p.st*.16;p.w=dang(p.a,ha)*Math.min(1,dt*8);p.a+=p.w;trafico(dt);
    if(p.s>=R.tot-3.5){p.v=0;auto=false;alLlegar()}
  }else{
    const c=calle(),mx_=c&&c.d<c.m?c.m>10?44:23:9;
    if(fre)p.v=p.v>.5?Math.max(0,p.v-28*dt):Math.max(-6,p.v-9*dt);else if(gas)p.v+=p.v<0?25*dt:p.v<mx_?11*(1.2-p.v/mx_)*dt:-(p.v-mx_)*2*dt;else p.v-=Math.sign(p.v)*Math.min(Math.abs(p.v),(3+Math.abs(p.v)*.35)*dt);
    let w=p.st*1.9*cl(Math.abs(p.v)/5,0,1)/(1+Math.abs(p.v)/22);if(Math.abs(st)<.12&&c&&c.h!=null&&p.v>2)w=cl(dang(p.a,c.h)*3.2,-1.5,1.5)*Math.min(1,p.v/6);
    p.w=w*dt*(p.v<0?-1:1);p.a+=p.w;const k=p.v*dt/(C0*kos(p.y)),nx=p.x+Math.sin(p.a)*k,ny=p.y-Math.cos(p.a)*k,f=2.6*Math.sign(p.v)/(C0*kos(p.y));
    if(edificio(nx+Math.sin(p.a)*f,ny-Math.cos(p.a)*f)&&!edificio(p.x,p.y)){if(Math.abs(p.v)>4)golpe();p.v*=-.35}else{p.x=nx;p.y=ny}
    if(R){let b=1e9,bs=0;const i0=Math.max(0,R.i-60);for(let i=i0;i<Math.min(R.X.length-1,R.i+160);i++){const dx=R.X[i+1]-R.X[i],dy=R.Y[i+1]-R.Y[i],u=cl(((p.x-R.X[i])*dx+(p.y-R.Y[i])*dy)/(dx*dx+dy*dy||1e-30),0,1),d=Math.hypot(R.X[i]+dx*u-p.x,R.Y[i]+dy*u-p.y);if(d<b){b=d;bs=R.S[i]+(R.S[i+1]-R.S[i])*u}}b*=C0*kos(p.y);
      const h=rumboR(R,bs,4);giro=Math.abs(st)<.15&&b<10&&Math.abs(dang(p.a,h))<.75?giro+dt:0;
      if(giro>.35){giro=0;p.md='ruta';p.s=bs;const q=en(R,bs);p.bx=p.x-q.x;p.by=p.y-q.y;p.bl=1;p.l=.5;auto=!!gas}
      lejos=b>40?lejos+dt:0;if(lejos>2.5&&tm-ulT>7){lejos=0;traza()}}
    if(meta()&&dist(p.x,p.y,meta().x,meta().y)<14&&Math.abs(p.v)<6)alLlegar();
  }
}
function trafico(dt){
  const px=mpp(p.z),L=4.6*kE,ar=[R.st[R.Q[busca(R,p.s)]].fer];
  for(const a of autos){
    if(!a.on){if(ar[0]||p.v<7||Math.random()>dt*(p.v>200?.2:.13))continue;const op=Math.random()<.45;a.op=op;a.s=p.s+px*(560+Math.random()*420);if(a.s>R.tot-L*4||autos.some(o=>o!==a&&o.on&&o.op===op&&Math.abs(o.s-a.s)<L*4))continue;a.l=op?(R.st[R.Q[busca(R,cl(a.s,0,R.tot))]].vs>21?-2.9:-1.15):Math.random()<.72?.75:-.65;a.k=.45+Math.random()*.25;a.on=true;a.p=0}
    a.p=Math.max(0,a.p-dt);a.s+=(a.op?-1:1)*(a.op?.55:a.p>0?1.25:a.k)*Math.max(p.v>20?0:4,vel(R,cl(a.s,0,R.tot))*.92)*dt;
    const d=a.s-p.s;if(d<-px*420||d>px*1300||a.s>R.tot-L||a.s<2){a.on=false;a.m.visible=false;continue}
    if(!a.op&&a.p<=0&&Math.abs(d)<L*.95&&Math.abs(a.l-p.l)<1.05){golpe();p.v*=p.v>60?.75:.5;a.p=1.6;a.l=cl(a.l+(a.l>p.l?.7:-.7),-1.4,1.7)}
    const h=rumboR(R,a.s,Math.max(3.5,px*20)),c=en(R,a.s),k=1/(C0*kos(c.y)),of=a.l*wM()*.62*k;pon3(a.m,c.x+Math.cos(h)*of,c.y+Math.sin(h)*of,a.op?h+Math.PI:h);
  }
}
// coloca un coche sobre el terreno, inclinado como la cuesta
const loc=(x,y)=>[(x-ori.x)/ori.s,(y-ori.y)/ori.s];
function pon3(m,x,y,h,r=0){
  const L=2.1*kE/(C0*kos(y)),sx=Math.sin(h)*L,sy=-Math.cos(h)*L,f=alt(x+sx,y+sy),b=alt(x-sx,y-sy),i=alt(x+sy*.5,y-sx*.5),d=alt(x-sy*.5,y+sx*.5),[X,Z]=loc(x,y);
  m.visible=true;m.position.set(X,Math.max(alt(x,y),(f+b)/2)+.05*kE,Z);m.scale.setScalar(kE);m.rotation.set(-Math.atan2(f-b,4.2*kE)*.9,Math.PI-h,cl(Math.atan2(i-d,2.1*kE),-.4,.4)*.8+r);
}

/* ---------- pasajeros ---------- */
const PIEL=['#f2c9a0','#d99a6c','#a86f47','#7b4a2e','#f6d7b8'],PELO=['#2b1d16','#5a3520','#c98f3d','#8d8f92','#1d1b22','#a3421f'],ROPA=['#d6232b','#1c7ac2','#ffb300','#1b8f63','#8e3b8a','#f06a2a','#2f3c8f'],cara=()=>({s:uno(PIEL),h:uno(PELO),r:uno(ROPA),g:Math.random()<.3,l:Math.random()<.5});
const PLA=['unos perretxikos','unos miguelitos','un buen turrón','unos gurullos','un chuletón','unas migas extremeñas','una ensaimada','un pan con tomate','una morcilla','una torta del Casar','unas tortillitas de camarones','un arroz al horno','un queso manchego','un salmorejo','un pulpo á feira','un morteruelo','unas anchoas de L’Escala','unos piononos','miel de la Alcarria','unos pintxos','unas gambas blancas','una trenza de Almudévar','un pan con aceite','una cecina','una coca de recapte','unas patatas a la riojana','un queso de San Simón','un bocadillo de calamares','un espeto de sardinas','unos paparajotes','unos pimientos del piquillo','unas castañas asadas','una fabada','un lechazo asado','un bienmesabe','unos mejillones','un hornazo','unas papas arrugadas','unos sobaos','un cochinillo','unas tortas de aceite','unos torreznos','unos calçots','un buen jamón','un mazapán','una paella','un pan lechuguino','un bacalao al pilpil','un arroz a la zamorana','un ternasco','unos volaores','un té con hierbabuena'];
const busto=f=>`<path d="M8 64c2-16 12-20 24-20s22 4 24 20z" fill="${f.r}"/>${f.l?`<path d="M14 50V26a18 18 0 0 1 36 0v24z" fill="${f.h}"/>`:''}<rect x="26" y="36" width="12" height="12" fill="${f.s}"/><ellipse cx="32" cy="28" rx="13" ry="15" fill="${f.s}"/><path d="M18 27c-2-20 30-20 28 0-3-7-8-9-14-9s-11 2-14 9z" fill="${f.h}"/><circle cx="27" cy="29" r="1.9" fill="#1d1b22"/><circle cx="37" cy="29" r="1.9" fill="#1d1b22"/>${f.g?'<path d="M22 29a5 5 0 1 0 10 0 5 5 0 1 0-10 0m10 0a5 5 0 1 0 10 0 5 5 0 1 0-10 0" fill="none" stroke="#1d1b22" stroke-width="1.6"/>':''}<path d="M26 36q6 5 12 0" fill="none" stroke="#8a3b2e" stroke-width="2.2" stroke-linecap="round"/>`;
const retrato=f=>`<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="32" fill="#cfe3f2"/>${busto(f)}</svg>`;
let pin=null;
function pines(){if(pin){pin.remove();pin=null}const o=meta();if(!o||!map)return;const e=document.createElement('div'),v=o===cli,c=v?'#19a35b':'#d6232b';e.className='pin';e.innerHTML=`<svg viewBox="0 0 76 100"><path d="M38 98C20 70 4 58 4 37a34 34 0 0 1 68 0c0 21-16 33-34 61z" fill="${c}" stroke="#fff" stroke-width="4"/><circle cx="38" cy="37" r="25" fill="#fff"/>${v?`<svg x="14" y="13" width="48" height="48" viewBox="0 0 64 64"><defs><clipPath id="cc"><circle cx="32" cy="32" r="31"/></clipPath></defs><g clip-path="url(#cc)"><rect width="64" height="64" fill="#cfe3f2"/>${busto(cli.f)}</g></svg>`:'<path d="M28 54V21h22l-5 8 5 8H32v17z" fill="#d6232b"/>'}</svg>`;pin=new maplibregl.Marker({element:e,anchor:'bottom'}).setLngLat([ilo(o.x),ila(o.y)]).addTo(map)}
const MOT=[t=>`Buenas, ¿me lleva? Quiero probar ${PLA[t.p]}.`,()=>'¡Taxi! Voy a ver a mi abuela.',()=>'¿Está libre? Mi equipo juega allí esta tarde.',()=>'Voy a las fiestas del pueblo, ¡que no me las pierdo!',t=>`He oído que allí hacen ${PLA[t.p]}. ¿Vamos?`,()=>'Tengo una boda y ya llego tarde.',()=>'Me esperan mis primos. ¿Nos vamos?'],con=t=>t.n===PROV[t.p]?t.n:`${t.n} (${PROV[t.p]})`;
const RAN=[[8,40],[40,130],[130,380],[380,1000]];
function destino(lo,hi){const[y]=cerca(p.x,p.y,2);if(!y)return ID.Madrid;let L=P.filter(t=>t.c===y.c&&t!==y&&(t.d=dist(t.x,t.y,p.x,p.y)/1000)>=lo&&t.d<=hi);if(!L.length)L=P.filter(t=>t.c===y.c&&t!==y);if(!L.length)L=P.filter(t=>t.h>50000);const g=L.filter(t=>t.h>15000);return g.length&&Math.random()<.6?uno(g):uno(L)}
async function nuevoCli(){
  if(job||gps)return;const e=C0*kos(p.y);let V=[];try{V=await juntaVias()}catch{}if(job||gps)return;
  const C=V.filter(q=>{const d=Math.hypot(q[0]-p.x,q[1]-p.y)*e;return q[4]&&q[4]<3&&d>110&&d<300}),q=C.length?uno(C):null,a=Math.random()*TAU;
  cli={x:q?q[0]:p.x+Math.sin(a)*220/e,y:q?q[1]:p.y+Math.cos(a)*220/e,f:cara(),r:G.n<1?0:Math.min(3,Math.random()*4|0)};cli.a=destino(...RAN[cli.r]);pines();sinRuta();traza(true);
}
let of=null,ofN=0;
async function oferta(c){
  of=c;const n=++ofN;p.v=0;auto=false;$('pcara').innerHTML=retrato(c.f);const s=document.createElement('span');s.textContent=MOT[c.a.i%MOT.length](c.a);$('pcara').append(s);$('pd').textContent=`A ${con(c.a)}`;for(const k of['pk','pt','pe'])$(k).textContent='…';$('ptj').textContent='calculando la ruta';$('psi').disabled=true;abreCapa('cpas');
  await afina(c.a);const r=await pideRuta(p,c.a,null);if(n!==ofN)return;if(!r){$('ptj').textContent='no hay ruta; prueba otro destino';return}
  c.ru=r;c.eu=3+r.tot/1000*1.15;$('pk').textContent=ent(r.tot/1000)+'\u00a0km';$('pt').textContent=hms(r.dur);$('ptj').textContent=`${mss(r.T)} de juego`;$('pe').textContent=eur(c.eu);$('psi').disabled=false;
}
$('potro').onclick=()=>{of.r=(of.r+1)%4;of.a=destino(...RAN[of.r]);oferta(of)};
$('pno').onclick=()=>{ofN++;cierra();cli=null;pines();nuevoCli()};
$('psi').onclick=()=>{const c=of;ofN++;cierra();perfil(c.ru);job={a:c.a,eu:c.eu,km:c.ru.tot/1000,tt:c.ru.T*1.35+15,u:0,go:0,f:c.f,di:14};cli=null;gps=null;pone(c.ru);pines();auto=true;nota(523,.12);nota(784,.2,'triangle',.14,.1);aviso(uno(['¡Arranque, jefe!','¡Vamos allá!','Me abrocho el cinturón y listo.','¡Qué taxi más limpio!']),2600,'pas')};
function alLlegar(){
  if(job){const j=job,pr=j.eu*.4*cl(1-Math.max(0,j.u-j.tt)/j.tt,0,1)*Math.max(0,1-j.go*.15);job=null;G.d+=j.eu+pr;G.n++;visita(j.a);G.pos=j.a.i;[523,659,784,1046].forEach((f,i)=>nota(f,.18,'triangle',.14,i*.08));aviso(pr>j.eu*.3?`¡Gracias, vaya viaje! ${eur(j.eu)} y ${eur(pr)} de propina.`:pr>0?`Carrera cobrada: ${eur(j.eu)} y ${eur(pr)} de propina.`:`Carrera cobrada: ${eur(j.eu)}. Esta vez, sin propina.`,5600,'pas');guarda(true);sinRuta();nuevoCli()}
  else if(gps){const t=gps;gps=null;visita(t);G.pos=t.i;aviso(`Has llegado a ${con(t)}.`,3600);guarda(true);sinRuta();nuevoCli()}
  else if(cli&&!pausa){sinRuta();oferta(cli)}
}
let enP=null,nuP=-9;function visita(t){if(G.v.has(t.i))return;G.v.add(t.i);G.d+=2;nuP=tm;enP=t;nota(880,.1,'sine',.09);nota(1318,.16,'sine',.09,.08);pintaVis();guarda()}
const pintaVis=()=>map.getSource('vis')?.setData({type:'FeatureCollection',features:[...G.v].map(i=>({type:'Feature',properties:{},geometry:{type:'Point',coordinates:[P[i].lo,P[i].la]}}))});

/* ---------- cámara ---------- */
function camara(dt){
  const w=innerWidth,h=innerHeight,ret=w<h;
  if(modo==='menu'){const z=ret?15.6:15.9;p.z=z;kE=Math.max(1.35,(ret?30:34)*mpp(z)/1.84);map.jumpTo({center:[ilo(p.x),ila(p.y)],zoom:z,bearing:tm*3.2,pitch:60,padding:{top:0,bottom:0,left:0,right:0}});vista(z,60,tm*3.2);return}
  const v=Math.abs(p.v),zt=(ret?18.45:18.75)-.86*Math.log2(Math.max(v,15)/15);p.z+=(zt-p.z)*Math.min(1,dt*(zt<p.z?1.5:.95));p.ca+=dang(p.ca,p.a)*Math.min(1,dt*(p.md==='ruta'?2.6:3.2));
  const q=cl((18.6-p.z)/5,0,1),pi=lerp(ret?66:69,ret?58:62,q);kE=Math.max(1.35,(ret?42:48)*lerp(1,1.1,q)*mpp(p.z)/1.84);
  map.jumpTo({center:[ilo(p.x),ila(p.y)],zoom:p.z,bearing:p.ca*180/Math.PI,pitch:pi,padding:{top:h*(ret?.2:.34),bottom:0,left:0,right:0}});vista(p.z,pi,p.ca*180/Math.PI);
}
const vA=new THREE.Vector3,vB=new THREE.Vector3,vU=new THREE.Vector3(0,1,0);
function vista(z,pi,be){const d=.5*innerHeight/Math.tan(FOV*Math.PI/360)*mpp(z),f=pi*Math.PI/180,b=be*Math.PI/180,[X,Z]=loc(p.x,p.y);vB.set(X,p.h,Z);vA.set(X-Math.sin(b)*d*Math.sin(f),p.h+d*Math.cos(f),Z+Math.cos(b)*d*Math.sin(f));VISTA.lookAt(vA,vB,vU);VISTA.setPosition(vA)}
const FOV=40;

/* ---------- panel ---------- */
let tAv=0;function aviso(t,ms=2500,c=''){const a=$('aviso');a.textContent=t;a.className=c;a.hidden=false;tAv=performance.now()+ms}
const tx=(e,t)=>{e=$(e);if(e.textContent!==t)e.textContent=t};
function hud(){
  const o=meta(),q=R&&p.md==='ruta'?R.tot-p.s:R?R.tot-p.s:0,oc=!!job;tx('din',oc?eur(job.eu*cl(R?p.s/R.tot:0,.03,1)):eur(G.d));tx('cont',oc?`${job.a.n}: ${kmt(q)}`:gps?`${gps.n}: ${kmt(q)}`:`${ent(G.v.size)} de ${ent(P.length)} pueblos`);tx('luz',oc?'OCUPADO':'LIBRE');$('luz').className=oc?'oc':'';if(luzT)luzT.material.color.set(oc?'#5a2326':'#25d366');
  $('dir').hidden=!R;let e=null;
  if(R){const i=R.Q[busca(R,p.s)+1];e=R.st[i];let n=null;for(let k=i+1;k<R.st.length;k++){const s=R.st[k];if(s.s0<p.s+3)continue;if(s.tx!=='Sigue'&&!(s.tx==='Sigue recto'&&k<R.st.length-1)||k===R.st.length-1){n=s;break}}
    if(n){const d=n.s0-p.s,le=n.tx==='Llegas a tu destino'&&cli?'Recoge al cliente':n.tx;tx('dn',n.via&&n.tx!=='Llegas a tu destino'?n.via:o===cli?'Cliente':o?o.n:'Destino');tx('dk',`${le}, a ${kmt(d)}`);document.querySelector('#dir svg').style.transform=`rotate(${n.ang}deg)`}
    $('pac').hidden=!job;if(job)$('pac').firstElementChild.style.width=cl(1-Math.max(0,job.u-job.tt*.4)/(job.tt*1.6),0,1)*100+'%'}
  const L=$('lugar'),nu=nuP>tm-4;let k='',t='',s='',c='';
  if(enP&&(nu||p.v<160)){t=enP.n;s=[t===PROV[enP.p]?'':PROV[enP.p],nu?'¡Pueblo nuevo! +2\u00a0€':p.md==='ruta'&&e&&!e.ref&&e.via||''].filter(Boolean).join('. ')}else if(e&&e.fer){t='En ferri';c='a'}else if(e&&p.md==='ruta'&&e.via){t=e.via;c=e.ref?'a':''}
  k=t+s+c;L.hidden=!t;if(L.dataset.k!==k){L.dataset.k=k;L.textContent=t;L.style.cssText=c?'background:#0b56a8;color:#fff;border-color:#fff':'';if(s){const m=document.createElement('small');m.textContent=s;L.append(m)}}
  const kh=e&&p.md==='ruta'?p.v/Math.max(4,vel(R,p.s))*Math.min(120,e.vs*3.6*(e.vs>20?1.3:1.1)):Math.abs(p.v)*3.6;tx('vn',ent(p.v<.3&&p.v>-.3?0:cl(kh,1,190)));
  tx('gt',auto&&p.md==='ruta'?'Crucero':'Gas');$('gas').classList.toggle('on',auto&&p.md==='ruta');$('gas').style.fontSize=auto&&p.md==='ruta'?'16px':'';
  $('volver').hidden=!(p.md==='libre'&&R&&lejos>1.2);if(!$('aviso').hidden&&performance.now()>tAv)$('aviso').hidden=true;
}
$('volver').onclick=()=>{lejos=0;const r=R;if(!r)return;let b=1e9,bs=0;for(let i=0;i<r.X.length;i++){const d=Math.hypot(r.X[i]-p.x,r.Y[i]-p.y);if(d<b){b=d;bs=r.S[i]}}p.s=bs;const c=en(r,bs);p.bx=p.x-c.x;p.by=p.y-c.y;p.bl=1;p.md='ruta';p.l=.5;p.v=0;p.a=rumboR(r,bs,4)};
const mc=$('mini'),mg=mc.getContext('2d');
function mini(){const S=232,g=mg,e=C0*kos(p.y),rk=cl(mpp(p.z)*620,420,26000),k=S/2/rk*e;if(mc.width!==S)mc.width=mc.height=S;g.setTransform(1,0,0,1,0,0);g.fillStyle='#e9e4d6';g.fillRect(0,0,S,S);const co=Math.cos(p.ca),si=Math.sin(p.ca),q=(x,y)=>{const a=(x-p.x)*k,b=(y-p.y)*k;return[S/2+a*co+b*si,S*.6-a*si+b*co]};g.lineCap=g.lineJoin='round';
  if(rk<1500){g.strokeStyle='#fff';g.lineWidth=7;g.beginPath();for(const v of vias){g.moveTo(...q(v[0],v[1]));g.lineTo(...q(v[2],v[3]))}g.stroke()}
  if(R){g.strokeStyle='#2f8bff';g.lineWidth=11;g.beginPath();const a=busca(R,Math.max(0,p.s-rk));let ul=-1e9;for(let i=a;i<R.X.length&&R.S[i]<p.s+rk*2.2;i++){if(R.S[i]-ul<rk/90)continue;ul=R.S[i];g.lineTo(...q(R.X[i],R.Y[i]))}g.stroke()}
  const[b]=[0];void b;for(const[kk,l]of cercaL(rk*1.4,e)){g.fillStyle=G.v.has(l.i)?'#ffb300':'#8a6a48';g.beginPath();g.arc(...q(l.x,l.y),kk,0,TAU);g.fill()}
  const o=meta();if(o){let[X,Y]=q(o.x,o.y);const dx=X-S/2,dy=Y-S/2,d=Math.hypot(dx,dy);if(d>92){X=S/2+dx*92/d;Y=S/2+dy*92/d}g.fillStyle='#fff';g.beginPath();g.arc(X,Y,15,0,TAU);g.fill();g.fillStyle=o===cli?'#19a35b':'#d6232b';g.beginPath();g.arc(X,Y,11,0,TAU);g.fill()}
  g.setTransform(1,0,0,1,S/2,S*.6);g.fillStyle='#14202b';g.strokeStyle='#fff';g.lineWidth=5;g.beginPath();g.moveTo(0,-20);g.lineTo(14,15);g.lineTo(0,7);g.lineTo(-14,15);g.closePath();g.stroke();g.fill()}
function cercaL(r,e){const o=[],n=Math.ceil(r/e*2000),a=p.x*2000|0,b=p.y*2000|0;if(r<2500)return o;for(let i=a-n;i<=a+n;i++)for(let j=b-n;j<=b+n;j++)for(const t of REJ.get(i+','+j)||[])o.push([t.h>50000?9:5,t]);return o}

/* ---------- ventanas ---------- */
const CAP=['cpas','cbus','cpue','cgar'];
function abreCapa(k){for(const c of CAP)if(c!==k)$(c).hidden=true;$(k).hidden=false;pausa=true;E.s=E.g=E.f=0;tec={};knob(0)}
function cierra(){for(const c of CAP)$(c).hidden=true;pausa=enMapa;if(document.activeElement)document.activeElement.blur()}
document.querySelectorAll('.capa [data-c]').forEach(b=>b.onclick=cierra);document.querySelector('#cmap [data-c]').onclick=()=>sinMapa();
let eleg=null;
function ficha(t){eleg=t;$('un').textContent=t.n;$('ut').textContent=modo==='menu'?`${PROV[t.p]}. Empieza aquí tu jornada.`:`${PROV[t.p]}, a ${ent(dist(t.x,t.y,p.x,p.y)/1000)}\u00a0km en línea recta. ${G.v.has(t.i)?'Ya has estado.':'Aún no lo has visitado.'}`;$('ug').hidden=modo==='menu';$('ug').textContent=job?'Deja antes al cliente':'Ir conduciendo';$('ug').disabled=!!job;$('ua').disabled=!!job;$('ua').textContent=modo==='menu'?'Salir desde aquí':'Aparecer aquí';abreCapa('cpue')}
$('ug').onclick=async()=>{const t=eleg;cierra();sinMapa();cli=null;gps=t;aviso(`Calculando la ruta a ${t.n}…`,6000);await afina(t);pines();sinRuta();await traza();if(R&&gps===t){aviso(`${ent(R.tot/1000)}\u00a0km, ${hms(R.dur)} en la vida real y ${mss(R.T)} aquí.`,4500);auto=true}};
$('ua').onclick=()=>{const t=eleg;cierra();sinMapa();if(modo==='menu')empieza(t);else viaja(t)};
function busca_(){const q=norm($('q').value),r=$('res');r.textContent='';let L;if(!q)L=['Vitoria-Gasteiz','Madrid','Sevilla','Chiclana de la Frontera','Barcelona','València','Bilbao','Zaragoza','Málaga','A Coruña','Palma','Santa Cruz de Tenerife'].map(n=>ID[n]);else{L=P.filter(t=>t.k.includes(q));const s=t=>(t.k===q?0:t.k.startsWith(q)?1:(' '+t.k).includes(' '+q)?2:3)*1e8-t.h;L.sort((a,b)=>s(a)-s(b))}
  const n=L.length;for(const t of L.slice(0,50)){const b=document.createElement('button'),s=document.createElement('span'),m=document.createElement('small');s.textContent=t.n;m.textContent=PROV[t.p]+(G.v.has(t.i)?', visitado':'');b.append(s,m);b.onclick=()=>ficha(t);r.append(b)}if(!n||n>50){const e=document.createElement('p');e.style.padding='10px 4px';e.textContent=n?`Hay ${ent(n)}. Escribe más letras para afinar.`:'No hay ningún municipio con ese nombre.';r.append(e)}r.scrollTop=0}
$('q').oninput=busca_;const abreB=()=>{abreCapa('cbus');$('q').value='';busca_();if(!tac)$('q').focus()};$('bbus').onclick=abreB;
const PRE=[120,350,800,1600];
function garaje(){$('gd').textContent=`Tienes ${eur(G.d)}. Carreras hechas: ${ent(G.n)}.`;const c=PRE[G.up],b=$('m0');$('m0t').textContent=`Nivel ${G.up} de 4: un 7 % más rápido por nivel`;b.textContent=c?ent(c)+'\u00a0€':'Al máximo';b.disabled=!c||G.d<c;b.onclick=()=>{G.d-=c;G.up++;nota(330,.1,'square',.08);nota(660,.16,'square',.08,.1);guarda(true);garaje()};
  const l=$('libs');l.textContent='';LIB.forEach((c,i)=>{const b=document.createElement('button');b.setAttribute('aria-pressed',G.lib===i);b.setAttribute('aria-label',`Pintura ${i+1}`);b.style.background=`linear-gradient(115deg,${c.b} 42%,${c.r||c.p} 42% 62%,${c.b} 62%)`;b.onclick=()=>{G.lib=i;pintaTaxi();guarda(true);garaje()};l.append(b)})}
$('bgar').onclick=()=>{garaje();abreCapa('cgar')};
const pintaRit=()=>document.querySelectorAll('[data-r]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.r===G.rit));
document.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{G.rit=+b.dataset.r;pintaRit();guarda(true);if(R){perfil(R);if(job)job.tt=job.u+(1-p.s/R.tot)*R.T*1.35+15}});
/* mapa grande: el mismo mapa visto desde arriba */
const MAN=['dragPan','scrollZoom','touchZoomRotate','doubleClickZoom'];
function conMapa(){enMapa=pausa=true;$('hud').hidden=true;$('cmap').hidden=false;const m=$('mt');m.textContent=`${ent(G.v.size)} de ${ent(P.length)} pueblos`;const s=document.createElement('small');s.textContent='Toca un pueblo para ir';m.append(s);for(const k of MAN)map[k].enable();map.touchZoomRotate.disableRotation();const o={padding:{top:90,bottom:50,left:36,right:36},bearing:0,pitch:0,duration:calm?0:1100};
  if(R&&R.tot>1500){let a=1,b=1,c=0,d=0;for(let i=0;i<R.X.length;i+=5){a=Math.min(a,R.X[i]);b=Math.min(b,R.Y[i]);c=Math.max(c,R.X[i]);d=Math.max(d,R.Y[i])}map.fitBounds([[ilo(a),ila(d)],[ilo(c),ila(b)]],o)}else map.easeTo({center:[ilo(p.x),ila(p.y)],zoom:9.2,...o})}
function sinMapa(){if(!enMapa)return;enMapa=false;for(const k of MAN)map[k].disable();map.stop();$('cmap').hidden=true;$('hud').hidden=false;pausa=CAP.some(c=>!$(c).hidden)}
$('mini').onclick=conMapa;

/* ---------- mandos ---------- */
const jo=$('joy'),jb=jo.firstElementChild,ji=jb.firstElementChild;let jid=null;function knob(x,y=0){ji.style.transform=`translate(${x*42}px,${y*42}px)`}
const jm=e=>{const r=jb.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/46,y=(e.clientY-r.top-r.height/2)/46,l=Math.max(1,Math.hypot(x,y));E.s=Math.abs(x/l)<.12?0:Math.sign(x)*Math.abs(x/l)**1.3;knob(x/l,y/l)};
jo.onpointerdown=e=>{e.preventDefault();audio();jid=e.pointerId;try{jo.setPointerCapture(jid)}catch{}jm(e)};jo.onpointermove=e=>{if(e.pointerId===jid)jm(e)};jo.onpointerup=jo.onpointercancel=e=>{if(e.pointerId===jid){jid=null;E.s=0;knob(0)}};
for(const[i,k]of[['gas','g'],['fre','f']]){const b=$(i),q=v=>e=>{e.preventDefault();if(v){audio();try{b.setPointerCapture(e.pointerId)}catch{}if(p.md==='ruta'&&R)auto=k==='g'}E[k]=v};b.onpointerdown=q(1);b.onpointerup=b.onpointercancel=b.onlostpointercapture=q(0)}
$('cla').onpointerdown=e=>{e.preventDefault();claxon()};
const TE={ArrowUp:'g',KeyW:'g',ArrowDown:'f',KeyS:'f',Space:'f',ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r'};
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT'){if(e.key==='Escape')cierra();return}if(modo!=='juego')return;if(e.code==='Escape'){if(!$('cpas').hidden)return;cierra();sinMapa();return}if(pausa)return;if(TE[e.code]){e.preventDefault();audio();tec[TE[e.code]]=1}else if(!e.repeat){if(e.code==='KeyH')claxon();if(e.code==='KeyM')conMapa();if(e.code==='KeyB'){e.preventDefault();abreB()}}});
addEventListener('keyup',e=>{if(TE[e.code])tec[TE[e.code]]=0});addEventListener('blur',()=>{tec={};E.s=E.g=E.f=0;knob(0)});addEventListener('contextmenu',e=>e.preventDefault());

/* ---------- arranque ---------- */
const nuevoOri=()=>{ori={x:p.x,y:p.y,s:1/(C0*kos(p.y))};for(const t of TR.values())coloca3(t)};
function tapa(){const t=$('tapa');t.style.transition='none';t.style.opacity=1;setTimeout(()=>{t.style.transition='';const f=()=>{t.style.opacity=0};map.once('idle',f);setTimeout(f,3500)},60)}
async function viaja(t){job=cli=gps=null;sinRuta();pines();await afina(t);p.x=t.x;p.y=t.y;p.v=0;p.z=17.4;p.md='libre';enP=t;nuevoOri();tapa();visita(t);G.pos=t.i;guarda(true)}
async function empieza(t,a){audio();document.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show');modo='juego';$('menu').hidden=true;$('hud').hidden=false;pausa=false;claxon();await viaja(t);
  if(a){const c={f:cara(),a,r:3};cli=c;oferta(c)}else{await nuevoCli();aviso(tac?'Pulsa Gas y el taxi irá hasta el cliente. Con el joystick cambias de carril.':'Flecha arriba para ir hasta el cliente. Con las laterales cambias de carril.',5500)}}
const FL='<svg viewBox="0 0 24 24"><path d="M12 21V4M5 11l7-7 7 7"/></svg>';
function menu(){const s=$('salidas');s.textContent='';s.hidden=false;$('carga').hidden=true;$('ritmo').hidden=false;pintaRit();const fila=(t,sub,f,ic,id)=>{const b=document.createElement('button');b.className='fila';if(id)b.id=id;b.innerHTML=ic;const d=document.createElement('span');d.textContent=t;if(sub){const m=document.createElement('small');m.textContent=sub;d.append(m)}b.append(d);b.onclick=f;s.append(b)};
  if(G.pos>=0&&G.v.size)fila(`Seguir en ${P[G.pos].n}`,`${ent(G.v.size)} pueblos visitados, ${eur(G.d)}`,()=>empieza(P[G.pos]),FL,'sigue');
  fila('De Vitoria a Madrid','El viaje largo, por Burgos y Aranda',()=>empieza(ID['Vitoria-Gasteiz'],ID.Madrid),FL);for(const[n,r]of[['Vitoria-Gasteiz',45],['Madrid',90],['Sevilla',90],['Chiclana de la Frontera',135]])fila(n,'',()=>empieza(ID[n]),FL.replace('<svg',`<svg style="transform:rotate(${r}deg)"`));fila('Buscar otro pueblo','',abreB,'<svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg>')}
let ant=0,c1=0,c2=0,c3=0,ro=0,ba=0;
function paso(dt){
  tm+=pausa?0:dt;if(modo==='juego'&&!pausa){const n=dt>.02?2:1;for(let i=0;i<n;i++)conduce(dt/n);if(job){job.u+=dt;if((job.di-=dt)<0){job.di=24+Math.random()*18;const[q]=cerca(p.x,p.y);aviso(uno(['¿Falta mucho?','¡Qué bonito está todo!','Ponga la radio, si no le importa.','¿Y usted conduce todo el día?',...(q?[`Mire, ${q.n} queda ahí al lado.`,`Yo tengo un amigo en ${q.n}.`]:[])]),3400,'pas')}}}
  if(enMapa){coloca3s();return}
  if(dist(p.x,p.y,ori.x,ori.y)>3000)nuevoOri();
  const h=alt(p.x,p.y);p.h=Math.abs(h-p.h)>400?h:lerp(p.h,h,Math.min(1,dt*8));
  camara(dt);ba=lerp(ba,cl(-p.w/Math.max(dt,.001)*Math.min(Math.abs(p.v),40)*.0022,-.07,.07),Math.min(1,dt*7));pon3(taxi,p.x,p.y,p.a,calm?0:ba);ro+=cl(p.v,-40,40)*dt/.34;ruedas.forEach((r,i)=>{r.rotation.x=ro;r.rotation.y=i<2?-p.st*.45:0});
  coloca3s(dt);
  if((c1+=dt)>.3){c1=0;trozos(p.x,p.y,Math.abs(p.v));if(modo==='juego'){const[b,d]=cerca(p.x,p.y);const cer=b&&d<(b.h>100000?2600:b.h>10000?1700:1300);if(cer){if(enP!==b){enP=b;visita(b)}}else if(enP&&d>2200)enP=null}}
  if((c2+=dt)>.8){c2=0;if(Math.abs(p.v)<90)juntaVias()}
  if(modo==='juego'&&(c3+=dt)>.1){c3=0;hud();mini()}
  if(mot){const v=Math.abs(p.v),on=modo==='juego'&&!pausa,n=cl(v/1000,0,1),r=v<40?v/40:.55+.35*Math.sin(v*.002)**2;for(const[o,k]of mot.o)o.frequency.setTargetAtTime((38+r*46)*k,ac.currentTime,.08);mot.f.frequency.setTargetAtTime(240+r*420,ac.currentTime,.1);mot.g.gain.setTargetAtTime(on?.045:0,ac.currentTime,.1);mot.w.gain.setTargetAtTime(on?cl(v/60,0,1)*.03+n*.03:0,ac.currentTime,.15)}
}
let tAs=0;function coloca3s(dt=.016){for(const t of TR.values())if(t.ok&&t.g.scale.y<1)t.g.scale.y=Math.min(1,t.g.scale.y+dt*2.2);
  // cuando llega el relieve, los edificios se asientan
  if((tAs+=dt)>.4){tAs=0;for(const t of TR.values())if(t.ok){const h=alt((t.a+.5)/NN,(t.b+.5)/NN);if(h&&Math.abs(h-t.b0)>.5){t.b0=h;t.g.position.y=h}}}}
let nF=0,sF=0,pR=0;function cuadro(t){requestAnimationFrame(cuadro);const re=(t-ant)/1000||0,dt=Math.min(.05,re);ant=t;
  // si el móvil va justo, baja un poco la resolución
  if(re<.4&&!document.hidden){sF+=re;if(++nF>=90){const m=sF/nF;pR=pR||Math.min(devicePixelRatio||1,2);if(m>.034&&pR>.9&&modo==='juego'){pR=Math.max(.9,pR*.84);map.setPixelRatio(pR)}nF=sF=0}}
  paso(dt);map.triggerRepaint()}
document.addEventListener('visibilitychange',()=>{if(document.hidden){ac?.suspend?.();if(modo==='juego')guarda(true)}else ac?.resume?.()});
function falla(t,h){$('fh').textContent=h||'Ábrelo en el navegador';$('fp').textContent=t;$('fallo').hidden=false}$('fb').onclick=()=>location.reload();
(()=>{
  const pro='Esta vista previa no deja cargar las fotos del mapa. Descarga el archivo y ábrelo con Chrome u otro navegador, con internet.';
  if(!window.maplibregl||!window.THREE)return falla(pro);
  let fotos=0,err=0;const g0=P[G.pos]||ID['Vitoria-Gasteiz'];p.x=g0.x;p.y=g0.y;nuevoOri();
  try{map=new maplibregl.Map({container:'v',style:ESTILO,center:[g0.lo,g0.la],zoom:15.6,pitch:60,maxPitch:80,interactive:true,attributionControl:{compact:true},pixelRatio:Math.min(devicePixelRatio||1,2),fadeDuration:120,maxTileCacheSize:260,canvasContextAttributes:{antialias:true}})}catch(e){return falla('Este navegador no puede mostrar gráficos 3D. Prueba con otro.','No se puede abrir')}
  for(const k of['dragPan','scrollZoom','touchZoomRotate','doubleClickZoom','dragRotate','keyboard','boxZoom','touchPitch'])map[k].disable();map.setVerticalFieldOfView(FOV);
  map.on('data',e=>{if(e.sourceId==='pnoa'&&e.tile&&e.tile.state==='loaded')fotos++;if(fotos)$('carga').firstElementChild.style.width=cl(fotos*5,8,100)+'%'});map.on('error',e=>{err++;console.warn(e.error&&e.error.message)});
  setTimeout(()=>{if(!fotos)falla(navigator.onLine===false?'No hay conexión a internet. El juego la necesita para las fotos y las calles.':pro,navigator.onLine===false?'Sin conexión':'')},9000);
  map.on('click',e=>{if(!enMapa)return;const x=mx(e.lngLat.lng),y=my(e.lngLat.lat);let b=null,d=34*mpp(map.getZoom())/(C0*kos(p.y));for(const t of P){const q=Math.hypot(t.x-x,t.y-y)-Math.min(9,Math.log10(t.h+10)*2)*mpp(map.getZoom())/(C0*kos(p.y));if(q<d){d=q;b=t}}if(b)ficha(b)});
  map.once('style.load',()=>{document.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show');const c=map.getStyle().layers.find(l=>l.type==='symbol').id;map.addLayer(capa,c);map.addLayer(capaT);pintaVis();menu();$('tapa').style.opacity=0;requestAnimationFrame(cuadro)});
})();
//PRUEBA
