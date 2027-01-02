'use strict';
const assert=require('node:assert/strict');
// Follow the rendered links. Check the installed scene, label overlay,
// persistent side, isolated pick ID and return from the opposite side.
module.exports=async function vsv(p,url){
 const hash=(side,world=true)=>'#mro/hpc-vsv-actuator-'+side+(world?'/vsv/all/solid':'/solid');
 const view=async (h,scope)=>{
  await p.waitForFunction(({h,scope})=>typeof ready!=='undefined'&&ready&&cam&&lastPick?.some(Boolean)&&
   !drag&&!fastMode&&!queued&&!timer&&location.hash===h&&s.scope===scope&&s.view==='solid',{h,scope});
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 };
 const link=async h=>{await p.locator('#panel a[href="'+h+'"]').first().click()};
 const settle=async()=>{await p.waitForLoadState('networkidle');await p.waitForTimeout(800)};
 const check=async side=>{
  await view(hash(side),'all');
  const r=await p.evaluate(()=>{
   const hits=new Set();let count=0;
   for(const q of lastPick)if(q){hits.add(q>>>12);if((q>>>12)===byId.vsv.index)count++}
   const labels=[...document.querySelectorAll('#leaders .call')].map(n=>n.textContent);
   return {n:hits.size,count,labels,slot:s.slot,side:vsvInstalledSide(s),zoom:s.zoom,
    hidden:s.hidden.size,arm:WholeVSVVisual.arm.n,part:s.part?.id,scope:s.scope,hash:location.hash}
  });
  console.log('VSV_INSTALLED_FRAME',JSON.stringify(r));
  assert.equal(r.arm,2);assert.equal(r.part,'vsv');assert.equal(r.hidden,0);
  assert.equal(r.side,side==='left'?1:-1);assert.equal(r.zoom,1);assert(r.n>2&&r.count>500);
  assert.deepEqual(r.labels.sort(),['主杆','作动器','摇臂'].sort());
 };
 const pair='#mro/hpc-vsv-actuators/solid';
 await p.goto(url+'?renderer=cpu&layers=0&bands=0'+pair);
 await view(pair,'nav');
 await link(hash('left'));await check('left');
 await link(hash('right'));await check('right');
 await settle();await p.reload();await check('right');
 await link(hash('right',false));await view(hash('right',false),'nav');
 const picked=await p.evaluate(()=>[...new Set(Array.from(lastPick).filter(x=>x).map(x=>x&4095))]);
 assert.deepEqual(picked,[10]);
 await link(hash('left'));await check('left');
 await settle();console.log('VSV_INSTALLED_PASS');
};
