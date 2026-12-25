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
 const shot=label=>p.screenshot({path:'evidence/d244-'+name+'-'+label+'.png'});
 const stats=(id,slot)=>p.evaluate(({id,slot})=>{const gpu=EngineRenderer.active,ids=gpu?EngineRenderer.testIds():lastPick,want=(byId[id].index<<12)|slot;return ids.reduce((n,k)=>n+(slot<0?(k>>>12)===byId[id].index:k===want),0)},{id,slot});
 const hit=(id,slot)=>p.evaluate(({id,slot})=>{const gpu=EngineRenderer.active,surf=gpu?EngineRenderer.canvas:canvas,ids=gpu?EngineRenderer.testIds():lastPick,r=canvas.getBoundingClientRect(),W=surf.width,H=surf.height,part=byId[id];
  for(let y=2;y<H-2;y++)for(let x=2;x<W-2;x++){const tag=ids[y*W+x];if((tag>>>12)!==part.index||slot>=0&&(tag&4095)!==slot||ids[y*W+x+1]!==tag||ids[(y+1)*W+x]!==tag)continue;const xx=Math.round(r.left+(x+.5)*r.width/W),yy=Math.round(r.top+(y+.5)*r.height/H),q=lookup(xx-r.left,yy-r.top);if(q[0]===part&&(slot<0||q[1]===slot)&&document.elementFromPoint(xx,yy)===canvas)return {x:xx,y:yy}}return null},{id,slot});
 async function point(pt,remove=false){a(pt,'visible pixel');if(mobile){const cdp=await ctx.newCDPSession(p);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:pt.x,y:pt.y,id:1}]});await p.waitForTimeout(remove?800:100);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach()}else await p.mouse.click(pt.x,pt.y,{button:remove?'right':'left'});await p.waitForTimeout(600)}
 await p.goto('file://'+html+'?renderer='+renderer);await p.waitForFunction(()=>typeof ready!=='undefined'&&ready);await p.waitForTimeout(800);


 await click('#moduleList [data-display="hpc-view"]');await click('[data-view="explode"]');await click('aside [data-work="hierarchy-level-0"]');await click('aside [data-work="context-focus"]');const initial=await state();a(initial.active);await shot('level0');await click('aside [data-work="hierarchy-level-200"]');await shot('level200');await click('aside [data-work="hierarchy-level-300"]');await shot('level300');
 for(const [group,id,canonical,linked,row] of [['spool12','hd2','hd1',['hd1','hd2'],'hr2'],['spool49','hd6','hd4',['hd4','hd5','hd6','hd7','hd8','hd9'],'hr6']]){
  await click('aside [data-work="hierarchy-group-'+group+'"]');await click('aside [data-display-part="'+id+'"]');await click('aside [data-work="hierarchy-focus"]');
  if(await p.locator('#viewportSelection.docked:not([hidden])').count())await click('[data-pickdock="views"]');await click('#camera');await click('#preset [data-pose="iso"]');await click('aside [data-work="hierarchy-focus"]');
  let target=await hit(id,-1);if(!target){if(await p.locator('#viewportSelection.docked:not([hidden])').count())await click('[data-pickdock="views"]');await click('#camera');await click('#preset [data-pose="side"]');await click('aside [data-work="hierarchy-focus"]');target=await hit(id,-1)}
  a(target,id+' actual region');const pixels=await stats(id,-1);a(pixels>0);await shot(id+'-selected');await point(target);a.equal((await state()).part,id);const before=await state();await point(target,true);a((await state()).removed.includes(canonical+':whole'));for(const member of linked)a.equal(await stats(member,-1),0);a.deepEqual((await state()).pose,before.pose);
  await click('aside [data-eye="'+row+'"]');a((await state()).removed.includes(row+':whole'));a.equal(await stats(row,-1),0);await shot(id+'-two-hidden');
  if(!await p.locator('#removedParts [data-removed-key]').count())await click('#removedParts [data-removed-action="toggle"]');await click('#removedParts [data-removed-key="'+canonical+':whole"]');a(!(await state()).removed.includes(canonical+':whole'));a((await state()).removed.includes(row+':whole'));a.deepEqual((await state()).pose,before.pose);
  await click('aside [data-display-part="'+id+'"]');a(await stats(id,-1)>0);await click('#removedParts [data-removed-key="'+row+':whole"]');
  await click('aside [data-display-part="'+id+'"]');const focus=await state();await click('[data-pickaction="solo"]');a.equal((await state()).scope,'part');a.deepEqual(await p.evaluate(()=>limits(s).vis.map(p=>p.id).sort()),linked.slice().sort());a(await stats(id,-1)>0);await shot(id+'-whole');await click('[data-view="half"]');a(await stats(id,-1)>0);await shot(id+'-half');await click('[data-pickaction="back"]');a.deepEqual((await state()).pose,focus.pose);a.equal((await state()).level,300);console.log(name,id,pixels)
 }
 await click('aside [data-work="hierarchy-reset"]');a.equal((await state()).level,0);
 for(const [key,nav,id,canonical] of [['d-hpc-spool12','hpc-rotor','hd2','hd1'],['d-hpc-disk3','hr-3','hd3','hd3'],['d-hpc-spool49','hpc-rotor','hd8','hd4'],['d-hpc-ax','hpc-ax','hp','hpFront']]){
  await p.goto('file://'+html+'?renderer='+renderer+'#mro/'+nav+'/display-'+key+'/solid');await p.waitForFunction(()=>typeof ready!=='undefined'&&ready);await p.waitForTimeout(500);a.equal((await state()).key,key);await click('aside [data-eye="'+id+'"]');a((await state()).removed.includes(canonical+':whole'));a.equal(await stats(id,-1),0);await click('aside [data-eye="'+id+'"]');a(!(await state()).removed.includes(canonical+':whole'));
 }
 await p.goto('file://'+html+'?renderer='+renderer+'#mro/hr-3/display-d-hpc-stage-3/solid');await p.waitForFunction(()=>typeof ready!=='undefined'&&ready);await p.waitForTimeout(500);
 await click('aside [data-display-part="hr3"]');await click('aside [data-display-instance="hr3:8"]');await click('aside [data-work="context-focus"]');
 let rotor=null,j=-1;for(const slot of [8,0,5,12,17,50]){await click('aside [data-display-instance="hr3:'+slot+'"]');rotor=await hit('hr3',slot);if(rotor){j=slot;break}}
 a(rotor,'real rotor slot');await point(rotor,true);a((await state()).removed.includes('hr3:'+j));await click('aside [data-eye="hr3"]');a((await state()).removed.includes('hr3:whole'));a.equal(await stats('hr3',-1),0);await shot('row-hidden');
 await click('aside [data-eye="hr3"]');a((await state()).removed.includes('hr3:'+j));a(!(await state()).removed.includes('hr3:whole'));a.equal(await stats('hr3',j),0);
 if(!await p.locator('#removedParts [data-removed-action="all"]:visible').count())await click('#removedParts [data-removed-action="toggle"]');await click('#removedParts [data-removed-action="all"]');a.equal((await state()).removed.length,0);console.log(name,'slot',j);
 a.equal(errors.length,0,errors.join('\n'));a.equal(requests.length,0);console.log('PASS',name,JSON.stringify({backend:initial.backend,errors:errors.length,requests:requests.length}));await ctx.close()
 }}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});