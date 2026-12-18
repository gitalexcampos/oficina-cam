import assert from 'node:assert/strict';
import {fixture} from '../../helpers/adaptive-2d-benchmark-fixtures.mjs';
import {generate,gcode,validatedHybridStops} from '../../../src/cam/engine.js';
import {sweptStock,certifyTransferEngagement} from '../../../src/cam/adaptive/adaptive-2d.js';
import {adaptiveLinkSweepIsClear} from '../../../src/cam/adaptive/adaptive-2d-links.js';
import {createCavityGeometry} from '../../../src/cam/3d/cavity.js';
import {motionPlan,simulationTimingSummary} from '../../../src/simulation/simulation.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';
import {ncMotionRecords,ncDuration} from '../../helpers/nc-test-parser.mjs';

const {model,p:base}=fixture(true),machine=defaultMachineProfile();
const p={...base,adaptive2dStrategy:'engagement',adaptive2dMotion:'hybrid',adaptive2dHelixDiameter:2};
const project=parameters=>({name:'Pocket',modelName:'Island',originalModel:model,rotation:[0,0,0],setup:{},
 draft:{parameters,toolNumber:1},operations:[{id:1,name:'Pocket',parameters,toolNumber:1}],tools:[]});
const checkProgress=events=>{
 const steps=events.filter(e=>e.fraction!==undefined).map(e=>e.fraction);
 assert.ok(steps.length>=3);assert.equal(steps[0],0);assert.equal(steps.at(-1),1);
 assert.ok(steps.every((v,i)=>Number.isFinite(v)&&(!i||v>=steps[i-1])));
};
const times=[];
for(const adaptive2dStrategy of ['engagement','trochoidal','auto']){
 const parameters={...p,adaptive2dStrategy},file=serializeProject(project(parameters));
 assert.equal(JSON.parse(file).version,20);
 const state=parseProject(file),events=[];
 for(const op of [state.draft,...state.operations]){
  assert.equal(op.parameters.adaptive2dStrategy,adaptive2dStrategy);
  assert.equal(op.parameters.adaptive2dMotion,'hybrid');
  assert.equal(op.parameters.adaptive2dHelixDiameter,2);
 }
 const r=generate(state.originalModel,state.operations[0].parameters,e=>events.push(e),{machine});
 checkProgress(events);
 const a=r.adaptive2d,code=gcode(r),boundary=createCavityGeometry(model,p);
 assert.deepEqual(a.layers,[-1.3,-2]);assert.equal(a.remainingBeyondTolerance,0);
 assert.equal(a.entryOrbitDiameter,2);assert.equal(a.engagementTargetDegrees.toFixed(3),'60.000');
 assert.ok(a.hybrid.blended>0);assert.equal(validatedHybridStops(r),r.pathExactStops);
 assert.match(code,/^G54 G61$/m);assert.match(code,/^G64$/m);
 if(adaptive2dStrategy==='trochoidal')assert.ok(a.trochoidal.cycles>0);
 const lines=code.split(/\r?\n/),nc=ncMotionRecords(lines);
 assert.ok(Math.abs(ncDuration(lines)-motionPlan(r,machine.rapidFeed).duration)<1e-6);
 const plan=motionPlan(r,machine);
 const segments=plan.segments.filter(m=>m.kind!=='dwell');
 assert.equal(segments.length,nc.moves.length);
 assert.ok(Math.abs(plan.duration-simulationTimingSummary(r,machine).duration)<1e-6);
 times.push(plan.duration);
 for(const [i,m] of segments.entries()){
  assert.ok(m.b.every((v,k)=>Math.abs(v-nc.moves[i][k+1])<1e-7));
  if(m.kind==='rapid'&&Math.hypot(m.a[0]-m.b[0],m.a[1]-m.b[1])>.0001)assert.equal(m.b[2],p.safe);
 }
 const bounds={min:[0,0],max:[25,20]};
 let stock,entries=0;
 for(const [i,row] of r.paths.entries()){
  const ramp=r.pathRampEnds[i];
  if(ramp){stock=sweptStock(2,{stockBounds:bounds},bounds);entries++;}
  for(let j=1;j<row.length;j++){
   const from=row[j-1],to=row[j],x=from.slice(0,2),y=to.slice(0,2);
   assert.ok(boundary.segmentClearance(x,y)>=2.204-1e-9);
   if(ramp){
    assert.ok(from[2]-to[2]<=Math.hypot(x[0]-y[0],x[1]-y[1])*Math.tan(4*Math.PI/180)+1e-8);
    if(from[2]!==row.at(-1)[2]||to[2]!==row.at(-1)[2])continue;
   }else assert.ok(adaptiveLinkSweepIsClear(stock,x,y,2)||certifyTransferEngagement(stock,x,y,2,60,1));
   stock.accept(x,y);
  }
 }
 assert.equal(entries,2);
 const damaged={...r,pathExactStops:r.pathExactStops.slice(1)};
 assert.equal(validatedHybridStops(damaged),null);assert.doesNotMatch(gcode(damaged),/^G64$/m);
}
assert.ok(times[2]<=times[0]+1e-6);
for(const mode of ['exact','continuous']){
 const r=generate(model,{...p,adaptive2dMotion:mode});
 assert.equal(r.p.pathControl,mode);assert.equal(validatedHybridStops(r),null);
 assert.doesNotMatch(gcode(r),mode==='exact'?/\bG64\b/:/\bG61\b/);
}
for(const invalid of [{adaptive2dMotion:'unknown'},{adaptive2dStrategy:'missing'},{operation:'contours2d'},{step:2.01},{step:.04},{adaptive2dHelixDiameter:3.3},{adaptive2dHelixDiameter:0}]){
 assert.throws(()=>generate(model,{...p,...invalid}));
}
assert.throws(()=>serializeProject(project({...p,adaptive2dStrategy:'other'})));
const legacy=parseProject(serializeProject(project(base))).operations[0].parameters;
assert.equal(legacy.adaptive2dStrategy,undefined);assert.equal(legacy.adaptive2dMotion,undefined);
const events=[];
generate(model,{...base,operation:'contours2d',contourMultiLayer:true},e=>events.push(e));
checkProgress(events);
const first=base.areaCavities[0],second={...first,seed:[37,8],bounds:{min:[30,0],max:[55,20]},
 loops:first.loops.map(loop=>loop.map(([x,y])=>[x+30,y]))};
