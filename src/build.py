import re,json,os
D=os.path.dirname(os.path.abspath(__file__))
P=lambda n:os.path.join(D,n)
s=open(P('sala_base.html')).read()
def rep(a,b,c=1):
    global s
    assert s.count(a)==c,(a[:80],s.count(a));s=s.replace(a,b)
def cut(a,b,new):
    global s
    i=s.index(a);j=s.index(b,i);s=s[:i]+new+s[j:]

# ---------- head ----------
s=re.sub(r'<meta name="claude:search"[^>]*>','<meta name="description" content="CIVICOZERO — Luoghi: Macao. Visita 3D navigabile, nuvole di punti da fotogrammetria e planimetrie.">',s)
rep('<title>Salone — visita 3D</title>','<title>CIVICOZERO — Macao</title>')

# ---------- decoders (binario) ----------
exec(open(P('dec3.py')).read())

# ---------- streaming ----------
cut("let buildP=Promise.resolve();const floorLoaded={};","let floorData=[];","""let buildP=Promise.resolve();let placements=null;
const streams={};let streaming=0;
// quota di particelle caricate per stanza (1 = tutte). I punti nei file sono mescolati: fermarsi prima dirada in modo uniforme
const KEEP={salone:0.85,freeshop:0.9,soffitta:0.75,soffitta1:0.75};
function keepChunks(name,ch){let left=Math.round(ch.reduce((a,b)=>a+b,0)*(KEEP[name]||1));const o=[];for(const n of ch){if(left<=0)break;o.push(Math.min(n,left));left-=n;}return o;}
function streamRoom(name,onChunk){
  let st=streams[name];
  if(!st){
    st={gs:[],cb:[],cm:null,cancel:false};streams[name]=st;streaming++;
    st.p=(async()=>{
      try{
        st.cm=await (await fetch('data/'+name+'.json')).json();st.cm.chunks=keepChunks(name,st.cm.chunks);
        for(let k=0;k<st.cm.chunks.length&&!st.cancel;k++){
          const g=await decodeChunk(k,st.cm.chunks[k],st.cm,()=>{},name+'_');
          if(st.cancel){g.dispose();break;}
          st.gs.push(g);st.cb.forEach(f=>f(g,k,st.cm));
        }
      }finally{streaming--;}
    })();
  }
  st.cb.push(onChunk);st.gs.forEach((g,k)=>onChunk(g,k,st.cm));
  return st.p;
}
""")

# ---------- qualità automatica ----------
rep("let gSize=3,gQual=1,gLod=1;","let gSize=3,gQual=1,gLod=1,gAuto=1,gEd=1,gFly=1;")
rep("function entranceOf(rs){return ENTR[rs[0].key]||centerStart();}","function entranceOf(rs){const p=rs[0].placement;return ENTR[rs[0].key]||(p&&ENTRY_DEF[p.floor+'_'+p.room])||centerStart();}")
rep("entrances2","entrances3",2)
rep("$('rcGo').disabled=false;$('rcGo').textContent='Entra';$('rc').hidden=false;\n});","if(typeof enterDirect==='function')enterDirect(r);\n});")
rep("const floorG=[];let spread=1.6;","""const floorG=[];let spread=1.6;
function mkFloorMat(){const m=matB.clone();
  m.uniforms={size:uniB.size,scale:uni.scale,soft:uSoft,hb:{value:[new THREE.Vector4(),new THREE.Vector4(),new THREE.Vector4(),new THREE.Vector4()]},hn:{value:0},hA:{value:0},uAsm:uAsm,uFine:uFineMap,uRD:{value:1}};
  m.vertexShader=mat.vertexShader.replace("varying vec3 vC;","varying vec3 vC;varying vec3 vP;").replace("vC=color;","vC=color;vP=position;").replace("if(hh>mix(","if(hh>0.6*mix(");
  m.fragmentShader=mat.fragmentShader.replace("varying vec3 vC;","varying vec3 vC;varying vec3 vP;uniform vec4 hb[4];uniform float hn;uniform float hA;").replace("if(r2>1.0)discard;","if(r2>1.0)discard;if(hA>0.01){for(int i=0;i<4;i++){if(float(i)<hn){vec4 b=hb[i];if(vP.x>b.x&&vP.x<b.z&&vP.y>b.y&&vP.y<b.w){float h=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);if(h<hA)discard;}}}}");
  allMats.push(m);return m;}""")
