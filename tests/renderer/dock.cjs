'use strict';
require('node:fs').mkdirSync('evidence',{recursive:true});
const {chromium}=require('playwright'),a=require('node:assert/strict'),path=require('path');
const scenes=[['phone',390,844,2,true,'wasm'],['tablet',768,1024,1,true,'gpu'],['landscape',844,390,1,true,'wasm'],['desktop',1363,936,1,false,'wasm']];
const baseline=false;
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||chromium.executablePath(),headless:true,args:['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});try{
 for(const [name,w,h,dpr,touch,renderer] of scenes.filter(row=>!process.env.D254_ONLY||process.env.D254_ONLY.split(',').includes(row[0]))){
 const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:dpr,isMobile:touch,hasTouch:touch,offline:true}),p=await ctx.newPage(),errors=[],requests=[];
 p.setDefaultTimeout(30000);p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())});
 const click=async sel=>{console.log(name,sel);if(sel.startsWith('[data-view')&&await p.locator('#viewportSelection.docked:not([hidden])').count())await p.locator('[data-pickdock="views"]').click();await p.locator(sel).first().click();await p.waitForTimeout(420)};
 const shot=async label=>p.screenshot({path:'evidence/d254-'+(baseline?'old':'new')+'-'+name+'-'+label+'.png'});
 const state=()=>p.evaluate(()=>({key:s.displayKey,part:s.part?.id,slot:s.slot,view:s.view,scope:s.scope,level:s.hpcHierarchyLevel,group:s.hpcAssemblyKey,context:!!s.presentationContext,pose:[s.yaw,s.el,s.zoom,s.panX,s.panY,cam.sc,cam.dx,cam.dy],removed:[...removedSlots],geometry:[scene.clientWidth,scene.clientHeight,canvas.width,canvas.height],backend:EngineRenderer.active?'webgl2':'wasm'}));
 const evidence=()=>p.evaluate(()=>{
  const host=document.querySelector('#removedParts'),r=canvas.getBoundingClientRect(),f=host.getBoundingClientRect(),ids=EngineRenderer.active?EngineRenderer.testIds():lastPick,W=EngineRenderer.active?EngineRenderer.canvas.width:canvas.width,H=EngineRenderer.active?EngineRenderer.canvas.height:canvas.height;
  const area=Math.max(0,Math.min(r.right,f.right)-Math.max(r.left,f.left))*Math.max(0,Math.min(r.bottom,f.bottom)-Math.max(r.top,f.top));
  let masked=0,total=0,hash=2166136261;for(let y=0;y<H;y++){const sy=r.top+(y+.5)*r.height/H;for(let x=0;x<W;x++){const k=ids[y*W+x]||0;hash=Math.imul(hash^k,16777619);if(!k)continue;total++;const sx=r.left+(x+.5)*r.width/W;if(sx>=f.left&&sx<f.right&&sy>=f.top&&sy<f.bottom)masked++}}
  const panel=document.querySelector('#panel'),list=host.querySelector('.removed-list');
  return {area,masked,total,hash:hash>>>0,parent:host.parentElement.id||host.parentElement.className,rect:[r.x,r.y,r.width,r.height],panel:[panel.clientWidth,panel.clientHeight],host:[f.x,f.y,f.width,f.height],count:host.querySelectorAll('[data-removed-key]').length,scroll:list?[list.clientHeight,list.scrollHeight,list.clientWidth,list.scrollWidth]:null}
 });
 const hit=(id,slot)=>p.evaluate(({id,slot})=>{const gpu=EngineRenderer.active,surf=gpu?EngineRenderer.canvas:canvas,ids=gpu?EngineRenderer.testIds():lastPick,r=canvas.getBoundingClientRect(),W=surf.width,H=surf.height,part=byId[id];
  for(let y=2;y<H-2;y++)for(let x=2;x<W-2;x++){const tag=ids[y*W+x];if((tag>>>12)!==part.index||slot>=0&&(tag&4095)!==slot||ids[y*W+x+1]!==tag||ids[(y+1)*W+x]!==tag)continue;const xx=Math.round(r.left+(x+.5)*r.width/W),yy=Math.round(r.top+(y+.5)*r.height/H),q=lookup(xx-r.left,yy-r.top);if(q[0]===part&&(slot<0||q[1]===slot)&&document.elementFromPoint(xx,yy)===canvas)return {x:xx,y:yy}}return null},{id,slot});
 async function hide(pt){a(pt,'actual visible pixel');if(touch){const cdp=await ctx.newCDPSession(p);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:pt.x,y:pt.y,id:1}]});await p.waitForTimeout(1000);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach()}else await p.mouse.click(pt.x,pt.y,{button:'right'});await p.waitForTimeout(600)}
 await p.goto('file://'+path.resolve('index.html')+'?renderer='+renderer+'#mro/lr-4/display-d-lr-4/solid/sm54s4-level-300');await p.waitForFunction(()=>typeof ready!=='undefined'&&ready);await p.waitForTimeout(800);
 if(!(await state()).context)await click('aside [data-work="context-focus"]');await click('aside [data-work="hierarchy-group-sm54s4-nozzle"]');await click('aside [data-display-part="ln4"]');await click('aside [data-work="hierarchy-focus"]');
 let pt=null,j=-1;for(const k of [1030,1024,1028,1035,1040,1041]){await click('aside [data-display-instance="ln4:'+k+'"]');pt=await hit('ln4',k);if(pt){j=k;break}}
 a(pt);const before=await state();await hide(pt);a((await state()).removed.includes('ln4:'+j));await click('aside [data-eye="lis4"]');a((await state()).removed.includes('ln4:whole'));
 const closedState=await state();const closed=await evidence();await shot('closed');
 if(!await p.locator('#removedParts [data-removed-key]').count())await click('#removedParts [data-removed-action="toggle"]');
 const openState=await state(),open=await evidence();a.deepEqual(closedState,openState);a.equal(open.hash,closed.hash);a(open.total>0);a.equal(open.count,2);await shot('open');
 console.log('EVIDENCE',name,JSON.stringify({closed,open,state:openState,k:j}));if(!baseline&&name!=='desktop'){a.equal(open.area,0);a.equal(open.masked,0);a.equal(open.parent,'panel');a.equal(closed.area,0);a(open.scroll[0]>0)}
 if(baseline){await ctx.close();continue}
 const restore=async key=>click('#removedParts [data-removed-key="'+key+'"]');
 await restore('ln4:whole');a((await state()).removed.includes('ln4:'+j));a(!(await state()).removed.includes('ln4:whole'));a.deepEqual((await state()).pose,before.pose);
 // Keep one existing hidden segment, then add five independent row/whole masks.
 for(const [g,id] of [['sm54s4-disk','ld4'],['sm54s4-disk','li4'],['sm54s4-disk','lt4'],['sm54s4-static','los4'],['sm54s4-leaf','lr4']]){
  await click('aside [data-work="hierarchy-group-'+g+'"]');await click('aside [data-eye="'+id+'"]');
 }
 a.equal((await state()).removed.length,6);a.equal(await p.locator('#removedParts [data-removed-key]').count(),4);await click('#removedParts [data-removed-action="next"]');a.equal(await p.locator('#removedParts [data-removed-key]').count(),2);await shot('page2');
 await restore('lr4:whole');a.equal((await state()).removed.length,5);a(!(await state()).removed.includes('lr4:whole'));
 await click('#removedParts [data-removed-action="undo"]');a.equal((await state()).removed.length,4);a(!(await state()).removed.includes('los4:whole'));
 // Switch to whole-engine home with retained masks, no directory. Existing
 // tool strip must expose and restore the same list without canvas overlap.
 await click('aside [data-node="home"]');a(await p.evaluate(()=>panel.hidden));a.equal((await state()).removed.length,4);await p.waitForTimeout(500);const home=await evidence();console.log('HOME',name,JSON.stringify(home));if(name!=='desktop'){a.equal(home.area,0);a(home.parent.startsWith('tools'));a(await p.evaluate(()=>document.querySelector('#views').inert));await shot('home-open')}
 // Close/reopen does not change camera or canvas.
 const homeState=await state();await click('#removedParts [data-removed-action="toggle"]');a.deepEqual(await state(),homeState);if(name!=='desktop')a(await p.evaluate(()=>!document.querySelector('#views').inert));await click('#removedParts [data-removed-action="toggle"]');await restore('ln4:'+j);a.equal((await state()).removed.length,3);a.deepEqual((await state()).pose,homeState.pose);
 if(name==='phone'){await p.setViewportSize({width:844,height:390});await p.waitForTimeout(600);a.equal((await evidence()).area,0);a.equal(await p.locator('#removedParts').count(),1);await p.setViewportSize({width:1363,height:936});await p.waitForTimeout(600);a.equal((await evidence()).parent,'scene');await p.setViewportSize({width:w,height:h});await p.waitForTimeout(600);a.equal((await evidence()).area,0);a.equal((await state()).removed.length,3)}
 await click('#removedParts [data-removed-action="all"]');a.equal((await state()).removed.length,0);a(await p.evaluate(()=>!document.querySelector('#views').inert));a(await p.locator('#removedParts').isHidden());
 a.equal(errors.length,0,errors.join('\n'));a.equal(requests.length,0);console.log('PASS',name,JSON.stringify({errors:errors.length,requests:requests.length}));await ctx.close()
 }
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
