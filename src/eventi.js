
// ===== EVENTI NEL SALONE =====
// Video di eventi reali (figure scontornate, nuvola di punti 2D) collocati nello spazio del Salone, come filtro.
// Dati: data/eventi_salone.json (coordinate della scansione del salone) · video: data/eventi/ (colore sopra, alfa sotto)
// e data/eventi/originali/. Si accende con "Eventi" nella barra.
(function(){
const EV={g:null,list:[],on:false,raf:0,loading:null,cur:null,focus:null,idx:-1,tw:null,dim:0,dimV:0,fov0:null};
window.__walkFree=()=>!!(EV.tw||EV.focus||EV.backTo!=null);   // voli e inquadrature degli eventi: posizione decisa qui, il controllo dei muri (walkGuard) si riprende dopo
// distanze in metri: prima la cornice rossa, poi le particelle, sempre più nitide avvicinandosi
const EV_CORN_VIA=9,EV_CORN_PIENA=6.5;   // la cornice comincia ad apparire / è piena
const EV_LONTANO=6,EV_PIENO=2.5;      // le particelle cominciano ad apparire / sono piene
const EV_CLIC=EV_LONTANO;
const EV_ALTO=0.4;   // eventi sulla balconata: dalla sala sono lontani e in alto, quindi si vedono già da 2,5 volte più lontano               // da qui in poi si può cliccare dentro (più lontano il clic fa camminare)
const EV_PASSI=2.5;                     // entrati nella stanza, cornici e contenuti aspettano due clic per muoversi, o questi metri con tasti e rotella
const EV_VIA=3,EV_VIA_PASSI=4.5,EV_VIA_T=2.5; // usciti da un evento continua a vedersi e sentirsi; si lascia dopo questi metri di distanza in più, o di cammino, o secondi fuori dall'inquadratura
const EV_CORNICE=1;
const EV_DIRADA=false;   // true = da lontano si tolgono punti a caso (com'era); i video nuovi sono già radi
const EV_FONDO=0;   // fondo scuro dietro le figure a punti: 0 = niente (le figure restano solo punti), 1 = come prima
const EV_GUARDO=1.55,EV_GUARDO_VIA=1.95;   // camminando: evento "che si sta guardando" entro questa distanza (in DF) e inquadrato; oltre la seconda non più. Le sue righe compaiono nella barra senza cliccarlo
// "Mostra eventi": si vedono tutti, cornici e contenuti; più sono lontani più sono trasparenti, fino a un minimo
const EV_TUTTI_VIA=13,EV_TUTTI_PIENO=3,EV_TUTTI_MIN=0.5,EV_TUTTI_CORN=0.45; // metri: oltre il primo valore opacità minima, entro il secondo piena; minimo di particelle e cornici
const evTuttiOp=(d,min)=>min+(1-min)*evLiscio(EV_TUTTI_VIA,EV_TUTTI_PIENO,d);
const evLiscio=(a,b,d)=>{const t=Math.max(0,Math.min(1,(a-d)/(a-b)));return t*t*(3-2*t);};
// ogni contenuto ha un punto da cui si guarda bene (DF: cornice al 72% dello schermo): più è grande, più ci si sta lontani.
// Più vicino di così non si vede niente: i passi col mouse si fermano lì davanti oppure vanno oltre (evPasso), e chi ci entra con tasti o rotella lo vede dissolversi (evVicino)
const EV_DAVANTI=0.8,EV_OLTRE=0.9;      // zona in cui non ci si ferma: da DF×0,8 davanti a 0,9 m dietro
const evDF=x=>{const vt=Math.tan(36*Math.PI/180);return Math.max(x.rect.H/2/vt,x.rect.W/2/(vt*camera.aspect))/0.72;};
const evLoc=(x,X,Y)=>{const m=x.hit.matrixWorld.elements,a=X-m[12],b=Y-m[13];return[a*m[0]+b*m[1],a*m[8]+b*m[9]];};   // [di lato, davanti] rispetto al riquadro, in metri
const evVicino=x=>{if(Math.abs(x.l)>x.rect.W/2+0.5)return 1;const F=x.df*EV_DAVANTI;return x.s>0?evLiscio(F*0.45,F*0.8,x.s):evLiscio(0.3,EV_OLTRE,-x.s);};
window.evPasso=(hx,hy,t)=>{             // passo col mouse nella direzione (hx,hy), lungo t: restituisce la lunghezza giusta
  EV.clic=(EV.clic||0)+1;if(!EV.on||EV.focus||!EV.g||!EV.g.parent)return t;
  EV.g.updateMatrixWorld(true);const Z=[];
  for(const x of window.evArc?(EV.solo?[EV.solo]:[]):EV.list){
    const o=evLoc(x,walk.pos.x,walk.pos.y),e=evLoc(x,walk.pos.x+hx,walk.pos.y+hy),w=x.rect.W/2+0.3;let a=-1e9,b=1e9;
    for(const[p,d,m,M]of[[o[0],e[0]-o[0],-w,w],[o[1],e[1]-o[1],-EV_OLTRE,evDF(x)*EV_DAVANTI]]){
      if(Math.abs(d)<1e-5){if(p<m||p>M)b=-1e9;continue;}const u=(m-p)/d,v=(M-p)/d;a=Math.max(a,Math.min(u,v));b=Math.min(b,Math.max(u,v));}
    if(a<b&&b>0)Z.push([a,b]);}
  let lo=t,hi=t;for(let i=0;i<Z.length;i++)for(const[a,b]of Z){if(a<lo&&b>=lo)lo=a;if(b>hi&&a<=hi)hi=b;}
  if(lo===t&&hi===t)return t;
  const libero=d=>{const q={x:walk.pos.x,y:walk.pos.y},n=Math.ceil(d/0.15);for(let i=0;i<n;i++){q.x+=hx*d/n;q.y+=hy*d/n;collide(q);}return Math.hypot(walk.pos.x+hx*d-q.x,walk.pos.y+hy*d-q.y)<0.4;};   // ci si arriva davvero, senza muri in mezzo
  const pre=lo>0.6?lo-0.02:null,post=hi+0.05<t+3?hi+0.05:null;
  for(const d of pre!=null&&(post==null||t-pre<post-t)?[pre,post]:[post,pre])if(d!=null&&libero(d))return d;
  return pre!=null?pre:t;
};
const evPtsOp=d=>evLiscio(EV_LONTANO,EV_PIENO,d);      // opacità delle particelle in base alla distanza
const evFrOp=d=>evLiscio(EV_CORN_VIA,EV_CORN_PIENA,d); // opacità della cornice
// ---- video: scaricati interi (blob), così si può saltare a qualsiasi secondo anche con i server senza Range ----
const evSrc=(v,u)=>{if(v._u)return;v._u=u;fetch(u).then(r=>{if(!r.ok)throw 0;return r.blob();}).then(b=>{v.src=URL.createObjectURL(b);}).catch(()=>{v.src=u;});};
// originali: UN solo elemento video per evento, usato nello spazio, a tutto schermo e in archivio. È lui a dare tempo e audio a tutto:
// passando da una vista all'altra non si ferma mai. Sta sempre nel documento (toglierlo lo metterebbe in pausa).
const EVV={},evBox=document.createElement('div');evBox.hidden=true;document.body.appendChild(evBox);
window.evVideo=u=>{let v=EVV[u];if(v)return v;
  v=EVV[u]=document.createElement('video');v.loop=true;v.playsInline=true;v.setAttribute('playsinline','');v.preload='auto';v.volume=0;evBox.appendChild(v);evSrc(v,u);return v;};
window.evVideoVia=v=>{v._view=false;evBox.appendChild(v);};
const evPlay=v=>{if(v._st)return;v._st=true;v.play().catch(()=>{v.muted=true;return v.play();}).catch(()=>{}).then(()=>{v._st=false;});};
// audio: si sente solo da molto vicino (o davanti all'evento, o guardando l'originale) e ne suona sempre UNO solo:
// quello nuovo aspetta che il precedente, o la voce di un'intro, sia sfumato del tutto
const EV_AUD_VIA=1.5,EV_AUD_PIENO=1.05; // l'audio comincia a sentirsi / è pieno, in rapporto al punto da cui si guarda bene (DF)
const EV_AUD_VISTA=0.1;                 // il riquadro deve occupare almeno questa parte dello schermo, altrimenti non si sente
const EV_AUD_IN=1.8,EV_AUD_OUT=1.2;     // secondi di dissolvenza in entrata / in uscita
const evUdibile=v=>!v.paused&&!v.muted&&v.volume>0;
window.evSuona=()=>Object.values(EVV).some(evUdibile);
['pointerdown','keydown'].forEach(t=>addEventListener(t,()=>{for(const u in EVV)EVV[u].muted=false;},true));   // prima di un gesto il browser lascia partire solo video muti
function evScelto(){ // il video che deve suonare adesso (uno o nessuno)
  if(window.pgOpen||window.evMuto)return null;   // Partecipa / Chi siamo, o volo dall'archivio verso l'originale
  const w=Object.values(EVV).find(v=>v._view);
  if(w)return {v:w,lv:1,si:true};
  if(EV.on&&EV.focus)return {v:evVoce(EV.focus),lv:1,si:true};
  if(!EV.on||(window.archOpen&&!window.archSp)||roomIntroOn||guideOpen||!$('home').classList.contains('out'))return null;
  if(EV.sel&&!window.evArc){EV.aud=EV.sel;return {v:evVoce(EV.sel),lv:evTieni(EV.sel)*(EV.esc&&EV.esc.t>0?0.35:1)};}   // appena usciti da un evento: continua, e sfuma allontanandosi
  if(!EV.vist)return null;
  let b=null,bd=1e9;   // camminando: il più vicino; si cambia solo se un altro è più vicino di almeno mezzo metro
  for(const x of EV.list){if(window.archOpen&&x!==EV.solo)continue;const d=x.d-(x===EV.aud?0.5:0);if(x.d<x.df*EV_AUD_VIA&&evVicino(x)>0.3&&d<bd&&evVista(x)>(x===EV.aud?0.03:EV_AUD_VISTA)){bd=d;b=x;}}
  EV.aud=b;return b&&{v:evVoce(b),lv:evLiscio(EV_AUD_VIA,EV_AUD_PIENO,b.d/b.df)};
}
const evVoce=x=>evFrame(x).v;
// quanto del riquadro è inquadrato: raggi sparsi sullo schermo che lo toccano (0-1 dello schermo)
const _viR=new THREE.Raycaster(),_viM=new THREE.Vector2();
function evVista(x){let n=0;x.hit.updateWorldMatrix(true,false);for(let i=0;i<9;i++)for(let j=0;j<5;j++){_viM.set((i+0.5)/4.5-1,(j+0.5)/2.5-1);_viR.setFromCamera(_viM,camera);if(_viR.intersectObject(x.hit,false).length)n++;}return n/45;}
function evAudio(dt){ // a ogni fotogramma: chi suona, a che volume, e le particelle al passo con l'originale
  const c=evScelto();
  if(c&&c.si&&roomIntroOn&&window.roomIntroHide)window.roomIntroHide();   // ha scelto un contenuto: la voce della stanza lascia il posto
  const voci=vociOn();
  for(const u in EVV){const v=EVV[u],x=v._x,qui=!!c&&c.v===v;
    const solo=qui&&!voci&&!Object.values(EVV).some(o=>o!==v&&evUdibile(o));
    const volo=qui&&!v._view&&EV.tw&&EV.focus===x&&EV.tw.t<0.5;   // nella prima metà del volo non parte (resta fluido)
    if(qui&&!v._view&&v.paused&&!v._st&&!volo&&v.readyState>=2&&x&&(solo||EV.focus===x)){v.currentTime=Math.min(x.vid.currentTime||0,v.duration-0.1);evPlay(v);}
    if(!qui&&v._m&&v.paused&&!v._st&&v.readyState>=2){v.currentTime=Math.min(x.vid.currentTime||0,v.duration-0.1);evPlay(v);}   // originali di tutti: girano senza audio (volume 0), suona solo quello scelto
    if(qui)v._l=v._f>0?v._l+(c.lv-v._l)*(1-Math.exp(-dt*4)):c.lv;
    v._f=Math.max(0,Math.min(1,(v._f||0)+(solo&&!v.paused&&!v.muted?dt/EV_AUD_IN:qui&&v.paused?0:-dt/EV_AUD_OUT)));
    v.volume=v._f*v._f*(3-2*v._f)*Math.max(0,Math.min(1,v._l||0));
    if(!qui&&!v._f&&!v._m&&!v.paused)v.pause();
    if(!x)continue;
    if(!(qui||v._m)||v._view||v.paused||x.vid.paused||x.vid.readyState<2||x.vid.seeking){x.vid.playbackRate=1;continue;}
    const L=Math.min(v.duration,x.vid.duration);   // stessa durata per tutti e due: ricominciano insieme
    if(v.currentTime>L-0.04){v.currentTime=0;x.vid.currentTime=0;continue;}
    const d=x.vid.currentTime-v.currentTime;
    if(Math.abs(d)>0.3&&Math.abs(d)<L-0.5)x.vid.currentTime=v.currentTime;
    else x.vid.playbackRate=Math.abs(d)<0.3?1-Math.max(-0.2,Math.min(0.2,d)):1;
  }
}
function evCornice(W,H){ // rettangolo rosso: bordo di 1 px dello schermo a qualsiasi distanza, sempre sopra ai punti (Figma)
  const m=new THREE.ShaderMaterial({uniforms:{op:{value:0},px:{value:1}},transparent:true,depthWrite:false,depthTest:false,side:THREE.DoubleSide,extensions:{derivatives:true},
    vertexShader:`varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader:`uniform float op,px;varying vec2 vU;
    void main(){vec2 d=min(vU,1.0-vU)/max(fwidth(vU),vec2(1e-6));if(min(d.x,d.y)>px)discard;gl_FragColor=vec4(0.773,0.039,0.039,op);}`});
  return new THREE.Mesh(new THREE.PlaneGeometry(W,H),m);}
function evMake(e){
  const v=e.video,f=e.figure[0];
  const vid=document.createElement('video');
  vid.muted=true;vid.loop=true;vid.playsInline=true;vid.setAttribute('playsinline','');vid.preload='auto';
  const tex=new THREE.VideoTexture(vid);tex.minFilter=THREE.LinearFilter;tex.magFilter=THREE.LinearFilter;tex.generateMipmaps=false;
  const m=new THREE.ShaderMaterial({uniforms:{map:{value:tex},op:{value:0},dens:{value:0},pieno:{value:0},res:{value:new THREE.Vector2(v.w,v.h)},sh:{value:new THREE.Vector2(0,0)}},transparent:true,depthWrite:false,side:THREE.DoubleSide,
    vertexShader:`varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader:`uniform sampler2D map;uniform float op,dens,pieno;uniform vec2 res,sh;varying vec2 vU;
    float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    void main(){if(${EV_DIRADA?'true':'false'}&&h(floor(vU*res/2.0))>dens)discard; // (spento) da lontano restavano pochi punti: i video nuovi sono già radi
    vec2 u=vec2(vU.x+sh.x/res.x,vU.y-sh.y/res.y); // spostamento che lo tiene allineato all'originale fermo
    if(u.x<0.0||u.x>1.0||u.y<0.0||u.y>1.0)discard;
    vec3 c=texture2D(map,vec2(u.x,0.5+u.y*0.5)).rgb;float a=texture2D(map,vec2(u.x,u.y*0.5)).r;
    a=smoothstep(0.02,0.3,a); // soglia bassa: le particelle piccole e morbide hanno poca alfa e altrimenti sparirebbero
    float b=0.0; // davanti all'evento: fondo scuro solo dietro alla sagoma (media dei punti intorno), così lo spazio non la attraversa
    if(pieno>0.0){for(int i=0;i<16;i++){float t=float(i)*2.39996,q=sqrt((float(i)+0.5)/16.0)*9.0;vec2 w=clamp(u+vec2(cos(t),sin(t))*q/res,0.0,1.0);b+=texture2D(map,vec2(w.x,w.y*0.5)).r;}
      b=smoothstep(0.1,0.4,b/16.0)*pieno*0.85*${EV_FONDO.toFixed(3)};}
    float o=a+b*(1.0-a);if(o*op<0.01)discard;gl_FragColor=vec4(mix(vec3(0.07),c*1.15,a/o),o*op);}`});
  const s=v.altezza_m/v.h,ay=v.aspetto_y||1,W=v.w*s,H=v.h*s*ay; // aspetto_y: per i video stirati in verticale
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(W,H),m);mesh.renderOrder=5;mesh.frustumCulled=false;
  // il piano guarda verso la camera originale (orientamento_yaw); il pixel (cx,piedi) va sul punto della figura
  const th=f.orientamento_yaw*Math.PI/180;
  const r=new THREE.Vector3(-Math.sin(th),Math.cos(th),0),up=new THREE.Vector3(0,0,1),n=new THREE.Vector3(Math.cos(th),Math.sin(th),0);
  // video ripresi dall'alto: il piano si inclina verso il pavimento (inclinazione in gradi: 0 = in piedi, 90 = steso, rivolto in su)
  if(v.inclinazione){const t=v.inclinazione*Math.PI/180,z=new THREE.Vector3(0,0,1),n0=n.clone();
    up.copy(z).multiplyScalar(Math.cos(t)).addScaledVector(n0,-Math.sin(t));n.copy(z).multiplyScalar(Math.sin(t)).addScaledVector(n0,Math.cos(t));}
  const lx=(v.cx-v.w/2)*s,ly=(v.h/2-v.piedi)*s*ay;
  const p=new THREE.Vector3(f.x,f.y,f.z).addScaledVector(r,-lx).addScaledVector(up,-ly);
  mesh.matrixAutoUpdate=false;mesh.matrix.makeBasis(r,up,n).setPosition(p);
  mesh.userData.ev=e.id;mesh.visible=false;
  mesh.userData.W=W;mesh.userData.H=H;
  // rettangolo del fotogramma originale (fermo, alla sua posizione media), nelle coordinate del piano
  let rect={M:mesh.matrix.clone(),W,H,tx:0,ty:0};
  const o=e.originale;
  if(o&&o.k&&o.k.length){
    const txm=o.k.reduce((a,k)=>a+k[1],0)/o.k.length,tym=o.k.reduce((a,k)=>a+k[2],0)/o.k.length;
    const rw=o.w*o.sx,rh=o.h*o.sy,cxp=txm+rw/2,cyp=tym+rh/2;
    const L=new THREE.Matrix4().makeTranslation((cxp-v.w/2)*s,(v.h/2-cyp)*s*ay,0);
    rect={M:mesh.matrix.clone().multiply(L),W:rw*s,H:rh*s*ay,tx:txm,ty:tym};}
  const fr=evCornice(rect.W,rect.H);fr.matrixAutoUpdate=false;fr.matrix.copy(rect.M);fr.frustumCulled=false;fr.renderOrder=6;
  const hit=new THREE.Mesh(new THREE.PlaneGeometry(rect.W,rect.H),new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));hit.matrixAutoUpdate=false;hit.matrix.copy(rect.M);hit.visible=false;
  return {u:'data/eventi/'+v.file,alto:!!e.balconata,hit,fr,rect,id:e.id,cam:e.camera,cap:e.didascalia||null,orig:(e.originale&&e.originale.file)?e.originale:null,pv:e.video,foot:new THREE.Vector3(f.x,f.y,f.z),vid,mesh,m,op:0,ax:f.x,ay:f.y,d:1e9,dn:1e9,df:3,l:0,s:9};
}
function evBuild(){
  if(EV.loading)return EV.loading;
  EV.loading=(async()=>{
    const d=await window.evData();
    EV.g=new THREE.Group();EV.g.visible=false;
    for(const e of d.eventi)if(e.video&&e.figure&&e.figure.length){const x=evMake(e);EV.list.push(x);EV.g.add(x.mesh);EV.g.add(x.fr);EV.g.add(x.hit);}
  })();
  return EV.loading;
}
const _evP=new THREE.Vector3();
function evDist(){ // distanza (in pianta) di chi naviga da ogni evento
  const G=EV.g.parent;G.updateMatrixWorld();_evP.copy(camera.position);G.worldToLocal(_evP);
  for(const x of EV.list){x.d=Math.hypot(x.ax-_evP.x,x.ay-_evP.y);x.df=evDF(x);x.dn=x.d/Math.max(1,Math.min(1.6,x.df/2.8));if(x.alto)x.dn*=EV_ALTO;[x.l,x.s]=evLoc(x,camera.position.x,camera.position.y);}   // dn = distanza che decide la visibilità: i contenuti grandi si vedono da più lontano
}
function evLasciato(x,dt){ // dopo l'uscita: ci si è allontanati, o il riquadro non è più inquadrato da un secondo
  const s=EV.esc;if(!s)return false;
  s.t=evVista(x)<0.03?s.t+dt:0;
  return x.d>s.d+EV_VIA||Math.hypot(walk.pos.x-s.x,walk.pos.y-s.y)>EV_VIA_PASSI||s.t>EV_VIA_T;}