rep("const pts=new THREE.Points(geo,matB);","const mFl=mkFloorMat();const pts=new THREE.Points(geo,mFl);")
rep("floorG.push({g,name:fl.name,level:fl.level,key:fl.key});","floorG.push({g,name:fl.name,level:fl.level,key:fl.key,mat:mFl});")
rep("b.onclick=()=>{f.g.visible=!f.g.visible;b.setAttribute('aria-pressed',f.g.visible);};","b.onclick=()=>{if(typeof focusFloor==='function')focusFloor(f);};")
rep("soffitta1:'Soffitta (parte)'","soffitta1:'Soffitta'")
rep("(r.proxy?0.3:gLod*dqOf(r)/100)","(r.proxy?(0.3+0.7*(r.hl||0)):gLod*gAuto*gEd*gFly*dqOf(r)/100)")
rep("r.m.uniforms.size.value=gSize*c.pm;","r.m.uniforms.size.value=gSize*c.pm*((r.placement?r.placement.room:r.key)==='salone'?1:0.85)*(1+1.0*(r.hl||0));")
rep("uniform float soft;varying vec3 vC;\n  void main(){vec2 d=gl_PointCoord-0.5;","uniform float soft;uniform float dimAmt;varying vec3 vC;\n  void main(){vec2 d=gl_PointCoord-0.5;")
rep("gl_FragColor=vec4(vC,a);","gl_FragColor=vec4(vC*(1.0-dimAmt),a);")
rep("const m=mat.clone();m.uniforms={size:{value:3},scale:uni.scale,soft:uSoft,uAsm:uAsm};allMats.push(m);","const m=mat.clone();m.uniforms={size:{value:3},scale:uni.scale,soft:{value:0},ed:uEd,dimAmt:{value:0},uAsm:uAsm,uFine:uFine,uRD:uRDroom};allMats.push(m);")
rep("camera.position.set(0+55,-70,40+spread*4);orbit.target.set(0,0,4*spread);","camera.position.set(42,-54,75+spread*4);orbit.target.set(0,0,4*spread);")
rep("camera.position.set(42,-54,75+spread*4);orbit.target.set(0,0,4*spread);","camera.position.set(14,-19,27+spread*2);orbit.target.set(0,0,4*spread);")

# ---------- load() ----------
cut("async function load(){","// ---------- modalità ----------",r'''let siteReady=false;
async function load(prog){
  try{const d0=await (await fetch('rooms.json')).json();cfgAll=d0||{};}catch(e){}
  try{const ls=JSON.parse(localStorage.getItem('roomsCfg')||'null');if(ls)cfgAll=Object.assign({},cfgAll,ls);}catch(e){}
  const forme=await (await fetch('data/forme.json')).json();
  wallPts=buildWalls(forme);wallPts.visible=false;formeSalone=forme;
  buildP=fetch('data/edificio.json').then(r=>r.json()).then(buildBuilding);
  await buildP;
  center.set(0,0,4);radius=40;
  await loadProxies(prog);
  setMode('edificio');
  siteReady=true;
}

''')
cut("async function loadProxies(){","function visChain(o)",r'''const PICKBOX={salone:[-10.3,-10.7,0,10.3,10.1,7],cinema:[-19.1,-19,0,-10.3,-14.9,3.2]};
async function loadProxies(prog){
  placements=await (await fetch('data/piani.json')).json();
  for(let i=0;i<placements.length;i++){
    const p=placements[i],f=floorG.find(x=>x.key===p.floor);if(!f)continue;
    if(prog)prog(i/placements.length);
    try{
      const meta=await (await fetch('data/p_'+p.room+'.json')).json();
      const g=await decodeChunk(0,meta.chunks[0],meta,()=>{},'p_'+p.room+'_');
      const r=mkRoom(p.floor+'_'+p.room+'_'+i,(NAMES[p.room]||p.room)+' · '+FLN[p.floor],f.g);
      r.base.fromArray(p.m);addPts(r,g,meta.chunks[0],meta);
      r.placement=p;r.proxy=true;r.floorKey=p.floor;r.title=NAMES[p.room]||p.room;r.proxyG=g;r.proxyMeta=meta;
      const pb=PICKBOX[p.room];
      r.box=pb?new THREE.Box3(new THREE.Vector3(pb[0],pb[1],pb[2]),new THREE.Vector3(pb[3],pb[4],pb[5])):new THREE.Box3(new THREE.Vector3(...meta.min),new THREE.Vector3(...meta.max));
    }catch(e){console.error(e);}
  }
  if(prog)prog(1);
}
''')

