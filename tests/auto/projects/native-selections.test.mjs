import test from 'node:test';
import assert from 'node:assert/strict';
import {nativeOperationDescriptor} from '../../../src/application/operation-registry.js';
import {createNativeSelectionService} from '../../../src/application/selection-service.js';
import {createProjectDraft} from '../../../src/application/project-draft.js';
import {stepHolesForModel,stepPocketFloorsForModel} from '../../../src/importers/step-profiles.js';
import {generate} from '../../../src/cam/engine.js';
import {createProgram} from '../../../src/postprocessors/program.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';
import {toolpathDisplay} from '../../../src/ui/path-display.js';
import {plateProject,calculateReference,postReference,fingerprint} from '../../helpers/cam-reference.mjs';
import expected from '../../fixtures/cam-reference.json' with {type:'json'};

const plate=await plateProject(),target={projectId:'P7',setupId:'S1',expectedRevision:31};
const material='6061-T6',common={safe:8,resolution:.2,meshTolerance:.05};
function host(){
 const fabrication={
  stock:{confirmed:true,material,size:[80,50,10]},origin:{confirmed:true,position:[0,0,0],axisX:'x+'},
  support:{id:'Sacrificial plate',confirmed:true,bounds:[0,0,80,50],top:-10,maxPenetration:2},
  tools:[{id:'T1',measured:true,toolNumber:1,tool:'flat',diameter:6,flute:20,reach:30,flutes:2},
   {id:'T2',measured:true,toolNumber:2,tool:'drill',diameter:5,drillAngle:118,flute:20,reach:30,flutes:2}],
  presets:[{id:'R6',approved:true,toolId:'T1',material,operation:'contours2d',parameters:{...common,
   step:1.5,depth:2,feed:1100,plunge:250,rpm:15000,direction:'x',contourMultiLayer:true,contourOrder:'cavity',limitBottomRef:'model-bottom',limitBottomOffset:0}},
   {id:'D5',approved:true,toolId:'T2',material,operation:'drill',parameters:{...common,
    drillCycle:'simple',drillRetract:2,step:1,feed:300,rpm:3000,limitBottomRef:'custom',limitBottomOffset:-11.7}}]
 };
 const s={id:'P7',identity:{},setupId:'S1',activeSetupId:'S1',revision:31,modelRevision:3,workOffset:'G54',rotation:[0,0,0],
  originalModel:plate.originalModel,model:plate.originalModel,source:plate.source,setup:{...plate.setup},entries:[],fabrication};
 const state=()=>s,service=(options={})=>createNativeSelectionService({state,channel:'mcp',mode:'xyz',authorize:()=>true,...options},target);
 const draft=()=>createProjectDraft({state,publish:next=>{s.entries=next;}},target,{session:{},generation:1,valid:()=>true});
 return {s,fabrication,service,draft};
}
const request=(api,id='drill')=>({selectionRefs:api.list(id,1).map(row=>row.selectionRef),
 ...(id==='drill'?{toolId:'T2',presetId:'D5'}:{toolId:'T1',presetId:'R6'})});
function checkProgram(model,operations,result){
 const actual=fingerprint({model,operations},result,postReference(result),toolpathDisplay(result));
 // The portable validator normalizes key order. Compare inputs structurally
 // in the caller and every output digest against the frozen B0 capture.
 for(const key of ['paths','links','motion','mach3','display'])assert.equal(actual.sha256[key],expected.p01.sha256[key],key);
 for(const key of ['paths','points','ncBytes','segments','segmentTotal'])assert.equal(actual[key],expected.p01[key],key);
 assert.equal(result.operations[0].result.contours.coverage.remainingCells,0);
 assert.equal(result.toolChanges,1);
}

test('P01 / five unique selections yield the native B0 program via B4 and after OFCAM reopening',async()=>{
 for(const channel of ['editor','mcp','workbench']){
  const {service,draft,s}=host(),api=service({channel});
  const holes=api.list('drill',1),floors=api.list('contours2d',1);
  assert.deepEqual(holes.map(h=>h.entry),[[10,10,0],[70,10,0],[70,40,0],[10,40,0]]);
  assert.equal(floors.length,1);assert.deepEqual(floors[0].floor,[40,25,-4]);
  assert.equal(new Set([...holes,...floors].map(row=>row.selectionRef)).size,5);
  const rows=[{id:1,name:'Pocket',...api.resolve('contours2d',1,request(api,'contours2d'))},
   {id:2,name:'Through holes',...api.resolve('drill',1,request(api))}];
  assert.deepEqual(rows,plate.operations);
  const proposal=draft(),ticket=proposal.propose(proposal.ticket,rows);
  const ready=await proposal.calculate(ticket,null,({p})=>generate(s.model,p));
  assert.deepEqual(s.entries,[]);
  proposal.apply(ready);
  checkProgram(s.model,s.entries,createProgram(s.entries));
  const raw=serializeProject({...plate,draft:s.entries[0],operations:s.entries});
  assert.ok(!raw.includes(holes[0].selectionRef));
  const {originalModel:model,operations}=parseProject(raw);
  checkProgram(model,operations,calculateReference({model,operations}));
 }
});

