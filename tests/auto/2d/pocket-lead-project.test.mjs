import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import initializeOCCT from 'occt-import-js';
import {rotateModel,generate,gcode} from '../../../src/cam/engine.js';
import {detectCavity} from '../../../src/cam/3d/cavity.js';
import {leadErrors,leadGeometryKey,leadPositions,leadPositionLimit,normalizeLeads} from '../../../src/cam/leads/options.js';
import {checkedLeadParameters} from '../../../src/cam/leads/lead-motion.js';
import {readDXF,prepareDXFDrawing,dxfPaths,dxfStockModel} from '../../../src/importers/dxf.js';
import {CAD_TOLERANCE_MM,convertCADMesh,encodeSTEPSource} from '../../../src/importers/model-import.js';
import {stepPocketFloorsForModel,stepPocketFloorAt} from '../../../src/importers/step-profiles.js';
import {serializeProject,parseProject,validateOperationParameters} from '../../../src/projects/project.js';
import {rotateOperationRegions,updateSetupParameters} from '../../../src/projects/setup-update.js';
import {remapProjectRegions} from '../../../src/projects/project-regions.js';

const setup={marginX:0,marginY:0,top:0,bottomMargin:0,originRef:'stock',originPoint:0,originZ:'stock-top'};
const base={...setup,operation:'contours2d',tool:'flat',diameter:4,flute:12,reach:25,step:1.3,resolution:.45,
 meshMode:'adaptive',meshTolerance:.05,feed:1100,plunge:250,rpm:15000,safe:6,depth:1.5,allowance:0,
 direction:'x',limitTopRef:'stock-top',limitBottomRef:'model-bottom',contourMultiLayer:true,contourOrder:'cavity'};
