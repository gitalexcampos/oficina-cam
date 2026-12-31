'use strict';
const assert=require('node:assert/strict');
// A source motion can be shared with the scene probe. No measured removal,
// hit, reached time or position from the recorded states is sent to Rust.
module.exports=function input(run,style){
 const {step,prefix:{motion,components,margin,complex,fixtures,missing}}=run;
 assert.equal(step,18);
 assert.equal(run.op,'parallel');
 assert.deepEqual([complex,fixtures,missing],[false,0,[]]);
 const [dwell,plunge,cut]=motion;
 assert.deepEqual([dwell.kind,dwell.start,dwell.end,dwell.a,dwell.b],style.dwell);
 assert.deepEqual(motion.map(s=>[s.kind,s.arc]),[['dwell',false],['plunge',false],['cut',false]]);
 assert.deepEqual(components.map(c=>[c.name,c.low,c.high,c.radius]),
  [['cutter',0,12,2],['shank',12,40,2],['holder',40,75,14]]);
 assert.equal(margin,1);
 assert.deepEqual(plunge.a,dwell.b);
 assert.deepEqual(plunge.b,cut.a);
 assert.deepEqual(cut.b,[69,3,-12.248]);
 const shank=components[1];
 const values=[step,shank.low,shank.high,shank.radius,margin,dwell.end,...dwell.a];
 for(const s of [plunge,cut]){
  const p=s.profile;
  values.push(...s.a,...s.b,s.start,s.end,p.length,p.entrySpeed,p.exitSpeed,p.peakSpeed,
   p.acceleration,p.accelerationTime,p.cruiseTime,p.accelerationDistance);
 }
 assert.equal(values.length,41);
 return values;
};
