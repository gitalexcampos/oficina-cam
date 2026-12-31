import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import initializeOCCT from 'occt-import-js';
import {createAssembly,duplicateInstance,addAssemblyModel} from '../../../src/assembly/assembly.js';
import {rotateModel} from '../../../src/cam/engine.js';
import {drillHoleFromProfile} from '../../../src/cam/2d/drilling.js';
import {stepProfilesForModel} from '../../../src/importers/step-profiles.js';
import {CAD_TOLERANCE_MM,convertCADMesh,encodeSTEPSource} from '../../../src/importers/model-import.js';
import {photoBlock} from '../../../src/images/photo-vcarve.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';
import {updateConfigurationCAD} from '../../../src/projects/configuration-cad-update.js';

const occt=await initializeOCCT();
function revision(name){
 const file=readFileSync(new URL('../../fixtures/'+name,import.meta.url));
 const {model,translationMM}=convertCADMesh(occt.ReadStepFile(file,{linearUnit:'millimeter',
  linearDeflectionType:'absolute_value',linearDeflection:CAD_TOLERANCE_MM,angularDeflection:.25}),{cadTessellationToleranceMM:CAD_TOLERANCE_MM});
 return {model,source:{key:'fixture',name,lastModified:0,format:'step',size:file.length,
  step:encodeSTEPSource(Uint8Array.from(file).buffer,translationMM)}};
}
const initial=revision('closed-profile-hole.step');
const revised=revision('closed-profile-hole-edited.step');
const removed=revision('closed-profile-hole-removed.step');
function setup(){
 const {model,source}=initial,rotation=[0,0,90];
 const profiles=stepProfilesForModel(source,model,rotateModel(model,rotation));
 const cadProfile=profiles.find(p=>p.circle&&p.z===0);
 const parameters={operation:'profile2d',areaMode:'cad-profile',cadProfile,tool:'flat',diameter:4,feed:1100};
 return {name:'Part',originalModel:model,source,modelName:source.name,rotation,setup:{marginX:4,originX:9},
  draft:{name:'Pending',toolNumber:2,parameters:structuredClone(parameters),editingId:1,editingDirty:true,pending:true},
  operations:[{id:1,name:'Back side',parameters,toolNumber:2,result:{paths:[[[0,0,0]]]}}],tools:[]};
}
const roundtrip=state=>parseProject(serializeProject(state));
test('A parked STEP selection always requires review after changing the source, even if the circle still matches',()=>{
 const state=setup();
 state.drafts=[{...structuredClone(state.draft),editingId:null,editingDirty:false,pending:true}];
 const next=updateConfigurationCAD(state,null,revised.model,revised.source);
 const saved=roundtrip(next);
 assert.equal(saved.drafts[0].needsAreaReview,true);
 assert.equal(saved.drafts[0].parameters.feed,1100);
 assert.equal(state.drafts[0].needsAreaReview,undefined);
});
test('A changed STEP circle follows the local rotation, draft and tool settings without reusing paths',()=>{
 const state=setup(),snapshot=structuredClone(state);
 const next=updateConfigurationCAD(state,null,revised.model,revised.source);
 assert.deepEqual(state,snapshot);
 const saved=roundtrip(next);
 assert.deepEqual(saved.rotation,state.rotation);
 assert.equal(saved.setup.marginX,4);assert.equal(saved.setup.originX,9);
 assert.equal(saved.source.step.data,revised.source.step.data);
 assert.equal(saved.draft.editingId,1);assert.equal(saved.draft.editingDirty,true);
 assert.equal(saved.draft.pending,true);assert.equal(saved.operations[0].name,'Back side');
 assert.equal(next.operations[0].result,undefined);
 for(const entry of [saved.draft,saved.operations[0]]){
  assert.equal(entry.needsAreaReview,false);
  assert.equal(entry.parameters.feed,1100);
  assert.ok(Math.abs(entry.parameters.cadProfile.circle.radius-11)<1e-6);
  assert.deepEqual(entry.parameters.cadProfile.circle.center,[23,27]);
 }
 const missing=roundtrip(updateConfigurationCAD(saved,null,removed.model,removed.source));
 assert.equal(missing.operations[0].needsAreaReview,true);
 assert.equal(missing.draft.needsAreaReview,true);
 assert.equal(missing.operations[0].parameters.cadProfile,undefined);
 assert.equal(missing.source.step.data,removed.source.step.data);
});
test('After a STEP to mesh fallback no old STEP face or curve survives and pending reviews remain blocked',()=>{
 const state=setup();
 state.operations.push({id:2,name:'Finish',toolNumber:3,parameters:{operation:'parallel',tool:'ball',
  areaMode:'faces',cadFaces:[state.originalModel.cadFaceRanges[0].id]}},
 {id:3,name:'Review',toolNumber:3,needsAreaReview:true,parameters:{operation:'parallel',tool:'ball',areaMode:'stock'}});
 const mesh=photoBlock(30,20,6),file={name:'Fallback.stl',key:'fixture',size:684,lastModified:1,solidcraftOrigin:true};
 const next=roundtrip(updateConfigurationCAD(state,null,mesh,file));
 assert.equal(next.source.step,undefined);
 assert.ok(next.operations.every(e=>e.needsAreaReview));
 assert.deepEqual(next.operations[1].parameters.cadFaces,[]);
 assert.equal(next.operations[0].parameters.cadProfile,undefined);
 assert.equal(next.draft.needsAreaReview,true);
});
test('Drilling keeps explicit points and the programmed depth, and requires review when the linked hole changes',()=>{
 const state=setup(),manual={kind:'manual',xy:[7,8]};
 const hole=drillHoleFromProfile('step',state.operations[0].parameters.cadProfile);
 state.operations[0].parameters={operation:'drill',areaMode:'stock',tool:'drill',diameter:4,
  drillCycle:'simple',drillHoles:[hole,manual],limitBottomRef:'custom',limitBottomOffset:-7};
 const revisedState=updateConfigurationCAD(state,null,revised.model,revised.source);
 const saved=roundtrip(revisedState),entry=saved.operations[0];
 assert.equal(entry.needsAreaReview,true);
 assert.ok(Math.abs(entry.parameters.drillHoles[0].radius-11)<1e-6);
 assert.deepEqual(entry.parameters.drillHoles[1],manual);
 assert.equal(entry.parameters.limitBottomOffset,-7);
 const lost=roundtrip(updateConfigurationCAD(saved,null,removed.model,removed.source));
 assert.deepEqual(lost.operations[0].parameters.drillHoles,[manual]);
 assert.equal(lost.operations[0].needsAreaReview,true);
});
function layoutSetup(){
 let assembly=createAssembly({...initial,name:initial.source.name,size:[185,100,15],position:[3,4,1]});
 assembly=duplicateInstance(assembly,'i1');
 assembly=addAssemblyModel(assembly,{model:photoBlock(9,9,4),name:'Clamp',source:null});
 assembly.instances[1].position=[62,5,2];assembly.instances[1].rotation=[0,0,90];
 assembly.instances[2].position=[130,35,2];
 const state=setup();
 state.assembly=assembly;
 state.rotation=[0,0,0];
 state.setup={marginX:0,marginY:0,top:0,bottomMargin:0};
 state.operations[0].parameters={operation:'parallel',tool:'ball',areaMode:'faces',areaFaces:[0],assemblyIds:['i1','i2'],feed:700};
 state.draft.parameters=structuredClone(state.operations[0].parameters);
 return state;
}
test('Fixed stock keeps placement and the selected instances but flags old mesh ranges on any source change',()=>{
 const state=layoutSetup(),snapshot=structuredClone(state);
 const next=updateConfigurationCAD(state,'s1',revised.model,revised.source);
 assert.equal(next.originalModel,next.assembly.sources[0].model);
 assert.equal(next.source,next.assembly.sources[0].source);
 assert.deepEqual(state,snapshot);
 const saved=roundtrip(next);
 assert.deepEqual(saved.assembly.size,state.assembly.size);
 assert.deepEqual(saved.assembly.instances.map(p=>[p.rotation,p.position]),state.assembly.instances.map(p=>[p.rotation,p.position]));
 assert.equal(saved.assembly.sources[1].name,'Clamp');
 for(const entry of [saved.draft,saved.operations[0]]){
  assert.equal(entry.needsAreaReview,true);
  assert.deepEqual(entry.parameters.assemblyIds,['i1','i2']);
  assert.deepEqual(entry.parameters.areaFaces,[]);
  assert.equal(entry.parameters.feed,700);
 }
 const other=updateConfigurationCAD(state,'s2',removed.model,removed.source);
 assert.equal(other.originalModel,state.originalModel);
 assert.equal(other.source,state.source);
 assert.equal(roundtrip(other).assembly.sources[1].source.step.data,removed.source.step.data);
});
test('Reject out-of-stock and overlapping placements, missing sources and unsupported rotary frames atomically',()=>{
 const state=layoutSetup(),snapshot=structuredClone(state);
 for(const model of [photoBlock(55,101,5),photoBlock(80,30,5)]){
  assert.throws(()=>updateConfigurationCAD(state,'s1',model,null),{code:'assembly.invalidLayout'});
 }
 assert.throws(()=>updateConfigurationCAD(state,'missing',initial.model,initial.source));
 assert.throws(()=>updateConfigurationCAD(setup(),'s2',initial.model,initial.source));
 assert.throws(()=>updateConfigurationCAD({...setup(),rotary:{}},null,initial.model,initial.source));
 assert.deepEqual(state,snapshot);
});
