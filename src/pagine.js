// ===== PARTECIPA e CHI SIAMO (Figma 1740:216 → 1740:504, 1810:1944) =====
// Due pagine a tutto schermo sopra al sito: quello che c'era sotto resta dov'è (fermo e muto) e si ritrova chiudendo.
// Partecipa è dimostrativa: caricamento e invio sono solo animati, nessun file lascia il computer.
(function(){
const P=$('pPart'),C=$('pChi'),LK={'partecipa':$('lPart'),'chi-siamo':$('lDove')};
let cur='',mia=false,facc=false;   // pagina aperta; voce aggiunta da noi alla cronologia; la facciata stava parlando
const X='<svg class="cx" viewBox="0 0 7 7" aria-hidden="true"><path d="M.8.8l5.4 5.4M6.2.8L.8 6.2" fill="none" stroke="currentColor" stroke-width=".9"/></svg>';
for(const k in LK){LK[k].insertAdjacentHTML('afterbegin',X);LK[k].addEventListener('click',e=>{e.preventDefault();e.stopPropagation();cur===k?chiudi():apri(k);});}
function vedi(el,on){clearTimeout(el._t);if(on){el.hidden=false;void el.offsetWidth;el.classList.add('on');}else{el.classList.remove('on');el._t=setTimeout(()=>{el.hidden=true;},420);}}
window.pgGo=h=>{   // mostra la pagina h ('' = nessuna), senza toccare la cronologia
  if(h===cur)return;
  if(h&&!cur){
    for(const k in keys)keys[k]=false;
    window.archClose();window.evMenu(false);try{window.roomIntroHide&&window.roomIntroHide();}catch(e){}
    facc=!!introAudio&&!introEnd&&!$('home').classList.contains('out');if(facc)stopIntro();
  }
  cur=h;window.pgOpen=!!h;document.body.classList.toggle('pgo-on',!!h);
  vedi(P,h==='partecipa');h==='partecipa'?accendi():spegni();vedi(C,h==='chi-siamo');h==='chi-siamo'?window.chiOn&&window.chiOn():window.chiOff&&window.chiOff();
  for(const k in LK){LK[k].classList.toggle('on',k===h);LK[k].setAttribute('aria-expanded',k===h);}
  if(!h){mia=false;if(facc){facc=false;const o=$('audHint');if(o)o.remove();startIntro();}}
};
function apri(h){const nuova=!cur;try{nuova?history.pushState({pg:h},'','#'+h):history.replaceState({pg:h},'','#'+h);}catch(e){}if(nuova)mia=true;window.pgGo(h);}
function chiudi(){if(mia)history.back();else{try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}window.pgGo('');}}

// ---- Partecipa: una sola pagina guidata dallo scroll ----
// Scorre come una pagina normale: i blocchi salgono insieme allo scroll, uno a uno, e sfumano interi ai bordi (niente parole a tratti, niente scatti: richiesta di Elena).
// Tappe: 0 titolo, 1-2 testi, 3 centro sociale, 4 stanza (mappa 3D), 5 modulo, 6 grazie. Tra una tappa e l'altra lo scroll muove testi e punti;
// dentro a una tappa scorre il suo contenuto (la lista, il modulo). Le tappe dopo una scelta si aprono solo quando la scelta è fatta.
const PS=[...P.querySelectorAll('.ps')],AV=$('pAv'),TK=$('pTk'),ST=$('pSt'),FERMO=matchMedia('(prefers-reduced-motion:reduce)').matches;
const S={centro:null,nuovo:false,stanza:null,files:[],inviato:false};   // scelte fatte
const nome=c=>c?(c[0].charAt(0).toUpperCase()+c[0].slice(1)).replace(/^Csa /,'CSA '):'';
const conStanze=()=>!S.nuovo&&!!S.centro&&!!S.centro[3];   // per ora solo Macao ha le stanze ricostruite
const scelto=()=>S.nuovo?$('pCerca').value.trim().length>1:!!S.centro;
const lim=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ss=(a,b,x)=>{x=lim((x-a)/(b-a));return x*x*(3-2*x);},mix=(a,b,t)=>a+(b-a)*t;
const TRA=[1.35,1.35,1.2,1.25,1.15,1.15];   // lunghezza dei passaggi, in schermate
let T=[],vh=900,salva=0,y=0,passo=0,sLista=0,sMod=0;   // T = tappe aperte: {k, y = dove comincia, h = quanto dura}
// ===== scala delle distanze (richiesta di Elena): 2 righe dei bottoni, 5 bottoni affiancati, 8 etichetta → contenuto e titolo → sottotitolo,
// 16 margini ed elementi dello stesso gruppo, 32 tra gruppi, 64 tra sezioni (sottotitolo → contenuto). In px del Figma (--u).
const SP={xs:8,s:16,m:32,l:64};
function spazi(){
  const pr=document.createElement('div');pr.style.cssText='position:absolute;visibility:hidden;width:calc(1000*var(--u))';P.appendChild(pr);const u=pr.offsetWidth/1000;pr.remove();if(!u)return;
  const y=el=>{let t=0;while(el&&el!==P){t+=el.offsetTop;el=el.offsetParent;}return t;},bot=el=>y(el)+el.offsetHeight;
  const metti=(el,to)=>{if(!el||!el.offsetParent)return;const c=parseFloat(getComputedStyle(el).top)||0;el.style.setProperty('top',(c+to-y(el))+'px','important');};
  document.querySelectorAll('.p3,.p4,.p5').forEach(p=>{const t=p.querySelector('.pt'),su=p.querySelector('.psu');if(!t||!su)return;metti(su,bot(t)+SP.xs*u);
    if(p.classList.contains('p3')){const se=p.querySelector('.pse'),h=p.querySelector('.plh'),li=p.querySelector('.pli');metti(se,bot(su)+SP.l*u);metti(h,bot(se)+SP.s*u);metti(li,bot(h)+SP.xs*u);}
    if(p.classList.contains('p5')){const f=p.querySelector('.pf');if(f){const c=parseFloat(getComputedStyle(f).marginTop)||0;f.style.setProperty('margin-top',(c+bot(su)+SP.l*u-y(f))+'px','important');}}});
}
function misura(){   // da richiamare quando cambia una scelta, la lista, il modulo o la finestra
  if(P.hidden)return;vh=P.clientHeight;spazi();
  sLista=S.nuovo?0:Math.max(0,$('pLista').scrollHeight-$('pLista').parentNode.clientHeight);
  sMod=Math.max(0,$('pMod').offsetHeight-vh);
  const ks=[0,1,2,3],ok=scelto();if(ok&&conStanze())ks.push(4);if(ok&&(!conStanze()||S.stanza))ks.push(5);if(S.inviato)ks.push(6);
  const H={0:0,1:0,2:0,3:0,4:0,5:0,6:0};let q=0;
  T=ks.map((k,i)=>{const o={k,y:q=Math.round(q),h:H[k]*vh+(k===3?sLista:k===5?sMod:0)};q+=o.h+(i<ks.length-1?TRA[k]*vh:0);return o;});
  TK.style.height=q+vh+'px';
  avanti();
}
function avanti(){const inv=passo===5;AV.lastChild.textContent=inv?'Invia':'Avanti';const ok=inv||(passo===4?!!S.stanza:scelto());AV.disabled=!ok;AV.classList.toggle('on',ok);}   // rosso quando la scelta è fatta
// dove siamo: tappa a, oppure passaggio a → b con t da 0 a 1; q = avanzamento dentro alla tappa
function dove(v){for(let i=0;i<T.length;i++){const o=T[i],n=T[i+1];if(v<=o.y+o.h+2||!n)return{i,a:o.k,b:null,t:0,q:o.h?lim((v-o.y)/o.h):0};if(v<n.y-2)return{i,a:o.k,b:n.k,t:(v-o.y-o.h)/(n.y-o.y-o.h),q:1};}}
let gl_=0;const ferma=()=>{cancelAnimationFrame(gl_);gl_=0;};
function scorri(y1,dur){ferma();const y0=P.scrollTop,d=y1-y0,t0=performance.now(),D=dur||Math.min(2200,450+Math.abs(d)/vh*900);if(FERMO||Math.abs(d)<2){P.scrollTop=y=y1;return;}
  const f=()=>{const u=Math.min(1,(performance.now()-t0)/D);P.scrollTop=y0+d*(.5-Math.cos(Math.PI*u)/2);gl_=u<1?requestAnimationFrame(f):0;};gl_=requestAnimationFrame(f);}
const PASSO=1500;   // ms di un passaggio da una tappa all'altra
const vaA=k=>{misura();const o=T.find(x=>x.k===k);if(o)scorri(o.y);};
const vicina=d=>{const w=dove(P.scrollTop+d*2);if(!w)return;const i=w.i+(d>0?1:w.b==null?-1:0);if(!T[i])return false;misura();const o=T[i];scorri(d>0?o.y:o.y+o.h,PASSO);return true;};   // tappa dopo / prima
AV.onclick=()=>{if(passo===5)$('pForm').requestSubmit();else vicina(1);};
// Un gesto di scroll = una tappa (richiesta di Elena): parte un'unica animazione fluida fino alla tappa dopo, e il resto del gesto (l'inerzia del trackpad) non conta.
// Lista e modulo, se sono più alti dello schermo, scorrono normalmente; arrivati in fondo serve un nuovo gesto.
let wT=0,wV=0,wUso=false,giuP=false,tPosa=0,toY=null,verso=1;
P.addEventListener('wheel',e=>{
  if(passo===4&&W.b==null&&e.deltaY){   // mappa delle stanze: rotella e due dita = zoom, come in Mappa Macao; oltre il limite dello zoom indietro si torna alla tappa prima
    e.preventDefault();if(OC&&OC.enabled){if(!e.ctrlKey&&e.deltaY>0&&C3.position.distanceTo(OC.target)>=OC.maxDistance*.99){zOlt+=e.deltaY;if(zOlt>260){zOlt=0;vicina(-1);}}else zOlt=0;return;}
    const k=Math.exp(e.deltaY*(e.ctrlKey?.01:.0015)),z=lim(gZ*k,.12,1);
    if(gZ>=1&&e.deltaY>0&&!e.ctrlKey){zOlt+=e.deltaY;if(zOlt>260){zOlt=0;vicina(-1);}}else zOlt=0;gZ=z;return;}
  if(e.ctrlKey||!e.deltaY)return;
  const bx=e.target.closest('#pEvL,textarea');if(bx&&bx.scrollHeight>bx.clientHeight+1)return;
  e.preventDefault();
  const d=e.deltaY*(e.deltaMode===1?30:e.deltaMode===2?vh:1),a=Math.abs(d),now=performance.now();
  if(now-wT>160||a>wV*1.6+12)wUso=false;   // pausa o nuova spinta = gesto nuovo
  wT=now;wV=a>wV?a:wV*.85+a*.15;
  if(gl_){wUso=true;return;}
  const w=dove(P.scrollTop);if(!w)return;const o=T[w.i];verso=d>0?1:-1;
  if(w.b==null&&o.h>1&&(d>0?w.q<.999:w.q>.001)){P.scrollTop=lim(P.scrollTop+d,o.y,o.y+o.h);wUso=true;return;}
  if(wUso||a<3)return;
  wUso=true;vicina(verso);
},{passive:false});
P.addEventListener('touchstart',e=>{ferma();giuP=true;toY=e.touches.length===1?e.touches[0].clientY:null;},{passive:true});
P.addEventListener('touchmove',e=>{
  if(gl_){if(e.cancelable)e.preventDefault();return;}
  if(toY==null||e.target.closest('#pEvL,textarea,#pPianta'))return;const d=toY-e.touches[0].clientY,w=dove(P.scrollTop);if(!w)return;if(d)verso=d>0?1:-1;
  const o=T[w.i];if(w.b==null&&o.h>1&&(d>0?w.q<.999:w.q>.001))return;   // dentro lista e modulo: scorrimento normale
  if(e.cancelable)e.preventDefault();if(Math.abs(d)>28){toY=null;vicina(verso);}
},{passive:false});
const su_=()=>{giuP=false;posaT();};P.addEventListener('touchend',su_);P.addEventListener('touchcancel',su_);
P.addEventListener('pointerdown',()=>{ferma();giuP=true;});addEventListener('pointerup',su_);addEventListener('pointercancel',()=>{if(toY==null)giuP=false;});
const posaT=()=>{clearTimeout(tPosa);tPosa=setTimeout(()=>{if(gl_||giuP||!rafP)return;const w=dove(P.scrollTop);if(w&&w.b!=null){const o=T[w.i+(verso>0?1:0)];scorri(verso>0?o.y:o.y+o.h,PASSO*.7);}},150);};   // mai fermi a metà tra due tappe
P.addEventListener('scroll',posaT,{passive:true});
const metti=(e,o,ty)=>{e.style.opacity=o;e.style.visibility=o>.004?'visible':'hidden';e.style.transform=ty?'translate3d(0,'+ty+'px,0)':'';};
let W={a:0,b:null,t:0,q:0};
function disegna(){
  const w=W=dove(y);if(!w)return;const t=w.t,o=T[w.i],n=T[w.i+1],p=w.b!=null&&t>.5?w.b:w.a;
  const su=w.b!=null?y-o.y-o.h:0,giu=w.b!=null?n.y-y:0,op=d=>1-ss(.3,.85,d/vh);   // quanto il blocco è salito, quanto manca a quello che arriva
  const v=k=>w.a===k?(k===1||k===2?1-ss(.08,.5,su/vh):op(su)):w.b===k?op(giu):0;   // i testi sulla facciata sfumano prima, dove i punti sono fitti
  PS.forEach((s,k)=>{const ty=w.a===k?-su:w.b===k?giu:0;metti(s,v(k),ty);if(k===4)$('pPianta').style.transform=ty?'translate3d(0,'+-ty+'px,0)':'';if(s.inert!==(p!==k))s.inert=p!==k;});
  {const L=$('pLista'),y=w.a===3?w.q*sLista:w.a<3?0:sLista;L.style.transform='translate3d(0,'+-y+'px,0)';
   // la lista si ferma sotto le intestazioni: la riga che ci arriva sparisce intera, niente pezzi di testo
   if(L._y!==y){L._y=y;const hb=y+L.parentNode.clientHeight;for(const b of L.children)b.classList.toggle('su',b.offsetTop+b.offsetHeight*.2<y||b.offsetTop+b.offsetHeight*.8>hb);}}   // in fondo anche: solo righe intere, niente dissolvenza
  $('pMod').style.transform='translate3d(0,'+-(w.a===5?w.q*sMod:w.a<5?0:sMod)+'px,0)';
  $('pGr').style.opacity=w.a===0?ss(.3,1,t):w.a===1?1:w.a===2?1-ss(.1,.7,t):0;
  $('pScr').style.opacity=w.a===0?(w.b==null?1:1-ss(0,.25,t)):0;   // "Scorri per continuare" solo nella prima tappa, come in Chi siamo (Viola 20/12/2026)
  metti(AV,w.b==null?(w.a===5?1:0):v(5),0);   // solo Invia nel modulo: centro sociale e stanza vanno avanti da soli appena scelti (richiesta di Elena), niente Avanti
  if(p!==passo){passo=p;avanti();if(p===4)etichette();if(p===5)dettagli();}
}
let rafP=0,tP=0;
function giro(now){rafP=requestAnimationFrame(giro);const dt=Math.min(.05,(now-tP)/1000);tP=now;if(document.hidden||!T.length)return;
  const g=P.scrollTop;y+=(g-y)*(FERMO?1:1-Math.exp(-dt*12));if(Math.abs(g-y)<.3)y=g;disegna();punti(dt);}
// la facciata è proprio quella dell'intro: si prende in prestito il suo canvas (window.facPg la guida) e si rimette a posto chiudendo
const FG=()=>document.getElementById('homeGL');let tFG=0;
function prendiFac(){clearTimeout(tFG);const c=FG();if(c&&c.parentNode!==ST)ST.insertBefore(c,$('pGr'));window.facPg={a:0,x:1,s:1,f:.1,ps:1.35,off:false};}   // f, ps: facciata rada e particelle della stessa misura, come in Chi siamo
function lasciaFac(){const via=()=>{const c=FG(),i=$('homeImg');if(c&&c.parentNode===ST)i.parentNode.insertBefore(c,i.nextSibling);window.facPg=null;};
  clearTimeout(tFG);if($('home').classList.contains('out'))tFG=setTimeout(via,430);else via();}
function accendi(){if(rafP)return;window.colAnno&&window.colAnno();
  if(S.inviato){S.inviato=false;S.files=[];S.stanza=S.centro=null;S.nuovo=S.es=false;$('pCerca').value='';$('pForm').reset();file();salva=0;}   // dopo l'invio si ricomincia
  lista();misura();P.scrollTop=y=salva;prendiFac();tP=performance.now();prepara();rafP=requestAnimationFrame(giro);}
function spegni(){if(!rafP)return;cancelAnimationFrame(rafP);rafP=0;ferma();salva=P.scrollTop;lasciaFac();}
addEventListener('resize',()=>{if(!rafP)return;const w=W,i=w.i+(w.b!=null&&w.t>.5?1:0),q=w.b==null?w.q:w.t>.5?0:1;misura();const o=T[Math.min(i,T.length-1)];ferma();P.scrollTop=y=o.y+o.h*q;});
// ciò che riceve il fuoco (Tab) deve restare visibile: si scorre la pagina, non il riquadro
P.addEventListener('focusin',e=>{const r=e.target.getBoundingClientRect(),k=passo===3&&$('pLista').contains(e.target)?.5:passo===5?1:0;if(!k||!e.target.matches(':focus-visible'))return;const su=60,giu=vh-(passo===3?100:20);const d=r.bottom>giu?r.bottom-giu:r.top<su?r.top-su:0;if(d)scorri(P.scrollTop+d*1.1,260);});
window.pgKey=e=>{
  const campo=/INPUT|TEXTAREA/.test(e.target.tagName||'');
  if(e.key==='Escape'){e.preventDefault();if(!$('pEvL').hidden)evLista(false);else chiudi();return;}
  if(cur==='chi-siamo'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&window.chiKey&&window.chiKey(e))return;
  if(cur!=='partecipa'||e.metaKey||e.ctrlKey||e.altKey)return;
  const giu=/^(ArrowDown|PageDown)$/.test(e.key)||e.key===' '&&!e.target.closest('button,a'),su=/^(ArrowUp|PageUp)$/.test(e.key);
  if(passo===3){
    if(e.key==='Enter'&&campo){e.preventDefault();if(!S.nuovo&&!S.centro){const r=$('pLista').querySelectorAll('button');if(r.length===1)r[0].click();}if(scelto())vicina(1);return;}
    if(/^Arrow(Up|Down)$/.test(e.key)&&!S.nuovo){e.preventDefault();const r=[...$('pLista').querySelectorAll('button')],i=r.findIndex(b=>b.classList.contains('on')),n=r[lim(i+(su?-1:1),0,r.length-1)];if(n){scegli(n._c);const o=T.find(x=>x.k===3);if(sLista)scorri(o.y+o.h*lim((n.offsetTop-80)/sLista),260);}return;}
  }
  if(campo)return;
  if(giu||su){e.preventDefault();if(passo===5&&sMod&&giu&&dove(P.scrollTop).q<1)scorri(P.scrollTop+vh*.5,400);else vicina(giu?1:-1);}
};

// centro sociale: gli stessi nomi della home
const COL=['N°','Città','Centro sociale','Nascita','Sgombero'],TRI='<svg class="tr" viewBox="0 0 7.95 7.66" aria-hidden="true"><use class="ua" href="#ic-ar"/><use class="ug" href="#ic-giu"/></svg>';let so=-1,giu_=false;   // colonna che ordina la lista
COL.forEach((t,i)=>{const b=document.createElement('button');b.type='button';b.innerHTML=TRI+t;b.setAttribute('aria-label','Ordina per '+t);b.onclick=()=>{if(so===i)giu_?(so=-1,giu_=false):giu_=true;else{so=i;giu_=false;}[...$('pTes').children].forEach((x,j)=>{x.classList.toggle('ap',j===so);x.classList.toggle('giu',j===so&&giu_);});lista();};$('pTes').appendChild(b);});
const anni=c=>{const m=String(c[1]||'').match(/\d{4}/g)||[];return[m[0]||'',m.length>1?m[m.length-1]:''];};   // prima e ultima data (Leoncavallo ha due periodi)   // "1999 - 2005" = nascita e sgombero
const senzaAcc=t=>t.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
// scelti il centro sociale o la stanza, si va avanti da soli (richiesta di Elena): un attimo per vedere la scelta in rosso, poi la tappa dopo
let tPoi=0;const poi=k=>{clearTimeout(tPoi);tPoi=setTimeout(()=>{const w=dove(P.scrollTop);if(rafP&&!gl_&&w&&w.b==null&&w.a===k)vicina(1);},600);};
function scegli(c){S.centro=c;if(!c[3])S.stanza=null;[...$('pLista').children].forEach(b=>{const o=b._c===c;b.classList.toggle('on',o);b.setAttribute('aria-selected',o);});misura();}
function lista(){
  const L=$('pLista'),q=senzaAcc($('pCerca').value.trim());L.innerHTML='';P.classList.toggle('nu',S.nuovo);
  $('pCerca').placeholder=S.nuovo?'Scrivi il nome del centro sociale':'Cerca il centro sociale';
  $('pNuovo').previousSibling.textContent=S.nuovo?'':'Non trovi il luogo? ';$('pNuovo').lastChild.textContent=S.nuovo?'Torna alla lista':'Segnala un nuovo centro sociale';
  if(S.nuovo){misura();return;}
  let n=0;const val=x=>so===2?senzaAcc(nome(x.c)):so>=3?(anni(x.c)[so-3]||'zz'):so===1?'':x.i,righe=window.centri.map((c,i)=>({c,i}));
  if(so>=0)righe.sort((a,b)=>{const u=val(a),v=val(b);return(u<v?-1:u>v?1:0)*(giu_?-1:1)||a.i-b.i;});
  righe.forEach(({c,i})=>{if(q&&!senzaAcc(c[0]).includes(q))return;n++;
    const b=document.createElement('button');b.type='button';b._c=c;b.setAttribute('role','option');
    [String(i+1).padStart(3,'0'),'Milano',nome(c),anni(c)[0]||'—',anni(c)[1]||'—'].forEach(t=>{const s=document.createElement('span');s.textContent=t;b.appendChild(s);});
    b.onclick=()=>{scegli(c);poi(3);};L.appendChild(b);});
  if(!n)L.innerHTML='<p>Nessun centro sociale con questo nome.</p>';
  if(S.centro&&![...L.children].some(b=>b._c===S.centro))S.centro=null;   // non si va avanti con una scelta che non si vede
  if(S.centro)scegli(S.centro);else misura();
}
$('pCerca').addEventListener('input',()=>{if(S.nuovo)misura();else lista();const o=T.find(x=>x.k===3);if(o&&passo===3){ferma();P.scrollTop=y=o.y;}});
$('pNuovo').onclick=()=>{S.nuovo=!S.nuovo;S.centro=null;S.stanza=null;$('pCerca').value='';lista();$('pCerca').focus();};

// ---- I punti: una sola nuvola per tutta la pagina. Ogni punto ha un posto nella facciata (aA) e uno nella mappa dell'edificio (position):
// la facciata si ricostruisce scorrendo, si disperde dietro alla lista e si ricompone nella mappa, la stessa con cui si naviga Macao ----
const PIANI=1.6,DENS=50000,ETI=[];   // distanza tra i piani come nella mappa; punti per stanza; etichette delle stanze
for(const f in MENU)MENU[f].forEach(k=>ETI.push({k,f,n:0}));
let R3=null,G3=null,M3=null,C3=null,OC=null,pronti=0,prep=false;   // OC = gli stessi OrbitControls di Mappa Macao, accesi solo sulla mappa delle stanze
async function prepara(){
  if(prep)return;prep=true;
  try{
    while(!siteReady)await wait(120);
    const [m,buf]=await Promise.all([fetch('data/facciata.json').then(r=>r.json()),fetch('data/facciata.bin').then(r=>r.arrayBuffer())]);
    // mappa: muri di ogni piano + anteprime delle stanze, dagli stessi dati della mappa del sito
    const pz=[];
    floorG.forEach(f=>{const o=f.g.children.find(c=>c.isPoints);if(o)pz.push({g:o.geometry,M:null,l:f.level,id:-1});});
    const v=new THREE.Vector3();
    for(const k in rooms){const r=rooms[k];if(!r.placement||!r.proxyG)continue;const f=floorG.find(x=>x.key===r.floorKey);if(!f)continue;
      const id=ETI.findIndex(e=>e.f===r.floorKey&&groupOfRoom(r).some(o=>o.placement.room===e.k));
      pz.push({g:r.proxyG,M:r.g.matrix.clone(),l:f.level,id});
      if(id>=0&&r.box){const e=ETI[id],W=new THREE.Matrix4().makeTranslation(0,0,f.level*PIANI).multiply(r.g.matrix),b=r.box.clone().applyMatrix4(W);e.bb=e.bb?e.bb.union(b):b;(e.pk=e.pk||[]).push({inv:W.clone().invert(),box:r.box,W});}}
    const cont=p=>{const n=p.g.attributes.position.count;return p.M?Math.min(n,DENS):n;};
    const n=pz.reduce((a,p)=>a+cont(p),0),B=new Float32Array(n*3),CB=new Uint8Array(n*3),I=new Float32Array(n*2),A=new Float32Array(n*3),CA=new Uint8Array(n*3);let o=0;
    for(const p of pz){const pa=p.g.attributes.position,ca=p.g.attributes.color,c=cont(p),k=ca.array instanceof Uint8Array?1:255;
      for(let i=0;i<c;i++,o++){v.fromArray(pa.array,i*3);if(p.M)v.applyMatrix4(p.M);B[o*3]=v.x;B[o*3+1]=v.y;B[o*3+2]=v.z;for(let a=0;a<3;a++)CB[o*3+a]=Math.min(255,ca.array[i*3+a]*k);I[o*2]=p.l*PIANI;I[o*2+1]=p.id;}}
    const q=new Int16Array(buf,0,m.count*3),cf=new Uint8Array(buf,m.count*6,m.count*3),pass=m.count/n;
    const ord=i=>Math.floor((i*.6180339887%1)*m.count);   // ogni stanza prende punti sparsi su tutta la facciata
    for(let i=0;i<n;i++){const s=pass>=1?ord(i):i%m.count;for(let a=0;a<3;a++){const w=(q[s*3+a]+32768)/65535*(m.max[a]-m.min[a])+m.min[a];A[i*3+a]=a===0?(w-(m.min[0]+m.max[0])/2)*3:a===1?(w-m.min[1])*3:w*3;CA[i*3+a]=cf[s*3+a];}}
    R3=new THREE.WebGLRenderer({canvas:$('pGl'),antialias:false,powerPreference:'high-performance'});R3.setClearColor(0x121212,1);
    G3=new THREE.BufferGeometry();const at=(k,a,s,z)=>G3.setAttribute(k,new THREE.BufferAttribute(a,s,!!z));at('position',B,3);at('aA',A,3);at('cA',CA,3,1);at('cB',CB,3,1);at('aI',I,2);
    const u={uM:0,uS:1,uF:0,uL:0,uT:0,uH:-1,uHA:0,uPx:1};for(const k in u)u[k]={value:u[k]};
    M3=new THREE.ShaderMaterial({uniforms:u,vertexShader:`attribute vec3 aA,cA,cB;attribute vec2 aI;uniform float uM,uS,uF,uL,uT,uH,uHA,uPx;varying vec3 vC;
    float H(vec3 k){return fract(sin(dot(aA+position*.37,k))*43758.5453);}
    void main(){float a=H(vec3(12.9898,78.233,37.719)),b=H(vec3(39.346,11.135,83.155)),c=H(vec3(26.651,63.721,91.337)),d=H(vec3(73.156,52.235,9.151));
     float e=smoothstep(a*.45,a*.45+.55,uM),s=smoothstep(b*.35,b*.35+.65,uS);
     vec3 r=vec3(a,c,d)-.5,p=mix(aA,position+vec3(0.,0.,aI.x),e)+(vec3(d,a,c)-.5)*.09;
     p+=r*(sin(3.14159*e)*14.+s*mix(46.,60.,e))+s*vec3(sin(uT*.21+a*40.),cos(uT*.17+b*40.),sin(uT*.19+c*40.))*1.6;
     float hl=step(abs(aI.y-uH),.5)*uHA,dens=mix(1.,step(-.5,aI.y)*(.6+.4*hl)+step(aI.y,-.5),e);
     float k=b/dens,vis=smoothstep(k-.06,k,uF*1.06-.06);if(d>dens)vis=0.;
     vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;if(vis<=.01||-mv.z<1.)gl_Position=vec4(2.,2.,2.,1.);
     gl_PointSize=mix(uPx*mix(1.2,2.1,c)*clamp(34./-mv.z,.8,1.4),mix(1.5,2.,c)*clamp(30./-mv.z,.7,1.8),e)*mix(.6,1.,vis);
     vec3 col=mix(cA*1.12,cB,e)*(.86+.28*c);float l=uL*vis*mix(1.,mix(.3,1.,hl),uHA);vC=mix(vec3(.0706),col,min(l,1.15));}`,
     fragmentShader:`varying vec3 vC;void main(){vec2 d=gl_PointCoord-.5;if(dot(d,d)>.25)discard;gl_FragColor=vec4(vC,1.);}`});
    const pt=new THREE.Points(G3,M3);pt.frustumCulled=false;pt.matrixAutoUpdate=false;M3.sc=new THREE.Scene();M3.sc.add(pt);C3=new THREE.PerspectiveCamera(50,1,.5,400);C3.up.set(0,0,1);
    if(THREE.OrbitControls){OC=new THREE.OrbitControls(C3,ST);OC.enabled=false;OC.enableDamping=true;OC.dampingFactor=.08;OC.screenSpacePanning=true;OC.rotateSpeed=.6;OC.zoomSpeed=.9;OC.autoRotateSpeed=-.55;}   // stesse impostazioni di sala_base (orbit)
    faiEtichette();
  }catch(e){console.warn('partecipa 3D',e);prep=false;}
}
// stato dei punti in ogni tappa: m = facciata → mappa, s = dispersione, f = quota dei punti, l = luce; inquadratura: bersaglio, distanza, direzione, campo, spostamento verticale
const rad=Math.PI/180,LARGA=()=>1+.5*Math.max(0,1.45/(innerWidth/innerHeight)-1);
function stato(k){
  // fa, fx, fs = facciata dell'intro: comparsa, esplosione, polvere come nella home
  const st=S.stanza&&conStanze()?ETI.find(e=>e.k===S.stanza):null,fac={m:0,s:1,f:0,l:1,x:0,y:0,z:6,d:58,yaw:-74,pit:14,fov:34,sh:.1,fa:0,fx:1,fs:1};
  if(k===1)return{...fac,fa:.65,fx:.4,fs:.45};   // Figma 2131:1685: la polvere comincia a raccogliersi (più particelle, Viola 20/12/2026: si vede meglio il passaggio verso la facciata)
  if(k===2)return{...fac,fa:1,fx:0,fs:0};
  if(k===0||k===3)return fac;
  const map={...fac,m:1,s:0,f:1,x:0,y:0,z:6.4,d:33.5*1.35*LARGA(),yaw:-53.6,pit:45.2,fov:72,sh:0,fs:0};   // = Mappa Macao (build.py: camera 14,-19,30.2 verso 0,0,6.4; fov 72)   // stessa inquadratura di Mappa Macao (resetView in sala_base: camera 55,-70,46 verso 0,0,6.4, fov 72)
  if(k===4)return map;
  const c=st&&st.bb?st.bb.getCenter(new THREE.Vector3()):null;   // modulo e grazie: solo la polvere della home
  return c?{...map,x:c.x,y:c.y,z:c.z,d:26,yaw:-30,pit:32,s:1,f:0,fs:1,sh:0}:fac;
}
let vY=0,vP=0,gT=0,PN=null,pn=null,gZ=1,gz=1,zOlt=0,pX=0,pY=0,K=null,gY=0,gP=0,gy=0,gp=0,ovr=-1,hA3=0,mx=0,my_=0,sx=0,sy=0;
const V1=()=>new THREE.Vector3();
function punti(dt){
  const a=stato(W.a),b=W.b==null?a:stato(W.b),t=W.t,e=ss(0,1,t);K={};for(const k in a)K[k]=mix(a[k],b[k],e);
  if(W.a===3&&W.b===4){K.m=ss(.05,.8,t);K.s=1-ss(.3,1,t);K.f=mix(a.f,1,ss(.25,.9,t));}   // dalla polvere alla mappa
  const fp=window.facPg;if(fp){fp.a=K.fa;fp.x=K.fx;fp.s=K.fs;const o=W.a===4?e:W.b===4?1-e:1;fp.off=o<.01;ST.style.setProperty('--fo',o.toFixed(3));}
  if(!R3)return;pronti=Math.min(1,pronti+dt/1.2);
  const spento=K.f<.004;if(spento!==R3._off){R3._off=spento;$('pGl').style.visibility=spento?'hidden':'visible';}if(spento)return;
  const w4=W.a===4?1-e:W.b===4?e:0,su=passo===4?1:0;
  if(passo===4&&!gir&&ovr<0&&!FERMO)gY-=3.3*dt;
  if(!gir&&(vY||vP)){gY+=vY*dt;gP=lim(gP+vP*dt,-24,60);const f=Math.exp(-dt*5);vY*=f;vP*=f;if(Math.abs(vY)+Math.abs(vP)<.5)vY=vP=0;}   // inerzia: il giro continua e rallenta, come in Mappa Macao
  if(!PN){PN=new THREE.Vector3();pn=new THREE.Vector3();}pn.lerp(PN,1-Math.exp(-dt*10));   // come in mappa: gira piano da sola finché non si passa su una stanza
  gz+=(gZ-gz)*(1-Math.exp(-dt*8));
  gy+=(gY-gy)*(1-Math.exp(-dt*10));gp+=(gP-gp)*(1-Math.exp(-dt*10));sx+=(mx-sx)*(1-Math.exp(-dt*2.5));sy+=(my_-sy)*(1-Math.exp(-dt*2.5));
  const tt=performance.now()/1000,osc=FERMO?0:1-w4,yaw=(K.yaw+gy*w4+osc*(sx*-3+Math.sin(tt*.2)*1.6))*rad,pit=lim(K.pit+gp*w4+osc*sy*1.5,-4,86)*rad;
  const c=C3,w=innerWidth,h=innerHeight,pr=Math.min(devicePixelRatio||1,1.5);
  if(R3._w!==w||R3._h!==h||R3._p!==pr){R3._w=w;R3._h=h;R3._p=pr;R3.setPixelRatio(pr);R3.setSize(w,h,false);}
  c.up.set(0,0,1);c.fov=K.fov;c.aspect=w/h;const dd=K.d*mix(1,gz,w4);const tx=K.x+pn.x*w4,ty=K.y+pn.y*w4,tz=K.z+pn.z*w4;
  const ocOn=!!OC&&passo===4&&W.a===4&&W.b==null&&!FERMO;
  if(OC&&OC.enabled&&!ocOn){   // si lascia la mappa: la posa scelta col mouse passa alle variabili della transizione, così non salta
    OC.enabled=false;const o=c.position.clone().sub(OC.target),d=o.length(),m=stato(4);
    gY=gy=((Math.atan2(o.y,o.x)/rad-m.yaw+540)%360)-180;gP=gp=Math.asin(lim(o.z/d,-1,1))/rad-m.pit;gZ=gz=d/m.d;PN.copy(OC.target).sub(new THREE.Vector3(m.x,m.y,m.z));pn.copy(PN);vY=vP=0;}
  if(ocOn){if(!OC.enabled){c.position.set(tx+dd*Math.cos(pit)*Math.cos(yaw),ty+dd*Math.cos(pit)*Math.sin(yaw),tz+dd*Math.sin(pit));OC.target.set(tx,ty,tz);OC.maxDistance=K.d;OC.minDistance=K.d*.12;OC.enabled=true;}
    OC.autoRotate=ovr<0&&!gir;OC.update();}
  else{c.position.set(tx+dd*Math.cos(pit)*Math.cos(yaw),ty+dd*Math.cos(pit)*Math.sin(yaw),tz+dd*Math.sin(pit));c.lookAt(tx,ty,tz);}
  c.updateProjectionMatrix();c.projectionMatrix.elements[9]-=K.sh;c.projectionMatrixInverse.copy(c.projectionMatrix).invert();c.updateMatrixWorld();
  const sel=S.stanza?ETI.findIndex(x=>x.k===S.stanza):-1,id=su&&ovr>=0?ovr:sel,u=M3.uniforms;
  if(id>=0&&w4+(W.a>=5?1:0)>0)u.uH.value=id;hA3+=((id>=0?1:0)-hA3)*(1-Math.exp(-dt*7));
  u.uM.value=K.m;u.uS.value=K.s;u.uF.value=K.f;u.uL.value=K.l*pronti;u.uT.value=tt;u.uHA.value=K.m>.5?hA3*(W.a>=4||W.b===4?1:0):0;u.uPx.value=pr*Math.max(.9,Math.min(1.5,h/900));
  R3.render(M3.sc,c);
  if(w4>.01)ETI.forEach((x,i)=>{if(!x.el||!x.bb)return;const p=x.bb.getCenter(V1()).project(c),r=x.el._r||(x.el._r=[x.el.offsetWidth,x.el.offsetHeight]);
    const hv=i===ovr,vis=i===sel||i===ovr;x.el.style.visibility=vis?'visible':'hidden';   // nomi solo all'hover (vicino al mouse, come in mappa) e quello scelto
    x.el.style.transform=hv?'translate('+Math.round(pX+22)+'px,'+Math.round(pY-7)+'px)':'translate('+Math.round(lim((p.x+1)/2*w-r[0]/2,8,w-r[0]-8))+'px,'+Math.round((1-p.y)/2*h-r[1]/2)+'px)';x.el.classList.toggle('on',i===sel);});
}
function scegliStanza(i){S.stanza=ETI[i].k;ETI.forEach((x,j)=>x.el&&x.el.setAttribute('aria-pressed',j===i));misura();poi(4);}
function faiEtichette(){const B=$('pPianta');B.innerHTML='';ETI.forEach((x,i)=>{if(!x.bb)return;const b=x.el=rBtn('pst',NAMES[x.k]||x.k,false,()=>scegliStanza(i));b.onmouseenter=b.onfocus=()=>{ovr=i;};b.onmouseleave=b.onblur=()=>{if(ovr===i)ovr=-1;};b.setAttribute('aria-pressed',S.stanza===x.k);B.appendChild(b);});}
const etichette=()=>ETI.forEach(x=>{if(x.el){x.el._r=null;x.el.setAttribute('aria-pressed',S.stanza===x.k);}});
// sulla mappa: passare su una stanza la accende, clic la sceglie, trascinando si gira intorno
const _rc=new THREE.Raycaster(),_nd=new THREE.Vector2();
function sotto(e){if(!C3||passo!==4)return -1;_nd.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);_rc.setFromCamera(_nd,C3);let best=-1,bd=1e9;const v=V1();
  ETI.forEach((x,i)=>(x.pk||[]).forEach(p=>{const h=_rc.ray.clone().applyMatrix4(p.inv).intersectBox(p.box,v);if(h){const d=C3.position.distanceTo(h.applyMatrix4(p.W));if(d<bd){bd=d;best=i;}}}));return best;}
