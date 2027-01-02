'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs');
const urls=require('./published-digests.json');
const base='https://liujianan055-creator.github.io/Jonas/';
const hash=d=>crypto.createHash('sha256').update(d).digest('hex');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const errs=[];fs.mkdirSync('evidence',{recursive:true});
 try{
  const p=await browser.newPage({viewport:{width:1280,height:920}});
  p.on('pageerror',e=>{console.error('TestFail',e.message);errs.push(e.message)});
  for(const [file,digest] of Object.entries(urls)){
   let ok=false;
   for(let i=0;i<20;i++){
    const r=await p.request.get(base+file,{headers:{'Cache-Control':'no-cache'}});
    if(r.ok()&&hash(await r.body())===digest){ok=true;break}
    await p.waitForTimeout(9000)
   }
   assert(ok,'pending/incorrect bytes at '+file);
   console.log('PUBLIC SHA OK',file,digest.slice(0,12))
  }
  const res=await p.goto(base+'index.html');
  assert.equal(hash(await res.body()),urls['index.html']);
  await p.waitForFunction(()=>typeof ready!=='undefined'&&ready&&cam);
  assert.equal(await p.locator('.brand small').textContent(),'v1.11.1');
  const snapshot=await p.locator('#releaseSnapshot').textContent();
  assert.match(snapshot,/^快照 .+ · 20\d\d-\d\d-\d\d$/);
  // The fixed URL and the local candidate must identify the same revision.
  const local=fs.readFileSync('index.html','utf8').match(/<strong id="releaseSnapshot">([^<]+)<\/strong>/);
  assert(local,'missing release label in the candidate');
  assert.equal(snapshot,local[1]);
  const downloadNote=await (await p.request.get(base+'progress.html')).text();
  assert(downloadNote.includes('下载'+snapshot),snapshot);
  console.log('PUBLIC VERSION v1.11.1',snapshot);
  const first=await p.evaluate(()=>[parts.length,s.yaw,EngineRenderer.active,!!(lastPick||EngineRenderer.testIds()).some(Boolean)]);
  assert(first[0]===300&&first[3]);
  assert.equal(await p.evaluate(()=>limits(s).vis.filter(x=>x.id==="engineIdentificationVisual").length),1);
  assert.equal(await p.evaluate(()=>Nav.displayNodes["acc-focus-view"].ids.length),20);
  assert.equal(await p.evaluate(()=>limits(s).vis.filter(x=>x.id.startsWith("egtExterior")).length),4);
  assert.equal(await p.evaluate(()=>limits(s).vis.filter(x=>x.id=="oilClogExteriorVisual").length),1);
  assert.equal(await p.evaluate(()=>limits(s).vis.filter(x=>x.id==="n1ExteriorVisual").length),1);
  assert.equal(await p.evaluate(()=>limits(s).vis.filter(x=>x.id==="fftExteriorVisual").length),1);
  assert.equal(await p.evaluate(()=>limits(s).vis.filter(x=>x.id==="hmuExteriorVisual").length),1);
  assert.equal(await p.evaluate(()=>limits(s).vis.filter(x=>x.id==="alternatorExteriorVisual").length),1);
  assert.equal(await p.evaluate(()=>limits(s).vis.filter(x=>x.id==="n2ExteriorVisual").length),1);
  assert.equal(await p.evaluate(()=>limits(s).vis.filter(x=>WholeElectricalVisual.all.includes(x.id)).length),14);
  assert.equal(await p.evaluate(()=>limits(s).vis.filter(x=>MountLoadStudy.allIds.includes(x.id)).length),11);
  assert.equal(await p.evaluate(()=>limits(s).vis.filter(x=>x.id==="hptaccUpper"||x.id==="hptaccLower").length),2);
  assert.equal(await p.evaluate(()=>limits(s).vis.some(x=>x.id==="hptacc")),false);
  assert.equal(await p.evaluate(()=>limits(s).vis.filter(x=>x.id.startsWith("lptacc")).length),12);
  const b=await p.locator('#model').boundingBox();
  await p.mouse.move(b.x+b.width*.43,b.y+b.height*.5);await p.mouse.down();await p.mouse.move(b.x+b.width*.6,b.y+b.height*.5,{steps:9});await p.mouse.up();
  await p.waitForFunction(y=>Math.abs(s.yaw-y)>.03,first[1]);
  const slots=await p.evaluate(()=>{
   s=state={...defaultState(),view:'cross',yaw:-Math.PI/2,el:0,plane:.361};paint(false);
   return new Set(Array.from(lastPick||EngineRenderer.testIds()).filter(i=>i>>>12===byId.fanrow.index).map(i=>i&4095)).size
  });
  assert.equal(slots,24);console.log('PUBLIC ENGINE',first,slots);
  await p.screenshot({path:'evidence/online.png'});
  await p.goto(base+'index.html?renderer=wasm');await require('./acc-installed.cjs')(p,false);
  await require('./front-oil.cjs')(p,base+'index.html');
  await require('./vsv-installed.cjs')(p,base+'index.html');
  // Restore a single clocked line from a cold navigation and a normal refresh.
  const drain='#mro/front-lines/frontDrain/part/solid';
  await p.goto(base+'index.html'+drain);
  for(let i=0;i<2;i++){
   if(i)await p.reload();
   await p.waitForFunction(()=>typeof ready!=='undefined'&&ready&&cam&&s.nav==='front-lines'&&s.scope==='part'&&s.part?.id==='frontDrain'&&s.view==='solid');
   assert.equal(new URL(p.url()).hash,drain);
   assert.equal(await p.locator('#releaseSnapshot').textContent(),snapshot);
  }
  console.log('PUBLIC FRONT LINE REFRESH PASS',drain);
  await p.goto(base+'compare.html#all/oblique');await p.waitForFunction(()=>document.getElementById('progress').hidden);
  assert.equal(await p.locator('#viewpoint').inputValue(),'oblique');await p.locator('#after').click();assert.equal(await p.locator('#split').inputValue(),'0');
  const delta=await p.evaluate(()=>{
   let [a,b]=['old','now'].map(k=>{let c=document.getElementById(k);return c.getContext('2d').getImageData(0,0,c.width,c.height).data});
   return a.reduce((n,v,i)=>n+(v!==b[i]),0)
  });
  assert(delta>1000);console.log('PUBLIC COMPARE',delta);
  await p.setViewportSize({width:390,height:844});
  await require('./vsv-installed.cjs')(p,base+'index.html');
  for(const [f,n] of [['mounts.html','mount-aft-link-groups'],['mounts.html#mro/mount-aft-links/solid','mount-aft-links'],['stator.html','hpc-rear-casing-seats'],['stator.html#mro/n1-bearing-drive/half','n1-bearing-drive']]){
   await p.goto(base+f);
   await p.waitForFunction(()=>typeof ready!=='undefined'&&ready&&cam&&(EngineRenderer.active?EngineRenderer.testIds():lastPick)?.some(Boolean));
   assert.equal(await p.evaluate(()=>s.nav),n,'Unexpected study for '+f);
   console.log('PUBLIC STUDY',n)
  }
  await p.goto(base+'progress.html');
  for(const width of [390,1280]){
   await p.setViewportSize({width,height:844});
   await p.waitForFunction(()=>document.images.length===10&&Array.from(document.images).every(m=>m.complete&&m.naturalWidth>100));
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   for(const [title,route] of [['纵剖','cut'],['风扇横剖','cross'],['涡轮横剖','hotcut'],['局部剖','oblique']]){
    await p.getByRole('button',{name:title,exact:true}).click();
    assert.equal(await p.locator('#compare').getAttribute('href'),'compare.html#all/'+route);
    assert.equal(await p.locator('.view:not([hidden]) img').count(),2)
   }
   console.log('PUBLIC PROGRESS',width,await p.locator('img').count());
   await p.screenshot({path:'evidence/progress-'+width+'.png',fullPage:true})
  }
  for(const file of ['CFM56-7B-v1.11.1-complete.html','CFM56-7B-Atlas.html','CFM56-7B-v1.11.1-offline.zip']){
   const link=p.locator('.downloads a[href="'+file+'"]');
   const [d]=await Promise.all([p.waitForEvent('download'),link.click()]);
   assert.equal(hash(fs.readFileSync(await d.path())),urls[file]);
   console.log('PUBLIC DOWNLOAD',file);
  }
  for(const [group,n] of [['front-static',10],['rear-static',6]]){
   await p.goto(base+'index.html?v=1.11.1#mro/hpc/solid/display-hpc-view/hpc-level-300/hpc-group-'+group+'/context');
   await p.waitForFunction(key=>typeof ready!=='undefined'&&ready&&cam&&s.hpcAssemblyKey===key&&s.hpcHierarchyLevel===300&&s.presentationContext,group);
   assert.equal(await p.locator('.stator-list [data-eye]').count(),n);
   console.log('PUBLIC HPC',group,n);
  }
  assert.deepEqual(errs,[]);console.log('PUBLIC VERIFIED')
 }finally{await browser.close()}
})().catch(e=>{console.error('TestFail',e);process.exitCode=1})
