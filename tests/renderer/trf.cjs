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
 const shot=label=>p.screenshot({path:'evidence/d255-'+name+'-'+label+'.png'});
 const stats=id=>p.evaluate(id=>{const gpu=EngineRenderer.active,ids=gpu?EngineRenderer.testIds():lastPick;return ids.reduce((n,k)=>n+((k>>>12)===byId[id].index),0)},id);
 const hit=id=>p.evaluate(id=>{const gpu=EngineRenderer.active,surf=gpu?EngineRenderer.canvas:canvas,ids=gpu?EngineRenderer.testIds():lastPick,r=canvas.getBoundingClientRect(),W=surf.width,H=surf.height,part=byId[id];
  for(let y=2;y<H-2;y++)for(let x=2;x<W-2;x++){const tag=ids[y*W+x];if((tag>>>12)!==part.index||ids[y*W+x+1]!==tag||ids[(y+1)*W+x]!==tag)continue;const xx=Math.round(r.left+(x+.5)*r.width/W),yy=Math.round(r.top+(y+.5)*r.height/H),q=lookup(xx-r.left,yy-r.top);if(q[0]===part&&document.elementFromPoint(xx,yy)===canvas)return {x:xx,y:yy}}return null},id);
 async function point(pt,remove=false){a(pt,'visible pixel');if(mobile){const cdp=await ctx.newCDPSession(p);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:pt.x,y:pt.y,id:1}]});await p.waitForTimeout(remove?800:100);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach()}else await p.mouse.click(pt.x,pt.y,{button:remove?'right':'left'});await p.waitForTimeout(600)}

 await p.goto('file://'+html+'?renderer='+renderer);await p.waitForFunction(()=>typeof ready!=='undefined'&&ready);await p.waitForTimeout(800);
 await click('#moduleList [data-display="trf-view"]');const initial=await state();await click('[data-view="explode"]');await click('aside [data-work="hierarchy-level-0"]');await click('aside [data-work="context-focus"]');a((await state()).active);a.equal((await state()).family,'trf');await shot('level0');
 await click('aside [data-work="hierarchy-level-300"]');await shot('level300');
 const members=['trfOuterCase','rearframe','framehub'];
 await click('aside [data-work="hierarchy-group-trf-structure"]');a.equal(await p.locator('aside [data-display-part]').count(),3);await click('aside [data-work="hierarchy-focus"]');await shot('structure');
 // Each of the three original teaching regions selects the same complete
 // load-path assembly; no individual strut is fabricated.
 for(const id of members){await click('aside [data-display-part="'+id+'"]');a.equal((await state()).part,id);a.equal((await state()).slot,-1);a.equal(await p.locator('[data-pickaction="hide-instance"]').count(),1);a.deepEqual(await p.evaluate(()=>[...presentationFocus(s).ids].sort((a,b)=>a-b)),await p.evaluate(ids=>ids.map(k=>byId[k].index).sort((a,b)=>a-b),members))}
 await click('aside [data-display-part="trfOuterCase"]');const selected=await state();const target=await hit('trfOuterCase');a(target);const pix=await stats('trfOuterCase');a(pix>0);await point(target);a.equal((await state()).part,'trfOuterCase');await point(target,true);a.deepEqual((await state()).removed,['trfOuterCase:whole']);for(const id of members)a.equal(await stats(id),0);a.deepEqual((await state()).pose,selected.pose);
 await click('aside [data-work="hierarchy-group-trf-cover"]');await click('aside [data-eye="cover5"]');a.deepEqual((await state()).removed,['trfOuterCase:whole','cover5:whole']);a.equal(await stats('cover5'),0);await shot('two-hidden');
 if(!(await p.locator('#removedParts [data-removed-key]').count()))await click('#removedParts [data-removed-action="toggle"]');
 a((await p.locator('#removedParts').innerText()).includes('后框架承力总成'));
 await click('#removedParts [data-removed-key="trfOuterCase:whole"]');a.deepEqual((await state()).removed,['cover5:whole']);a.equal(await stats('cover5'),0);
 await click('aside [data-work="hierarchy-group-trf-structure"]');await click('aside [data-display-part="framehub"]');await click('aside [data-work="hierarchy-focus"]');a((await stats('trfOuterCase'))>0);
 await click('aside [data-eye="rearframe"]');a((await state()).removed.includes('trfOuterCase:whole'));for(const id of members)a.equal(await stats(id),0);
 await click('aside [data-eye="framehub"]');a(!(await state()).removed.includes('trfOuterCase:whole'));a((await state()).removed.includes('cover5:whole'));
 await click('#removedParts [data-removed-key="cover5:whole"]');a.equal((await state()).removed.length,0);
 await click('aside [data-display-part="rearframe"]');const back=await state();await click('[data-pickaction="solo"]');a.equal((await state()).scope,'part');a(await p.evaluate(()=>trfFrameStudy(s)));a((await p.locator('aside h2').first().innerText()).includes('后框架承力总成'));a.deepEqual(await p.evaluate(()=>limits(s).vis.map(p=>p.id).sort()),members.slice().sort());await shot('whole');
 await click('[data-view="half"]');a(await p.evaluate(()=>trfFrameStudy(s)&&trfFrameView(s)));a.deepEqual(await p.evaluate(()=>limits(s).vis.map(p=>p.id).sort()),members.slice().sort());await shot('half');
 await click('[data-view="solid"]');await click('[data-pickaction="back"]');a.deepEqual((await state()).pose,back.pose);a.equal((await state()).level,300);
 // Leave the 300-view intact until verifying the isolated deep link.
 await click('aside [data-display-part="trfOuterCase"]');await click('[data-pickaction="solo"]');a((await p.evaluate(()=>location.hash)).includes('trfframe'));await p.reload();await p.waitForFunction(()=>typeof ready!=='undefined'&&ready);a(await p.evaluate(()=>trfFrameStudy(s)));a.deepEqual(await p.evaluate(()=>limits(s).vis.map(p=>p.id).sort()),members.slice().sort());
 // Ordinary raw detail and C69 routes stay individually accessible.
 await p.goto('file://'+html+'?renderer='+renderer+'#mro/lpt-frame/framehub/part/solid');await p.waitForFunction(()=>typeof ready!=='undefined'&&ready);a(!await p.evaluate(()=>trfFrameStudy(s)));a.deepEqual(await p.evaluate(()=>limits(s).vis.map(p=>p.id)),['framehub']);
 await p.goto('file://'+html+'?renderer='+renderer+'#mro/trf-root-blend/solid');await p.waitForFunction(()=>typeof ready!=='undefined'&&ready);a(await p.evaluate(()=>s.nav==='trf-root-blend'));await shot('original-loadpath');
 a.equal(errors.length,0,errors.join('\n'));a.equal(requests.length,0);console.log('PASS',name,JSON.stringify({backend:initial.backend,framePixels:pix,errors:errors.length,requests:requests.length}));await ctx.close()
 }}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});