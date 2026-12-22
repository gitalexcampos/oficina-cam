import test from 'node:test';
import assert from 'node:assert/strict';
import {generate,gcode,fromWork,normalize} from '../../../src/cam/engine.js';
import {leadErrors,leadGeometryKey} from '../../../src/cam/leads/options.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';
import {drawingContourLines} from '../../../src/cam/2d/profile-lines.js';
import {readDXF,prepareDXFDrawing,dxfStockModel,dxfPaths} from '../../../src/importers/dxf.js';
import {motionPlan} from '../../../src/simulation/simulation.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';

const line=(x,y,X,Y)=>[0,'LINE',10,x,20,y,11,X,21,Y];
const drawing=[0,'SECTION',2,'HEADER',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'ENTITIES',
 ...line(0,30,80,30),...line(0,0,80,0),...line(20,60,50,60),...line(20,12,45,12),
 ...line(48,42,0,42),0,'ENDSEC',0,'EOF',''].join('\n');
const model=dxfStockModel(prepareDXFDrawing(readDXF(drawing),{unit:'mm',thickness:18,name:'Leads.dxf'}));
const byY=y=>dxfPaths(model.dxf).find(l=>l.chains[0][0][1]===y).id;
const lines=drawingContourLines(model.dxf);
const tool={id:'dovetail',name:'Dovetail 12',toolNumber:42,tool:'dovetail',diameter:12,
 dovetailAngle:14,neckDiameter:6,neckLength:4,flute:8,shankDiameter:8,reach:25,flutes:2,feed:600,plunge:150,rpm:12000};
const trace={...tool,top:0,marginX:0,marginY:0,bottomMargin:0,originRef:'stock',originZ:'stock-top',originPoint:0,
 operation:'trace',areaMode:'dxf-profile',dxfProfileIds:[byY(30)],direction:'x',resolution:.2,depth:6,safe:6,
 allowance:0,step:1,limitTopRef:'stock-top',limitBottomRef:'stock-bottom'};
const contour={...trace,operation:'profile2d',areaMode:'model-lines',profilePassMode:'single',profileLineSide:'center',
 profileLines:[lines[0]],dxfProfileIds:undefined,limitBottomRef:'stock-top',limitBottomOffset:-6};
const pick=(x,y,mode='required')=>({mode,kind:'vertex',x,y});
const leads=(entry,exit,reverse=false)=>({enabled:true,entry,exit,reverse});
const fail=(run,message)=>assert.throws(run,e=>e.message===message);

// A permitted endpoint pick changes the orientation of a proven channel.
// NC must use the real extended endpoints after the work transform.
function replay(result,check,postProcessor='mach3'){
 const {moves}=ncMotionRecords(gcode(result,{postProcessor}).split('\n'));
 const {segments}=motionPlan(result);
 assert.equal(moves.length,segments.length);
 let lifts=0;
 for(const [i,[mode,x,y,z]] of moves.entries()){
  const s=segments[i],q=fromWork([x,y,z],result.origin);
  assert.ok(q.every((v,k)=>Math.abs(v-s.b[k])<=.000501));
  if(Math.abs(s.a[2]-q[2])>.000501){
   assert.ok(check(q),'Z changed while trapped');
   if(q[2]>s.a[2])lifts++;
  }else if(q[2]<0)assert.equal(mode,'G1');
 }
 assert.ok(lifts>0);
}

