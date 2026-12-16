
// ===== EVENTI NEL SALONE =====
// Video di eventi reali (figure scontornate, nuvola di punti 2D) collocati nello spazio del Salone, come filtro.
// Dati: data/eventi_salone.json (coordinate della scansione del salone) · video: data/eventi/ (colore sopra, alfa sotto)
// e data/eventi/originali/. Si accende con "Mostra eventi" (solo nel Salone).
(function(){
const EV_AR='<svg class="ar" viewBox="0 0 7 7" aria-hidden="true"><use href="#ic-ar"/></svg>';
function evLbl(b,t){b.innerHTML=EV_AR;b.appendChild(document.createTextNode(t));}
// interfaccia: bottoni in basso a destra, didascalia in basso a sinistra
const evUI=document.createElement('div');evUI.id='evUI';evUI.hidden=true;
evUI.innerHTML='<div id="evHint" hidden>Cammina nel salone: gli eventi compaiono quando ti avvicini</div>'
 +'<button id="btnTourX" class="evb" type="button" hidden aria-label="Esci dal percorso guidato" title="Esci dal percorso guidato"><svg class="cx" viewBox="0 0 7 7" aria-hidden="true"><path d="M.6.6l5.8 5.8M6.4.6L.6 6.4" fill="none" stroke="currentColor" stroke-width=".9"/></svg></button>'
 +'<button id="btnNext" class="evb" type="button" hidden></button>'
 +'<button id="btnEventi" class="evb" type="button" aria-pressed="false"></button>';
document.body.appendChild(evUI);
const evCapEl=document.createElement('div');evCapEl.id='evCap';evCapEl.hidden=true;document.body.appendChild(evCapEl);
evLbl($('btnEventi'),'Mostra eventi');evLbl($('btnNext'),'Percorso guidato');
const EV={g:null,list:[],on:false,raf:0,loading:null,cur:null,focus:null,idx:-1,tw:null,dim:0,dimV:0,fov0:null};
const EV_LONTANO=18,EV_MEDIO=9,EV_VICINO=5,EV_PIENO=3,EV_ORIG_D=1.2;
const EV_OP_LONTANO=0.2,EV_OP_VICINO=0.5,EV_ORIG_MAX=0.22,EV_CORNICE=0.55; // opacità (EV_CORNICE = rettangoli)
function evPtsOp(d){ // opacità del video a punti in base alla distanza
  if(d>=EV_LONTANO)return 0;
  if(d>=EV_MEDIO)return EV_OP_LONTANO*(EV_LONTANO-d)/(EV_LONTANO-EV_MEDIO);
  if(d>=EV_VICINO)return EV_OP_LONTANO+(EV_OP_VICINO-EV_OP_LONTANO)*(EV_MEDIO-d)/(EV_MEDIO-EV_VICINO);
  if(d>=EV_PIENO)return EV_OP_VICINO;
  if(d>=EV_PIENO-0.6)return EV_OP_VICINO+(1-EV_OP_VICINO)*(EV_PIENO-d)/0.6; // ai 3 m sale al pieno in pochi passi
  return 1;}
function evOrigOp(d){ // opacità del video originale in base alla distanza
  if(d>=EV_VICINO)return 0;if(d<=EV_ORIG_D)return EV_ORIG_MAX;
  return EV_ORIG_MAX*(EV_VICINO-d)/(EV_VICINO-EV_ORIG_D);}
function evCornice(W,H){ // rettangolo: linea rossa sottile (1 px)
  const w=W/2,h=H/2,g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute([-w,-h,0, w,-h,0, w,h,0, -w,h,0],3));
  return new THREE.LineLoop(g,new THREE.LineBasicMaterial({color:0xc50a0a,transparent:true,opacity:0,depthWrite:false}));}
function evMake(e){
  const v=e.video,f=e.figure[0];
  const vid=document.createElement('video');
  vid.src='data/eventi/'+v.file;vid.muted=true;vid.loop=true;vid.playsInline=true;vid.setAttribute('playsinline','');vid.preload='auto';
  const tex=new THREE.VideoTexture(vid);tex.minFilter=THREE.LinearFilter;tex.magFilter=THREE.LinearFilter;tex.generateMipmaps=false;
  const m=new THREE.ShaderMaterial({uniforms:{map:{value:tex},op:{value:0},dens:{value:0},res:{value:new THREE.Vector2(v.w,v.h)},sh:{value:new THREE.Vector2(0,0)}},transparent:true,depthWrite:false,side:THREE.DoubleSide,
    vertexShader:`varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader:`uniform sampler2D map;uniform float op,dens;uniform vec2 res,sh;varying vec2 vU;
    float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    void main(){if(h(floor(vU*res/2.0))>dens)discard; // da lontano restano pochi punti, vicino tutti
    vec2 u=vec2(vU.x+sh.x/res.x,vU.y-sh.y/res.y); // spostamento che lo tiene allineato all'originale fermo
    if(u.x<0.0||u.x>1.0||u.y<0.0||u.y>1.0)discard;
    vec3 c=texture2D(map,vec2(u.x,0.5+u.y*0.5)).rgb;float a=texture2D(map,vec2(u.x,u.y*0.5)).r;
    a=smoothstep(0.1,0.6,a)*op;if(a<0.01)discard;gl_FragColor=vec4(c*1.15,a);}`});
  const s=v.altezza_m/v.h,ay=v.aspetto_y||1,W=v.w*s,H=v.h*s*ay; // aspetto_y: per i video stirati in verticale
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(W,H),m);mesh.renderOrder=5;mesh.frustumCulled=false;
  // il piano guarda verso la camera originale (orientamento_yaw); il pixel (cx,piedi) va sul punto della figura
  const th=f.orientamento_yaw*Math.PI/180;
  const r=new THREE.Vector3(-Math.sin(th),Math.cos(th),0),up=new THREE.Vector3(0,0,1),n=new THREE.Vector3(Math.cos(th),Math.sin(th),0);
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
  const fr=evCornice(rect.W,rect.H);fr.matrixAutoUpdate=false;fr.matrix.copy(rect.M);fr.frustumCulled=false;fr.renderOrder=3;
  return {fr,rect,id:e.id,cam:e.camera,cap:e.didascalia||null,orig:(e.originale&&e.originale.file)?e.originale:null,pv:e.video,foot:new THREE.Vector3(f.x,f.y,f.z),vid,mesh,m,op:0,ax:f.x,ay:f.y,d:1e9};
}
function evBuild(){
  if(EV.loading)return EV.loading;
  EV.loading=(async()=>{
    const d=await (await fetch('data/eventi_salone.json',{cache:'no-store'})).json();
    EV.g=new THREE.Group();EV.g.visible=false;
    for(const e of d.eventi)if(e.video&&e.figure&&e.figure.length){const x=evMake(e);EV.list.push(x);EV.g.add(x.mesh);EV.g.add(x.fr);}
  })();
  return EV.loading;
}
const _evP=new THREE.Vector3();
function evDist(){ // distanza (in pianta) di chi naviga da ogni evento
  const G=EV.g.parent;G.updateMatrixWorld();_evP.copy(camera.position);G.worldToLocal(_evP);
  for(const x of EV.list)x.d=Math.hypot(x.ax-_evP.x,x.ay-_evP.y);
}
function evStep(){ // chiamata a ogni fotogramma da siteTick
    if(!EV.g)return;
    evTween();
    let act=null,near=1e9;
    if(EV.on&&EV.g.parent){evDist();
      // l'evento "corrente" (didascalia, guarda l'originale): quello inquadrato o il più vicino entro EV_VICINO
      if(EV.focus)act=EV.focus;else for(const x of EV.list)if(x.d<EV_VICINO&&x.d<near){near=x.d;act=x;}}
    EV.cur=act;
    $('evHint').hidden=!(EV.on&&!EV.focus&&EV.list.every(x=>x.d>=EV_LONTANO));
    EV.dimV+=((EV.focus?EV_SFONDO:0)-EV.dimV)*0.06;if(Math.abs(EV.dimV)<0.003&&!EV.focus)EV.dimV=0;
    let busy=false;
    for(const x of EV.list){
      const t=!EV.on?0:EV.focus?(x===EV.focus?1:0):evPtsOp(x.d); // nella vista guidata si vede solo l'evento inquadrato
      x.op+=(t-x.op)*0.08;if(Math.abs(t-x.op)<0.004)x.op=t;
      if(x.orig&&x.op>0){const tr=evTrack(x.orig,x.vid.currentTime);x.m.uniforms.sh.value.set(tr[0]-x.rect.tx,tr[1]-x.rect.ty);}
      x.m.uniforms.op.value=x.op;x.m.uniforms.dens.value=0.35+0.65*Math.min(1,x.op*1.6);x.mesh.visible=x.op>0;
      // cornice: sempre visibile con gli eventi accesi, più presente se è l'evento corrente
      const fo=!EV.on?0:EV.focus&&x!==EV.focus?EV_CORNICE*0.25:Math.min(1,EV_CORNICE*(x===act?1.7:1));x.fr.material.opacity+=(fo-x.fr.material.opacity)*0.08;x.fr.visible=x.fr.material.opacity>0.003;
      if(x.op>0&&x.vid.paused)x.vid.play().catch(()=>{});
      if(x.op===0&&!x.vid.paused)x.vid.pause();
      if(x.op>0||x.fr.visible)busy=true;}
    EV._busy=false;evOrigTick(act);if(EV._busy)busy=true;
    evCapTick(act);
    if(!EV.on&&!busy&&!EV.dimV)EV.g.visible=false;
}
// ---- "prossimo evento": porta chi naviga nel punto da cui è stato girato il video ----
const EV_SFONDO=0.7,EV_VOLO=2.4; // quanto si scurisce la scansione (0-1), durata del volo in secondi
const evAng=a=>Math.atan2(Math.sin(a),Math.cos(a));
const evProj=()=>{camera.updateProjectionMatrix();uni.scale.value=renderer.domElement.height/(2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2)));};
function evFov(c){ // fov verticale che corrisponde al fov orizzontale della camera originale
  return 2*Math.atan(Math.tan(c.fov_orizzontale*Math.PI/360)/camera.aspect)*180/Math.PI;}
function evNext(){
  if(!EV.on||!EV.list.length)return;
  if(!EV.focus)EV.idx=-1; // fuori dal percorso il pulsante lo fa (ri)cominciare dal primo
  evGo(EV.list[(EV.idx+1)%EV.list.length]);
}
function evExitTour(){EV.idx=-1;evUnfocus();evTourLabel();}
function evGo(x){ // vola nella camera da cui è stato girato il video x
  if(!EV.on||!x)return;
  if(mode!=='walk')setMode('walk');
  EV.idx=EV.list.indexOf(x);const c=x.cam,G=EV.g.parent;
  // camera davanti al fotogramma originale, alla distanza in cui lo inquadra tutto (con un po' di margine)
  const R=x.rect,C=new THREE.Vector3().setFromMatrixPosition(R.M),nrm=new THREE.Vector3().setFromMatrixColumn(R.M,2).normalize();
  const hf=c.fov_orizzontale*Math.PI/180,vf=2*Math.atan(Math.tan(hf/2)/camera.aspect);
  const D=1.12*Math.max(R.W/2/Math.tan(hf/2),R.H/2/Math.tan(vf/2));
  const p=C.clone().addScaledVector(nrm,D);G.updateMatrixWorld();G.localToWorld(p);
  const camYaw=Math.atan2(-nrm.y,-nrm.x);
  if(EV.fov0===null)EV.fov0=camera.fov;
  EV.focus=x;x.vid.currentTime=0; // il video riparte dall'inizio
  EV.tw={t:0,p0:walk.pos.clone(),p1:p,y0:walk.yaw,y1:walk.yaw+evAng(camYaw-walk.yaw),
    q0:walk.pitch,q1:0,f0:camera.fov,f1:evFov(c),T:performance.now()};
  evTourLabel();
}
function evTourLabel(){ // "Percorso guidato" finché non si parte, poi "Prossimo evento (2/6)"
  const n=EV.list.length,nx=EV.idx+2;
  evLbl($('btnNext'),EV.focus?(nx<=n?'Prossimo evento '+nx+'/'+n:'Ricomincia il percorso'):'Percorso guidato');
  $('btnTourX').hidden=!(EV.on&&EV.focus);
}
function evTween(){
  const w=EV.tw;if(!w)return;
  const t=Math.min(1,(performance.now()-w.T)/(EV_VOLO*1000)),e=t*t*(3-2*t);
  walk.pos.lerpVectors(w.p0,w.p1,e);walk.yaw=w.y0+(w.y1-w.y0)*e;walk.pitch=w.q0+(w.q1-w.q0)*e;
  camera.fov=w.f0+(w.f1-w.f0)*e;evProj();applyWalk();
  if(t>=1)EV.tw=null;
}
function evUnfocus(){ // chi naviga si muove: si torna alla vista normale
  if(!EV.focus&&EV.fov0===null)return;
  EV.focus=null;EV.tw=null;
  const f1=EV.fov0===null?camera.fov:EV.fov0,f0=camera.fov,z1=walk.z0+EYE,z0=walk.pos.z,T=performance.now();EV.fov0=null;
  const back=()=>{const t=Math.min(1,(performance.now()-T)/700),e=t*t*(3-2*t);
    camera.fov=f0+(f1-f0)*e;walk.pos.z=z0+(z1-z0)*e;evProj();applyWalk();if(t<1&&!EV.focus)requestAnimationFrame(back);};
  back();
  evTourLabel();
}
addEventListener('keydown',e=>{if(/^(Arrow|Key[WASDQE]$)/.test(e.code)&&EV.focus)evUnfocus();});
canvas.addEventListener('wheel',()=>{if(EV.focus)evUnfocus();});
// clic su un video: si va nella sua camera (al posto del "vai in quel punto"); trascinare fa uscire dalla vista guidata
const _evRay=new THREE.Raycaster(),_evM=new THREE.Vector2();let evDown=null,evCurOn=false;
function evHit(e){
  if(!EV.on||!EV.g||!EV.g.parent||mode!=='walk')return null;
  const b=canvas.getBoundingClientRect();_evM.set((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1);
  _evRay.setFromCamera(_evM,camera);EV.g.updateMatrixWorld(true);
  const ms=EV.list.filter(x=>x.d<EV_LONTANO+5&&x!==EV.focus).map(x=>x.mesh);
  const h=_evRay.intersectObjects(ms,false)[0];return h?EV.list.find(x=>x.mesh===h.object):null;
}
canvas.addEventListener('pointerdown',e=>{evDown={x:e.clientX,y:e.clientY};});
addEventListener('pointermove',e=>{
  if(evDown&&e.buttons&&Math.hypot(e.clientX-evDown.x,e.clientY-evDown.y)>4){if(EV.focus)evUnfocus();return;}
  if(e.target!==canvas||e.buttons||!EV.on)return;
  const on=!!evHit(e);
  if(on){canvas.style.cursor='pointer';evCurOn=true;}
  else if(evCurOn){evCurOn=false;canvas.style.cursor='';try{curRot=null;}catch(_){}}
},{passive:true});
addEventListener('pointerup',e=>{
  const d=evDown;evDown=null;if(e.target!==canvas||!d||Math.hypot(e.clientX-d.x,e.clientY-d.y)>6)return;
  const x=evHit(e);
  if(x){e.stopPropagation();evGo(x);}          // il clic non fa anche camminare
  else if(EV.focus)evUnfocus();                // clic sul pavimento: si esce dal percorso e si cammina
},true);
// ---- didascalie: sotto l'evento visibile; cliccando si apre il video originale al minutaggio giusto ----
let evCapId=null;
function evCapTick(x){
  const el=$('evCap');
  if(!x||!x.cap||x.op<0.05||!EV.on){el.hidden=true;return;}
  if(evCapId!==x.id){evCapId=x.id;const c=x.cap;
    el.innerHTML='';[c.tempo,c.fonte,c.titolo,c.anno].forEach((t,i)=>{const s=document.createElement('span');s.textContent=t;if(i===2)s.className='t';el.appendChild(s);});
    if(x.orig){const g=document.createElement('button');g.type='button';g.className='evb go'+(x.origOn?' on':'');g.innerHTML=EV_AR;g.appendChild(document.createTextNode(x.origOn?'Torna ai punti':'Guarda l’originale'));g.onclick=evOpenOrig;el.appendChild(g);}}
  el.hidden=false;el.style.opacity=Math.min(1,x.op*1.4).toFixed(2);
}
// il video originale compare sullo stesso piano del video a punti, allineato pixel per pixel:
// pixel del video a punti = pixel originale*(sx,sy) + (tx,ty), con tx,ty che cambiano nel tempo (misurati, in originale.k)
function evFrame(x){
  if(x.frame)return x.frame;
  const o=x.orig,pv=x.pv;
  const v=document.createElement('video');v.src='data/eventi/'+o.file;v.loop=true;v.muted=true;v.playsInline=true;v.setAttribute('playsinline','');v.preload='auto';
  const tex=new THREE.VideoTexture(v);tex.minFilter=THREE.LinearFilter;tex.generateMipmaps=false;
  const m=new THREE.ShaderMaterial({uniforms:{map:{value:tex},op:{value:0}},transparent:true,depthWrite:false,side:THREE.DoubleSide,
    vertexShader:`varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader:`uniform sampler2D map;uniform float op;varying vec2 vU;
    void main(){gl_FragColor=vec4(texture2D(map,vU).rgb,op);}`}); // fotogramma intero, bordi netti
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
function evOpenOrig(){ // clic sulla didascalia: accende/spegne l'originale
  const x=EV.cur;if(!x||!x.orig)return;
  const F=evFrame(x);x.origOn=!x.origOn;
  if(x.origOn){F.v.muted=false;const go=()=>{F.v.currentTime=x.vid.currentTime||0;F.v.play().catch(()=>{});};
    if(F.v.readyState>=1)go();else F.v.addEventListener('loadedmetadata',go,{once:true});}
  evCapId=null;
}
function evOrigTick(act){
  for(const x of EV.list){if(!x.orig)continue;
    if(x!==act)x.origOn=false;
    // da vicino l'originale affiora appena (evOrigOp); cliccando "guarda l'originale" diventa pieno
    const want=!EV.on||(EV.focus&&x!==EV.focus)?0:(x.origOn?1:evOrigOp(x.d));
    if(want>0&&!x.frame)evFrame(x);
    const F=x.frame;if(!F)continue;
    F.op+=(want-F.op)*0.06;if(Math.abs(want-F.op)<0.003)F.op=want;
    F.m.uniforms.op.value=F.op;F.mesh.visible=F.op>0;
    const pieno=Math.max(0,(F.op-EV_ORIG_MAX)/(1-EV_ORIG_MAX));
    x.m.uniforms.op.value*=1-0.9*pieno; // i punti lasciano il posto all'originale solo quando è acceso a mano
    if(F.op>0){EV._busy=true;
      if(!x.origOn&&!F.v.muted)F.v.muted=true; // l'audio solo quando l'originale è acceso a mano
      if(F.v.paused&&F.v.readyState>=1){F.v.currentTime=x.vid.currentTime||0;F.v.play().catch(()=>{});}
      // l'originale segue lo stesso tempo del video a punti
      if(!F.v.paused&&Math.abs(F.v.currentTime-x.vid.currentTime)>0.25&&x.vid.currentTime<(F.v.duration||1e9))F.v.currentTime=x.vid.currentTime;
}
    if(F.op===0&&!F.v.paused)F.v.pause();}
}
async function evSet(on){
  const b=$('btnEventi');
  if(on){b.disabled=true;evLbl(b,'Carico eventi…');await evBuild();b.disabled=false;
    const sal=SAL();if(!sal){evLbl(b,'Mostra eventi');return;}
    if(EV.g.parent!==sal.g)sal.g.add(EV.g);
    EV.g.visible=true;}
  EV.on=on;b.setAttribute('aria-pressed',on);b.classList.toggle('on',on);evLbl(b,on?'Nascondi eventi':'Mostra eventi');
  if(on){EV.idx=-1;evTourLabel();idleOn=false;}   // con gli eventi accesi la vista non ruota da sola
  else{$('evCap').hidden=true;evCapId=null;$('evHint').hidden=true;evUnfocus();if(ctx.type==='room')idleOn=true;}
  $('btnNext').hidden=!on;$('btnTourX').hidden=true;
}
$('btnEventi').onclick=()=>evSet(!EV.on);
$('btnNext').onclick=evNext;
$('btnTourX').onclick=evExitTour;
addEventListener('keydown',e=>{if(e.code==='KeyV'&&!evUI.hidden&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))evSet(!EV.on);});
// a ogni fotogramma: visibile solo dentro il Salone; scansione attenuata nella vista guidata
const _evPrevTick=siteTick;
siteTick=dt=>{
  _evPrevTick(dt);
  const inSal=mode==='walk'&&ctx.type==='room'&&curKeyName==='salone'&&!window.archOpen;
  if(evUI.hidden===inSal)evUI.hidden=!inSal;
  if(!inSal&&EV.on)evSet(false);
  if(EV.on){const sal=SAL();if(sal&&EV.g&&EV.g.parent!==sal.g)sal.g.add(EV.g);idleOn=false;}  // dopo clrG il gruppo va riagganciato
  evStep();
  if(EV.dimV>0){const sal=SAL();if(sal&&sal.m&&sal.m.uniforms.dimAmt)sal.m.uniforms.dimAmt.value+=EV.dimV;}
};
})();