let gir=null;
addEventListener('pointerdown',e=>{if(rafP&&passo===4&&(e.button===0||e.button===2)&&!e.target.closest('button,a,input,#bar')){vY=vP=0;gir={x:e.clientX,y:e.clientY,a:gY,b:gP,m:false,pan:e.button===2||e.shiftKey,lx:e.clientX,ly:e.clientY,t:performance.now(),p0:PN?PN.clone():null};}});
addEventListener('contextmenu',e=>{if(rafP&&passo===4&&!e.target.closest('#bar'))e.preventDefault();});
addEventListener('pointermove',e=>{if(!rafP)return;pX=e.clientX;pY=e.clientY;mx=e.clientX/innerWidth*2-1;my_=e.clientY/innerHeight*2-1;
  if(gir){const dx=e.clientX-gir.x,dy=e.clientY-gir.y;if(Math.hypot(dx,dy)>5)gir.m=true;if(OC&&OC.enabled){if(gir.m){ovr=-1;ST.style.cursor='grabbing';}return;}if(gir.m){ovr=-1;ST.style.cursor='grabbing';const now=performance.now(),dtm=Math.max(8,now-gir.t)/1000,mx2=e.clientX-gir.lx,my2=e.clientY-gir.ly;gir.lx=e.clientX;gir.ly=e.clientY;gir.t=now;
    if(gir.pan&&gir.p0&&C3){const dd=C3.position.distanceTo(new THREE.Vector3(K.x+pn.x,K.y+pn.y,K.z+pn.z)),k=2*dd*Math.tan(C3.fov*Math.PI/360)/innerHeight,rt=new THREE.Vector3().setFromMatrixColumn(C3.matrixWorld,0),up=new THREE.Vector3().setFromMatrixColumn(C3.matrixWorld,1);PN.copy(gir.p0).addScaledVector(rt,-dx*k).addScaledVector(up,dy*k);}   // come in Mappa Macao: tasto destro (o Maiusc) sposta
    else{gY=gir.a-dx*.24;gP=lim(gir.b+dy*.24,-24,60);vY=vY*.5+(-mx2*.24/dtm)*.5;vP=vP*.5+(my2*.24/dtm)*.5;}}return;}
  if(passo!==4){if(ST.style.cursor)ST.style.cursor='';ovr=-1;return;}
  if(e.target.closest&&e.target.closest('button'))return;ovr=sotto(e);ST.style.cursor=ovr>=0?'pointer':'grab';});
