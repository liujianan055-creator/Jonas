const fs=require('fs'),vm=require('vm'),a=require('assert/strict');
const html=fs.readFileSync('../../preview-v19.html','utf8');
const src=Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g),m=>m[1]).filter(s=>s.includes('function foilMesh(')||s.includes('function foilSlice(')).join('\n');
const list=['raster','bounds','bounds2','bounds3'];
const base=Buffer.from(html.match(/const embeddedWasm="([^"]+)"/)[1],'base64');
const blocks=list.map(k=>fs.readFileSync(k+'.wasm'));
console.log('BASE EXACT',base.equals(blocks[0]));
blocks[0]=base;
const planes=blocks.map(b=>vm.runInNewContext(src+'; install(w);(s)=>render({...defaultState(),...s},s.w,s.h,s.q)',{w:new WebAssembly.Instance(new WebAssembly.Module(b)).exports}));
const bytes=u=>Buffer.from(u.buffer,u.byteOffset,u.byteLength);
for(const [view,w,h,q] of [['partial',1062,476,0],['partial',475,706,0],['solid',1280,574,0],['half',1062,476,0],['partial',2112,947,1],['solid',2112,947,1]]){
 let t=list.map(()=>[]);
 for(let k=0;k<10;k++){
  const opts={view,w,h,q,yaw:-.57+.04*k};let out=[];
  for(let i=0;i<4;i++){
   let n=(i+k)%4,b=performance.now();out[n]=planes[n](opts);let d=performance.now()-b;
   if(k>=2)t[n].push(d);
  }
  for(let j=1;j<4;j++)if(!bytes(out[j].pixels).equals(bytes(out[0].pixels))||!bytes(out[j].ids).equals(bytes(out[0].ids)))console.log('MISMATCH',list[j],view,w,k)
 }
 console.log('TIMING',view,w,q,...t.map(row=>row.sort((a,b)=>a-b)[3].toFixed(2)))
}