# ---------- entrata / uscita stanze ----------
cut("const GROUPS=[['soffitta','soffitta1']];","$('exitRoom').onclick=",r'''const GROUPS=[['soffitta','soffitta1']];
function companions(r){
  if(!r.placement)return [];
  const g=GROUPS.find(a=>a.includes(r.placement.room));if(!g)return [];
  return Object.values(rooms).filter(o=>o!==r&&o.placement&&o.floorKey===r.floorKey&&g.includes(o.placement.room));
}
function revertRoom(r){
  if(!r.full)return;
  r.g.clear();r.scans.length=0;r.full=false;r.proxy=true;r.filler=null;
  addPts(r,r.proxyG,r.proxyMeta.chunks[0],r.proxyMeta);
}
function revertAll(){
  for(const k in streams){streams[k].cancel=true;streams[k].gs.forEach(g=>g.dispose());delete streams[k];}
  for(const k in rooms)revertRoom(rooms[k]);
}
// entrando in una stanza le altre tornano anteprime: in memoria resta solo quella in cui si è
function releaseOthers(rs){
  const keep=rs.map(r=>r.placement.room);
  for(const k in streams)if(!keep.includes(k)){streams[k].cancel=true;streams[k].gs.forEach(g=>g.dispose());delete streams[k];}
  for(const k in rooms)if(!rs.includes(rooms[k]))revertRoom(rooms[k]);
}
function ensureFull(r,onprog){
  if(!r.placement||r.full)return Promise.resolve();
  return new Promise(res=>{
    let got=0,done=false;const fin=()=>{if(!done){done=true;res();}};
    streamRoom(r.placement.room,(g,k,cm)=>{
      if(!r.full){r.g.clear();r.scans.length=0;r.full=true;r.proxy=false;}
      addPts(r,g,cm.chunks[k],cm);got++;
      if(onprog)onprog(got/cm.chunks.length);
      if(got>=Math.min(2,cm.chunks.length))fin();
    }).then(fin).catch(e=>{console.error(e);fin();});
  });
}
let curKeyName=null;
async function enterRoom(r,onprog){
  if(!r||!r.placement)return;
  const rs=[r,...companions(r)];releaseOthers(rs);
  for(let i=0;i<rs.length;i++)await ensureFull(rs[i],onprog);
  const isSalone=r.placement.room==='salone';
  const fl=floorG.find(x=>x.key===r.floorKey);
  enterFloorCtx(r.floorKey,isSalone);
  curKeyName=r.placement.room;
  if(isSalone){
    for(const k in rooms)rooms[k].g.visible=(rooms[k]===r);
    floorG.forEach(f=>f.g.children.forEach(o=>{if(o.isPoints&&o.material===matB)o.visible=false;}));
    segs.length=0;foot=null;curRoom=r;if(formeSalone)buildCollision(formeSalone);
    {const f=makeFoot([r]),bb=f.info;if(f.info.n>bb.W*bb.H*0.15){foot=f;foot.sal=true;}}   // anche nel Salone l'area calpestabile dai punti: non si esce da porte e aperture
    if(!r.filler)buildFiller(r);
    startWalkAt(0,-3,fl.level,Math.PI/2);
  }else{
    focusRoom(rs);
    const ds=entranceOf(rs);
    startWalkAt(ds.x,ds.y,fl.level,ds.yaw);if(ds.pitch){walk.pitch=ds.pitch;applyWalk();}
  }
  if(wallPts)wallPts.visible=isSalone;
  onRoomChanged&&onRoomChanged(r);
}
let onRoomChanged=null;
$('rcGo').onclick=async()=>{const r=selRoom;if(!r)return;const b=$('rcGo');b.disabled=true;b.textContent='Carico…';
  try{await enterRoom(r,x=>{b.textContent='Carico '+Math.round(x*100)+'%';});}catch(e){console.error(e);b.textContent='Errore, riprova';}
  b.disabled=false;b.textContent='Entra';};
''')
cut("function enterFloorCtx(floorKey){","function help(){","""function enterFloorCtx(floorKey,isSalone){
  if(ctx.type!=='room'){prevSpread=spread;}
  ctx={type:'room',floor:floorKey,salone:!!isSalone};spread=1;applySpread();
  floorG.forEach(f=>{f.g.visible=f.key===floorKey;});syncFloorBtns();
  if(!isSalone)setCollisionFloor(floorKey);
}
""")
cut("function leaveRoomCtx(){","function setMode(m){","""function leaveRoomCtx(){
  if(ctx.type!=='room')return;
  ctx={type:'overview'};spread=prevSpread;applySpread();
  floorG.forEach(f=>{f.g.visible=true;});syncFloorBtns();
  for(const k in rooms)rooms[k].g.visible=true;
  floorG.forEach(f=>f.g.children.forEach(o=>{if(o.isPoints&&o.material===matB)o.visible=true;}));
  foot=null;curRoom=null;clearEnv();$('setEntr').hidden=true;segs.length=0;bounds=null;
  revertAll();if(wallPts)wallPts.visible=false;curKeyName=null;
  walk.z0=0;$('exitRoom').hidden=true;
}
""")
rep("let ctx={type:'salone'};","let ctx={type:'overview'};")
rep("  if(wallPts)wallPts.visible=ctx.type!=='room'&&$('mWalls').getAttribute('aria-pressed')==='true';\n","  if(wallPts)wallPts.visible=ctx.type==='room'&&!!ctx.salone;\n")
rep("  if(wallPts)wallPts.visible=!ed&&!inRoom&&$('mWalls').getAttribute('aria-pressed')==='true';\n","  if(wallPts)wallPts.visible=inRoom&&!!ctx.salone;\n")
rep("if(wallPts)wallPts.visible=on&&mode!=='edificio';};","if(wallPts)wallPts.visible=on&&ctx.type==='room'&&!!ctx.salone;};")

