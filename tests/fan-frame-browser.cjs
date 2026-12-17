// Exact public mirror baseline vs C01. Run in a real Chromium browser.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const cases=[
 ['solid',{view:'solid'}],['partial',{view:'partial'}],['half',{view:'half'}],
 ['cross',{view:'cross',plane:.8}],['single',{view:'solid',scope:'part',part:'frame'}],
 ['single-half',{view:'half',scope:'part',part:'frame'}],['explode',{view:'explode'}],
 ['legacy',{view:'solid',frameProof:'legacy'}],['low-lod',{view:'solid'},0],
 ['selected',{view:'solid',part:'frame'}],['power',{view:'solid',mode:'power'}],
 ['air',{view:'partial',mode:'air'}],['oil',{view:'solid',mode:'oil'}],
 ['natural',{view:'solid'},1,'natural'],['gray',{view:'half'},1,'gray']
];
const sha=v=>crypto.createHash('sha256').update(v).digest('hex');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const outputs=[];
  for(const viewport of [{width:390,height:844},{width:1280,height:920}]){
   const results=[];
   for(const file of process.argv.slice(2,4)){
    const page=await browser.newPage({viewport,deviceScaleFactor:1});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(pathToFileURL(path.resolve(file)).href);
    await page.waitForFunction(()=>typeof E!=='undefined'&&E&&typeof ready!=='undefined'&&ready,{},{timeout:30000});
    const data=await page.evaluate(({cases,viewport})=>{
     const records=[];
     for(const [name,opts,q,pal] of cases){
      materialClassic=!pal;materialGray=pal==='gray';naturalMetal=true;
      const st={...defaultState(),...opts};
      if(typeof st.part==='string')st.part=byId[st.part];
      const w=Math.min(640,viewport.width),h=Math.min(420,viewport.height);
      const r=render(st,w,h,q??1);
      records.push({name,w,h,frame:byId.frame.index,ids:Array.from(r.ids),pixels:Array.from(r.pixels)});
     }
     return {count:parts.length,records};
    },{cases,viewport});
    assert.equal(data.count,249);
    assert.deepEqual(errors,[]);
    results.push(data.records);
    await page.close();
   }
   for(let j=0;j<cases.length;j++){
    const a=results[0][j],b=results[1][j];
    assert.equal(a.ids.length,b.ids.length);assert.equal(a.pixels.length,b.pixels.length);
    let different=0,idMismatch=0,framePixels=0,unexpected=0;
    for(let i=0;i<a.ids.length;i++){
     if(a.ids[i]!==b.ids[i])idMismatch++;
     const isFrame=(a.ids[i]>>>12)===a.frame;
     if(isFrame)framePixels++;
     const k=i*4;
     if(a.pixels.slice(k,k+4).some((v,z)=>v!==b.pixels[k+z])){
      different++;
      // Antialiasing / shading can blend neighbor pixels. Flag, do not silently accept.
      if(!isFrame)unexpected++;
     }
    }
    const out={viewport,name:a.name,idMismatch,framePixels,different,unexpected};
    outputs.push(out);console.log(JSON.stringify(out));
    assert.equal(idMismatch,0,'geometry/picking IDs changed');
    if(j>=10)assert.equal(different,0,'non-classic palette changed');
    else if(framePixels>0)assert.ok(different>0,'visible frame did not change');
   }
  }
  fs.writeFileSync('fan-frame-browser-results.json',JSON.stringify(outputs,null,2));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