const pair={size:[55,20,2.2],triangles:[...model.triangles,...model.triangles.map(t=>t.map((v,i)=>i%3===0?v+30:v))]};
const ev=[],both=generate(pair,{...p,areaCavities:[first,second]},e=>ev.push(e),{machine});
assert.equal(both.adaptive2d.regionCount,2);checkProgress(ev);
assert.ok(validatedHybridStops(both));assert.ok(both.paths.some(path=>path[0][0]>30));
for(const m of motionPlan(both,machine).segments){
 if((m.a[0]<28)!==(m.b[0]<28))assert.ok(m.a[2]===p.safe&&m.b[2]===p.safe&&m.kind==='rapid');
}
// A confined channel should exercise the other branch of automatic mode.
// A pure adaptive candidate serves as the time reference for the same entry.
{
 const w=35,h=9,loop=[[0,0],[w,0],[w,h],[0,h]];
 const channel={size:[w,h,2.2],triangles:[[0,0,-2.2,w,0,-2.2,w,h,-2.2],[0,0,-2.2,w,h,-2.2,0,h,-2.2]]};
 const params={...p,depth:2,meshTolerance:.2,step:1.5,adaptive2dHelixDiameter:3,
  areaCavities:[{loops:[loop],bounds:{min:[0,0],max:[w,h]},seed:[4.5,h/2],planeZ:0}]};
 const auto=generate(channel,{...params,adaptive2dStrategy:'auto'}),adaptive=generate(channel,params);
 assert.equal(auto.adaptive2d.layoutsCompared,2);
 assert.equal(auto.adaptive2d.selectedStrategy,'auto');
 assert.ok(auto.adaptive2d.trochoidal.cycles>0);
 assert.ok(simulationTimingSummary(auto,machine).duration<simulationTimingSummary(adaptive,machine).duration);
}
console.log('Planar roughing strategies, engagement, layers, project compatibility, hybrid Mach3, progress and separate pockets OK.');
