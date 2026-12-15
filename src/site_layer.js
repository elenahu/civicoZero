let asmNow=1;const setA=v=>{asmNow=v;if(window.setAsm)window.setAsm(v);};const splitS=t=>t.split(/(?<=[.!?…])\s+/).filter(Boolean);
const expandS=a=>a.flatMap(([t,d])=>{const p=splitS(t),n=p.reduce((x,y)=>x+y.length,0)||1;return p.map(y=>[y,Math.round(d*y.length/n)]);});
const FW='il|lo|la|i|gli|le|un|uno|una|di|a|da|in|con|su|per|tra|fra|e|ed|o|ma|che|del|dello|della|dei|degli|delle|al|allo|alla|ai|agli|alle|dal|dalla|dai|dalle|nel|nello|nella|nei|negli|nelle|sul|sulla|sui|sulle|non|ha|hanno|ci|si|mi|ti|vi|è|c’è';
const FWre=new RegExp('(?<=^|\\s)('+FW+')\\s+(?=\\S)','gi');
const fmtSub=t=>t.replace(/,\s+(\S+)\s+(\S+)\s+(\S+)/g,', $1\u00a0$2\u00a0$3').replace(FWre,'$1\u00a0').replace(/([.!?…])\s+/g,'$1\n').replace(/:\s+/g,':\n');   // norme: mai articoli/preposizioni a fine riga, a capo dopo punto e due punti
// ================= CIVICOZERO · layer del sito =================
const SAL=()=>Object.values(rooms).find(o=>o.placement&&o.placement.room==='salone');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
document.body.classList.remove('nobar');
['sub','skip'].forEach(i=>document.body.appendChild(document.getElementById(i)));   // fuori da #home, così restano visibili quando la facciata sfuma
let ENTRY_DEF={};
fetch('data/ingressi.json').then(r=>r.json()).then(j=>{ENTRY_DEF=j||{};}).catch(()=>{});
let guideWant=false,introDone=false,guideOpen=false,popOpen=false,cool=0,doors=[];
let mapOpen=false,mapCur=null;
function setCrumbs(list){
  document.body.classList.remove('rnav','mnav','mfocus');
  mapCur=list;
  const n=$('crumbs');n.innerHTML='';
  list.forEach((c,i)=>{
    const b=document.createElement(c.go?'button':'span');
    if(c.go)b.onclick=c.go;else b.className='cur';
    if(c.on)b.classList.add('on');
    b.innerHTML='<svg class="ar" viewBox="0 0 7 7" aria-hidden="true"><use href="#ic-ar"/></svg>';
    const t=document.createElement('span');t.textContent=c.t;if(i===0)t.className='b';b.appendChild(t);
    if(c.hv){const w=document.createElement('div');w.className='hv';w.appendChild(b);w.appendChild(hvMenu(c.hv));n.appendChild(w);}
    else n.appendChild(b);
  });
  if(mapOpen)n.appendChild(renderMenu());
}
const DESC={salone:['Ogni frammento del grande salone porta in superficie il suo carico di memoria, quella della vita dell’edificio e di chi lo ha abitato. A Berlino non ce l’hanno un posto così.']};
function setRoomNav(r){
  document.body.classList.add('rnav');
  const key=r.placement?r.placement.room:r.key;
  $('nRoomT').textContent=roomName(r);
  const d=$('nDesc');d.innerHTML='';(DESC[key]||[]).forEach(t=>{const e=document.createElement('div');e.textContent=t;d.appendChild(e);});
  const list=roomsOf(r.floorKey),i=list.indexOf(r),nx=list.length>1?list[(i+1)%list.length]:null;
  const b=$('nNext');b.hidden=true;
  rn={r,openF:!!window.archOpen&&rn.openF,openR:!!window.archOpen&&rn.openR,sel:null};rnSeen=new Set();renderRNav();
}
// --- barra interna: Macao / Archivio; sotto, piano e stanza (cliccando si aprono tutti i piani o tutte le stanze del piano) ---
// transizione "smart animate" (Figma 1427:1674 -> 1427:1485): i bottoni già presenti scorrono nella nuova posizione, i nuovi compaiono in dissolvenza; .3s ease-out
let smartBusy=false;
window.smartNav=function(mut){
  if(smartBusy){mut();return;}smartBusy=true;try{window.smartNav2(mut);}finally{smartBusy=false;}
};
window.smartNav2=function(mut){
  const Q='#nMap .mf:not(.gh),#nMap .mr:not(.gh),#rNav button:not(.gh),#nArc';
  const key=e=>e.id||(e.className.replace(/\b(on|rin)\b/g,'').trim()+'|'+e.textContent);
  const bar=$('bar'),z=bar.getBoundingClientRect().width/bar.offsetWidth||1;   // #bar ha "zoom": i rettangoli sono in px dello schermo, gli spostamenti in px della barra
  const arO=e=>{const a=e.querySelector('svg.ar');return a?getComputedStyle(a).opacity:'0';};
  const before=new Map();document.querySelectorAll(Q).forEach(e=>{const r=e.getBoundingClientRect();if(r.width>0)before.set(key(e),{r,e,bg:getComputedStyle(e).backgroundColor,ar:arO(e)});});
  mut();
  const D={duration:300,easing:'ease-out'},now=new Set();
  document.querySelectorAll(Q).forEach(e=>{
    const r=e.getBoundingClientRect();if(!r.width||!e.animate)return;
    const k=key(e),b=before.get(k);now.add(k);
    if(!b){if(e.id!=='nArc')e.animate([{opacity:0},{opacity:1}],D);return;}
    const dx=(b.r.left-r.left)/z,dy=(b.r.top-r.top)/z;
    if(Math.abs(dx)>.5||Math.abs(dy)>.5)e.animate([{transform:'translate('+dx+'px,'+dy+'px)'},{transform:'none'}],D);
    if(b.e!==e){   // bottone ricreato: anche colore e freccetta passano dal vecchio stato al nuovo
      const bg=getComputedStyle(e).backgroundColor;if(bg!==b.bg)e.animate([{backgroundColor:b.bg},{backgroundColor:bg}],D);
      const a=e.querySelector('svg.ar'),o=arO(e);if(a&&o!==b.ar)a.animate([{opacity:b.ar},{opacity:o}],D);
    }
  });
  // chi esce di scena si dissolve dov'era (l'inverso esatto dell'apertura), sotto ai bottoni che scorrono
  before.forEach((b,k)=>{
    if(now.has(k)||b.e.id)return;
    for(const id of ['rNav','nMap']){
      const p=$(id),g=b.e.cloneNode(true);g.classList.add('gh');g.setAttribute('aria-hidden','true');g.tabIndex=-1;
      p.insertBefore(g,p.firstChild);const r=g.getBoundingClientRect();
      if(!r.width||!g.animate){g.remove();continue;}
      g.style.left=(b.r.left-r.left)/z+'px';g.style.top=(b.r.top-r.top)/z+'px';g.style.background=b.bg;
      g.animate([{opacity:1},{opacity:0}],{...D,fill:'forwards'}).onfinish=()=>g.remove();setTimeout(()=>g.remove(),1500);   // il timer è solo una sicurezza (scheda nascosta)
      break;
    }
  });
};
let rn={r:null,openF:false,openR:false,sel:null};
const rKey=r=>introKey(r.placement?r.placement.room:r.key);
const rFloors=()=>floorG.slice().sort((a,b)=>a.level-b.level);
let rnSeen=new Set(),rnNow=new Set(),rnI=0;
function rBtn(cls,txt,on,fn){const b=document.createElement('button');b.type='button';b.className=cls+(on?' on':'');b.innerHTML=ARW+'<span></span>';b.lastChild.textContent=txt;b.onclick=e=>{e.stopPropagation();fn();};
  const k=cls+'|'+txt;rnNow.add(k);if(!rnSeen.has(k)){b.classList.add('rin');b.style.setProperty('--i',rnI++);}return b;}
function renderRNav(){window.smartNav(()=>{rnNow=new Set();rnI=0;_renderRNav();rnSeen=rnNow;window.archLabel&&window.archLabel();});}
function renderMapFilter(n){
  const af=window.archFilter||null;
  const rep=()=>{window.archRepick&&window.archRepick();renderRNav();};
  const ga=document.createElement('div');ga.className='mg';ga.appendChild(rBtn('mf','Tutti',!af||!!af.all,()=>{window.archFilter=null;rep();}));n.appendChild(ga);   // tutto Macao
  rFloors().forEach(f=>{
    const g=document.createElement('div');g.className='mg';
    const sel=!!af&&af.floor===f.key;
    g.appendChild(rBtn('mf',FLN[f.key]||f.name,sel,()=>{window.archFilter=(sel&&!af.room)?null:{floor:f.key,room:null};rep();}));
    if(sel){
      const row=document.createElement('div');row.className='mrow';const seen=new Set();
      row.appendChild(rBtn('mr','Tutte le stanze',!af.room,()=>{window.archFilter={floor:f.key,room:null};rep();}));
      roomsOf(f.key).forEach(rr=>{const nm=roomName(rr);if(seen.has(nm))return;seen.add(nm);row.appendChild(rBtn('mr',nm,af.room===rKey(rr),()=>{window.archFilter={floor:f.key,room:rKey(rr)};rep();}));});
      g.appendChild(row);
    }
    n.appendChild(g);
  });
}
function _renderRNav(){
  const n=document.getElementById('rNav');if(!n)return;n.innerHTML='';
  if(document.body.classList.contains('mnav')){if(window.archOpen)renderMapFilter(n);return;}   // mappa + Archivio: i piani e le stanze filtrano i materiali
  const r=rn.r;if(!r)return;
  const af=window.archOpen?window.archFilter:null;
  const curF=af?af.floor:r.floorKey,curR=af?af.room:rKey(r);
  const sel=rn.sel||curF;
  const roomObj=k=>Object.values(rooms).find(o=>(o.placement&&o.placement.room===k)||o.key===k);
  const nameOf=k=>{const o=roomObj(k);return o?roomName(o):(NAMES[k]||k);};
  const close=()=>{if(af){if(!rn.openF)rn.openR=true;}else{rn.openF=false;rn.openR=false;}rn.sel=null;renderRNav();};   // in Archivio il menu filtro resta aperto dopo la scelta
  const pickRoom=(fk,rr)=>{
    if(af){window.archFilter={floor:fk,room:rKey(rr)};close();window.archRepick&&window.archRepick();if(rKey(rr)!==rKey(rn.r))enterDirect(rr);return;}   // in Archivio, scegliere una stanza porta anche lì, nello spazio
    close();if(rr!==rn.r)enterDirect(rr);
  };
  const roomsRow=fk=>{
    const row=document.createElement('div');row.className='mrow';const seen=new Set();
    if(af)row.appendChild(rBtn('mr','Tutte le stanze',!curR&&fk===curF,()=>{window.archFilter={floor:fk,room:null};close();window.archRepick&&window.archRepick();}));
    roomsOf(fk).forEach(rr=>{const nm=roomName(rr);if(seen.has(nm))return;seen.add(nm);row.appendChild(rBtn('mr',nm,fk===curF&&rKey(rr)===curR,()=>pickRoom(fk,rr)));});
    return row;
  };
  const group=f=>{const g=document.createElement('div');g.className='mg';return g;};
  // "Tutti": archivio di tutto Macao, nessun filtro per piano o stanza
  const allBtn=on=>{const g=group();g.appendChild(rBtn('mf','Tutti',on,()=>{
    if(!rn.openF){rn.openF=true;rn.sel=null;renderRNav();return;}
    if(on){close();return;}
    window.archFilter={all:true,floor:null,room:null};rn.sel=null;window.archRepick&&window.archRepick();renderRNav();
  }));n.appendChild(g);};
  if(rn.openF){
    if(af)allBtn(!!af.all);
    rFloors().forEach(f=>{
      const g=group(f);
      g.appendChild(rBtn('mf',FLN[f.key]||f.name,f.key===sel,()=>{
        if(f.key===sel&&!af){close();return;}
        rn.sel=f.key;if(af){window.archFilter={floor:f.key,room:null};window.archRepick&&window.archRepick();}renderRNav();
      }));
      if(f.key===sel)g.appendChild(roomsRow(f.key));
      n.appendChild(g);
    });
    return;
  }
  if(af&&af.all){allBtn(false);return;}
  const fl=rFloors().find(f=>f.key===curF);
  const g=group(fl);
  g.appendChild(rBtn('mf',FLN[curF]||(fl&&fl.name)||'',false,()=>{rn.openF=true;rn.sel=curF;renderRNav();}));
  if(rn.openR)g.appendChild(roomsRow(curF));
  else{
    const row=document.createElement('div');row.className='mrow';
    const b=rBtn('mr',curR?nameOf(curR):'Tutte le stanze',false,()=>{rn.openR=true;renderRNav();});
    if(false&&!af&&curR){const lines=DESC[curR]||[];if(lines.length){const d=document.createElement('div');d.className='rdesc';lines.forEach(t=>{const e=document.createElement('div');e.textContent=t;d.appendChild(e);});b.appendChild(d);}}
    row.appendChild(b);g.appendChild(row);
  }
  n.appendChild(g);
}
// quando si riprende a navigare (clic/trascinamento fuori dalla barra, frecce/WASD, rotella) il menu torna alla versione corta, con la transizione smart animate
{const collapse=()=>{if(window.archOpen)return;if(rn.openF||rn.openR){rn.openF=false;rn.openR=false;rn.sel=null;renderRNav();}};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#rNav'))collapse();},true);
document.addEventListener('wheel',collapse,{passive:true,capture:true});
document.addEventListener('keydown',e=>{if(/^(Arrow(Up|Down|Left|Right)|Key[WASDQE])$/.test(e.code))collapse();},true);}

