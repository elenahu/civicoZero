/* Home: facciata del Macao come nuvola di punti con leggero effetto di profondita'.
   Muovi il mouse (o trascina col dito sul telefono): la facciata segue il puntatore. */
(function(){
const home=document.getElementById('home'),img=document.getElementById('homeImg');
if(!home)return;
const cv=document.createElement('canvas');cv.id='homeGL';
cv.style.cssText='position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity 1.2s';
home.insertBefore(cv,img.nextSibling);
const gl=cv.getContext('webgl',{antialias:false,alpha:false});
if(!gl)return;img.style.display='none';                       // senza WebGL resta l'immagine
// Vista dalla strada: la facciata intera, vista da lontano, come in Blender.
const ZOOM=0,ZOOM_T=18;   // zoom in lento verso la porta (centro schermo): +30% in 18 s
const APP_T=11;   // secondi (audio) alla comparsa completa = inizio 3° sottotitolo (68 s - 54 s)
const MAXYAW=0.16, MAXPITCH=0.07;
const CAMX=-3.0, CAMZ=-0.5, BASEYAW=-0.45, BASEPITCH=-0.1;   // punto di vista in basso a sinistra, vista laterale    // rotazione col mouse (radianti)
const PAN=0.0;                       // metri di spostamento laterale col mouse
const DIST=5.8;                      // distanza dalla facciata in metri
const PITCH0=-0.04;const ZOFF=0;const EYE=0.9;                       // altezza degli occhi in metri
const FOV=30;                        // gradi (verticale)
let STR=/[?&]fac=stanze/.test(location.search);const PT_R=0.009;   // STR: aspetto delle stanze: solo con ?fac=stanze o tasto P
window.addEventListener('keydown',e=>{if(e.code==='KeyP'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!/INPUT|TEXTAREA/.test((e.target&&e.target.tagName)||''))STR=!STR;});
const PT=0.0034;                      // dimensione dei punti in metri
const FRAC=1.0;                     // quota dei punti della facciata disegnata
const F=1/Math.tan(FOV*Math.PI/360);
const vs=`attribute vec3 p;attribute vec3 c;uniform vec3 ctr;uniform vec2 yp;uniform float asp;uniform float D,sz;uniform float scl;uniform float uD;uniform float uA;uniform float kp;uniform float uZ;uniform float uT;uniform float uS;uniform float uR;uniform float uX;uniform float uPS;varying vec3 v;
void main(){float j1=fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453),j2=fract(sin(dot(p,vec3(39.346,11.135,83.155)))*24634.6345),j3=fract(sin(dot(p,vec3(26.651,63.721,91.337)))*27182.8183);if(uD>0.5)j1*=0.015;vec3 q=p-ctr+vec3(0.0,D,0.0)+((uD>0.5)?(vec3(j3,j1,j2)-0.5)*2.0*(0.01+0.1*j2*j2*j2*j2):(uR>0.5?(vec3(j1,j2,j3)-0.5)*0.045:(vec3(j1,j2,j3)-0.5)*vec3(0.012,0.04,0.012)));float mvA=0.0;float fl=0.0;if(uX>0.0&&uD<0.5)q+=(vec3(j3,j1,j2)-0.5)*uX*uX*vec3(15.0,9.0,11.0)+vec3(sin(uT*0.5+j2*30.0),sin(uT*0.4+j3*30.0),sin(uT*0.45+j1*30.0))*0.12*uX;q+=vec3(sin(uT*0.8+j1*40.0)+0.5*sin(uT*1.7+j2*25.0),sin(uT*0.6+j2*40.0)+0.5*sin(uT*1.3+j3*25.0),sin(uT*0.9+j3*40.0)+0.5*sin(uT*1.9+j1*25.0))*0.16*mvA;{float s1=fract(sin(j1*437.585+1.7)*24634.6345),s2=fract(sin(j2*913.131+5.3)*43758.5453),s3=fract(sin(j3*671.917+9.1)*27182.8183);s1=fract(sin(s1*127.1+s2*311.7)*43758.5453);s2=fract(sin(s2*269.5+s3*183.3)*24634.6345);s3=fract(sin(s3*419.2+s1*371.9)*27182.8183);float Zs=D*(0.6+0.8*s2);vec3 sc=vec3((s3-0.5)*2.3*asp*Zs/${F.toFixed(4)},Zs,(s1-0.5)*2.3*Zs/${F.toFixed(4)});sc+=vec3(sin(uT*0.09+s1*40.0)+0.5*sin(uT*0.21+s2*20.0),sin(uT*0.07+s2*40.0)+0.5*sin(uT*0.17+s3*20.0),sin(uT*0.08+s3*40.0)+0.5*sin(uT*0.19+s1*20.0))*0.12*Zs;fl=step(fract(sin(dot(vec3(s1,s2,s3),vec3(12.9898,78.233,37.719)))*43758.5453),0.0015)*uS;q=mix(q,sc,fl);}float lum=dot(c,vec3(0.33));float pr=clamp(uA,0.0,1.0);pr=pr*pr*(3.0-2.0*pr);float key=0.82*j2+0.18*(1.0-lum);float tk=smoothstep(key*0.9,key*0.9+0.22,pr*1.12);float cy=cos(yp.x),sy=sin(yp.x),cp=cos(yp.y),sp=sin(yp.y);
 vec3 r=vec3(q.x*cy+q.y*sy,-q.x*sy+q.y*cy,q.z);        // rotazione intorno a z (yaw)
 r=vec3(r.x,r.y*cp-r.z*sp,r.y*sp+r.z*cp);               // pitch intorno a x
 float Z=r.y;gl_Position=vec4(r.x*${F.toFixed(4)}*uZ/asp,r.z*${F.toFixed(4)}*uZ,(Z-1.2),Z);
 gl_PointSize=(uR>0.5)?clamp(uZ*sz*scl/Z*mix(0.2,1.0,smoothstep(1.0,9.0,Z))*mix(1.0,0.72,smoothstep(7.0,22.0,Z))*(0.65+0.7*j1),1.5,40.0):clamp(uZ*sz*scl/Z*mix(0.6,1.0,smoothstep(1.0,9.0,Z))*(0.62+0.76*j1),2.0,40.0);v=(uR>0.5)?c*(0.86+0.28*j2):min(c*(0.9+0.4*j2)*1.1,vec3(1.0));{float g0=dot(v,vec3(0.33));v=clamp(mix(vec3(g0),v,mix(1.5,1.0,uR)),0.0,1.0);v.r-=max(v.r-v.g,0.0)*0.6*(1.0-uR);v.b=mix(v.b,min(v.b,v.g),0.35*(1.0-uR));}if(j3>kp)gl_Position=vec4(2.0,2.0,2.0,1.0);if(p.y>-1.6&&p.y<7.0&&p.z<2.3&&j2>0.1)gl_Position=vec4(2.0,2.0,2.0,1.0);gl_PointSize*=mix(1.0,0.4+0.8*abs(sin(uT*1.1+j2*30.0)),mvA*0.7);if(mvA>0.01&&fract(uT*0.13+j3*7.0)>1.0-0.4*mvA)gl_Position=vec4(2.0,2.0,2.0,1.0);gl_PointSize*=mix(0.45,1.0,max(tk,fl*0.6));gl_PointSize=min(gl_PointSize,mix(40.0,7.0,min(1.0,uX*3.0)));if(uPS>0.0){gl_PointSize=uPS*(0.65+0.7*j1);gl_Position.xy+=vec2(sin(uT*0.7+j1*40.0)+0.5*sin(uT*1.6+j2*25.0),cos(uT*0.6+j2*40.0)+0.5*sin(uT*1.4+j3*25.0))*0.0045*gl_Position.w;}{float g=dot(v,vec3(0.33));v=clamp(mix(vec3(g),v,1.0+1.8*fl),0.0,1.0);}v*=mix(0.42,1.0,max(pr,fl*0.35));v*=mix(1.0,mix(0.55,0.9,uR),smoothstep(8.0,17.0,Z));if(tk<=0.0&&fl<0.01)gl_Position=vec4(2.0,2.0,2.0,1.0);}`;
const fs=`precision mediump float;varying vec3 v;void main(){if(length(gl_PointCoord-0.5)>0.5)discard;gl_FragColor=vec4(v,1.0);}`;
function sh(t,s){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(o);return o}
let pr;try{pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,vs));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,fs));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw gl.getProgramInfoLog(pr);}catch(e){console.warn('facciata3d',e);return}
gl.useProgram(pr);
const LC={},L=n=>n in LC?LC[n]:(LC[n]=gl.getUniformLocation(pr,n));
let N=0,M=0,ctr=[0,0,0],ready=false;
Promise.all([fetch('data/facciata.json').then(r=>r.json()),fetch('data/facciata.bin').then(r=>r.arrayBuffer())]).then(([m,buf])=>{
  N=m.count;const q=new Int16Array(buf,0,N*3),col=new Uint8Array(buf,N*6,N*3);
  const mn=m.min,mx=m.max;const fp=[],fc=[];
  let sd=12345;const R=()=>{sd=(sd+0x6D2B79F5)|0;let t=Math.imul(sd^(sd>>>15),1|sd);t=(t+Math.imul(t^(t>>>7),61|t)^t)>>>0;return ((t^(t>>>14))>>>0)/4294967296;};
  const add=(x,y,z,r,g,b,k)=>{const n=(R()-0.5)*k;fp.push(x,y,z);fc.push(Math.max(0,Math.min(255,r+n)),Math.max(0,Math.min(255,g+n)),Math.max(0,Math.min(255,b+n)));};
  const X0=-7.1,X1=5.3,YF=-3.3;
  // strada e marciapiede (piu' radi con la distanza)
  for(let i=0;i<520000;i++){const d=Math.pow(R(),2.3)*58;const y=YF-d;const x=(R()-0.5)*(40+d*1.6);
    const wk=d<3.2; if(wk)add(x,y,0,128,122,114,40);else{const l=(Math.abs(Math.sin(x*0.9))>0.99&&d>9&&d<10)?150:0;add(x,y,0,66+l,66+l,70+l,30);}}
  // terreno vicino a chi guarda (riempie la parte bassa dello schermo)
  for(let i=0;i<380000;i++){const y=-9.2+R()*6,x=(R()-0.5)*(26+(y+9.2)*3);add(x,y,0,70,70,74,30);}
  // interno dell'edificio dietro i vuoti: pavimento, soffitto, pareti, fondo
  for(let i=0;i<7000;i++){const x=X0+R()*(X1-X0),y=-0.6+R()*7.2,z=R()*3.95;
    const w=R();let px=x,py=y,pz=z;
    if(w<0.28)pz=0.02;else if(w<0.5)pz=3.9;else if(w<0.8)py=6.6;else if(w<0.9)px=X0+0.2;else px=X1-0.2;
    const sh=0.36+0.18*R();add(px,py,pz,150*sh*0.8,128*sh*0.8,108*sh*0.8,34);}
  // pavimento sotto il portico e davanti al portone
  for(let i=0;i<90000;i++){add(X0+R()*(X1-X0),-3.45+R()*3.0,R()*0.05,150,142,130,36);}
  // loggia: fondo piu' vicino e soffitto basso
  for(let i=0;i<3000;i++){const x=X0+R()*(X1-X0),z=R()*3.95;add(x,-0.55,z,50,42,36,26);}
  // cielo: punti sparsi su una sfera lontana, piu' chiari all'orizzonte
  for(let i=0;i<300000;i++){const az=(R()-0.5)*2.4,el=0.12+Math.pow(R(),0.8)*1.2;const r=85;
    const x=(X0+X1)/2+r*Math.sin(az)*Math.cos(el),y=-3+r*Math.cos(az)*Math.cos(el),z=EYE+r*Math.sin(el);
    const t=Math.min(1,el/1.2);add(x,y,z,215-90*t,222-80*t,236-50*t,26);}
  M=fp.length/3;
  const pos=new Float32Array((N+M)*3);
  for(let i=0;i<N*3;i++){const a=i%3;pos[i]=(q[i]+32768)/65535*(mx[a]-mn[a])+mn[a];}
  pos.set(fp,N*3);const cc=new Uint8Array((N+M)*3);cc.set(col,0);cc.set(fc,N*3);
  ctr=[(mn[0]+mx[0])/2+1.55-0.07,-1.8,EYE+ZOFF];
  const mk=(d,loc,n,t,norm)=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);const l=gl.getAttribLocation(pr,loc);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,t,norm,0,0)};
  mk(pos,'p',3,gl.FLOAT,false);mk(cc,'c',3,gl.UNSIGNED_BYTE,true);
  gl.enable(gl.DEPTH_TEST);gl.clearColor(18/255,18/255,18/255,1);
  ready=true;cv.style.opacity=1;setTimeout(()=>{img.style.visibility='hidden'},1300);
}).catch(e=>console.warn('facciata3d',e));
// movimento: target in [-1,1], smorzato
let tA=0,started=false,tx=0,ty=0,cx=null,cy=0,drag=false,lx=0,ly=0,t0=performance.now();
let lastMv=-1e9,swW=1;
// Mai il vuoto ai lati dell'edificio: quanto si può ruotare dipende dalla larghezza della finestra.
// Per ogni angolo, dove finisce la facciata a destra e a sinistra (1 = metà altezza dello schermo), misurato sui punti.
const ANG=[-4.35,-3.5,-2.5,-1.5,-0.85,-0.5,0,0.5,0.85,1],BDX=[8.15,5.91,4.22,3.08,2.49,2.21,1.84,1.51,1.28,1.18],BSX=[0.94,1.51,2.26,3.17,3.91,4.36,5.09,6.04,6.86,7.27],OSC=0.85;
let LIM=[-4.35,1],limA=0;
function limiti(asp){if(asp===limA)return;limA=asp;const g=asp+0.1,n=ANG.length-1;let lo=ANG[0],hi=ANG[n];
  const X=(T,i)=>ANG[i]+(ANG[i+1]-ANG[i])*(g-T[i])/(T[i+1]-T[i]);
  for(let i=0;i<n;i++){if(BDX[i]>=g&&BDX[i+1]<g)hi=X(BDX,i);if(BSX[i]<g&&BSX[i+1]>=g)lo=X(BSX,i);}
  if(lo>hi)lo=hi=(lo+hi)/2;LIM=[lo,hi];}
