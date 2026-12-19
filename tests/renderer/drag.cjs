'use strict';
// Paired browser drag and steady-state render. Includes the actual default labels.
const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const file=fs.existsSync('preview-v19.html')?'preview-v19.html':'index.html';
const quant=(a,q)=>+a.slice().sort((x,y)=>x-y)[Math.floor((a.length-1)*q)].toFixed(2);
const data=[];
(async()=>{
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [device,width,height,dpr] of [['desktop',1280,920,1],['phone',390,844,3],['tablet',1024,1366,2],['large',1920,1080,1]]){
  const pages=[];
  for(const [kind,name] of [['old','v18-reference.html'],['cpu',file]]){
   const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr,isMobile:device==='phone'||device==='tablet',hasTouch:device==='phone'||device==='tablet'});
   p.on('pageerror',e=>{throw e});
   await p.goto(pathToFileURL(name).href+'?renderer=cpu');
   await p.waitForFunction(()=>typeof ready!=='undefined'&&ready&&cam);
   const start=await p.evaluate(()=>{
     const base=paint;window.samples=[];window.done=0;window.x0=s.yaw;
     paint=function(fast){const t=performance.now();base(fast);if(fast)samples.push([performance.now()-t,performance.now(),canvas.width,canvas.height,s.yaw]);else if(samples.length)done=performance.now()};
     return [s.view,s.labels,scene.clientWidth,scene.clientHeight]
   });
   assert.equal(start[0],'partial');assert(start[1]);pages.push({kind,p,start,results:[]})
  }
  for(let i=0;i<2;i++)for(const item of (i?pages.slice().reverse():pages)){
    const {kind,p,start}=item;await p.bringToFront();
    await p.evaluate(()=>{samples.length=0;done=0;s.yaw=x0;paint(false)});
    const r=await p.locator('#model').boundingBox(),x=r.x+r.width*.43,y=r.y+r.height*.52;
    await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+r.width*.18,y,{steps:20});await p.mouse.up();
    await p.waitForFunction(()=>done&&samples.length>=4,{},{timeout:13000});
    const a=await p.evaluate(()=>({rows:samples,settle:done-samples.at(-1)[1],angle:s.yaw-x0,n:parts.length}));
    assert(a.n===(kind==='old'?249:253)&&Math.abs(a.angle)>.05);item.results.push(a);
    data.push({device,kind,start,i,...a});
  }
  for(const {kind,p,start,results} of pages){
    const times=results.flatMap(a=>a.rows.slice(3).map(r=>r[0])),ints=results.flatMap(a=>a.rows.slice(3).map((r,i)=>r[1]-a.rows[i+2][1]));
    console.log('DRAG',device,kind,JSON.stringify(start),times.length,results[0].rows[0].slice(2,4).join('x'),quant(times,.5),quant(times,.9),quant(ints,.5),quant(ints,.9),results.map(r=>r.settle.toFixed(1)).join('/'));
    await p.close()
  }
 }
}finally{fs.mkdirSync('evidence',{recursive:true});fs.writeFileSync('evidence/drag.json',JSON.stringify(data));await browser.close()}
})().catch(e=>{console.error('TestFail',e);process.exitCode=1})
