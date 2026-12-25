/* ===== Mapa real: foto aérea del IGN, relieve, calles y edificios ===== */
const $=i=>document.getElementById(i),TAU=Math.PI*2,C0=40075016.686;
const cl=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,uno=a=>a[Math.random()*a.length|0];
const dang=(a,b)=>{let d=(b-a)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return d};
const hash=n=>{const s=Math.sin(n*127.1+11.7)*43758.5453;return s-Math.floor(s)};
const mx=lo=>(lo+180)/360,my=la=>(1-Math.log(Math.tan(la*Math.PI/180)+1/Math.cos(la*Math.PI/180))/Math.PI)/2;
const ilo=x=>x*360-180,ila=y=>Math.atan(Math.sinh(Math.PI*(1-2*y)))*180/Math.PI,kos=y=>1/Math.cosh(Math.PI*(1-2*y));
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const PNOA='https://www.ign.es/wmts/pnoa-ma?service=WMTS&request=GetTile&version=1.0.0&layer=OI.OrthoimageCoverage&style=default&format=image/jpeg&TileMatrixSet=GoogleMapsCompatible&TileMatrix={z}&TileCol={x}&TileRow={y}';
const PROV=['Álava','Albacete','Alicante','Almería','Ávila','Badajoz','Baleares','Barcelona','Burgos','Cáceres','Cádiz','Castellón','Ciudad Real','Córdoba','A Coruña','Cuenca','Girona','Granada','Guadalajara','Gipuzkoa','Huelva','Huesca','Jaén','León','Lleida','La Rioja','Lugo','Madrid','Málaga','Murcia','Navarra','Ourense','Asturias','Palencia','Las Palmas','Pontevedra','Salamanca','Santa Cruz de Tenerife','Cantabria','Segovia','Sevilla','Soria','Tarragona','Teruel','Toledo','Valencia','Valladolid','Bizkaia','Zamora','Zaragoza','Ceuta','Melilla'];
const P=$('pueblos').textContent.trim().split('\n').map((l,i)=>{const[n,lo,la,h,p,c,q]=l.split('|');return{i,n,lo:+lo,la:+la,h:+h,p:+p,c:+c,q:+q,x:mx(+lo),y:my(+la),k:norm(n)}});
const ID={};for(const t of P)if(!ID[t.n]||ID[t.n].h<t.h)ID[t.n]=t;
const dist=(x1,y1,x2,y2)=>Math.hypot(x1-x2,y1-y2)*C0*kos((y1+y2)/2);
const REJ=new Map;for(const t of P){const k=(t.x*2000|0)+','+(t.y*2000|0);(REJ.get(k)||REJ.set(k,[]).get(k)).push(t)}
function cerca(x,y,r=1){let b=null,d=1e12;const a=x*2000|0,c=y*2000|0;for(let i=a-r;i<=a+r;i++)for(let j=c-r;j<=c+r;j++)for(const t of REJ.get(i+','+j)||[]){const e=dist(x,y,t.x,t.y);if(e<d){d=e;b=t}}return[b,d]}