function drawing(distance=500){
 const raw=[0,'SECTION',2,'ENTITIES',0,'CIRCLE',10,15,20,15,40,10,0,'CIRCLE',10,15+distance,20,15,40,10,0,'ENDSEC',0,'EOF',''].join('\n');
 return dxfStockModel(prepareDXFDrawing(readDXF(raw),{unit:'mm',thickness:6,name:'pockets.dxf'}));
}
function withLeads(p){
 const id=leadGeometryKey(p);
 return {...p,leads:{enabled:true,entry:{mode:'required',kind:'center',x:10,y:10,id},
  exit:{mode:'required',kind:'point',x:12,y:10,id},match:false,in:{radius:.2},out:{radius:.25,angle:90}}};
}
function project(originalModel,parameters,source){
 const entry={name:'Pockets',toolNumber:1,parameters};
 return {name:'Pockets',modelName:source?.name??'pockets.dxf',originalModel,source,rotation:[0,0,0],setup,
  tools:[],draft:entry,operations:[{id:1,...entry}]};
}
function checkRoundTrip(state,p){
 const parsed=parseProject(serializeProject(state));
 for(const {parameters} of [parsed.draft,parsed.operations[0]]){
  assert.deepEqual(parameters.leads,normalizeLeads(p.leads));
  assert.equal(parameters.contourOrder,p.contourOrder);
  assert.equal(leadGeometryKey(parameters),parameters.leads.entry.id);
 }
 return parsed.operations[0].parameters;
}
function checkRegeneration(state){
 const reopened=parseProject(serializeProject(state));
 const run=project=>generate(project.originalModel,project.operations[0].parameters);
 const before=run(state),after=run(reopened);
 assert.ok(before.leadMarkers.some(m=>m.role==='entry'&&m.requested));
 assert.ok(before.leadMarkers.some(m=>m.role==='exit'&&m.requested));
 assert.ok(before.leadMarkers.every(m=>m.matched));
 assert.deepEqual(after.leadMarkers,before.leadMarkers);
 assert.deepEqual(after.contours.sequence,before.contours.sequence);
 assert.ok(gcode(before)===gcode(after),'Reopened project must reproduce the same posted moves');
}
test('2D roughing keeps links in both depth orders, the draft and independent setups',()=>{
 const model=drawing(),ids=dxfPaths(model.dxf).map(path=>path.id);
 for(const contourOrder of ['cavity','layer']){
  const p=withLeads({...base,contourOrder,areaMode:'dxf-profile',dxfProfileIds:ids,contourDepthMode:'fixed',contourDepth:6});
  const state=project(model,p),id='abcde123-0000-0000-0000-123456789abc';
  assert.deepEqual(checkRoundTrip(state,p).dxfProfileIds,ids);
  if(contourOrder==='cavity')checkRegeneration(state);
  checkRoundTrip({...state,activeConfigurationId:id,configurations:[{id,name:'One',state}]},p);
  const raw=JSON.parse(serializeProject(state));
  assert.equal(raw.version,38);
  raw.version=raw.leadBaseVersion;
  delete raw.leadBaseVersion;
  assert.throws(()=>parseProject(JSON.stringify(raw)));
  const legacy=JSON.parse(serializeProject(project(model,{...p,leads:{enabled:false}})));
  assert.notEqual(legacy.version,38);
  assert.equal(parseProject(JSON.stringify(legacy)).operations[0].parameters.leads,undefined);
  assert.equal(remapProjectRegions(model,drawing(),p).needsAreaReview,false);
  const changed=remapProjectRegions(model,drawing(400),p);
  assert.equal(changed.needsAreaReview,true);
  assert.equal(changed.parameters.leads.entry.id,'review');
 }
});
test('STEP floor links are bound to the island and rotated with the selected floor',async()=>{
 const occt=await initializeOCCT();
 const bytes=Uint8Array.from(readFileSync(new URL('../../fixtures/adaptive-rounded-island.step',import.meta.url)));
 const raw=occt.ReadStepFile(bytes,{linearUnit:'millimeter',linearDeflectionType:'absolute_value',linearDeflection:CAD_TOLERANCE_MM,angularDeflection:.25});
 const {model,translationMM}=convertCADMesh(raw,{cadTessellationToleranceMM:CAD_TOLERANCE_MM});
 const source={name:'example.step',format:'step',size:bytes.length,key:'test',lastModified:0,step:encodeSTEPSource(bytes.buffer,translationMM)};
 const floor=stepPocketFloorAt(stepPocketFloorsForModel(source,model,model),model,[10,10]);
 assert.equal(floor.loops.length,2);
 const p=withLeads({...base,areaMode:'cad-pocket',cadPocket:floor});
 const saved=checkRoundTrip(project(model,p,source),p);
 checkRegeneration(project(model,p,source));
 const changed=structuredClone(saved);
 changed.cadPocket.loops[1][0][0]+=.1;
 assert.notEqual(leadGeometryKey(changed),saved.leads.entry.id);
 assert.throws(()=>generate(model,changed),{message:leadErrors.stale});
 assert.notEqual(leadGeometryKey({...saved,cadPockets:[floor,{...floor,matchKey:'another'}]}),saved.leads.entry.id);
 const rotated=rotateOperationRegions(model,rotateModel(model,[0,0,90]),saved);
 assert.equal(rotated.needsAreaReview,false);
 const q=rotated.parameters;
 assert.equal(q.leads.entry.id,leadGeometryKey(q));
 assert.ok(Math.abs(q.leads.entry.x-(model.size[1]-10))<1e-6);
 assert.ok(Math.abs(q.leads.exit.y-12)<1e-6);
 const tilted=rotateOperationRegions(model,rotateModel(model,[15,0,0]),saved);
 assert.equal(tilted.needsAreaReview,true);
 assert.equal(tilted.parameters.leads.exit.id,'review');
});
test('Mesh face and cavity references survive project normalization and detect a changed selection',()=>{
 const triangles=[],quad=(a,b,c,d)=>triangles.push([...a,...b,...c],[...c,...d,...a]);
 const ring=(s,z)=>[[s,s,z],[30-s,s,z],[30-s,30-s,z],[s,30-s,z]];
 const outer=ring(0,0),opening=ring(4,0),floor=ring(4,-6),bottom=ring(0,-8);
 quad(...floor);
 quad(...bottom.slice().reverse());
 for(const [a,b] of [[bottom,outer],[outer,opening],[opening,floor]])for(let i=0;i<4;i++){
  const j=(i+1)%4;
  quad(a[i],a[j],b[j],b[i]);
 }
 const model={size:[30,30,8],triangles},areaFaces=[0,1],cavity=detectCavity(model,{x:10,y:10});
 assert.equal(cavity.loops.length,1);
 for(const selection of [{areaMode:'faces',areaFaces},{areaMode:'cavity',areaCavity:cavity}]){
  const mesh=withLeads({...base,...selection}),state=project(model,mesh);
  state.modelName='pocket.stl';
  const restored=checkRoundTrip(state,mesh);
  const changed={...restored,areaFaces:areaFaces.slice(1),areaCavities:[]};
  assert.notEqual(leadGeometryKey(changed),restored.leads.entry.id);
  assert.throws(()=>generate(model,changed),{message:leadErrors.stale});
 }
});
test('Implicit geometry changes invalidate picks, work offset changes preserve model XY',()=>{
 const model=drawing();
 for(const areaMode of ['stock','silhouette']){
  const p=withLeads({...base,areaMode});
  const moved=updateSetupParameters(p,{originRef:'custom',originX:42,originY:7});
  assert.deepEqual(moved.leads,p.leads);
  assert.equal(leadGeometryKey(moved),p.leads.entry.id);
  if(areaMode==='silhouette')assert.notEqual(leadGeometryKey({...p,silhouetteSide:'outside'}),p.leads.entry.id);
  const replaced=remapProjectRegions(model,drawing(400),p);
  assert.equal(replaced.needsAreaReview,true);
  assert.equal(replaced.parameters.leads.exit.id,'review');
  assert.equal(remapProjectRegions(model,drawing(400),{...p,leads:{enabled:true}}).needsAreaReview,false);
 }
});
test('Project reader still blocks invalid links and combinations outside planar 2D roughing',()=>{
 const p=withLeads({...base,areaMode:'stock'});
 assert.throws(()=>validateOperationParameters({...p,operation:'adaptive2d'},12),{message:leadErrors.unsupported});
 assert.throws(()=>validateOperationParameters({...p,cylinderTrace:{}},12),/cylindrical Trace/);
 assert.throws(()=>validateOperationParameters({...p,rotaryAngle:0},12),/3\+1/);
 assert.throws(()=>validateOperationParameters({...p,assemblyIds:['i1']},12),/montagem/);
 assert.throws(()=>validateOperationParameters({...p,leads:{enabled:true,in:{radius:-1}}},12),{message:leadErrors.invalid});
});

