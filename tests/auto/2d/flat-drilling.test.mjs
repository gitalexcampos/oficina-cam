import assert from 'node:assert/strict';
import test from 'node:test';
import {generate,gcode,validate} from '../../../src/cam/engine.js';
import {createProgram,programGcode,programGcodeLines,requiresToolChange,toolSignature} from '../../../src/postprocessors/program.js';
import {parseProject,serializeProject,validateOperationParameters} from '../../../src/projects/project.js';
import {motionPlan,Simulation} from '../../../src/simulation/simulation.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';

const model={size:[40,30,5],triangles:[[0,0,0,40,0,0,40,30,0],[0,0,0,40,30,0,0,30,0],
 [0,0,-5,40,0,-5,40,30,-5],[0,0,-5,40,30,-5,0,30,-5]]};
const tool={tool:'flat',diameter:4,flute:12,reach:20,flutes:2,shankDiameter:4,plunge:127,rpm:12000};
const base={...tool,top:0,safe:5,margin:4,limitTopRef:'stock-top',limitBottomRef:'model-bottom',resolution:.5};
const contour={...base,operation:'profile2d',areaMode:'silhouette',feed:1200,step:1,depth:2,direction:'x',allowance:0,
 profilePassMode:'single',profileWidth:0,profileTabs:false,meshMode:'adaptive',meshTolerance:.05};
const center=x=>({kind:'manual',xy:[x,10]});
const drill={...base,operation:'drill',areaMode:'stock',feed:127,drillCycle:'simple',drillAngle:180,
 drillHoles:[center(10),center(20)],drillRetract:1};
const plan=(p=drill,m=model)=>generate(m,p,undefined,{flatDrillAuthorized:true});
const entry=(result,toolNumber=8)=>({result,toolNumber,name:result.p.operation});

test('flat plunge and peck retain a flat tip and the explicit axial feed on every post',()=>{
 for(const drillCycle of ['simple','peck']){
  const result=plan({...drill,drillCycle,drillPeck:2});
  assert.equal(result.drilling.pointLength,0);
  assert.equal(result.p.tool,'flat');
  const depths=drillCycle==='simple'?[-5]:[-2,-4,-5];
  assert.deepEqual(result.paths.map(row=>row.at(-1)[2]),[...depths,...depths]);
  assert.deepEqual(result.pathRetractHeights,drillCycle==='simple'?[5,5]:[5,1,1,5,1,1]);
  const expected=motionPlan(result).segments.map(s=>[s.kind==='rapid'?'G0':'G1',...s.b,s.feed]);
  assert.ok(expected.filter(row=>row[0]==='G1').every(row=>row[4]===127));
  const sim=new Simulation(result,{quality:'finish'});
  while(!sim.advance(sim.plan.duration)){}
  const {heights,x0,y0,dx,dy,nx}=sim.stock;
  const floor=x=>heights[Math.floor((10-y0)/dy)*nx+Math.floor((x-x0)/dx)];
  assert.deepEqual([floor(10),floor(11.6),floor(12.4)],[-5,-5,0],'flat bottom out to the nominal radius');
  for(const postProcessor of ['mach3','mach4','linuxcnc','grbl','estlcam','masso']){
   const nc=gcode(result,{postProcessor,...(postProcessor==='masso'?{massoCycles:true}:{})});
   assert.doesNotMatch(nc,/\bG8[123]\b/);
   assert.deepEqual(ncMotionRecords(nc.split('\n')).moves,expected,postProcessor);
  }
 }
 assert.equal(plan({...drill,drillAngle:undefined}).drilling.pointLength,0);
});

test('a contour and plunge can share one T, without hiding real changes',()=>{
 const a=entry(generate(model,{...contour,safe:8})),b=entry(plan({...drill,drillCycle:'peck',drillPeck:2}));
 assert.equal(toolSignature(a.result.p),toolSignature(b.result.p));
 const program=createProgram([a,b]);
 assert.equal(program.toolChanges,0);
 assert.doesNotMatch(programGcode(program),/^T\d+ M6/m);
 assert.match(programGcode(program),/F127\.000/);
 assert.doesNotThrow(()=>programGcode(program,{postProcessor:'grbl'}));
 assert.equal(requiresToolChange(a,{...b,toolNumber:9}),true);
 for(const change of [{tool:'drill'},{diameter:3},{flute:10},{flutes:1},{reach:25},{shankDiameter:6},{holderDiameter:15}]){
  const other=entry({...a.result,p:{...a.result.p,...change}});
  assert.equal(requiresToolChange(other,b),true);
  assert.equal(requiresToolChange(b,other),true);
 }
});

