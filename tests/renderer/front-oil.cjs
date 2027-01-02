'use strict';
const assert=require('node:assert/strict');
// Exercise public deep links. Read the presented frame, including all sides
// of the twin nozzle pair, without changing the model or its camera.
module.exports=async function frontOil(p,url,save){
 await check('front-feed',['frontManifold','frontFeed','b1jet','b2jet','igbFeed']);
 await check('front-lines',['pressA','pressB','pressC','frontDrain','frontScav']);
 async function check(key,ids){
  const root='#mro/'+key+'/';
  const info=[];
  await p.goto(url+'?renderer=cpu&layers=0&bands=0'+root+'solid');
  for(const part of [null,...ids,null]){
   const route=root+(part?part+'/part/':'')+'solid';
   if(info.length)await p.evaluate(h=>{location.hash=h},route);
   await p.waitForFunction(({id,key})=>typeof ready!=='undefined'&&ready&&cam&&lastPick&&!drag&&!fastMode&&!queued&&!timer&&s.nav===key&&s.view==='solid'&&
     (id?s.scope==='part'&&s.part?.id===id:s.scope==='nav'),{id:part,key});
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   const d=await p.evaluate(names=>{
    const w=canvas.width,h=canvas.height;
    let l=w,t=h,r=-1,b=-1;const counts=new Map();
    for(let i=0;i<lastPick.length;i++){
     const index=lastPick[i]>>>12;if(!index)continue;
     const x=i%w,y=Math.floor(i/w);counts.set(index,(counts.get(index)||0)+1);
     l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y)
    }
    return {counts:names.map(id=>counts.get(byId[id].index)||0),n:counts.size,w,h,
      margin:Math.min(l,t,w-1-r,h-1-b),fill:+Math.max((r+1-l)/w,(b+1-t)/h).toFixed(3)}
   },ids);
   if(save)await save((key==='front-lines'?'lines-':'')+(part||'set'),d);
   assert.equal(d.n,part?1:ids.length,route+JSON.stringify(d));
   assert.deepEqual(d.counts.map(v=>v>0),ids.map(n=>!part||part===n),route);
   assert(d.margin>0&&d.fill>.70,route+JSON.stringify(d));
   info.push([part||'all',d.fill,d.margin])
  }
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(800);
  console.log(key==='front-feed'?'FORWARD_OIL_PASS':'FRONT_LINES_PASS',JSON.stringify(info));
 }
};