// l'evento che si sta guardando da vicino, anche senza averlo scelto: il più vicino tra quelli ben inquadrati (controllato 6 volte al secondo)
let evGt=0,evGv=0;
function evGuardo(dt){
  evGt+=dt;if(evGt<0.16)return;const p=evGt;evGt=0;
  if(EV.no&&EV.no.d>EV.no.df*2.2)EV.no=null;   // chiuso a mano: non ricompare finché non ci si allontana
  const ok=(x,k,v)=>x!==EV.no&&x.d<x.df*k&&evVicino(x)>0.3&&evVista(x)>v;
  let n=EV.near;if(n){evGv=ok(n,EV_GUARDO_VIA,0.06)?0:evGv+p;if(evGv>0.7||n===EV.no)n=null;}
  if(EV.vist&&!EV.tw&&!window.archOpen)for(const x of EV.list)if(x!==n&&(!n||x.d<n.d-0.6)&&ok(x,EV_GUARDO,0.14)){n=x;evGv=0;}
  EV.near=n;
}
const evTieni=x=>x!==EV.sel?0:EV.focus||!EV.esc?1:evLiscio(EV.esc.d+EV_VIA,EV.esc.d+1,x.d);   // quanto resta acceso l'evento da cui si è appena usciti
function evStep(dt){ // chiamata a ogni fotogramma da siteTick
    if(!EV.g)return;
    evTween(dt);
    // in volo: meno punti nella stanza (attraversarli da vicino è pesante e il volo andava a scatti), poi tornano tutti
    {const f=EV.tw&&EV.focus?EV_VOLO_PUNTI:1;if(gFly!==f){gFly=f<gFly?Math.max(f,gFly-dt*2.5):Math.min(f,gFly+dt*0.8);const sal=SAL();if(sal)applyRoom(sal);}}
    let act=null;
    if(EV.on&&EV.g.parent){evDist();
      // evento scelto (righe nella barra): quello cliccato, finché non ci si allontana; nel rettangolo rosso si clicca per sceglierlo
      act=EV.focus||(window.evArc?EV.solo:EV.sel);if(act&&act===EV.sel&&!EV.focus&&evLasciato(act,dt))act=EV.sel=EV.esc=null;
      if(!window.evArc&&!EV.focus){evGuardo(dt);if(EV.near&&(!act||EV.near.d<act.d-0.5)){if(act)EV.sel=EV.esc=null;act=EV.near;}}else EV.near=null;}
    EV.cur=act;
    const only=EV.focus||(window.evArc?EV.solo:null);   // davanti a un evento si vede solo quello
    const tutti=!only&&!!window.evOpen&&!EV.auto&&!window.evArc;   // "Mostra eventi"
    EV.dimV+=((EV.focus?EV_SFONDO:0)-EV.dimV)*0.06;if(Math.abs(EV.dimV)<0.003&&!EV.focus)EV.dimV=0;
    let busy=false;
    for(const x of EV.list){
      const vic=x===EV.focus?1:evVicino(x)*(EV.vist||tutti||x===EV.sel?1:0),tn=window.evArc?0:evTieni(x);
      if(EV.on&&(tutti||x.dn<EV_CORN_VIA+2)||x===EV.focus)evSrc(x.vid,x.u);
      const t=!EV.on?0:only?(x===only?vic:0):window.evArc?0:vic*Math.max(tn,tutti?evTuttiOp(x.dn,EV_TUTTI_MIN):evPtsOp(x.dn)); // nella vista guidata si vede solo l'evento inquadrato
      x.t=t;x.op+=(t-x.op)*0.08;if(Math.abs(t-x.op)<0.004)x.op=t;
      if(x.orig&&x.op>0){const tr=evTrack(x.orig,x.vid.currentTime);x.m.uniforms.sh.value.set(tr[0]-x.rect.tx,tr[1]-x.rect.ty);}
      x.m.uniforms.op.value=x.op;x.m.uniforms.dens.value=tutti?1:0.35+0.65*Math.min(1,x.op*1.6);x.mesh.visible=x.op>0;x.m.depthTest=x!==EV.focus&&x!==EV.sel&&!tutti;{const u=x.m.uniforms.pieno,w=x===EV.focus&&(!EV.tw||EV.tw.t>0.8)?1:tutti?0.8*(1-evLiscio(6,2.5,x.d)):0;u.value+=(w-u.value)*0.08;if(Math.abs(w-u.value)<0.01)u.value=w;}   // davanti a un evento la figura sta sopra ai punti della stanza, altrimenti si perde
      // cornici rosse: sempre tutte (Figma 1929:293), tranne attraversandole e davanti a un evento. Sottili (mai meno di un pixel vero, se no il tratto si spezza); sotto il mouse più spesse
      const fis=!!(x.cam&&x.cam.fissa),fo=!EV.on?0:EV.focus?(x===EV.focus&&!fis?EV_CORNICE:0):window.evArc?(x===EV.solo&&!fis?EV_CORNICE:0):EV_CORNICE*evVicino(x);const fu=x.fr.material.uniforms;fu.px.value+=(Math.max(1,(x===EV.hov?2.2:0.55)*renderer.getPixelRatio())-fu.px.value)*0.25;fu.op.value+=(fo-fu.op.value)*0.08;x.fr.visible=fu.op.value>0.003;
      const fermo=x.op===0||(EV.tw&&EV.focus&&x!==EV.focus)||(EV.og&&x!==act&&x.frame&&x.frame.op>=x.op-0.01);   // in volo gira solo il video verso cui si va
      if(!fermo&&x.vid.paused&&x.vid._u)x.vid.play().catch(()=>{});
      if(fermo&&!x.vid.paused)x.vid.pause();
      if(x.op>0||x.fr.visible)busy=true;}
    EV._busy=false;evOrigTick(act);if(EV._busy)busy=true;
    if(!EV.on&&!busy&&!EV.dimV)EV.g.visible=false;
}
// ---- "prossimo evento": porta chi naviga nel punto da cui è stato girato il video ----
const EV_VOLO_PUNTI=0.5; // quota di punti della stanza disegnati durante il volo
const EV_SFONDO=0,EV_VOLO=2.4; // quanto si scurisce la scansione (0-1), durata del volo in secondi
const evAng=a=>Math.atan2(Math.sin(a),Math.cos(a));
// l'inquadratura di un evento è più stretta (zoom) e ingrandirebbe anche i punti della stanza: la loro misura resta quella di quando si cammina
const evProj=()=>{camera.updateProjectionMatrix();const f=EV.fov0!==null?EV.fov0:EV.backTo||camera.fov;uni.scale.value=renderer.domElement.height/(2*Math.tan(THREE.MathUtils.degToRad(f/2)));};
function evFovFit(c){ // camera fissa (es. B.O.R. dalla balconata): il fotogramma originale intero (proporzioni camera.aspetto, larghezza/altezza) sta nel riquadro del sito
  const q=evRiquadro(),fw=(q[2]-q[0])/innerWidth,fh=(q[3]-q[1])/innerHeight,th=Math.tan(c.fov_orizzontale*Math.PI/360),tv=th/(c.aspetto||1);
  return 2*Math.atan(Math.max(tv/fh,th/fw/camera.aspect))*180/Math.PI;}