function twoPockets(model){
 const p=withLeads({...base,areaMode:'dxf-profile',dxfProfileIds:dxfPaths(model.dxf).map(path=>path.id),
  contourDepthMode:'fixed',contourDepth:6});
 const {entry,exit}=p.leads;
 entry.additional=[{x:510,y:10,kind:'center',id:entry.id}];
 exit.mode='preferred';
 exit.additional=[{x:512,y:10,kind:'point',id:exit.id}];
 return p;
}

test('Multi-pocket lead positions survive both project orders, drafts and independent setups without silent downgrades',()=>{
 const model=drawing(),p=twoPockets(model);
 for(const order of ['cavity','layer']){
  p.contourOrder=order;
  const state=project(model,p),id='abcdef01-0000-0000-0000-123456789abc';
  const after=checkRoundTrip(state,p);
  assert.deepEqual(leadPositions(after.leads.entry).map(ref=>[ref.x,ref.mode,ref.additional]),
   [[10,'required',undefined],[510,'required',undefined]]);
  assert.deepEqual(leadPositions(after.leads.exit).map(ref=>[ref.x,ref.mode]),[[12,'preferred'],[512,'preferred']]);
  checkRoundTrip({...state,activeConfigurationId:id,configurations:[{id,name:'One',state}]},p);
  for(const input of [state,{...state,operations:[]}]){
   const raw=JSON.parse(serializeProject(input));
   assert.equal(raw.version,39);
   assert.deepEqual(parseProject(JSON.stringify(raw)).draft.parameters.leads,after.leads);
   raw.version=38;
   assert.throws(()=>parseProject(JSON.stringify(raw)),/versão/);
  }
 }
 const changed=remapProjectRegions(model,drawing(450),p);
 assert.equal(changed.needsAreaReview,true);
 for(const role of ['entry','exit']){
  assert.deepEqual(leadPositions(changed.parameters.leads[role]).map(ref=>ref.id),['review','review']);
  const bad=structuredClone(p);
  bad.leads[role].additional[0].id='review';
  assert.throws(()=>generate(model,bad),{message:leadErrors.stale});
 }
});

