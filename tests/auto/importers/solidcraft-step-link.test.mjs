import {createConfigurationBook,changeConfiguration,configurationDocument} from '../../../src/projects/project-configurations.js';
import {propagateConfigurationCAD,dropConfigurationSources} from '../../../src/projects/configuration-cad.js';
import {remapConfigurationRegions,updateConfigurationCAD} from '../../../src/projects/configuration-cad-update.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import initOCCT from 'occt-import-js';
import {rotateModel,parseSTL,generate} from '../../../src/cam/engine.js';
import {createSolidCraftController} from '../../../src/desktop/solidcraft-desktop.js';
import {convertCADMesh,encodeSTEPSource,MODEL_MAX_BYTES} from '../../../src/importers/model-import.js';
import {sameSTEPGeometry,stepProfilesForModel,matchSTEPProfile} from '../../../src/importers/step-profiles.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';
import {remapProjectRegions} from '../../../src/projects/project-regions.js';
import {selectedCADProfiles,cadProfileParameters} from '../../../src/cam/2d/profile-2d.js';
import {exportBinarySTL} from '../../../src/importers/stl-export.js';
import {motionPlan} from '../../../src/simulation/simulation.js';

const occt=await initOCCT();
const file=name=>fs.readFileSync(new URL('../../fixtures/'+name,import.meta.url));
const base=file('closed-profile-hole.step'),edited=file('closed-profile-hole-edited.step'),other=file('solidcraft-linked-other.step');
const renamed=Buffer.from(base.toString('utf8').replace(/FILE_NAME\([^;]+\);/,"FILE_NAME('changed.step','2026-12-13',('User'),(''),'writer','','');")
 .replaceAll("'Plate'","'Different export label'").replace(/#(\d+)/g,(_,id)=>'#'+(1000+Number(id))));
const binary=(value)=>Buffer.from(value).toString('base64');
const decode=buffer=>occt.ReadStepFile(new Uint8Array(buffer),{linearUnit:'millimeter',linearDeflectionType:'absolute_value',linearDeflection:.05,angularDeflection:.25});
const options={documentKey:'file-sha256:'+'a'.repeat(64),documentName:'Two bodies'};
const bodies=[{id:'feature:1:Plate',name:'Plate'},{id:'feature:4:OtherBody',name:'OtherBody'}];
let revision=1,documentId='runtime-a',offline=false,plateBytes=base,forceMesh=false,wrongBody=false,requests=[],messages=[];
let task;
const source=fs.readFileSync(new URL('../../../src/app/app.js',import.meta.url),'utf8');
const extract=name=>{
 const start=source.search(new RegExp('(?:async )?function '+name+'\\('));
 const end=source.indexOf('\nfunction ',start+1);
 return source.slice(start,end);
};
// Exercise the real app update and replacement path through the existing
// controller. The bridge mock exposes two different fixture bodies.
const c={rotateModel,parseSTL,remapConfigurationRegions,convertCADMesh,encodeSTEPSource,MODEL_MAX_BYTES,stepProfilesForModel,matchSTEPProfile,sameSTEPGeometry,remapProjectRegions,selectedCADProfiles,cadProfileParameters,
 projectSource:null,entries:[],version:1,projectSessionVersion:1,projectIOVersion:0,projectIOBusy:false,originalModel:null,model:null,appliedRotation:[0,0,0],
 draftNeedsAreaReview:false,result:null,selectedFaces:new Set(),cavitySelections:[],linkedSTLHandle:null,editingId:null,projectRestoring:false,
 atob,structuredClone,crypto,camWorkspace:{open(){}},$:()=>({}),
 importCADInWorker:async buffer=>decode(buffer),stlFingerprint:async()=>null,
 sameSTLGeometry:(a,b)=>JSON.stringify(a)===JSON.stringify(b),stlExportFilename:name=>name.replace(/\.[^./]+$/,'')+'.stl',
 solidCraftContext:()=>({key:'test-project',busy:c.projectIOBusy,link:c.projectSource?.solidcraft??null}),
 captureProjectDraft:()=>({parameters:{operation:'parallel'}}),operationParameters:entry=>entry.parameters,
 projectMessage:message=>messages.push(message),setModel:model=>{c.originalModel=c.model=model;}};
for(const name of ['invalidate','setZeroPicking','applyParameterInputs','clearSimulation','updateModelLabels','updateMeshUI','updateToolUI','updateOriginPreview','updateLimitsPreview','updateFacePreview','updateAreaUI','updateProjectUI','renderProgram','draw','markProjectChanged'])c[name]=()=>{};
vm.createContext(c);
vm.runInContext(extract('replaceProjectModel')+'\n'+extract('applySolidCraftModel'),c);
const create=()=>createSolidCraftController({
 status:async()=>{if(offline)throw Object.assign(Error('closed'),{name:'NotFoundError'});return {activeDocumentId:documentId,documents:[{...options,id:documentId,name:options.documentName,revision,bodies}]};},
 exportModel:async request=>{
  requests.push(request);
  const meshOnly=forceMesh||request.meshOnly;
  const chosen=request.bodyId===bodies[0].id?plateBytes:other;
  const bytes=meshOnly?exportBinarySTL(c.originalModel):chosen;
  return {...request,bodyId:wrongBody?bodies[1].id:request.bodyId,format:meshOnly?'stl':'step',bytesBase64:binary(bytes),name:(request.bodyId===bodies[0].id?'Plate':'OtherBody')+(meshOnly?'.stl':'.step')};
 },
 getContext:c.solidCraftContext,applyModel:(output,context)=>c.applySolidCraftModel(output,context),setLink:link=>{if(c.projectSource)c.projectSource.solidcraft=link;},
 schedule:callback=>{task=callback;return 1;},cancelSchedule(){task=null;}
});
let controller=create();
assert.equal(await controller.connect(documentId,bodies[1].id),true);
assert.deepEqual(c.originalModel.size,[16,12,7]);
assert.deepEqual([requests.at(-1).documentId,requests.at(-1).bodyId],[documentId,bodies[1].id]);
assert.deepEqual(c.projectSource.step.translationMM,[-72,6,-7]);
await controller.connect(documentId,bodies[0].id);
assert.deepEqual(c.originalModel.size,[50,40,8]);
c.appliedRotation=[0,0,90];c.model=rotateModel(c.originalModel,c.appliedRotation);
const params={operation:'parallel',tool:'ball',diameter:4,step:1,resolution:.4,feed:1000,plunge:300,flute:12,safe:5,depth:1,rpm:15000,top:0,marginX:2,marginY:3,allowance:0,direction:'x',meshMode:'adaptive',meshTolerance:.1,limitTopRef:'stock-top',limitBottomRef:'model-top',limitBottomOffset:-1};
const result=generate(c.model,params),originalModel=c.originalModel,prev=c.projectSource.step;
c.entries=[{id:1,name:'Finishing',toolNumber:1,parameters:params,result}];
// Share the same body with an inactive setup in a different orientation.
// Exercise both the native adapter's automatic callback and the real workspace
// preflight before any peer can see the replacement.
const doc=()=>({name:'Linked plate',modelName:c.projectSource.name,originalModel:c.originalModel,
 rotation:c.appliedRotation,setup:{marginX:2,marginY:3},draft:{parameters:params,toolNumber:1},
 operations:c.entries.map(({result,...entry})=>entry),source:c.projectSource,tools:[]});
const first=createConfigurationBook();
const {next:book}=changeConfiguration(first,{id:first.activeId,name:'Back',action:'duplicateLinked'},
 {document:{...doc(),rotation:[0,0,0],setup:{marginX:4}},entries:c.entries,solidCraftBinding:controller.captureBinding()},null,'Front');
const tab={configurationBook:book};
const front=()=>tab.configurationBook.items[0];
// The VM's plain objects have another realm's prototypes. Validate native
// data with the same realm as the project reader.
const serializeSnapshot=value=>serializeProject(structuredClone(value));
Object.assign(c,{activeProjectTab:()=>tab,captureProjectState:doc,configurationDocument,serializeProject:serializeSnapshot,
 updateConfigurationCAD,propagateConfigurationCAD,dropConfigurationSources,translateText:t=>t});
vm.runInContext(extract('stageConfigurationSources')+'\n'+extract('shareModelRevision'),c);
plateBytes=renamed;revision++;
assert.equal(await controller.updateNow(),true,controller.getState().error);
assert.strictEqual(c.originalModel,originalModel);
assert.strictEqual(c.entries[0].result,result);
assert.equal(c.projectSource.step.data,binary(renamed));
assert.equal(sameSTEPGeometry(prev,c.projectSource.step),true);
assert.equal(controller.getState().mode,'unchanged');

assert.equal(front().session.entries[0].result,result);
assert.equal(front().state.source.step.data,binary(renamed));
const prior=tab.configurationBook;
controller.start();plateBytes=edited;revision++;
c.serializeProject=()=>{throw Error('size limit');};
assert.equal(await controller.updateNow(),false);
assert.equal(tab.configurationBook,prior);
assert.equal(c.entries[0].result,result);
assert.equal(c.projectSource.step.data,binary(renamed));
c.serializeProject=serializeSnapshot;
await task();
assert.equal(c.entries[0].result,null);
assert.equal(c.entries[0].parameters.feed,1000);
assert.deepEqual(c.model.size,[40,50,8]);assert.deepEqual(c.appliedRotation,[0,0,90]);
assert.equal(c.projectSource.step.data,binary(edited));
assert.equal(sameSTEPGeometry(prev,c.projectSource.step),false);
assert.equal(requests.at(-1).bodyId,bodies[0].id);

assert.equal(front().session,undefined);
assert.equal(front().state.source.step.data,binary(edited));
assert.deepEqual(front().state.rotation,[0,0,0]);
assert.equal(front().state.setup.marginX,4);
const savedBook=parseProject(serializeSnapshot(configurationDocument(tab.configurationBook,doc())),{lazyConfigurations:true});
tab.configurationBook=createConfigurationBook(savedBook);
const saved=serializeProject({name:'Linked plate',originalModel:c.originalModel,rotation:c.appliedRotation,setup:{marginX:2,marginY:3},draft:{parameters:params,toolNumber:1},operations:structuredClone(c.entries),source:structuredClone(c.projectSource),tools:[]});
const reopened=parseProject(saved);
controller.destroy();offline=true;documentId='runtime-reopened';
c.projectSource=reopened.source;c.originalModel=reopened.originalModel;c.model=rotateModel(c.originalModel,reopened.rotation);
assert.ok(motionPlan(generate(c.model,reopened.operations[0].parameters)).duration>0);
controller=create();
assert.equal(await controller.updateNow(),false);assert.equal(controller.getState().mode,'offline');
offline=false;assert.equal(await controller.updateNow(),true);assert.equal(controller.getState().mode,'unchanged');
assert.equal(requests.at(-1).bodyId,bodies[0].id);assert.equal(requests.at(-1).documentId,'runtime-reopened');

// A valid STL fallback is installed as this revision's only source. A failed
// same-revision retry or a wrongly identified native reply must not mutate it.
plateBytes=Buffer.from('not readable as STEP');revision++;
assert.equal(await controller.updateNow(),true);
assert.equal(requests.at(-1).meshOnly,true);
assert.equal(requests.at(-1).bodyId,bodies[0].id);
assert.equal(requests.at(-1).revision,revision);
assert.ok(!c.projectSource.step);assert.equal(c.projectSource.name,'Plate.stl');
assert.equal(front().state.source.step,undefined);
assert.equal(front().state.source.solidcraft.documentId,documentId);
assert.equal(front().state.source.solidcraft.bodyId,bodies[0].id);
assert.equal(parseProject(serializeSnapshot(configurationDocument(tab.configurationBook,doc()))).configurations.length,2);
assert.match(messages.at(-1),/Somente malha STL/);
wrongBody=true;forceMesh=true;revision++;
assert.equal(await controller.updateNow(),false);
assert.equal(c.projectSource.solidcraft.revision,revision-1);
assert.equal(c.projectSource.solidcraft.bodyId,bodies[0].id);
controller.destroy();
console.log('PASS: selected body only, original STEP revision, unchanged metadata rewrite, changed hole and setup, embedded offline project, exact reconnect, validated STL fallback and wrong-body rejection.');