$('nMac').onclick=()=>{if(document.body.classList.contains('mnav')&&focusF){focusFloor(focusF);syncMapNav();}else goOverview();};
const MENU={semi:['palestra'],terra:['salone','riunioni','cinema'],primo:['lettura','freeshop'],secondo:['soffitta']};
const roomsOf=key=>(MENU[key]||[]).map(nm=>Object.values(rooms).find(r=>r.floorKey===key&&((r.placement&&r.placement.room===nm)||r.key===nm))).filter(Boolean);
const roomName=r=>r.title||(NAMES[r.placement?r.placement.room:r.key]||r.key);
function hvMenu(curKey){
  const wrap=document.createElement('div');wrap.id='mapMenu';
  const c1=document.createElement('div');c1.className='mm1';
  floorG.slice().sort((a,b)=>a.level-b.level).filter(f=>f.key!==curKey).forEach(f=>{
    const d=document.createElement('div');d.className='mi';d.innerHTML=ARW+'<span>'+(FLN[f.key]||f.name)+'</span>';
    d.onclick=()=>{goOverview();focusFloor(f);refreshMap();};
    const c2=document.createElement('div');c2.className='mm2';
    roomsOf(f.key).forEach(r=>{const x=document.createElement('div');x.className='mi';x.innerHTML=ARW+'<span>'+roomName(r)+'</span>';x.onclick=e=>{e.stopPropagation();enterDirect(r);};c2.appendChild(x);});
    d.appendChild(c2);c1.appendChild(d);
  });
  wrap.appendChild(c1);return wrap;
}
const ARW='<svg class="ar" viewBox="0 0 7 7" aria-hidden="true"><use href="#ic-ar"/></svg>';
function mapCrumbs(){return [{t:'Macao',on:true,go:()=>{if(focusF){focusFloor(focusF);}refreshMap();}}];}
function refreshMap(){setCrumbs(mapCrumbs());if(mapOpen)setMapNav();}
// --- navigazione della mappa (Figma 1427:1593): piani in alto, stanze sotto ---
Object.assign(NAMES,{cinema:'Cinemacello',riunioni:'Sala riunioni',freeshop:'Freeshop',lettura:'Caffè letterario',soffitta:'Hangar',soffitta1:'Hangar',palestra:'Palestra',salone:'Salone'});
// passando sul nome di una stanza il modello si porta sulla stanza e si ferma per mostrarla
let vrT=0,navHov=false;
function viewRoom(r){
  clearTimeout(vrT);if(mode!=='edificio')return;
  const bb=new THREE.Box3();let any=false;
  for(const o of groupOfRoom(r)){if(!o.box||!o.g)continue;o.g.updateWorldMatrix(true,false);bb.union(o.box.clone().applyMatrix4(o.g.matrixWorld));any=true;}
  if(!any)return;
  const c=bb.getCenter(new THREE.Vector3()),sz=bb.getSize(new THREE.Vector3());
  const dist=Math.min(34,Math.max(13,Math.max(sz.x,sz.y)*1.5));
  const dir=camera.position.clone().sub(orbit.target).normalize();
  camTw={t:0,p0:camera.position.clone(),t0:orbit.target.clone(),p1:c.clone().add(dir.multiplyScalar(dist)),t1:c};
}
function unviewRoom(){
  clearTimeout(vrT);
  vrT=setTimeout(()=>{if(mode!=='edificio'||!focusF)return;
    const toT=new THREE.Vector3(0,0,focusF.level*spread+1.5);
    const dir=camera.position.clone().sub(orbit.target).normalize();
    camTw={t:0,p0:camera.position.clone(),t0:orbit.target.clone(),p1:toT.clone().add(dir.multiplyScalar(34)),t1:toT};},350);
}
function syncMapNav(){window.smartNav(()=>{$('nMap').querySelectorAll('.mf').forEach(b=>{const on=!!focusF&&focusF.key===b.dataset.k;b.classList.toggle('on',on);b.parentNode.classList.toggle('sel',on);});document.body.classList.toggle('mfocus',!!focusF);});}
function setMapNav(){
  document.body.classList.add('mnav');
  const m=$('nMap');m.innerHTML='';
  floorG.slice().sort((a,b)=>a.level-b.level).forEach(f=>{
    const g=document.createElement('div');g.className='mg';
    const fb=document.createElement('button');fb.className='mf';fb.dataset.k=f.key;fb.innerHTML=ARW+'<span>'+(FLN[f.key]||f.name)+'</span>';
    fb.onclick=()=>{focusFloor(f);syncMapNav();};   // clic: mostra le stanze del piano (di nuovo clic: torna alla vista generale)
    g.appendChild(fb);
    const row=document.createElement('div');row.className='mrow';const seen=new Set();
    roomsOf(f.key).forEach(r=>{
      const nm=roomName(r);if(seen.has(nm))return;seen.add(nm);
      const b=document.createElement('button');b.className='mr';b.innerHTML=ARW+'<span>'+nm+'</span>';
      b.onclick=()=>{setHov(null);enterDirect(r);};
      b.onmouseenter=()=>{navHov=true;setHov(r);viewRoom(r);};b.onmouseleave=()=>{navHov=false;setHov(null);unviewRoom();};
      row.appendChild(b);
    });
    g.appendChild(row);m.appendChild(g);
  });
  syncMapNav();
}
function renderMenu(){
  const wrap=document.createElement('div');wrap.id='mapMenu';
  const c1=document.createElement('div');c1.className='mm1'+(focusF?' cmp':'');
  const fl=floorG.slice().sort((a,b)=>a.level-b.level);let idx=0;
  fl.forEach((f,i)=>{
    const b=document.createElement('button');b.className='mi'+(focusF===f?' on':'');b.innerHTML=ARW+'<span>'+(FLN[f.key]||f.name)+'</span>';
    b.onclick=()=>{focusFloor(f);refreshMap();};
    b.onmouseenter=()=>{if(focusF!==f){focusFloor(f);refreshMap();}};
    c1.appendChild(b);if(focusF===f)idx=i;
  });
  wrap.appendChild(c1);
  if(focusF){
    const c2=document.createElement('div');c2.className='mm2';c2.style.marginTop=(idx*14)+'px';
    const seen=new Set();
    roomsOf(focusF.key).forEach(r=>{
      const nm=r.title||(NAMES[r.placement?r.placement.room:r.key]||r.key);if(seen.has(nm))return;seen.add(nm);
      const b=document.createElement('button');b.className='mi';b.innerHTML=ARW+'<span>'+nm+'</span>';
      b.onclick=()=>{setHov(null);enterDirect(r);};
      b.onmouseenter=()=>setHov(r);b.onmouseleave=()=>setHov(null);
      c2.appendChild(b);
    });
    wrap.appendChild(c2);
  }
  return wrap;
}
const crumbBase=()=>[{t:'Macao',go:goOverview}];
async function fade(on){$('fade').classList.toggle('on',on);await wait(520);}
function hidePop(){popOpen=false;$('doorPop').hidden=true;}

// --- home (facciata) ---
async function showHome(){
  if(!$('home').classList.contains('out'))return;
  if(roomIntroOn&&roomIntroCancel)roomIntroCancel();   // la voce della stanza non continua in facciata
  await fade(true);
  hidePop();$('guide').hidden=true;guideOpen=false;$('btnEdif').hidden=true;
  if(ctx.type==='room')leaveRoomCtx();
  setMode('edificio');
  $('home').classList.remove('out');$('enter').hidden=false;$('skip').hidden=false;$('sub').firstChild.classList.remove('on');
  mapOpen=false;document.body.classList.remove('map');setCrumbs([]);
  $('floorsBox').style.visibility='hidden';
  await fade(false);
}
function goOverviewNow(){
  resetFocus();hidePop();$('btnEdif').hidden=true;
  setMode('edificio');camTw=null;resetView();
  mapOpen=true;document.body.classList.add('map');
  refreshMap();
  $('floorsBox').style.visibility='hidden';
}
let ovBusy=false;
async function goOverview(){
  if(typeof roomIntroOn!=='undefined'&&roomIntroOn&&roomIntroCancel)roomIntroCancel();
  const fromRoom=(mode==='walk'||ctx.type==='room');
  if(!fromRoom){goOverviewNow();return;}
  if(ovBusy)return;ovBusy=true;
  try{
    await fade(true);                                   // dissolvenza al nero dalla stanza
    setA(0);goOverviewNow();    // edificio: parte "scomposto"
    const p1=camera.position.clone(),t1=orbit.target.clone();
    camera.position.copy(t1.clone().add(p1.clone().sub(t1).multiplyScalar(0.4)));orbit.update();   // si parte vicini...
    camTw={t:0,d:2.2,p0:camera.position.clone(),t0:orbit.target.clone(),p1,t1};                      // ...e ci si allontana piano
    const t0=performance.now(),D=2000;
    const step=()=>{const k=Math.min(1,(performance.now()-t0)/D);setA(k);if(k<1)requestAnimationFrame(step);};step();
    await fade(false);
  }finally{ovBusy=false;window.setAsm&&setTimeout(()=>window.setAsm(1),2200);}
}
$('btnEdif').onclick=goOverview;
const SWEEP=2*Math.PI/70;
let swAmp=0,swPh=0,idleOn=false,idleRun=false,idleT=0,idlePrev=0,lastAct=0;
const idleStop=()=>{lastAct=performance.now();idleRun=false;};
addEventListener('keydown',e=>{if(/^(Arrow|Key[WASDQE]|Space|Shift)/.test(e.code))idleStop();});
addEventListener('keyup',e=>{if(/^(Arrow|Key[WASDQE]|Space|Shift)/.test(e.code))idleStop();});
canvas.addEventListener('wheel',idleStop);
canvas.addEventListener('pointermove',e=>{if(e.buttons)idleStop();});
onRoomChanged=r=>{
  idleOn=true;idleRun=false;lastAct=performance.now()-1500;
  mapOpen=false;document.body.classList.remove('map');
  setCrumbs([...crumbBase(),...(FLN[r.floorKey]?[{t:FLN[r.floorKey],hv:r.floorKey,go:()=>{goOverview();const f=floorG.find(x=>x.key===r.floorKey);if(f){focusFloor(f);refreshMap();}}}]:[]),{t:r.title||(NAMES[r.placement.room]||r.placement.room)}]);setRoomNav(r);
  $('btnEdif').hidden=false;$('floorsBox').style.visibility='hidden';
  cool=performance.now()+2500;doors.forEach(d=>d._seen=false);hidePop();
};

