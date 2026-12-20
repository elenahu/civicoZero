
// ===== CHI SIAMO a pagine (richiesta di Elena, 19/12/2026) =====
// Un gesto di scroll = una pagina (come Partecipa). Dietro a ogni pagina le particelle formano un'immagine:
// 0 polvere della home · 1 un video originale fatto di particelle · 2 le stesse particelle costruiscono il Salone · 3 la facciata dell'intro · 4 polvere (da decidere).
// La polvere e la facciata sono proprio quelle della home: si prende in prestito il canvas #homeGL (window.facPg), come in Partecipa.
// Video e Salone sono un canvas three.js a parte (#cGl): ogni particella ha tre posti (polvere, pixel del video, punto del Salone) e va dall'uno all'altro con lo scroll.
(function(){
const C=$('pChi'),CV=$('cGl'),ST=$('cSt'),PG=[...C.querySelectorAll('.cpg')],SCR=$('cScr'),NP=PG.length;
const FERMO=matchMedia('(prefers-reduced-motion:reduce)').matches,PASSO=1500;   // ms di un passaggio da una pagina all'altra (come Partecipa)
const VIDEO='data/eventi/tango1.mp4';   // il video a punti degli eventi (figure scontornate): colore nella metà alta, trasparenza nella metà bassa
const N0=240000;   // particelle: sparse a caso sul video, come una nuvola di punti (niente griglia)
const lim=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ss=(a,b,x)=>{x=lim((x-a)/(b-a));return x*x*(3-2*x);},mix=(a,b,t)=>a+(b-a)*t;
let on=false,raf=0,tP=0,pos=0,goal=0,an=null;

// ---- facciata e polvere della home, prese in prestito ----
// per pagina: a comparsa della facciata, x esplosione, s polvere, o visibilità del canvas
const PS=1.35;   // misura di tutte le particelle, in px CSS (polvere, video, Salone, facciata): uguale ovunque, richiesta di Elena
const FAC_F=.1;   // quota dei punti della facciata disegnati: più rada, coerente con il resto
const FAC=[{a:0,x:1,s:1,o:1},{a:0,x:1,s:1,o:0},{a:0,x:1,s:1,o:0},{a:1,x:0,s:0,o:1},{a:0,x:1,s:1,o:1}];
const FG=()=>document.getElementById('homeGL');let tFG=0,FP=null;
function prendi(){clearTimeout(tFG);const c=FG();if(c&&c.parentNode!==ST)ST.appendChild(c);FP={a:0,x:1,s:1,f:FAC_F,ps:PS,off:false};window.facPg=FP;}
function lascia(){const via=()=>{const c=FG(),i=$('homeImg');if(c&&c.parentNode===ST)i.parentNode.insertBefore(c,i.nextSibling);if(window.facPg===FP)window.facPg=null;};
  clearTimeout(tFG);if($('home').classList.contains('out'))tFG=setTimeout(via,430);else via();}
function facciata(){if(!FP)return;if(window.facPg!==FP)window.facPg=FP;
  const i=Math.min(NP-2,Math.floor(pos)),e=ss(0,1,pos-i),a=FAC[i],b=FAC[i+1]||a;
  FP.a=mix(a.a,b.a,e);FP.x=mix(a.x,b.x,e);FP.s=mix(a.s,b.s,e);const o=mix(a.o,b.o,e);FP.off=o<.01;ST.style.setProperty('--fo',o.toFixed(3));}

// ---- particelle: video e Salone ----
let R=null,SC=null,CAM=null,M=null,V=null,VT=null,prep=false,rows=1,va=16/9,CN=null,RR=10,yaw=-53.6;
async function prepara(){
  if(prep)return;prep=true;
  try{
    while(!siteReady)await wait(120);
    V=document.createElement('video');V.muted=true;V.loop=true;V.playsInline=true;V.setAttribute('playsinline','');V.preload='auto';V.src=VIDEO;
    V.setAttribute('aria-hidden','true');V.style.cssText='position:fixed;left:0;top:0;width:2px;height:2px;opacity:0;pointer-events:none';document.body.appendChild(V);   // resta nel documento, se no si ferma
    await new Promise(r=>{if(V.readyState>=1)r();else{V.addEventListener('loadedmetadata',r,{once:true});V.addEventListener('error',r,{once:true});}});
    if(V.videoWidth&&V.videoHeight)va=V.videoWidth/(V.videoHeight/2);   // metà alta = immagine
    const cols=Math.round(Math.sqrt(N0*va));rows=Math.round(N0/cols);const N=cols*rows;
    // punti del Salone (le anteprime della mappa, già in memoria), nella posizione del sito
    const sal=[],v=new THREE.Vector3(),bb=new THREE.Box3();
    // il Salone vero (primo blocco dei punti della stanza, un milione di punti già mescolati), non l'anteprima della mappa (100.000, sembrava a pezzi)
    let full=null;try{const cm=await (await fetch('data/salone.json')).json();full=await decodeChunk(0,cm.chunks[0],cm,()=>{},'salone_');}catch(e){}
    for(const k in rooms){const r=rooms[k];if(rKey(r)!=='salone')continue;const g=full||r.proxyG||((r.g.children.find(c=>c.isPoints)||{}).geometry);if(!g)continue;r.g.updateMatrix();sal.push({g,M:r.g.matrix.clone()});if(full)break;}
    const tot=sal.reduce((a,s)=>a+s.g.attributes.position.count,0);
    const D=new Float32Array(N*3),VV=new Float32Array(N*2),SS=new Float32Array(N*3),CC=new Uint8Array(N*3),RN=new Float32Array(N*4),tanH=Math.tan(25*Math.PI/180);
    for(let i=0;i<N;i++){
      const z=-mix(3,30,Math.random());D[i*3]=(Math.random()*2-1)*-z*tanH*2.1;D[i*3+1]=(Math.random()*2-1)*-z*tanH*1.15;D[i*3+2]=z;   // polvere: sparsa davanti alla camera
      VV[i*2]=Math.random()-.5;VV[i*2+1]=Math.random()-.5;   // un punto a caso del video (niente griglia: deve sembrare una nuvola di punti come il resto del sito)
      for(let a=0;a<4;a++)RN[i*4+a]=Math.random();
      if(tot){let j=Math.floor(Math.random()*tot),s=0;while(j>=sal[s].g.attributes.position.count){j-=sal[s].g.attributes.position.count;s++;}
        const g=sal[s].g,pa=g.attributes.position,ca=g.attributes.color,k=ca&&ca.array instanceof Uint8Array?1:255;
        v.fromArray(pa.array,j*3).applyMatrix4(sal[s].M);SS[i*3]=v.x;SS[i*3+1]=v.y;SS[i*3+2]=v.z;bb.expandByPoint(v);
        for(let a=0;a<3;a++)CC[i*3+a]=ca?Math.min(255,ca.array[j*3+a]*k):160;}}
    if(tot){CN=bb.getCenter(new THREE.Vector3());RR=bb.getSize(new THREE.Vector3()).length()/2;}else{CN=new THREE.Vector3();SS.set(D);}
    R=new THREE.WebGLRenderer({canvas:CV,antialias:false,powerPreference:'high-performance'});R.setClearColor(0x121212,1);
    const G=new THREE.BufferGeometry(),at=(k,a,s,n)=>G.setAttribute(k,new THREE.BufferAttribute(a,s,!!n));
    at('position',SS,3);at('aD',D,3);at('aV',VV,2);at('aC',CC,3,1);at('aR',RN,4);
    VT=new THREE.VideoTexture(V);VT.minFilter=VT.magFilter=THREE.LinearFilter;VT.generateMipmaps=false;
    const u={uK1:0,uK2:0,uK3:0,uT:0,uVW:1,uVH:1,uVD:10,uVY:0,uPx:1,uMx:4,uMn:1,uTex:VT};for(const k in u)u[k]={value:u[k]};
    M=new THREE.ShaderMaterial({uniforms:u,depthWrite:false,vertexShader:`attribute vec3 aD,aC;attribute vec2 aV;attribute vec4 aR;
    uniform float uK1,uK2,uK3,uT,uVW,uVH,uVD,uVY,uPx,uMx,uMn;uniform sampler2D uTex;varying vec3 vC;
    void main(){float r=aR.x;
     float e1=smoothstep(r*.45,r*.45+.55,uK1),e2=smoothstep(r*.45,r*.45+.55,uK2),e3=smoothstep(r*.45,r*.45+.55,uK3);
     vec3 d=aD+vec3(sin(uT*.21+aR.y*40.),cos(uT*.17+aR.z*40.),sin(uT*.19+aR.w*40.))*.12*(-aD.z*.1);
     vec2 vu=aV+.5;vec3 tc=texture2D(uTex,vec2(vu.x,.5+vu.y*.5)).rgb;float al=texture2D(uTex,vec2(vu.x,vu.y*.5)).r;
     vec3 v=vec3(aV.x*uVW,aV.y*uVH+uVY,-uVD+(aR.z-.5)*uVD*.08),s=(modelViewMatrix*vec4(position,1.)).xyz;
     vec3 p=mix(d,v,e1);p=mix(p,s,e2);p=mix(p,d*1.7,e3);
     p+=(aR.yzw-.5)*(sin(3.14159*e1)*1.6+sin(3.14159*e2)*2.6+sin(3.14159*e3)*2.6)*(1.+abs(p.z)*.06);   // un po' di vortice durante il passaggio
     gl_Position=projectionMatrix*vec4(p,1.);if(-p.z<.3)gl_Position=vec4(2.,2.,2.,1.);
     gl_Position.xy+=vec2(sin(uT*.7+aR.y*40.)+.5*sin(uT*1.6+aR.z*25.),cos(uT*.6+aR.z*40.)+.5*sin(uT*1.4+aR.w*25.))*.0045*gl_Position.w;   // sempre un po' in movimento, come la facciata
     float vv=smoothstep(.3,.6,al)*smoothstep(.03,.1,dot(tc,vec3(.3,.59,.11)));   // solo le persone ritagliate, e solo dove il video a punti ha un punto: fuori i punti spariscono
     vec3 c=mix(vec3(.45+.35*aR.w),min(tc*2.4*(.86+.28*aR.y)+.06,vec3(1.)),e1);c=mix(c,aC,e2);vC=c;
     gl_PointSize=uMn*mix(.65,1.35,aR.y)*mix(1.,vv,e1*(1.-e2));   // stessa misura ovunque (uMn = PS in px del canvas)
     if(gl_PointSize<.5)gl_Position=vec4(2.,2.,2.,1.);}`,
     fragmentShader:`varying vec3 vC;void main(){vec2 d=gl_PointCoord-.5;if(dot(d,d)>.25)discard;gl_FragColor=vec4(vC,1.);}`});
    const pt=new THREE.Points(G,M);pt.frustumCulled=false;SC=new THREE.Scene();SC.add(pt);
    CAM=new THREE.PerspectiveCamera(50,1,.1,800);CAM.up.set(0,0,1);
  }catch(e){console.warn('chi siamo 3D',e);prep=false;}
}
function punti(dt,now){
  const al=ss(0,.35,pos)*(1-ss(2.35,2.95,pos)),vis=al>.004&&!!R;
  if(CV._v!==vis){CV._v=vis;CV.style.visibility=vis?'visible':'hidden';}
  if(V){const gira=vis&&pos<2.4;if(gira&&V.paused)V.play().catch(()=>{});else if(!gira&&!V.paused)V.pause();}
  if(!vis)return;CV.style.opacity=al.toFixed(3);
  const w=innerWidth,h=innerHeight,pr=Math.min(devicePixelRatio||1,2);
  if(R._w!==w||R._h!==h||R._p!==pr){R._w=w;R._h=h;R._p=pr;R.setPixelRatio(pr);R.setSize(w,h,false);}
  if(!FERMO)yaw+=dt*2.2;   // il Salone gira piano
  const c=CAM,pit=10*Math.PI/180,   // il Salone visto quasi ad altezza d'occhi, dal basso
  yw=yaw*Math.PI/180,dd=RR*.55,   // da vicino: il Salone riempie lo schermo, come la facciata
  tanH=Math.tan(c.fov*Math.PI/360);
  c.aspect=w/h;c.position.set(CN.x+dd*Math.cos(pit)*Math.cos(yw),CN.y+dd*Math.cos(pit)*Math.sin(yw),CN.z+dd*Math.sin(pit));c.lookAt(CN.x,CN.y,CN.z-RR*.1);c.updateProjectionMatrix();c.updateMatrixWorld();   // proporzioni giuste; il Salone un po' più in alto, sopra al testo
  // il video: a tutto schermo
  const u=M.uniforms,D=u.uVD.value,Hv=2*D*tanH;let vw=Hv*c.aspect,vh=vw/va;if(vh<Hv){vh=Hv;vw=vh*va;}   // a tutto schermo (riempie, con le sue proporzioni)
  u.uVW.value=vw;u.uVH.value=vh;u.uVY.value=0;
  const pxu=h*pr/Hv,sp=vh/rows*pxu;u.uPx.value=sp*.95*D;u.uMx.value=Math.max(2,sp*3);u.uMn.value=PS*pr;   // uMn = misura di tutti i punti
  u.uK1.value=lim(pos);u.uK2.value=lim(pos-1);u.uK3.value=lim(pos-2);u.uT.value=now/1000;
  R.render(SC,c);
}

// ---- testi: la pagina che va sale e sfuma, quella che arriva sale da sotto ----
function testi(){const vh=innerHeight;
  PG.forEach((p,k)=>{const d=k-pos,o=1-ss(.12,.5,Math.abs(d));p.style.opacity=o.toFixed(3);p.style.visibility=o>.004?'visible':'hidden';p.style.transform='translate3d(0,'+(d*vh*.35).toFixed(1)+'px,0)';const n=Math.abs(d)>.5;if(p.inert!==n)p.inert=n;});
  SCR.style.opacity=(1-ss(.05,.3,pos)).toFixed(3);}   // solo nella prima pagina

// ---- un gesto = una pagina ----
function vai(k){k=Math.round(lim(k,0,NP-1));if(k===goal&&!an)return;goal=k;if(FERMO){pos=k;an=null;return;}an={t0:performance.now(),p0:pos,p1:k};}
let wT=0,wV=0,wUso=false,toY=null;
C.addEventListener('wheel',e=>{if(!on||e.ctrlKey||!e.deltaY)return;e.preventDefault();
  const d=e.deltaY*(e.deltaMode===1?30:e.deltaMode===2?innerHeight:1),a=Math.abs(d),now=performance.now();
  if(now-wT>160||a>wV*1.6+12)wUso=false;   // pausa o nuova spinta = gesto nuovo; l'inerzia dello stesso gesto non conta
  wT=now;wV=a>wV?a:wV*.85+a*.15;if(an){wUso=true;return;}if(wUso||a<3)return;wUso=true;vai(goal+(d>0?1:-1));},{passive:false});
C.addEventListener('touchstart',e=>{toY=e.touches.length===1?e.touches[0].clientY:null;},{passive:true});
C.addEventListener('touchmove',e=>{if(e.cancelable)e.preventDefault();if(toY==null||an)return;const d=toY-e.touches[0].clientY;if(Math.abs(d)>28){toY=null;vai(goal+(d>0?1:-1));}},{passive:false});
window.chiKey=e=>{if(!on)return false;
  const k=e.key,giu=/^(ArrowDown|PageDown)$/.test(k)||k===' '&&!e.target.closest('button,a'),su=/^(ArrowUp|PageUp)$/.test(k);
  if(giu||su){e.preventDefault();vai(goal+(giu?1:-1));return true;}
  if(k==='Home'||k==='End'){e.preventDefault();vai(k==='Home'?0:NP-1);return true;}return false;};

function giro(now){raf=requestAnimationFrame(giro);const dt=Math.min(.05,(now-tP)/1000);tP=now;if(document.hidden)return;
  if(an){const u=Math.min(1,(now-an.t0)/PASSO);pos=an.p0+(an.p1-an.p0)*(.5-Math.cos(Math.PI*u)/2);if(u>=1){pos=an.p1;an=null;}}
  testi();facciata();punti(dt,now);}
window.chiOn=()=>{if(on)return;on=true;pos=goal=0;an=null;prendi();prepara();tP=performance.now();testi();facciata();raf=requestAnimationFrame(giro);};
window.chiOff=()=>{if(!on)return;on=false;cancelAnimationFrame(raf);raf=0;an=null;if(V&&!V.paused)V.pause();lascia();};
})();
// la pagina può essere già aperta (indirizzo #chi-siamo) prima che questo file sia letto
if(!document.getElementById('pChi').hidden&&window.chiOn)window.chiOn();

