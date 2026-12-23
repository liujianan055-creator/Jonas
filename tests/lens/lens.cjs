// Camera-only GL replay against a fresh dispatch of the exact same pose.
'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),a=require('node:assert/strict'),{pathToFileURL:url}=require('node:url');
const current=fs.existsSync('preview-v111.html')?'preview-v111.html':'index.html';
(async()=>{
 const b=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const errors=[];
 try{
 for(const [backend,w,h] of [['gpu',1152,810],['cpu',390,844]]){
  const p=await b.newPage({viewport:{width:w,height:h},isMobile:w<400,hasTouch:w<400});
  p.on('pageerror',e=>{errors.push(e.message);console.log('TestFail',e.message,e.stack?.slice(0,220))});
  await p.goto(url(current).href+'?renderer='+backend+'&lens=section');
  await p.waitForFunction(()=>typeof ready!=='undefined'&&ready&&cam);
  const info=await p.evaluate(()=>[!!cam.lens,!!s.fanCut,s.perspective,EngineRenderer.active,document.body.scrollWidth-innerWidth]);
  console.log('OPEN',backend,info);a.deepEqual(info,[true,true,true,backend==='gpu',0]);
  for(const proj of ['flat','depth']){
   await p.locator('#camera').click();
   await p.locator('[data-projection="'+proj+'"]').click();
   await p.waitForFunction(d=>!!cam.lens===d,proj==='depth');
  }
  await p.evaluate(()=>{s.labels=false;update();paint(false)});
  if(backend==='gpu'){
   const results=await p.evaluate(()=>{
    const w=882,h=484,R=EngineRenderer,gl=R.canvas.getContext('webgl2');
    function read(){
     const rgba=new Uint8Array(w*h*4);
     gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
     return {rgba,ids:R.testIds(),info:R.info}
    }
    function submit(data,q=0){
     const st={...defaultState(),perspective:true,fanCut:true,labels:false,...data};
     const c=cameraFor(st,w,h);
     if(!R.paint(st,w,h,q,c,null))throw Error(JSON.stringify(R.info));
     return read()
    }
    function compare(data,q){
     globalThis.__cfmReplay=true;
     const cold=submit({...data,yaw:1.01},q),warm=submit(data,q);
     globalThis.__cfmReplay=false;
     const fresh=submit(data,q);
     let rgb=0,pick=0,n=0;for(let i=0;i<w*h;i++){
      if(warm.ids[i]!==fresh.ids[i])pick++;if(warm.ids[i])n++;
      for(let j=4*i;j<4*i+4;j++)if(warm.rgba[j]!==fresh.rgba[j]){rgb++;break}
     }
     return [warm.info.replay,warm.info.uploads,fresh.info.uploads,fresh.info.bytes,rgb,pick,n,warm.info.draws,gl.getError()]
    }
    const data=[compare({yaw:-.41},0),compare({yaw:-.64,el:.3},1),compare({yaw:1.1,perspective:false,fanCut:false},0)];
    globalThis.__cfmReplay=true;
    const invalid=[{},{yaw:-.91},{fanCut:false},{ph1:.44},{perspective:false},{view:'solid'},{view:'half'},{}].map(x=>submit(x).info.replay);
    return {data,invalid}
   });
   console.log('REPLAY',JSON.stringify(results));
   for(const [ok,warm,cold,bytes,rgb,pick,covered,draws,error] of results.data){
    a(ok&&warm===0&&cold>0&&bytes>0&&!rgb&&!pick&&covered>10000&&draws>500&&!error)
   }
   a.deepEqual(results.invalid,[false,true,false,false,false,false,false,false]);
  }
  await p.evaluate(()=>{s.labels=false;paint(false)});
  const pic=await p.locator('#scene').screenshot({type:'jpeg',quality:89});
  const text=pic.toString('base64');
  for(let i=0;i<text.length;i+=5000)console.log('SHOT','depth-'+backend,i,text.slice(i,i+5000));
  await p.close();
 }
 a.deepEqual(errors,[]);console.log('LENS_OK');
 }finally{await b.close()}
})().catch(e=>{console.error('TestFail',e);process.exitCode=1})