test('a project preserves the cutter and axial intent without granting permission',()=>{
 const parameters={...drill,libraryToolId:'corn',flatDrillAuthorized:true};
 const project={name:'Test',modelName:'plate',originalModel:model,rotation:[0,0,0],setup:{},draft:{parameters,toolNumber:8},
  operations:[{id:1,name:'Contour',toolNumber:8,parameters:contour},{id:2,name:'Drill',toolNumber:8,parameters}],
  tools:[{...tool,toolNumber:8,name:'Corn teeth',id:'corn',feed:1200,drillAngle:180}]};
 const text=serializeProject(project),opened=parseProject(text),p=opened.operations[1].parameters;
 assert.doesNotMatch(text,/flatDrillAuthorized/);
 assert.equal(opened.tools[0].tool,'flat');
 assert.equal(opened.tools[0].feed,1200);
 assert.equal(opened.tools[0].drillAngle,undefined);
 assert.equal(p.libraryToolId,'corn');
 assert.equal(p.feed,127);
 assert.equal(p.plunge,127);
 assert.equal(p.drillAngle,180);
 assert.equal(requiresToolChange(...opened.operations),false);
 assert.throws(()=>generate(opened.originalModel,p),/Para furar com fresa plana, escolha/);
 assert.throws(()=>generate(model,parameters,undefined,{flatDrillAuthorized:1}),/Para furar com fresa plana, escolha/);
 assert.equal(Object.hasOwn(plan(parameters).p,'flatDrillAuthorized'),false);
 for(const patch of [{plunge:null},{feed:1200},{drillCycle:'dwell'},{drillAngle:118},{drillHoles:[{...center(8),radius:3}]}])
  assert.throws(()=>validateOperationParameters({...p,...patch},4));
 const incomplete={...parameters};
 delete incomplete.limitBottomRef;
 assert.throws(()=>validateOperationParameters(incomplete,4),/limites de usinagem/);
 const draft=parseProject(serializeProject({...project,draft:{parameters:incomplete,toolNumber:8}})).draft.parameters;
 assert.equal(draft.limitBottomRef,undefined);
 assert.throws(()=>plan(draft),/limites de usinagem/);
});

test('refuse incompatible cycles, cutters, feeds, stock limits, radii and overlaps',()=>{
 for(const patch of [
  ...['center','chipBreak','dwell','ream','countersink'].map(drillCycle=>({drillCycle})),
  ...['ball','tapered-flat','vbit','form','bull','face-mill','tapered-ball'].map(tool=>({tool})),
  {drillAngle:118},{drillKind:'center'},{drillTipDiameter:1},{cornerRadius:.5},{formProfile:{}},{flutes:0},{shankDiameter:NaN},
  {feed:undefined},{plunge:undefined},{plunge:0},{plunge:1200},
  {feed:.0001,plunge:.0001},{rpm:0},{flute:4},{reach:3},{flute:5,shankDiameter:7},{flute:5,reach:5,holderDiameter:8},
  {rotaryAngle:0},{assemblyIds:['part']},{cylinderTrace:{}},{rotaryFinish:{}},
  {safe:.9},{safe:.9999},{drillRetract:0},{limitBottomOffset:-.001},{limitBottomRef:'spoilboard',limitBottomOffset:.1},
  {limitBottomRef:undefined},{limitBottomRef:'custom'},{limitBottomRef:'custom',limitBottomOffset:null},
  {drillCycle:'peck',drillPeck:0},{drillHoles:[center(10),center(13)]},{drillHoles:[center(-3)]},
  {drillHoles:[{...center(10),kind:'step'}]},{drillHoles:[{...center(10),kind:'step',radius:2.01}]}
 ])assert.throws(()=>plan({...drill,...patch}),undefined,JSON.stringify(patch));
 assert.throws(()=>plan(drill,{...model,assemblyParts:[]}));
 assert.throws(()=>validate({...drill,drillHoles:[{kind:'dxf',xy:[10,10],radius:1.99}]},{...model,dxf:{}}),/diâmetro/);
 assert.doesNotThrow(()=>plan({...drill,drillHoles:[{...center(10),kind:'step',radius:2}]}));
 const offset=plan({...drill,originZ:'custom',originZValue:.0006});
 assert.ok(offset.paths[0].at(-1)[2]>=-5,'round inward when G54 Z has a fractional zero');
 assert.doesNotThrow(()=>generate(model,{...drill,tool:'drill',drillAngle:118,limitBottomRef:undefined,limitTopRef:undefined}));
});

test('reject changed flat rows and feeds before exporting any program line',()=>{
 for(const change of [
  r=>r.paths[0][1][0]++,r=>r.pathEntryHeights[0]=0,r=>r.pathRetractHeights[1]=0,
  r=>r.pathFeeds=[1200,1200],r=>r.p.feed=r.p.plunge=1200,r=>r.drilling.pointLength=1,
  r=>r.p.tool='drill',r=>r.limits.bottom=-3
 ]){
  const r=plan(structuredClone(drill));
  change(r);
  assert.throws(()=>gcode(r));
  assert.throws(()=>programGcodeLines(createProgram([entry(r)])).next());
 }
});
