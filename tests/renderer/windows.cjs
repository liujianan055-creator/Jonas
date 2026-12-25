'use strict';
const { chromium } = require('playwright');
const assert = require('node:assert/strict'), fs = require('node:fs'), crypto = require('node:crypto');
const path = require('node:path'), { pathToFileURL } = require('node:url');
const digests = require('./published-digests.json');
const root = path.resolve('发动机 离线测试');
const hash = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
(async()=>{
 const app = process.env.CHROMIUM_EXECUTABLE;
 assert.equal(process.platform,'win32');
 const browser = await chromium.launch({executablePath:app,headless:true});
 try{
  console.log('NATIVE_BROWSER',process.env.ENGINE_BROWSER,browser.version(),require('node:os').release());
  // The HTTP download contains the committed bytes. Git on Windows may expand LF to CRLF on checkout.
  const raw=require('node:child_process').execFileSync('git',['show','HEAD:CFM56-7B-Atlas.html'],{maxBuffer:8*1024*1024});
  fs.writeFileSync(path.join(root,'整机 v1.11.1.html'),raw);
  assert.equal(hash('CFM56-7B-v1.11.1-offline.zip'),digests['CFM56-7B-v1.11.1-offline.zip']);
  const errors=[],requests=[];
  for (const [doc,key] of [['整机 v1.11.1.html','index.html'],['整套/index.html','index.html'],['整套/mounts.html','mounts.html'],['整套/stator.html','stator.html'],['整套/acc-study.html','acc-study.html'],['整套/electrical.html','electrical.html'],['整套/compare.html','compare.html']]){
   const loc=path.join(root,doc);
   assert.equal(hash(loc),digests[key]);
   const ctx=await browser.newContext({offline:true,viewport:{width:1366,height:900}});
   const p=await ctx.newPage();
   p.on('request',r=>{if(/^https?:/i.test(r.url()))requests.push(r.url())});
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(pathToFileURL(loc).href);
   assert.equal(await p.evaluate(()=>navigator.onLine),false);
   if(key==='compare.html'){
    await p.waitForFunction(()=>document.getElementById('progress').hidden,null,{timeout:60000});
    await p.locator('#after').click();
    assert.equal(await p.locator('#split').inputValue(),'0');
   }else{
    await p.waitForFunction(()=>typeof ready!=='undefined'&&ready&&cam&&(EngineRenderer.active?EngineRenderer.testIds():lastPick)?.some(Boolean),null,{timeout:60000});
    const yaw=await p.evaluate(()=>s.yaw);
    const rect=await p.locator('#model').boundingBox();
    const x=rect.x+rect.width*.48, y=rect.y+rect.height*.46;
    await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+70,y+12,{steps:5});await p.mouse.up();
    await p.waitForFunction(prev=>!drag&&Math.abs(s.yaw-prev)>.01,yaw);
    console.log('WIN_VIEW',doc,await p.evaluate(()=>[s.nav,EngineRenderer.active,canvas.width,canvas.height]));
   }
   assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
   console.log('WIN_OFFLINE',doc,'default mode, no requests, original digest');
   await ctx.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});