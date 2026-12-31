// Pause a real plunge before any automatic warning. Resume that voluntary
// pause only, then reset while material is still being removed.
'use strict';
const fs=require('node:fs');
const {join}=require('node:path');
const {createHash}=require('node:crypto');
const assert=require('node:assert/strict');
function watch(){
 const events=[];
 const button=document.getElementById('sim-play');
 const observer=new MutationObserver(()=>{
  const s=sim.stock;
  events.push({last:simLast,target:simTarget,time:sim.time,playing:simPlaying,paused:sim.safety.paused,
   kind:sim.kind,position:sim.position.slice(),index:sim.index,revision:s.revision,removed:s.removed,
   alert:!!sim.safety.event,speed:Number(document.getElementById('sim-speed').value)});
 });
 observer.observe(button,{attributes:true,attributeFilter:['data-playing']});
 return stop=>{
  if(stop)observer.disconnect();
  return events.slice();
 };
}
async function stable(){
 for(let i=0;i<4;i++)await new Promise(done=>requestAnimationFrame(done));
 const el=id=>document.getElementById('sim-'+id);
 const v=document.getElementById('view').getBoundingClientRect(),s=sim.stock;
 const bytes=await crypto.subtle.digest('SHA-256',s.heights);
 return {last:simLast,target:simTarget,time:sim.time,playing:simPlaying,paused:sim.safety.paused,
  kind:sim.kind,position:sim.position.slice(),index:sim.index,revision:s.revision,removed:s.removed,
  alert:!!sim.safety.event,speed:Number(el('speed').value),focus:document.activeElement.id,
  heights:Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join(''),
  boxes:['play','reset','timeline'].flatMap(id=>{const b=el(id).getBoundingClientRect();
    return [b.x-v.x,b.y-v.y,b.width,b.height]}),
  progress:Number(el('progress').value),
  labels:['time','position','volume','state','play','alert-title','alert-hit','percent','contact']
   .map(id=>el(id).hidden?'':el(id).textContent)};
}
module.exports=async({page,record,hit,probe,dir})=>{
 const manual={};
 const snap=async key=>{
  const s=await page.evaluate(stable);
  await page.waitForTimeout(220);
  const b=await page.evaluate(stable);
  assert.deepEqual(b,s,'motion after '+key);
  assert.ok(!s.playing&&!s.paused&&!s.alert&&s.time===s.target&&s.speed===1);
  if(!probe){
   const file=record.mode+'-'+key+'.png';
   const image=await page.locator('#view').screenshot();
   fs.writeFileSync(join(dir,file),image,{flag:'wx'});
   s.shot={file,hash:createHash('sha256').update(image).digest('hex')};
  }
  manual[key]=s;
 };
 const play=page.locator('#sim-play');
 await page.locator('#sim-speed').selectOption('1');
 await hit('#sim-reset');
 await snap('ready');
 assert.equal(manual.ready.time,0);
 const segment=async(key,threshold,stop)=>{
  const handle=await page.evaluateHandle(watch);
  assert.equal(await play.textContent(),'▶ Simular');
  if(!record.hasTouch&&key==='resume')await page.keyboard.press('Enter');
  else await hit('#sim-play');
  await page.waitForFunction(t=>simPlaying&&sim.time>=t||sim.safety.paused,threshold,{timeout:60000});
  assert.equal(await play.textContent(),'Ⅱ Pausar');
  if(stop==='reset')await hit('#sim-reset');
  else if(record.hasTouch)await hit('#sim-play');
  else await page.keyboard.press('Space');
  await snap(stop);
  const events=await handle.evaluate(f=>f(true));
  await handle.dispose();
  const active=events.filter(e=>e.playing);
  assert.ok(active.length>=3&&events.every(e=>!e.paused&&!e.alert));
  assert.equal(active[0].last,0);
  assert.equal(active[0].time,active[1].time);
  assert.ok(active.every(e=>e.speed===1&&e.target===e.time));
  assert.ok(active.slice(1).every((e,i)=>e.last>active[i].last));
  assert.ok(active.at(-1).removed>0&&active.at(-1).kind==='plunge');
  assert.ok(active.at(-1).time>=threshold);
  assert.ok(!events.at(-1).playing);
  manual[key]=events;
  console.log(record.mode,key,active.length,active.at(-1).time,active.at(-1).revision,
    'idle',events.length-active.length,manual[stop].time,manual[stop].revision);
 };
 await segment('start',5.4,'hold');
 assert.equal(manual.hold.time,manual.start.filter(e=>e.playing).at(-1).time);
 assert.equal(manual.hold.focus,'sim-play');
 await segment('resume',Math.max(6.2,manual.hold.time+.2),'reset');
 assert.equal(manual.resume[0].time,manual.hold.time);
 assert.equal(manual.reset.time,0);
 assert.equal(manual.reset.removed,0);
 assert.equal(manual.reset.heights,manual.ready.heights);
 assert.equal(manual.reset.revision,manual.resume.filter(e=>e.playing).at(-1).revision+1);
 return manual;
};
