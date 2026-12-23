import {test} from 'node:test';
import assert from 'node:assert/strict';
import {demoFaces} from '../../../src/cam/2d/area.js';
import {generate,rotateModel,gcodeLines} from '../../../src/cam/engine.js';
import {reliefMesh} from '../../../src/images/heightmap.js';
import {createProgram,requiresToolChange,validateControllerProgram,validateMach4Tools} from '../../../src/postprocessors/program.js';
import {getPostProcessor,postRotaryLines} from '../../../src/postprocessors/post-processors.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';
import {getProjectUnit,setProjectUnit,resolveOutputUnit} from '../../../src/ui/units.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {stoppedLinearMotionDuration} from '../../../src/machines/machine-motion.js';
import {Simulation,simulationTimingSummary} from '../../../src/simulation/simulation.js';
import {createFixtureCollisionQuery} from '../../../src/safety/fixtures.js';
import {cutterProfile} from '../../../src/tools/cutter.js';
import {createIndexedGeometry,indexedDefaults,sweptRadius} from '../../../src/cam/rotary/rotary-geometry.js';
import {createRotaryProgram} from '../../../src/cam/rotary/rotary-nc.js';
import {createIndexedSimulation,indexedTimingSummary,indexedFrame} from '../../../src/cam/rotary/rotary-simulation.js';
import {rotarySurfacePaths} from '../../../src/cam/rotary/rotary-surface.js';
import {createCylindricalProgram} from '../../../src/cam/rotary/rotary-trace-plan.js';
import {createCylindricalSimulation} from '../../../src/cam/rotary/rotary-trace-simulation.js';
import {createRotaryVolume} from '../../../src/cam/rotary/rotary-volume.js';
import * as guards from '../../../src/cam/rotary/rotary-guards.js';
import * as collisions from '../../../src/cam/rotary/rotary-collisions.js';

const engine={generate,createProgram,requiresToolChange,gcodeLines,getPostProcessor,postRotaryLines,
 validateControllerProgram,validateMach4Tools,createFixtureCollisionQuery,cutterProfile,
 Simulation,simulationTimingSummary,stoppedLinearMotionDuration};
const kit={...guards,...collisions,sweptRadius,indexedFrame,createRotaryVolume};
const rotation=[0,0,0];
const machine={...defaultMachineProfile(),rotaryA:{side:'x-',minAngle:-180,maxAngle:180,maxFeed:650,acceleration:90,continuous:true}};

function fixture(indexed){
 const originalModel=indexed?demoFaces():reliefMesh({width:3,height:3,tones:Uint8Array.of(0,80,0,0,255,0,0,80,0),
  alpha:new Uint8Array(9).fill(255)},1,{widthMM:6,baseMM:4,reliefMM:1,samples:65,invert:false});
 const project={originalModel,rotation,setup:{top:0},tools:[],machine};
 const operation=(id,name,parameters)=>({id,name,parameters,selected:true,toolNumber:2});
 if(indexed){
  const rotary=project.rotary={...indexedDefaults(originalModel),width:38,height:24,length:50,offsetY:1.5,offsetZ:-2};
  const geo=createIndexedGeometry(originalModel,rotation,rotary,rotateModel);
  project.operations=[90,-90].map((angle,i)=>{
   const {originX,originY}=geo.pose(angle).setup;
   return operation(i+1,'Bore '+angle,{operation:'drill',rotaryAngle:angle,areaMode:'stock',tool:'drill',
    diameter:6,flute:45,plunge:155,rpm:3000,feed:200,resolution:.25,depth:1,safe:7,step:1,
    drillAngle:118,drillCycle:'peck',drillPeck:4,drillRetract:2,limitBottomRef:'custom',limitBottomOffset:0,
    drillHoles:[{kind:'manual',xy:[originX+(i?9:-8),originY]}],allowance:0,direction:'x',pathControl:'continuous'});
  });
 }else{
  project.workbench='continuous';
  project.operations=[operation(1,'Spiral',{operation:'parallel',areaMode:'stock',tool:'ball',diameter:2,flute:12,
   reach:16,shankDiameter:2,feed:540,plunge:75,rpm:13000,top:0,safe:5,direction:'x',step:.6,resolution:.2,depth:1,allowance:0,
   rotaryFinish:{mode:'model',strategy:'spiral',step:.875,diameter:14,length:34,offsetX:1.25,offsetY:.25,offsetZ:-.125,
    angle:-16.25,reverse:true,clearance:3.5,scallop:.2,tolerance:.1,depth:1,prepared:true}})];
 }
 const {parameters,name,toolNumber}=project.operations[0];
 return {...project,draft:{parameters,name,toolNumber}};
}

