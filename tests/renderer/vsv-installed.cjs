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
 const lever=(side,key)=>hash(side)+'/lever-'+key;
 async function inspect(side,key){
  const route=lever(side,key);
  await view(route,'all');
  const v=await p.evaluate(()=>{
   const t=vsvLeverTarget(s),w=canvas.width,h=canvas.height;
   const a=[...document.querySelectorAll('#leaders .call')];
   const tab=document.querySelector('#panel .vsvStages a[aria-current]');
   const tabs=[...document.querySelectorAll('#panel .vsvStages a')];
   const pts=[t.center,t.rim].map(xyz=>cam.project(...xyz));
   const pixels=pts.map(([x,y])=>lastPick[Math.floor(x*w/cam.w)+Math.floor(y*h/cam.h)*w]>>>12);
   return {key:t.key,side:t.side,labels:a.map(v=>v.textContent),active:tab?.textContent,
    ids:pixels.every(q=>q===byId.vsv.index),tools:tabs.length,hidden:s.hidden.size,
    state:[s.part.id,s.view,s.scope],zoom:s.zoom,clear:new Set(lastPick.filter(Boolean).map(q=>q>>>12)).size};
  });
  console.log('LEVER_FRAME',side,key,JSON.stringify(v));
  assert.equal(v.key,key);assert.equal(v.side,side==='left'?1:-1);
  assert.equal(v.tools,4);assert.equal(v.active,key.toUpperCase());
  assert.deepEqual(v.labels.sort(),[key.toUpperCase()+' 拨臂','作动环','枢轴端'].sort());
  assert.equal(v.hidden,0);assert.equal(v.zoom,1);assert(v.ids&&v.clear>1);
  assert.deepEqual(v.state,['vsv','solid','all']);
 }
 for(const k of ['igv','s1','s2','s3']){
  await link(lever('right',k));await inspect('right',k)
 }
 await settle();await p.reload();await inspect('right','s3');
 await link(lever('left','s3'));await inspect('left','s3');
 await link(hash('left'));await check('left');
 await link(hash('right'));await check('right');
 console.log('VSV_LEVERS_PASS');
 await settle();await p.reload();await check('right');
 await link(hash('right',false));await view(hash('right',false),'nav');
 const picked=await p.evaluate(()=>[...new Set(Array.from(lastPick).filter(x=>x).map(x=>x&4095))]);
 assert.deepEqual(picked,[10]);
 await link(hash('left'));await check('left');
 await settle();console.log('VSV_INSTALLED_PASS');
};