test('Host-only scope, closed requests, detached native geometry and stale references',()=>{
 const {service,s}=host(),api=service(),input=request(api);
 assert.throws(()=>nativeOperationDescriptor('drill',1).parameters.properties.selectionRefs.maxItems=1001,TypeError);
 for(const options of [{mode:'rotary'},{channel:'plugin'},{authorize:()=>false}]){
  assert.throws(()=>service(options).list('drill',1),{code:'OPERATION_DENIED'});
 }
 assert.throws(()=>api.list('drill',2),{code:'UNSUPPORTED_OPERATION'});
 assert.throws(()=>service().resolve('drill',1,input),{code:'INVALID_SELECTION'});
 for(const extra of [{paths:[]},{result:{}},{xy:[10,10]},{drillHoles:[]},{cadPocket:{}},{approved:true},{parameters:{}},
  {toolId:'T1'},{presetId:'R6'},{selectionRefs:[]},{selectionRefs:[...input.selectionRefs,input.selectionRefs[0]]},
  {selectionRefs:request(api,'contours2d').selectionRefs},JSON.parse('{"__proto__":{}}')]){
  assert.throws(()=>api.resolve('drill',1,{...input,...extra}));
 }
 api.resolve('drill',1,input).parameters.drillHoles[0].xy[0]=999;
 assert.deepEqual(api.resolve('drill',1,input).parameters.drillHoles[0].xy,[10,10]);
 for(const patch of [{setupId:'S2'},{activeSetupId:'S2'},{revision:32},{modelRevision:4},{geometryRevision:2},{identity:{}},
  {pendingEdits:true},{rotation:[0,0,90]},{model:{...s.model}},{source:structuredClone(s.source)},{workOffset:'G55'},{assembly:true},{rotary:true}]){
  const saved={...s};Object.assign(s,patch);
  assert.throws(()=>api.resolve('drill',1,input));Object.assign(s,saved);
 }
});

test('Unproved exit, unsupported floor and ambiguous body cannot authorize automated work',()=>{
 const {s,service}=host(),model=s.model;
 const change=(before,after)=>{s.source=structuredClone(plate.source);s.source.step.data=btoa(atob(s.source.step.data).replace(before,after));};
 change('#473=FACE_BOUND','#473=FACE_OUTER_BOUND');
 assert.ok(stepHolesForModel(s.source,model,model).some(profile=>profile.drilling.bottomZ===null));
 assert.equal(service().list('drill',1).length,3);
 change('#448=FACE_BOUND','#448=FACE_OUTER_BOUND');
 assert.equal(stepPocketFloorsForModel(s.source,model,model).length,1);
 assert.deepEqual(service().list('contours2d',1),[]);
 change('#485=MANIFOLD_SOLID_BREP',"#999=MANIFOLD_SOLID_BREP('',#484);#485=MANIFOLD_SOLID_BREP");
 assert.throws(()=>service().list('drill',1),{code:'UNSUPPORTED_BODY'});
});

test('Confirmed stock, G54, physical tools, approved controls and full rounded tip travel are mandatory',()=>{
 for(const [edit,code] of [
  [f=>f.stock.confirmed=false,'STOCK_REQUIRED'],[f=>f.stock.size[0]=79,'STOCK_REQUIRED'],
  [f=>f.origin.position[2]=1,'ORIGIN_REQUIRED'],[f=>f.origin.axisX='y+','ORIGIN_REQUIRED'],
  [f=>f.tools[1].measured=false,'TOOL_MISMATCH'],[f=>f.tools[1].diameter=4.9,'TOOL_MISMATCH'],
  [f=>f.tools[1].toolNumber=1,'TOOL_MISMATCH'],[f=>f.presets[1].approved=false,'PRESET_REQUIRED'],
  [f=>f.presets[1].material='wood','PRESET_REQUIRED'],[f=>f.presets[1].parameters.limitBottomOffset=-11.50299,'INCOMPLETE_BREAKTHROUGH'],
  [f=>f.tools[1].drillAngle=90,'INCOMPLETE_BREAKTHROUGH'],[f=>delete f.support,'SUPPORT_REQUIRED'],
  [f=>f.support.top=-12,'SUPPORT_REQUIRED'],[f=>f.support.bounds[2]=72,'SUPPORT_REQUIRED'],
  [f=>f.support.maxPenetration=1.699,'SUPPORT_REQUIRED']
 ]){
  const {fabrication,service}=host();edit(fabrication);
  const api=service();
  assert.throws(()=>api.resolve('drill',1,request(api)),{code});
 }
 const {fabrication,service}=host();fabrication.tools[0].diameter=13;
 const api=service();
 assert.throws(()=>api.resolve('contours2d',1,request(api,'contours2d')),{code:'UNREACHABLE_POCKET'});
});

test('Changing approved evidence invalidates the selection and the staged B4 proposal',()=>{
 const {fabrication,service,draft,s}=host(),api=service(),input=request(api),proposal=draft();
 const ticket=proposal.propose(proposal.ticket,[{id:1,name:'D5',...api.resolve('drill',1,input)}]);
 fabrication.support.maxPenetration=1;
 assert.throws(()=>api.resolve('drill',1,input),{code:'REVISION_CONFLICT'});
 assert.throws(()=>proposal.apply(ticket),{code:'REVISION_CONFLICT'});
 assert.deepEqual(s.entries,[]);
});

test('G54 changes work coordinates only, keeping STEP centers and the selected physical number',()=>{
 const {service,s,fabrication}=host();
 Object.assign(s.setup,{originAxis:'y+',originPoint:4});
 Object.assign(fabrication.origin,{axisX:'y+',position:[40,25,0]});
 fabrication.tools[1].toolNumber=27;
 const api=service();
 assert.deepEqual(api.list('drill',1)[0].entry,[-15,30,0]);
 const row=api.resolve('drill',1,request(api));
 assert.equal(row.toolNumber,27);
 assert.deepEqual(row.parameters.drillHoles[0].xy,[10,10]);
});