// --- intro: audio + sottotitoli sincronizzati ---
let introSkip=false,introAudio=null,introSubs=[],introTimer=null,START=54,ENTRA_AT=70,END_AT=82.5;
// Se l'audio viene messo in pausa da fuori (cuffie Bluetooth, tasti multimediali) l'intro non si ferma: introExt tiene il tempo al posto dell'audio
let introExt=null,introEnd=false;
const introNow=()=>introExt?introExt.c+(performance.now()-introExt.p)/1000:introAudio.currentTime;
window.introClock=()=>(introAudio&&!introEnd&&(introExt||!introAudio.paused)&&introNow()>=START-0.5)?introNow()-START:null;
function startIntro(){
  if($('home').classList.contains('out'))return;   // già dentro
  $('skip').classList.remove('show');setTimeout(()=>$('skip').classList.add('show'),7000);   // Entra compare qualche secondo dopo i sottotitoli
  fetch('intro/sottotitoli.json').then(r=>r.ok?r.json():[]).then(j=>{if(Array.isArray(j)){const DG=new RegExp('\\s+('+FW+')$','i');for(let i=0;i<j.length-1;i++){let m;while((m=j[i].text.match(DG))){j[i].text=j[i].text.slice(0,m.index);j[i+1].text=m[1]+' '+j[i+1].text;}}}
  if(Array.isArray(j))introSubs=j.flatMap(x=>{const p=splitS(x.text),n=p.reduce((a,b)=>a+b.length,0)||1;let t=x.t;return p.map(y=>{const d=x.d*y.length/n;const o={t:t,d:d,text:y};t+=d;return o;});}).filter(s=>s.t<END_AT);}).catch(()=>{});
  const a=introAudio=new Audio('intro/intro.m4a');a.preload='auto';introExt=null;introEnd=false;
  const el=$('sub').firstChild;let started=false,cur=-1;
  const hint=document.createElement('div');hint.id='audHint';hint.textContent='Clicca per attivare l’audio';hint.hidden=true;$('home').appendChild(hint);setTimeout(()=>{if(!started)hint.hidden=false;},3000);
  a.addEventListener('pause',()=>{if(!started||introEnd||introExt)return;introExt={c:a.currentTime,p:performance.now()};hint.textContent='Audio in pausa: clicca per riattivarlo';hint.hidden=false;});
  a.addEventListener('play',()=>{if(!introExt)return;const c=introNow();introExt=null;try{a.currentTime=c;}catch(e){}hint.hidden=true;});
  hint.onclick=e=>{e.stopPropagation();if(introExt)a.play().catch(()=>{});};
  const tick=()=>{
    const c=introNow();let k=-1;
    if(c>=END_AT){introEnd=true;hint.hidden=true;clearInterval(introTimer);el.classList.remove('on');let v=a.volume;const f=setInterval(()=>{v-=0.1;if(v<=0.02){clearInterval(f);a.pause();}else a.volume=v;},80);return;}
    if(!introDone&&c>=ENTRA_AT){introDone=true;tryReady();}   // Entra compare quando viene detto «Macao»
    for(let i=0;i<introSubs.length;i++)if(c>=introSubs[i].t&&c<introSubs[i].t+introSubs[i].d){k=i;break;}
    if(k!==cur){cur=k;if(k<0)el.classList.remove('on');else{el.textContent=fmtSub(introSubs[k].text);el.classList.add('on');}}
  };
  const begin=()=>{
    if(started)return;started=true;hint.hidden=true;
    introTimer=setInterval(tick,120);
  };
  // alcuni server (es. python http.server di avvia.command) non permettono di saltare a metà file: in quel caso si scarica l'audio intero e poi si salta
  const canSeek=()=>a.seekable.length&&a.seekable.end(a.seekable.length-1)>START;
  const seek=async()=>{
    if(!canSeek())try{const u=URL.createObjectURL(await (await fetch('intro/intro.m4a')).blob());await new Promise((ok,ko)=>{a.addEventListener('loadedmetadata',ok,{once:true});a.addEventListener('error',ko,{once:true});a.src=u;});}catch(e){}
    try{a.currentTime=START;}catch(e){}
  };
  const play=()=>{
    const go=()=>seek().then(()=>introEnd?Promise.reject():a.play());
    const kick=()=>{go().then(begin).catch(()=>{});};
    if(a.readyState>=1)kick();else a.addEventListener('loadedmetadata',kick,{once:true});
  };
  play();
  // se il browser blocca l'audio automatico, parte al primo gesto
  const g=()=>{if(!started){const go2=()=>{seek().then(()=>introEnd?Promise.reject():a.play()).then(begin).catch(()=>{});};go2();}removeEventListener('pointerdown',g,true);removeEventListener('keydown',g,true);};
  addEventListener('pointerdown',g,true);addEventListener('keydown',g,true);
  // senza audio (bloccato) l'Entra compare comunque dopo qualche secondo
  setTimeout(()=>{if(!started){introDone=true;tryReady();}},8000);
}
// avanti/indietro del browser verso una stanza o la mappa: la facciata (audio, sottotitoli, Entra) si chiude
function leaveHome(){if($('home').classList.contains('out'))return;stopIntro();$('home').classList.add('out');$('enter').hidden=true;$('skip').hidden=true;document.body.classList.remove('nobar');}
function stopIntro(){
  clearInterval(introTimer);introEnd=true;{const h=$('audHint');if(h)h.hidden=true;}const a=introAudio;if(!a)return;
  const el=$('sub').firstChild;el.classList.remove('on');
  let v=a.volume;const f=setInterval(()=>{v-=0.1;if(v<=0.02){clearInterval(f);a.pause();}else a.volume=v;},80);
}
$('skip').onclick=()=>{if(roomIntroOn&&roomIntroCancel){roomIntroCancel();return;}introSkip=true;try{window.facSkip&&window.facSkip();}catch(e){}tryReady();};
function tryReady(){
  if(introSkip&&siteReady){introSkip=false;$('skip').hidden=true;$('hload').textContent='';$('enter').onclick();return;}
  if(introDone&&siteReady){document.body.classList.remove('nobar');$('enter').hidden=false;$('hload').textContent='';
    setTimeout(()=>{try{streamRoom('salone',()=>{});}catch(e){}},500);}
  else if(introDone)$('hload').textContent='Carico l’edificio…';
}

// --- entrata nel salone + spiegazione ---
let roomIntroOn=false,roomIntroCancel=null;
const _sb=t=>[[t,Math.max(5000,t.length*60)]];const seenIntro=new Set();
const ROOM_TXT={
 palestra:'Alessandro, Valerio e Andrea scendono le scale con il chiarore che ancora filtra dal lucernaio. Un gradino alla volta di questa palazzina liberty fino al seminterrato, dove sorge la palestra.',
 riunioni:'Qui c’è un’assemblea generale di lunedì e una pista stracolma di sabato, gestite dalle stesse persone, sotto la stessa sigla.',
 cinema:'C’è un cinema che pulsa, anche fuori dai meccanismi del mercato: uno che resiste, produce, crea.',
 lettura:'È uno spazio nato dalla coprogettazione, che ha permesso di trascorrere intere giornate lavorando in una comunità coesa per un luogo che potrà essere abitato anche da altri.',
 freeshop:'I freeshop sono nati come luoghi di rivendicazione e di critica al moderno e insensato consumismo, per invogliare le persone a scambiarsi abiti, libri e oggetti piuttosto che acquistarli.',
 soffitta:'Al livello più alto si trovano due hangar impressionanti, sotto il tetto sostenuto da archi di cemento, di una bellezza sospesa.'
};
const ROOM_SUBS={};const SALONE_SUBS_TXT='Ogni frammento del grande salone porta in superficie il suo carico di memoria, quella della vita dell’edificio e di chi lo ha abitato. A Berlino non ce l’hanno un posto così.';for(const k in ROOM_TXT)ROOM_SUBS[k]=expandS(_sb(ROOM_TXT[k]));
// righe mostrate al passaggio sul nome della stanza
(function(){const wrap=(t,n)=>{const o=[];let l='';t.split(' ').forEach(w=>{if((l+' '+w).trim().length>n&&l){o.push(l);l=w;}else l=(l+' '+w).trim();});if(l)o.push(l);return o;};
 for(const k in ROOM_TXT)DESC[k]=[ROOM_TXT[k]];DESC.salone=[SALONE_SUBS_TXT];DESC.soffitta1=DESC.soffitta;})();