test('Upward rotation moves every point and a stale secondary point invalidates the selection',()=>{
 const model={size:[35,30,2],triangles:[[0,0,0,35,0,0,0,30,0],[0,30,0,35,0,0,35,30,-2]]};
 const p=withLeads({...base,areaMode:'stock'}),rotated=rotateModel(model,[0,0,90]);
 for(const ref of [p.leads.entry,p.leads.exit])ref.additional=[{kind:'center',x:ref.x+10,y:8,id:ref.id}];
 const update=rotateOperationRegions(model,rotated,p);
 assert.equal(update.needsAreaReview,false);
 for(const role of ['entry','exit']){
  const ref=update.parameters.leads[role].additional[0];
  assert.ok(Math.abs(ref.x-22)<1e-6&&Math.abs(ref.y-p.leads[role].x-10)<1e-6);
  assert.equal(ref.id,leadGeometryKey(update.parameters));
 }
 p.leads.exit.additional[0].id='stale';
 const invalid=rotateOperationRegions(model,rotated,p);
 assert.equal(invalid.needsAreaReview,true);
 assert.equal(invalid.parameters.leads.entry.additional[0].id,'review');
});

test('Multi-pocket leads reject duplicates, invalid coordinates, inconsistent modes and unsupported operations',()=>{
 const model=drawing(),p=twoPockets(model),{entry}=p.leads;
 assert.deepEqual(leadPositions(undefined),[]);
 assert.deepEqual(leadPositions({mode:'auto'}),[]);
 const normalize=additional=>normalizeLeads({enabled:true,entry:{...entry,additional}});
 assert.equal(normalize([]).entry.additional,undefined);
 const points=Array.from({length:leadPositionLimit-1},(_,i)=>({x:i,y:5}));
 assert.equal(leadPositions(normalize(points).entry).length,256);
 for(const invalid of [null,{},[null],[{x:10,y:10}],[{x:300,y:1},{x:300,y:1}],
  [{x:42,y:-Infinity}],[{x:40,y:1,additional:[]}],[{x:40,y:1,mode:'preferred'}],
  [{x:40,y:1,id:''}],[{x:40,y:1,kind:'not-a-point'}],points.concat({x:400,y:5})])
  assert.throws(()=>normalize(invalid),{message:leadErrors.invalid});
 assert.throws(()=>normalizeLeads({enabled:true,entry:{mode:'auto',additional:points}}),{message:leadErrors.invalid});
 for(const operation of ['profile2d','trace']){
  const bad={operation,leads:p.leads};
  assert.throws(()=>validateOperationParameters(bad,10),{message:leadErrors.unsupported});
  assert.throws(()=>checkedLeadParameters(bad,model),{message:leadErrors.unsupported});
 }
});
