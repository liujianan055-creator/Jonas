'use strict';
const assert=require('node:assert/strict');
const newParts=['accHighValve','accHighFeed4','accHighFeed9','accHighDuct','accLowValve','accLowDuct'];
module.exports=async function checkACC(p,mobile){
 const settle=async()=>{
  await p.waitForFunction(()=>typeof ready!=='undefined'&&ready&&cam&&(EngineRenderer.active||lastPick)&&!drag&&!fastMode&&!queued&&!timer);
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 };
 const tap=async sel=>{const b=p.locator(sel).first();if(mobile)await b.tap();else await b.click();await settle()};
 const read=()=>p.evaluate(()=>{
  const ids=EngineRenderer.active?EngineRenderer.testIds():lastPick, counts=new Map();
  for(let i=0;i<ids.length;i++){const v=ids[i]>>>12;if(v)counts.set(v,(counts.get(v)||0)+1)}
  const rows=Nav.displayNodes['acc-focus-view'].ids;
  return {pixels:Object.fromEntries(rows.map(id=>[id,counts.get(byId[id].index)||0])),
    focus:presentationFocus(s)?.ids.size,selected:viewportPick?.p?.id||null,hidden:[...s.hidden],
    pose:[s.yaw,s.el,s.zoom,s.panX,s.panY],context:s.presentationContext};
 });
 await settle();await p.waitForLoadState('networkidle');
 // Verify installed parts before using any special view or changing the camera.
 const installed=await p.evaluate(()=>{
  const ids=EngineRenderer.active?EngineRenderer.testIds():lastPick;
  return ['accHighValve','accLowValve'].map(id=>{
   const obj=byId[id];let n=0;
   for(const i of ids)if((i>>>12)===obj.index)n++;
   return [id,n,obj.items.filter(b=>b.accHousing&&b.low?.t.length&&b.g.t.length).length,s.view]
  })
 });
 for(const [id,n,meshes,view] of installed)assert(n>0&&meshes>=16&&view==='solid',JSON.stringify([id,n,meshes,view]));
 assert.notEqual(installed[0][2],installed[1][2]);
 console.log('ACC_HOUSINGS_ON_ENTRY_PASS',JSON.stringify(installed));
 const entry='#moduleList [data-display="acc-focus-view"]';
 assert.equal(await p.locator(entry).count(),1);
 assert.equal(await p.locator('#moduleList .tile').nth(1).getAttribute('data-display'),'acc-focus-view');
 await tap('#views [data-view=solid]');await tap(entry);
 const hash=new URL(p.url()).hash;
 assert.equal(hash,'#mro/whole-acc-focus/solid/display-acc-focus-view/context');
 await p.waitForLoadState('networkidle');await p.waitForTimeout(600);
 await p.reload();await settle();
 const base=await read();
 assert(base.context&&base.focus===20,JSON.stringify(base));
 assert(Object.keys(base.pixels).length===20&&Object.values(base.pixels).every(n=>n>0),JSON.stringify(base));
 for(const id of newParts){
  const xy=await p.evaluate(id=>{
   const r=canvas.getBoundingClientRect(),g=EngineRenderer.active,surf=g?EngineRenderer.canvas:canvas;
   const ids=g?EngineRenderer.testIds():lastPick,W=surf.width,H=surf.height,idx=byId[id].index;
   const margin=Math.max(1,Math.round(W/r.width));
   for(const m of [margin*2,margin,0]){
    for(let i=m*W;i<ids.length-m*W;i++){
     if((ids[i]>>>12)!==idx||[i-m,i+m,i-m*W,i+m*W].some(j=>(ids[j]>>>12)!==idx))continue;
     const x=Math.round(r.left+(i%W+.5)*r.width/W),y=Math.round(r.top+(Math.floor(i/W)+.5)*r.height/H);
     if(document.elementFromPoint(x,y)===canvas&&lookup(x-r.left,y-r.top)[0]?.id===id)return {x,y};
    }
   }
   return null;
  },id);
  assert(xy,'No pointer target for '+id);
  if(mobile)await p.touchscreen.tap(xy.x,xy.y);else await p.mouse.click(xy.x,xy.y);
  await settle();const picked=await read();
  assert.equal(picked.selected,id);assert.equal(picked.focus,1);assert.deepEqual(picked.pose,base.pose);
  await tap('[data-pickaction=hide]');const hidden=await read();
  assert(hidden.hidden.includes(id)&&hidden.pixels[id]===0,id);
  await tap('[data-pickaction=hide]');const restored=await read();
  assert(!restored.hidden.includes(id)&&restored.pixels[id]>0,id);
  await tap('[data-pickaction=clear]');const reset=await read();
  assert.equal(reset.focus,20);assert.deepEqual(reset.pose,base.pose);assert.deepEqual(reset.pixels,base.pixels);
  console.log('ACC_PICK_HIDE_RESTORE',id,reset.pixels[id]);
 }
 console.log('ACC_IN_ENGINE_PASS',hash,mobile?'touch':'mouse');
};