const introKey=k=>k==='soffitta1'?'soffitta':k;   // i due hangar condividono la stessa intro
const roomNeedsIntro=r=>{const k=introKey(r.placement?r.placement.room:r.key);return !!ROOM_SUBS[k]&&!seenIntro.has(k);};
function introFor(r){
  const key=introKey(r.placement?r.placement.room:r.key);const subs=ROOM_SUBS[key];
  if(!subs||seenIntro.has(key)){setA(1);return;}
  seenIntro.add(key);
  roomIntro(subs,6000,key);   // non blocca: si può già guardare e muoversi
}
const SALONE_SUBS=[['Ogni frammento del grande salone porta in superficie il suo carico di memoria, quella della vita dell’edificio e di chi lo ha abitato. A Berlino non ce l’hanno un posto così.',12000]];
ROOM_SUBS.salone=expandS(SALONE_SUBS);
const voiceOn=()=>!!(introAudio&&!introAudio.paused&&!introAudio.ended);
// --- voce delle intro delle stanze: t = secondi in cui compare ogni frase di ROOM_SUBS, end = fine del parlato ---
// per aggiungere una stanza: file in intro/ e una riga qui; senza voce il testo va a tempo come prima
const ROOM_VOICE={salone:{src:'intro/salone.m4a',t:[0,7.55],end:9.75},riunioni:{src:'intro/riunioni.m4a',t:[0],end:8.4}};
const voiceUrl={};
// scaricato intero (blob): così si può saltare nel file anche con i server senza Range
const loadVoice=k=>voiceUrl[k]||(voiceUrl[k]=fetch(ROOM_VOICE[k].src).then(r=>{if(!r.ok)throw 0;return r.blob();}).then(b=>URL.createObjectURL(b)).catch(()=>ROOM_VOICE[k].src));
setTimeout(()=>{for(const k in ROOM_VOICE)loadVoice(k);},4000);
function playVoice(key,onSub,onEnd){
  const V=ROOM_VOICE[key];let a=null,ext=null,off=false,cur=-2;
  const now=()=>ext?ext.c+(performance.now()-ext.p)/1000:(a&&!a.paused?a.currentTime:0);
  const hint=document.createElement('div');hint.id='roomHint';hint.hidden=true;document.body.appendChild(hint);
  // audio bloccato dal browser o messo in pausa da fuori: il testo prosegue con ext, come nell'intro della facciata
  const goExt=(c,msg)=>{if(off||ext)return;ext={c,p:performance.now()};hint.textContent=msg;hint.hidden=false;};
  const BLOCK='Clicca per attivare l’audio';
  hint.onclick=e=>{e.stopPropagation();if(a)a.play().catch(()=>{});};
  loadVoice(key).then(u=>{if(off)return;a=new Audio(u);
    a.addEventListener('pause',()=>{if(!a.ended)goExt(a.currentTime,'Audio in pausa: clicca per riattivarlo');});
    a.addEventListener('play',()=>{if(off){a.pause();return;}if(ext){const c=now();ext=null;try{a.currentTime=c;}catch(e){}}hint.hidden=true;});
    a.play().catch(()=>goExt(0,BLOCK));});
  const late=setTimeout(()=>{if(!a||a.paused)goExt(0,BLOCK);},2500);
  const iv=setInterval(()=>{const c=now();if(c>=V.end||(a&&a.ended)){stop();onEnd();return;}
    let k=-1;V.t.forEach((t,i)=>{if(c>=t)k=i;});if(k!==cur){cur=k;onSub(k);}},80);
  function stop(){if(off)return;off=true;clearInterval(iv);clearTimeout(late);hint.remove();if(!a||a.paused)return;
    let v=a.volume;const f=setInterval(()=>{v-=0.1;if(v<=0.02){clearInterval(f);a.pause();}else a.volume=v;},60);}
  return stop;
}
function roomIntro(SUBS=SALONE_SUBS,APP=8000,key=null){
  return new Promise(res=>{
    roomIntroOn=true;const el=$('sub').firstChild;let done=false,raf=0,tm=[],hush=()=>{};
    const t0=performance.now();
    const finish=()=>{if(done)return;done=true;hush();window.roomIntroHide=null;cancelAnimationFrame(raf);tm.forEach(clearTimeout);if(!voiceOn())el.classList.remove('on');setA(1);roomIntroOn=false;roomIntroCancel=null;res();};
    roomIntroCancel=finish;
    window.roomIntroHide=()=>{if(done)return;hush();tm.forEach(clearTimeout);tm=[];el.classList.remove('on');tm.push(setTimeout(finish,Math.max(0,APP-(performance.now()-t0))+50));window.roomIntroHide=null;};
    const a0=asmNow;let pe=0,pt=performance.now();const step=()=>{const now=performance.now();pe+=(now-pt)*(now-(window.__lastMove||-1e9)<400?3.5:1);pt=now;const k=Math.min(1,pe/APP);setA(a0+(1-a0)*k);if(k<1)raf=requestAnimationFrame(step);};step();
    let at=600;
    if(ROOM_VOICE[key]){   // con la voce: è l'audio a dare il tempo al testo
      tm.push(setTimeout(()=>{hush=playVoice(key,i=>{const s=SUBS[i];if(s){el.textContent=fmtSub(s[0]);el.classList.add('on');}},()=>{el.classList.remove('on');tm.push(setTimeout(finish,300));});},at));
      return;
    }
    SUBS.forEach(([t,d],i)=>{
      tm.push(setTimeout(()=>{if(voiceOn())return;el.textContent=fmtSub(t);el.classList.add('on');},at));
      tm.push(setTimeout(()=>{if(!voiceOn())el.classList.remove('on');},at+d));
      at+=d+700;
    });
    tm.push(setTimeout(finish,at+300));
  });
}
window.__lastMove=-1e9;addEventListener('keydown',e=>{if(/^(Arrow|Key[WASDQE])/.test(e.code))window.__lastMove=performance.now();});addEventListener('pointermove',e=>{if(e.buttons&1)window.__lastMove=performance.now();});addEventListener('wheel',()=>{window.__lastMove=performance.now();},{passive:true});
function showGuide(){
  $('go').disabled=false;$('go').textContent='Inizia';document.body.classList.remove('nobar');
  $('guide').hidden=false;guideOpen=true;requestAnimationFrame(()=>$('guide').classList.add('on'));
  document.body.classList.remove('nobar');   // la barra riappare, oscurata dalle istruzioni
}
$('enter').onclick=async()=>{
  stopIntro();   // l'audio della facciata finisce
  const r=SAL();if(!r)return;
  $('enter').hidden=true;$('skip').hidden=true;
  guideOpen=true;guideWant=false;setA(0);
  $('home').classList.add('out');
  try{
    await enterRoom(r,null);
    seenIntro.add('salone');
    showGuide();                         // le istruzioni subito
    pendSalone=true;preAssemble();                    // l'intro del salone parte quando si chiude la guida
    if(guideWant){guideWant=false;$('go').click();}
  }catch(e){console.error(e);$('enter').hidden=false;setA(1);}
};
let pendSalone=false,preRaf=0;
function preAssemble(){cancelAnimationFrame(preRaf);const t0=performance.now();const f=()=>{const t=Math.min(1,(performance.now()-t0)/14000);setA(0.4*(1-Math.pow(1-t,2)));if(t<1)preRaf=requestAnimationFrame(f);};f();}
$('go').onclick=()=>{
  if(pendSalone){pendSalone=false;cancelAnimationFrame(preRaf);roomIntro(ROOM_SUBS.salone,6000,'salone');}   // non blocca la navigazione
  guideRestore();guideOpen=false;$('guide').classList.remove('on');
  document.body.classList.remove('nobar');
  setTimeout(()=>{$('guide').hidden=true;},900);
};

// --- porte ---
async function loadDoors(){
  let a=[],l=[];
  try{const r=await fetch('data/porte.json');if(r.ok)a=await r.json();}catch(e){}
  try{l=JSON.parse(localStorage.getItem('porte')||'[]');}catch(e){}
  doors=[].concat(a,l);
}
async function goToRoom(name){
  const tgt=Object.values(rooms).find(o=>o.placement&&o.placement.room===name);if(!tgt)return;
  hidePop();await fade(true);
  leaveRoomCtx();
  if(roomIntroOn&&roomIntroCancel)roomIntroCancel();
  setA(roomNeedsIntro(tgt)?0:1);
  try{await enterRoom(tgt,null);}catch(e){console.error(e);setA(1);}
  await fade(false);
  try{introFor(tgt);}catch(e){console.error(e);setA(1);}
}
let popDoor=null;
$('dpGo').onclick=()=>{const d=popDoor;hidePop();if(d)goToRoom(d.a);};
$('dpNo').onclick=()=>{if(popDoor)popDoor._seen=true;hidePop();};
// sfondo della spiegazione: il salone vero, che si sposta un po' col mouse
let gb=null,gmx=0,gmy=0,gsx=0,gsy=0,gT=0;
addEventListener('pointermove',e=>{gmx=e.clientX/innerWidth*2-1;gmy=e.clientY/innerHeight*2-1;});
function guideSway(dt){
  if(!gb)gb={x:walk.pos.x,y:walk.pos.y,yaw:walk.yaw,pitch:walk.pitch};
  gT+=dt;const tx=Math.sin(gT*0.3)*0.7,ty=Math.cos(gT*0.23)*0.35,k=1-Math.exp(-dt*3.5);
  gsx+=(tx-gsx)*k;gsy+=(ty-gsy)*k;
  walk.pos.x=gb.x+gsx*0.35;walk.yaw=gb.yaw-gsx*0.1;walk.pitch=gb.pitch-gsy*0.035;applyWalk();
}
function guideRestore(){if(false&&gb){walk.pos.x=gb.x;walk.pos.y=gb.y;walk.yaw=gb.yaw;walk.pitch=gb.pitch;applyWalk();gb=null;}}
// evidenzia la stanza sotto il mouse nella vista dell'edificio (la soffitta è un'unica cosa)
let hovR=null,hovG=[],hA=0,hBoxes=[],hLevel=-9;
function groupOfRoom(r){
  if(!r||!r.placement)return r?[r]:[];
  const g=GROUPS.find(a=>a.includes(r.placement.room));if(!g)return [r];
  return Object.values(rooms).filter(o=>o.placement&&o.floorKey===r.floorKey&&g.includes(o.placement.room));
}
let candR=null,candT=0;
function setHov(r){candR=r||null;candT=0;if(!r&&!hovR)return;}
function commitHov(r){
  hovR=r||null;
  if(!r){return;}
  hovG=groupOfRoom(r);
  hBoxes=[];hLevel=9;
  const fl=f=>floorG.find(x=>x.key===f);
  for(const o of hovG){
    if(!o.box)continue;
    o.g.updateMatrix();
    const b=o.box.clone().applyMatrix4(o.g.matrix);
    hBoxes.push([b.min.x-0.6,b.min.y-0.6,b.max.x+0.6,b.max.y+0.6]);
    const f=fl(o.floorKey);if(f)hLevel=Math.min(hLevel,f.level);
  }
}
canvas.addEventListener('pointermove',e=>{if(mode!=='edificio'||e.buttons){setHov(null);return;}const r=pickRoom(e);if(r!==candR)setHov(r);});
canvas.addEventListener('pointerleave',()=>{setHov(null);});
// piccola rotazione lenta dell'edificio intero (si ferma se muovi il mouse sopra una stanza o trascini)
let orbDown=false;
canvas.addEventListener('pointerdown',()=>{orbDown=true;});
addEventListener('pointerup',()=>{orbDown=false;});
orbit.autoRotateSpeed=0.55;
// focus su un piano: i piani sopra spariscono, quelli sotto si abbassano di luminosità, la camera si porta sul piano
let focusF=null,camTw=null;
function focusFloor(f){
  focusF=(focusF===f)?null:f;
  floorG.forEach(x=>{
    x.g.visible=!focusF||x===focusF;
    x.btn.setAttribute('aria-pressed',focusF?x===focusF:true);
  });
  const tz=(focusF?focusF.level:4)*spread+(focusF?1.5:2.4);
  const toT=new THREE.Vector3(0,0,tz);
  const dir=camera.position.clone().sub(orbit.target).normalize();
  const dist=focusF?34:camera.position.distanceTo(orbit.target);
  const toP=toT.clone().add(dir.multiplyScalar(dist));
  camTw={t:0,p0:camera.position.clone(),t0:orbit.target.clone(),p1:toP,t1:toT};
}
function resetFocus(){focusF=null;camTw=null;floorG.forEach(x=>{x.g.visible=true;x.btn.setAttribute('aria-pressed',true);});}
let entering=false;
async function enterDirect(r){
  if(entering)return;entering=true;
  setHov(null);commitHov(null);$('rc').hidden=true;$tipHide();
  if(roomIntroOn&&roomIntroCancel)roomIntroCancel();
  await fade(true);
  setA(roomNeedsIntro(r)?0:1);
  try{resetFocus();await enterRoom(r,null);}catch(e){console.error(e);setA(1);}
  await fade(false);
  try{introFor(r);}catch(e){console.error(e);setA(1);}
  entering=false;
}
function hoverTick(dt){
  if(candR!==hovR){candT+=dt;if(candT>(candR?0.18:0.35))commitHov(candR);}
  orbit.autoRotate=(mode==='edificio'&&!window.archOpen&&!orbDown&&(!hovR||navHov)&&!camTw&&$('rc').hidden);
  const k=1-Math.exp(-dt*3.5),ed=mode==='edificio';
  if(camTw){camTw.t=Math.min(1,camTw.t+dt/(camTw.d||0.9));const e=camTw.t*camTw.t*(3-2*camTw.t);
    camera.position.lerpVectors(camTw.p0,camTw.p1,e);orbit.target.lerpVectors(camTw.t0,camTw.t1,e);orbit.update();if(camTw.t>=1)camTw=null;}
  const inHov=r=>ed&&hovR&&hovG.includes(r);
  for(const n in rooms){const r=rooms[n];if(!r.m.uniforms.dimAmt)continue;
    const dwn=ed&&focusF&&r.floorKey&&floorG.find(x=>x.key===r.floorKey).level<focusF.level;
    const t=inHov(r)?1:0,dm=(ed&&hovR)?(inHov(r)?-0.3:0.3):(dwn?0.6:0);
    r.hl=(r.hl||0)+(t-(r.hl||0))*k;r.dm=(r.dm||0)+(dm-(r.dm||0))*k;
    r.m.uniforms.dimAmt.value=r.dm;r.m.uniforms.soft.value=uSoft.value*(1-r.hl);
    if(Math.abs(r.hl-(r.hlA||0))>0.02||(r.hl<0.02&&r.hlA)){r.hlA=r.hl<0.02?0:r.hl;applyRoom(r);}}
  // la planimetria sopra la stanza evidenziata sfuma via
  hA+=(0-hA)*k;   // i muri non spariscono più sopra la stanza evidenziata
  for(const f of floorG){const u=f.mat&&f.mat.uniforms;if(!u)continue;
    const on=f.level>=hLevel;u.hA.value=on?hA:0;u.hn.value=Math.min(4,hBoxes.length);
    for(let i=0;i<4;i++){const b=hBoxes[i]||[0,0,0,0];u.hb.value[i].set(b[0],b[1],b[2],b[3]);}}
}