test('Lateral leads · through and blind slots, mandatory, preferred, automatic and reversed',()=>{
 const p={...trace,dxfProfileIds:[byY(30),byY(42)]};
 const baseline=generate(model,p);
 const off=generate(model,{...p,leads:{enabled:false,reverse:true}});
 assert.equal(gcode(off),gcode(baseline));
 assert.deepEqual(generate(model,{...p,leads:leads()}).paths,baseline.paths);
 const wanted=leads(pick(80,30),pick(0,42));
 const r=generate(model,{...p,leads:wanted,originAxis:'y-',originRef:'custom',originX:8.1234,originY:3.0012});
 assert.deepEqual(r.paths,[[[88,30,-6],[-8,30,-6]],[[-8,42,-6],[48,42,-6],[-8,42,-6]]]);
 assert.deepEqual(r.leadMarkers.filter(m=>m.requested).map(m=>m.actual),[[88,30,-6],[-8,42,-6]]);
 assert.ok(r.leadMarkers.every(m=>m.matched));
 for(const post of ['mach3','estlcam','grbl','linuxcnc'])replay(r,q=>q[0]<-7.99||q[0]>87.99,post);
 const preferred=generate(model,{...p,leads:leads(pick(48,42,'preferred'),undefined,true)});
 assert.equal(preferred.leadMarkers.filter(m=>!m.matched).length,1);
 assert.deepEqual(preferred.paths,r.paths);
 fail(()=>generate(model,{...p,leads:leads(pick(48,42))}),leadErrors.required);
 fail(()=>generate(model,{...p,leads:leads(undefined,pick(48,42))}),leadErrors.required);
 fail(()=>generate(model,{...p,leads:leads(pick(40,30))}),leadErrors.required);
 fail(()=>generate(model,{...p,leads:leads(pick(80,30),pick(80,30))}),leadErrors.required);
 const conflicting=generate(model,{...p,leads:leads(pick(80,30,'preferred'),pick(80,30))});
 assert.deepEqual(conflicting.paths,baseline.paths);
 assert.equal(conflicting.leadMarkers[0].matched,false);
 const changed=structuredClone(r);
 changed.paths[1].pop();
 assert.throws(()=>gcode(changed));assert.throws(()=>motionPlan(changed));
 const stale=structuredClone(r);
 stale.p.leads.entry.mode='preferred'; // Same air endpoint, changed instruction.
 assert.throws(()=>gcode(stale));assert.throws(()=>motionPlan(stale));
 const fixture={id:'c',name:'Clamp',type:'box',width:2,depth:2,height:10,x:89,y:30,z:-6,clearance:0};
 assert.throws(()=>generate(model,{...p,leads:wanted},null,{fixtures:[fixture]}),/fixador/i);
});

test('Lateral leads · compensation stays on its physical side, no alternative ramps or margin entry',()=>{
 const p={...contour,tool:'t-slot',flute:3,neckLength:8,slotMode:'side',slotWidth:6.4,slotPrepared:true,
  neckCutting:false,profileLineSide:'left',profileOffsetEnabled:true,profileOffset:1,leads:leads(undefined,pick(0,30))};
 const r=generate(model,p);
 assert.deepEqual(r.paths,[[[88,37,-6],[-8,37,-6]]]);
 replay(r,q=>q[0]<-7.99||q[0]>87.99);
 replay(r,q=>q[0]<-7.99||q[0]>87.99,'estlcam');
 assert.throws(()=>generate(model,{...p,slotPrepared:false}),/pré-rasgo/);
 assert.throws(()=>generate(model,{...p,marginX:4}),/borda/);
 for(const shape of [{in:{length:3}},{in:{vertical:1}},{out:{radius:1},match:false},{in:{side:'left'}}])
  fail(()=>generate(model,{...p,leads:{...p.leads,...shape}}),leadErrors.unsupported);
});

test('Lateral leads · drawing references survive .ofcam, contradictory preferences stick with entry',()=>{
 const id=leadGeometryKey(trace),end={...pick(80,30,'preferred'),id};
 const parameters={...trace,leads:leads(end,end)};
 const setup={top:0,marginX:0,marginY:0,bottomMargin:0,originRef:'stock',originZ:'stock-top',originPoint:0};
 const project={name:'Test',modelName:'Leads.dxf',originalModel:model,rotation:[0,0,0],setup,
  draft:{parameters,toolNumber:42},operations:[{id:1,name:'Trace',toolNumber:42,parameters}],tools:[tool]};
 const before=generate(model,parameters);
 const saved=parseProject(serializeProject(project)),p=saved.operations[0].parameters;
 assert.deepEqual(p.leads.entry,end);
 assert.equal(leadGeometryKey(p),id);
 const after=generate(saved.originalModel,p);
 assert.deepEqual(after.leadMarkers.map(m=>m.matched),[true,false]);
 assert.equal(after.paths[0][0][0],88);
 assert.equal(gcode(before),gcode(after));
});

