'use strict';
// Release verification for the existing public GitHub Pages project only.
// Run from the checkout that carries the intended release digests.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs');
const base='https://liujianan055-creator.github.io/Jonas/';
const expected=JSON.parse(fs.readFileSync('tests/renderer/published-digests.json'));
(async()=>{
 const browser=await chromium.launch({headless:true});
 try {
  const p=await browser.newPage({viewport:{width:1280,height:920}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  for(const file of ['index.html','compare.html','progress.html','c01-reference.html']){
    let server;const url=base+file;
    const res=await p.request.get(url,{headers:{'Cache-Control':'no-cache'},timeout:30000});
    assert.equal(res.status(),200,url);
    server=crypto.createHash('sha256').update(await res.body()).digest('hex');
    console.log('PUBLIC',file,res.status(),server,server===expected[file]);assert.equal(server,expected[file],file)
  }
  const main=await p.goto(base+'index.html');assert.equal(main.status(),200);
  await p.waitForFunction(()=>typeof ready!=='undefined'&&ready&&cam);
  assert((await p.locator('body').innerText()).includes('v1.8'));
  const angle=await p.evaluate(()=>s.yaw);
  const r=await p.locator('#model').boundingBox(),x=r.x+r.width*.41,y=r.y+r.height*.49;
  await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+90,y,{steps:7});await p.mouse.up();
  await p.waitForFunction(v=>!drag&&Math.abs(s.yaw-v)>.1,angle);
  console.log('PUBLIC main rotation',await p.evaluate(()=>[s.view,s.yaw,parts.length,canvas.dataset.renderer]));
  await p.goto(base+'compare.html#all/cut');
  await p.waitForFunction(()=>document.getElementById('progress').hidden);
  await p.locator('#after').click();assert.equal(await p.locator('#split').inputValue(),'0');
  await p.locator('#before').click();assert.equal(await p.locator('#split').inputValue(),'100');
  await p.goto(base+'progress.html');
  await p.locator('[data-id=old]').click();
  await p.waitForFunction(()=>document.getElementById('pold').naturalWidth===1280&&!document.getElementById('pold').hidden);
  await p.locator('[data-id=cpu]').click();
  await p.waitForFunction(()=>document.getElementById('pcpu').naturalWidth===1280&&!document.getElementById('pcpu').hidden);
  await p.locator('[data-id=gpu]').click();
  await p.waitForFunction(()=>document.getElementById('pgpu').naturalWidth===1280&&!document.getElementById('pgpu').hidden);
  await p.locator('.primary').click();await p.waitForFunction(()=>typeof ready!=='undefined'&&ready&&cam);
  assert.equal(p.url(),base+'index.html'); assert.deepEqual(errors,[]);
  console.log('PUBLIC comparison, all three captures and fixed model link passed')
 }finally{await browser.close()}
})().catch(e=>{console.error('TestFail',e);process.exitCode=1})