// --- piano colorato sotto il pavimento (sfuma con la distanza) ---
let FPD=null;const FP_ON=false;if(FP_ON)fetch('data/pavimenti.json').then(r=>r.json()).then(j=>{FPD=j;}).catch(()=>{FPD={};});
// svuota una stanza e libera la memoria (video e non); l'anteprima proxyG resta perché viene riusata
function clrG(r){for(const c of r.g.children.slice()){if(c.userData&&c.userData.fp)continue;r.g.remove(c);
  if(!c.isPoints)continue;if(c.geometry!==r.proxyG)c.geometry.dispose();if(c.userData.dup)c.material.dispose();
  const i=scans.findIndex(s=>s.pts===c);if(i>=0){scanN-=scans[i].n;scans.splice(i,1);}}}
function mkFP(d){
  const w=d.w,h=d.h,bin=atob(d.rgba),u8=new Uint8Array(w*h*4);for(let i=0;i<u8.length;i++)u8[i]=bin.charCodeAt(i);
  const tex=new THREE.DataTexture(u8,w,h,THREE.RGBAFormat,THREE.UnsignedByteType);
  tex.minFilter=tex.magFilter=THREE.LinearFilter;tex.wrapS=tex.wrapT=THREE.ClampToEdgeWrapping;tex.generateMipmaps=false;tex.flipY=false;tex.needsUpdate=true;
  const m=new THREE.ShaderMaterial({transparent:false,depthWrite:true,uniforms:{mk:{value:tex},r0:{value:4.0},r1:{value:9.0}},
    vertexShader:'varying vec2 vU;varying vec3 vW;void main(){vU=uv;vec4 wp=modelMatrix*vec4(position,1.0);vW=wp.xyz;gl_Position=projectionMatrix*viewMatrix*wp;}',
    fragmentShader:'uniform sampler2D mk;uniform float r0;uniform float r1;varying vec2 vU;varying vec3 vW;void main(){vec4 t=texture2D(mk,vU);float hz=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453);if(hz>smoothstep(0.08,0.9,t.a))discard;if(hz<smoothstep(r0,r1,distance(vW,cameraPosition)))discard;gl_FragColor=vec4(t.rgb,1.0);}'});
  const W=w*d.cell,H=h*d.cell,g=new THREE.PlaneGeometry(W,H);
  const me=new THREE.Mesh(g,m);me.position.set(d.x0+W/2,d.y0+H/2,d.z-0.05);me.userData.fp=true;me.renderOrder=-1;me.frustumCulled=false;return me;
}
function fpTick(){
  if(!FPD||!FP_ON){for(const k in rooms){const r=rooms[k];if(r.fp)r.fp.visible=false;}return;}
  for(const k in rooms){const r=rooms[k];if(!r.g)continue;const n=r.placement?r.placement.room:r.key;const d=FPD[n];if(!d)continue;
    if(!r.fp){r.fp=mkFP(d);r.g.add(r.fp);}
    else if(r.fp.parent!==r.g)r.g.add(r.fp);
    r.fp.visible=!r.proxy&&mode==='walk';}
}
siteTick=dt=>{
  hoverTick(dt);fpTick();
  {const act=idleOn&&mode==='walk'&&ctx.type==='room'&&!popOpen&&!window.archHover&&!window.archHold&&(guideOpen||performance.now()-lastAct>1500);
   if(mode!=='walk')swAmp=0;
   swAmp+=((act?1:0)-swAmp)*(1-Math.exp(-dt*(act?1.2:5)));
   if(swAmp>0.002&&mode==='walk'){walk.yaw+=SWEEP*swAmp*dt;applyWalk();}}
  if(guideOpen||popOpen||window.archOpen){for(const k in keys)keys[k]=false;}
  if(mode!=='walk'||ctx.type!=='room'||!curKeyName||guideOpen||popOpen||performance.now()<cool)return;
  for(const d of doors){
    if(d.stanza!==curKeyName)continue;
    const dist=Math.hypot(walk.pos.x-d.x,walk.pos.y-d.y),R=d.r||1;
    if(dist<R&&!d._seen){
      popDoor=d;d._seen=true;popOpen=true;
      $('dpName').textContent='→ '+(NAMES[d.a]||d.a);$('doorPop').hidden=false;
      for(const k in keys)keys[k]=false;rotV=0;pitV=0;
      break;
    }
    if(dist>R*1.6)d._seen=false;
  }
};

// --- strumenti (H = pannello tecnico, G = porte) ---
function typing(e){const t=e.target&&e.target.tagName;return t==='INPUT'||t==='TEXTAREA'||t==='SELECT';}
window.addEventListener('keydown',e=>{
  if(typing(e)||e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.code==='KeyH'){const h=$('hud');h.hidden=!h.hidden;$('fps').hidden=h.hidden;document.body.classList.toggle('dev',!h.hidden);}
  if(e.code==='KeyG'&&ctx.type==='room'){const p=$('doorEd');p.hidden=!p.hidden;if(!p.hidden)fillDoorEd();}
});
function fillDoorEd(){
  const sel=$('deTo');sel.innerHTML='';
  const seen=new Set();
  for(const r of Object.values(rooms)){if(!r.placement||seen.has(r.placement.room)||r.placement.room===curKeyName)continue;seen.add(r.placement.room);
    const o=document.createElement('option');o.value=r.placement.room;o.textContent=NAMES[r.placement.room]||r.placement.room;sel.appendChild(o);}
  let l=[];try{l=JSON.parse(localStorage.getItem('porte')||'[]');}catch(e){}
  $('deJson').value=JSON.stringify(l);
}
$('deAdd').onclick=()=>{
  let l=[];try{l=JSON.parse(localStorage.getItem('porte')||'[]');}catch(e){}
  l.push({stanza:curKeyName,x:+walk.pos.x.toFixed(2),y:+walk.pos.y.toFixed(2),r:parseFloat($('deR').value)||1,a:$('deTo').value});
  try{localStorage.setItem('porte',JSON.stringify(l));}catch(e){}
  $('deJson').value=JSON.stringify(l);loadDoors();
};
$('deClr').onclick=()=>{try{localStorage.removeItem('porte');}catch(e){}$('deJson').value='[]';loadDoors();};

// --- avvio ---
setCrumbs([]);
$('floorsBox').style.visibility='hidden';
loadDoors();
load(p=>{$('hload').textContent='Carico l’edificio… '+Math.round(p*100)+'%';})
  .then(()=>{$('hload').textContent='';tryReady();})
  .catch(err=>{console.error(err);$('hload').textContent='Errore nel caricamento: '+err.message+' (apri il sito da un server, vedi LEGGIMI)';});