// ===== finestre strette (richiesta di Viola 20/12/2026): i titoli Druk su una riga non devono uscire dallo schermo.
// Si calcola un unico fattore per Chi siamo e uno per le prime tappe di Partecipa (la riga più lunga deve stare tra i margini)
// e lo si applica sia ai titoli (120 px × fattore) sia ai testi sotto (--fk), così tutto rimpicciolisce insieme e le proporzioni restano.
(function(){
  const mc=document.createElement('canvas').getContext('2d');
  const righe=h=>{const L=[''];h.childNodes.forEach(n=>{if(n.nodeName==='BR')L.push('');else L[L.length-1]+=n.textContent;});return L.map(t=>t.trim().toUpperCase()).filter(Boolean);};
  function fattore(sel){const fam=getComputedStyle(document.documentElement).getPropertyValue('--flogo')||'Impact';mc.font='900 120px '+fam;
    const mg=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--mg'))||16;let w=0;
    document.querySelectorAll(sel).forEach(h=>righe(h).forEach(t=>{w=Math.max(w,mc.measureText(t).width);}));
    return w?Math.min(1,(innerWidth-2*mg)/(w*1.02)):1;}
  function adatta(){const c=document.getElementById('pChi'),p=document.getElementById('pPart');
    if(c)c.style.setProperty('--fk',fattore('#pChi .cpg h1,#pChi .cpg h2').toFixed(4));
    if(p)p.style.setProperty('--fk',fattore('#pPart .pq h1').toFixed(4));}
  addEventListener('resize',adatta);(document.fonts&&document.fonts.ready||Promise.resolve()).then(adatta);adatta();
  new MutationObserver(adatta).observe(document.body,{subtree:true,attributes:true,attributeFilter:['hidden']});
})();
