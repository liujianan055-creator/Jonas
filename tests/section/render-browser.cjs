// Run against the exact two standalone documents. Same Chromium, no external resources.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('assert/strict'),{pathToFileURL}=require('url');
const out='evidence';fs.mkdirSync(out,{recursive:true});
const url=name=>pathToFileURL(path.resolve(name)).href;
const devices=[['desktop',1280,920,1],['phone',390,844,3],['tablet',1024,1366,2],['large',1920,1080,1]];
const report=[];
const baseline=fs.existsSync('v19-reference.html')?'v19-reference.html':fs.existsSync('v1.9-stable.html')?'v1.9-stable.html':'index.html';
const pageFile=fs.existsSync('preview-v110.html')?'preview-v110.html':'index.html';
const median=vs=>Number([...vs].sort((a,b)=>a-b)[Math.floor(vs.length/2)].toFixed(2));
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN||undefined,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try{
 for(const [device,width,height,dpr] of devices){
  for(const backend of ['old','cpu','gpu']){
   const errors=[];
   const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr,isMobile:['tablet','phone'].includes(device),hasTouch:['tablet','phone'].includes(device)});
   page.on('pageerror',e=>{errors.push(e.message);console.log('TestFail',e.message,e.stack?.slice(0,300))});
   page.on('console',m=>{if(m.type()==='error')console.log('TestFail',m.text().slice(0,350))});
   const gpu=backend==='gpu';
   await page.goto(url(backend==='old'?baseline:pageFile)+'?layers=0&renderer='+(backend==='old'?'cpu':backend));
   await page.waitForFunction(()=>typeof ready!=='undefined'&&ready&&typeof cam!=='undefined'&&cam,{},{timeout:30000});
   const start=await page.evaluate(()=>({ms:Math.round(performance.now()),n:parts.length,info:typeof EngineRenderer!=='undefined'?EngineRenderer.info:null,css:[scene.clientWidth,scene.clientHeight]}));
   console.log('START',device,backend,JSON.stringify(start));assert.equal(start.n,253);
   if(gpu)assert(start.info?.active,JSON.stringify(start.info));
   const cases=gpu?['solid','partial','half','cross','explode','ghost','frame']:['solid','partial','half','cross','explode','frame'];
   for(const k of cases){
    if(device!=='desktop'&&!['solid','partial'].includes(k))continue;
    for(const fast of [true,false]){
     if(!fast&&device!=='desktop'&&k!=='solid')continue;
     const v=await page.evaluate(async({k,fast,gpu,device})=>{
      running=false;s=state={...defaultState(),labels:false,view:k==='ghost'||k==='frame'?'solid':k};
      if(k==='ghost')s.ghost='fc';
      if(k==='frame')Object.assign(s,{part:byId.frame,module:'fan',scope:'part'});
      const saved=E,wrap={...E};let draws=0,ntri=0,shade=0,raster=0,post=0;
      wrap.draw=(...args)=>{draws++;ntri+=Math.abs(args[4])*args[3]/3;return saved.draw(...args)};
      wrap.begin=(...args)=>{raster=performance.now();return saved.begin(...args)};
      wrap.shade=(...args)=>{post=performance.now();raster=post-raster;saved.shade(...args);shade=performance.now()-post};
      E=wrap;
      let ts=[],submitted=[],latency=[],rasterms=[],shadems=[],probe,area;
      try{
       const n=device==='desktop'&&['solid','partial'].includes(k)?5:3;
       for(let i=-1;i<n;i++){
        await new Promise(requestAnimationFrame);
        draws=ntri=0;s.yaw=-.57+Math.max(0,i)*.09;
        if(i>1&&k==='explode')s.spread=.44+i*.05;
        if(i>1&&k==='cross')s.plane=2.54+.018*i;
        const t=performance.now();paint(fast);const t1=performance.now();
        const surf=gpu?EngineRenderer.canvas:canvas;area=[surf.width,surf.height];
        if(gpu){
         if(!EngineRenderer.active||draws)throw Error('unexpected CPU raster '+JSON.stringify(EngineRenderer.info));
         const gl=surf.getContext('webgl2'),a=new Uint8Array(4);
         gl.readPixels(surf.width>>1,surf.height>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,a);
         const err=gl.getError();if(err)throw Error('GL '+err);
        }
        const t2=performance.now();
        if(i>=0){ts.push(t2-t);submitted.push(t1-t);rasterms.push(raster);shadems.push(shade)}
       }
       const extra=gpu?EngineRenderer.info:{};
       return {ts,submitted,rasterms,shadems,area,draws:extra.draws||draws,ntri:extra.triangles||ntri};
      }finally{E=saved}
     },{k,fast,gpu,device});
     const item={device,backend,k,fast,dpr,start,ms:median(v.ts),js:median(v.submitted),raster:median(v.rasterms),shade:median(v.shadems),...v};report.push(item);
     console.log('CHECK',device,backend,k,+fast,v.area.join('x'),item.ms,item.js,item.raster,item.shade,v.draws,v.ntri);
    }
   }
   if(device==='desktop'&&true){
    for(const view of ['solid','partial','half','explode']){
     await page.evaluate(view=>{s=state={...defaultState(),view,labels:false};paint(false)},view);
     const pic=await page.locator('#scene').screenshot({path:out+'/'+backend+'-'+view+'.jpg',type:'jpeg',quality:92});
     const b=pic.toString('base64');for(let i=0;i<b.length;i+=5200)console.log('CAP',backend+'-'+view,i,b.slice(i,i+5200))

    }
   }
   // Timed RAF sequence. This is a browser callback cadence, not a hardware FPS guarantee.
   if(device==='desktop'||device==='phone'){
    for(const action of ['orbit','zoom','pan','section','separate']){
     const sample=await page.evaluate(async ({action,gpu})=>{
      s=state={...defaultState(),labels:false,view:action==='section'?'partial':action==='separate'?'explode':'solid'};
      const frames=[];
      for(let i=0;i<9;i++){
       await new Promise(requestAnimationFrame);
       if(action==='orbit')s.yaw=-.57+.04*i;
       if(action==='zoom')s.zoom=1+.024*i;
       if(action==='pan')s.panX=.009*i;
       if(action==='section')s.angle=80+i*8;
       if(action==='separate')s.spread=.38+.04*i;
       paint(true);
       if(gpu){
        const gl=EngineRenderer.canvas.getContext('webgl2');
        gl.readPixels(30,30,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
       }
       frames.push(performance.now());
      }
      return frames.slice(2).map((v,i)=>v-frames[i+1])
     },{action,gpu});
     report.push({device,backend,action,ms:median(sample),samples:sample});
     console.log('MOTION',device,backend,action,median(sample))
    }
   }
   if(gpu&&device==='phone'){
    await page.evaluate(()=>{s=state={...defaultState(),view:'solid',labels:true};paint(false)});
    const at=await page.evaluate(()=>{
     const a=EngineRenderer.testIds(),c=EngineRenderer.canvas;
     const i=a.findIndex(v=>(v>>>12)===byId.fanrow.index);
     if(i<0)throw Error('fan row not visible');
     for(let y=scene.clientHeight/2-40;y<scene.clientHeight/2+50;y+=2)for(let x=50;x<200;x+=2){
       const id=a[Math.floor(y*c.height/scene.clientHeight)*c.width+Math.floor(x*c.width/scene.clientWidth)];
       if((id>>>12)===byId.fanrow.index)return [x,y]
     }
    });
    assert(at);const rect=await page.locator('#model').boundingBox();
    await page.touchscreen.tap(rect.x+at[0],rect.y+at[1]);
    await page.waitForFunction(()=>viewportPick?.p.id==='fanrow');
    await page.locator('[data-pickaction="blade"]').first().click({timeout:4000});
    await page.waitForFunction(()=>s.scope==="blade");await page.locator('[data-pickaction="back"]').first().click();await page.waitForFunction(()=>s.scope==="all");
    console.log('TAP',await page.evaluate(()=>[viewportPick?.p.id,viewportPick?.slot,s.scope,EngineRenderer.info.active]));
   }
   if(gpu&&device==='desktop'){
    const verify=await page.evaluate(()=>{
     const rows=[],w=640,h=352,gl=EngineRenderer.canvas.getContext('webgl2');
     for(const opts of [{view:'solid'},{view:'partial'},{view:'half'},{view:'explode'},{view:'cross',yaw:-1.22},{view:'solid',ghost:'fc'},{view:'solid',hidden:new Set(['fc'])},{view:'partial',scope:'module',module:'trf'},{view:'solid',scope:'blade',part:byId.fanrow},{view:'solid',scope:'part',part:byId.frame}]){
      s=state={...defaultState(),...opts,labels:false};
      const c=cameraFor(s,w,h),ref=Study.draw(render,s,w,h,1,c).ids.slice();
      if(!EngineRenderer.paint(s,w,h,1,c,null))throw Error(EngineRenderer.info.failed);
      const ids=EngineRenderer.testIds();
      let both=0,union=0,ok=0,p0=0,p1=0,slot=0,checked=0;
      for(let i=0;i<ref.length;i++){
       let a=ref[i],b=ids[i];
       if(a||b)union++;if(a)p0++;if(b)p1++;
       if(a&&b){both++;if((a>>>12)===(b>>>12))ok++;if(a===b)slot++}
       if(b&&checked<8&&i%101===0){if(EngineRenderer.pick(i%w,Math.floor(i/w))!==b)throw Error('pick');checked++}
      }
      const round=x=>Number(x.toFixed(5));
      rows.push([opts.view,opts.scope||'all',p0,p1,round(both/union),round(ok/both),round(slot/both),checked,gl.getError()]);
     }
     return rows
    });
    console.log('REPORT',JSON.stringify(verify));report.push({verify});
    for(const r of verify){assert(r[4]>.98&&r[5]>.97&&r[6]>.965&&r[7]>0&&!r[8],JSON.stringify(r))}
    await page.evaluate(()=>{s=state={...defaultState(),labels:true};paint(false);EngineRenderer.canvas.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()});
    await page.waitForFunction(()=>!EngineRenderer.active&&!!lastPick?.some(Boolean));
    console.log('DONE context loss, CPU pick restored')
   }
   assert.deepEqual(errors,[]);await page.close()
  }
 }
 const check=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:3,hasTouch:true,isMobile:true});
 check.setDefaultTimeout(15000);const faults=[];
 check.on('pageerror',e=>{faults.push(e.message);console.log('TestFail',e.message)});
 await check.goto(url(pageFile));
 await check.waitForFunction(()=>typeof ready!=='undefined'&&ready&&cam);
 console.log('AUTO',JSON.stringify(await check.evaluate(()=>EngineRenderer.info)));
 for(const fragment of ['envelope/section','envelope/rim','envelope/gap','mro/frame-flow/half','mro/aft-flange/half']){
  await check.evaluate(k=>location.hash=k,fragment);
  await check.waitForFunction(k=>s.envelope===k.split('/')[1]||s.nav===k.split('/')[1],fragment);
  await check.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const hit=await check.evaluate(()=>[s.nav,s.envelope,!!(lastPick||EngineRenderer.testIds()).some(Boolean)]);
  assert(hit[2]);console.log('ROUTE',fragment,JSON.stringify(hit))
 }
 await check.goto(url('compare.html')+'#all/cut');
 await check.waitForFunction(()=>document.getElementById('progress').hidden);
 const pair=await check.evaluate(()=>{
  const a=['old','now'].map(k=>{const t=document.getElementById(k);return t.getContext('2d').getImageData(0,0,t.width,t.height).data});
  return [a[0].some(Boolean),a[1].some(Boolean),a[0].reduce((n,v,i)=>n+(v!==a[1][i]),0)]
 });
 assert(pair[0]&&pair[1]&&pair[2]>2000);
 await check.locator('#after').click();assert.equal(await check.locator('#split').inputValue(),'0');
 await check.locator('#before').click();assert.equal(await check.locator('#split').inputValue(),'100');
 assert.deepEqual(faults,[]);console.log('DONE comparison, routes and switch',pair);await check.close()
 }finally{fs.writeFileSync(out+'/results.json',JSON.stringify(report,null,2));await browser.close()}
})().catch(e=>{console.error('TestFail',e);process.exitCode=1})