test('Lateral leads · a keyhole must exit through the same authorized opening',()=>{
 const p={...trace,tool:'keyhole',flute:3,neckLength:8,slotMode:'hanger',neckCutting:true,
  keyholePlunge:true,dxfProfileIds:[byY(12)],leads:leads(pick(45,12),pick(45,12))};
 const r=generate(model,p);
 assert.deepEqual(r.paths,[[[45,12,-6],[20,12,-6],[45,12,-6]]]);
 replay(r,q=>q[0]===45&&q[1]===12);
 assert.throws(()=>generate(model,{...p,keyholePlunge:false}),/fabricante/);
 fail(()=>generate(model,{...p,leads:leads(pick(45,12),pick(20,12))}),leadErrors.required);
});

test('Lateral leads · male joints retain the roughing stage and reverse both finishing passes',()=>{
 const flat={id:'flat',name:'Flat 4',tool:'flat',diameter:4,toolNumber:1,flutes:2,flute:15,reach:30,feed:1000,plunge:180,rpm:15000};
 const p={...trace,jointType:'male',jointClearance:.05,jointFinishNumber:42,jointRoughing:'full',
  jointRoughTool:flat,jointStepdown:2,jointStepover:1.2};
 const before=generate(model,p);
 const r=generate(model,{...p,leads:leads(pick(80,30),pick(80,30))});
 assert.deepEqual(r.operations[0].result.paths,before.operations[0].result.paths);
 assert.equal(r.operations[0].result.p.leads,undefined);
 assert.deepEqual(r.operations[1].result.paths,before.operations[1].result.paths.map(row=>row.slice().reverse()));
 assert.deepEqual(r.leadMarkers,r.operations[1].result.leadMarkers);
 assert.ok(motionPlan(r).duration>0);assert.match(gcode(r),/T42/);
 const stale=structuredClone(r);
 stale.operations[1].result.p.leads.exit.mode='preferred';
 assert.throws(()=>gcode(stale));assert.throws(()=>motionPlan(stale));
 fail(()=>generate(model,{...p,leads:leads(pick(80,30),pick(0,30))}),leadErrors.required);
});

test('Lateral leads · Trace on verified model lines and a guided form on a partial edge',()=>{
 const mesh=normalize([0,-18].flatMap(z=>[[0,0,z,80,0,z,80,60,z],[0,0,z,80,60,z,0,60,z]]));
 const edge={id:'mesh-1',a:[0,60,0],b:[80,60,0]};
 const p={...trace,areaMode:'model-lines',profileLines:[edge],dxfProfileIds:undefined,leads:leads(pick(80,60))};
 const r=generate(mesh,p,null,{profileLineSources:[edge]});
 assert.deepEqual(r.paths,[[[88,60,-6],[-8,60,-6]]]);
 replay(r,q=>q[0]<-7.99||q[0]>87.99);
 assert.throws(()=>generate(mesh,p,null,{profileLineSources:[]}),/linha selecionada/i);
 const points=[{r:5,z:0},{r:5,z:2},{r:2,z:2},{r:2,z:4},{r:4,z:6},{r:4,z:8}];
 const formProfile={points,reference:'bearing',allowUndercut:true,neck:{diameter:4,height:3},
  bearing:{position:'lower',diameter:6,height:3}};
 const form={...contour,tool:'form',formProfile,diameter:10,shankDiameter:6,neckLength:undefined,
  neckDiameter:undefined,dovetailAngle:undefined,profileLines:[lines[2]],limitBottomOffset:-10,leads:leads(pick(50,60))};
 const guided=generate(model,form);
 assert.deepEqual(guided.paths[0].map(q=>q.slice(0,2)),[[50,67],[50,63.002],[20,63.002],[20,67]]);
 replay(guided,q=>q[1]>=67);
 replay(guided,q=>q[1]>=67,'estlcam');
});
