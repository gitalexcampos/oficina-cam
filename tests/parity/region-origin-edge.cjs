// The corner is inside the bounding rectangle but outside the round button.
// A short movement crosses the boundary. Do not accept a different G54.
'use strict';
const assert=require('node:assert/strict');

require('./assembly-reference.cjs')({
 name:'region-origin-edge',
 file:__filename,
 ops:['parallel'],
 async check({page,by,hit,mode,record,region,progress,hasTouch,probe}){
  // This is a mouse-specific probe. Do not manufacture tablet drag events.
  assert.ok(probe&&mode==='classic'&&!hasTouch);
  await by('#sim-speed').press('Home');
  await region.scrollIntoViewIfNeeded();
  await progress.press('End');
  await page.waitForFunction(()=>sim.safety.paused&&!simPlaying&&!simFrame,null,{timeout:45000});
  await hit('#pick-zero');
  const selector='button.zero-handle[data-zero-plane="stock-top"][data-zero-point="4"]';
  const box=await by(selector).boundingBox();
  const watch=await page.evaluateHandle(selector=>{
   const button=document.querySelector(selector);
   const owner=sim;
   const job=result;
   const revision=projectRevision;
   const original=version;
   const events=[];
   const log=e=>events.push([e.type,e.target===button,e.isTrusted,e.target.id||e.target.tagName]);
   for(const key of ['pointerdown','gotpointercapture','pointerup','click'])document.addEventListener(key,log,true);
   return {
    contains:({x,y})=>document.elementFromPoint(x,y)===button,
    sample:()=>({events:events.splice(0),unchanged:pickingZero&&sim===owner&&result===job&&
     sim.safety.paused&&revision===projectRevision&&version===original}),
    close(){
     for(const key of ['pointerdown','gotpointercapture','pointerup','click'])document.removeEventListener(key,log,true);
    }
   };
  },selector);
  try{
   const point=d=>({x:box.x+box.width/2+d,y:box.y+box.height/2+d});
   for(const [a,b] of [[11,10],[10,11]]){
    const start=point(a);
    const end=point(b);
    const contains=p=>watch.evaluate((m,p)=>m.contains(p),p);
    assert.equal(await contains(start),a===10);
    assert.equal(await contains(end),b===10);
    await page.mouse.move(start.x,start.y);
    await page.mouse.down();
    await page.mouse.move(end.x,end.y);
    await page.mouse.up();
    const row=await watch.evaluate(m=>m.sample());
    console.log(mode,a,b,JSON.stringify(row));
    assert.ok(row.unchanged);
    const down=row.events.find(e=>e[0]==='pointerdown');
    const up=row.events.find(e=>e[0]==='pointerup');
    const captured=row.events.find(e=>e[0]==='gotpointercapture');
    assert.deepEqual(down.slice(0,3),['pointerdown',a===10,true]);
    assert.deepEqual(up.slice(0,3),['pointerup',false,true]);
    if(a===11){
     assert.equal(captured[3],'view');
     assert.equal(up[3],captured[3]);
    }
    assert.ok(!row.events.some(([kind,button])=>kind==='click'&&button));
    record.states.push({start,end,...row});
   }
  }finally{
   await watch.evaluate(m=>m.close());
   await watch.dispose();
  }
 }
}).catch(error=>{
 console.error(error);
 process.exitCode=1;
});
