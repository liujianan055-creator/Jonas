'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os');
const path=require('node:path'),{pathToFileURL}=require('node:url'),crypto=require('node:crypto');
const digests=require('./published-digests.json');
const file='CFM56-7B-v1.11.1-complete.html';
const sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const channel=process.env.ENGINE_BROWSER;
const mobile=process.env.FORMAT==='phone';
(async()=>{
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'发动机 离线验证 '));
 const target=path.join(temp,'我的 7B 图谱 #1.html');
 const raw=require('node:child_process').execFileSync('git',['show','HEAD:'+file],{maxBuffer:16*1024*1024});
 assert.equal(sha(raw),digests[file]);
 fs.writeFileSync(target,raw);
 assert.equal(fs.readdirSync(temp).length,1);
 const u=pathToFileURL(target).href;
 if(channel)assert.equal(process.platform,'win32');
 const b=await chromium.launch({channel:channel||undefined,headless:true});
 try{
  console.log('BROWSER',process.platform,os.release(),channel||'chromium',b.version(),raw.length,sha(raw));
  const c=await b.newContext({offline:true,viewport:mobile?{width:390,height:844}:{width:1366,height:850},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:mobile?2:1});
  const p=await c.newPage(),errors=[],failed=[],network=[];
  p.setDefaultTimeout(50000);
  p.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())});
  p.on('requestfailed',r=>failed.push([r.url().slice(0,120),r.failure()?.errorText]));
  p.on('pageerror',e=>errors.push(e.message));
  // A new navigation can otherwise cancel the previous page's local blob workers.
  const idle=async()=>{
   await p.waitForFunction(()=>typeof ready!=='undefined'&&ready&&cam&&!drag&&!fastMode&&!queued&&!timer);
   await p.evaluate(()=>new Promise(resolve=>typeof requestIdleCallback==='function'?requestIdleCallback(()=>resolve(),{timeout:1300}):setTimeout(resolve,160)));
   await p.waitForLoadState('networkidle');
   await p.waitForTimeout(650);
  };
  const current=async topic=>{
   const url=new URL(p.url());
   assert.equal(url.protocol,'file:');
   assert.equal(url.pathname,new URL(u).pathname);
   assert.equal(url.searchParams.get('offlineTopic')||'index',topic);
   assert.equal(await p.evaluate(()=>navigator.onLine),false);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
  };
  const model=async (topic,nav)=>{
   await p.waitForFunction(()=>typeof ready!=='undefined'&&ready&&cam&&(EngineRenderer.active?EngineRenderer.testIds():lastPick)?.some(Boolean));
   await idle();await current(topic);
   if(nav)assert.equal(await p.evaluate(()=>s.nav),nav);
   const before=await p.evaluate(()=>s.zoom);
   await p.locator('#in').click();
   await p.waitForFunction(z=>s.zoom!==z,before);
   await idle();
   console.log('MODEL_PASS',topic,await p.evaluate(()=>[s.nav,s.view,s.zoom,EngineRenderer.active]));
  };
  const menu=async index=>{
   await p.locator('#aux').click();
   const links=p.locator('#offlineTopicMenu a');
   assert.equal(await links.count(),6);
   assert.equal(await p.locator('#offlineTopicMenu [aria-current="page"]').count(),1);
   const url=await links.nth(index).getAttribute('href');
   await Promise.all([p.waitForURL(v=>v.pathname===new URL(url).pathname&&v.search===new URL(url).search),links.nth(index).click()]);
  };
  await p.goto(u);
  await p.waitForFunction(()=>typeof ready!=='undefined'&&ready&&cam&&(EngineRenderer.active?EngineRenderer.testIds():lastPick)?.some(Boolean));
  await idle();
  const opening=await p.evaluate(()=>{
   const pick=EngineRenderer.active?EngineRenderer.testIds():lastPick, counts=new Map();
   for(const v of pick){const n=v>>>12;if(n)counts.set(n,(counts.get(n)||0)+1)}
   const a=WholeACCFeedVisual.ids,m=MountLoadStudy.allIds;
   return {view:s.view,scope:s.scope,selected:s.part?.id||null,hidden:s.hidden.size,frontArt:WholeForwardMountVisual?.added||0,frontSaddle:byId.mountF.items.filter(b=>b===WholeForwardMountVisual?.oldSaddle).length,acc:Object.fromEntries(a.map(id=>[id,counts.get(byId[id].index)||0])),mount:Object.fromEntries(m.map(id=>[id,counts.get(byId[id].index)||0]))};
  });
  assert.equal(opening.view,'solid');assert.equal(opening.scope,'all');assert.equal(opening.selected,null);assert.equal(opening.hidden,0);assert(Object.values(opening.acc).every(n=>n>0));assert(opening.mount.mountF>0&&opening.mount.mountA>0);assert.equal(opening.frontArt,14);assert.equal(opening.frontSaddle,1);assert.equal(await p.evaluate(()=>byId.mountA.items.filter(b=>b.wholeAftHangerArt).length),1);
  console.log('WHOLE_DEFAULT_PASS',JSON.stringify(opening));
  await model('index');assert.equal(await p.evaluate(()=>WholeHMUArtReuse?.reused),4);assert.equal(await p.evaluate(()=>WholeIDGArtReuse?.added),2);assert.equal(await p.evaluate(()=>WholeATSArtReuse?.added),4);assert.equal(await p.evaluate(()=>WholeExciterCaseArtReuse?.added),2);assert.deepEqual(await p.evaluate(()=>{const targets=['exciter','exciterPeerVisual'].map(id=>byId[id]),rows=targets.map(p=>({p,old:new Set(p.items.filter(b=>b.wholeExciterCaseArtPrior).flatMap(b=>[b.g.a,b.low?.a]).filter(x=>x!=null)),art:new Set(p.items.filter(b=>b.wholeExciterCaseArt).flatMap(b=>[b.g.a,b.low?.a]).filter(x=>x!=null)),count:[0,0,0]}));render(s,canvas.width,canvas.height,1,null,{begin(){},end(){},draw(a,v,b,m,n,ct,ts,cs,ss,x,y,z,col,index){const q=rows.find(q=>q.p.index===index);if(q)q.count[q.old.has(a)?0:q.art.has(a)?1:2]++}});return rows.map(q=>q.count)}),[[0,1,2],[0,1,2]]);assert.deepEqual(await p.evaluate(()=>{const p=byId.starter,ptr=kind=>new Set(p.items.filter(b=>b[kind]).flatMap(b=>[b.g.a,b.low?.a]).filter(x=>x!=null)),prior=ptr('wholeATSArtPrior'),art=ptr('wholeATSArt');let old=0,newArt=0,other=0;render(s,canvas.width,canvas.height,1,null,{begin(){},end(){},draw(a,v,b,m,n,ct,ts,cs,ss,x,y,z,col,index){if(index===p.index){if(prior.has(a))old++;else if(art.has(a))newArt++;else other++}}});return [old,newArt,other]}),[0,4,1]);assert.equal(await p.evaluate(()=>globalThis.__cfmSuppressLegacyLPTACC),true);assert.deepEqual(await p.evaluate(()=>{const ptr=new Set(byId.lcase.items.filter(b=>b.lptTeachingBands).flatMap(b=>[b.g.a,b.low?.a]).filter(x=>x!=null));let legacy=0,main=0;render(s,canvas.width,canvas.height,1,null,{begin(){},end(){},draw(a,v,b,m,n,ct,ts,cs,ss,x,y,z,col,index){if(index===byId.lcase.index){if(ptr.has(a))legacy++;else main++}}});return [legacy,main]}),[0,3]);assert.equal(await p.evaluate(()=>limits(s).vis.filter(x=>x.id==='engineIdentificationVisual').length),1);assert.equal(await p.evaluate(()=>Nav.displayNodes['acc-focus-view'].ids.length),20);assert.equal(await p.evaluate(()=>limits(s).vis.filter(x=>x.id.startsWith('egtExterior')).length),4);assert.equal(await p.evaluate(()=>limits(s).vis.filter(x=>x.id==='oilClogExteriorVisual').length),1);assert.equal(await p.evaluate(()=>limits(s).vis.filter(x=>x.id==='n1ExteriorVisual').length),1);assert.equal(await p.evaluate(()=>limits(s).vis.filter(x=>x.id==='fftExteriorVisual').length),1);assert.equal(await p.evaluate(()=>limits(s).vis.filter(x=>x.id==='hmuExteriorVisual').length),1);assert.equal(await p.evaluate(()=>limits(s).vis.filter(x=>x.id==='alternatorExteriorVisual').length),1);assert.equal(await p.evaluate(()=>limits(s).vis.filter(x=>x.id==='n2ExteriorVisual').length),1);
  // Default exterior labels must not capture the rear mount's pointer target.
  await p.goto(u+'?renderer=cpu&layers=0&bands=0');await idle();
  assert.equal(await p.evaluate(()=>s.labels),true);
  const labelPick=await p.evaluate(()=>{const r=canvas.getBoundingClientRect(),W=canvas.width,H=canvas.height,idx=byId.mountA.index,ids=lastPick;let pixels=0,blocked=0,pos=null;
   for(let k=0;k<ids.length;k++)if((ids[k]>>>12)===idx){pixels++;const xx=r.left+(k%W+.5)*r.width/W,yy=r.top+(Math.floor(k/W)+.5)*r.height/H;if(document.elementFromPoint(xx,yy)!==canvas){blocked++;continue}
    if(!pos&&k>=W+2&&k<ids.length-W-2&&[k-2,k+2,k-W,k+W].every(j=>(ids[j]>>>12)===idx)){const x=Math.round(xx),y=Math.round(yy);if(document.elementFromPoint(x,y)===canvas&&lookup(x-r.left,y-r.top)[0]?.id==='mountA')pos={x,y}}}
   return {pixels,blocked,pos,labels:document.querySelectorAll('#leaders .call').length}});
  assert(labelPick.pixels>0&&labelPick.blocked===0&&labelPick.pos&&labelPick.labels>0,JSON.stringify(labelPick));
  if(mobile)await p.touchscreen.tap(labelPick.pos.x,labelPick.pos.y);else await p.mouse.click(labelPick.pos.x,labelPick.pos.y);await idle();
  assert.equal(await p.evaluate(()=>viewportPick?.p?.id),'mountA');
  // D380: selecting the part must not open a panel over the actual model.
  const selectedDock=()=>p.evaluate(()=>{const b=$('viewportSelection'),c=canvas.getBoundingClientRect(),r=b.getBoundingClientRect(),ids=lastPick,idx=byId.mountA.index;let n=0,blocked=0;
   for(let i=0;i<ids.length;i++)if((ids[i]>>>12)===idx){n++;const x=c.left+(i%canvas.width+.5)*c.width/canvas.width,y=c.top+(Math.floor(i/canvas.width)+.5)*c.height/canvas.height;if(b.contains(document.elementFromPoint(x,y)))blocked++}
   return {n,blocked,docked:b.classList.contains('docked'),hidden:b.hidden,inert:$('views').inert,overlap:Math.max(0,Math.min(c.right,r.right)-Math.max(c.left,r.left))*Math.max(0,Math.min(c.bottom,r.bottom)-Math.max(c.top,r.top)),selected:viewportPick?.p?.id,pose:[s.yaw,s.el,s.zoom,s.panX,s.panY,cam.sc,cam.dx,cam.dy,c.width,c.height]}});
  const dock=await selectedDock();assert(dock.docked&&!dock.hidden&&dock.inert&&dock.overlap===0&&dock.blocked===0&&dock.n===labelPick.pixels,JSON.stringify(dock));
  await p.locator('[data-pickdock=views]').click();await idle();const viewTool=await selectedDock();assert(viewTool.hidden&&!viewTool.inert&&viewTool.selected==='mountA');assert.deepEqual(viewTool.pose,dock.pose);
  await p.locator('#viewportSelectionOpen').click();await idle();assert.deepEqual(await selectedDock(),dock);
  console.log('D380_WHOLE_SELECTION_DOCK_PASS',JSON.stringify(dock));
  await p.locator('[data-pickaction=hide]').click();await idle();assert(await p.evaluate(()=>s.hidden.has('mountA')));
  await p.locator('[data-pickaction=hide]').click();await idle();assert(!(await p.evaluate(()=>s.hidden.has('mountA'))));
  await p.locator('[data-pickaction=clear]').click();await idle();
  assert.equal(await p.evaluate(()=>s.labels),true);
  await p.locator('#leaders [data-link=lpt]').click();await idle();assert.equal(await p.evaluate(()=>s.displayKey),'lpt-view');
  console.log('D378_LABELS_ON_PICK_PASS',JSON.stringify(labelPick));
  // D382: the newly reused artwork must be directly selectable in the whole model.
  await p.goto(u+'?renderer=cpu&layers=0&bands=0');await idle();
  assert.equal(await p.evaluate(()=>WholeOilClogVisual.artReuse),3);
  await p.locator('#camera').click();await p.locator('#preset [data-pose=side]').click();await idle();
  const oilPick=()=>p.evaluate(()=>{const r=canvas.getBoundingClientRect(),W=canvas.width,H=canvas.height,idx=byId.oilClogExteriorVisual.index,ids=lastPick;let n=0,pos=null;
   for(let i=0;i<ids.length;i++)if((ids[i]>>>12)===idx){n++;if(!pos){const x=Math.round(r.left+(i%W+.5)*r.width/W),y=Math.round(r.top+(Math.floor(i/W)+.5)*r.height/H);if(document.elementFromPoint(x,y)===canvas&&lookup(x-r.left,y-r.top)[0]?.id==='oilClogExteriorVisual')pos={x,y}}}
   return {n,pos,scope:s.scope,selected:viewportPick?.p?.id||null,hidden:s.hidden.has('oilClogExteriorVisual')};});
  const oil=await oilPick();assert(oil.scope==='all'&&oil.n>0&&oil.pos,JSON.stringify(oil));
  if(mobile)await p.touchscreen.tap(oil.pos.x,oil.pos.y);else await p.mouse.click(oil.pos.x,oil.pos.y);await idle();assert.equal((await oilPick()).selected,'oilClogExteriorVisual');
  await p.locator('[data-pickaction=hide]').click();await idle();const oilHidden=await oilPick();assert(oilHidden.hidden&&oilHidden.n===0);
  await p.locator('[data-pickaction=hide]').click();await idle();const oilRestored=await oilPick();assert(!oilRestored.hidden&&oilRestored.n===oil.n);
  await p.locator('[data-pickaction=clear]').click();await idle();assert.equal((await oilPick()).selected,null);console.log('D382_WHOLE_OIL_CLOG_ART_PASS',JSON.stringify(oilRestored));
  await p.goto(u);await model('index');
  await require('./acc-installed.cjs')(p,mobile);
  await p.goto(u);await model('index');
  for(const [i,topic,nav] of [[2,'mounts','mount-aft-link-groups'],[3,'stator','hpc-rear-casing-seats'],[4,'acc-study','hptacc-inner'],[5,'electrical','eec-connectors'],[0,'index',null]]){
   await menu(i);await model(topic,nav);
  }
  await p.goBack();await model('electrical','eec-connectors');
  await p.goForward();await model('index');
  await menu(1);
  await p.waitForFunction(()=>document.querySelector('#progress')?.hidden&&document.querySelector('#now')?.width>20);
  await current('compare');
  await p.locator('#after').click();assert.equal(await p.locator('#split').inputValue(),'0');
  await p.locator('#viewpoint').selectOption('cut');await p.locator('#subject').selectOption('fan');
  await p.waitForFunction(()=>document.querySelector('#open3d').href.includes('#mro/fan/half'));
  await p.locator('#open3d').click();await model('index','fan');assert.equal(await p.evaluate(()=>s.view),'half');
  console.log('COMPARE_AND_RETURN_PASS');
  await p.goto(u+'?renderer=cpu');
  await idle();
  await p.locator('#moduleList [data-display="mount-view"]').click();
  const mount=p.locator('#panel a').filter({hasText:'前安装节独立教学'}).first();
  await mount.click();await model('mounts','mount-forward-detail');
  await p.goto(u+'?renderer=cpu');
  await idle();
  await p.locator('#moduleList [data-display="electrical-view"]').click();
  const electrical=p.locator('#panel a').filter({hasText:'EEC 接口独立教学'}).first();
  await electrical.click();await model('electrical','eec-connectors');
  assert.equal(fs.readdirSync(temp).length,1);
  // Follow the actual offline lookup path, including the URL restored after refresh.
  await require('./front-oil.cjs')(p,u);
  await require('./vsv-installed.cjs')(p,u);
  assert.equal(await p.locator('#panel .vsvStages a').count(),4);
  const targets=[['HMU','hmuExteriorVisual','hmu-installed','iso'],['燃油流量变送器','fftExteriorVisual','fft-installed','iso'],['回油滤堵塞','oilClogExteriorVisual','oil-clog-installed','iso'],['N2','n2ExteriorVisual','n2-installed','iso'],['N1','n1ExteriorVisual','n1-installed','home'],['EGT','egtExteriorupperA','egt-installed','iso'],['EGT','egtExteriorupperB','egt-installed','home'],['EGT','egtExteriorlowerA','egt-installed','iso'],['EGT','egtExteriorlowerB','egt-installed','home'],['发电机','alternatorExteriorVisual','alternator-installed','iso'],['铭牌','engineIdentificationVisual','engine-identification','home'],['IDG','idg','external','iso'],['起动机','starter','external','iso']];
  targets.push(['HPTCCV','accHighValve','acc-high-installed'],['LPTCCV','accLowValve','acc-low-installed']);
  const wholeResults={};
  const readWorld=async id=>p.evaluate(id=>{
   const r=canvas.getBoundingClientRect(),w=canvas.width,h=canvas.height;
   let n=0,pick=false;
   for(let i=0;i<lastPick.length;i++){
    if((lastPick[i]>>>12)!==byId[id].index)continue;
    n++;
    if(!pick)pick=document.elementFromPoint(Math.round(r.left+(i%w+.5)*r.width/w),
     Math.round(r.top+(Math.floor(i/w)+.5)*r.height/h))===canvas;
   }
   return {id:s.part?.id,scope:s.scope,view:s.view,n,pick};
  },id);
  const settleWorld=async()=>{
   await p.waitForFunction(()=>typeof ready!=='undefined'&&ready&&cam&&lastPick?.some(Boolean)&&!drag&&!fastMode&&!queued&&!timer);
   await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  };
  for(const [query,id,nav] of [...targets,['风扇盘','fandisk',null]]){
   await p.goto(u+'?renderer=cpu&layers=0&bands=0&probe='+id);await settleWorld();
   await p.locator('#search').click();await p.locator('#query').fill(query);
   await p.locator('#results [data-part="'+id+'"]').click();await settleWorld();
   if(nav)assert.equal(await p.evaluate(()=>s.nav),nav);
   if(id==='accHighValve'||id==='accLowValve'){
    const solo=()=>p.evaluate(()=>[s.part?.id,s.scope,s.view,s.yaw,s.el,location.hash]);
    const pose=id==='accHighValve'?[3.60,.21]:[2.72,-.42];
    const expected=[id,'part','solid',...pose,'#mro/'+nav+'/'+id+'/part/solid'];
    assert.deepEqual(await solo(),expected);
    await p.reload();await settleWorld();assert.deepEqual(await solo(),expected);
    console.log('ACC_LOOKUP_PASS',id,expected[5]);
   }
   await p.getByText('整机位置',{exact:true}).click();await settleWorld();
   const frame=await readWorld(id);
   assert.equal(frame.id,id);assert.equal(frame.scope,'all');
   assert.equal(frame.view,nav?'solid':'half');
   assert(frame.n>0&&frame.pick,JSON.stringify(frame));
   await p.waitForTimeout(450);await p.reload();await settleWorld();
   const again=await readWorld(id);
   assert.deepEqual(again,frame);
   wholeResults[id]=frame.n;
   console.log('WORLD_RELOAD',id,frame.view,frame.n);
  }
  assert.equal(Object.keys(wholeResults).length,16);
  console.log('ACCESSORY_WORLD_PASS',JSON.stringify(wholeResults));
  assert.deepEqual(errors,[]);assert.deepEqual(network,[]);assert.deepEqual(failed,[]);
  console.log('COMPLETE_OFFLINE_PASS',channel||'mobile',JSON.stringify({network,errors,failed}));
 } finally {await b.close();fs.rmSync(temp,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
