// Observe published frames after real Reset and Play inputs. Never resume a collision.
// The active tick's rAF timestamp is simLast, or simLastDraw after present() stops it.
'use strict';
const fs=require('node:fs');
const {join}=require('node:path');
const {createHash}=require('node:crypto');
const assert=require('node:assert/strict');

function observe(){
 const by=id=>document.getElementById(id);
 const frames=[],pending=[];
 const play=by('sim-play');
 const rect=id=>{
  const r=by(id).getBoundingClientRect(),v=by('view').getBoundingClientRect();
  return [r.x-v.x,r.y-v.y,r.width,r.height];
 };
 let prev=-1,digest;
 function published(){
  const s=sim.stock,event=sim.safety.event;
  if(prev!==s.revision){
   prev=s.revision;
   digest=crypto.subtle.digest('SHA-256',s.heights).then(b=>
    Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join(''));
  }
  const frame={now:sim.safety.paused?simLastDraw:simLast,target:simTarget,last:simLast,
   time:sim.time,playing:simPlaying,paused:sim.safety.paused,kind:sim.kind,index:sim.index,
   position:sim.position.slice(),revision:s.revision,removed:s.removed,heights:null,
   speed:Number(by('sim-speed').value),tool:by('sim-show-tool').checked,
   alert:event?[event.component,event.obstacle,event.collision,event.fraction,event.gap]:null,
   progress:Number(by('sim-progress').value),focus:document.activeElement.id,
   boxes:['sim-play','sim-reset','sim-timeline'].map(rect),
   labels:['sim-time','sim-position','sim-volume','sim-state','sim-play','sim-alert-title',
    'sim-alert-hit','sim-percent','sim-contact'].map(id=>by(id).hidden?'':by(id).textContent)};
  frames.push(frame);
  pending.push(digest.then(value=>{frame.heights=value}));
 }
 published();
 const observer=new MutationObserver(published);
 observer.observe(play,{attributes:true,attributeFilter:['data-playing']});
 return async()=>{observer.disconnect();await Promise.all(pending);return frames};
}
module.exports=async({page,record,hit,probe,dir})=>{
 const series=[];
 const speeds=record.mode==='classic'?[50,1]:record.mode==='landscape'?[200]:[10];
 for(const speed of speeds){
  await hit('#sim-reset');
  await page.waitForFunction(()=>!simPlaying&&!sim.safety.paused&&sim.time===0&&simTarget===0);
  const selector=page.locator('#sim-speed');
  if(Number(await selector.inputValue())!==speed)await selector.selectOption(String(speed));
  assert.equal(await page.locator('#sim-play').textContent(),'▶ Simular');
  const id=record.mode+'-'+speed;
  const capture=async state=>{
   if(probe)return;
   const data=await page.locator('#view').screenshot();
   fs.writeFileSync(join(dir,id+'-'+state+'.png'),data,{flag:'wx'});
   return createHash('sha256').update(data).digest('hex');
  };
  const reset=await capture('reset');
  const observeHandle=await page.evaluateHandle(observe);
  await hit('#sim-play');
  await page.waitForFunction(()=>sim.safety.paused||sim.time>=sim.plan.duration-1e-7,null,{timeout:60000});
  const frames=await observeHandle.evaluate(f=>f());
  await observeHandle.dispose();
  const pause=await capture('pause');
  const [ready,start,first]=frames,end=frames.at(-1);
  if(probe)console.log(JSON.stringify({speed,n:frames.length,ready,start,first,
   partial:frames.filter(f=>Math.abs(f.target-f.time)>1e-7).length,
   near:frames.find(f=>f.alert&&!f.paused),last:frames.at(-2),end}));
  assert.equal(ready.time,0);
  assert.equal(ready.playing,false);
  assert.equal(start.playing,true);
  assert.equal(start.last,0);
  assert.equal(first.time,0);
  assert.ok(first.now>0);
  assert.ok(frames.slice(1,-1).every(f=>f.playing&&!f.paused));
  assert.ok(frames.every(f=>f.speed===speed&&f.tool&&f.heights.length===64));
  assert.ok(end.paused&&!end.playing&&end.last===0&&end.time===end.target);
  assert.deepEqual(end.alert.slice(0,3),['shank','stock',true]);
  assert.equal(end.index,2);
  assert.ok(end.now>first.now);
  assert.ok(await page.evaluate(()=>!simFrame&&sim.safety.paused));
  series.push({id,speed,reset,pause,frames});
 }
 return series;
};
