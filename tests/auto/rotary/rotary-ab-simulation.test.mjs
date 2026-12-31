import test from 'node:test';
import assert from 'node:assert/strict';
import {demoFaces} from '../../../src/cam/2d/area.js';
import {generate,rotateModel,gcodeLines} from '../../../src/cam/engine.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {stoppedLinearMotionDuration} from '../../../src/machines/machine-motion.js';
import {createProgram,requiresToolChange} from '../../../src/postprocessors/program.js';
import {Simulation,simulationTimingSummary} from '../../../src/simulation/simulation.js';
import {createIndexedGeometry,indexedDefaults,sweptRadius} from '../../../src/cam/rotary/rotary-geometry.js';
import {createRotaryProgram} from '../../../src/cam/rotary/rotary-nc.js';
import {createRotaryVolume} from '../../../src/cam/rotary/rotary-volume.js';
import {createIndexedSimulation,indexedTimingSummary,indexedFrame,rotaryTimingMachine,rotaryViewPoint} from '../../../src/cam/rotary/rotary-simulation.js';
import {createCylindricalSimulation,cylindricalFrame} from '../../../src/cam/rotary/rotary-trace-simulation.js';
import {projectViewDirection} from '../../../src/ui/view-cube.js';
import {cutterProfile} from '../../../src/tools/cutter.js';
import {updateSimulationAlert} from '../../../src/safety/simulation-alerts.js';

const machineA={...defaultMachineProfile(),rotaryA:{minAngle:-360,maxAngle:360,side:'x-',maxFeed:500,acceleration:90}};
const machineB={...machineA,rotaryA:{...machineA.rotaryA,orientation:'B'}};
const kit={createRotaryVolume,indexedFrame,rotaryViewPoint};
const engine={requiresToolChange,createProgram,gcodeLines,Simulation,simulationTimingSummary,stoppedLinearMotionDuration,cutterProfile};
const seek=(sim,t=sim.plan.duration)=>{
 for(let i=0;i<500;i++)if(sim.advance(t,5000,250))return;
 assert.fail('incomplete playback');
};
test('B uses a proper rotation, including the sign of the transverse coordinate, independent of output aliases',()=>{
 const p=[-11,4,8];
 assert.deepEqual(rotaryViewPoint(p,{...machineA,rotaryA:{...machineA.rotaryA,outputAxis:'B'}}),p);
 assert.deepEqual(rotaryViewPoint(p,{...machineB,rotaryA:{...machineB.rotaryA,outputAxis:'A'}}),[-4,-11,8]);
 assert.deepEqual(rotaryViewPoint([3,0,-2],machineB),[0,3,-2]);
 const a={...machineB,axes:{x:{maxFeed:128},z:{acceleration:50}}};
 const local=rotaryTimingMachine(a);
 assert.deepEqual(local.axes,{y:{maxFeed:128},z:{acceleration:50}});
 assert.deepEqual(a.axes,{x:{maxFeed:128},z:{acceleration:50}});
});

test('two indexed bores preserve stock and timing agrees with the physical longitudinal motor',()=>{
 const source=demoFaces();
 const config={...indexedDefaults(source),length:50,width:40,height:24,offsetY:1.5,offsetZ:-2,clearance:5};
 const geometry=createIndexedGeometry(source,[0,0,0],config,rotateModel);
 const entries=[0,90].map((angle,i)=>{
  const view=geometry.pose(angle);
  const parameters=geometry.parameters({operation:'drill',rotaryAngle:angle,areaMode:'stock',tool:'drill',
   diameter:6,flute:45,plunge:155,rpm:3000,feed:200,resolution:.25,depth:1,safe:7,step:1,
   drillAngle:118,drillCycle:'peck',drillPeck:4,drillRetract:2,limitBottomRef:'custom',limitBottomOffset:0,
   drillHoles:[{kind:'manual',xy:[view.setup.originX+(i?9:-11),view.setup.originY]}],
   allowance:0,direction:'x',pathControl:'continuous'});
  return {id:i+1,name:'Drill',toolNumber:1,parameters,angle,result:generate(view.model,parameters)};
 });
 const seq=createRotaryProgram(entries,{...config,sweepRadius:sweptRadius(config),postProcessor:'mach3'},engine);
 const play=machine=>{
  const sim=createIndexedSimulation({rotaryNC:seq},config,{machine,quality:'standard'},kit,engine);
  assert.equal(indexedTimingSummary(seq,machine,engine).duration,sim.plan.duration);
  seek(sim);
  assert.equal(sim.kind,'done');
  return sim;
 };
 const limit={maxFeed:110,acceleration:20};
 const a=play({...machineA,axes:{x:limit}});
 const b=play({...machineB,axes:{y:limit}});
 assert.equal(a.plan.duration,b.plan.duration);
 assert.ok(a.stock.removed>0);
 assert.equal(a.stock.removed,b.stock.removed);
 assert.deepEqual(a.stock.cells,b.stock.cells);
 assert.ok(b.plan.duration>play({...machineB,axes:{x:limit}}).plan.duration+4);
 const local=b.position.map((q,i)=>q-b.result.origin.position[i]);
 assert.deepEqual(b.machinePoint(local),[0,9,b.plan.safeZ]);
});

