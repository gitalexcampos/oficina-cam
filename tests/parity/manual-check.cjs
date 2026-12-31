'use strict';
const assert=require('node:assert/strict');
const pair=require('./viewport-pair.cjs');
const phases=[['start','hold'],['resume','reset']];
function clock(events){
 const active=events.filter(e=>e.playing);
 assert.equal(active[0].last,0);
 assert.deepEqual(events.slice(-2).map(e=>e.playing),[false,false]);
 assert.equal(events.length,active.length+2);
 const times=active.slice(1).map(e=>e.last);
 assert.ok(times.every((t,n)=>t>(times[n-1]??0)));
 assert.ok(events.at(-1).last>times.at(-1));
 return [...times,events.at(-1).last];
}
function prepare({r,hash,ref,put}){
 for(const [key] of phases){
  const data=new Float64Array(clock(r.manual[key]));
  put(r.mode+'-'+key+'.clock',Buffer.from(data.buffer));
 }
 for(const key of ['ready','hold','reset']){
  const shot=r.manual[key].shot;
  assert.equal(shot.file,r.mode+'-'+key+'.png');
  assert.equal(hash(ref(shot.file)),shot.hash);
 }
}
async function exercise({page,r,route,put,save,press,choose,settle,words}){
 const key=route+'-'+r.mode+'-';
 const metrics=()=>page.evaluate(()=>Array.from(window.detailProbe.playback_metrics()));
 await choose(1);
 await press('reset');
 await save(key+'ready');
 for(const [phase,end] of phases){
  const times=clock(r.manual[phase]);
  const idle=times.pop();
  if(phase==='resume'&&!r.hasTouch){
   await page.keyboard.press('Enter');
   await settle();
  }else await press('play');
  const start=await metrics();
  assert.ok(start[3]&&!start[4]&&start[1]===0);
  const data=await page.evaluate(times=>{
   const [words]=window.detailProbe.sample_ticks(new Float64Array(times));
   return Array.from(words);
  },times);
  words(key+phase+'.metrics',data);
  await settle();
  if(end==='hold'&&!r.hasTouch)await page.keyboard.press('Space');
  else await press(end==='hold'?'play':'reset');
  await settle();
  const stopped=await metrics();
  assert.deepEqual(stopped.slice(3,5),[0,0]);
  words(key+end+'-command.metrics',stopped);
  await page.evaluate(ms=>window.detailProbe.finish_pause(ms),idle);
  const frozen=await save(key+end);
  await page.waitForTimeout(220);
  await settle();
  assert.deepEqual(await metrics(),frozen);
  console.log('Manual',route,r.mode,end,times.length,frozen[2],frozen[10]);
 }
}
module.exports={prepare,exercise,measure:args=>require('./manual-measure.cjs')(args)};
