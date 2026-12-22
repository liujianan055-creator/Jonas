'use strict';
// Actual pointer events. Sample completed screen updates, not paint() entry:
// the parallel path returns before the workers finish. Warm up on the same view.
const {chromium}=require('playwright'),a=require('node:assert/strict'),{pathToFileURL}=require('url');
const preview=require('fs').existsSync('preview-v110.html'),current=preview?'preview-v110.html':'index.html',previous=preview?'index.html':'v1.9-stable.html';
const q=(v,n)=>+(v.slice().sort((a,b)=>a-b)[Math.floor(n*(v.length-1))]||0).toFixed(1);
const cases=[['desktop',1280,920,1],['phone',390,844,3],['tablet',1024,1366,2],['large',1920,1080,1]];
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
 for(const [device,width,height,dpr] of cases){
  const pages=[],errors=[];
  for(const [mode,file,lanes] of [['old',previous,0],['serial',current,0],['parallel',current,3]]){
   const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr,isMobile:dpr>1,hasTouch:dpr>1});
   p.on('pageerror',e=>{errors.push(e.message);console.log('TestFail',e.message)});
   await p.goto(pathToFileURL(file).href+'?renderer=cpu&layers='+lanes);
   await p.waitForFunction(()=>typeof ready!=='undefined'&&ready&&cam);
   if(lanes){
    await p.waitForFunction(()=>MotionLayers.info.readyCount===3||MotionLayers.info.failed);
    const status=await p.evaluate(()=>MotionLayers.info);console.log('WORKERS',device,JSON.stringify(status));a(!status.failed)
   }
   const size=await p.evaluate(()=>{
    window.recs=[];window.up=0;window.hq=[];window.firstYaw=s.yaw;window.hd=[canvas.width,canvas.height];
    canvas.addEventListener('pointerup',()=>{window.up=performance.now()},{capture:true});
    const before=drawLabels;
    drawLabels=function(){
     before();
     const now=performance.now();
     if(drag)recs.push([now,canvas.width,canvas.height,s.yaw]);
     else if(window.up)hq.push([now-window.up,canvas.width,canvas.height,s.yaw]);
    };
    return [scene.clientWidth,scene.clientHeight,hd,s.view,s.labels]
   });
   a(size[3]==='partial'&&size[4]);
   pages.push({mode,p,size,dt:[],finish:[],frames:[]});
  }
  let buffers;
  for(let turn=0;turn<2;turn++)for(const row of turn?[...pages].reverse():pages){
   const {p,mode}=row;await p.bringToFront();
   await p.evaluate(()=>{s.yaw=firstYaw;up=0;recs=[];hq=[];paint(false)});
   const r=await p.locator('#model').boundingBox(),x=r.x+r.width*.42,y=r.y+r.height*.46;
   await p.mouse.move(x,y);await p.mouse.down();
   // Playwright sends real mouse events. Keep the drag active long enough
   // to observe sustained updates even on an asynchronous renderer.
   const t0=Date.now();let dx=0;
   do{
    dx+=2;await p.mouse.move(x+dx,y);
    if(dx>r.width*.46)break
   }while(Date.now()-t0<1480);
   await p.waitForTimeout(120);
   await p.mouse.up();await p.waitForFunction(()=>hq.length>0);await p.waitForTimeout(240);
   const z=await p.evaluate(()=>({recs,hq,hd,yaw:s.yaw,initial:firstYaw,stats:typeof MotionLayers!=='undefined'?MotionLayers.info:null}));
   a.equal(z.hq.length,1);a.deepEqual(z.hq[0].slice(1,3),z.hd);
   a(Math.abs(z.yaw-z.initial+dx*.008)<.012);a(z.recs.length>=5,JSON.stringify(z));
   if(mode==='parallel')a(z.stats.frames>0&&!z.stats.failed,JSON.stringify(z.stats));
   buffers=buffers||z.recs[0].slice(1,3);for(const v of z.recs)a.deepEqual(v.slice(1,3),buffers);
   if(mode==='parallel')console.log('RESERVED',device,turn,z.stats.bytes);
   const dt=z.recs.slice(3).map((f,j)=>f[0]-z.recs[j+2][0]);
   row.dt.push(...dt);row.finish.push(Math.round(z.hq[0][0]));row.frames.push(z.recs.length);
   console.log('PASS',device,mode,turn,z.recs.length,q(dt,.5),q(dt,.9),row.finish.at(-1),z.stats?.frames||0)
  }
  for(const row of pages){
   const {mode,p,size,dt,finish,frames}=row;
   console.log('RESULT',JSON.stringify({device,mode,size,buffers,p50:q(dt,.5),p90:q(dt,.9),finish,frames}));
   await p.close()
  }
  if(device==='desktop'){
   const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr});
   await p.addInitScript(()=>{Object.defineProperty(navigator,'hardwareConcurrency',{value:4});Object.defineProperty(navigator,'deviceMemory',{value:4})});
   await p.goto(pathToFileURL(current).href+'?renderer=cpu');
   await p.waitForFunction(()=>typeof ready!=='undefined'&&ready&&MotionLayers.info.readyCount===3);
   const b=await p.locator('#model').boundingBox(),x=b.x+b.width*.42,y=b.y+b.height*.46;
   await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+170,y,{steps:15});
   await p.mouse.up();
   await p.waitForFunction(()=>!drag&&!queued&&!MotionLayers.info.busy&&canvas.width===scene.clientWidth*2);
   const result=await p.evaluate(()=>{
    const shown=context.getImageData(0,0,canvas.width,canvas.height).data,ids=lastPick.slice();
    paint(false);
    const rebuilt=context.getImageData(0,0,canvas.width,canvas.height).data;
    return [MotionLayers.info.frames,shown.every((v,i)=>v===rebuilt[i]),ids.every((v,i)=>v===lastPick[i])]
   });
   a(result[0]>0&&result[1]&&result[2],JSON.stringify(result));console.log('AUTO RELEASE',result);
   await p.close()
  }
  a.deepEqual(errors,[])
 }
 }finally{await browser.close()}
})().catch(e=>{console.error('TestFail',e);process.exitCode=1})
