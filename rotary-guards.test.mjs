import assert from 'node:assert/strict';
import {createProgram,requiresToolChange} from './dist/program.js';
import {generate,rotateModel,gcodeLines} from './dist/engine.js';
import {demoFaces} from './dist/area.js';
import {simulationMotionSegments,Simulation,simulationTimingSummary} from './dist/simulation.js';
import {createFixtureCollisionQuery} from './dist/fixtures.js';
import {defaultMachineProfile} from './dist/machine-profile.js';
import {stoppedLinearMotionDuration} from './dist/machine-motion.js';
import {createRotaryVolume} from './dist/rotary-volume.js';
import {createIndexedSimulation} from './dist/rotary-simulation.js';
import {createRotaryProgram} from './dist/rotary-nc.js';
import {createIndexedGeometry,indexedDefaults,sweptRadius} from './dist/rotary-geometry.js';
import {rotaryFixtureRadius,checkRotaryCollisions} from './dist/rotary-collisions.js';
import {guardRotarySetup,rotaryGuardText} from './dist/rotary-guards.js';
const kit={rotaryFixtureRadius,checkRotaryCollisions,sweptRadius,createRotaryVolume};
const engine={createProgram,gcodeLines,requiresToolChange,simulationMotionSegments,createFixtureCollisionQuery,
 Simulation,simulationTimingSummary,stoppedLinearMotionDuration};
const model=demoFaces(),config={...indexedDefaults(model),length:50,width:40,height:40};
const machine={...defaultMachineProfile(),name:'Test',holderDiameter:22,holderLength:20,rotaryA:{
 maxFeed:300,acceleration:5,side:'x-',minAngle:-100,maxAngle:100,
 chuck:{length:24,diameter:80},jaws:{count:4,depth:8,width:8,height:10,phase:0,gripDiameter:40},
 tailstock:{diameter:42,length:26,tipLength:18,tipDiameter:20}
}};
const create=(c=config,m=machine)=>guardRotarySetup(c,m,kit,k=>rotaryGuardText(k,'en'));
const guard=create();
assert.equal(config.fixtureRadius,0);
assert.equal(guard.effective.fixtureRadius,40);
assert.equal(guard.sweepRadius,40);
assert.equal(guard.degreesPerMinute,300);
assert.equal(create({...config,fixtureRadius:55}).sweepRadius,55);
assert.equal(create(config,{}).hardware,false);
assert.match(create({...config,width:38}).note,/touch/);
assert.throws(()=>create({...config,width:42}),/overlap/);
assert.throws(()=>create({...config,shape:'cylinder',width:41,height:41}),/overlap/);
assert.equal(create({...config,shape:'cylinder'}).hardware,true);
for(const a of [-100,0,100])guard.angle(a);
for(const a of [-100.001,105])assert.throws(()=>guard.angle(a),/travel/);
const geometry=createIndexedGeometry(model,[0,0,0],guard.effective,rotateModel);
function op(angle,x=0){
 const v=geometry.pose(angle);
 const parameters=geometry.parameters({operation:'drill',rotaryAngle:angle,areaMode:'stock',tool:'drill',
  diameter:6,flute:24,reach:46,shankDiameter:7,plunge:155,rpm:3000,feed:200,resolution:.25,depth:1,safe:7,step:1,
  drillAngle:118,drillCycle:'simple',drillPeck:4,drillRetract:2,limitBottomRef:'custom',limitBottomOffset:0,
  drillHoles:[{kind:'manual',xy:[v.setup.originX+x,v.setup.originY]}],allowance:0,direction:'x',pathControl:'continuous'});
 return {id:angle,name:'Drill',toolNumber:1,parameters,angle,result:generate(v.model,parameters)};
}
const options={...config,postProcessor:'mach3',sweepRadius:guard.sweepRadius,guard,degreesPerMinute:300,acceleration:5};
const seq=(operations,opts={})=>createRotaryProgram(operations,{...options,...opts},engine);
assert.throws(()=>seq([op(0),op(90,-21)]),e=>e.rotaryHit?.part==='jaws'&&e.rotaryHit.index===2&&e.rotaryHit.angle===90);
assert.throws(()=>seq([op(0)],{sweepRadius:39}));
assert.throws(()=>seq([op(101)]),/travel/);
assert.throws(()=>seq([op(0)],{degreesPerMinute:301}));
assert.throws(()=>seq([op(0)],{guard:create(config,{...machine,holderLength:null})}),/holder/);
const safe=seq([op(0),op(90)]);
assert.equal(safe.safeZ,45);
assert.equal(safe.indexSeconds,19);
assert([...safe.lines()].includes('G1 A90.000 F300.000'));
for(const [a,t,expected] of [[90,.5,.625],[90,18.5,89.375],[1,Math.sqrt(.2),.5],[-90,1,-2.5]]){
 const sim=createIndexedSimulation({rotaryNC:seq([op(a)])},config,{machine,quality:'standard'},kit,engine);
 sim.advance(t);
 assert.equal(sim.kind,'index');
 assert(Math.abs(sim.angle-expected)<1e-6);
 assert.equal(sim.stock.removed,0);
}
console.log('PASS: machine limits, mounted grip, sweep, cutting collisions at NC preflight and accelerated A timeline.');
