'use strict';
require('node:fs').mkdirSync('evidence',{recursive:true});
const {chromium}=require('playwright'),a=require('node:assert/strict'),path=require('path');
const html=path.resolve('index.html');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||chromium.executablePath(),headless:true,args:['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{for(const [name,w,h,mobile,renderer] of [['desktop',1363,936,false,'wasm'],['phone',390,844,true,'wasm'],['gpu',980,700,false,'gpu']].filter(row=>!process.argv[2]||process.argv[2].split(',').includes(row[0]))){
 const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:mobile?2:1,isMobile:mobile,hasTouch:mobile,offline:true}),p=await ctx.newPage(),errors=[],requests=[];
 p.setDefaultTimeout(30000);p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())});
 const click=async sel=>{console.log(name,sel);if(sel.startsWith('[data-view')&&await p.locator('#viewportSelection.docked:not([hidden])').count())await p.locator('[data-pickdock="views"]').click();if(sel.startsWith('[data-pickaction')&&!await p.locator('#viewportSelection:not([hidden])').count())await p.locator('#viewportSelectionOpen').click();await p.locator(sel).first().click();await p.waitForTimeout(500)};
 const state=()=>p.evaluate(()=>({key:s.displayKey,part:s.part?.id,slot:s.slot,level:s.hpcHierarchyLevel,active:hpcHierarchyActive(s),family:s.hierarchyFamily,group:s.hpcAssemblyKey,context:!!s.presentationContext,view:s.view,scope:s.scope,pose:[s.yaw,s.el,s.zoom,s.panX,s.panY,cam.sc,cam.dx,cam.dy],removed:[...removedSlots],backend:EngineRenderer.active?'webgl2':'wasm',hidden:[...s.hidden]}));
 const shot=label=>p.screenshot({path:'evidence/d245-'+name+'-'+label+'.png'});
 const stats=(id,slot)=>p.evaluate(({id,slot})=>{const gpu=EngineRenderer.active,ids=gpu?EngineRenderer.testIds():lastPick,want=(byId[id].index<<12)|slot;return ids.reduce((n,k)=>n+(slot<0?(k>>>12)===byId[id].index:k===want),0)},{id,slot});
 const hit=(id,slot)=>p.evaluate(({id,slot})=>{const gpu=EngineRenderer.active,surf=gpu?EngineRenderer.canvas:canvas,ids=gpu?EngineRenderer.testIds():lastPick,r=canvas.getBoundingClientRect(),W=surf.width,H=surf.height,part=byId[id];
  for(let y=2;y<H-2;y++)for(let x=2;x<W-2;x++){const tag=ids[y*W+x];if((tag>>>12)!==part.index||(tag&4095)!==slot||ids[y*W+x+1]!==tag||ids[(y+1)*W+x]!==tag)continue;const xx=Math.round(r.left+(x+.5)*r.width/W),yy=Math.round(r.top+(y+.5)*r.height/H),q=lookup(xx-r.left,yy-r.top);if(q[0]===part&&q[1]===slot&&document.elementFromPoint(xx,yy)===canvas)return {x:xx,y:yy}}return null},{id,slot});
 async function point(pt,remove=false){a(pt,'visible pixel');if(mobile){const cdp=await ctx.newCDPSession(p);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:pt.x,y:pt.y,id:1}]});await p.waitForTimeout(remove?800:100);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach()}else await p.mouse.click(pt.x,pt.y,{button:remove?'right':'left'});await p.waitForTimeout(600)}
 await p.goto('file://'+html+'?renderer='+renderer);await p.waitForFunction(()=>typeof ready!=='undefined'&&ready);await p.waitForTimeout(800);

 await click('#moduleList [data-display="fan-view"]');await click('[data-view="explode"]');await click('aside [data-work="hierarchy-level-0"]');await click('aside [data-work="context-focus"]');const initial=await state();a(initial.active);await shot('level0');await click('aside [data-work="hierarchy-level-200"]');await shot('level200');await click('aside [data-work="hierarchy-level-300"]');await shot('level300');await click('aside [data-work="hierarchy-group-fan-shaft"]');
 for(const id of ['frontSleeves']){
  await click('aside [data-display-part="'+id+'"]');a.equal(await p.locator('aside [data-display-instance]').count(),12);await click('aside [data-work="hierarchy-focus"]');
  if(await p.locator('#viewportSelection.docked:not([hidden])').count())await click('[data-pickdock="views"]');await click('#camera');await click('#preset [data-pose="iso"]');await click('aside [data-work="hierarchy-focus"]');
  const slot=7;await click('aside [data-display-instance="'+id+':'+slot+'"]');let target=await hit(id,slot);
  if(!target){if(await p.locator('#viewportSelection.docked:not([hidden])').count())await click('[data-pickdock="views"]');await click('#camera');await click('#preset [data-pose="front"]');await click('aside [data-work="hierarchy-focus"]');target=await hit(id,slot)}
  a(target,id+' actual body');const before=await state(),pixels=await stats(id,slot);a(pixels>0);await shot(id+'-selected');await point(target);a.equal((await state()).slot,slot);await point(target,true);a((await state()).removed.includes(id+':'+slot));a.equal(await stats(id,slot),0);a.deepEqual((await state()).pose,before.pose);

  await click('aside [data-display-instance="'+id+':8"]');await click('[data-pickaction="hide-instance"]');a((await state()).removed.includes(id+':8'));await shot(id+'-two-hidden');
  if(!await p.locator('#removedParts [data-removed-key]').count())await click('#removedParts [data-removed-action="toggle"]');
  await click('#removedParts [data-removed-key="'+id+':7"]');a(!(await state()).removed.includes(id+':7'));a((await state()).removed.includes(id+':8'));a.deepEqual((await state()).pose,before.pose);await click('aside [data-display-instance="'+id+':7"]');a(await stats(id,7)>0);await click('#removedParts [data-removed-key="'+id+':8"]');
  await click('aside [data-display-instance="'+id+':7"]');await click('[data-pickaction="hide-instance"]');await click('aside [data-eye="'+id+'"]');a((await state()).removed.includes(id+':whole'));a.equal(await stats(id,-1),0);await click('aside [data-eye="'+id+'"]');a.equal(await stats(id,7),0);await click('#removedParts [data-removed-action="all"]');
  await click('aside [data-display-instance="'+id+':7"]');const focus=await state();await click('[data-pickaction="blade"]');a.equal((await state()).scope,'blade');a((await p.evaluate(()=>location.hash)).includes('/separatorpiece'));a(await stats(id,7)>0);a.equal(await stats(id,8),0);await shot(id+'-single');
  await click('[data-view="cross"]');a(await stats(id,7)>0);await shot(id+'-cross');await click('[data-view="half"]');a(await stats(id,7)>0);await shot(id+'-half');await click('[data-view="partial"]');a(await stats(id,7)>0);await shot(id+'-partial');await click('[data-pickaction="back"]');a.deepEqual((await state()).pose,focus.pose);
  const hash=await p.evaluate(()=>location.hash);a(hash.includes('/fan-level-300')&&hash.includes('/i8'));await p.reload();await p.waitForFunction(()=>typeof ready!=='undefined'&&ready);await p.waitForTimeout(650);a.equal((await state()).slot,7);a.equal((await state()).level,300);console.log(name,id,pixels)
 }
 await click('aside [data-work="hierarchy-reset"]');a.equal((await state()).level,0);
 await p.goto('file://'+html+'?renderer='+renderer+'#mro/fan-shaft/frontSleeves/part/half');await p.waitForFunction(()=>typeof ready!=='undefined'&&ready);a((await state()).view==='half');await shot('legacy-half');
 a.equal(errors.length,0,errors.join('\n'));a.equal(requests.length,0);console.log('PASS',name,JSON.stringify({backend:initial.backend,errors:errors.length,requests:requests.length}));await ctx.close()
 }}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});