/* ---------- lector de teselas vectoriales ---------- */
function mvt(buf,quiero){
  const u=new Uint8Array(buf),V=new DataView(buf),td=new TextDecoder,out={};let p=0;
  const vi=()=>{let r=0,s=1,b;do{b=u[p++];r+=(b&127)*s;s*=128}while(b>127);return r},salta=w=>{if(w===0)vi();else if(w===1)p+=8;else if(w===5)p+=4;else{const n=vi();p+=n}},str=n=>{const s=td.decode(u.subarray(p,p+n));p+=n;return s};
  while(p<u.length){const t=vi();if(t!==26){salta(t&7);continue}
    const fin=vi()+p,F=[],K=[],W=[];let nom='',ext=4096;
    while(p<fin){const g=vi(),f=g>>3;if(f===1)nom=str(vi());else if(f===2){const n=vi();F.push([p,p+n]);p+=n}else if(f===3)K.push(str(vi()));else if(f===4){const e=vi()+p;let v=null;while(p<e){const q=vi(),z=q>>3;if(z===1)v=str(vi());else if(z===2){v=V.getFloat32(p,true);p+=4}else if(z===3){v=V.getFloat64(p,true);p+=8}else if(z===6){const n=vi();v=n%2?-(n+1)/2:n/2}else if(z===7)v=!!vi();else v=vi()}W.push(v)}else if(f===5)ext=vi();else salta(g&7)}
    if(quiero.includes(nom)){out[nom]=F.map(([a,b])=>{p=a;const o={p:{},t:0,g:[]};while(p<b){const g=vi(),f=g>>3;if(f===2){const e=vi()+p;while(p<e){const k=vi();o.p[K[k]]=W[vi()]}}else if(f===3)o.t=vi();else if(f===4){const e=vi()+p;let x=0,y=0,r=null;while(p<e){const c=vi(),id=c&7;let n=c>>3;if(id===7)continue;while(n--){const a1=vi(),b1=vi();x+=a1%2?-(a1+1)/2:a1/2;y+=b1%2?-(b1+1)/2:b1/2;if(id===1)o.g.push(r=[]);r.push(x/ext,y/ext)}}}else salta(g&7)}return o})}
    p=fin}
  return out;
}
let urlV=null;const TC=new Map;
async function tesela(z,x,y){
  const k=z+'/'+x+'/'+y;if(TC.has(k))return TC.get(k);
  const pr=(async()=>{if(!urlV)urlV=fetch('https://tiles.openfreemap.org/planet').then(r=>r.json()).then(j=>j.tiles[0]);
    const r=await fetch((await urlV).replace('{z}',z).replace('{x}',x).replace('{y}',y));if(!r.ok)throw Error('tesela '+r.status);
    const T=mvt(await r.arrayBuffer(),z<14?['place']:['building','transportation','place']),n=2**z,o={ed:[],vi:[],lu:[]},ab=g=>{const a=new Float64Array(g.length);for(let i=0;i<g.length;i+=2){a[i]=(x+g[i])/n;a[i+1]=(y+g[i+1])/n}return a};
    for(const f of T.place||[])if(f.p.name)o.lu.push({n:f.p.name,c:f.p.class,x:(x+f.g[0][0])/n,y:(y+f.g[0][1])/n});
    for(const f of T.transportation||[]){const c=f.p.class;if(f.t!==2||!/^(motorway|trunk|primary|secondary|tertiary|minor|service)/.test(c)||/construction/.test(c)||f.p.brunnel==='tunnel')continue;const w=/motorway|trunk/.test(c)?3:/primary|secondary/.test(c)?2:/service/.test(c)?0:1,ow=!!f.p.oneway,a=f.p.ramp?6:/motorway/.test(c)?11:/trunk/.test(c)?(ow?10.5:9.5):/primary/.test(c)?8.5:/secondary/.test(c)?7.6:/tertiary/.test(c)?7:w?6:4.2;for(const g of f.g)o.vi.push({w,g:ab(g),a,ow,ra:!!f.p.ramp})}
    for(const f of T.building||[]){if(f.t!==3||f.p.hide_3d)continue;let u=null;for(const g of f.g){if(g.length<6)continue;let A=0;for(let i=0,j=g.length-2;i<g.length;j=i,i+=2)A+=g[j]*g[i+1]-g[i]*g[j+1];if(A>0){let cx=0,cy=0;for(let i=0;i<g.length;i+=2){cx+=g[i];cy+=g[i+1]}cx/=g.length/2;cy/=g.length/2;u=cx<0||cy<0||cx>=1||cy>=1?null:{r:ab(g),q:[],h:+f.p.render_height||5,m:+f.p.render_min_height||0,x:(x+cx)/n,y:(y+cy)/n};if(u)o.ed.push(u)}else if(u)u.q.push(ab(g))}}
    return o})();
  TC.set(k,pr);pr.catch(()=>setTimeout(()=>TC.delete(k),4000));if(TC.size>48)TC.delete(TC.keys().next().value);return pr}
// los municipios sin punto exacto se afinan con el nombre del pueblo en el mapa
async function afina(t){if(!t.q)return t;t.q=0;try{const n=4096,x=t.x*n|0,y=t.y*n|0,ks=t.n.split('/').map(norm);let b=null,d=9000;
  for(const[i,j]of[[0,0],[1,0],[-1,0],[0,1],[0,-1]]){const T=await tesela(12,x+i,y+j);for(const l of T.lu){const k=norm(l.n);if(!ks.some(q=>q===k||k.split(' ').length>1&&q.includes(k)))continue;const e=dist(t.x,t.y,l.x,l.y);if(e<d){d=e;b=l}}if(b)break}
  if(b){t.x=b.x;t.y=b.y;t.lo=ilo(b.x);t.la=ila(b.y)}}catch{}return t}