function calculate({originalModel,rotation,rotary,machine,postProcessor,operations}){
 if(rotary){
  const geo=createIndexedGeometry(originalModel,rotation,rotary,rotateModel);
  const entries=operations.map(op=>{
   const parameters=geo.parameters(op.parameters),angle=parameters.rotaryAngle;
   return {...op,parameters,angle,result:generate(geo.pose(angle).model,parameters)};
  });
  return createRotaryProgram(entries,{...rotary,rotaryA:machine.rotaryA,sweepRadius:sweptRadius(rotary),postProcessor},engine);
 }
 const entries=operations.map(op=>{
  const p=op.parameters,{paths,stats}=rotarySurfacePaths(originalModel,p);
  return {...op,result:{p,paths,modelSize:originalModel.size,surfaceStats:stats}};
 });
 return createCylindricalProgram(entries,machine,kit,engine,'en',postProcessor);
}

function simulate(plan,project){
 const config=project.rotary??plan.config,options={quality:'standard',machine:project.machine};
 const create=project.rotary?createIndexedSimulation:createCylindricalSimulation;
 const sim=create({rotaryNC:plan},config,options,kit,engine);
 const duration=project.rotary?indexedTimingSummary(plan,project.machine,engine).duration:plan.duration;
 assert.equal(sim.plan.duration,duration);
 let attempts=0;
 while(!sim.advance(duration,5000,250))assert.ok(++attempts<100);
 assert.ok(sim.stock.removed>0);
 return {duration,removed:sim.stock.removed,cells:sim.stock.cells};
}

const near=(a,b,tol=2.6e-7)=>assert.ok(Math.abs(a-b)<=tol,a+' vs '+b);
// Decode the final controller text, including modal moves after the first peck.
// A is never wrapped. Transform back to the rotating workpiece to compare the
// actual tool centre, not just the G20/G21 words. G93 is inverse minutes.
// G94 feed times below exclude acceleration and are independent of the app clock.
function replay(nc,plan,unit,reverse,mountedY=false){
 const events=[],indices=[],cuts=plan.moves?.filter(m=>m.kind==='cut')??[];
 let scale,mode,motion,feed,absolute=false,cut=0,pecks=0,seconds=0,indexSeconds=0,xyz=[0,0,plan.safeZ],a=0;
 for(const line of nc.split('\n')){
  const words={};
  for(const [,key,number] of line.replace(/\([^)]*\)/g,'').matchAll(/([A-Z])(-?[\d.]+)/g)){
   const n=Number(number);
   if(key!=='G'){words[key]=n;continue;}
   if(n===20||n===21){
    assert.equal(n,unit==='in'?20:21);
    scale=n===20?25.4:1;
   }
   if(n===90)absolute=true;
   if(n===93||n===94)mode=n;
   if(n===0||n===1)motion=n;
   assert.ok(![2,3,91].includes(n),line);
  }
  // Undo the physical +90° installation on emitted words, including
  // modal omissions. A DDCS 3.1 machine can still address it as A.
  if(mountedY){
   const {X,Y}=words;
   delete words.X;delete words.Y;
   if(X!==undefined)words.Y=-X;
   if(Y!==undefined)words.X=Y;
   if(plan.postProcessor!=='ddcs31'){
    assert.ok(!('A' in words),line);
    if('B' in words)words.A=words.B;
   }else assert.ok(!('B' in words),line);
  }
  if(!['X','Y','Z','A'].some(k=>k in words))continue;
  assert.ok(absolute&&scale&&(mode===93||mode===94)&&[0,1].includes(motion),line);
  const next=['X','Y','Z'].map((key,i)=>key in words?words[key]*scale:xyz[i]);
  const angle=words.A??a,da=Math.abs(angle-a);
  const distance=Math.hypot(...next.map((x,i)=>x-xyz[i]));
  if('F' in words)feed=words.F;
  if(mode===93){
   assert.ok(motion===1&&words.F>0&&cuts[cut],line);
   const m=cuts[cut++];
   next.forEach((x,i)=>near(x,m.b[i]));
   assert.equal(angle,m.b[3]);
   near(60/feed,m.end-m.start,1e-10);
   seconds+=60/feed;
  }else if('A' in words){
   assert.ok(motion===1&&next[2]>=plan.safeZ-1e-9&&distance===0,line);
   assert.equal(feed,plan.rate);
   indexSeconds+=60*da/feed;
   indices.push(angle);
  }else if(motion===1){
   const mmPerMin=feed*(plan.postProcessor==='ddcs31'?1:scale);
   near(mmPerMin,plan.cylindrical?75:200);
   if(!plan.cylindrical){
    // Both bores start at radius 19, retract 2 mm above the opening
    // between 4 mm pecks and finish exactly at the rotary centreline.
    assert.equal(angle,pecks<5?90:-90);
    near(next[0],pecks<5?-8:9);near(next[1],0);
    near(xyz[2],21);near(next[2],[15,11,7,3,0][pecks%5]);
    pecks++;
   }
   seconds+=60*distance/mmPerMin;
  }
  const phi=(reverse?1:-1)*angle*Math.PI/180,[x,y,z]=next;
  events.push({motion,mode,angle,point:[x,y*Math.cos(phi)-z*Math.sin(phi),z*Math.cos(phi)+y*Math.sin(phi)]});
  xyz=next;a=angle;
 }
 assert.equal(mode,94);
 assert.ok(xyz[2]>=plan.safeZ-1e-9);
 assert.equal(cut,cuts.length);
 assert.deepEqual(indices,plan.cylindrical?[0]:[90,-90]);
 if(plan.cylindrical){
  assert.equal(a,-3240);
  assert.ok(cut>600&&seconds>300);
 }else{
  assert.equal(pecks,10);
  near(indexSeconds,45);near(indexSeconds,plan.indexSeconds,1e-10);
  near(seconds,2*60*(6+10+14+18+21)/200,1e-5);
 }
 return {events,seconds};
}