function evFov(c){ // fov verticale che corrisponde al fov orizzontale della camera originale
  return 2*Math.atan(Math.tan(c.fov_orizzontale*Math.PI/360)/camera.aspect)*180/Math.PI;}
function evNext(v=1){
  if(!EV.on||!EV.list.length)return;
  EV.idx=EV.cur?EV.list.indexOf(EV.cur):-1;
  evGo(EV.list[(EV.idx+v+EV.list.length)%EV.list.length]);
}
function evGo(x,now){ // vola nella camera da cui è stato girato il video x (now: ci si trova già lì, senza volo)
  if(!EV.on||!x)return;
  if(mode!=='walk')setMode('walk');
  EV.idx=EV.list.indexOf(x);const c=x.cam,G=EV.g.parent;
  // camera davanti al fotogramma originale, alla distanza in cui riempie tutto lo schermo
  const R=x.rect,C=new THREE.Vector3().setFromMatrixPosition(R.M),nrm=new THREE.Vector3().setFromMatrixColumn(R.M,2).normalize();
  const hf=c.fov_orizzontale*Math.PI/180,vf=2*Math.atan(Math.tan(hf/2)/camera.aspect);
  const q=evRiquadro(),fw=(q[2]-q[0])/innerWidth,fh=2*Math.max(innerHeight/2-q[1],q[3]-innerHeight/2)/innerHeight;
  const D=Math.max(R.W/2/(Math.tan(hf/2)*fw),R.H/2/(Math.tan(vf/2)*fh));   // il fotogramma sta tutto nel riquadro, con le sue proporzioni   // mai a tutto schermo: intorno si vede la stanza
  // su schermi stretti il fotogramma è tagliato ai lati: si resta sulla figura
  const ax=new THREE.Vector3().setFromMatrixColumn(R.M,0).normalize(),sx=Math.max(0,R.W/2-D*Math.tan(hf/2));
  C.addScaledVector(ax,Math.max(-sx,Math.min(sx,x.foot.clone().sub(C).dot(ax))));
  const p=C.clone().addScaledVector(nrm,D);
  // il bordo alto del video coincide con l'ultima riga della barra (richiesta di Elena): se il fotogramma non riempie il riquadro in altezza, sale fino al bordo alto
  {const th=Math.tan(vf/2)*D,hh=R.H/2/th,top=innerHeight/2*(1-hh),s=top-q[1];if(s>0.5){const ay=new THREE.Vector3().setFromMatrixColumn(R.M,1).normalize();p.addScaledVector(ay,-s/(innerHeight/2)*th);}}
  G.updateMatrixWorld();G.localToWorld(p);
  let camYaw=Math.atan2(-nrm.y,-nrm.x),camPit=Math.asin(Math.max(-1,Math.min(1,-nrm.z)));
  if(c&&c.fissa){p.set(c.x,c.y,c.z);G.localToWorld(p);camYaw=c.yaw*Math.PI/180;camPit=c.pitch*Math.PI/180;}   // video girato da lontano (es. dalla balconata): si va proprio lì
  if(EV.fov0===null)EV.fov0=EV.backTo||camera.fov;EV.backTo=null;
  if(!EV.focus)EV.da=walk.pos.clone();   // da dove si è partiti: all'uscita ci si torna se il punto davanti al video non è raggiungibile a piedi
  EV.esc=null;EV.focus=EV.sel=x;const v=evFrame(x).v;evSrc(x.vid,x.u);   // se è già acceso (archivio, originale) continua da dov'è; se non si vedeva parte dall'inizio
  if(!v.paused||(now!=null&&v.currentTime>0)){if(Math.abs(x.vid.currentTime-v.currentTime)>0.3)x.vid.currentTime=v.currentTime;}
  else if(x.op===0)x.vid.currentTime=0;
  if(!window.evOpen&&!window.archOpen){EV.auto=true;window.evMenu(true,true);}   // scelto camminando: la barra mostra le sue righe, finché non ci si allontana
  EV.tw={t:0,p0:walk.pos.clone(),p1:p,y0:walk.yaw,y1:walk.yaw+evAng(camYaw-walk.yaw),
    q0:walk.pitch,q1:camPit,f0:camera.fov,f1:c.fissa?evFovFit(c):evFov(c)};mvA=null;rotV=pitV=0;   // q1: guarda in giù se il video è steso
  if(now!=null){EV.tw.t=1;evTween(0);for(const y of EV.list){y.op=y.m.uniforms.pieno.value=y===x?1:0;y.fr.material.uniforms.op.value=0;}}
}
function evTween(dt){ // avanza col tempo dei fotogrammi (max 50 ms l'uno): un fotogramma lento non fa saltare la camera
  const w=EV.tw;if(!w)return;
  const t=w.t=Math.min(1,w.t+dt/(w.d||EV_VOLO)),e=t*t*(3-2*t);
  walk.pos.lerpVectors(w.p0,w.p1,e);walk.yaw=w.y0+(w.y1-w.y0)*e;walk.pitch=w.q0+(w.q1-w.q0)*e;
  camera.fov=w.f0+(w.f1-w.f0)*e;evProj();applyWalk();
  if(t>=1)EV.tw=null;
}
// Si esce dalla vista a tutto schermo restando vicini: ci si ferma davanti, con la cornice grande ma intera (EV_USCITA = quota di schermo).
// come: 2 = posizione e sguardo, 1 = solo posizione (si sta trascinando lo sguardo), 0 = si resta dove si è (tasti per camminare)
const EV_USCITA=0.72;
// riquadro del contenuto aperto (Figma 1699:3045): ai lati il margine del sito (--mg), in alto sotto alle righe del menu e in basso lo stesso. Il contenuto ci sta dentro intero, con le sue proporzioni. Px CSS [sinistra, alto, destra, basso]
const evRiquadro=window.evRiquadro=()=>{const k=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bk'))||1,mg=16*k;
  const t=(16+4*(14+(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--rg'))||1))+14-.0823*15)*k;   // sulla linea di base dell'ultima riga, dove finisce il suo highlight   // in alto sotto alle 5 righe del menu (come Figma 1699:3045), in basso lo stesso: il riquadro resta centratoconst v=t.toFixed(1)+'px';if(evRiquadro.v!==v){evRiquadro.v=v;document.documentElement.style.setProperty('--r2',v);}
  return[mg,t,innerWidth-mg,innerHeight-t];};
function evApri(x){if(!x)return;evGo(x);if(!EV.og)x.origOn=false;}   // clic su Guarda: si va davanti e si vede la versione a punti (l'originale con il bottone "Originale")
function evUnfocus(come=2){
  if(!EV.focus&&EV.fov0===null)return;
  const x=EV.focus,volo=EV.tw&&EV.tw.t<0.7;EV.focus=null;EV.tw=null;
  const f1=EV.backTo=EV.fov0===null?camera.fov:EV.fov0,f0=camera.fov,z1=walk.z0+EYE,z0=walk.pos.z,T=performance.now();EV.fov0=null;
  let dx=0,dy=0,da=0,dp=0,e0=0;
  if(come&&x&&EV.on&&!volo){
    const R=x.rect,G=EV.g.parent,C=new THREE.Vector3().setFromMatrixPosition(R.M),n=new THREE.Vector3().setFromMatrixColumn(R.M,2).normalize();
    const vt=Math.tan(f1*Math.PI/360),D=Math.max(R.H/2/vt,R.W/2/(vt*camera.aspect))/EV_USCITA,p=C.clone().addScaledVector(n,D);
    G.updateMatrixWorld();G.localToWorld(p);G.localToWorld(C);collide(p);dx=p.x-walk.pos.x;dy=p.y-walk.pos.y;
    if(come===2){da=evAng(Math.atan2(C.y-p.y,C.x-p.x)-walk.yaw);dp=Math.atan2(C.z-z1,Math.hypot(C.x-p.x,C.y-p.y))-walk.pitch;}
  }
  const via=x&&(x.alto||!!(x.cam&&x.cam.fissa));   // balconata o camera fissa (B.O.R., piano steso): davanti al video non si può stare, si torna dove si era
  if(x&&EV.da&&(dx||dy||via)){   // eventi in balconata o contro un muro: si scende di nuovo dove si era, guardando il video
    const G=EV.g.parent,C=new THREE.Vector3().setFromMatrixPosition(x.rect.M);G.updateMatrixWorld();G.localToWorld(C);
    const q={x:EV.da.x,y:EV.da.y},px=walk.pos.x+dx,py=walk.pos.y+dy,n=Math.ceil(Math.hypot(px-q.x,py-q.y)/0.15);
    for(let i=0;i<n;i++){q.x+=(px-EV.da.x)/n;q.y+=(py-EV.da.y)/n;collide(q);}
    if(via||Math.hypot(px-q.x,py-q.y)>0.4){dx=EV.da.x-walk.pos.x;dy=EV.da.y-walk.pos.y;
      if(come===2){da=evAng(Math.atan2(C.y-EV.da.y,C.x-EV.da.x)-walk.yaw);dp=Math.atan2(C.z-z1,Math.hypot(C.x-EV.da.x,C.y-EV.da.y))-walk.pitch;}else{da=dp=0;}}}
  const back=()=>{if(EV.focus)return;const t=Math.min(1,(performance.now()-T)/800),e=t*t*(3-2*t),k=e-e0;e0=e;   // a piccoli passi: si somma a quello che fa chi naviga
    walk.pos.x+=dx*k;walk.pos.y+=dy*k;walk.yaw+=da*k;walk.pitch+=dp*k;
    camera.fov=f0+(f1-f0)*e;walk.pos.z=z0+(z1-z0)*e;evProj();applyWalk();if(t<1)requestAnimationFrame(back);else{EV.backTo=null;if(x&&EV.g&&EV.g.parent){evDist();EV.esc={x:walk.pos.x,y:walk.pos.y,d:x.d,t:0};}}};
  back();
}
const evEsci=()=>{EV.no=EV.cur;evUnfocus();EV.sel=EV.near=null;};   // x sul titolo: via anche le righe nella barra
function evLook(){ // all'apertura: se nessun rettangolo è inquadrato, lo sguardo si gira verso il più vicino
  camera.updateMatrixWorld();EV.g.updateWorldMatrix(true,true);const v=new THREE.Vector3();let best=null,bd=1e9;
  for(const x of EV.list){x.hit.getWorldPosition(v);const a=evAng(Math.atan2(v.y-walk.pos.y,v.x-walk.pos.x)-walk.yaw),d=v.distanceTo(walk.pos);
    v.project(camera);if(v.z<1&&Math.abs(v.x)<0.75&&Math.abs(v.y)<1)return;
    if(d>2&&d<bd){bd=d;best=a;}}   // sotto i 2 m si è praticamente dentro al video: meglio guardare il successivo
  if(best===null)return;const p=walk.pos.clone();
  EV.tw={t:0,d:1.4,p0:p,p1:p,y0:walk.yaw,y1:walk.yaw+best,q0:walk.pitch,q1:0,f0:camera.fov,f1:camera.fov};
}
const evStop=()=>{if(EV.tw&&!EV.focus)EV.tw=null;};canvas.addEventListener('pointerdown',evStop);addEventListener('keydown',evStop);canvas.addEventListener('wheel',evStop,{passive:true});
addEventListener('keydown',e=>{if(!EV.focus||e.metaKey||e.altKey||e.ctrlKey)return;
  if(window.evOpen&&(e.code==='ArrowLeft'||e.code==='ArrowRight')){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)evNext(e.code==='ArrowRight'?1:-1);}   // davanti a un evento: precedente / prossimo
  else if(/^(Arrow|Key[WASDQE]$)/.test(e.code))evUnfocus(0);},true);
// rotella o due dita: allontanando si esce; il resto dello stesso gesto (inerzia compresa) non porta più lontano
let evRu=-1e9,evRs=0;
canvas.addEventListener('wheel',e=>{const t=performance.now(),segue=t-evRu<300||(EV.backTo!=null&&t-evRu<2000);
  if(!EV.focus&&!segue)return;
  e.preventDefault();e.stopImmediatePropagation();evRu=t;
  if(EV.focus){evRs=segue?Math.max(0,evRs+e.deltaY):Math.max(0,e.deltaY);if(evRs>5){evRs=0;evUnfocus();}}},{passive:false,capture:true});
// clic su un video: si va nella sua camera (al posto del "vai in quel punto"); trascinare fa uscire dalla vista guidata
// trascinare, rotella e tasti fanno uscire dalla vista
const _evRay=new THREE.Raycaster(),_evM=new THREE.Vector2();let evDown=null,evCurOn=false;
// Quale contenuto c'è sotto al mouse? Solo se
// 1) la sua cornice è quella di "Mostra eventi", oppure è abbastanza vicino da vederne le particelle (EV_CLIC);
// 2) il mouse non sta indicando il pavimento davanti a lui;
// 3) il mouse è sulla figura: attraverso il resto della cornice si vede la stanza, e lì il clic fa camminare (tutta la cornice solo se è piccola e lontana, EV_GRANDE, o se mostra l'originale);
// 4) tra più contenuti sovrapposti vince quello più piccolo sullo schermo (gli altri si prendono dal resto della loro cornice).
const EV_GRANDE=0.3,evMC=document.createElement('canvas');evMC.width=40;evMC.height=30;const evMX=evMC.getContext('2d',{willReadFrequently:true});
function evFigura(x){ // il raggio del mouse tocca la figura? (sagoma letta dal fotogramma, con un po' di margine)
  const h=_evRay.intersectObject(x.mesh,false)[0];if(!h||x.vid.readyState<2&&!x.mask)return false;
  const t=performance.now();
  if(x.vid.readyState>=2&&(!x.mask||t-x.maskT>200)){   // mentre il video si riallinea vale l'ultima sagoma
    x.maskT=t;try{const w=x.vid.videoWidth,v=x.vid.videoHeight/2;evMX.drawImage(x.vid,0,v,w,v,0,0,40,30);x.mask=evMX.getImageData(0,0,40,30).data;}catch(_){return false;}}
  const u=x.m.uniforms,c=Math.floor((h.uv.x+u.sh.value.x/u.res.value.x)*40),q=Math.floor((1-h.uv.y+u.sh.value.y/u.res.value.y)*30);
  for(let j=q-1;j<=q+1;j++)for(let i=c-1;i<=c+1;i++)if(i>=0&&i<40&&j>=0&&j<30&&x.mask[(j*40+i)*4]>40)return true;
  return false;
}
function evHit(e,largo){   // largo = vale tutta la cornice (doppio clic); altrimenti la figura (passaggio del mouse)
  if(largo){const x=evHit(e);if(x)return x;}
  if(!EV.on||EV.focus||!EV.g||!EV.g.parent||mode!=='walk')return null;
  const b=canvas.getBoundingClientRect();_evM.set((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1);
  _evRay.setFromCamera(_evM,camera);EV.g.updateMatrixWorld(true);
  const tutti=window.evOpen&&!EV.auto,ls=window.evArc?(EV.solo?[EV.solo]:[]):EV.list.filter(x=>evVicino(x)>0.5);
  const dz=_evRay.ray.direction.z,terra=dz<-0.03?(walk.pos.z-walk.z0)/-dz:1e9;
  let best=null,bs=1e9;
  const hh=_evRay.intersectObjects(ls.map(x=>x.hit),false).filter(h=>h.distance>=0.8&&terra>=h.distance-0.05);
  const mx=Math.max(0,...hh.map(h=>ls.find(q=>q.hit===h.object).op));   // quelli appena accennati dietro a un contenuto nitido non contano
  for(const h of hh){
    const x=ls.find(q=>q.hit===h.object);if(x.op<mx*0.45)continue;if(!largo&&!x.origOn&&x.rect.W/h.distance>EV_GRANDE&&!evFigura(x))continue;const a=x.rect.W*x.rect.H/(h.distance*h.distance);if(a<bs){bs=a;best=x;}}
  return best;
}
const evTip=document.createElement('div');evTip.id='evLab';evTip.hidden=true;document.body.appendChild(evTip);
evTip.innerHTML='<button type="button" class="eg"><svg class="ar" viewBox="0 0 7.95 7.66" aria-hidden="true"><use href="#ic-dx"/></svg>Guarda</button>';
let evLabOn=false;window.evSopra=false;   // mouse su un contenuto o sul suo bottone: la stanza non gira da sola (rotazione automatica in site_layer)evTip.addEventListener('pointerenter',()=>{evLabOn=true;});evTip.addEventListener('pointerleave',()=>{evLabOn=false;});
evTip.addEventListener('pointerdown',e=>e.stopPropagation());
evTip.addEventListener('click',e=>{e.stopPropagation();const x=EV.hov;evLabOn=false;evVia();if(x)evApri(x);});
const _evC=new THREE.Vector3();
function evCentro(x){ // centro della cornice sullo schermo (px)
  const b=canvas.getBoundingClientRect();_evC.set(0,0,0).applyMatrix4(x.fr.matrixWorld).project(camera);if(_evC.z>1)return null;
  return[(_evC.x+1)/2*b.width+b.left,(1-_evC.y)/2*b.height+b.top];}
function evHover(x){EV.hov=x;window.evSopra=!!x;evTip.hidden=!x;if(!x)return;
  if(evTip._x!==x){evTip._x=x;evTip.firstChild.setAttribute('aria-label','Guarda '+(x.cap&&x.cap.titolo||'il materiale'));}
  evPosa();}
function evPosa(){const x=EV.hov;if(!x)return;const p=evCentro(x);if(!p){evVia();return;}
  const k=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bk'))||1,w=evTip.offsetWidth*k,h=evTip.offsetHeight*k,mg=16*k;
  const L=Math.max(mg,Math.min(p[0]-w/2,innerWidth-w-mg)),T=Math.max(70*k,Math.min(p[1]-h/2,innerHeight-h-mg));
  evTip.style.transform='translate('+(L/k).toFixed(1)+'px,'+(T/k).toFixed(1)+'px)';}
// Un clic = si cammina, sempre e subito. Doppio clic dentro una cornice = si apre il contenuto (idea di Elena): così navigazione e contenuti
// non si confondono mai. Vale quello che c'era sotto al mouse al primo clic, prima di muoversi. Il passaggio del mouse sulla figura mostra titolo e cornice spessa.
const EV_SOSTA=0.15,EV_FERMO=10,EV_DOPPIO=400;   // secondi prima che compaia il titolo, pixel entro cui il mouse conta come fermo, ms tra i due clic
let evSo=null,evPx=0,evPy=0;            // sosta in corso: posizione, secondi, ultimo evento del mouse
const evVia=()=>{evSo=null;evHover(null);};
canvas.addEventListener('pointerdown',e=>{evDown={x:e.clientX,y:e.clientY,t:performance.now()};});
addEventListener('pointermove',e=>{
  if(evDown&&e.buttons){if(Math.hypot(e.clientX-evDown.x,e.clientY-evDown.y)>4){evVia();if(EV.focus)evUnfocus(1);}return;}
  if(e.target.closest&&e.target.closest('#evLab'))return;   // sull'etichetta resta tutto com'è
  if(e.target!==canvas||e.buttons||!EV.on||e.pointerType==='touch'){evVia();return;}
  if(EV.hov){evSo.e=e;return;}   // se è uscito dal contenuto se ne accorge evSosta
  if(!evSo||Math.hypot(e.clientX-evSo.x,e.clientY-evSo.y)>EV_FERMO)evSo={x:e.clientX,y:e.clientY,s:0,e};else evSo.e=e;
},{passive:true});
addEventListener('wheel',evVia,{passive:true});
function evSosta(dt){ // a ogni fotogramma
  const m=Math.hypot(walk.pos.x-evPx,walk.pos.y-evPy)>0.004;evPx=walk.pos.x;evPy=walk.pos.y;
  if(!evSo)return;
  if(m||!EV.on||EV.focus||EV.tw){evVia();return;}
  if(evDown)return;                     // durante il clic non cambia niente
  if(evLabOn){evPosa();return;}          // col mouse sull'etichetta resta quella
  const x=evHit(evSo.e,true);evSo.s+=dt;
  if(x)idleStop();                      // col mouse su un contenuto la vista smette di girare da sola
  if(EV.hov){evSo.via=x===EV.hov?0:(evSo.via||0)+dt;if(evSo.via>0.2){const e=evSo.e;evVia();evSo={x:e.clientX,y:e.clientY,s:0,e};}}   // la figura si muove: un attimo di tolleranza
  else if(x&&evSo.s>=EV_SOSTA)evHover(x);
  evPosa();
}
let evUno=null;                         // primo clic: dove, quando, su quale contenuto
addEventListener('pointerup',e=>{
  const d=evDown;evDown=null;if(e.target!==canvas||e.button||!d||Math.hypot(e.clientX-d.x,e.clientY-d.y)>6){evUno=null;return;}
  if(EV.focus){cmDown=null;evUno=null;return;}   // davanti a un evento il clic non sposta: si esce trascinando, con la rotella o con i tasti
  evVia();
},true);
// ---- contenuto aperto (Figma VIS_Og, richiesta di Viola 19/12/2026): titolo (x) e Nello spazio / Originale stanno DENTRO il riquadro,
// in basso a sinistra, spaziati come i bottoni della barra; il riquadro resta sempre visibile con una linea rossa sottile.
// Gli elementi restano in #rNav (stessi stili della barra) ma sono fissati sullo schermo nel punto giusto a ogni fotogramma.
const _bx=new THREE.Vector3();
function evBoxRect(){ // riquadro del video aperto sullo schermo (px), dalla cornice 3D
  const x=EV.focus||(window.evArc?EV.solo:null);if(x&&x.cam&&x.cam.fissa)return EV.tw&&EV.tw.t<1?null:window.evRettangoloFit(x.id);   // camera fissa: il fotogramma originale, come in archivio
  const R=evRettangolo(x);if(!R||EV.tw&&EV.tw.t<1)return null;   // durante il volo non si vede
  // mai fuori dallo schermo (video ripresi dall'alto come B.O.R.: il riquadro proiettato è più grande della vista): righe e cornice restano nel riquadro del sito
  const q=evRiquadro();return{l:Math.max(R.l,q[0]),t:Math.max(R.t,q[1]),r:Math.min(R.r,q[2]),b:Math.min(R.b,q[3])};}
// riquadro del video ORIGINALE dell'evento x proiettato sullo schermo: è la misura di riferimento per tutti i riquadri (richiesta di Viola 19/12/2026)
function evRettangolo(x){
  if(!x||!x.fr)return null;x.fr.updateWorldMatrix(true,false);const c=canvas.getBoundingClientRect();let l=1e9,r=-1e9,t=1e9,b=-1e9;
  for(const[sx,sy]of[[-1,-1],[1,-1],[1,1],[-1,1]]){_bx.set(sx*x.rect.W/2,sy*x.rect.H/2,0).applyMatrix4(x.fr.matrixWorld).project(camera);if(_bx.z>1)return null;
    const px=(_bx.x+1)/2*c.width+c.left,py=(1-_bx.y)/2*c.height+c.top;l=Math.min(l,px);r=Math.max(r,px);t=Math.min(t,py);b=Math.max(b,py);}
  return{l,t,r,b};}
// dove starebbe sullo schermo il riquadro dell'evento id inquadrato da evGo (stessi calcoli): l'originale dell'archivio usa questo, così cambiando vista non salta niente
window.evRettangoloFit=id=>{const x=EV.list&&EV.list.find(q=>q.id===id);if(!x||!x.cam)return null;const R=x.rect,c=x.cam,asp=innerWidth/innerHeight;
  if(c.fissa){const q=evRiquadro(),fw=(q[2]-q[0])/innerWidth,fh=(q[3]-q[1])/innerHeight,th=Math.tan(c.fov_orizzontale*Math.PI/360),tv=th/(c.aspetto||1),tV=Math.max(tv/fh,th/fw/asp);   // camera fissa: il fotogramma originale come lo inquadra evFovFit
    const w=innerWidth*th/(tV*asp),h=innerHeight*tv/tV,l=(innerWidth-w)/2,t=(innerHeight-h)/2;return{l,t,r:l+w,b:t+h};}
  const hf=c.fov_orizzontale*Math.PI/180,vf=2*Math.atan(Math.tan(hf/2)/asp),q=evRiquadro(),fw=(q[2]-q[0])/innerWidth,fh=2*Math.max(innerHeight/2-q[1],q[3]-innerHeight/2)/innerHeight;
  const D=Math.max(R.W/2/(Math.tan(hf/2)*fw),R.H/2/(Math.tan(vf/2)*fh)),w=innerWidth*R.W/(2*D*Math.tan(hf/2)),h=innerHeight*R.H/(2*D*Math.tan(vf/2));
  let t=innerHeight/2-h/2;if(t-q[1]>0.5)t=q[1];const l=(innerWidth-w)/2;return{l,t,r:l+w,b:t+h};};
const evBoxFr=document.createElement('div');evBoxFr.id='evBoxFr';evBoxFr.hidden=true;document.body.appendChild(evBoxFr);   // cornice per l'originale dell'archivio (che non è nello spazio)
// window.evBox(g,{giu,su,rect,cornice,lettore,viste}): giu = elementi sul bordo basso (dentro, a sinistra), su = sul bordo alto (dentro, a sinistra);
// viste = {sp,og,orig}: bottoni Nello spazio / Originale aggiornati sul posto (cambiando vista si sposta solo il rosso, niente ridisegno della riga)
window.evBox=(g,o)=>{
  const mk=(id,els)=>{const d=document.createElement('div');d.id=id;d.className='evBx';els.forEach(e=>e&&d.appendChild(e));g.appendChild(d);return d;};
  EV.boxL=o.lettore?evLettore(o.lettore):null;
  mk('evBox',o.giu||[]);if(o.su)mk('evBoxT',o.su);if(EV.boxL)mk('evBoxS',[]);
  EV.boxR=o.rect;EV.boxFr=!!o.cornice;EV.boxV=o.viste||null;EV.boxDa=EV.boxUlt||null;EV.boxT0=performance.now();evBoxPos();};   // boxDa: da dove scorre il riquadro (cambiando vista)
// lettore del video intero in archivio, nel linguaggio della barra (richiesta di Viola 19/12/2026): seconda riga, subito SOTTO il riquadro (le informazioni
// sono la prima riga, dentro il riquadro in basso), Pausa/Riproduci attaccato alla la barra del tempo come gli highlight dei file di Partecipa (grigio vuoto, rosso visto), clic = salta lì
function evLettore(vf){
  const v0=()=>vf()||null;
  const bp=rBtn('mr','Pausa',false,()=>{const v=v0();if(v)v.paused?v.play().catch(()=>{}):v.pause();});
  const pr=document.createElement('div');pr.className='evProg';pr.innerHTML='<i></i><span></span>';
  pr.addEventListener('pointerdown',e=>{e.stopPropagation();const v=v0();if(!v||!v.duration)return;const r=pr.getBoundingClientRect();v.currentTime=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))*v.duration;});
  const gr=document.createElement('span');gr.className='evGr';gr.append(bp);
  return{vf:v0,bp,pr,gr,els:[gr,pr]};}
const evTempo=s=>{s=Math.max(0,Math.floor(s||0));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
function evMetti(b,R,dove){ // fissa la riga b dentro il riquadro R: dove = 'giu' (bordo basso) o 'su' (bordo alto); la barra ha lo zoom: si corregge misurando
  for(let i=0;i<3;i++){const q=b.getBoundingClientRect(),dx=R.l-q.left,dy=dove==='su'?R.t-q.top:dove==='sotto'?R.b-q.top:R.b-q.bottom;if(Math.abs(dx)<0.3&&Math.abs(dy)<0.3)break;
    const k=q.width&&b.offsetWidth?q.width/b.offsetWidth:1;b.style.left=((parseFloat(b.style.left)||0)+dx/k)+'px';b.style.top=((parseFloat(b.style.top)||0)+dy/k)+'px';}}
function evBoxPos(){
  {const x=EV.focus;if(x&&x.orig&&x.orig.piatto&&x.frame&&x.frame.mesh){x.frame.mesh.visible=false;evPiatto(x,x.frame);}}   // ogni fotogramma
  const b=document.getElementById('evBox'),t=document.getElementById('evBoxT');let R=b&&EV.boxR?EV.boxR():null;if(!R&&b)EV.boxT0=performance.now();   // lo scorrimento parte quando il nuovo riquadro c'è
  // cambiando vista (originale <-> nello spazio) i due riquadri non hanno la stessa misura: righe e cornice scorrono dall'uno all'altro (--t1, come la barra)
  const ft=Math.min(1,(performance.now()-(EV.boxT0||0))/300),sc=!!(R&&EV.boxDa&&ft<1);
  if(sc){const e=1-Math.pow(1-ft,3),A=EV.boxDa;R={l:A.l+(R.l-A.l)*e,t:A.t+(R.t-A.t)*e,r:A.r+(R.r-A.r)*e,b:A.b+(R.b-A.b)*e};}
  EV.boxUlt=R||EV.boxUlt;if(!b)EV.boxUlt=null;
  const fx=EV.focus||(window.evArc?EV.solo:null),fis=EV.boxR===evBoxRect&&!!(fx&&fx.cam&&fx.cam.fissa);   // camera fissa: la cornice è quella del fotogramma originale (disegnata qui, non quella 3D del piano raddrizzato)
  evBoxFr.hidden=!(R&&(EV.boxFr||sc||fis));
  if(!b)return;for(const e of[b,t])if(e)e.style.opacity=R?'':'0';if(!R)return;
  const V=EV.boxV;if(V){const og=!!V.orig();V.sp.classList.toggle('on',!og);if(V.og)V.og.classList.toggle('on',og);}
  const S=document.getElementById('evBoxS'),L=EV.boxL;if(S)S.style.opacity=R?'':'0';if(L&&S){if(!L.gr.parentNode)S.append(...L.els);const v=L.vf(),ok=!!(v&&v.duration);for(const e of L.els)e.style.display=ok?'':'none';
    if(ok){const tt=v.paused?'Riproduci':'Pausa';if(L.bp.lastChild.textContent!==tt)L.bp.lastChild.textContent=tt;
      L.pr.firstChild.style.width=(100*v.currentTime/v.duration).toFixed(2)+'%';const tx=evTempo(v.currentTime)+' / '+evTempo(v.duration);if(L.pr.lastChild.textContent!==tx)L.pr.lastChild.textContent=tx;}
    const q=S.getBoundingClientRect(),k=q.width&&S.offsetWidth?q.width/S.offsetWidth:1;S.style.width=((R.r-R.l)/k)+'px';}
  if(EV.boxFr||sc||fis){const st=evBoxFr.style;st.left=R.l+'px';st.top=R.t+'px';st.width=(R.r-R.l)+'px';st.height=(R.b-R.t)+'px';}
  evMetti(b,R,'giu');if(t)evMetti(t,R,'su');if(S)evMetti(S,R,'sotto');
}
window.evBoxPos=evBoxPos;window.evBoxRect=evBoxRect;
// ---- righe nella barra (Figma 1735:2009, 1735:2069): titolo, freccia "Prossimo evento", modi di visualizzarlo ----
window.evRows=g=>{
  if(rKey(rn.r)!=='salone'){const t=document.createElement('span');t.className='et';t.textContent='Nessun evento in questa stanza';rowX(g,1,[t]);return;}
  const x=EV.cur;if(!EV.on||!x||!x.cap)return;
  if(x===EV.focus){const sp=rBtn('mr','Nello spazio',!x.origOn,()=>{if(x.origOn)evOpenOrig();}),og=x.orig?rBtn('mr','Originale',!!x.origOn,()=>{if(!x.origOn)evOpenOrig();}):null;
    window.evBox(g,{giu:[titX(x.cap.titolo,'Esci da '+x.cap.titolo,evEsci),sp,og],rect:evBoxRect,viste:{sp,og,orig:()=>!!x.origOn}});return;}   // aperto: titolo e visualizzazioni dentro il riquadro, in basso
  return;   // titoli solo a contenuto aperto: niente righe nella barra per vicinanza (richiesta di Viola 19/12/2026)
  const t=titX(x.cap.titolo,'Esci da '+x.cap.titolo,evEsci);
  rowX(g,1,[t]);
  rowX(g,2,[rBtn('mr','Nello spazio',!x.origOn,()=>{if(x.origOn)evOpenOrig();}),
    x.orig?rBtn('mr','Originale',!!x.origOn,()=>{if(!x.origOn)evOpenOrig();}):null]);
};
// il video originale compare sullo stesso piano del video a punti, allineato pixel per pixel:
// pixel del video a punti = pixel originale*(sx,sy) + (tx,ty), con tx,ty che cambiano nel tempo (misurati, in originale.k)
function evFrame(x){
  if(x.frame)return x.frame;if(!x.orig)return x.frame={v:x.vid,op:0,m:{uniforms:{op:{}}},mesh:{}};
  const o=x.orig,pv=x.pv;
  const v=window.evVideo('data/eventi/'+o.file);v._x=x;
  const tex=new THREE.VideoTexture(v);tex.minFilter=THREE.LinearFilter;tex.generateMipmaps=false;
  const m=new THREE.ShaderMaterial({uniforms:{map:{value:tex},op:{value:0},cl:{value:new THREE.Vector4(-1e5,-1e5,1e5,1e5)}},transparent:true,depthWrite:false,depthTest:false,side:THREE.DoubleSide,   // a tutto schermo: nessun punto della stanza davanti
    vertexShader:`varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader:`uniform sampler2D map;uniform float op;uniform vec4 cl;varying vec2 vU;
    void main(){if(gl_FragCoord.x<cl.x||gl_FragCoord.y<cl.y||gl_FragCoord.x>cl.z||gl_FragCoord.y>cl.w)discard;gl_FragColor=vec4(texture2D(map,vU).rgb,op);}`}); // bordi netti; cl = riquadro in px del canvas (contenuto aperto)
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(x.rect.W,x.rect.H),m);mesh.matrixAutoUpdate=false;mesh.matrix.copy(x.rect.M);
  mesh.renderOrder=4;mesh.frustumCulled=false;mesh.visible=false;
  EV.g.add(mesh);
  return x.frame={v,m,mesh,op:0};
}
function evTrack(o,t){ // tx,ty interpolati al tempo t
  const k=o.k;if(!k||!k.length)return[0,0];if(t<=k[0][0])return[k[0][1],k[0][2]];
  for(let i=1;i<k.length;i++)if(t<=k[i][0]){const a=k[i-1],b=k[i],f=(t-a[0])/(b[0]-a[0]||1);return[a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f];}
  const l=k[k.length-1];return[l[1],l[2]];
}
function evOpenOrig(){ // accende/spegne l'originale lì dov'è, a tutto schermo o in prospettiva: stesso video che dà già l'audio, quindi nessun salto
  const x=EV.cur;if(!x||!x.orig)return;evFrame(x);x.origOn=!x.origOn;if(window.evOpen&&!EV.auto&&!window.evArc)EV.og=x.origOn;   // in "Mostra eventi" la scelta vale per tutti
  if(!EV.focus&&!EV.sel&&!window.evArc){EV.sel=x;EV.esc={x:walk.pos.x,y:walk.pos.y,d:x.d,t:0};}   // scelto da vicino senza cliccarlo: resta finché non ci si allontana
}
// B.O.R. nello spazio: l'originale raddrizzato sul pavimento ha zone nere; si mostra invece l'originale vero sopra la scena, nel riquadro (muto, segue il video che dà l'audio)
const evPV=document.createElement('video');evPV.id='evPiatto';evPV.muted=true;evPV.playsInline=true;evPV.preload='auto';document.body.appendChild(evPV);
function evPiatto(x,F){const R=EV.tw&&EV.tw.t<1?null:window.evRettangoloFit(x.id),u='data/eventi/'+x.orig.piatto;
  if(evPV._u!==u){evPV._u=u;evPV.src=u;}evPV._x=x;evPV._t=performance.now();
  const s=evPV.style;if(!R){s.opacity='0';return;}s.left=R.l+'px';s.top=R.t+'px';s.width=(R.r-R.l)+'px';s.height=(R.b-R.t)+'px';s.opacity=String(F.op);
  const v=F.v;if(evPV.readyState>=1&&Math.abs(evPV.currentTime-v.currentTime)>0.2)evPV.currentTime=v.currentTime;if(F.op>0&&!v.paused&&evPV.paused)evPV.play().catch(()=>{});if((v.paused||F.op===0)&&!evPV.paused)evPV.pause();}
setInterval(()=>{if(evPV._x&&performance.now()-evPV._t>400){evPV.style.opacity='0';if(!evPV.paused)evPV.pause();evPV._x=null;}},250);   // uscito dall'evento: sparisce
function evOrigTick(act){
  if(EV.og&&(!window.evOpen||window.evArc||!EV.on))EV.og=false;
  const og=EV.og,ord=og?[...EV.list].sort((a,b)=>b.d-a.d):null;   // tutti in originale: i vicini coprono i lontani
  for(const x of EV.list){if(og&&x.orig){evFrame(x);x.origOn=true;}else if(x!==act)x.origOn=false;const F=x.frame;if(!F||!x.orig)continue;
    let want=EV.on&&x.origOn?(x===EV.focus?1:og?x.t:Math.max(evVicino(x)*evTieni(x),x===EV.near?x.t:0)):0;if(og&&x!==act&&F.v.readyState<2)want=F.op;   // finché non è pronto restano le particelle
    F.v._m=og&&want>0&&!window.pgOpen&&!(EV.tw&&EV.focus&&x!==EV.focus);
    {const su=x.origOn||F.op>0,z=og?7+ord.indexOf(x)*2:7;F.mesh.renderOrder=su?z:4;x.fr.renderOrder=su?z+1:6;}   // copre le cornici degli altri
    F.op+=(want-F.op)*0.08;if(Math.abs(want-F.op)<0.004)F.op=want;
    {const c=F.m.uniforms.cl.value;if(x===EV.focus&&!EV.tw){const q=evRiquadro(),r=renderer.getPixelRatio(),H=renderer.domElement.height;c.set(q[0]*r,H-q[3]*r,q[2]*r,H-q[1]*r);}else c.set(-1e5,-1e5,1e5,1e5);}
    F.m.uniforms.op.value=F.op;F.mesh.visible=F.op>0;if(F.op>0)EV._busy=true;
    if(x.orig.piatto&&x===EV.focus){F.mesh.visible=false;evPiatto(x,F);}   // camera fissa (B.O.R.): l'originale vero, dritto, nel riquadro dello schermo
    x.m.uniforms.op.value*=1-Math.min(1,og&&x!==EV.focus?F.op/Math.max(0.02,x.op):F.op);} // con l'originale acceso i punti spariscono del tutto
}
// ---- accensione: nel Salone sempre, finita l'intro della stanza (cornici e particelle per vicinanza); "Mostra eventi" fa vedere tutte
// le cornici; dall'Archivio (evArc) si vede solo l'evento scelto ----
const evWant=()=>mode==='walk'&&ctx.type==='room'&&curKeyName==='salone'&&(window.archOpen?!!window.evArc:!!window.evOpen||(!roomIntroOn&&!guideOpen));
async function evSet(on){
  if(EV.pend||EV.fail)return;
  if(on){EV.pend=true;try{await evBuild();}catch(e){EV.fail=true;console.error(e);}EV.pend=false;
    const sal=SAL();if(EV.fail||!sal||!evWant())return;
    if(EV.g.parent!==sal.g)sal.g.add(EV.g);EV.g.visible=!window.__senzaEventi;}   // modalità video: niente finestre dei contenuti
  EV.on=on;
  if(!on){EV.solo=EV.sel=null;evHover(null);evUnfocus();}
}
const nEv=$('nEv');
window.evMenu=(on,auto)=>window.smartNav(()=>{   // apre/chiude "Eventi" nella barra
  on=!!on;if(on===!!window.evOpen)return;const aut=on?!!auto:EV.auto;EV.auto=!!(on&&auto);EV.look=on&&!auto;   // aut: aperto/chiuso da solo avvicinandosi a un evento
  if(on)window.archClose();
  window.evOpen=on;document.body.classList.toggle('evm',on);document.body.classList.toggle('eva',EV.auto);nEv.setAttribute('aria-pressed',on);
  if(!aut){rn.openF=rn.openR=false;rn.sel=null;}renderRNav();});   // se si apre o chiude da solo, il piano aperto a mano nella barra resta aperto
// porta davanti a un evento appena è pronto; con now ci si trova già lì. Si risolve quando il video si vede
window.evShow=(id,now)=>{EV.req=id;EV.reqT=now;if(window.archOpen)window.evArc=true;
  return new Promise(res=>{const T=performance.now();(function w(){const x=EV.focus;
    if((!EV.req&&x&&x.id===id&&x.vid.readyState>=2&&!x.vid.seeking)||performance.now()-T>6000)res();else setTimeout(w,30);})();});};
window.evVolo=id=>!!EV.req||!!EV.tw||!EV.focus||EV.focus.id!==id;   // non si è ancora arrivati davanti all'evento id
let evRz=0;addEventListener('resize',()=>{clearTimeout(evRz);evRz=setTimeout(()=>{if(EV.focus&&!EV.tw)evGo(EV.focus,0);},120);});   // resta a tutto schermo
// barra aperta da sola (evento vicino): il bottone Eventi non è attivo, e premendolo si mostrano tutti gli eventi
const evPremi=()=>{if(window.evOpen&&EV.auto)window.smartNav(()=>{EV.auto=false;EV.look=!EV.cur;document.body.classList.remove('eva');renderRNav();});
  else{if(window.evOpen)EV.no=EV.near||EV.sel;window.evMenu(!window.evOpen);}};
nEv.addEventListener('click',e=>{e.stopPropagation();evPremi();});
['nMac','logo'].forEach(id=>$(id).addEventListener('click',()=>window.evMenu(false),true));
addEventListener('keydown',e=>{if(/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))return;
  if(e.key==='Escape'&&window.evOpen){if(EV.focus)evUnfocus();else{EV.no=EV.cur;window.evMenu(false);}}});
// a ogni fotogramma: accesi solo dentro il Salone; scansione attenuata davanti a un evento
const _evPrevTick=siteTick;
siteTick=dt=>{
  _evPrevTick(dt);
  const want=evWant();if(want!==EV.on)evSet(want);
  if(EV.on){const sal=SAL();if(sal&&EV.g&&EV.g.parent!==sal.g)sal.g.add(EV.g);   // dopo clrG il gruppo va riagganciato
    if(EV.req){const x=EV.list.find(q=>q.id===EV.req);EV.req=null;EV.solo=x||null;evGo(x,EV.reqT);EV.look=false;}
    if(EV.look){EV.look=false;evLook();}
    if(!window.evOpen&&!window.archOpen&&(EV.focus||EV.sel)){EV.sel=null;evUnfocus();}}   // chiusa la barra si torna a girare liberi
  {const fermo=EV.on&&!!(window.evOpen||EV.focus||window.evArc);if(fermo)idleOn=false;else if(EV.fermo&&ctx.type==='room')idleOn=true;EV.fermo=fermo;}   // con gli eventi aperti la vista non ruota da sola
  {const st=ctx.type==='room'?curKeyName:'';if(st!==EV.st){EV.st=st;EV.passi=EV.clic=0;EV.vist=false;}   // i primi passi nella stanza
    const s=Math.hypot(walk.pos.x-(EV.ux||0),walk.pos.y-(EV.uy||0));EV.ux=walk.pos.x;EV.uy=walk.pos.y;
    if(st&&s<0.5&&!EV.tw&&!roomIntroOn&&!guideOpen)EV.passi+=s;
    if(EV.passi>EV_PASSI&&EV.clic!==1||EV.on&&(window.evOpen||window.archOpen))EV.vist=true;}
  evStep(dt);evAudio(dt);evSosta(dt);evBoxPos();
  const k=EV.on&&EV.cur?EV.cur.id+(EV.cur===EV.focus?'F':EV.cur.origOn?'*':''):'';   // aperto: Nello spazio / Originale si aggiornano sul posto (evBoxPos)
  if(k!==EV.navK){EV.navK=k;if(window.evOpen){if(EV.auto&&!EV.cur)window.evMenu(false);else renderRNav();}}
  if(EV.dimV>0){const sal=SAL();if(sal&&sal.m&&sal.m.uniforms.dimAmt)sal.m.uniforms.dimAmt.value+=EV.dimV;}
};
})();
