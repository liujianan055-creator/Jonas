// Exact public mirror baseline vs C01: isolated real Chromium/WASM renderer.
// The full UI is a separate smoke check; no mocked draw calls or rewritten meshes.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const assert=require('node:assert/strict');
const cases=[
 ['solid',{view:'solid'}],['partial',{view:'partial'}],['half',{view:'half'}],
 ['cross',{view:'cross',plane:.8}],['single',{view:'solid',scope:'part',part:'frame'}],
 ['single-half',{view:'half',scope:'part',part:'frame'}],['explode',{view:'explode'}],
 ['legacy',{view:'solid',frameProof:'legacy'}],['low-lod',{view:'solid'},0],
 ['selected',{view:'solid',part:'frame'}],['power',{view:'solid',mode:'power'}],
 ['air',{view:'partial',mode:'air'}],['oil',{view:'solid',mode:'oil'}],
 ['natural',{view:'solid'},1,'natural'],['gray',{view:'half'},1,'gray']
];
const files=process.argv.slice(2,4).map(f=>fs.readFileSync(f,'utf8'));
const scripts=files.map(h=>Array.from(h.matchAll(/<script>([\s\S]*?)<\/script>/g),m=>m[1]));
const embedded=files.map(h=>h.match(/const embeddedWasm="([^"]+)"/)[1]);
assert.equal(embedded[0],embedded[1]);
const server=http.createServer((req,res)=>{const i=req.url.startsWith('/candidate')?1:0;res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(files[i])});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const outputs=[];
 try{
  for(const viewport of [{width:390,height:844},{width:1280,height:920}]){
   const results=[];
   for(let i=0;i<2;i++){
    const page=await browser.newPage({viewport,deviceScaleFactor:1});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.setContent('<!doctype html><canvas></canvas>');
    await page.addScriptTag({content:scripts[i][0]+'\n'+scripts[i][1]});
    const info=await page.evaluate(async raw=>{
     const bytes=Uint8Array.from(atob(raw),c=>c.charCodeAt(0));
     const wasm=await WebAssembly.instantiate(bytes);
     install(wasm.instance.exports);return {count:parts.length,frame:byId.frame.index};
    },embedded[i]);
    assert.equal(info.count,249);
    const records=[];
    for(const [name,opts,q,pal] of cases){
     // Transfer compact base64 per view, not tens of millions of boxed numbers.
     const data=await page.evaluate(({opts,q,pal,viewport})=>{
      materialClassic=!pal;materialGray=pal==='gray';naturalMetal=true;
      const st={...defaultState(),...opts};if(typeof st.part==='string')st.part=byId[st.part];
      const w=Math.min(640,viewport.width),h=Math.min(420,viewport.height);
      const r=render(st,w,h,q??1);
      const enc=a=>{let s='';for(let i=0;i<a.length;i+=16384)s+=String.fromCharCode(...a.subarray(i,i+16384));return btoa(s)};
      return {w,h,ids:enc(new Uint8Array(r.ids.buffer,r.ids.byteOffset,r.ids.byteLength)),pixels:enc(r.pixels)};
     },{opts,q,pal,viewport});
     records.push({name,frame:info.frame,w:data.w,h:data.h,ids:Buffer.from(data.ids,'base64'),pixels:Buffer.from(data.pixels,'base64')});
    }
    assert.deepEqual(errors,[]);results.push(records);await page.close();
   }
   for(let j=0;j<cases.length;j++){
    const a=results[0][j],b=results[1][j];
    assert.equal(a.ids.length,b.ids.length);assert.equal(a.pixels.length,b.pixels.length);
    let different=0,idMismatch=0,framePixels=0,unexpected=0;
    for(let i=0;i<a.ids.length/4;i++){
     const k=i*4,ida=a.ids.readUInt32LE(k),idb=b.ids.readUInt32LE(k);
     if(ida!==idb)idMismatch++;
     const isFrame=(ida>>>12)===a.frame;
     if(isFrame)framePixels++;
     if(a.pixels.readUInt32LE(k)!==b.pixels.readUInt32LE(k)){different++;if(!isFrame)unexpected++}
    }
    const out={viewport,name:a.name,idMismatch,framePixels,different,unexpected};outputs.push(out);console.log(JSON.stringify(out));
    assert.equal(idMismatch,0,'geometry/picking IDs changed');
    if(j>=10)assert.equal(different,0,'non-classic palette changed');
    else if(framePixels>0)assert.ok(different>0,'visible frame did not change');
   }
   // Actual unmodified HTML UI via HTTP; wait for WASM init and initial canvas.
   for(let i=0;i<2;i++){
    const page=await browser.newPage({viewport,deviceScaleFactor:1});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto('http://127.0.0.1:'+server.address().port+(i?'/candidate':'/baseline'),{waitUntil:'load'});
    await page.waitForFunction(()=>typeof ready!=='undefined'&&ready&&typeof E!=='undefined'&&E,{},{timeout:30000});
    const dimensions=await page.evaluate(()=>Array.from(document.querySelectorAll('canvas')).map(c=>[c.width,c.height]));
    assert.ok(dimensions.some(([w,h])=>w>0&&h>0));
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({viewport,ui:i?'candidate':'baseline',dimensions,errors}));
    await page.screenshot({path:'fan-frame-'+viewport.width+'-'+(i?'candidate':'baseline')+'.png'});
    await page.close();
   }
  }
 }finally{
  fs.writeFileSync('fan-frame-browser-results.json',JSON.stringify(outputs,null,2));
  await browser.close();server.close();
 }
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
