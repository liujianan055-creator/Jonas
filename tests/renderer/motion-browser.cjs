'use strict';
// Real input. Compare the previous public engine with both current paths at
// equal size, rotation and quality. Count completed frames, not paint requests.
const {chromium}=require('playwright'),a=require('node:assert/strict'),{pathToFileURL}=require('node:url'),fs=require('fs');
const staging=fs.existsSync('preview-v111.html'),current=staging?'preview-v111.html':'index.html',previous=staging?'index.html':'v1.11-stable.html';
const q=(v,n)=>+v.slice().sort((a,b)=>a-b)[Math.floor(n*(v.length-1))].toFixed(1);
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--disable-dev-shm-usage']});
 const errors=[];
 try{
 for(const [device,width,height,dpr] of [['desktop',1280,920,1],['tablet',1024,1366,2],['wide',1920,1080,1],['phone',390,844,3]]){
  let base,dragSize;
  for(const mode of (device==='phone'?['old','new']:['old','serial','new'])){
   const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr,isMobile:dpr>1,hasTouch:dpr>1});
   p.on('pageerror',e=>{errors.push(e.message);console.log('TestFail',e.message,e.stack?.slice(0,145))});
   const bands=mode!=='serial'&&device!=='phone';
   await p.goto(pathToFileURL(mode==='old'?previous:current).href+'?renderer=cpu&layers=3&bands='+(bands?3:0));
   await p.waitForFunction(()=>typeof ready!=='undefined'&&ready&&cam&&MotionLayers.info.readyCount===3);
   if(bands){
    await p.waitForFunction(()=>ReleaseBands.info.ready===3||ReleaseBands.info.failed,null,{timeout:8500}).catch(()=>{});
    const status=await p.evaluate(()=>[ReleaseBands.info,MotionLayers.key(s),s.slot,canvas.width,canvas.height,navigator.hardwareConcurrency,navigator.deviceMemory]);
    console.log('BANDS',device,JSON.stringify(status));a.equal(status[0].ready,3)
   }
   const hd=await p.evaluate(()=>{
    window.events=[];window.released=0;window.done=[];window.firstYaw=s.yaw;
    canvas.addEventListener('pointerup',()=>window.released=performance.now(),{capture:true});
    const before=drawLabels;
    drawLabels=function(){
     before();const t=performance.now();
     if(drag)events.push([t,canvas.width,canvas.height]);
     else if(released)done.push([t-released,canvas.width,canvas.height,s.yaw]);
    };
    return [canvas.width,canvas.height,s.view,s.labels]
   });
   a.equal(hd[2],'partial');a(hd[3]);if(!base)base=hd;a.deepEqual(hd,base);
   const dt=[],finish=[],frames=[],r=await p.locator('#model').boundingBox(),x=r.x+r.width*.42,y=r.y+r.height*.45;
   for(let turn=0;turn<3;turn++){
    await p.evaluate(()=>{s.yaw=firstYaw;released=0;done=[];events=[];paint(false)});
    await p.mouse.move(x,y);await p.mouse.down();const t0=Date.now();
    let dx=0;
    do{dx+=2;await p.mouse.move(x+dx,y)}while(Date.now()-t0<1280&&dx<r.width*.41);
    // End every drag at the same pose on every path.
    await p.mouse.move(x+66,y);await p.waitForTimeout(130);
    await p.mouse.up();await p.waitForFunction(()=>done.length);await p.waitForTimeout(175);
    const z=await p.evaluate(verify=>{
     const record={events,done,firstYaw,stats:MotionLayers.info,hq:typeof ReleaseBands==='undefined'?null:ReleaseBands.info};
     released=0;
     if(verify){
      const image=()=>new Uint32Array(context.getImageData(0,0,canvas.width,canvas.height).data.buffer);
      const before=image(),pick=lastPick.slice();paint(false);const after=image();
      let colors=0,ids=0;
      for(let j=0;j<after.length;j++){if(before[j]!==after[j])colors++;if(pick[j]!==lastPick[j])ids++}
      record.errors=[colors,ids]
     }
     return record
    },bands);
    if(bands){a.deepEqual(z.errors,[0,0]);a.equal(z.hq.frames,turn+1,JSON.stringify(z.hq))}
    a.equal(z.done.length,1);a.deepEqual(z.done[0].slice(1,3),hd.slice(0,2));
    a(Math.abs(z.done[0][3]-z.firstYaw+66*.008)<.012);
    a(z.events.length>=4&&z.stats.frames&&!z.stats.failed);
    dragSize=dragSize||z.events[0].slice(1);
    for(const v of z.events)a.deepEqual(v.slice(1),dragSize);
    dt.push(...z.events.slice(2).map((v,i)=>v[0]-z.events[i+1][0]));
    finish.push(Math.round(z.done[0][0]));frames.push(z.events.length);
   }
   console.log('RESULT',JSON.stringify({device,mode,hd,dragSize,frames,p50:q(dt,.5),p90:q(dt,.9),finish}));
   if(bands&&device==='desktop'){
    const r=await p.evaluate(async()=>{
     const count=ReleaseBands.info.frames;
     ReleaseBands.arm();paint(false);const pending=ReleaseBands.info.busy;
     s.yaw=.12;invalidate(false);
     await new Promise(resolve=>setTimeout(resolve,1200));
     return [pending,ReleaseBands.info.frames-count,ReleaseBands.info.cancelled,ReleaseBands.info.failed]
    });
    console.log('CANCEL',JSON.stringify(r));a.deepEqual(r,[true,0,1,''])
   }
   await p.close()
  }
 }
 a.deepEqual(errors,[]);console.log('DONE comparison')
 }finally{await browser.close()}
})().catch(e=>{console.error('TestFail',e);process.exitCode=1})