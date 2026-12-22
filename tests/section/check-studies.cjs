const current=require('fs').existsSync('preview-v110.html')?'preview-v110.html':'index.html';
const {chromium}=require('playwright'),fs=require('node:fs'),a=require('node:assert/strict'),{pathToFileURL:url}=require('node:url');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const errors=[];fs.mkdirSync('evidence',{recursive:true});
 try{
 for(const [backend,w,h] of [['cpu',390,844],['gpu',1080,800]]){
 const p=await browser.newPage({viewport:{width:w,height:h},isMobile:w===390,hasTouch:w===390});
 p.on('pageerror',e=>{errors.push(e.message);console.log('TestFail',e.message,e.stack?.slice(0,210))});
 for(const [file,cases] of [['mounts.html',['mount-aft-links/solid','mount-load-path/half','mount-aft-links/explode']],['stator.html',['hpc-rear-casing-seats/explode','hpc-rear-casing-split/half','n1-bearing-drive/half','hpc-rear-casing-seats/half']],[current,['sm53-pressure-seal/half','lpt-frame/half','trf-strut-seat/half','booster-s4-inner-seat/explode','ogv-inner-seat/half','hpc-aft-clamp/half','lpt4-rail/half']]]){
  await p.goto(url(file).href+'?renderer='+backend+(file===current?'#mro/'+cases[0]:''));
  await p.waitForFunction(()=>typeof ready!=='undefined'&&ready&&cam);
  for(const [i,route] of cases.entries()){
   if(i)await p.evaluate(k=>location.hash='mro/'+k,route);
   await p.waitForFunction(k=>s.nav===k.split('/')[0]&&s.view===k.split('/')[1],route,{timeout:12000});
   const stats=await p.evaluate(()=>{
    paint(false);const gpu=EngineRenderer.active,ids=gpu?EngineRenderer.testIds():lastPick;
    const hits=new Set();for(let v of ids)if(v)hits.add(v>>>12);
    return [gpu,parts.length,hits.size,gpu?EngineRenderer.canvas.getContext('webgl2').getError():0,document.body.scrollWidth-innerWidth]
   });
   console.log('STUDY',route,...stats);a.equal(stats[0],backend==='gpu');a(stats[2]>1&&!stats[3]&&stats[4]<=1);
   if(backend==='gpu'&&[0,2].includes(i)){
    const name=route.replace('/','-');
    const pic=await p.locator('#scene').screenshot({path:'evidence/'+name+'.jpg',type:'jpeg',quality:88});
    const b64=pic.toString('base64');for(let j=0;j<b64.length;j+=5000)console.log('SHOT',name,j,b64.slice(j,j+5000));
   }
  }
 }
 await p.close()
 }
 a.deepEqual(errors,[]);console.log('STUDIES_OK')
 }finally{await browser.close()}
})().catch(e=>{console.error('TestFail',e);process.exitCode=1})
