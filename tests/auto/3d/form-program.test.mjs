import test from 'node:test';
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {generate,gcode,parseSTL,fromWork} from '../../../src/cam/engine.js';
import {exportBinarySTL} from '../../../src/importers/stl-export.js';
import {Simulation,motionPlan} from '../../../src/simulation/simulation.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';
import {createProgram,programGcode} from '../../../src/postprocessors/program.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {machiningTimeSummary} from '../../../src/cam/time-estimate.js';

// A recessed tray with a sloping internal wall. The two stages must refer
// to the same setup even after a second program raises the shared safe Z.
const triangles=[];
function ring(x,z){return [[x,x,z],[36-x,x,z],[36-x,36-x,z],[x,36-x,z]];}
function quad(a,b,c,d){triangles.push([...a,...b,...c],[...a,...c,...d]);}
function band(a,b){a.forEach((v,i)=>quad(v,a[(i+1)%4],b[(i+1)%4],b[i]));}
band(ring(0,-10),ring(0,0));band(ring(0,0),ring(4,0));band(ring(4,0),ring(9,-7));
quad(...ring(9,-7));quad(...ring(0,-10).reverse());
const model=parseSTL(exportBinarySTL({triangles}));
const setup={marginX:0,marginY:0,bottomMargin:0,top:0,originRef:'stock',originZ:'stock-top',originPoint:0};
const toolNumber=33;
const tool={tool:'flat',name:'Topo reto 4 mm',toolNumber:1,diameter:4,flute:15,reach:25,shankDiameter:4,feed:960,plunge:120,rpm:15000,flutes:2};
const config={...setup,tool:'form',diameter:6,flute:15,flutes:2,reach:25,shankDiameter:6,feed:1250,plunge:180,rpm:16000,
 formProfile:{reference:'tip',points:[{r:2,z:0,bulge:Math.SQRT2-1},{r:3,z:1},{r:3,z:15}]},
 areaMode:'stock',meshMode:'adaptive',meshTolerance:.07,pathControl:'continuous',resolution:.25,
 step:.65,depth:.5,safe:5,allowance:.1,limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'stock-top',limitBottomOffset:-7,
 direction:'x',zPrecleared:false};
const relief={formRoughStepdown:1.5,formRoughAllowance:.2,formFinishNumber:toolNumber,formRoughTool:tool};
const finish=operation=>operation==='zContour'?{...config,operation,zSlopeMin:35,zSlopeMax:90,zRegion:[[1,1],[35,35]]}:{...config,operation,parallelAngle:25};
function save(parameters,name){
 return serializeProject({name,originalModel:model,modelName:'Perfil.stl',rotation:[0,0,0],setup,
  draft:{parameters,toolNumber},operations:[{parameters,toolNumber,id:1,name}],tools:[]});
}

for(const operation of ['parallel','zContour'])test('Form · '+operation+' · two-tool relief, restore, edit and simulate the exported sequence',()=>{
 const p=finish(operation),parameters={...p,...relief},name='Perfil-'+operation;
 assert.throws(()=>generate(model,p),/desbaste prévio/);
 const single=generate(model,{...p,zPrecleared:true});
 const saved=save(parameters,name),restored=parseProject(saved);
 const restoredParams=restored.operations[0].parameters;
 assert.equal(restoredParams.zPrecleared,false);
 assert.deepEqual(restoredParams.formProfile,p.formProfile);
 assert.equal(restoredParams.formRoughTool.diameter,4);
 const result=generate(restored.originalModel,restoredParams);
 const [first,last]=result.operations;
 assert.equal(result.toolChanges,1);
 assert.deepEqual(last.result.paths,single.paths);
 assert.equal(first.result.p.tool,'flat');
 assert.equal(last.result.p.tool,'form');
 assert.ok(result.formPrerough.layers>1);
 const edited=generate(model,{...parameters,formRoughStepdown:.8});
 assert.ok(edited.formPrerough.layers>result.formPrerough.layers);
 const entries=[{id:1,name,result,toolNumber}],program=createProgram(entries);
 const summary=machiningTimeSummary(entries,{machine:defaultMachineProfile()});
 assert.equal(summary.computed,1);
 assert.ok(summary.duration>0);
 const sim=new Simulation(program,{quality:'detail'}),reference=new Simulation(single,{quality:'detail'});
 assert.ok(sim.advance(sim.plan.boundaries[1].time,200000,Infinity));
 const preRemoved=sim.stock.removed;
 assert.ok(sim.advance(sim.plan.duration,200000,Infinity));
 assert.ok(preRemoved>0&&preRemoved<sim.stock.removed);
 assert.ok(reference.advance(reference.plan.duration,200000,Infinity));
 assert.equal(sim.stock.dx,reference.stock.dx);
 assert.deepEqual(sim.stock.heights,reference.stock.heights);
 assert.ok(Math.abs(sim.stock.removed-reference.stock.removed)<1e-5);
 const nc=programGcode(program);
 assert.match(nc,/T1\b/);
 assert.match(nc,/T33 M6|M6 T33/);
 const {moves}=ncMotionRecords(nc.split('\n')),segments=motionPlan(program).segments;
 assert.equal(moves.length,segments.length);
 moves.forEach(([mode,x,y,z],i)=>{
  const s=segments[i];
  assert.equal(mode,s.kind==='rapid'?'G0':'G1');
  assert.ok(fromWork([x,y,z],result.origin).every((v,k)=>Math.abs(v-s.b[k])<=.00051));
  if(s.kind==='rapid'&&(s.a[0]!==s.b[0]||s.a[1]!==s.b[1]))assert.ok(Math.min(s.a[2],s.b[2])>=p.safe);
 });
 assert.throws(()=>gcode(last.result),/sequência/);
 assert.throws(()=>motionPlan(first.result),/sequência/);
 assert.throws(()=>gcode({...single,pathArcs:[[]]}),/sequência/);
 assert.throws(()=>motionPlan({...single,pathEntryHeights:[-5]}),/sequência/);
 assert.throws(()=>createProgram([{result,toolNumber:1}]),/sequência/);
 for(const tamper of [ops=>ops.shift(),ops=>ops.reverse(),ops=>ops[0].result.paths[0][0][2]-=.5,
  ops=>ops[0].result.p.diameter=5,ops=>ops[1].result.pathContinues=[true]]){
  const bad=structuredClone(program);tamper(bad.operations);
  assert.throws(()=>programGcode(bad),/sequência/);
  assert.throws(()=>motionPlan(bad),/sequência/);
 }
 if(process.env.FORM_3D_DEMOS)writeFileSync(join(process.env.FORM_3D_DEMOS,name+'.ofcam'),saved);
});
test('Form · reject unsafe or incomplete two-tool configurations',()=>{
 const p={...finish('parallel'),...relief};
 for(const c of [{formRoughTool:null},{formRoughStepdown:0},{formFinishNumber:1},{formRoughAllowance:2},
  {formRoughTool:{...tool,diameter:6}},{formRoughTool:{...tool,flute:2}},{smoothPath:true},{parallelMultiLayer:true},{assemblyIds:[1]},{rotaryAngle:0}])
  assert.throws(()=>generate(model,{...p,...c}));
 assert.throws(()=>save({...p,formFinishNumber:8},'T8'),/sequência/);
 assert.throws(()=>generate(model,p,undefined,{fixtures:[{id:'box-1',name:'Clamp',type:'box',x:15,y:18,z:-1,width:5,depth:4,height:2}]}),/fixador/i);
});