const inLim=(v,m)=>{const a=LIM[0]+m,b=LIM[1]-m;return a>b?(a+b)/2:Math.max(a,Math.min(b,v));};
addEventListener('pointerdown',e=>{if(e.button>0)return;drag=true;lx=e.clientX;ly=e.clientY;});
addEventListener('pointermove',e=>{if(!started)return;
  if(e.pointerType==='mouse'){   // col mouse la facciata segue il puntatore, senza cliccare (richiesta di Viola 20/12/2026): sinistra-destra = gira entro i limiti, su-giù = inclina un po'
    conMouse=true;lastMv=performance.now();const m=(LIM[0]+LIM[1])/2,r=(LIM[1]-LIM[0])/2*.85;tx=inLim(m+(e.clientX/innerWidth*2-1)*r,0);ty=Math.max(-1.8,Math.min(1.2,(e.clientY/innerHeight*2-1)*1.2));lx=e.clientX;ly=e.clientY;return;}
  if(!drag)return;lastMv=performance.now();tx=inLim(inLim(tx,0)+(e.clientX-lx)*5.75/innerWidth,0);ty=Math.max(-1.8,Math.min(1.2,ty+(e.clientY-ly)*5.6/innerHeight));lx=e.clientX;ly=e.clientY;});
addEventListener('pointerup',()=>{drag=false});addEventListener('pointercancel',()=>{drag=false});
let _pt=0,xtra=0,odd=false,conMouse=false;   // conMouse: si usa il mouse, quindi niente oscillazione da sola (la facciata resta dove punta il mouse)
function frame(t){const _dt=_pt?Math.min(0.1,(t-_pt)/1000):0;_pt=t;if(started&&(drag||performance.now()-lastMv<400))xtra+=_dt*3.5;
  requestAnimationFrame(frame);
  document.body.classList.toggle('facdrag',started&&!home.classList.contains('out'));
  const pg=window.facPg;   // Partecipa: {a: comparsa 0-1, x: esplosione 0-1, s: polvere della home 0-1}
  if(!ready||document.hidden||(pg?pg.off:home.classList.contains('out')||window.pgOpen))return;
  // dietro la lista della home: ferma quando c'è il claim (non si vede), metà fotogrammi quando c'è solo la polvere, così lo scorrimento resta fluido
  if(!pg&&!started&&(window.homeCp===0||(!hovT&&hovCur<0.01&&(odd=!odd))))return;
  const dpr=Math.min(devicePixelRatio||1,2),W=Math.round(innerWidth*dpr),H=Math.round(innerHeight*dpr);
  if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;}
  const s=(t-t0)/1000,idle=Math.min(1,Math.max(0,1-Math.hypot(tx,ty)*4));
  swW+=((conMouse||drag||performance.now()-lastMv<1500?0:1)-swW)*0.012;limiti(W/H);const am=Math.min(OSC,(LIM[1]-LIM[0])/2),ax=pg?inLim(0,am)+Math.sin(s*0.2)*am:started?inLim(tx,swW*am)+swW*Math.sin(s*0.2)*am:inLim(0,am);if(cx===null)cx=ax;const ay=pg?Math.sin(s*0.13+1.0)*0.22:started?Math.max(-1.8,Math.min(1.2,ty+swW*Math.sin(s*0.13+1.0)*0.22)):0;   // fermo: oscilla piano; click e trascina per ruotare
  cx+=(ax-cx)*0.025;cy+=(ay-cy)*0.025;
  gl.viewport(0,0,W,H);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniform3fv(L('ctr'),[ctr[0]+cx*PAN+CAMX,ctr[1],ctr[2]+CAMZ]);gl.uniform2f(L('yp'),BASEYAW-cx*MAXYAW,PITCH0+BASEPITCH+cy*MAXPITCH);
  {let el=started?(t-tA)/1000:0;const ck=window.introClock&&window.introClock();if(ck!=null&&started&&!skipped)el=Math.max(0,ck);if(started)el+=xtra;hovCur+=(hovT-hovCur)*(hovT>hovCur?0.018:0.04);gl.uniform1f(L('uT'),s);if(!pg)sCur+=((started?0:1)-sCur)*0.02;gl.uniform1f(L('uS'),pg?pg.s:sCur);gl.uniform1f(L('uX'),pg?pg.x:0);gl.uniform1f(L('uPS'),pg&&pg.ps?pg.ps*dpr:0);   /* Chi siamo: tutti i punti della stessa misura (px CSS) e sempre un po' in movimento */gl.uniform1f(L('uA'),pg?pg.a:started?Math.max(Math.min(1,el/APP_T),hovBase):AMB+hovCur*(HOVMAX-AMB));{const k=Math.min(1,el/ZOOM_T);const br=0;gl.uniform1f(L('uZ'),1+ZOOM*(1-Math.pow(1-k,2))+br+hovCur*0.15);}}gl.uniform1f(L('asp'),W/H);gl.uniform1f(L('D'),DIST);gl.uniform1f(L('sz'),STR?PT_R:PT);gl.uniform1f(L('uR'),STR?1:0);gl.uniform1f(L('scl'),H/(2*Math.tan(FOV*Math.PI/360)));
  gl.uniform1f(L('uD'),0);gl.uniform1f(L('kp'),0.6);gl.drawArrays(gl.POINTS,0,Math.floor(N*FRAC*(pg&&pg.f!=null?pg.f:1)));   /* pg.f: quota della facciata (Chi siamo la vuole più rada) */if(!STR){gl.uniform1f(L('uD'),1);gl.uniform1f(L('kp'),1.0);gl.drawArrays(gl.POINTS,0,Math.round(N*0.015));}   /* polvere: 1,5% dei punti (nel file sono già mescolati) */gl.uniform1f(L('uD'),0);gl.drawArrays(gl.POINTS,N,M);
}
let skipped=false;window.facSkip=()=>{skipped=true;started=true;tA=performance.now()-APP_T*1000;};
let hovT=0,hovCur=0,hovBase=0,sCur=1;const HOVMAX=0.34,AMB=0.0;window.facHover=v=>{hovT=v?1:0;};
window.facStart=()=>{if(!started){started=true;hovBase=AMB+hovCur*(HOVMAX-AMB);tA=performance.now();}};
requestAnimationFrame(frame);
})();