$('skip').hidden=true;
{const cv=$('cover');let go=false;
 const enter=()=>{if(go||$('home').classList.contains('out'))return;go=true;   // dentro una stanza o in mappa l'intro non parte (es. Invio)
  try{window.__introClose&&window.__introClose();}catch(e){}cv.classList.add('out');setTimeout(()=>cv.remove(),1000);setTimeout(()=>{try{window.facStart&&window.facStart();window.facHover&&window.facHover(0);}catch(e){}$('skip').hidden=false;startIntro();},1050);};
 // lista dei centri sociali: [nome, nascita - sgombero, costruzione %, entrabile]
 const CENTRI=[['casa loca','2003 - 2024',3],['pergola tribe','',2],['spazio libero tortuga','',4],['leoncavallo','1975 - 2025',14],['rock squat','',1],['metropolix','',3],['v33','',2],['Macao','2012 - 2021',23,true],['Bulk','1999 - 2005',12],['mandragora','',5],['stecca degli artigliani','',10],['stamperia occupata','2010 - 2011',2],['virus','1982 - 1984',1],['blackout','',4],['lambretta ex','',3],['ex cuem','',2],['laboratorio anarchico occupato','',5],['fabbrikone','',1],['la cueva','',3],['bottiglieria occupata','2010',0],['ardita','',2],['adrenaline','',1],['lab zero','',4],['orso','',2],['base di solidarieta popolare','',3],['golgonooza','',5],['csa torricelli','',1],['latteria occupta','',2],['corvaccio','',3]];
 const LS=$('clist'),IN=LS.firstElementChild,iL=$('cInfoL'),iR=$('cInfoR');
 CENTRI.sort((a,b)=>a[0].localeCompare(b[0],'it',{sensitivity:'base'}));
 CENTRI.unshift(['Civicozero']);
 const items=CENTRI.map(c=>{const d=document.createElement('div');d.className='it'+(c[3]?' ok':'');d.textContent=c[0];IN.appendChild(d);return d;});
 const mc=document.createElement('canvas').getContext('2d');
 const hk=()=>Math.max(.55,Math.min(1,innerWidth/1440));
 const SL=()=>50*hk(), T0=()=>innerHeight*.2+217*Math.min(1,innerWidth/1440,innerHeight/900)-SL()/2;
 const wAt=(i,fs)=>{mc.font='900 100px "Druk Cond", Impact, sans-serif';return mc.measureText(CENTRI[i][0].toUpperCase()).width*fs/100;};
 const bigFs=i=>Math.min(200*hk(),innerWidth*.44*100/Math.max(1,wAt(i,100)));
 const CAP=.72;
 let h=-1,DEL=0,px=0,py=null;
 function layout(){const k=hk();document.documentElement.style.setProperty('--hk',String(k));
  IN.style.paddingTop=T0()+'px';IN.style.paddingBottom=(innerHeight*.02)+'px';
  items.forEach((d,i)=>{d.style.height=SL()+'px';d.style.lineHeight=SL()+'px';d.style.fontSize=(i===h?bigFs(i):48*k)+'px';});}
 function info(){if(h<0||h===0||!CENTRI[h]){iL.classList.remove('on');iR.classList.remove('on');return;}
  const c=CENTRI[h];iL.querySelector('.v').textContent=c[1]||'—';iR.querySelector('.v').textContent=(c[2]||0)+'%';
  const y=T0()+h*SL()+SL()/2-LS.scrollTop;iL.style.top=y+'px';iR.style.top=y+'px';iL.classList.add('on');iR.classList.add('on');}
 function setH(n){
  if(n<0&&!window.introHold)n=0;
  if(n===h)return;h=n;
  DEL=n>=0?(CAP*(bigFs(n)-48*hk()))/2+(12-7)*hk():0;
  items.forEach((d,i)=>{d.classList.toggle('h',i===n);d.style.fontSize=(i===n?bigFs(n):48*hk())+'px';
   const dy=n<0?0:(i<n?-DEL:(i>n?DEL:0));d.style.transform=dy?'translateY('+dy+'px)':'';});
  info();try{window.facHover&&window.facHover(n>=0&&CENTRI[n][3]?1:0);}catch(e){}}
 let cand=-2,candT=0;
 function want(t){            // aspetta un attimo prima di cambiare: niente reazioni nervose
  if(t===h){clearTimeout(candT);cand=-2;return;}
  if(t===cand)return;
  cand=t;clearTimeout(candT);candT=setTimeout(()=>{cand=-2;setH(t);},t<0?60:45);}
 function pick(){
  if(py==null)return;if(window.introHold){want(-1);return;}
  const sl=SL(),t0=T0(),sc=LS.scrollTop;
  if(h>=0){const yc=t0+h*sl+sl/2-sc,fs=bigFs(h),hb=CAP*fs/2+6*hk(),w=wAt(h,fs)/2+30;
   if(Math.abs(py-yc)<hb){want(h);return;}}
  let y=py+sc;if(h>=0){const yc=t0+h*sl+sl/2;y+=(py+sc<yc)?DEL:-DEL;}
  let idx=Math.floor((y-t0)/sl);
  if(idx<0||idx>=items.length){want(-1);return;}
  want(idx);}
 layout();window.__home={LS,items,T0,SL,hk,big0:()=>bigFs(0),del0:()=>CAP*(bigFs(0)-48*hk())/2+5*hk(),rest:()=>{if(h===0)return;LS.classList.add('nt');cand=-2;clearTimeout(candT);setH(0);void LS.offsetWidth;LS.classList.remove('nt');setTimeout(()=>{if(!window.introHold)pick();},450);},clear:()=>{cand=-2;clearTimeout(candT);setH(-1);}};addEventListener('resize',()=>{layout();setH(-1);});
 addEventListener('pointermove',e=>{px=e.clientX;py=e.clientY;},true);document.documentElement.addEventListener('pointerleave',()=>{py=null;});
 cv.addEventListener('pointermove',e=>{px=e.clientX;py=e.clientY;pick();});
 cv.addEventListener('pointerleave',()=>{py=null;clearTimeout(candT);cand=-2;setH(-1);});
 LS.addEventListener('scroll',()=>{pick();info();},{passive:true});
 cv.addEventListener('click',()=>{if(h>=0&&CENTRI[h][3])enter();});
 addEventListener('keydown',e=>{if(!go&&!window.introOn&&e.key==='Enter'){e.preventDefault();enter();}},true);}


// ===== cursore personalizzato + navigazione con il mouse (stile Street View) =====
const curCache={};let curRot=null;
function arrowCur(rot){
  const q=Math.round(rot/8)*8;
  if(!curCache[q]){
    const svg='<svg xmlns="http://www.w3.org/2000/svg" width="44" height="44" viewBox="0 0 44 44"><g transform="rotate('+(q+22)+' 22 22)"><path d="M22 22v17.5l4.4-4 3 6.8 2.7-1.2-3-6.7h6z" fill="#000" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></g></svg>';
    curCache[q]='url("data:image/svg+xml,'+encodeURIComponent(svg)+'") 22 22, default';
  }
  return curCache[q];
}
addEventListener('pointerdown',()=>{$('tip').classList.add('dn');},true);
addEventListener('pointerup',()=>{$('tip').classList.remove('dn');},true);
function turnCur(z){
  const k='t'+z;
  if(!curCache[k]){
    const tr=z==='L'?'translate(44 0) scale(-1 1)':z==='U'?'rotate(-90 22 22)':'';
    const svg='<svg xmlns="http://www.w3.org/2000/svg" width="44" height="44" viewBox="0 0 44 44"><g transform="'+tr+'"><path d="M9 27A13 13 0 0 1 35 27" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M35 34.5L29.5 25.5H40.5Z" fill="#fff" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M9 27A13 13 0 0 1 35 27" fill="none" stroke="#000" stroke-width="2.6" stroke-linecap="round"/><path d="M35 33L31 26.5H39Z" fill="#000"/></g></svg>';
    curCache[k]='url("data:image/svg+xml,'+encodeURIComponent(svg)+'") 22 22, default';
  }
  return curCache[k];
}
const zoneOf=(x,y)=>null;
const walkOK=()=>mode==='walk'&&ctx.type==='room'&&!guideOpen&&!popOpen&&!window.archOpen;
addEventListener('pointermove',e=>{
  if(e.pointerType&&e.pointerType!=='mouse')return;
  const z=(e.target===canvas&&walkOK())?zoneOf(e.clientX,e.clientY):null;
  const on=e.target===canvas&&walkOK()&&(z||!e.buttons);
  if(on){
    let key,val;
    if(z==='L'||z==='R'){key=z;val=turnCur(z);}
    else if(z==='B'){key='B';val=arrowCur(180);}
    else if(z==='T'){key='T';val=turnCur('U');}
    else{const rot=Math.max(-80,Math.min(80,Math.round((e.clientX/innerWidth*2-1)*80)));key=Math.round(rot/8)*8;val=arrowCur(key);}
    if(key!==curRot){curRot=key;canvas.style.cursor=val;}
  }else if(curRot!==null){curRot=null;canvas.style.cursor='';}
},{passive:true});
$('guide').addEventListener('click',e=>{if(e.target===$('go'))return;if(!$('go').disabled)$('go').click();else guideWant=true;});

// click sulla scena = vai in quel punto (trascinare continua a ruotare lo sguardo)
let cmDown=null,mvA=null;
let edge=null;
canvas.addEventListener('pointerdown',e=>{const z=walkOK()&&e.button===0?zoneOf(e.clientX,e.clientY):null;cmDown={x:e.clientX,y:e.clientY,t:performance.now(),z};mvA=null;if(z){edge={z,t:0,held:true};idleStop();}});
addEventListener('pointerup',()=>{if(edge)edge.held=false;},true);
addEventListener('pointercancel',()=>{if(edge)edge.held=false;},true);
canvas.addEventListener('pointerup',e=>{
  const d=cmDown;cmDown=null;
  if(!d||d.z||mode!=='walk'||ctx.type!=='room'||guideOpen||popOpen||window.archOpen)return;
  if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>6||performance.now()-d.t>500)return;
  const r=canvas.getBoundingClientRect();
  const v=new THREE.Vector3(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1,0.5).unproject(camera).sub(camera.position).normalize();
  const hl=Math.hypot(v.x,v.y);if(hl<1e-4)return;
  let dist=1.8;
  if(v.z<-0.03){dist=Math.min(3.8,EYE*hl/-v.z);}
  if(dist<0.5)return;
  dist*=stepK();
  const hx=v.x/hl,hy=v.y/hl;
  mvA={t:0,x0:walk.pos.x,y0:walk.pos.y,x1:walk.pos.x+hx*dist,y1:walk.pos.y+hy*dist,T:0.35+dist*0.12};
  idleStop();
});
const _st=siteTick;
siteTick=dt=>{
  if(edge){
    let any=false;for(const k in keys)if(keys[k])any=true;
    if(any||!walkOK()||(!edge.held&&edge.t>=0.4))edge=null;
    else{
      edge.t+=dt;
      if(edge.z==='L')walk.yaw+=1.3*dt;else if(edge.z==='R')walk.yaw-=1.3*dt;else if(edge.z==='T')walk.pitch=Math.min(1.1,walk.pitch+1.0*dt);
      else{walk.pos.x-=Math.cos(walk.yaw)*2.2*dt;walk.pos.y-=Math.sin(walk.yaw)*2.2*dt;collide(walk.pos);}
      applyWalk();idleStop();
    }
  }
  if(mvA){
    let any=false;for(const k in keys)if(keys[k])any=true;
    if(any||popOpen||guideOpen||window.archOpen||mode!=='walk')mvA=null;
    else{
      mvA.t+=dt;const u=Math.min(1,mvA.t/mvA.T),k=u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2;
      walk.pos.x=mvA.x0+(mvA.x1-mvA.x0)*k;walk.pos.y=mvA.y0+(mvA.y1-mvA.y0)*k;
      collide(walk.pos);applyWalk();idleStop();
      if(u>=1)mvA=null;
    }
  }
  _st(dt);
};


