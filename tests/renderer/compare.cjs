// Run against the exact two standalone documents. Same Chromium, no external resources.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('assert/strict'),{pathToFileURL}=require('url');
const out='evidence';fs.mkdirSync(out,{recursive:true});
const url=name=>pathToFileURL(path.resolve(name)).href;
const devices=[['desktop',1280,920,1],['phone',390,844,3],['tablet',1024,1366,2],['large',1920,1080,1]];
const report=[];
const baseline=fs.existsSync('c01-reference.html')?'c01-reference.html':'index.html';
const pageFile=fs.existsSync('preview-v18.html')?'preview-v18.html':'index.html';
const median=vs=>Number([...vs].sort((a,b)=>a-b)[Math.floor(vs.length/2)].toFixed(2));
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try{
 for(const [device,width,height,dpr] of devices){
  for(const backend of ['old','cpu','gpu']){
   const errors=[];
   const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr,isMobile:['tablet','phone'].includes(device),hasTouch:['tablet','phone'].includes(device)});
   page.on('pageerror',e=>{errors.push(e.message);console.log('TestFail',e.message,e.stack?.slice(0,300))});
   page.on('console',m=>{if(m.type()==='error')console.log('TestFail',m.text().slice(0,350))});
   const gpu=backend==='gpu';
   await page.goto(url(backend==='old'?baseline:pageFile)+'?renderer='+backend);
   await page.waitForFunction(()=>typeof ready!=='undefined'&&ready&&typeof cam!=='undefined'&&cam,{},{timeout:30000});
   const start=await page.evaluate(()=>({ms:Math.round(performance.now()),n:parts.length,info:typeof EngineRenderer!=='undefined'?EngineRenderer.info:null,css:[scene.clientWidth,scene.clientHeight]}));
   console.log('START',device,backend,JSON.stringify(start));assert.equal(start.n,249);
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
   if(device==='desktop'&&backend!=='cpu'){
    for(const view of ['solid','partial','half']){
     await page.evaluate(view=>{s=state={...defaultState(),view,labels:false};paint(false)},view);
     const pic=await page.locator('#scene').screenshot({path:out+'/'+backend+'-'+view+'.jpg',type:'jpeg',quality:90});
     if(view==='partial')console.log('PIC_'+backend+' '+pic.toString('base64'))
    }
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
 }finally{fs.writeFileSync(out+'/results.json',JSON.stringify(report,null,2));await browser.close()}
})().catch(e=>{console.error('TestFail',e);process.exitCode=1})