/* ---------- estilo del mapa ---------- */
const FT=['Noto Sans Bold'],nm=['coalesce',['get','name:es'],['get','name']];
const via=(id,f,w,o)=>({id,type:'line',source:'omt','source-layer':'transportation',filter:f,minzoom:7,maxzoom:15,layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#ffd98a','line-opacity':['interpolate',['linear'],['zoom'],7,o,13.4,o*.7,14.8,0],'line-width':['interpolate',['exponential',1.4],['zoom'],7,w,15,w*7]}});
// anchuras en metros: a partir de zoom 14 la línea crece con el mapa
const met=w=>['interpolate',['exponential',2],['zoom'],14,['/',w,3.607],24,['*',w,283.9]],cla=(...c)=>['match',['get','class'],c,true,false],UNI=['==',['get','oneway'],1],RAM=['==',['get','ramp'],1];
const ANC=['case',RAM,6,['match',['get','class'],'motorway',11,'trunk',['case',UNI,10.5,9.5],'primary',8.5,'secondary',7.6,'tertiary',7,'service',4.2,6]],SUP=['all',['!=',['get','brunnel'],'tunnel'],cla('motorway','trunk','primary','secondary','tertiary','minor','service')];
const calz=(id,f,p,mz=15)=>({id,type:'line',source:'omt','source-layer':'transportation',minzoom:mz,filter:f,layout:{'line-cap':p.d?'butt':'round','line-join':'round'},paint:Object.assign({'line-color':p.c,'line-width':met(p.w),'line-opacity':p.o??1},p.g?{'line-gap-width':met(p.g)}:{},p.d?{'line-dasharray':p.d}:{})});
const ESTILO={version:8,glyphs:'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  sources:{pnoa:{type:'raster',tiles:[PNOA],tileSize:256,minzoom:4,maxzoom:20,attribution:'Foto aérea: PNOA © <a href="https://www.ign.es" target="_blank">IGN</a> CC BY 4.0'},
    omt:{type:'vector',url:'https://tiles.openfreemap.org/planet'},
    dem:{type:'raster-dem',tiles:['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],tileSize:512,maxzoom:12,encoding:'terrarium',attribution:'<a href="https://mapterhorn.com/attribution" target="_blank">© Mapterhorn</a>'},
    ruta:{type:'geojson',tolerance:.05,data:{type:'FeatureCollection',features:[]}},todo:{type:'geojson',data:{type:'Feature',properties:{},geometry:{type:'Polygon',coordinates:[[[-19,27],[5,27],[5,45],[-19,45],[-19,27]]]}}},vis:{type:'geojson',data:{type:'FeatureCollection',features:[]}}},
  terrain:{source:'dem',exaggeration:1.05},
  sky:{'sky-color':'#3f8fd2','horizon-color':'#cfe4ef','fog-color':'#dbe6e8','fog-ground-blend':.72,'horizon-fog-blend':.6,'sky-horizon-blend':.75,'atmosphere-blend':0},
  layers:[{id:'fondo',type:'background',paint:{'background-color':'#86866c'}},{id:'foto',type:'raster',source:'pnoa',paint:{'raster-fade-duration':180,'raster-saturation':.12,'raster-contrast':.08}},
    via('v1',['match',['get','class'],['primary','secondary'],true,false],.35,.55),via('v2',['match',['get','class'],['motorway','trunk'],true,false],.9,.8),
    calz('asf0',['all',SUP,cla('minor','service','tertiary')],{c:'#62656a',w:ANC,o:.66}),calz('arc',['all',SUP,cla('motorway','trunk','primary','secondary')],{c:'#8d8a80',w:['+',ANC,1.6],o:.75}),calz('asf1',['all',SUP,cla('motorway','trunk','primary','secondary')],{c:'#515459',w:ANC,o:.9}),
    calz('bor',['all',SUP,cla('motorway','trunk','primary','secondary')],{c:'#f3f1e8',w:.18,g:['-',ANC,1.1],o:.92},16),calz('dis2',['all',SUP,UNI,['!',RAM],cla('motorway','trunk')],{c:'#f3f1e8',w:.17,d:[28,52],o:.95},16),calz('dis1',['all',SUP,['!',UNI],cla('trunk','primary','secondary','tertiary')],{c:'#f3f1e8',w:.15,d:[20,34],o:.9},16),
    {id:'rb',type:'line',source:'ruta',maxzoom:16.5,layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#0a3f86','line-width':['interpolate',['exponential',1.5],['zoom'],8,6,14,11,19,22],'line-opacity':.9}},
    {id:'ra',type:'line',source:'ruta',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#2f8bff','line-width':['interpolate',['exponential',2],['zoom'],8,3.6,14,7,17.5,6,24,215],'line-opacity':['interpolate',['linear'],['zoom'],16,1,18,.85]}},
    {id:'vis',type:'circle',source:'vis',maxzoom:12,paint:{'circle-radius':['interpolate',['linear'],['zoom'],5,2.4,11,6],'circle-color':'#ffcf1f','circle-stroke-color':'#14202b','circle-stroke-width':1.2,'circle-pitch-alignment':'map'}},
    {id:'ref',type:'symbol',source:'omt','source-layer':'transportation_name',minzoom:8,filter:['all',['has','ref'],['match',['get','class'],['motorway','trunk','primary'],true,false]],layout:{'text-field':['get','ref'],'text-font':FT,'text-size':14,'symbol-placement':'line','symbol-spacing':420,'text-rotation-alignment':'viewport','text-pitch-alignment':'viewport'},paint:{'text-color':'#fff','text-halo-color':'#0b56a8','text-halo-width':5}},
    {id:'calle',type:'symbol',source:'omt','source-layer':'transportation_name',minzoom:15.6,maxzoom:24,filter:['has','name'],layout:{'text-field':nm,'text-font':FT,'text-size':13,'symbol-placement':'line','symbol-spacing':260},paint:{'text-color':'#fff','text-halo-color':'#14202b','text-halo-width':1.6}},
    {id:'aldea',type:'symbol',source:'omt','source-layer':'place',minzoom:11.5,filter:['match',['get','class'],['hamlet','suburb','quarter','neighbourhood','isolated_dwelling'],true,false],layout:{'text-field':nm,'text-font':FT,'text-size':13,'text-max-width':8,'text-padding':12},paint:{'text-color':'#fff','text-halo-color':'#14202bcc','text-halo-width':1.5}},
    {id:'pueblo',type:'symbol',source:'omt','source-layer':'place',minzoom:7,filter:['all',['has','name'],['match',['get','class'],['town','village','city'],true,false],['match',['coalesce',['get','iso_a2'],''],['PT','FR','MA','DZ'],false,true]],layout:{'text-field':nm,'text-font':FT,'text-size':['interpolate',['linear'],['zoom'],7,['match',['get','class'],'city',15,'town',12,11],14,['match',['get','class'],'city',25,'town',20,16]],'text-max-width':9,'text-padding':6,'symbol-sort-key':['coalesce',['get','rank'],20]},paint:{'text-color':'#fff','text-halo-color':'#0c2036','text-halo-width':2}}]};

/* ---------- edificios y árboles en 3D sobre la foto ---------- */
let map,es3,cam3,rd3,ori={x:0,y:0,s:1};         // origen flotante en metros locales
const TR=new Map,cT=64;let mFach,mBajo,mArb,gArb,mTron,gTron,mBio,mFar,gFar,mLuz,gLuz,gApa=null;
const NZ=16,NN=65536;
// tras un salto el relieve tarda un momento en llegar: mientras, vale la última altura buena
let altU=0;const alt=(x,y)=>{try{const e=map.queryTerrainElevation([ilo(x),ila(y)]);if(e!=null&&isFinite(e))return altU=e}catch{}return altU};
function fachadas(){
  const lz=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]},tex=c=>{const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t};
  // cuatro vanos por cuatro plantas
  const[c,g]=lz(512,512);g.fillStyle='#f1ece3';g.fillRect(0,0,512,512);for(let i=0;i<2600;i++){g.fillStyle=`rgba(${Math.random()<.5?'0,0,0':'255,255,255'},.03)`;g.fillRect(Math.random()*512,Math.random()*512,3,3)}
  for(let f=0;f<4;f++){g.fillStyle='rgba(60,48,40,.16)';g.fillRect(0,f*128,512,5);for(let k=0;k<4;k++){const x=k*128+34,y=f*128+26,b=(f+k)%2===0,h=b?92:70;g.fillStyle='#cfc6b8';g.fillRect(x-6,y-6,72,h+10);const l=g.createLinearGradient(x,y,x+60,y+h);l.addColorStop(0,'#5d7486');l.addColorStop(.5,'#34454f');l.addColorStop(1,'#4b616e');g.fillStyle=l;g.fillRect(x,y,60,h);if((f*3+k)%3===0){g.fillStyle='#d9d2c4';g.fillRect(x,y,60,h*.55);g.fillStyle='rgba(0,0,0,.13)';for(let q=4;q<h*.55;q+=6)g.fillRect(x,y+q,60,2)}g.fillStyle='#ece6da';g.fillRect(x+28,y,4,h);
    if(b){g.fillStyle='rgba(30,24,22,.35)';g.fillRect(x-16,y+h+2,92,9);g.fillStyle='#4a4644';g.fillRect(x-14,y+h-26,88,3);for(let q=0;q<13;q++)g.fillRect(x-13+q*7,y+h-26,2,28)}}}
  const[d,e]=lz(512,128);e.fillStyle='#d8d0c4';e.fillRect(0,0,512,128);['#6f3b30','#2f4a5c','#8d6a3a','#3c5a44'].forEach((k,i)=>{const x=i*128;e.fillStyle=k;e.fillRect(x+10,14,108,22);const l=e.createLinearGradient(0,38,0,120);l.addColorStop(0,'#8ea3ad');l.addColorStop(1,'#33424b');e.fillStyle=l;e.fillRect(x+12,38,i%2?66:104,84);if(i%2){e.fillStyle='#4e3a2c';e.fillRect(x+86,38,30,90)}e.fillStyle='rgba(255,255,255,.5)';e.fillRect(x+22,20,60,5)});
  mFach=new THREE.MeshLambertMaterial({map:tex(c),vertexColors:true,side:THREE.DoubleSide});mBajo=new THREE.MeshLambertMaterial({map:tex(d),side:THREE.DoubleSide});
  gArb=new THREE.IcosahedronGeometry(1,1);const a=gArb.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),z=a.getZ(i),k=.82+.3*hash(Math.round(x*50)+Math.round(y*50)*3.1+Math.round(z*50)*7.7);a.setXYZ(i,x*k,y*k*1.12,z*k)}{const n=gArb.attributes.normal;for(let i=0;i<a.count;i++){const l=Math.hypot(a.getX(i),a.getY(i),a.getZ(i));n.setXYZ(i,a.getX(i)/l,a.getY(i)/l,a.getZ(i)/l)}}{const[h,q]=lz(128,128);q.fillStyle='#d4d4d4';q.fillRect(0,0,128,128);for(let i=0;i<900;i++){const v=120+Math.random()*135|0;q.fillStyle=`rgb(${v},${v},${v*.92|0})`;q.beginPath();q.ellipse(Math.random()*128,Math.random()*128,2+Math.random()*4,1.5+Math.random()*2,Math.random()*3,0,TAU);q.fill()}const t=tex(h);t.repeat.set(3,3);mArb=new THREE.MeshLambertMaterial({map:t})}
  mTron=new THREE.MeshLambertMaterial({color:'#6b5341'});gTron=new THREE.CylinderGeometry(.13,.2,1,6);gTron.translate(0,.5,0);
  mBio=new THREE.MeshLambertMaterial({color:'#c9ced1',side:THREE.DoubleSide});mFar=new THREE.MeshLambertMaterial({color:'#5a6168'});mLuz=new THREE.MeshBasicMaterial({color:'#f4f1df'});
  {const p=new THREE.CylinderGeometry(.06,.1,6.4,6);p.translate(0,3.2,0);const b=new THREE.BoxGeometry(1.7,.07,.07);b.translate(.8,6.35,0);gFar=[p,b];gLuz=new THREE.BoxGeometry(.6,.1,.24);gLuz.translate(1.45,6.3,0)}

}
const MUR=['#f3e6cf','#e8cfa8','#dcb98f','#f7f1e6','#cf9f7c','#e9ddcb','#c98d6b','#efe0c0','#ddd8cf'].map(c=>new THREE.Color(c));
const img=u=>new Promise((s,n)=>{const i=new Image;i.crossOrigin='anonymous';i.onload=()=>s(i);i.onerror=n;i.src=u});
async function trozo(a,b){
  const k=a+'/'+b,t={a,b,g:new THREE.Group,ed:[],ok:false,cr:0,b0:0};TR.set(k,t);
  try{
    const cv=document.createElement('canvas');cv.width=cv.height=1024;const g=cv.getContext('2d',{willReadFrequently:true});g.fillStyle='#a8a294';g.fillRect(0,0,1024,1024);let bien=0;
    const[T]=await Promise.all([tesela(14,a>>2,b>>2),...Array.from({length:16},(_,i)=>img(PNOA.replace('{z}',18).replace('{x}',a*4+i%4).replace('{y}',b*4+(i>>2))).then(m=>{g.drawImage(m,(i%4)*256,(i>>2)*256);bien++}).catch(()=>{}))]);
    if(TR.get(k)!==t)return;
    const x0=a/NN,y0=b/NN,L=C0*kos((b+.5)/NN)/NN,al=[];for(let j=0;j<=8;j++)for(let i=0;i<=8;i++)al.push(alt(x0+i/8/NN,y0+j/8/NN));t.b0=al[40];t.al=al;
    const hh=(u,v)=>{u=cl(u,0,.999)*8;v=cl(v,0,.999)*8;const i=u|0,j=v|0,f=u-i,h=v-j;return(al[j*9+i]*(1-f)+al[j*9+i+1]*f)*(1-h)+(al[j*9+9+i]*(1-f)+al[j*9+10+i]*f)*h-t.b0};
    // paredes, bajos comerciales y azoteas con su foto
    const W={p:[],u:[],c:[]},B={p:[],u:[]},R={p:[],u:[]},q4=(o,A,D,y1,y2,u1,u2,v1,v2,c)=>{o.p.push(A[0],y1,A[1],D[0],y1,D[1],D[0],y2,D[1],A[0],y1,A[1],D[0],y2,D[1],A[0],y2,A[1]);o.u.push(u1,v1,u2,v1,u2,v2,u1,v1,u2,v2,u1,v2);if(c)for(let i=0;i<6;i++)o.c.push(c.r,c.g,c.b)};
    for(const e of T.ed){if((e.x*NN|0)!==a||(e.y*NN|0)!==b)continue;const s=hash(e.x*1e7+e.y*3e6),h=e.h<=5?4.2+s*2.6:e.h,G=hh((e.x-x0)*NN,(e.y-y0)*NN),c=MUR[s*MUR.length|0].clone().multiplyScalar(.9+hash(s*99)*.16);
      const lo=r=>{const o=[];for(let i=0;i<r.length;i+=2)o.push([(r[i]-x0)*NN*L,(r[i+1]-y0)*NN*L]);const f=o[0],z=o[o.length-1];if(o.length>3&&Math.abs(f[0]-z[0])+Math.abs(f[1]-z[1])<.05)o.pop();return o},O=lo(e.r),Q=e.q.map(lo);if(O.length<3)continue;t.ed.push(O);
      const pl=Math.max(1,Math.round(h/3.1)),bj=h>8.5&&s<.72&&!e.m?3.6:0,y0_=G+(e.m||0),yt=G+h;
      for(const r of[O,...Q]){let d=0;for(let i=0;i<r.length;i++){const A=r[i],D=r[(i+1)%r.length],l=Math.hypot(A[0]-D[0],A[1]-D[1]),n=Math.max(1,Math.round(l/3.4)),u1=Math.floor(d*4)/4;if(!e.m)q4(W,A,D,y0_-7,y0_+.05,0,.02,.985,.99,c);if(bj)q4(B,A,D,y0_,y0_+bj,u1,u1+n/4,0,1);if(l<1.4)q4(W,A,D,y0_+bj,yt,0,.02,.985,.99,c);else q4(W,A,D,y0_+bj,yt,u1,u1+n/4,0,Math.max(1,pl-(bj?1:0))/4,c);d=(d+n/4)%1}}
      const V=O.map(p=>new THREE.Vector2(p[0],p[1])),H=Q.map(r=>r.map(p=>new THREE.Vector2(p[0],p[1]))),al2=V.concat(...H);let F=[];try{F=THREE.ShapeUtils.triangulateShape(V,H)}catch{}
      for(const f of F)for(const i of f){R.p.push(al2[i].x,yt,al2[i].y);R.u.push(al2[i].x/L,1-al2[i].y/L)}}
    const mk=(o,m)=>{if(!o.p.length)return;const f=new THREE.BufferGeometry;f.setAttribute('position',new THREE.Float32BufferAttribute(o.p,3));f.setAttribute('uv',new THREE.Float32BufferAttribute(o.u,2));if(o.c)f.setAttribute('color',new THREE.Float32BufferAttribute(o.c,3));f.computeVertexNormals();const e=new THREE.Mesh(f,m);t.g.add(e)};
    const ft=new THREE.CanvasTexture(cv);ft.anisotropy=2;t.tx=ft;t.mt=new THREE.MeshBasicMaterial({map:ft,side:THREE.DoubleSide});
    mk(W,mFach);mk(B,mBajo);mk(R,t.mt);
    // árboles donde la foto es verde oscuro, nunca sobre la calzada
    const sg=tramosDe(T,x0,y0,L),asf=(x,y)=>sg.some(s=>{const dx=s[2]-s[0],dy=s[3]-s[1],u=cl(((x-s[0])*dx+(y-s[1])*dy)/(dx*dx+dy*dy||1),0,1);return Math.hypot(s[0]+dx*u-x,s[1]+dy*u-y)<s[4].a/2+1.3});
    if(bien>8){let D=null;try{D=g.getImageData(0,0,1024,1024).data}catch{}if(D){const A=[],en=(x,y)=>t.ed.some(o=>{let r=false;for(let i=0,j=o.length-1;i<o.length;j=i++)if((o[i][1]>y)!==(o[j][1]>y)&&x<(o[j][0]-o[i][0])*(y-o[i][1])/(o[j][1]-o[i][1])+o[i][0])r=!r;return r});
      for(let n=0;n<2600&&A.length<230;n++){const u=8+hash(n*1.7+a)*1008|0,v=8+hash(n*2.9+b)*1008|0;let r=0,G=0,c=0;for(const[i,j]of[[0,0],[5,0],[-5,0],[0,5],[0,-5]]){const q=((v+j)*1024+u+i)*4;r+=D[q];G+=D[q+1];c+=D[q+2]}r/=5;G/=5;c/=5;if(!(G>r*1.04&&G>c*1.12&&r+G+c<330&&r+G+c>70))continue;const x=u/1024*L,y=v/1024*L;if(A.some(o=>Math.abs(o[0]-x)<4&&Math.abs(o[1]-y)<4)||asf(x,y)||en(x,y))continue;A.push([x,y,hh(u/1024,v/1024),r,G,c,hash(n)])}
      if(A.length){const m=new THREE.InstancedMesh(gArb,mArb,A.length),q=new THREE.Matrix4,co=new THREE.Color;const tk=new THREE.InstancedMesh(gTron,mTron,A.length);tk.frustumCulled=false;t.g.add(tk);A.forEach((o,i)=>{const s=1.7+o[6]*1.5,b=1.5+o[6]*.8;q.makeScale(1+s*.25,b+s*.6,1+s*.25);q.setPosition(o[0],o[2]-.3,o[1]);tk.setMatrixAt(i,q);q.makeRotationY(o[6]*6);q.scale(new THREE.Vector3(s,s*1.1,s));q.setPosition(o[0],o[2]+b+s*.95,o[1]);m.setMatrixAt(i,q);m.setColorAt(i,co.setRGB(Math.min(1,o[3]/255*1.35),Math.min(1,o[4]/255*1.45),Math.min(1,o[5]/255*1.2)))});m.frustumCulled=false;t.g.add(m)}}}
    mobiliario(t,sg,x0,y0,L);
    t.L=L;t.ok=true;t.g.scale.y=.02;es3.add(t.g);coloca3(t);
  }catch(e){if(TR.get(k)===t)setTimeout(()=>{if(TR.get(k)===t&&!t.ok)TR.delete(k)},5000)}
}
const COLA=['#b9242c','#2c5f9e','#e6e8ea','#2e3439','#8b959c','#d9dbd8','#5b6f52','#f2f2ef'];
function tramosDe(T,x0,y0,L){
  const seg=[],k=NN*L;for(const v of T.vi){const g=v.g;for(let i=0;i<g.length-2;i+=2){const x1=(g[i]-x0)*k,y1=(g[i+1]-y0)*k,x2=(g[i+2]-x0)*k,y2=(g[i+3]-y0)*k;if(Math.max(x1,x2)<-20||Math.min(x1,x2)>L+20||Math.max(y1,y2)<-20||Math.min(y1,y2)>L+20)continue;seg.push([x1,y1,x2,y2,v])}}return seg}
function mobiliario(t,seg,x0,y0,L){
  const k=NN*L,cer=(x,y,m,no)=>seg.some(s=>{if(s[4]===no)return false;const dx=s[2]-s[0],dy=s[3]-s[1],u=cl(((x-s[0])*dx+(y-s[1])*dy)/(dx*dx+dy*dy||1),0,1);return Math.hypot(s[0]+dx*u-x,s[1]+dy*u-y)<s[4].a/2+m}),den=(x,y)=>t.ed.some(o=>{let r=false;for(let i=0,j=o.length-1;i<o.length;j=i++)if((o[i][1]>y)!==(o[j][1]>y)&&x<(o[j][0]-o[i][0])*(y-o[i][1])/(o[j][1]-o[i][1])+o[i][0])r=!r;return r}),h=(x,y)=>alt(x0+x/k,y0+y/k)-t.b0;
  const B=[],F=[],C=[],urb=t.ed.length>24;let n=0;
  for(const[x1,y1,x2,y2,v]of seg){const dx=x2-x1,dy=y2-y1,l=Math.hypot(dx,dy);if(l<1)continue;const ux=dx/l,uy=dy/l,en=(x,y)=>x>=0&&y>=0&&x<L&&y<L;
    if(v.w===3&&!v.ra){const m=Math.max(1,Math.round(l/12));for(const s of[-1,1]){const o=(v.a/2+.7)*s;for(let i=0;i<m;i++){const a=l*i/m,b=l*(i+1)/m,ax=x1+ux*a-uy*o,ay=y1+uy*a+ux*o,bx=x1+ux*b-uy*o,by=y1+uy*b+ux*o;if(!en(ax,ay)||cer(ax,ay,1,v)||cer(bx,by,1,v)||B.length>26000)continue;const ha=h(ax,ay),hb=h(bx,by);B.push(ax,ha+.42,ay,bx,hb+.42,by,bx,hb+.76,by,ax,ha+.42,ay,bx,hb+.76,by,ax,ha+.76,ay);for(let j=0;j<3;j++){const u=j/3,px=ax+(bx-ax)*u,py=ay+(by-ay)*u,H=ha+(hb-ha)*u;B.push(px,H-.2,py,px+ux*.14,H-.2,py+uy*.14,px+ux*.14,H+.6,py+uy*.14,px,H-.2,py,px+ux*.14,H+.6,py+uy*.14,px,H+.6,py)}}}}
    else if(urb&&v.w>0)for(let a=6;a<l-6;a+=7){const s=(n&1)?1:-1,X=x1+ux*a,Y=y1+uy*a,r=hash(X*3.1+Y*7.7),far=n++%4===0,o=(v.a/2+(far?1.2:1.05))*s,px=X-uy*o,py=Y+ux*o;if(!en(px,py)||cer(px,py,far?.3:.75,v)||den(px,py))continue;if(far)F.push([px,py,h(px,py),Math.atan2(uy*-s,ux*-s)+Math.PI/2*1]);else if(r<.42&&v.w<3&&C.length<70&&!den(px+ux*2.2,py+uy*2.2)&&!den(px-ux*2.2,py-uy*2.2)&&!cer(px+ux*4,py+uy*4,.7,v)&&!cer(px-ux*4,py-uy*4,.7,v))C.push([px,py,h(px,py),Math.atan2(ux*s,uy*s),r])}}
  if(B.length){const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(B,3));g.computeVertexNormals();t.g.add(new THREE.Mesh(g,mBio))}
  const q=new THREE.Matrix4,co=new THREE.Color,ins=(g,m,A,f)=>{if(!A.length)return;const e=new THREE.InstancedMesh(g,m,A.length);A.forEach((o,i)=>{f(o,i,e)});e.frustumCulled=false;t.g.add(e)},pf=(o,i,e)=>{q.makeRotationY(o[3]);q.setPosition(o[0],o[2]-.05,o[1]);e.setMatrixAt(i,q)};
  // la farola mira a la calzada
  for(const o of F){let b=1e9,a=0;for(const s of seg){const dx=s[2]-s[0],dy=s[3]-s[1],u=cl(((o[0]-s[0])*dx+(o[1]-s[1])*dy)/(dx*dx+dy*dy||1),0,1),X=s[0]+dx*u-o[0],Y=s[1]+dy*u-o[1],d=Math.hypot(X,Y);if(d<b){b=d;a=Math.atan2(-Y,X)}}o[3]=a}
  for(const g of gFar)ins(g,mFar,F,pf);ins(gLuz,mLuz,F,pf);
  if(!gApa)gApa=geoCoche(12,12,8);ins(gApa.g,mApa(),C,(o,i,e)=>{pf(o,i,e);e.setColorAt(i,co.set(COLA[o[4]*99.7*COLA.length%COLA.length|0]))});ins(gApa.cr,MM.vid,C,pf);ins(gApa.te,mApa(),C,(o,i,e)=>{pf(o,i,e);e.setColorAt(i,co.set(COLA[o[4]*99.7*COLA.length%COLA.length|0]))});ins(gApa.ru,MM.gom,C,pf);
  t.ap=C;
}
let mAp=null;const mApa=()=>mAp||(mAp=new THREE.MeshLambertMaterial({side:THREE.DoubleSide}));
const COMP=()=>new Set([gArb,gTron,gLuz,...(gFar||[]),...(gApa?[gApa.g,gApa.cr,gApa.te,gApa.ru]:[])]);
const coloca3=t=>{if(!t.ok)return;t.g.position.set((t.a/NN-ori.x)*C0*kos(ori.y),t.b0,(t.b/NN-ori.y)*C0*kos(ori.y));const k=kos(ori.y)/kos((t.b+.5)/NN);t.g.scale.x=t.g.scale.z=k};
function quita(k,t){TR.delete(k);if(t.ok){es3.remove(t.g);t.g.traverse(o=>{if(o.geometry&&!COMP().has(o.geometry))o.geometry.dispose()});t.tx.dispose();t.mt.dispose()}}
let tDem=0;function trozos(x,y,v){
  const fx=x*NN,fy=y*NN,R=innerWidth<700?1.7:2.1,ver=true;
  for(const[k,t]of TR)if(Math.hypot(t.a+.5-fx,t.b+.5-fy)>R+1.3)quita(k,t);
  // sin relieve cargado no se levantan edificios: saldrían a otra altura
  const lis=map.isSourceLoaded('dem');if(lis)tDem=0;else if(!tDem)tDem=performance.now();if(!lis&&performance.now()-tDem<6000)return;
  const L=[];for(let i=Math.floor(fx-R);i<=fx+R;i++)for(let j=Math.floor(fy-R);j<=fy+R;j++){const d=Math.hypot(i+.5-fx,j+.5-fy);if(d<R&&!TR.has(i+'/'+j))L.push([d,i,j])}
  L.sort((a,b)=>a[0]-b[0]);let act=0;for(const t of TR.values())if(!t.ok)act++;for(const q of L){if(act++>=3)break;trozo(q[1],q[2])}
}
// ¿hay un edificio en este punto?
function edificio(x,y){const t=TR.get((x*NN|0)+'/'+(y*NN|0));if(!t||!t.ok)return false;const X=(x*NN-t.a)*t.L,Y=(y*NN-t.b)*t.L;return t.ed.some(o=>{let r=false;for(let i=0,j=o.length-1;i<o.length;j=i++)if((o[i][1]>Y)!==(o[j][1]>Y)&&X<(o[j][0]-o[i][0])*(Y-o[i][1])/(o[j][1]-o[i][1])+o[i][0])r=!r;return r})}
