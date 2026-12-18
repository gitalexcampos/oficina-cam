import assert from 'node:assert/strict';
import {demoAdaptive3D} from '../../../src/cam/adaptive/adaptive-3d.js';
import {generate,gcode,validate,validatedHybridStops} from '../../../src/cam/engine.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {motionPlan} from '../../../src/simulation/simulation.js';
import {expandModalNC,ncMotionRecords} from '../../helpers/nc-test-parser.mjs';

const model=demoAdaptive3D(),machine=defaultMachineProfile();
const params={operation:'adaptive3d',adaptiveEngagement:true,tool:'flat',
 diameter:4,flute:18,step:1,meshMode:'adaptive',meshTolerance:.1,resolution:.3,
 feed:800,plunge:120,rpm:12000,safe:8,depth:2,allowance:.2,marginX:0,marginY:0,
 top:0,direction:'x',areaMode:'stock',adaptiveLoad:.8,adaptiveFineStep:0,
 adaptiveHelixDiameter:2,adaptiveRampAngle:3};

function run(options,mode){
 const input={...params,...options},before=structuredClone(input);
 const result=generate(model,input);
 assert.deepEqual(input,before,'mode resolution must leave the saved parameters unchanged');
 assert.equal(result.p.pathControl,mode==='continuous'?'continuous':'exact');
 assert.equal(result.adaptive3d.strategy,'engagement');
 if(mode==='hybrid'){
  assert.ok(result.pathExactStops?.length);
  assert.deepEqual(validatedHybridStops(result),result.pathExactStops);
 }else{
  assert.equal(result.pathExactStops,undefined);
  assert.equal(validatedHybridStops(result),null);
 }

 // Decode the modal command in effect at every XY destination independently
 // of the simulator. Comments mentioning a mode must not count as commands.
 const lines=gcode(result,{postProcessor:'mach3'}).split('\n');
 const modes=[],cuts=[];
 let active;
 for(const raw of expandModalNC(lines)){
  const block=raw.replace(/\([^)]*\)/g,'').trim();
  const command=block.match(/\bG6[14]\b/)?.[0];
  if(command){active=command;modes.push(command);}
  if(/^G1 X/.test(block))cuts.push(active);
 }
 const initial=mode==='continuous'?'G64':'G61';
 assert.equal(modes[0],initial);
 assert.equal(modes.at(-1),initial);
 if(mode==='hybrid')assert.ok(cuts.includes('G64')&&cuts.includes('G61'));
 else assert.ok(modes.every(code=>code===initial));

 const plan=motionPlan(result,machine),lateral=plan.segments.filter(s=>s.kind==='cut');
 assert.ok(cuts.length>0);
 assert.deepEqual(lateral.map(s=>s.motionGeometry.exactStop?'G61':'G64'),cuts);
 for(const [i,s] of lateral.entries())if(cuts[i]==='G61')assert.ok(s.motion.exitSpeed<1e-8);
 const records=ncMotionRecords(lines);
 if(mode==='continuous'){
  // Rounding may leave a lip. Rapid arrival stays above the blank on
  // both layers, and only the commanded plunge feed crosses its top.
  const approaches=plan.segments.filter(s=>s.kind==='plunge');
  assert.ok(approaches.length>=2);
  assert.ok(approaches.every(s=>s.a[2]>=result.limits.stockTop+.5&&s.feed===params.plunge));
  assert.ok(records.moves.every(([code,,,z])=>code!=='G0'||z>=.5));
  assert.equal(records.moves.filter(([code,,,z,feed])=>code==='G1'&&z<0&&feed===params.plunge).length,approaches.length);
 }
 return {records,cuts,stops:result.pathExactStops,seconds:plan.duration};
}

// The global path-control preference must not silently opt an older project
// into continuous machining, or override a mode explicitly chosen here.
const exact=run({adaptiveMotion:'exact',pathControl:'continuous'},'exact');
const hybrid=run({adaptiveMotion:'hybrid'},'hybrid');
const continuous=run({adaptiveMotion:'continuous',pathControl:'exact'},'continuous');
assert.deepEqual(run({pathControl:'continuous'},'exact'),exact);
assert.deepEqual(run({adaptiveHybrid:true},'hybrid'),hybrid);
assert.ok(continuous.seconds>0&&Number.isFinite(continuous.seconds));

for(const adaptiveMotion of [null,false,1,'','G64','Continuous','other']){
 assert.throws(()=>generate(model,{...params,adaptiveMotion}),/Adaptativo 3D|movimento/i);
}
for(const [adaptiveMotion,adaptiveHybrid] of [['exact',true],['continuous',true],['hybrid',false]]){
 assert.throws(()=>generate(model,{...params,adaptiveMotion,adaptiveHybrid}),/Adaptativo 3D|movimento/i);
}
for(const operation of ['adaptive3d','parallel']){
 const other={...params,operation,adaptiveEngagement:false};
 assert.doesNotThrow(()=>validate(other,model));
 for(const adaptiveMotion of ['exact','continuous','hybrid']){
  assert.throws(()=>generate(model,{...other,adaptiveMotion}),/Adaptativo 3D|movimento/i);
 }
}
console.log('PASS: 3D adaptive motion modes, legacy compatibility, Mach3 commands and simulator stops.');
