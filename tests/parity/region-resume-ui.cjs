// First explicit continuation only. Start and first tick are measured
// between paints. Only the stopped states are paired against screenshots.
'use strict';
const assert=require('node:assert/strict');

function inputs(r){
 const {motion}=r.setup;
 assert.equal(motion.findIndex(s=>s.arc),31);
 const tail=motion.slice(3,31);
 const feeds=tail.flatMap((s,i)=>{
  const m=r.segments[i+3],p=s.profile,prev=motion[i+2];
  assert.deepEqual([s.kind,s.arc,m.link,m.microLift,m.smoothLoop,m.operation,m.path],['cut',false,false,false,false,0,0]);
  assert.deepEqual([s.start,s.a],[prev.end,prev.b]);
  return [...s.a,...s.b,s.start,s.end,p.length,p.entrySpeed,p.exitSpeed,p.peakSpeed,
   p.acceleration,p.accelerationTime,p.cruiseTime,p.accelerationDistance];
 });
 assert.ok(feeds.length===448&&feeds.every(Number.isFinite));
 assert.equal(r.trace.reason,'second-stop');
 assert.deepEqual(r.trace.clicks,[{trusted:true,paused:true,playing:false,time:r.states[0].time}]);
 assert.ok(r.trace.ticks.length===2&&r.trace.ticks.every(v=>Number.isFinite(v)&&v>0));
 assert.ok(r.trace.frames.every(s=>s.requestedTarget<tail.at(-1).end&&s.speed===1));
 return [['feeds',feeds],['ticks',r.trace.ticks]].map(([ext,data])=>[r.mode+'.'+ext,data.join(' ')+'\n']);
}

function verify(r,route,get,check){
 for(const [file,values] of inputs(r))assert.equal(get(file).toString(),values);
 const lines=get(r.mode+'.'+route+'.resume').toString().trimEnd().split(/\r?\n/);
 assert.equal(lines.length,4);
 return [r.states[0],r.trace.start,...r.trace.frames].map((s,i)=>{
  const [nums,...words]=lines[i].split('\t');
  const v=nums.split(' ').map(Number);
  assert.ok(v.length===21&&v.every(Number.isFinite));
  check('clock-'+i,v.slice(0,17),[s.target,s.last,s.time,+s.playing,+s.paused,3,s.index,...s.position,
   s.revision,s.volume,s.progress,+s.hit.collision,s.hit.fraction,s.hit.gap,s.speed]);
  check('labels-'+i,words,[...s.texts.slice(0,5),s.alertTitle,s.alertHit,s.texts[5],s.contact]);
  if(i===0||i===3)check('button-'+i,v.slice(17),r.states[i===0?0:1].playBox);
  return {v,words};
 });
}
module.exports={inputs,verify};
