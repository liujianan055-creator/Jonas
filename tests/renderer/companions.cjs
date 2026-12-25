'use strict';
const {chromium}=require('playwright'),a=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const routes={
 "acc-study": [
  "lptacc-install",
  "lptacc-upper",
  "lptacc-lower",
  "hptacc-install",
  "hptacc-inner",
  "hptacc-halves",
  "hds-protection",
  "tgb-input",
  "tgb-output",
  "igb-radial-study",
  "rds-study",
  "agb-handcrank",
  "agb-magnetic-seal",
  "agb-spring-seal"
 ],
 "mounts": [
  "mount-forward-detail",
  "mount-aft-link-groups",
  "mount-load-path",
  "mount-aft-links"
 ],
 "electrical": [
  "eec-connectors",
  "eec-id-plug",
  "eec-shock-mounts",
  "eec-ground-strap",
  "eec-cooling-duct",
  "eec-pss-std",
  "eec-pss-pmux",
  "eec-cooling-ports",
  "eec-rear-cover",
  "n1-sensor",
  "n2-sensor",
  "t12-probe",
  "t12-leads",
  "pt25-probe",
  "pt25-leads",
  "ffccv-sensor",
  "egt-harness",
  "eec-alternator",
  "ignition-exciter",
  "ignition-lead"
 ]
};
const base=process.argv[2]||pathToFileURL('portable/').href;
const online=base.startsWith('https://');
(async()=>{
 const b=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try{
  for(const [name,w,h,backend] of [['phone',390,844,'cpu'],['desktop',1250,860,'gpu']]){
   if(process.env.FORMAT&&process.env.FORMAT!==name)continue;
   const p=await b.newPage({offline:!online,viewport:{width:w,height:h},isMobile:name==='phone',hasTouch:name==='phone'});
   const errors=[],web=[];
   p.on('pageerror',e=>{errors.push(e.message);console.log('TestFail',e.message)});
   p.on('request',r=>{if(/^https?:/.test(r.url()))web.push(r.url())});
   async function check(key){
    await p.waitForFunction(k=>typeof ready!=='undefined'&&ready&&cam&&s.nav===k&&s.view==='solid',key,{timeout:24000});
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
    const z=await p.evaluate(()=>{
     const gpu=EngineRenderer.active,ids=gpu?EngineRenderer.testIds():lastPick;
     let visible=0;for(let i=0;i<ids.length;i++)if(ids[i])visible++;
     return [gpu?'gpu':'cpu',s.nav,cam.vis.length,new Set(cam.vis.map(c=>c.id)).size,visible,document.documentElement.scrollWidth-innerWidth];
    });
    console.log('STUDY_ROUTE',name,...z);a(z[2]&&z[2]===z[3]&&z[4]>32&&z[5]<=1,JSON.stringify(z));
    a.equal(z[1],key);return z
   }
   let count=0;
   for(const [file,keys] of Object.entries(routes)){
    for(const key of keys){
     const target=base+file+'.html?renderer='+backend+'#mro/'+key+'/solid';
     console.log('OPEN',file,key);await p.goto(target);
     const stats=await check(key);a.equal(stats[0],backend);count++
    }
   }
   for(const module of ['hpt','lpt','drive','external','mount']){
    const home=base+'index.html?renderer='+backend;
    await p.goto(home);await p.waitForFunction(()=>typeof ready!=='undefined'&&ready&&cam);
    await p.locator('#moduleList [data-display="'+module+'-view"]').click();
    const links=p.locator('.study-jump a:visible');
    await links.first().waitFor();
    const hrefs=await links.evaluateAll(els=>els.map(e=>e.getAttribute('href')));
    for(const href of hrefs){
     const key=href.split('/')[1],file=href.split('.')[0];
     a(routes[file].includes(key),href);
    }
    await links.first().click();await check(hrefs[0].split('/')[1]);await p.goBack();
    if(module!=='mount')await p.waitForFunction(key=>typeof ready!=='undefined'&&ready&&s.displayKey===key,module+'-view')
   }
   a.deepEqual(errors,[]);if(!online)a.deepEqual(web,[]);console.log('ROUTES_PASS',name,count,errors.length,web.length);await p.close()
  }
 }finally{await b.close()}
})().catch(e=>{console.error('TestFail',e);process.exitCode=1});