for(const mountedY of [false,true])for(const indexed of [true,false])for(const postProcessor of ['mach3','mach4','linuxcnc','fluidnc','ddcs31','masso']){
 test(postProcessor+(mountedY?' · B/Y · ':' · A/X · ')+(indexed?'3+1 peck drilling':'9-turn rotary finishing')+' · four project / NC unit combinations',t=>{
  const previous=getProjectUnit(),source={...fixture(indexed),postProcessor},files=new Map();
  if(mountedY)source.machine={...machine,rotaryA:{...machine.rotaryA,orientation:'B',...(postProcessor==='ddcs31'?{outputAxis:'A'}:{})}};
  t.after(()=>setProjectUnit(previous));
  let reference,maxError=0;
  for(const display of ['mm','in'])for(const output of ['mm','in']){
   const units={display,output};
   setProjectUnit(display);
   const saved=serializeProject({...source,units});
   setProjectUnit(display==='in'?'mm':'in');
   const doc=parseProject(saved);
   assert.deepEqual(doc.units,units);
   assert.deepEqual(doc.machine.rotaryA,source.machine.rotaryA);
   assert.equal(serializeProject(doc),saved);
   assert.deepEqual(doc.originalModel.size,source.originalModel.size);
   setProjectUnit(doc.units.display);
   const plan=calculate(doc),outputUnit=resolveOutputUnit(doc.units);
   const nc=[...plan.lines({outputUnit,language:'en'})].join('\n');
   if(files.has(output))assert.equal(nc,files.get(output));
   files.set(output,nc);
   const sim=simulate(plan,doc);
   const trace=replay(nc,plan,output,(doc.rotary??plan.config).reverse,mountedY);
   reference??={sim,trace};
   assert.deepEqual(sim,reference.sim);
   near(trace.seconds,reference.trace.seconds,1e-5);
   assert.equal(trace.events.length,reference.trace.events.length);
   for(const [i,event] of trace.events.entries()){
    const other=reference.trace.events[i];
    assert.equal(event.motion,other.motion);
    assert.equal(event.mode,other.mode);
    assert.equal(event.angle,other.angle);
    maxError=Math.max(maxError,Math.hypot(...event.point.map((x,j)=>x-other.point[j])));
   }
   // 8 fractional inch places. XY nearest, Z rounded up for clearance.
   assert.ok(maxError<3.2e-7,maxError);
  }
  t.diagnostic(reference.sim.duration.toFixed(6)+' s · '+reference.sim.removed.toFixed(3)+' mm³ · '+reference.trace.events.length+' moves · max drift '+maxError+' mm');
 });
}
