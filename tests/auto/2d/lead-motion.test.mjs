import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {rotateOperationRegions} from '../../../src/projects/setup-update.js';
import {remapProjectRegions} from '../../../src/projects/project-regions.js';
import {chooseLeadAccess} from '../../../src/cam/leads/selection.js';
import {rotateModel,generate,gcode,fromWork} from '../../../src/cam/engine.js';
import {motionPlan} from '../../../src/simulation/simulation.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';
import {leadErrors,leadGeometryKey,normalizeLeads} from '../../../src/cam/leads/options.js';
import {readDXF,prepareDXFDrawing,dxfStockModel,dxfPaths} from '../../../src/importers/dxf.js';
import {drawingContourLines} from '../../../src/cam/2d/profile-lines.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';

const raw=fs.readFileSync(new URL('../../fixtures/trace.dxf',import.meta.url),'utf8');
const model=dxfStockModel(prepareDXFDrawing(readDXF(raw),{unit:'mm',thickness:3,name:'trace.dxf'}));
const ids=dxfPaths(model.dxf).map(r=>r.id);
const setup={top:0,marginX:5,marginY:5,bottomMargin:0,originRef:'custom',originX:1.1234,originY:-2.3567,originAxis:'y+',originZ:'stock-top'};
const tool={id:'flat',tool:'flat',name:'Flat 4',toolNumber:4,diameter:4,flute:10,reach:12,flutes:2,feed:600,plunge:150,rpm:12000,notes:''};
const trace={...setup,...tool,operation:'trace',areaMode:'dxf-profile',dxfProfileIds:[ids[0]],direction:'x',resolution:.2,depth:.5,safe:6,
 allowance:0,step:1,limitTopRef:'stock-top',limitBottomRef:'stock-bottom'};
const block={size:[40,30,5],triangles:[[0,0,0,40,0,0,40,30,0],[0,0,0,40,30,0,0,30,0],[0,0,-5,40,0,-5,40,30,-5],[0,0,-5,40,30,-5,0,30,-5]]};
const contour={...trace,operation:'profile2d',areaMode:'silhouette',dxfProfileIds:undefined,profilePassMode:'multiple',depth:2,profileRampAngle:3,
 meshMode:'adaptive',meshTolerance:.05,limitBottomRef:'model-bottom',silhouetteSide:'outside'};
