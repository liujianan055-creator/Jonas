'use strict';
const {chromium}=require('playwright'),a=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const file=process.argv[2]||'index.html';
const pageUrl=path=>/^https:/.test(path)?path:pathToFileURL(path).href;
const online=/^https:/.test(file);
const targets=[
 ['fan-view',34],['booster-view',17],['hpc-view',37],['combustion-view',13],
 ['hpt-view',22],['lpt-view',81],['trf-view',15],['drive-view',35],['external-view',19]
];
(async()=>{
 const b=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try{
 for(const [name,W,H,mobile,backend] of [['desktop',1366,900,false,'cpu'],['phone',390,844,true,'cpu'],['narrow',360,780,true,'cpu'],['tablet',1024,1366,true,'cpu'],['landscape',844,390,true,'cpu'],['gl',1100,760,false,'gpu']]){
  if(process.env.FORMAT&&name!==process.env.FORMAT)continue;
  const errors=[],net=[];
  const ctx=await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:mobile?2:1,isMobile:mobile,hasTouch:mobile,offline:!online});
  const p=await ctx.newPage();p.setDefaultTimeout(25000);
  p.on('pageerror',e=>{errors.push(e.message);console.log('TestFail',name,e.message,e.stack?.slice(0,400))});
  p.on('request',r=>{if(/^https?:/.test(r.url()))net.push(r.url())});
  const show=async loc=>{await p.goto(pageUrl(loc)+(online?'':'?renderer='+backend));await p.waitForFunction(()=>typeof ready!=='undefined'&&ready&&cam)};
  const click=async q=>{await p.locator(q).click();await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))};
  const tab=v=>click('#views [data-view="'+v+'"]'),work=v=>click('aside [data-work="'+v+'"]'),go=v=>click('#moduleList [data-display="'+v+'"]');
  const read=()=>p.evaluate(()=>{
   const c=canvas.getBoundingClientRect(),scope=cam.vis.map(t=>t.id);
   const picker=EngineRenderer.active?EngineRenderer.testIds():lastPick,el=EngineRenderer.active?EngineRenderer.canvas:canvas;
   const f=presentationFocus(s),ids=new Set();
   let l=el.width,t=el.height,r=-1,d=-1,n=0,other=0;
   for(let i=0;i<picker.length;i++){
    const raw=picker[i];if(!raw)continue;
    const code=raw>>>12;ids.add(code);
    if(!s.displayIds?.some(id=>byId[id].index===code)){other++;continue}
    if(f&&(!f.ids.has(code)||f.instance===code&&f.slot!==(raw&4095)))continue;
    const x=i%el.width,y=(i/el.width)|0;
    l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);d=Math.max(d,y);n++
   }
   const insets=learningViewport(s),w=c.width-(insets.fitRight||0),h=c.height-(insets.fitTop||0)-(insets.fitBottom||0);
   const cx=(l+r+1)/2*c.width/el.width,cy=(t+d+1)/2*c.height/el.height;
   const coverage=Math.max((r-l+1)/el.width*c.width/w,(d-t+1)/el.height*c.height/h);
   const center=[Math.round(cx-w/2),Math.round(cy-((insets.fitTop||0)+h/2))];
   return {key:s.displayKey,view:s.view,level:s.hpcHierarchyLevel,group:s.hpcAssemblyKey,context:!!s.presentationContext,
    focused:!!f,active:hpcHierarchyActive(s),count:scope.length,unique:new Set(scope).size,other,n,coverage:+coverage.toFixed(3),center,fit:[w,h],
    pose:[s.zoom,s.panX,s.panY,s.yaw,s.el,cam.dx,cam.dy,cam.sc].map(n=>+n.toFixed(5)),backend:EngineRenderer.active?'gpu':'cpu',
    tabs:[...document.querySelectorAll('#views [aria-pressed="true"]')].map(b=>b.dataset.view),
    controls:document.querySelectorAll('[data-hierarchy-range]').length,range:document.querySelector('[data-hierarchy-range]')?.value,
    steps:[...document.querySelectorAll('[data-work^="hierarchy-level-"][aria-pressed="true"]')].map(b=>Number(b.dataset.work.slice(16))),
    overflow:document.documentElement.scrollWidth-innerWidth,part:s.part?.id,scope:s.scope,hash:location.hash};
  });
  const validate=(r,count,active,level=0)=>{
   const msg=JSON.stringify(r);a.equal(r.count,count,msg);a.equal(r.unique,count,msg);a.equal(r.other,0,msg);
   a(r.n>30&&r.coverage>.71&&r.coverage<.976&&r.center.every(x=>Math.abs(x)<9),msg);
   a.equal(r.active,active,msg);a.equal(r.context,false,msg);a.equal(r.controls,+active,msg);
   a.deepEqual(r.tabs,[active?'explode':'solid'],msg);a.equal(r.overflow,0,msg);
   if(active){a.equal(r.level,level,msg);a.equal(r.range,String(level),msg);a.deepEqual(r.steps,level%100?[]:[level],msg)}
  };
  await show(file);a.equal(await p.locator('.brand small').textContent(),'v1.11.1');
  if(name==='desktop'){
   const label=p.locator('#leaders [data-link="fan"]');
   await label.click();validate(await read(),34,false);
   await click('aside [data-node="home"][aria-label="返回整机"]');
   await tab('explode');await p.locator('#param').press('End');await go('booster-view');
   validate(await read(),17,true,300);await click('aside [data-node="home"][aria-label="返回整机"]');
   const restored=await read();a.equal(restored.view,'explode');a.equal(await p.locator('#param').inputValue(),'1');
   await tab('solid');
  }
  await click('#in');const initial=await read();if(!online)a.equal(initial.backend,backend);
  for(const [key,count] of targets){
   await go(key);const home=await read();validate(home,count,false);
   await tab('explode');const assembled=await read();validate(assembled,count,true,200);
   for(const level of [300,100,0]){
    await work('hierarchy-level-'+level);const r=await read();validate(r,count,true,level);
    if(!level)a.deepEqual(r.pose,home.pose)
   }
   await p.locator('#param').press('End');await p.locator('#param').press('ArrowLeft');
   const moved=await read();validate(moved,count,true,299);
   await work('hierarchy-reset');const reset=await read();validate(reset,count,true,0);
   await work('hierarchy-toggle');validate(await read(),count,false);
   await tab('explode');await tab('solid');validate(await read(),count,false);
   await tab('explode');await work('assemble');validate(await read(),count,false);
   if(key==='booster-view'||key==='fan-view'||key==='hpc-view'){
    await tab('explode');await work('context-focus');const whole=await read();a(whole.context&&whole.focused&&whole.count===298&&whole.other>0,JSON.stringify(whole));
    await work('context-focus');validate(await read(),count,true,200);
    await tab('half');const cut=await read();a(!cut.controls&&!cut.active&&cut.view==='half');
    await tab('solid');validate(await read(),count,false)
   }
   await click('aside [data-node="home"][aria-label="返回整机"]');const all=await read();
   a.equal(all.count,298);a.deepEqual(all.pose,initial.pose);a.equal(all.level,0);a.equal(all.controls,0);
   console.log('MODULE_OK',name,key,count,home.coverage,assembled.coverage,moved.coverage);
  }
  await go('fan-view');await tab('explode');await click('#in');const parent=await read();
  await work('hierarchy-group-fan-shaft');const group=await read();validate(group,group.count,true,200);a(group.count>1&&group.count<34);
  await click('aside [data-display-part="frontSleeves"]');const row=await read();a(row.focused&&row.part==='frontSleeves'&&!row.hash.includes('/context'));
  await click('aside [data-display-instance="frontSleeves:7"]');const item=await read();validate(item,group.count,true,200);a(item.focused&&item.pose[7]>row.pose[7]);
  const countLeaf=()=>p.evaluate(()=>{const ids=EngineRenderer.active?EngineRenderer.testIds():lastPick;let n=0;for(const v of ids)if(v===((byId.frontSleeves.index<<12)|7))n++;return n});
  const visible=await countLeaf();a(visible>5);
  await click('[data-pickaction="hide-instance"]');a.equal(await countLeaf(),0);
  await click('[data-pickaction="hide-instance"]');const restoredItem=await read();a.deepEqual(restoredItem.pose,item.pose);a.equal(await countLeaf(),visible);
  await work('up');a.deepEqual((await read()).pose,group.pose);
  await work('up');a.deepEqual((await read()).pose,parent.pose);
  await go('booster-view');const booster=await read();validate(booster,17,true,200);
  await click('aside [data-display="d-boost-rot"]');validate(await read(),4,true,200);
  await work('up');a.deepEqual((await read()).pose,booster.pose);
  await tab('solid');await go('hpt-view');await tab('explode');await work('hierarchy-level-300');
  await p.reload();await p.waitForFunction(()=>typeof ready!=='undefined'&&ready&&cam);validate(await read(),22,true,300);
  await go('lpt-view');await click('aside [data-display="d-lr-4"]');const stage=await read();a(stage.active&&stage.level===300&&stage.key==='d-lr-4');
  await show(file.replace(/[^/]+$/,'mounts.html'));
  const currentMount=await p.evaluate(()=>s.nav);a.equal(currentMount,'mount-aft-link-groups');
  if(!await p.locator('#moduleList [data-display="mount-view"]').isVisible())await click('aside [data-node="home"][aria-label="返回整机"]');
  await go('mount-view');await tab('explode');const mount=await read();a(mount.active&&mount.count>0&&!mount.other,JSON.stringify(mount));
  a.deepEqual(errors,[]);if(!online)a.deepEqual(net,[]);
  console.log('CONTROLS_PASS',name,row.coverage,item.coverage,stage.count,mount.count);
  await ctx.close()
 }
 }finally{await b.close()}
})().catch(e=>{console.error('TestFail',e);process.exitCode=1})
