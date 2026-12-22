import assert from 'node:assert/strict';
import {monitorSimulation} from '../../../src/safety/simulation-safety.js';
import {setLanguage} from '../../../src/i18n/i18n.js';
import {simulationAlertStyle,updateSimulationAlert} from '../../../src/safety/simulation-alerts.js';
import {Simulation,simulationTimingSummary} from '../../../src/simulation/simulation.js';
import {createFixtureCollisionQuery} from '../../../src/safety/fixtures.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {createRotarySimulationProbe} from '../../../src/cam/rotary/rotary-collisions.js';
import {createIndexedSimulation} from '../../../src/cam/rotary/rotary-simulation.js';
import {createCylindricalSimulation} from '../../../src/cam/rotary/rotary-trace-simulation.js';
import {createRotaryVolume} from '../../../src/cam/rotary/rotary-volume.js';
import {cutterProfile} from '../../../src/tools/cutter.js';
import {stoppedLinearMotionDuration} from '../../../src/machines/machine-motion.js';
import {requiresToolChange} from '../../../src/postprocessors/program.js';

const kit={createRotaryVolume,createRotarySimulationProbe};
const engine={cutterProfile,Simulation,simulationTimingSummary,requiresToolChange,stoppedLinearMotionDuration,createFixtureCollisionQuery};
const p={tool:'flat',diameter:2,flute:8,reach:14,shankDiameter:4,step:1,safe:5,operation:'parallel',resolution:.5,
 feed:600,plunge:180,depth:1,allowance:0,margin:0,top:0,rpm:12000};
const machine={...defaultMachineProfile(),holderDiameter:8,holderLength:10};
const result={p,origin:{position:[0,0,0]},modelSize:[40,20,10],paths:[[[2,10,-1],[38,10,-1]]]};
const clamp={id:'a',name:'Side clamp',type:'box',x:20,y:10,z:14,width:2,depth:1,height:5,clearance:0};
const options={quality:'standard',machine};
function until(play,t,steps=10000){
 let i=0;
 while(!play.advance(t,steps,500)&&!play.safety?.paused)assert(++i<10000);
}
// A thin fixture, crossed entirely between the endpoints. Even a single
// advance to the end must stop before clearing material beyond the clamp.
const xyz=new Simulation(result,options),monitor=monitorSimulation(xyz,machine,[clamp]);
const done=xyz.plan.duration;
until(xyz,done);
assert(monitor.paused);assert.equal(monitor.event.component,'holder');assert.equal(monitor.event.name,clamp.name);
assert(Math.abs(xyz.position[0]-15)<1e-5);assert.equal(simulationAlertStyle(xyz).level,'collision');
// Changing the interface language updates the warning, preserves fixture data
// and cannot advance the simulation past the interrupted move.
{
 const fields=new Map(),doc={getElementById(id){
  if(!fields.has(id))fields.set(id,{dataset:{}});
  return fields.get(id);
 }};
 setLanguage('tr',{persist:false});
 updateSimulationAlert(xyz,doc);
 assert.equal(fields.get('sim-alert-title').textContent,'Otomatik duraklatıldı · Olası çarpışma');
 assert.match(fields.get('sim-alert-hit').textContent,/^Tutucu \/ Side clamp · X/);
 assert.equal(fields.get('sim-play').textContent,'▶ Simülasyonu sürdür');
 assert.equal(monitor.paused,true);
 setLanguage('en',{persist:false});
 updateSimulationAlert(xyz,doc);
 assert.equal(fields.get('sim-alert-title').textContent,'Auto-paused · Possible collision');
}
const t=xyz.time,volume=xyz.stock.removed;
until(xyz,done);assert.equal(xyz.time,t);assert.equal(xyz.stock.removed,volume);
until(xyz,t-.05);assert.equal(simulationAlertStyle(xyz).level,'near');assert(!monitor.paused);
until(xyz,done,1);assert(monitor.paused);assert(Math.abs(xyz.time-t)<1e-6);
monitor.resume();until(xyz,done);assert.equal(xyz.kind,'done');
const baseline=new Simulation(result,options);until(baseline,done);
assert.deepEqual(xyz.stock.heights,baseline.stock.heights);
xyz.reset();assert(!monitor.paused&&!monitor.event);
assert(Math.abs(monitor.check(p,[0,10,-1],[32,10,-1],'cut')-15/32)<1e-7);
monitor.resume();monitor.check(p,[15,10,-1],[32,10,-1],'cut');
assert(!monitor.paused);monitor.check(p,[32,10,-1],[5,10,-1],'cut');
assert(monitor.paused,'re-entry must stop even after acknowledgement');
const rapidFixture={...clamp,x:20,y:2,z:16};
const envelope=monitorSimulation(xyz,machine,[rapidFixture]);
assert.equal(envelope.check(p,[0,0,1],[20,20,1],'cut'),1);
assert(envelope.check(p,[0,0,1],[20,20,1],'rapid')<1);
assert(envelope.event.conservative&&envelope.event.obstacle==='fixture');
const incomplete=monitorSimulation(xyz,defaultMachineProfile());
assert(incomplete.tool(p).missing.includes('holder'));
assert.equal(simulationAlertStyle(xyz).level,'unknown');

