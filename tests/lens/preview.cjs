// Run against the release pair with the camera, canvas size and pose locked.
const {chromium}=require('playwright'),fs=require('node:fs'),a=require('node:assert/strict'),{pathToFileURL:url}=require('node:url');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const errors=[];fs.mkdirSync('evidence',{recursive:true});
 async function snap(p,tag){
  const pic=await p.locator('#scene').screenshot({path:'evidence/'+tag+'.jpg',type:'jpeg',quality:85});
  const text=pic.toString('base64');
  for(let i=0;i<text.length;i+=5000)console.log('SHOT',tag,i,text.slice(i,i+5000));
 }
 try{
 const p=await browser.newPage({viewport:{width:1040,height:768}});
 p.on('pageerror',e=>{errors.push(e.message);console.log('TestFail',e.message,e.stack?.slice(0,200))});
 for(const [tag,file,backend] of [['old','index.html','cpu'],['new','preview-v111.html','cpu'],['gl','preview-v111.html','gpu']]){
  await p.goto(url(file).href+'?renderer='+backend);
  await p.waitForFunction(()=>typeof ready!=='undefined'&&ready&&cam);
  for(const [name,view,plane,yaw,el,zoom] of [['main','partial',2.54,-.57,.208,1],['fan','cross',.361,-Math.PI/2,0,1.12],['hot','cross',2.548,-Math.PI/2,0,1.7],['aft','cross',3.337,-Math.PI/2,0,1.4],['half','half',2.54,0,0,1.1]]){
   const result=await p.evaluate(({view,plane,yaw,el,zoom})=>{
    running=false;s=state={...defaultState(),labels:false,view,plane,yaw,el,zoom};
    paint(false);let gpu=EngineRenderer.active;
    const pixels=gpu?EngineRenderer.testIds():lastPick;
    const ids=new Set(),slots=new Set();let cnt=0;
    for(let i of pixels)if(i){cnt++;ids.add(i>>>12);slots.add(i)}
    return [gpu,cnt,ids.size,slots.size,parts.length,gpu?EngineRenderer.canvas.getContext('webgl2').getError():0]
   },{view,plane,yaw,el,zoom});
   console.log('SCREEN',tag,name,...result);a.equal(result[0],backend==='gpu');a(result[1]>10000&&result[2]>2&&result[3]>10&&!result[5]);
   if((tag!=='gl'&&['main','fan','hot','half'].includes(name))||(tag==='gl'&&name==='main'))await snap(p,tag+'-'+name)
  }
 }
 for(const pose of ['cross','hotcut','strutcut','oblique','cut']){
  await p.goto(url('compare.html').href+'#all/'+pose);
  if(await p.locator('#viewpoint').inputValue()!==pose)await p.locator('#viewpoint').selectOption(pose);
  await p.waitForFunction(()=>document.getElementById('progress').hidden);
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  let diff=await p.evaluate(()=>{
   const [a,b]=['old','now'].map(k=>{let c=document.getElementById(k);return c.getContext('2d').getImageData(0,0,c.width,c.height).data});
   let d=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])d++;return d
  });
  console.log('PAIR',pose,diff);if(['oblique','cut'].includes(pose))a(diff>500)
 }
 a.deepEqual(errors,[]);console.log('PREVIEW_OK')
 }finally{await browser.close()}
})().catch(e=>{console.error('TestFail',e);process.exitCode=1})