test('cylindrical cut and alarm use physical work coordinates without rotating the underlying volume twice',()=>{
 const config={shape:'cylinder',width:20,height:20,length:40,reverse:false};
 const p={tool:'flat',diameter:2,flute:9};
 const operations=[{id:1,toolNumber:1,name:'Trace',result:{p}}];
 const moves=[{a:[-12,0,9,0],b:[8,0,9,90],operationIndex:0,kind:'cut',start:0,end:5}];
 const source={rotaryNC:{operations,moves,duration:5,safeZ:15,config}};
 const play=machine=>createCylindricalSimulation(source,config,{machine,quality:'standard'},kit,engine);
 const a=play(machineA),b=play(machineB);
 seek(a);seek(b);
 assert.deepEqual(b.machinePoint(b.position),[0,8,9]);
 assert.equal(b.angle,90);
 assert.ok(b.stock.removed>0);
 assert.deepEqual(a.stock.cells,b.stock.cells);
 const elements={};
 const doc={getElementById(id){return elements[id]??={dataset:{}};}};
 b.safety={paused:true,tool:()=>({missing:[],mounted:p}),event:{collision:true,component:'cutter',obstacle:'chuck'}};
 updateSimulationAlert(b,doc);
 assert.match(elements['sim-alert-hit'].textContent,/X0\.00 Y8\.00 Z9\.00 B90\.00°$/);
});

test('stock, tool, paths, mesh and hardware stay registered in a B top view at +90 degrees',()=>{
 const config={shape:'box',length:40,width:20,height:12,reverse:false};
 const origin=[20,10,-6],view={model:{},angle:0,setup:{originX:20,originY:10,originZValue:-6}};
 const sim={config,kind:'cut',rotation:Math.PI/2,angle:90,result:{origin:{position:origin}},
  plan:{groups:[{program:{operations:[{result:{p:{flute:9}}}]}}],safeZ:15},view,frame:indexedFrame};
 const labels=[];
 const ctx=new Proxy({measureText:()=>({width:52}),fillText:text=>labels.push(text)},{get:(t,k)=>t[k]??(()=>{})});
 let tip,jaw,path,voxel,mesh;
 const renderer={draw:(_,v,body,w,h,opts)=>{voxel=body([8,5,2]);assert.equal(opts.lightAngle,-Math.PI/2);}};
 const host={machine:machineB,ctx,W:840,H:560,showTool:true,stock:true,visual:{lightAngle:0},
  zoom:1,panX:0,panY:0,yaw:0,pitch:Math.PI/2,roll:0,projectViewDirection,
  hardware:{bounds:[],paint:(_,world)=>{jaw=world([8,-2,5]);}},
  drawTool:project=>{tip=project([28,8,-1]);},paths:(_,project)=>{path=project([28,8,-1]);},
  drawModel:(_,point)=>{mesh=point([28,15,-4]);}};
 const frame=indexedFrame(sim,view,renderer,host);
 // The camera reframes a new pose from these, without drawing it.
 assert.deepEqual(frame.center,[0,0,0]);
 const across=frame.points.map(p=>projectViewDirection(p,0,Math.PI/2,0)[0]);
 const down=frame.points.map(p=>projectViewDirection(p,0,Math.PI/2,0)[1]);
 const span=list=>Math.max(...list)-Math.min(...list);
 const fit=Math.min((host.W-frame.padding[0])/span(across),(host.H-frame.padding[1])/span(down));
 assert.ok(Math.abs(fit-frame.scale)<1e-9);
 const [low,high]=frame.model;
 low.forEach((v,i)=>assert.ok(Math.abs(v+high[i])<1e-9,'the turning envelope is centered on the axis'));
 const expected=[host.W/2+2*frame.scale,host.H/2-8*frame.scale,5];
 const close=p=>p.forEach((v,i)=>assert.ok(Math.abs(v-expected[i])<1e-7));
 [tip,jaw,path,voxel].forEach(close);
 cylindricalFrame({...sim,cylindrical:true},renderer,{...host,stock:false});
 close(mesh);
 assert.deepEqual(labels,['B  90°','B  90°']);
});
