'use strict';
require('node:fs').mkdirSync('evidence',{recursive:true});
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||chromium.executablePath(),headless:true,args:['--disable-dev-shm-usage']});try{
 for(const [name,path] of [['formal-v110',process.argv[2]||'v1.10-stable.html'],['release-v111',process.argv[3]||'index.html']]){
  const ctx=await b.newContext({viewport:{width:1363,height:936},offline:true,deviceScaleFactor:1}),p=await ctx.newPage(),errors=[],external=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url())});
  await p.goto(pathToFileURL(path).href+'?renderer=cpu&layers=0&bands=0');
  await p.waitForFunction(()=>typeof ready!=='undefined'&&ready&&lastPick,{},{timeout:60000});
  const start=await p.evaluate(()=>({view:s.view,scope:s.scope,buffer:[canvas.width,canvas.height],pixels:lastPick.reduce((n,id)=>n+!!id,0),gpu:EngineRenderer.active,overflow:document.body.scrollWidth-innerWidth,network:navigator.onLine}));assert(!start.network&&!start.gpu&&start.pixels>10000&&!start.overflow);
  const box=await p.locator('#model').boundingBox(),x=box.x+box.width*.48,y=box.y+box.height*.5;
  await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+45,y+12,{steps:4});await p.mouse.up();await p.waitForFunction(()=>!drag&&Math.abs(s.yaw+.57)>.1);
  await p.evaluate(()=>Nav.show('hr-3',null,{scope:'nav',view:'solid'}));await p.waitForFunction(()=>s.nav==='hr-3'&&s.view==='solid');await p.waitForTimeout(400);
  const target=await p.evaluate(()=>{const w=canvas.width,h=canvas.height,r=canvas.getBoundingClientRect();for(let y=0;y<h;y+=3)for(let x=0;x<w;x+=3){const code=lastPick[y*w+x],slot=code&4095;if((code>>>12)!==byId.hr3.index||slot>=byId.hr3.row.n||lastPick[y*w+x+1]!==code)continue;const cx=r.left+(x+.5)*r.width/w,cy=r.top+(y+.5)*r.height/h;if(document.elementFromPoint(cx,cy)===canvas)return {x:cx,y:cy,slot,key:'hr3:'+slot,code}}return null});assert(target);
  await p.mouse.click(target.x,target.y);await p.waitForFunction(key=>viewportPick?.p.id==='hr3'&&viewportPick.slot===key,target.slot);
  if(name==='release-v111'){
   await p.locator('[data-pickaction="hide-instance"]').click();await p.waitForFunction(k=>removedSlots.has(k),target.key);
   await p.waitForFunction(code=>lastPick&&!lastPick.includes(code),target.code);await p.locator('[data-removed-action="toggle"]').click();await p.locator('[data-removed-key="'+target.key+'"]').click();await p.waitForFunction(()=>removedSlots.size===0);
  }else{
   await p.locator('[data-pickaction="hide"]').click();await p.waitForFunction(()=>s.hidden.has('hr3'));await p.locator('[data-pickaction="restore"]').click();await p.waitForFunction(()=>!s.hidden.has('hr3'));
  }
  for(const view of ['half','cross','explode','solid']){await p.locator('[data-view="'+view+'"]').click();await p.waitForFunction(v=>s.view===v,view);await p.waitForTimeout(250);assert(await p.evaluate(()=>lastPick.some(id=>id!==0)))}
  assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
  console.log('OFFLINE VERIFIED',name,JSON.stringify(start),'pick',target.key,'external',external.length);
  await p.locator('#scene').screenshot({path:'evidence/offline-'+name+'.png'});await ctx.close()
 }
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
