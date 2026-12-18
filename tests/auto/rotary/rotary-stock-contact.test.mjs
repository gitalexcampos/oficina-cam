import assert from 'node:assert/strict';
import {monitorSimulation} from '../../../src/safety/simulation-safety.js';
import {Simulation,simulationTimingSummary} from '../../../src/simulation/simulation.js';
import {createFixtureCollisionQuery} from '../../../src/safety/fixtures.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {createRotarySimulationProbe} from '../../../src/cam/rotary/rotary-collisions.js';
import {createIndexedSimulation} from '../../../src/cam/rotary/rotary-simulation.js';
import {createRotaryVolume} from '../../../src/cam/rotary/rotary-volume.js';
import {cutterProfile} from '../../../src/tools/cutter.js';
import {stoppedLinearMotionDuration} from '../../../src/machines/machine-motion.js';
import {requiresToolChange} from '../../../src/postprocessors/program.js';
const kit={createRotaryVolume,createRotarySimulationProbe};
const engine={cutterProfile,Simulation,simulationTimingSummary,requiresToolChange,stoppedLinearMotionDuration,createFixtureCollisionQuery};
const machine={...defaultMachineProfile(),holderDiameter:8,holderLength:10};
import {generate,rotateModel,gcodeLines} from '../../../src/cam/engine.js';
import {demoFaces} from '../../../src/cam/2d/area.js';
import {createIndexedGeometry,indexedDefaults,sweptRadius} from '../../../src/cam/rotary/rotary-geometry.js';
import {createRotaryProgram} from '../../../src/cam/rotary/rotary-nc.js';
import {createProgram} from '../../../src/postprocessors/program.js';
Object.assign(engine,{createProgram,gcodeLines});
const origin={position:[12,10,-10],axes:[[1,0,0],[0,1,0],[0,0,1]]};
const config={shape:'cylinder',length:24,width:20,height:20,reverse:false};
function run(tool,angle,quality,back=-2,shift=0){
 const p={tool,diameter:2,drillAngle:118,flute:4,reach:7,shankDiameter:2,operation:tool==='drill'?'drill':'parallel',top:0,resolution:.3,safe:6,step:.5,feed:600,plunge:180,rpm:10000,margin:0,allowance:0};
 const first=[12.031,10.031,-3],last=[12.031+shift,10.031,-3.8],result={p,origin,modelSize:[24,20,20],paths:[[first],[last]],pathEntryHeights:[2,back],pathRetractHeights:[6,2]};
 const indexedOp={toolNumber:1,id:1,name:'Probe',result},program={p,origin,modelSize:result.modelSize,operations:[indexedOp]};
 const indexed={rotaryNC:{groups:[{program,angle,indexSeconds:angle?4:0,rampSeconds:angle?1:0}],safeZ:16}};
 const idx=createIndexedSimulation(indexed,config,{machine,quality},kit,engine);
 monitorSimulation(idx,machine);
 let n=0;
 while(!idx.advance(idx.plan.duration,10000,1000)&&!idx.safety.paused)if(++n>1000)throw Error('timeout');
 const xyz=new Simulation(program,{machine,quality}); monitorSimulation(xyz,machine);
 while(!xyz.advance(xyz.plan.duration,10000,1000)&&!xyz.safety.paused)if(++n>1000)throw Error('timeout');

 const unsafe=shift!==0||back < -3;
 assert.equal(idx.safety.paused,unsafe,JSON.stringify({tool,angle,quality,back,shift}));
 assert.equal(xyz.safety.paused,unsafe);
 if(unsafe)assert.equal(idx.safety.event.component,'cutter');
}
for(const tool of ['flat','drill'])for(const angle of [0,45,90]){
 for(const quality of ['standard','detail','finish'])run(tool,angle,quality);
}
run('drill',90,'detail',-3.4);
run('drill',90,'detail',-2,.25);

// Regression: rounded 3D roughing moves enter an already cleared channel at
// 45 degrees. Three projected grid samples used to cause a false G0 stop.
const model=demoFaces(),box={...indexedDefaults(model),length:50,width:40,height:24,offsetY:1.5,offsetZ:-2,clearance:5,fixtureRadius:30};
const geo=createIndexedGeometry(model,[0,0,0],box,rotateModel);
{
 const operation='adaptive3d',angle=45;
 const pose=geo.pose(angle);
 const parameters=geo.parameters({operation,rotaryAngle:angle,areaMode:operation==='contours2d'?'silhouette':'stock',tool:operation==='parallel'?'ball':'flat',diameter:4,flute:45,reach:60,shankDiameter:4,plunge:155,rpm:12000,feed:800,resolution:.25,depth:2,safe:7,step:1,allowance:0,direction:'x',pathControl:'continuous',meshTolerance:.1,meshMode:'adaptive',contourHeight:'surface',adaptiveLoad:1,adaptiveFineStep:.5,adaptiveHelixDiameter:3,adaptiveRampAngle:3,faceExtension:2,faceMarginX:0,faceMarginY:0,facePattern:'zigzag',faceMultiPass:true,faceExtraPasses:1,faceZRef:'stock-top',faceZ:0});
 const result=generate(pose.model,parameters),op={id:1,name:'P',toolNumber:1,parameters,angle,result};
 const target={rotaryNC:createRotaryProgram([op],{...box,sweepRadius:sweptRadius(box),postProcessor:'mach3'},engine)};

 const sim=createIndexedSimulation(target,box,{quality:'detail',machine},kit,engine);
 monitorSimulation(sim,machine);
 for(const step of [10000,7]){
  sim.reset();
  let remaining=10000;
  while(!sim.advance(sim.plan.duration,step,1000)&&!sim.safety.paused)assert(--remaining);
  assert.equal(sim.safety.paused,false,JSON.stringify(sim.safety.event));
  assert.equal(sim.kind,'done');
  assert(sim.stock.removed>0);
 }
}
console.log('PASS: 3+1 re-entry at 3 angles and resolutions, real axial/lateral overtravel, indexed 3D roughing, rewind and replay.');
