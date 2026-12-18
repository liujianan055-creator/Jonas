// Measure actual current public UI + WASM, not the old GPU candidate.
// Headless Chromium on a CI runner; no device/GPU performance claim.
const {chromium}=require('playwright');
const fs=require('node:fs'),http=require('node:http'),assert=require('node:assert/strict');
const html=fs.readFileSync('index.html');
const server=http.createServer((req,res)=>{res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(html)});
const devices=[
 {name:'desktop',viewport:{width:1280,height:920},deviceScaleFactor:1},
 {name:'large-desktop',viewport:{width:1920,height:1080},deviceScaleFactor:1},
 {name:'phone-viewport',viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true}
];
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const results=[];
 try{
  for(const {name,...opts} of devices){
   const page=await browser.newPage(opts),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'load'});
   await page.waitForFunction(()=>typeof ready!=='undefined'&&ready&&typeof E!=='undefined'&&E,{},{timeout:30000});
   const startup=await page.evaluate(()=>({load:performance.now(),ready,parts:parts.length,canvas:[canvas.width,canvas.height]}));
   assert.equal(startup.parts,249);
   for(const [view,scope,part] of [['solid','all',null],['partial','all',null],['half','all',null],['solid','part','frame']]){
    for(const fast of [true,false]){
     const result=await page.evaluate(({view,scope,part,fast})=>{
      running=false;drag=false;clearTimeout(timer);s=state={...defaultState(),view,scope,part:part?byId[part]:null,labels:false};
      let draws=0,triangles=0;
      const orig=E;
      const times=[];
      const wrap={...orig,draw:(...v)=>{draws++;triangles+=Math.abs(v[4])*v[3]/3;return orig.draw(...v)}};
      try{
       E=wrap;
       paint(fast); // warm-up
       for(let i=0;i<3;i++){
        s.yaw=-.57+i*.09;draws=0;triangles=0;const t=performance.now();paint(fast);times.push(performance.now()-t);
       }
       return {css:[scene.clientWidth,scene.clientHeight],raster:[canvas.width,canvas.height],dpr:devicePixelRatio,ratio:canvas.width/scene.clientWidth,ms:times,draws,triangles,visible:cam.vis?.length??null,picks:lastPick?.length??null};
      }finally{E=orig}
     },{view,scope,part,fast});
     const row={name,view,scope,part,fast,startup,...result};
     results.push(row);console.log(JSON.stringify(row));
    }
   }
   assert.deepEqual(errors,[]);
   await page.close();
  }
 }finally{fs.mkdirSync('evidence',{recursive:true});fs.writeFileSync('evidence/whole-engine-perf.json',JSON.stringify(results,null,2));await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