// ===== ARCHIVIO: lista dei materiali usati per ricostruire il luogo =====
// I materiali si scrivono in data/archivio.json (vedi data/archivio.esempio.json).
(function(){
  const A=$('arch'),L=$('aList'),V=$('aView'),nArc=$('nArc');
  const DWELL=600;                        // ms di hover prima di essere portata nel punto dello spazio
  const PH=[];for(let i=0;i<40;i++)PH.push(i===0?{n:'000',fonte:'YouTube',titolo:'Terra di nessuno',anno:'2014',autore:'',stanza:'salone',pos:[0,3],yaw:200,pitch:-0.05*57.3}:{n:'000',fonte:'YouTube',titolo:'Terra di nessuno',anno:'2014',autore:''});
  let hideT=0,viewT=0,all=PH,usePH=true,items=PH,inRoom=false,hi=-1,dw=null,flown=-1,busy=false;
  const esc=t=>String(t==null?'':t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  function build(){
    L.innerHTML=items.length?items.map((it,i)=>'<div class="ar" data-i="'+i+'" style="--d:'+Math.min(i,28)+'"><span>'+esc(it.n)+'</span><span>'+esc(it.fonte)+'</span><span>'+esc(it.titolo)+'</span><span>'+esc(it.anno)+'</span><span>'+esc(it.autore)+'</span></div>').join(''):'<div class="anone">Nessun materiale per questa stanza.</div>';
  }
  fetch('data/archivio.json').then(r=>r.ok?r.json():null).catch(()=>null).then(a=>{if(Array.isArray(a)&&a.length){all=a;usePH=false;}if(window.archOpen)pick();});
  const scale=()=>A.style.setProperty('--ak',String(Math.max(.55,Math.min(1,innerWidth/1440))));scale();addEventListener('resize',scale);
  function setHi(i){
    if(i===hi)return;
    const old=L.querySelector('.ar.h');if(old)old.classList.remove('h');
    hi=i;clearTimeout(dw);dw=null;window.archHold=false;if(i<0)flown=-1;
    if(i<0)return;
    L.children[i].classList.add('h');
    if(i!==flown)dw=setTimeout(()=>{flown=i;window.archHold=true;fly(items[i]);},DWELL);
  }
  L.addEventListener('pointermove',e=>{const r=e.target.closest('.ar');setHi(r?+r.dataset.i:-1);});
  L.addEventListener('pointerleave',()=>setHi(-1));
  L.addEventListener('click',e=>{const r=e.target.closest('.ar');if(r){e.stopPropagation();showItem(items[+r.dataset.i]);}});
  A.addEventListener('click',e=>{if(!e.target.closest('.ar'))closeArch();});
  // portare la camera nel punto dello spazio legato al materiale
  async function fly(it){
    if(!it||busy||!window.archOpen||!inRoom)return;
    const room=it.stanza||it.room,pos=it.pos||(it.x!=null?[it.x,it.y]:null);
    if(!room&&!pos)return;
    busy=true;window.archFly=true;
    try{
      if(room&&room!==curKeyName){await goToRoom(room);}
      if(pos&&ctx.type==='room'){
        const x1=Array.isArray(pos)?+pos[0]:+pos.x,y1=Array.isArray(pos)?+pos[1]:+pos.y;
        const yaw1=it.yaw!=null?it.yaw*Math.PI/180:null,pit1=it.pitch!=null?it.pitch*Math.PI/180:null;
        const p0=walk.pos.clone(),yw0=walk.yaw,pt0=walk.pitch,T=2600;let dy=0;
        if(yaw1!=null){dy=yaw1-yw0;while(dy>Math.PI)dy-=2*Math.PI;while(dy<-Math.PI)dy+=2*Math.PI;}
        await new Promise(res=>{const t0=performance.now();(function st(){
          if(!window.archOpen){res();return;}
          const u=Math.min(1,(performance.now()-t0)/T),k=u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2;
          walk.pos.x=p0.x+(x1-p0.x)*k;walk.pos.y=p0.y+(y1-p0.y)*k;
          if(yaw1!=null)walk.yaw=yw0+dy*k;if(pit1!=null)walk.pitch=pt0+(pit1-pt0)*k;
          collide(walk.pos);applyWalk();
          if(u<1)requestAnimationFrame(st);else res();})();});
      }
    }catch(e){console.error(e);}
    busy=false;window.archFly=false;if(hi>=0&&hi===flown)window.archHold=true;
  }
  // visualizzatore del materiale completo
  function showItem(it){
    const l=it.link||it.url||'',m=V.querySelector('.am'),b=V.querySelector('.ab');
    m.innerHTML='<h2>'+esc(it.titolo)+'</h2><p>'+[it.fonte,it.anno,it.autore].filter(Boolean).map(esc).join(' · ')+'</p>';
    let h='';const yt=l.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{6,})/);
    if(yt)h='<iframe src="https://www.youtube.com/embed/'+yt[1]+'" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>';
    else if(/\.(png|jpe?g|gif|webp|avif|svg)(\?|$)/i.test(l))h='<img src="'+esc(l)+'" alt="'+esc(it.titolo)+'">';
    else if(/\.(mp4|webm|mov)(\?|$)/i.test(l))h='<video src="'+esc(l)+'" controls autoplay></video>';
    else if(/\.(mp3|m4a|wav|ogg)(\?|$)/i.test(l))h='<audio src="'+esc(l)+'" controls autoplay></audio>';
    else if(/\.pdf(\?|$)/i.test(l))h='<iframe src="'+esc(l)+'"></iframe>';
    else if(l)h='<a class="alink" href="'+esc(l)+'" target="_blank" rel="noopener">Apri il materiale</a>';
    else h='<p class="anone">Materiale non ancora aggiunto.</p>';
    b.innerHTML=h;clearTimeout(viewT);V.hidden=false;void V.offsetWidth;requestAnimationFrame(()=>V.classList.add('on'));
  }
  function closeView(){if(V.hidden)return;V.classList.remove('on');clearTimeout(viewT);viewT=setTimeout(()=>{V.hidden=true;V.querySelector('.ab').innerHTML='';},380);}
  $('aClose').onclick=e=>{e.stopPropagation();closeView();};
  V.addEventListener('click',e=>{if(e.target===V)closeView();});
  function pick(){inRoom=ctx.type==='room'&&!!curKeyName;const F=window.archFilter;items=usePH?all:((inRoom||F)?all.filter(it=>{const rm=it.stanza||it.room;if(!F)return rm===curKeyName;if(F.all)return true;if(F.room)return rm===F.room;return (MENU[F.floor]||[]).includes(rm);}):all);A.classList.toggle('full',!inRoom);build();}
  function openArch(){window.smartNav(()=>{window.archHold=false;window.archHover=false;if(rn.r&&ctx.type==='room')window.archFilter={floor:rn.r.floorKey,room:rKey(rn.r)};else window.archFilter=null;rn.openF=rn.openR=false;rn.sel=null;pick();clearTimeout(hideT);window.archOpen=true;A.hidden=false;void A.offsetWidth;requestAnimationFrame(()=>A.classList.add('on'));document.body.classList.add('arch');nArc.classList.add('on');setHi(-1);flown=-1;L.scrollTop=0;renderRNav();});}
  function closeArch(){window.smartNav(()=>{window.archFly=false;window.archHover=false;closeView();window.archOpen=false;A.classList.remove('on');clearTimeout(hideT);hideT=setTimeout(()=>{if(!window.archOpen)A.hidden=true;},420);document.body.classList.remove('arch');nArc.classList.remove('on');setHi(-1);window.archFilter=null;rn.openF=rn.openR=false;rn.sel=null;renderRNav();});}
  window.archRepick=()=>{pick();setHi(-1);flown=-1;L.scrollTop=0;};
  nArc.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();window.archOpen?closeArch():openArch();});
  ['nMac','nRoom','nNext','logo'].forEach(id=>{const el=$(id);if(el)el.addEventListener('click',()=>{if(window.archOpen)closeArch();},true);});
  const rel=()=>{if(!window.archOpen)window.archHold=false;};addEventListener('keydown',rel,true);addEventListener('pointerdown',rel,true);
  addEventListener('keydown',e=>{if(e.key==='Escape'&&window.archOpen){e.preventDefault();V.hidden?closeArch():closeView();}},true);
})();


// ===== cronologia del browser: indietro/avanti e ricarica nella stessa stanza =====
(function(){
  let restoring=false;
  const hashOf=()=>decodeURIComponent(location.hash.replace(/^#/,'')).split('/')[0];
  const push=h=>{if(restoring)return;if(hashOf()===h)return;try{history.pushState({h},'','#'+h);}catch(e){}};
  const prevRC=onRoomChanged;
  onRoomChanged=r=>{if(prevRC)prevRC(r);push(r.placement?r.placement.room:r.key);};
  const _gon=goOverviewNow;goOverviewNow=function(){_gon();push('mappa');};
  const w=ms=>new Promise(r=>setTimeout(r,ms));
  const roomByName=n=>Object.values(rooms).find(o=>o.placement&&o.placement.room===n);
  addEventListener('popstate',async()=>{
    if(!siteReady||restoring)return;
    const h=hashOf();restoring=true;
    try{
      if(h==='mappa'){leaveHome();if(!mapOpen)await goOverview();}
      else if(h&&roomByName(h)){leaveHome();seenIntro.add(h);if(!(ctx.type==='room'&&curKeyName===h&&!mapOpen))await goToRoom(h);}
      else await showHome();
    }catch(e){console.error(e);}
    restoring=false;
  });
  // ricarica: si riparte dalla stanza (o dalla mappa) dove si era
  const h0=hashOf();
  if(h0&&/^[\w-]+$/.test(h0)){
    const cv0=$('cover');if(cv0)cv0.remove();
    $('home').classList.add('out');document.body.classList.remove('nobar');
    $('hload').textContent='Carico l’edificio…';
    (async()=>{
      while(!siteReady||!SAL())await w(250);
      restoring=true;
      try{
        $('hload').textContent='';
        if(h0==='mappa'){setA(1);goOverviewNow();}
        else{
          const t=roomByName(h0)||SAL();
          seenIntro.add(h0);seenIntro.add('salone');
          setA(1);await enterRoom(t,null);setA(1);
          if(!roomByName(h0))history.replaceState({h:'salone'},'','#salone');
        }
      }catch(e){console.error(e);}
      restoring=false;
    })();
  }
})();

// barra di navigazione in scala con la larghezza (Figma 1440): più piccola su schermi stretti
(function(){const f=()=>document.documentElement.style.setProperty('--bk',String(Math.max(.5,Math.min(.95,innerWidth/1440*.95))));f();addEventListener('resize',f);})();

// logo -> home con la lista dei centri sociali (ricarica senza hash)
(function(){const lg=document.getElementById('logo');if(!lg)return;
lg.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();try{sessionStorage.setItem('noIntro','1');}catch(_){}location.href=location.pathname+location.search;},true);})();

// sottotitoli: neri/grigio scuro quando lo sfondo dietro è chiaro
(function(){const sub=document.getElementById('sub');if(!sub)return;
const c=document.createElement('canvas');c.width=24;c.height=6;const x=c.getContext('2d',{willReadFrequently:true});let n=0,lum=0.2,dark=false;
window.__subLum=function(){if(++n%8)return;
 const sp=sub.firstChild;if(!sp||!sp.classList.contains('on')){return;}
 try{const cv=renderer.domElement,r=sp.getBoundingClientRect();if(!r.width)return;
  const k=cv.width/innerWidth,pad=12;
  x.drawImage(cv,(r.left-pad)*k,(r.top-pad)*k,(r.width+2*pad)*k,(r.height+2*pad)*k,0,0,24,6);
  const d=x.getImageData(0,0,24,6).data;let s=0;for(let i=0;i<d.length;i+=4)s+=(0.2126*d[i]+0.7152*d[i+1]+0.0722*d[i+2])/255;
  lum+=(s/(d.length/4)-lum)*0.35;
  if(!dark&&lum>0.5)dark=true;else if(dark&&lum<0.38)dark=false;
  sub.classList.toggle('lt',dark);}catch(e){}};})();

// Archivio: etichetta con il nome della stanza disattivata (richiesta: non deve più comparire)
(function(){const a=document.getElementById('nArc');if(!a)return;const ax=a.querySelector('.ax');if(!ax)return;
const set=()=>{let t='';try{const f=window.archOpen&&window.archFilter;const nm=k=>String(NAMES[k]||k);if(f)t=' '+(f.room?nm(f.room):(FLN[f.floor]||'')).toLowerCase();else if(ctx&&ctx.type==='room'&&curKeyName)t=' '+nm(curKeyName).toLowerCase();}catch(e){}ax.textContent='';};
window.archLabel=set;a.addEventListener('mouseenter',set);a.addEventListener('focus',set);a.addEventListener('click',set);})();


// intro: il testo sparisce quando si apre un altro contenuto (UI, archivio, popup), non quando ci si muove nello spazio
(function(){const hide=()=>{if(roomIntroOn&&window.roomIntroHide)window.roomIntroHide();};
document.addEventListener('click',e=>{const t=e.target;if(!t||!t.closest)return;if(t.closest('canvas'))return;if(t.closest('a,button,[role=button],.nb,#crumbs,#arch,#aView'))hide();},true);
setInterval(()=>{if(window.archOpen||popOpen)hide();},150);})();

