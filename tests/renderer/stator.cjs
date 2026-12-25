// Browser regression for both assembly entry points. Use the shipped file offline.
'use strict';
const {pathToFileURL}=require('node:url'),a=require('node:assert/strict');
async function checkStators(browser,file){
 for(const [name,w,h,dpr,touch,backend] of [
  ['desktop',1363,936,1,false,'cpu'],['phone',390,844,3,true,'cpu'],
  ['tablet',1024,1366,2,true,'cpu'],['gl',980,700,1,false,'gpu'],['landscape',844,390,2,true,'cpu']
 ]){
  const ctx=await browser.newContext({viewport:{width:w,height:h},isMobile:touch,hasTouch:touch,deviceScaleFactor:dpr,offline:true});
  const p=await ctx.newPage(),errors=[],urls=[];
  p.on('pageerror',e=>{errors.push(e.message);console.log('TestFail',name,e.message)});
  p.on('request',req=>{if(/^https?:/.test(req.url()))urls.push(req.url())});
  p.setDefaultTimeout(12000);
  const click=async sel=>{await p.locator(sel).click();await p.waitForTimeout(250)};
  const work=k=>click('aside [data-work="'+k+'"]');
  const choose=id=>click('aside [data-display-part="'+id+'"]');
  const eye=id=>click('aside [data-eye="'+id+'"]');
  const state=()=>p.evaluate(()=>({slot:s.slot,id:s.part?.id,group:s.hpcAssemblyKey,level:s.hpcHierarchyLevel,
   pose:[s.yaw,s.el,s.panX,s.panY,s.zoom,cam.sc,cam.dx,cam.dy],removed:[...removedSlots],
   path:location.hash,scope:s.scope,backend:EngineRenderer.active?'gpu':'cpu'}));
  const pixels=(id,slot=-1)=>p.evaluate(([id,slot])=>{
   paint(false);
   const ids=EngineRenderer.active?EngineRenderer.testIds():lastPick;
   return ids.reduce((n,v)=>n+((v>>>12)===byId[id].index&&(slot<0||(v&4095)===slot)),0)
  },[id,slot]);
  const openList=async()=>{if(!await p.locator('#removedParts [data-removed-key]').count())await click('[data-removed-action="toggle"]')};
  const restore=async k=>{await openList();await click('[data-removed-key="'+k+'"]')};
  const surface=pathToFileURL(file).href+'?renderer='+backend;
  const readyPage=async()=>{await p.waitForFunction(()=>typeof ready!=='undefined'&&ready&&cam);await p.waitForTimeout(400)};
  await p.goto(surface);await readyPage();
  const layout=await p.evaluate(()=>{const rect=k=>document.querySelector(k).getBoundingClientRect();
   const bar=rect('#bar'),options=rect('#options');
   return [canvas.width,canvas.height,bar.height,options.right<=innerWidth,document.body.scrollWidth<=innerWidth,rect('#param').width]});
  a(layout[3]&&layout[4]&&layout[5]>=50,JSON.stringify(layout));a.equal((await state()).backend,backend);
  console.log('LAYOUT',name,JSON.stringify(layout));
  await click('#moduleList [data-display="hpc-view"]');
  await work('hierarchy-open-front-static');
  const first=await state();a.equal(first.level,0);a.equal(first.group,'front-static');
  a.equal(await p.locator('.stator-list [data-eye]').count(),10);
  for(const level of [100,200,300]){
   await work('hierarchy-level-'+level);const after=await state();
   a.equal(after.level,level);a.deepEqual(after.pose.slice(0,5),first.pose.slice(0,5));a(after.pose.slice(5).every(Number.isFinite)&&after.pose[5]>0);
  }
  // Start with a front assembly and use only visible surfaces to change it.
  await work('context-focus');
  const ref=await state();a(ref.path.includes('/context'));
  const grab=async label=>{
   if(name!=='desktop'||process.env.HPC_CAPTURE!=='1')return;
   const bytes=await p.locator('#scene').screenshot({type:'jpeg',quality:90});
   const b64=bytes.toString('base64');
   for(let i=0;i<b64.length;i+=5000)console.log('SHOT',label,i,b64.slice(i,i+5000));
  };
  await work('hierarchy-focus');
  await grab('hpc-front');
  await work('hierarchy-group-rear-static');await work('hierarchy-focus');await grab('hpc-rear');
  await click('#fit');await work('hierarchy-group-front-static');
  const locked=await state();
  for(const [ids,group,count] of [[['hback','bleed','hs6','hs7','hs8'],'rear-static',6],[['hfront','hfrontLower','igv','hs2'],'front-static',10]]){
   const spot=await p.evaluate(ids=>{
    paint(false);
    const r=canvas.getBoundingClientRect(),gpu=EngineRenderer.active,surf=gpu?EngineRenderer.canvas:canvas;
    const pick=gpu?EngineRenderer.testIds():lastPick,idx=new Set(ids.map(id=>byId[id].index));
    for(let y=4;y<r.height-4;y+=2)for(let x=4;x<r.width-4;x+=2){
     const raw=pick[Math.floor(y*surf.height/r.height)*surf.width+Math.floor(x*surf.width/r.width)];
     if(!idx.has(raw>>>12)||document.elementFromPoint(x+r.left,y+r.top)!==canvas)continue;
     const hit=lookup(x,y)[0];if(!ids.includes(hit?.id))continue;
     if([-2,2].every(d=>lookup(x+d,y)[0]===hit))return {x:r.left+x,y:r.top+y,id:hit.id}
    }
   },ids);
   a(spot,name+' adjacent group visible '+group);
   if(touch)await p.touchscreen.tap(spot.x,spot.y);else await p.mouse.click(spot.x,spot.y);
   await p.waitForFunction(k=>s.hpcAssemblyKey===k,group);
   const selected=await state();a.equal(selected.id,spot.id);a.equal(selected.level,300);
   a.equal(await p.locator('.stator-list [data-eye]').count(),count);
   a(selected.path.includes('hpc-group-'+group));a.deepEqual(selected.pose,locked.pose);
   console.log('CROSS_PICK',name,spot.id,group,selected.level)
  }
  await work('context-focus');await work('hierarchy-group-front-static');
  await choose('hfront');await work('hierarchy-focus');const before=await state();
  const count=await pixels('hfront');a(count>0);
  const point=await p.evaluate(()=>{
   const gpu=EngineRenderer.active,ids=gpu?EngineRenderer.testIds():lastPick,el=gpu?EngineRenderer.canvas:canvas;
   const b=canvas.getBoundingClientRect(),W=el.width,H=el.height;
   for(let y=0;y<H;y+=3)for(let x=0;x<W;x+=3){
    if(ids[y*W+x]>>>12!==byId.hfront.index)continue;
    const X=Math.round(b.x+x*b.width/W),Y=Math.round(b.y+y*b.height/H);
    if(document.elementFromPoint(X,Y)===canvas&&lookup(X-b.x,Y-b.y)[0]?.id==='hfront')return {x:X,y:Y}
   }
  });
  a(point,'front case must be pickable');
  if(touch){
   const c=await ctx.newCDPSession(p);
   await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...point,id:1}]});
   await p.waitForTimeout(850);await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach()
  }else await p.mouse.click(point.x,point.y,{button:'right'});
  await p.waitForFunction(()=>removedSlots.has('hfront:whole'));a.equal(await pixels('hfront'),0);
  await eye('hfrontLower');await restore('hfront:whole');
  a.deepEqual((await state()).removed,['hfrontLower:whole']);a.deepEqual((await state()).pose,before.pose);
  a((await pixels('hfront'))>0);await restore('hfrontLower:whole');
  await choose('hs1');await click('aside [data-display-instance="hs1:8"]');
  a.equal((await state()).slot,8);await click('[data-pickaction="hide-instance"]');
  await eye('hs1');a.deepEqual((await state()).removed,['hs1:8','hs1:whole']);
  await restore('hs1:whole');a.deepEqual((await state()).removed,['hs1:8']);a.equal(await pixels('hs1',8),0);
  await work('hierarchy-group-rear-static');a.equal(await p.locator('.stator-list [data-eye]').count(),6);
  await choose('hs9');a.equal(await p.evaluate(()=>Nav.owner[s.part.id]),'case');
  await eye('hs9');await restore('hs1:8');a.deepEqual((await state()).removed,['hs9:whole']);
  await restore('hs9:whole');a.deepEqual((await state()).removed,[]);
  await click('aside [data-display-instance="hs9:103"]');const picked=await state();
  a.equal(picked.slot,103);a(picked.path.includes('hpc-group-rear-static'));
  await p.reload();await readyPage();const reloaded=await state();
  for(const k of ['id','slot','group','level'])a.equal(reloaded[k],picked[k],k);
  const overflow=await p.evaluate(()=>[...document.querySelectorAll('.hpc-index,.stator-list,.navbody')].map(el=>el.scrollWidth-el.clientWidth));
  a(overflow.every(x=>x<=2),JSON.stringify(overflow));
  a.deepEqual(errors,[]);a.deepEqual(urls,[]);
  console.log('STATOR_PASS',name,JSON.stringify({count,slot:reloaded.slot,level:reloaded.level,requests:urls.length,errors:errors.length,overflow}));
  await ctx.close()
 }
}
module.exports=checkStators;
if(require.main===module)(async()=>{
 const browser=await require('playwright').chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{await checkStators(browser,process.argv[2]||'index.html')}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});