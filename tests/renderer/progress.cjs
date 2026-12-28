'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto'),{pathToFileURL}=require('node:url');
const digests=require('./published-digests.json');
const sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
(async()=>{
 for(const [path,digest] of Object.entries(digests))assert.equal(sha(fs.readFileSync(path)),digest,path);
 const browser=await chromium.launch({headless:true});
 try {
  const p=await browser.newPage({viewport:{width:1280,height:860},offline:true}),errors=[],net=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('request',req=>{if(/^https?:/.test(req.url()))net.push(req.url())});
  const file=pathToFileURL('progress.html').href;
  await p.goto(file);
  for(const width of [320,360,390,768,844,1280]){
   await p.setViewportSize({width,height:width===844?390:844});
   await p.waitForFunction(()=>document.images.length===10&&[...document.images].every(i=>i.complete&&i.naturalWidth>100));
   assert.equal(await p.evaluate(()=>Math.max(0,document.documentElement.scrollWidth-innerWidth)),0,'Overflow at '+width);
   for(const [title,route] of [['纵剖','cut'],['风扇横剖','cross'],['涡轮横剖','hotcut'],['局部剖','oblique']]){
    await p.getByRole('button',{name:title,exact:true}).click();
    assert.equal(await p.locator('#compare').getAttribute('href'),'compare.html#all/'+route);
    assert.equal(await p.locator('.view:not([hidden]) img').count(),2)
   }
   await p.locator('.view:not([hidden]) .pair').scrollIntoViewIfNeeded();
   const box=await p.locator('.view:not([hidden]) .pair').boundingBox();
   await p.mouse.click(box.x+box.width*.72,box.y+box.height*.5);
   assert(Math.abs(Number(await p.locator('input').inputValue())-72)<2);
   const download=p.locator('a[download]').first();
   assert.equal(await download.getAttribute('href'),'CFM56-7B-v1.11.1-complete.html');
   console.log('PROGRESS_PASS',width)
  }
  for(const [group,n] of [['front-static',10],['rear-static',6]]){
   await p.goto(file);await p.locator('.focus-links a[href*="'+group+'"]').click();
   await p.waitForFunction(key=>typeof ready!=='undefined'&&ready&&cam&&s.hpcAssemblyKey===key&&s.hpcHierarchyLevel===300&&!s.presentationContext,group);
   assert.equal(await p.locator('.stator-list [data-eye]').count(),n);
   console.log('ASSEMBLY',group,n);
  }
  for(const [nav,display,family,group] of [["fan","fan-view","fan","fan-shaft"],["hpt-rotor","d-hpt-rotor","sm52","sm52-row"],["lr-4","d-lr-4","sm54s4","sm54s4-nozzle"],["lpt-frame","trf-view","trf","trf-structure"]]){
   await p.goto(file);
   await p.locator('.other-views a[data-jump="'+group+'"]').click();
   await p.waitForFunction(()=>typeof ready!=='undefined'&&ready&&cam);
   const details=await p.evaluate(()=>[s.nav,s.displayKey,s.hierarchyFamily,s.hpcAssemblyKey,s.hpcHierarchyLevel,!!s.presentationContext,
    [...(EngineRenderer.active?EngineRenderer.testIds():lastPick)].some(Boolean),document.documentElement.scrollWidth-innerWidth]);
   console.log('ASSEMBLY_LINK',group,JSON.stringify(details));assert.deepEqual(details,[nav,display,family,group,300,false,true,0]);
  }
  for(const [name,key] of [['fan','fan-view'],['booster','booster-view']]){
   await p.goto(file);await p.locator('[data-jump="'+name+'"]').click();
   await p.waitForFunction(key=>typeof ready!=='undefined'&&ready&&cam&&s.displayKey===key&&!s.presentationContext,key);
  }
  await p.goto(file);
  const studyKeys=await p.locator('[data-study-route]').evaluateAll(els=>els.map(e=>e.dataset.studyRoute));
  assert.equal(studyKeys.length,10);
  for(const key of studyKeys){
   await p.goto(file);await p.locator('[data-study-route="'+key+'"]').click();
   await p.waitForFunction(key=>typeof ready!=='undefined'&&ready&&cam&&s.nav===key,key);
  }
  assert.deepEqual(net,[]);assert.deepEqual(errors,[]);console.log('OFFLINE_PROGRESS_PASS',Object.keys(digests).length)
  // The links live on the website. A local file: document has an opaque
  // origin and Chromium may navigate to adjacent HTML instead of downloading.
  // Exercise the actual same-origin links on an allowlisted test listener.
  const served=['progress.html','CFM56-7B-v1.11.1-complete.html','CFM56-7B-Atlas.html','CFM56-7B-v1.11.1-offline.zip'];
  const server=require('node:http').createServer((req,res)=>{
   const name=req.url.slice(1);
   if(!served.includes(name)){res.writeHead(404);res.end();return}
   const raw=fs.readFileSync(name);
   res.writeHead(200,{'Content-Type':name.endsWith('zip')?'application/zip':'text/html; charset=utf-8','Content-Length':raw.length});res.end(raw)
  });
  try{
   await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
   const host=await browser.newPage({acceptDownloads:true});
   await host.goto('http://127.0.0.1:'+server.address().port+'/progress.html');
   for(const key of served.slice(1)){
    const link=host.locator('.downloads a[href="'+key+'"]');
    const [download]=await Promise.all([host.waitForEvent('download'),link.click()]);
    assert.equal(sha(fs.readFileSync(await download.path())),digests[key]);
    console.log('DOWNLOAD_OK',key,download.suggestedFilename());
   }
   await host.close()
  }finally{server.close()}
 } finally {await browser.close()}
 if(process.env.GITHUB_REF_NAME==='candidate/engine-single-v1111'){
  for(const FORMAT of ['desktop','phone'])require('node:child_process').execFileSync(process.execPath,[require('node:path').join(__dirname,'controls.cjs'),'index.html'],{stdio:'inherit',env:{...process.env,FORMAT}});
 }
})().catch(e=>{console.error(e);process.exitCode=1})
