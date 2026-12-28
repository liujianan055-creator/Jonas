'use strict';
require('node:fs').mkdirSync('evidence',{recursive:true});
const {chromium}=require('playwright'),a=require('node:assert/strict'),path=require('path');
const html=path.resolve('index.html');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||chromium.executablePath(),headless:true,args:['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const [name,w,h,mobile,renderer] of [['desktop',1363,936,false,'wasm'],['phone',390,844,true,'wasm'],['gpu',980,700,false,'gpu']]){
  const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:mobile?2:1,isMobile:mobile,hasTouch:mobile,offline:true});
  const p=await ctx.newPage(),errors=[],requests=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())});
  const click=async sel=>{await p.locator(sel).first().click();await p.waitForTimeout(450)};
  const state=()=>p.evaluate(()=>({key:s.displayKey,part:s.part?.id,slot:s.slot,context:!!s.presentationContext,hierarchy:!!s.hpcHierarchy,active:hpcHierarchyActive(s),level:s.hpcHierarchyLevel,group:s.hpcAssemblyKey,moves:s.hpcPulls,vis:limits(s).vis.map(p=>p.id),cam:[cam.sc,cam.dx,cam.dy],yaw:s.yaw,el:s.el,zoom:s.zoom,panX:s.panX,panY:s.panY,view:s.view,scope:s.scope,removed:[...removedSlots],backend:EngineRenderer.active?'webgl2':'wasm',info:EngineRenderer.info}));
  const sameCam=(x,y)=>{for(const k of ['yaw','el','zoom','panX','panY'])a.equal(x[k],y[k],k);a.deepEqual(x.cam,y.cam)};
  const capture=()=>p.evaluate(()=>{
   const f=presentationFocus(s),valid=id=>f.ids.has(id>>>12)&&(f.instance!==id>>>12||f.slot===(id&4095));
   let o=0,t=0,bad=0,ghost=0,solidIds=new Set();
   if(EngineRenderer.active){
    const l=EngineRenderer.testFocusPlanes(),combined=EngineRenderer.testIds();
    for(let i=0;i<l.solid.length;i++){
     const x=l.solid[i],y=l.context[i];
     if(x){o++;solidIds.add(x>>>12);if(!valid(x))bad++}
     if(y){ghost++;if(valid(y))bad++}
     if(!x&&y)t++;
     if(combined[i]!== (x||y))bad++;
    }
   }else{
    const rgb=context.getImageData(0,0,canvas.width,canvas.height).data;
    for(let i=0;i<lastPick.length;i++)if(lastPick[i]){
     const id=lastPick[i],al=rgb[i*4+3],v=valid(id);
     if(v){o++;solidIds.add(id>>>12);if(al!==255)bad++}else{t++;if(al!==84)bad++}
    }
   }
   return {o,t,bad,ghost,solidIds:[...solidIds].map(id=>parts[id-1]?.id)};
  });
  await p.goto('file://'+html+'?renderer='+renderer);await p.waitForFunction(()=>typeof ready!=='undefined'&&ready,{timeout:45000});await p.waitForTimeout(750);
  await click('#moduleList [data-display="hpc-view"]');await click('[data-view="explode"]');await click('aside [data-work="hierarchy-level-0"]');await click('aside [data-work="context-focus"]');
  const initial=await state();a(initial.active&&initial.context);a.equal(initial.level,0);a.equal(initial.vis.length,298);
  if(renderer==='gpu')a.equal(initial.backend,'webgl2',JSON.stringify(initial.info));else a.equal(initial.backend,'wasm');
  let frames=[];
  for(const level of [0,100,200,300]){
   if(level)await click('aside [data-work="hierarchy-level-'+level+'"]');
   const s=await state();a.equal(s.level,level);sameCam(s,initial);
   const r=await capture();a(r.o>0&&r.t>0);a.equal(r.bad,0);frames.push([level,r.o,r.t]);
   await p.screenshot({path:'evidence/d210-'+name+'-level'+level+'.png'});
  }
  await p.locator('#ruler [data-hierarchy-range]').press('ArrowLeft');const intermediate=await state();a.equal(intermediate.level,299);sameCam(intermediate,initial);
  await click('aside [data-work="hierarchy-level-300"]');
  await click('aside [data-work="hierarchy-focus"]');let focused=await state();a(focused.zoom>initial.zoom);a.equal(focused.level,300);
  await p.screenshot({path:'evidence/d210-'+name+'-focused-parts.png'});
  await click('#fit');sameCam(await state(),initial);
  await click('aside [data-work="hierarchy-group-spool12"]');let group=await state();a.equal(group.group,'spool12');sameCam(group,initial);
  const gr=await capture();a(gr.o>0&&gr.t>0);a.equal(gr.bad,0);a(gr.solidIds.every(id=>['hd1','hd2','hr1','hr2'].includes(id)));
  await p.screenshot({path:'evidence/d210-'+name+'-spool12.png'});
  await click('aside [data-work="context-focus"]');const local=await state();a(!local.context);a.equal(local.vis.slice().sort().join(','),'hd1,hd2,hr1,hr2');
  await click('aside [data-work="context-focus"]');let ref=await state();a(ref.context);sameCam(ref,initial);
  await click('aside [data-work="hierarchy-group-all"]');
  await click('aside [data-display="d-hpc-stages"]');await click('aside [data-display="d-hpc-stage-3"]');
  await click('aside [data-display-part="hr3"]');await click('aside [data-display-instance="hr3:5"]');
  let leaf=await state();a.equal(leaf.level,300);a.equal(leaf.slot,5);a.equal(leaf.group,'');sameCam(leaf,initial);
  const leafimg=await capture();a(leafimg.o>0&&leafimg.t>0);a.equal(leafimg.bad,0);a(leafimg.solidIds.every(id=>id==='hr3'));
  await click('aside [data-work="pull-study"]');await click('aside [data-work="pull-front"]');
  let pulled=await state();a.equal(pulled.moves[5],-100);a.equal(pulled.level,300);
  const before=await capture();a(before.o>0);a.equal(before.bad,0);
  await click('[data-pickaction="hide-instance"]');const hidden=await capture();a.equal(hidden.o,0);a.equal(hidden.bad,0);
  await click('[data-pickaction="hide-instance"]');const restored=await capture();a.equal(restored.o,before.o);a.equal(restored.t,before.t);
  await p.screenshot({path:'evidence/d210-'+name+'-leaf.png'});
  const hash=await p.evaluate(()=>location.hash);a(hash.includes('/hpc-level-300'));a(hash.includes('/pull-6-m100'));a(hash.includes('/context'));
  await p.reload();await p.waitForFunction(()=>typeof ready!=='undefined'&&ready);await p.waitForTimeout(650);
  let reload=await state();a(reload.active&&reload.context);a.equal(reload.level,300);a.equal(reload.moves[5],-100);a.equal(reload.slot,5);
  if(name==='desktop'){
   await click('#camera');await click('[data-study="save"]');await click('aside [data-work="hierarchy-level-100"]');await click('aside [data-work="pull-zero"]');
   await click('#camera');await click('[data-study="load"]');
   const saved=await state();a(saved.active&&saved.context);a.equal(saved.level,300);a.equal(saved.moves[5],-100);a.equal(saved.slot,5);
  }
  await click('aside [data-work="hierarchy-reset"]');let reset=await state();a.equal(reset.level,0);a.equal(Object.keys(reset.moves).length,0);
  await click('[data-view="half"]');let cut=await state();a(!cut.active);a(!cut.hierarchy);
  await click('[data-view="solid"]');a(!(await state()).active);await click('[data-view="explode"]');a((await state()).active);
  await click('aside [data-work="hierarchy-toggle"]');a(!(await state()).hierarchy);
  a.equal(errors.length,0,errors.join('\n'));a.equal(requests.length,0);
  console.log(name,JSON.stringify({backend:initial.backend,info:initial.info,frames,group:gr.solidIds,leaf:leafimg.o,pull:before.o,errors:errors.length,requests:requests.length}));
  await ctx.close()
 }
 await browser.close()
})().catch(e=>{console.error(e);process.exit(1)});
