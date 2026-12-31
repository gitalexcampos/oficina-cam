// The only time inputs come from the rAF clock of the real portable run.
// No expected time, target, volume, height map or alert is sent to egui.
'use strict';
const assert=require('node:assert/strict');
module.exports=async({page,mode,tablet,read,write,route,press,focus,park,metrics,settle,save})=>{
 const frame=async()=>page.evaluate(()=>Array.from(window.detailProbe.playback_metrics()));
 const check=(v,playing)=>{
  assert.equal(v.length,17);
  assert.deepEqual(v.slice(3,5),[+playing,0]);
  assert.ok(v[0]<6.5&&v[0]===v[2]);
  assert.deepEqual(v.slice(13),[-1,-1,-1,1]);
 };
 await page.evaluate(()=>window.detailProbe.control_clock(true));
 const speed=()=>page.evaluate(()=>window.detailProbe.panel()[14]);
 for(let i=0;i<40&&await speed()!==3;i++)await press('Shift+Tab');
 assert.equal(await speed(),3);
 await press('Home');
 check(await frame(),false);
 await focus('progress');
 for(let i=1;i<=18;i++){
  await press('ArrowRight');
  assert.equal((await metrics())[40],i);
 }
 await save('advance',1,0,18);
 for(const [state,field,key,q,part] of [
  ['i1','region','ArrowDown',1,1],
  ['whole','region','ArrowUp',1,0],
  ['standard','quality','Home',0,0],
 ]){
  const ticks=read(mode+'-'+state+'.ticks').toString().trim().split(/\s+/).map(Number);
  assert.ok(ticks.length>=2&&ticks.every((t,i)=>Number.isFinite(t)&&t>0&&(!i||ticks[i-1]<t)));
  const ready=await frame();check(ready,false);
  const [x,y,w,h]=await page.evaluate(()=>Array.from(window.detailProbe.play_boxes().slice(0,4)));
  assert.ok(w>0&&h>0);
  if(tablet)await page.touchscreen.tap(x+w/2,y+h/2);
  else await page.mouse.click(x+w/2,y+h/2);
  await park();await settle();
  const start=await frame();check(start,true);
  assert.deepEqual(start.slice(0,3),[ready[0],0,ready[2]]);
  const trace=await page.evaluate(t=>{
   const [data,labels]=window.detailProbe.sample_ticks(new Float64Array(t));
   const states=[];
   for(let i=0;i<data.length;i+=18+2*data[i+17])states.push(Array.from(data.slice(i,i+17)));
   return {states,labels};
  },ticks);
  assert.equal(trace.states.length,ticks.length);
  for(const [i,v] of trace.states.entries()){
   check(v,true);
   assert.equal(v[1],ticks[i]);
   assert.equal(trace.labels.split('\n')[i].split('\t')[5],'Sem alerta no trecho');
  }
  await settle();
  const last=trace.states.at(-1);
  assert.ok(last[2]>ready[2]);
  await focus(field);
  assert.deepEqual(await frame(),last,'late tick on Tab');
  write(mode+'-'+state+'.'+route+'.before',trace.states.map(v=>v.join(' ')).join('\n'));
  await press(key);
  const after=await frame();check(after,false);
  assert.equal(after[0],last[0]);
  assert.equal(after[1],0);
  await page.evaluate(()=>window.detailProbe.control_clock(false));
  await settle();await settle();
  await page.evaluate(()=>window.detailProbe.control_clock(true));
  assert.deepEqual(await frame(),after);
  await save(state,q,part,after[12]);
 }
};
