cut("async function decodeChunkMain(","const WSRC=`",r'''async function decodeChunkMain(i,n,meta,prog,pre){
  const r=await fetch('data/'+pre+i+'.bin');
  if(!r.ok)throw new Error('blocco '+pre+i+' non trovato');
  const buf=new Uint8Array(await r.arrayBuffer());prog(1);
  const T=buf.length/9,q=new Int16Array(buf.buffer,0,n*3),col=buf.slice(T*6,T*6+n*3);
  const mn=meta.min,mx=meta.max,pos=new Float32Array(n*3);
  const sx=(mx[0]-mn[0])/65535,sy=(mx[1]-mn[1])/65535,sz=(mx[2]-mn[2])/65535;
  for(let j=0;j<n;j++){pos[j*3]=(q[j*3]+32768)*sx+mn[0];pos[j*3+1]=(q[j*3+1]+32768)*sy+mn[1];pos[j*3+2]=(q[j*3+2]+32768)*sz+mn[2];}
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  g.setAttribute('color',new THREE.BufferAttribute(col,3,true));
  return g;
}
''')
cut("const WSRC=`","let workerOK=true;",r'''const WSRC=`
onmessage=async e=>{
  try{
    const {url,n,mn,mx}=e.data,r=await fetch(url);
    if(!r.ok)throw new Error('http '+r.status);
    const buf=new Uint8Array(await r.arrayBuffer());
    const T=buf.length/9,q=new Int16Array(buf.buffer,0,n*3),pos=new Float32Array(n*3);
    const sx=(mx[0]-mn[0])/65535,sy=(mx[1]-mn[1])/65535,sz=(mx[2]-mn[2])/65535;
    for(let j=0;j<n;j++){pos[j*3]=(q[j*3]+32768)*sx+mn[0];pos[j*3+1]=(q[j*3+1]+32768)*sy+mn[1];pos[j*3+2]=(q[j*3+2]+32768)*sz+mn[2];}
    const col=buf.slice(T*6,T*6+n*3);
    postMessage({pos,col},[pos.buffer,col.buffer]);
  }catch(err){postMessage({err:String(err&&err.message||err)});}
};`;
''')
rep("w.postMessage({url:new URL((pre||'scan_')+i+'.txt',location.href).href,n,mn:meta.min,mx:meta.max});","w.postMessage({url:new URL('data/'+pre+i+'.bin',location.href).href,n,mn:meta.min,mx:meta.max});")
# remove old loadChunk wrapper (unused)
cut("async function loadChunk(","function applyQual(){","")
