// Measure current public C01 on Chromium. Software CPU/WASM; not phone hardware.
const {chromium}=require('playwright');
const fs=require('node:fs'),http=require('node:http'),assert=require('node:assert/strict');
const html=fs.readFileSync('index.html','utf8');
const server=http.createServer((req,res)=>{res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(html)});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const results=[];
 try{
  for(const device of [{name:'phone-viewport',width:390,height:844,dpr:3},{name:'desktop',width:1280,height:920,dpr:1},{name:'desktop-hidpi',width:1440,height:900,dpr:2}]){
   const page=await browser.newPage({viewport:{width:device.width,height:device.height},deviceScaleFactor:device.dpr});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   const t0=Date.now();
   await page.goto('http://127.0.0.1:'+server.address().port+'/index.html');
   await page.waitForFunction(()=>typeof ready!=='undefined'&&ready&&E,{},{timeout:30000});
   const startup=Date.now()-t0;
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   const data=await page.evaluate(()=>{
    const old=s;running=false;
    const cases=[['whole-solid',{view:'solid'}],['whole-partial',{view:'partial'}],['frame-only',{view:'solid',scope:'part',part:byId.frame}]];
    const out=[];
    for(const [name,opts] of cases)for(const fast of [true,false]){
     s=state={...defaultState(),...opts,labels:false};
     paint(fast);
     const ms=[];
     for(let i=0;i<5;i++){s.yaw=-.57+i*.03;const t=performance.now();paint(fast);ms.push(performance.now()-t)}
     // separate untimed instrumented render: count CPU draw calls and instanced triangles.
     const original=E,counts={draws:0,triangles:0,vertices:0};
     try{E={...original,draw(...v){counts.draws++;counts.triangles+=v[3]/3*Math.abs(v[4]);counts.vertices+=v[1]*Math.abs(v[4]);return original.draw(...v)}};paint(fast)}finally{E=original}
     out.push({name,fast,css:[scene.clientWidth,scene.clientHeight],raster:[canvas.width,canvas.height],dpr:devicePixelRatio,ms,counts});
    }
    s=state=old;paint(false);return out;
   });
   assert.deepEqual(errors,[]);
   const result={device,startup,data};results.push(result);console.log(JSON.stringify(result));
   await page.close();
  }
 }finally{fs.writeFileSync('performance-baseline.json',JSON.stringify(results,null,2));await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