# ---------- loop: qualità auto ----------
rep("  if(acc>=0.5){$('fps').textContent=Math.round(frames/acc)+' fps';frames=0;acc=0;}","""  if(acc>=0.5){
    const fp=frames/acc;frames=0;acc=0;
    if(mode!=='edificio'&&!streaming){
      if(fp<26){if(++lowC>=2&&gAuto>2){gAuto=Math.max(1,gAuto*0.8);for(const k in rooms)applyRoom(rooms[k]);lowC=0;}hiC=0;}
      else{lowC=0;if(fp>55&&gAuto<1){if(++hiC>=6){gAuto=Math.min(1,gAuto*1.12);for(const k in rooms)applyRoom(rooms[k]);hiC=0;}}else hiC=0;}
    }
    $('fps').textContent=Math.round(fp)+' fps'+(gAuto<0.97&&mode!=='edificio'?' · qualità '+Math.round(gAuto*100)+'%':'');
  }
  siteTick&&siteTick(dt);""")
rep("let last=performance.now(),acc=0,frames=0,lastTr=false;","let last=performance.now(),acc=0,frames=0,lastTr=false,lowC=0,hiC=0;let siteTick=null;")
rep("renderer.setPixelRatio(ed?Math.min(window.devicePixelRatio||1,1.25):Math.min(window.devicePixelRatio||1,2));","renderer.setPixelRatio(ed?Math.min(window.devicePixelRatio||1,1.25):Math.min(window.devicePixelRatio||1,1.5));")
rep("  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));resize();\n  camera.far=300","  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));resize();\n  camera.far=300")

# ---------- layer del sito ----------
site=open(P('site_layer.js')).read()+'\n'+open(P('eventi.js')).read()+'\n'+open(P('pagine.js')).read()+'\n'+open(P('chi.js')).read()   # eventi nel Salone, Partecipa e Chi siamo (a pagine, chi.js)
rep("orbit.enabled=false;canvas.classList.add('look');resize();help();\nload().catch(err=>{$('loadtxt').textContent='Errore nel caricamento: '+err.message;$('load').classList.remove('done');});\nrequestAnimationFrame(tick);","orbit.enabled=false;canvas.classList.add('look');resize();help();\n"+site+"\nrequestAnimationFrame(tick);")
# html + css
rep('<div id="load"><span id="loadtxt">Carico la scansione… 0%</span><div class="bar"><i id="loadbar"></i></div></div>',open(P('site_html.html')).read()+open(P('pagine.html')).read()+'<div id="load" class="done" style="display:none"><span id="loadtxt"></span><div class="bar"><i id="loadbar"></i></div></div>')
rep("</style>\n</head>","</style>\n<style>"+open(P('site_css.css')).read()+open(P('eventi.css')).read()+open(P('pagine.css')).read()+open(P('chi.css')).read()+"</style>\n</head>")
# hud nascosto (strumenti: tasto H), pannello piani fuori dall'hud
rep('<section id="hud">','<section id="hud" hidden>')
fl_start=s.index('  <div id="floors" hidden>');fl_end=s.index('  <div id="help"></div>')
floors_html=s[fl_start:fl_end]
s=s[:fl_start]+s[fl_end:]
rep('<section id="adj" hidden>','<section id="floorsBox">\n'+floors_html+'</section>\n<section id="adj" hidden>')
rep('<div id="fps">— fps</div>','<div id="fps" hidden>— fps</div>')
s=s.replace('r.g.clear();','clrG(r);')
s=s.replace('apri il sito da un server, vedi LEGGIMI','non aprire index.html con doppio clic: usa avvia_con_chrome.command o avvia.command')
open(os.path.join(D,'..','index.html'),'w').write(s)
print('ok',len(s))