addEventListener('pointerup',e=>{if(!gir)return;const g=gir;gir=null;if(g.pan||performance.now()-g.t>80)vY=vP=0;ST.style.cursor='';if(g.m||passo!==4)return;const i=sotto(e);if(i>=0)scegliStanza(i);});
addEventListener('pointercancel',()=>{gir=null;});

// materiali e dettagli
let noti=[];   // eventi di Macao già in archivio, proposti nel campo Evento
Promise.all([window.evData().then(d=>d.eventi.map(e=>e.didascalia||{})).catch(()=>[]),fetch('data/archivio.json',{cache:'no-store'}).then(r=>r.ok?r.json():[]).catch(()=>[])]).then(([a,b])=>{noti=[...new Set(a.concat(b).filter(x=>x.titolo).map(x=>x.titolo+(x.anno&&!x.titolo.includes(x.anno)?', '+x.anno:'')))].sort((x,y)=>x.localeCompare(y,'it'));});
function dettagli(){
  const L=$('pLuogo'),nm=S.nuovo?$('pCerca').value.trim():nome(S.centro),st=conStanze()&&S.stanza,v=[[nm,3]];
  if(st)v.push([FLN[ETI.find(e=>e.k===S.stanza).f],4],[NAMES[S.stanza],4]);
  L.innerHTML='';v.forEach(([t,k])=>{if(!t)return;const b=document.createElement('button');b.type='button';b.className='pgo on';b.innerHTML='<svg class="ar" viewBox="0 0 7.95 7.66" aria-hidden="true"><use href="#ic-dx"/></svg>';b.append(t);b.setAttribute('aria-label','Cambia: '+t);b.onclick=()=>vaA(k);L.appendChild(b);});
  evLista(false);
  if(!S.es&&!S.files.length){S.es=true;const t=performance.now();S.files=[{n:'locandina_festa_1999.jpg',b:3.2e6,t:t-1e4,d:1,es:1},{n:'concerto_sala_grande.mp4',b:48e6,t:t-1e4,d:1,es:1}];file();}   // esempi del Figma: spariscono caricando un file vero
}
function evLista(on,q){
  const L=$('pEvL');if(!on){L.hidden=true;return;}
  const v=(conStanze()?noti:[]).filter(t=>!q||senzaAcc(t).includes(senzaAcc(q)));L.innerHTML='';
  v.forEach(t=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.onmousedown=e=>e.preventDefault();b.onclick=()=>{$('pEv').value=t;evLista(false);};L.appendChild(b);});if(!v.length&&!q){L.innerHTML='<p>Nessun evento ancora: scrivi tu il nome</p>';L.hidden=false;return;}L.hidden=!v.length;
}
$('pEvB').onmousedown=e=>e.preventDefault();$('pEvB').onclick=()=>{const a=$('pEvL').hidden;$('pEv').focus();evLista(a);};
$('pEv').addEventListener('input',()=>evLista(true,$('pEv').value.trim()));$('pEv').addEventListener('blur',()=>evLista(false));
$('pData').addEventListener('input',e=>{if(/delete/.test(e.inputType||''))return;const d=e.target.value.replace(/\D/g,'').slice(0,8);e.target.value=[d.slice(0,2),d.slice(2,4),d.slice(4)].filter(Boolean).join(' / ');});
const mb=b=>b<1e6?Math.max(1,Math.round(b/1e3))+' KB':(b/1e6).toLocaleString('it',{maximumFractionDigits:b<1e7?1:0})+' MB';
// dimostrativo: la barra avanza da sola, il file resta sul computer di chi guarda
function aggiungi(fl){
  const no=[];S.files=S.files.filter(x=>!x.es);for(const f of fl){if(!/\.(jpe?g|png|heic|mp4|mov)$/i.test(f.name))no.push(f.name+': formato non accettato.');
    else if(!S.files.some(x=>x.n===f.name&&x.b===f.size))S.files.push({n:f.name,b:f.size,t:performance.now()+S.files.length*180,d:900+Math.min(2200,f.size/4e4)});}
  const e=$('pFErr');e.textContent=no.join('\n');e.hidden=!no.length;file();
}
let tF=0;
let fSig='';   // struttura della lista dei file: se non cambia si aggiornano solo le barre, senza ridisegnare né rimisurare la pagina (altrimenti trema)
function file(){
  clearTimeout(tF);const B=$('pFiles'),now=performance.now();
  const sig=S.files.map(x=>x.n+(now-x.t>=x.d?'1':'0')).join('|');
  if(sig===fSig&&B.children.length===S.files.length){let vivo=false;S.files.forEach((x,i)=>{const p=lim((now-x.t)/x.d),d=B.children[i];if(p<1)vivo=true;d.style.setProperty('--p',p*100+'%');d.children[2].textContent=p>=1?'✓ Caricato':Math.round(p*100)+'%';});if(vivo)tF=setTimeout(file,60);return;}
  fSig=sig;let vivo=false;B.innerHTML='';
  $('pFTit').hidden=!S.files.length;$('pFTit').textContent='Materiali caricati ('+S.files.length+')';
  S.files.forEach(x=>{const p=lim((now-x.t)/x.d),d=document.createElement('div');if(p<1)vivo=true;d.className='pfi'+(p<1?' gi':'');d.style.setProperty('--p',p*100+'%');d.innerHTML='<b></b><span></span><em></em>';
    d.children[0].textContent=d.children[0].title=x.n;d.children[1].textContent=mb(x.b);d.children[2].textContent=p>=1?'✓ Caricato':Math.round(p*100)+'%';
    if(p>=1){const b=document.createElement('button');b.type='button';b.innerHTML=X;b.setAttribute('aria-label','Togli '+x.n);b.onclick=()=>{S.files.splice(S.files.indexOf(x),1);file();};d.appendChild(b);}
    B.appendChild(d);});
  if(vivo)tF=setTimeout(file,60);misura();
}
$('pFile').onchange=e=>{aggiungi(e.target.files);e.target.value='';};
const D=$('pDrop');let dr=0;
P.addEventListener('dragover',e=>e.preventDefault());P.addEventListener('drop',e=>{e.preventDefault();dr=0;D.classList.remove('on');if(passo===5&&e.dataTransfer)aggiungi(e.dataTransfer.files);});   // un file lasciato fuori dal riquadro non fa uscire dal sito
P.addEventListener('dragenter',()=>{dr++;D.classList.add('on');});P.addEventListener('dragleave',()=>{if(--dr<=0){dr=0;D.classList.remove('on');}});
$('pForm').addEventListener('submit',e=>{e.preventDefault();S.inviato=true;vaA(6);});
if(PG0)window.pgGo(PG0),history.replaceState({pg:PG0},'','#'+PG0);
})();
// a capo secondo le norme editoriali (come i sottotitoli): mai articoli, preposizioni e congiunzioni a fine riga
// ogni frase è un blocco a sé, così le sue righe si bilanciano (text-wrap:balance non lavora tra un <br> e l'altro)
document.querySelectorAll('.ptx .psb').forEach(b=>{const p=b.parentNode,fr=b.innerHTML.split(/<br\s*\/?>/i);p.innerHTML='';
  fr.forEach(t=>{const d=document.createElement('span');d.className='psl';const s=document.createElement('span');s.className='psb';s.innerHTML=t.trim();
    const w=document.createTreeWalker(s,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode()))n.textContent=n.textContent.replace(FWre,'$1\u00a0');
    d.appendChild(s);p.appendChild(d);});});

// a capo editoriali ovunque (richiesta di Elena): articoli, preposizioni, congiunzioni e possessivi restano attaccati alla parola dopo
const FWend=new RegExp('(?<=^|\\s)('+FW+')\\s+$','i');
function aCapo(root){(root||document).querySelectorAll('.pg h1,.pg .psu,.pg .psg,.chis,.chig h2,.chig p,.pno,.pdr b,.pdr small,#cover .cclaim,#intro .it2,#intro .il p').forEach(b=>{const w=document.createTreeWalker(b,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode()))n.textContent=n.textContent.replace(FWre,'$1\u00a0').replace(FWend,'$1\u00a0');});}   // FWend: anche quando la parola dopo è in un altro elemento (<em>)
aCapo();
