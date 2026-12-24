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
   assert.equal(await download.getAttribute('href'),'CFM56-7B-Atlas.html');
   console.log('PROGRESS_PASS',width)
  }
  const [download]=await Promise.all([p.waitForEvent('download'),p.locator('.downloads a').first().click()]);
  assert.equal(sha(fs.readFileSync(await download.path())),digests['index.html']);
  for(const [group,n] of [['front-static',10],['rear-static',6]]){
   await p.goto(file);await p.locator('.focus-links a[href*="'+group+'"]').click();
   await p.waitForFunction(key=>typeof ready!=='undefined'&&ready&&cam&&s.hpcAssemblyKey===key&&s.hpcHierarchyLevel===300&&s.presentationContext,group);
   assert.equal(await p.locator('.stator-list [data-eye]').count(),n);
   console.log('ASSEMBLY',group,n);
  }
  assert.deepEqual(net,[]);assert.deepEqual(errors,[]);console.log('OFFLINE_PROGRESS_PASS',Object.keys(digests).length)
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
