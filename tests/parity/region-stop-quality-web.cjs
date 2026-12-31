// After a stop, only Tab navigation to Quality, its own three keys and
// Reset are allowed here. The original End is the only timeline request.
'use strict';
const assert=require('node:assert/strict');

module.exports=async({page,metrics,focus,press,settle,save,reset})=>{
 await focus('progress');
 await press('End');
 const first=await save('stop',1,0);
 const clock=()=>page.evaluate(()=>Array.from(window.detailProbe.playback_metrics()));
 const paused=await clock();
 for(let i=0;i<40&&(await metrics())[83]!==2;i++){
  await page.keyboard.press('Shift+Tab');
  await settle();
  assert.deepEqual(await clock(),paused,'Tab must not resume playback or change the stock');
 }
 let previous=first.v[39];
 for(const [key,state,quality] of [['Home','standard',0],['ArrowDown','detail',1],['End','finish',2]]){
  const before=await metrics();
  assert.deepEqual([before[83],before[89]],[2,0]);
  await page.keyboard.press(key);
  await settle();
  const {v,digest}=await save(state,quality,0);
  const live=await clock();
  assert.deepEqual([v[83],live[0],live[2],live[13]],[2,v[39],v[39],+(state!=='standard')]);
  if(state==='finish')assert.ok(v[39]<previous);
  else assert.equal(v[39],previous);
  if(state==='detail')assert.equal(digest,first.digest);
  previous=v[39];
 }
 await reset();
 const clean=await save('reset',2,0,0);
 assert.equal(clean.v[36],3);
 assert.ok(await page.evaluate(()=>window.detailProbe.heights().every(v=>v===0)));
};
