// After the automatic stop select i1 and return. No Play or second End.
'use strict';
const assert=require('node:assert/strict');

module.exports=async({page,metrics,focus,press,settle,save,reset})=>{
 await focus('progress');
 await press('End');
 const first=await save('stop',1,0);
 const clock=()=>page.evaluate(()=>Array.from(window.detailProbe.playback_metrics()));
 const paused=await clock();
 for(let i=0;i<40&&(await metrics())[83]!==1;i++){
  await page.keyboard.press('Shift+Tab');
  await settle();
  assert.deepEqual(await clock(),paused,'Tab must not resume playback or change the stock');
 }
 let target=first.v[39];
 for(const [key,state,part] of [['ArrowDown','i1',1],['ArrowUp','whole',0]]){
  const before=await metrics();
  assert.deepEqual([before[83],before[88],before[89]],[1,1,0]);
  await page.keyboard.press(key);
  await settle();
  const {v}=await save(state,1,part);
  const live=await clock();
  assert.deepEqual([v[83],live[0],live[2],live[13]],[1,v[39],v[39],part]);
  if(part)assert.ok(v[39]<target&&v[97]===0);
  else assert.ok(v[39]===target&&v[97]>0);
  target=v[39];
 }
 await reset();
 const clean=await save('reset',1,0,0);
 assert.equal(clean.v[36],3);
 assert.ok(await page.evaluate(()=>window.detailProbe.heights().every(v=>v===0)));
};