const ref=(x,y,mode='required')=>({x,y,mode,kind:'edge'});
const shape={radius:1,angle:90,length:.5,vertical:.2,side:'auto'};
const close=(a,b,e=.001)=>assert.ok(Math.abs(a-b)<e,a+' != '+b);
function replay(r){
 const plan=motionPlan(r);
 for(const postProcessor of ['mach3','estlcam','grbl','linuxcnc']){
  const {moves}=ncMotionRecords(gcode(r,{postProcessor}).split('\n'));
  assert.equal(moves.length,plan.segments.length);
  for(const [i,[mode,x,y,z]] of moves.entries()){
   const s=plan.segments[i],q=fromWork([x,y,z],r.origin);
   assert.equal(mode==='G0',s.kind==='rapid');
   q.forEach((v,k)=>close(v,s.b[k],.000501));
   if(mode==='G0'&&Math.hypot(s.a[0]-s.b[0],s.a[1]-s.b[1])>.001)assert.ok(q[2]>=r.p.safe-.001);
  }
 }
}
test('Lead options are opt-in and reject invalid, stale and incompatible parameters',()=>{
 for(const [m,p] of [[model,trace],[block,contour]]){
  const r=generate(m,p);
  assert.deepEqual(generate(m,{...p,leads:{enabled:false,reverse:true}}),r);
  assert.deepEqual(generate(m,{...p,leads:{enabled:true}}).paths,r.paths);
 }
 for(const change of [{in:{radius:-1}},{exit:{mode:'required'}},{entry:{mode:'other'}},{out:{length:Infinity}},{reverse:1},{match:'true'},{in:{angle:200}}])
  assert.throws(()=>normalizeLeads({enabled:true,...change}),{message:leadErrors.invalid});
 const leads={enabled:true,entry:{...ref(2,0),id:leadGeometryKey(trace)}};
 assert.throws(()=>generate(model,{...trace,dxfProfileIds:[ids[1]],leads}),{message:leadErrors.stale});
 for(const change of [{operation:'parallel'},{operation:'adaptive2d'},{rotaryAngle:0},{assemblyIds:['one']},{cylinderTrace:{}}])
  assert.throws(()=>generate(model,{...trace,...change,leads}),{message:leadErrors.unsupported});
});
test('Trace · reverse open chain, preserve contact, two independent extensions, modal parity',()=>{
 const leads={enabled:true,entry:ref(22,0),exit:ref(2,0),match:false,in:shape,out:{length:1.2}};
 const r=generate(model,{...trace,leads});
 assert.deepEqual(r.paths[1],[[22,0,-.5],[2,0,-.5]]);
 assert.deepEqual(r.pathContinuations,[false,true,true]);assert.deepEqual(r.pathFeeds,[150,600,600]);
 assert.ok(r.paths[0].length>30);close(r.paths[0][0][2],-.3);close(r.paths[2].at(-1)[0],.8);
 replay(r);
 for(const change of [s=>s.paths[0][0][0]++,s=>s.p.leads.reverse=true,s=>s.pathContinuations[1]=false,s=>s.p.safe=2]){
  const clone=structuredClone(r);change(clone);
  assert.throws(()=>gcode(clone),{message:leadErrors.changed});
  assert.throws(()=>motionPlan(clone),{message:leadErrors.changed});
 }
 const fixture={id:'c',name:'Clamp',type:'box',width:.5,depth:1,height:10,x:25,y:1,z:-1,clearance:0};
 assert.throws(()=>generate(model,{...trace,leads},null,{fixtures:[fixture]}),/fixador/i);
 assert.throws(()=>generate(model,{...trace,leads:{enabled:true,in:{vertical:30}}}),{message:leadErrors.unsafe});
});
test('Trace · open ends are mandatory or preferred, closed exits follow the actual contour',()=>{
 assert.throws(()=>generate(model,{...trace,leads:{enabled:true,entry:ref(12,0)}}),{message:leadErrors.required});
 const pref=generate(model,{...trace,leads:{enabled:true,entry:ref(12,0,'preferred')}});
 assert.equal(pref.leadMarkers[0].matched,false);
 const p={...trace,dxfProfileIds:[ids[2]]},loop=generate(model,p).paths[0],mid=(a,b)=>ref((a[0]+b[0])/2,(a[1]+b[1])/2);
 const r=generate(model,{...p,leads:{enabled:true,entry:mid(loop[0],loop[1]),exit:mid(loop[2],loop[3])}});
 assert.deepEqual(r.paths[0][0],r.paths[0].at(-1));
 assert.equal(r.paths[1].length,4);
 for(const row of r.paths)for(let j=1;j<row.length;j++)assert.ok(row[j][0]===row[j-1][0]||row[j][1]===row[j-1][1]);
 replay(r);
});
test('2D Contour · one approach per continuous ramp group, compensated seams, tabs, protected side',()=>{
 const leads={enabled:true,entry:ref(18,0),exit:ref(40,15),in:shape};
 const r=generate(block,{...contour,leads});
 assert.equal(r.profile2d.layers,3);
 assert.equal(r.pathContinuations.filter(v=>!v).length,1);
 const [start,end]=r.leadMarkers;
 close(start.actual[0],18);assert.ok(start.actual[1]<-2);close(end.actual[1],15);assert.ok(end.actual[0]>42);
 assert.ok(r.paths[0][0][2]>0&&start.actual[2]<0);
 for(const s of motionPlan(r).segments)if(s.kind==='plunge')assert.ok(s.b[2]>=0);
 replay(r);
 assert.throws(()=>generate(block,{...contour,leads:{...leads,in:{...shape,side:'left'}}}),{message:leadErrors.unsafe});
 const tabs={...contour,profileTabs:true,profileTabPosition:'manual',profileTabPoints:[[18,0]],profileTabHeight:1,profileTabWidth:4};
 assert.throws(()=>generate(block,{...tabs,leads:{enabled:true,entry:ref(18,0)}}),{message:leadErrors.required});
 const alternate=generate(block,{...tabs,leads:{enabled:true,entry:ref(18,0,'preferred')}});
 assert.equal(alternate.leadMarkers[0].matched,false);
 const widened=generate(block,{...contour,profileWidth:1,leads:{enabled:true,reverse:true,entry:ref(18,0)}});
 assert.equal(widened.leadMarkers.length,4);
 assert.equal(widened.pathContinuations.filter(v=>!v).length,2);
});
test('A tangent extension cannot cut across the island in a cavity',()=>{
 const cavity={seed:[7,7],planeZ:-2,bounds:{min:[1,1],max:[39,29]},loops:[
  [[1,1],[39,1],[39,29],[1,29]],[[15,9],[25,9],[25,19],[15,19]]
 ]};
 const p={...contour,areaMode:'cavity',areaCavities:[cavity],silhouetteSide:'inside'};
 const leads={enabled:true,entry:ref(20,1),in:{radius:1,length:1}};
 assert.ok(generate(block,{...p,leads}).paths.length>0);
 assert.throws(()=>generate(block,{...p,leads:{...leads,in:{radius:1,length:8}}}),{message:leadErrors.unsafe});
});
test('2D Contour · exact CAD circle, offset selected on original edge, no forced plunge at centre',()=>{
 const circle={center:[20,15],radius:10},profile={circle,z:0,points:[[30,15],[20,25],[10,15],[20,5]]};
 const p={...contour,areaMode:'cad-profile',cadProfile:profile,profileOffsetEnabled:true,profileOffset:1,silhouetteSide:'inside'};
 for(const reverse of [false,true]){
  const r=generate(block,{...p,leads:{enabled:true,reverse,entry:ref(20,25),in:{radius:1}}});
  close(r.leadMarkers[0].actual[1],21.996,.002);
  assert.ok(r.pathArcs.some(row=>row.length===4));assert.match(gcode(r),/G[23] /);
 }
 const center={kind:'center',mode:'preferred',x:20,y:15};
 const r=generate(block,{...p,leads:{enabled:true,entry:center}});
 assert.equal(r.leadMarkers[0].matched,false);
 assert.throws(()=>generate(block,{...p,leads:{enabled:true,entry:{...center,mode:'required'}}}),{message:leadErrors.required});
});
test('2D Contour · line side does not flip with direction, layers stay at the same proven point',()=>{
 const line=drawingContourLines(model.dxf).find(l=>l.a[0]===2&&l.a[1]===0);
 const p={...trace,operation:'profile2d',areaMode:'model-lines',dxfProfileIds:undefined,profileLines:[line],profileLineSide:'left',
  profileRampAngle:8,profilePassMode:'multiple',limitBottomOffset:1,leads:{enabled:true,entry:ref(22,0),exit:ref(2,0)}};
 const r=generate(model,p);
 assert.equal(r.pathContinuations.filter(v=>!v).length,1);
 assert.deepEqual(r.leadMarkers.map(m=>m.actual.slice(0,2)),[[22,2],[2,2]]);
 const auto=generate(model,{...p,leads:{enabled:true,in:shape}});
 for(const row of auto.paths)for(const q of row)assert.ok(q[1]>=2-1e-7);
 replay(auto);
 replay(r);
});
test('Setup rotation carries a proven XY pick, other rotations and replacement require review',()=>{
 const p={...contour,leads:{enabled:true,entry:{...ref(18,0),id:leadGeometryKey(contour)}}};
 const rotated=rotateModel(block,[0,0,90]);
 const mapped=rotateOperationRegions(block,rotated,p);
 assert.equal(mapped.needsAreaReview,false);
 const r=generate(rotated,mapped.parameters);
 assert.ok(r.leadMarkers[0].actual[0]>32);close(r.leadMarkers[0].actual[1],18);
 const tilted=rotateOperationRegions(block,rotateModel(block,[30,0,0]),p);
 const replaced=remapProjectRegions(block,rotated,p);
 for(const region of [tilted,replaced]){
  assert.equal(region.needsAreaReview,true);
  assert.throws(()=>generate(block,region.parameters),{message:leadErrors.stale});
 }
});
test('Reusable access ranking allows a centre only with a strategy certificate, independently of the exit',()=>{
 const entry={...ref(10,10),kind:'center'},exit=ref(18,10);
 const options=[{entry:[10,10],exit:[18,10],clear:false},{entry:[10,10],exit:[10,18],clear:true}];
 const verify=c=>c.clear;
 assert.throws(()=>chooseLeadAccess({entry,exit},options,{verify}),{message:leadErrors.required});
 const choice=chooseLeadAccess({entry,exit:{...exit,mode:'preferred'}},options,{verify});
 assert.equal(choice.entryMatched,true);assert.equal(choice.exitMatched,false);
 assert.throws(()=>chooseLeadAccess({entry},options,{verify:()=>false}),{message:leadErrors.unsafe});
});
test('Selections, geometry binding and extensions survive .ofcam and independent setups',()=>{
 const parameters={...trace,leads:{enabled:true,entry:{...ref(22,0),id:leadGeometryKey(trace)},in:shape}};
 const project={name:'Test',modelName:'Trace.dxf',originalModel:model,rotation:[0,0,0],setup,
  draft:{parameters,toolNumber:4},operations:[{id:1,name:'Trace',toolNumber:4,parameters}],tools:[tool]};
 const raw=serializeProject(project),v=JSON.parse(raw);
 assert.equal(v.version,38);
 assert.throws(()=>parseProject(JSON.stringify({...v,version:v.leadBaseVersion})));
 const id='abcde123-0000-0000-0000-123456789abc';
 for(const file of [raw,serializeProject({...project,activeConfigurationId:id,configurations:[{id,name:'One',state:project}]})]){
  const read=parseProject(file),after=read.operations[0].parameters;
  assert.deepEqual(after.leads,normalizeLeads(parameters.leads));
  assert.equal(gcode(generate(model,parameters)),gcode(generate(read.originalModel,after)));
 }
});