// A rotating jaw sweeps through a stationary tip at an intermediate angle.
// Both endpoints clear the complete tool. Compare one seek with frame steps.
const config={shape:'cylinder',length:100,width:16,height:16,reverse:false};
const axis={side:'x-',maxFeed:900,acceleration:90,minAngle:-360,maxAngle:360,
 chuck:{diameter:50,length:20},jaws:{count:2,phase:0,depth:8,gripDiameter:20,width:2,height:3}};
const rotary={...machine,rotaryA:axis};
const op={toolNumber:1,id:1,name:'Probe',result};
const continuous={rotaryNC:{operations:[op],duration:4,safeZ:9,moves:[{
 kind:'index',operationIndex:0,a:[-44,0,9,0],b:[-44,0,9,180],start:0,end:4,rampSeconds:1
}]}};
function turn(){
 const play=createCylindricalSimulation(continuous,config,{quality:'standard',machine:rotary},kit,engine);
 monitorSimulation(play,rotary);return play;
}
const a=turn(),b=turn();
until(a,4);for(let k=1;k<=80&&!b.safety.paused;k++)until(b,k/20);
for(const play of [a,b]){
 assert(play.safety.paused);assert.equal(play.safety.event.obstacle,'jaws');
 assert.equal(play.safety.event.component,'cutter');assert(play.angle>75&&play.angle<90);
 assert.equal(play.stock.removed,0);
}
assert(Math.abs(a.time-b.time)<.0001);
const held=a.time;
assert(!a.advance(4));assert.equal(a.time,held);
a.safety.resume();until(a,4);assert.equal(a.time,4);
a.reset();until(a,4);assert(a.safety.paused);

// Nonzero G54 and a transfer from 0 to 180 degrees before the first cut.
const origin={position:[50,10,-4],axes:[[1,0,0],[0,1,0],[0,0,1]]};
const indexedOp={...op,result:{...result,origin,modelSize:[100,20,16],paths:[[[6,10,-1],[8,10,-1]]]}};
const program={p,origin,operations:[indexedOp]};
const indexed={rotaryNC:{groups:[{program,angle:180,indexSeconds:4,rampSeconds:1}],safeZ:9}};
const idx=createIndexedSimulation(indexed,config,{machine:rotary,quality:'standard'},kit,engine);
monitorSimulation(idx,rotary);until(idx,idx.plan.duration);
assert.equal(idx.safety.event.obstacle,'jaws');assert(idx.safety.paused);
assert(Math.abs(idx.angle-a.angle)<.001);assert(Math.abs(idx.time-a.time)<.0001);
assert.equal(idx.stock.removed,0);
console.log('PASS: first contact, stock and clock truncation, seek, resume, re-entry, missing holder, G54 and two A-axis playback clocks.');