// ===== INTRO al sito: prima parte animata da sola, poi la lista dei centri sociali si apre con lo scroll =====
(function(){
 const I=document.getElementById('intro');if(!I)return;
 let skipIt=false;try{skipIt=!!location.hash||sessionStorage.getItem('noIntro')==='1';sessionStorage.removeItem('noIntro');}catch(e){skipIt=!!location.hash;}
 if(skipIt){I.remove();return;}
 window.introOn=true;window.introHold=true;I.hidden=false;document.body.classList.add('ih');
 const B=document.body,COV=document.getElementById('cover');
 const L=[...I.querySelectorAll('.il p')],C1=I.querySelector('.it1'),C2=I.querySelector('.it2'),D=[...I.querySelectorAll('.idis')],IDW=I.querySelector('.idw'),SK=I.querySelector('#iSkip');
 const S=()=>Math.min(1,innerWidth/1440,innerHeight/900),BK=()=>parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bk'))||1;
 const put=(el,st,d,dl)=>{el.style.setProperty('--d',d+'s');el.style.transitionDelay=(dl||0)+'s';el.style.opacity=st[2];el.style.transform='translateY(calc('+st[0]+'vh + '+(st[1]*S())+'px))';};
 const LS_=[{pre:[30,-3,0],in:[30,-33,1],out:[30,-75,0]},{pre:[50,-63,0],in:[50,-93,1],out:[50,-135,0]},{pre:[60,-33,0],in:[60,-63,1],out:[60,-105,0]}];
 const CZ={pre:[20,137,0],in:[20,107,1]},TG={pre:[40,165,0],in:[40,135,1]};
 L.forEach((el,i)=>put(el,LS_[i].pre,0));put(C1,CZ.pre,0);put(C2,TG.pre,0);
 // sottotitoli: partono al centro dello schermo, poi scendono in basso
 const idwDown=()=>{const h=IDW.offsetHeight||40,bot=52*BK();return -(innerHeight/2-bot-h/2);};
 IDW.style.transition='none';IDW.style.opacity=1;IDW.style.transform='translateY('+idwDown()+'px)';void IDW.offsetWidth;
 const IS=D[2];const HINT=document.createElement('div');HINT.className='iscr';HINT.textContent='Scorri per continuare';I.appendChild(HINT);
 const tm=[];let done=false,phase=0,p=0;const at=(s,f)=>tm.push(setTimeout(f,s*1000));
 let seenList=false,stage=-1,busy=true,sq=[],accB=0,tB=0;
 const sat=(s,f)=>{const o={f,d:false};o.id=setTimeout(()=>{o.d=true;f();},s*1000);sq.push(o);tm.push(o.id);};
 function flush(){I.classList.add('ff');const l=sq;sq=[];l.forEach(o=>{if(!o.d){clearTimeout(o.id);o.d=true;o.f();}});lastEnd=0;setTimeout(()=>I.classList.remove('ff'),450);}
 function beginSeq(){busy=true;accB=0;tB=performance.now();}
 sat(.3,()=>D[0].classList.add('on'));sat(.75,()=>D[1].classList.add('on'));
 sat(2.1,()=>{stage=0;busy=false;lastEnd=performance.now();HINT.style.opacity=1;});
 tB=performance.now();
 function seq1(){beginSeq();
  sat(0,()=>{[D[0],D[1]].forEach(d=>{d.style.transition='opacity .4s ease';d.style.opacity=0;});setTimeout(()=>{D[0].style.display='none';D[1].style.display='none';},450);});
  sat(.2,()=>put(L[0],LS_[0].in,.5));sat(.55,()=>put(L[1],LS_[1].in,.5));sat(.9,()=>put(L[2],LS_[2].in,.5));
  sat(1.5,()=>{stage=1;busy=false;lastEnd=performance.now();});}
 function seq2(){beginSeq();
  sat(0,()=>{put(L[0],LS_[0].out,.65,0);put(L[1],LS_[1].out,.65,.05);put(L[2],LS_[2].out,.65,.1);[D[0],D[1]].forEach(d=>{d.style.transition='opacity .6s ease';d.style.opacity=0;});setTimeout(()=>{D[0].style.display='none';D[1].style.display='none';},700);});
  sat(.35,()=>{put(C1,CZ.in,.7);B.classList.remove('ih');B.classList.add('ih2');I.style.background='transparent';});
  sat(.9,()=>put(C2,TG.in,.6));
  sat(1.5,()=>{stage=2;phase=1;busy=false;lastEnd=performance.now();I.style.pointerEvents='none';SK.style.visibility='hidden';SK.style.pointerEvents='none';});}
 // ---- scroll: CIVICO ZERO scende nella lista come primo elemento ----
 const ease=x=>x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2;
 function render(){const H=window.__home;if(!H)return;const e=ease(p),k0=S();
  const y0=.2*innerHeight+107*k0+110*k0,y1=H.T0()+H.SL()/2;
  const sc=1+(H.big0()/(220*k0)-1)*e,dy=(y1-y0)*e;
  C1.style.setProperty('--d','0s');C1.style.transitionDelay='0s';
  C1.style.transform='translateY(calc(20vh + '+(107*k0+dy)+'px)) scale('+sc+')';C1.style.transformOrigin='50% 50%';
  C1.style.color='rgb(197,10,10)';
  C2.style.setProperty('--d','0s');C2.style.transitionDelay='0s';C2.style.opacity=Math.max(0,1-p*4);
  B.style.setProperty('--cp',Math.min(1,Math.max(0,(p-.12)/.5)));const c1c=y0+(y1-y0)*e,half=110*k0*sc,nat=H.T0()+H.SL()*1.5,want=c1c+half+H.SL()*.5+10*(1-e)+(1-e)*160*k0;B.style.setProperty('--cy',(Math.max(0,want-nat)*(1-e)+H.del0()*e)+'px');
  const top=p>=1;C1.style.visibility=top?'hidden':'visible';H.items[0].style.visibility=top?'':'hidden';B.classList.toggle('ih3',top);
  HINT.style.opacity=Math.max(0,1-p*6);SK.style.opacity=Math.max(0,1-p*6);if(top)seenList=true;SK.style.visibility=(p>.2||seenList||stage>=2)?'hidden':'visible';SK.style.pointerEvents=seenList?'none':SK.style.pointerEvents;window.introOn=!top;window.introHold=!top;if(!top)H.clear();else H.rest();}
 let anim=false,lastEnd=0,animT=0,accA=0,animT0=0,animSkip=false;
 function go(tgt){anim=true;animT=tgt;accA=0;animSkip=false;const st=p,t0=performance.now(),D=420;animT0=t0;
  const step=t=>{const k=animSkip?1:Math.min(1,(t-t0)/D);p=st+(tgt-st)*k;render();if(k<1&&!done)requestAnimationFrame(step);else{p=tgt;render();anim=false;lastEnd=performance.now();}};
  requestAnimationFrame(step);}
 let locked=false,lw=0,gTop=false;window.__dbg=()=>({stage,p,busy,locked,anim,phase});
 function onScroll(dy,ng){if(done||Math.abs(dy)<2)return;if(busy||anim)return;
  if(performance.now()-lastEnd<400)return;if(stage===0){if(dy>0){locked=true;seq1();}return;}if(stage===1){if(dy>0){locked=true;seq2();}return;}if(stage<2)return;const tgt=dy>0?1:0;if(tgt===p)return;if(phase===1)phase=2;locked=true;go(tgt);}
 const atTop=()=>{const H=window.__home;return !H||H.LS.scrollTop<=1;};
 addEventListener('wheel',e=>{if(done)return;const t=performance.now(),ng=t-lw>200;lw=t;if(p>=1){if(ng)gTop=atTop();if(e.deltaY<0&&gTop&&atTop()&&phase>=1){e.preventDefault();onScroll(e.deltaY,ng);}return;}e.preventDefault();onScroll(e.deltaY,ng);},{passive:false});
 let ty=null,tng=false;addEventListener('touchstart',e=>{ty=e.touches[0].clientY;tng=true;gTop=atTop();},{passive:true});
 addEventListener('touchmove',e=>{if(done||ty==null)return;const y=e.touches[0].clientY,d=ty-y;if(p>=1&&!(d<0&&gTop&&atTop())){ty=y;return;}onScroll(d,tng);tng=false;ty=y;e.preventDefault();},{passive:false});
 function close(){if(done)return;done=true;tm.forEach(clearTimeout);window.introOn=false;window.introHold=false;
  const H=window.__home;if(H)H.items[0].style.visibility='';
  B.classList.remove('ih','ih2','ih3');B.style.removeProperty('--cp');B.style.removeProperty('--cy');
  I.style.transition='opacity .5s ease';I.style.opacity=0;
  setTimeout(()=>I.remove(),600);}
 window.__introClose=close;
 function toClaim(){if(done)return;let g=0;while(stage<2&&g++<6){if(busy||stage===-1){flush();continue;}if(stage===0)seq1();else if(stage===1)seq2();flush();}}
 SK.addEventListener('click',()=>{if(done)return;if(stage<2){toClaim();}else if(p<1&&!anim){go(1);}});
 addEventListener('keydown',e=>{if(done)return;if(p>=1&&!((e.key==='ArrowUp'||e.key==='PageUp')&&atTop()))return;
  if(e.key==='ArrowDown'||e.key==='PageDown'||e.key===' '){e.preventDefault();e.stopImmediatePropagation();onScroll(e.key==='ArrowDown'?120:innerHeight*.6,!e.repeat);}
  else if(e.key==='ArrowUp'||e.key==='PageUp'){e.preventDefault();e.stopImmediatePropagation();onScroll(e.key==='ArrowUp'?-120:-innerHeight*.6,!e.repeat);}
  else if(e.key==='Enter'){e.preventDefault();e.stopImmediatePropagation();}},true);
})();

// ===== bottone Chiudi per i sottotitoli =====
(function(){const sub=document.getElementById('sub');if(!sub)return;
 const b=document.createElement('button');b.id='subClose';b.innerHTML='<svg class="ar" viewBox="0 0 7 7" aria-hidden="true"><use href="#ic-ar"/></svg>Chiudi';document.body.appendChild(b);
 let room=null;
 const upd=()=>{const sp=sub.firstChild,on=!!(sp&&sp.classList.contains('on'))&&!sub.classList.contains('sx')&&!window.introOn;b.classList.toggle('on',on);};
 new MutationObserver(upd).observe(sub,{attributes:true,subtree:true,attributeFilter:['class']});
 b.addEventListener('click',e=>{e.stopPropagation();room=curKeyName;sub.classList.add('sx');try{window.roomIntroHide&&window.roomIntroHide();}catch(_){}upd();});
 setInterval(()=>{if(sub.classList.contains('sx')&&room!==curKeyName){sub.classList.remove('sx');room=null;}upd();},300);
})();

// misura i metri reali del font mono (ascent/descent in em) per allineare l'highlight rosso alla linea di base
(function(){const m=()=>{try{const d=document.createElement('div');d.style.cssText='position:absolute;left:-9999px;top:0;font:400 100px var(--fmono);line-height:normal;white-space:nowrap;visibility:hidden';
 d.innerHTML='<span>Hxgp<i style="display:inline-block;width:0;height:0"></i></span>';document.body.appendChild(d);
 const sp=d.firstChild,i=sp.lastChild,a=sp.getBoundingClientRect(),b=i.getBoundingClientRect();
 const dsc=(a.bottom-b.bottom)/100,asc=(b.bottom-a.top)/100;d.remove();
 if(dsc>0&&asc>0&&dsc<1&&asc<2){document.documentElement.style.setProperty('--dsc',dsc.toFixed(4));document.documentElement.style.setProperty('--asc',asc.toFixed(4));}}catch(e){}};
 m();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(m);addEventListener('load',()=>{m();setTimeout(m,600);setTimeout(m,2500);});})();
