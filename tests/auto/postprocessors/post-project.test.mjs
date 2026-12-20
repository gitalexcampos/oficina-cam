import assert from 'node:assert/strict';
import {validateFixtures} from '../../../src/safety/fixtures.js';
import fs from 'node:fs';
import vm from 'node:vm';
import {serializeProject,parseProject,PROJECT_VERSION} from '../../../src/projects/project.js';
import {getPostProcessor} from '../../../src/postprocessors/post-processors.js';
import {renderPostProcessorUI} from '../../../src/postprocessors/post-processor-ui.js';
import {defaultMachineProfile,validateMachineProfile} from '../../../src/machines/machine-profile.js';
import {updateSetupParameters} from '../../../src/projects/setup-update.js';

const model={size:[4,4,2],triangles:[[0,0,-2,4,0,0,0,4,0]]},parameters={operation:'parallel',tool:'ball',diameter:4,flute:12,feed:1800,plunge:300,rpm:15000,step:.1,meshTolerance:.01};
const state={name:'Portable post',modelName:'Part.stl',originalModel:model,rotation:[0,0,0],setup:{top:0,marginX:0,marginY:0},draft:{parameters,name:'Finish',toolNumber:2,editingId:null,editingDirty:true,pending:true},operations:[{id:1,name:'Finish',toolNumber:2,parameters,selected:true,needsAreaReview:false}],tools:[]};
const baseline=parseProject(serializeProject(state));
assert.equal(baseline.postProcessor,'mach3');assert.equal(Object.hasOwn(state,'postProcessor'),false);
for(const postProcessor of ['mach3','grbl','linuxcnc','mach4','fluidnc','ddcs31','ddcs41','ddcsexpert','estlcam','masso']){
 const raw=serializeProject({...state,postProcessor}),loaded=parseProject(raw);
 assert.equal(JSON.parse(raw).postProcessor,postProcessor);assert.equal(loaded.postProcessor,postProcessor);assert.equal(serializeProject(loaded),raw);
 for(const key of ['operations','draft','setup','originalModel','tools','machine'])assert.deepEqual(loaded[key],baseline[key],postProcessor+' cannot rewrite '+key);
}
for(const version of [1,PROJECT_VERSION]){
 const saved=JSON.parse(serializeProject(state));saved.version=version;delete saved.postProcessor;
 const restored=parseProject(JSON.stringify(saved));assert.equal(restored.postProcessor,'mach3');assert.deepEqual(restored.operations,baseline.operations);
}
for(const invalid of [null,false,0,{},[],'','Mach3','unknown']){
 assert.throws(()=>serializeProject({...state,postProcessor:invalid}),/processador/);
 const saved=JSON.parse(serializeProject(state));saved.postProcessor=invalid;assert.throws(()=>parseProject(JSON.stringify(saved)),/processador/);
}

// Execute the actual app setter/capture/restore and persistence transaction.
// Geometry and browser storage stay behind controlled boundaries.
const source=fs.readFileSync('src/app/app.js','utf8');
function appFunction(name){const found=new RegExp('(?:^|\\n)((?:async )?function '+name+'\\()').exec(source);assert.ok(found,name);const start=found.index+(source[found.index]==='\n'?1:0);for(let end=source.indexOf('\n',start);end>=0;end=source.indexOf('\n',end+1)){const text=source.slice(start,end);try{new vm.Script(text);return text;}catch{}}throw Error('Cannot isolate '+name);}
function harness(){
 const nodes=new Map(),events=[],saved=[],paths=[[[0,0,0],[4,0,0]]],result={p:{...parameters},paths},entry={...structuredClone(state.operations[0]),result};
 const node=id=>{if(!nodes.has(id))nodes.set(id,{value:'0',textContent:'',dataset:{},checked:false,hidden:false});return nodes.get(id);};
 const c={fixtureManager:null,validateFixtures,selectedPostProcessor:'mach3',getPostProcessor,renderPostProcessorUI,selectedMachine:defaultMachineProfile(),validateMachineProfile,defaultMachineProfile,machineLibraryUI:null,
  structuredClone,Date,Object,Math,Number,Array,WeakMap,Promise,serializeProject:value=>serializeProject(JSON.parse(JSON.stringify(value))),updateSetupParameters,entries:[entry],result,originalModel:model,model,appliedRotation:[0,0,0],setupIds:[],rotationIds:[],projectDefaultView:{},
  projectRestoring:false,projectDirty:false,editingDirty:true,draftPending:true,rotationPending:false,selectedFaces:new Set(),cavitySelections:[],simulationOutlines:new WeakMap(),projectSource:null,linkedSTLHandle:null,projectFileHandle:null,projectWriteTail:Promise.resolve(),
  yaw:0,pitch:.8,roll:0,zoom:1,panX:0,panY:0,$:node,document:{getElementById:node,querySelectorAll:()=>[]},
  captureProjectDraft:()=>structuredClone(state.draft),operationParameters:e=>e.parameters,collectProjectTools:()=>[],projectDocumentName:()=> 'Portable.ofcam',activeProjectTab:()=>({recoverySlot:'slot-one'}),
  markProjectChanged(){events.push('dirty');c.projectDirty=true;},invalidate(){events.push('invalidate');},clearSimulation(){events.push('clear-simulation');},
  rotateModel:m=>m,applyParameterInputs(){},setZeroPicking(){},updateModelLabels(){},updateMeshUI(){},updateToolUI(){},updateOriginPreview(){},updateLimitsPreview(){},updateFacePreview(){},updateAreaUI(){},renderProgram(){},draw(){},
  saveProjectRecovery:async record=>{saved.push(record);},showProjectRecovery:record=>{c.recovery=record;},writeProjectHandle:async()=>{throw Error('No destination is expected in this recovery test');}
 };
 node('project-name').value=state.name;node('filename').textContent=state.modelName;
 for(const [id,value]of Object.entries({'sim-quality':'detail','sim-material':'default','sim-view':'stock','sim-speed':'50','sim-lighting':'studio','sim-light-angle':'315','sim-contrast':'60'}))node(id).value=value;
 vm.createContext(c);vm.runInContext(['setProjectPostProcessor','currentModelName','captureProjectState','applyProjectState','projectSnapshot','queueProjectWrite','persistProjectSnapshot'].map(appFunction).join('\n'),c);
 return {c,node,events,saved,result,entry,paths};
}
{
 const h=harness(),{c,node,events,result,entry,paths}=h,before=structuredClone(entry);
 c.setProjectPostProcessor('grbl');assert.equal(c.selectedPostProcessor,'grbl');assert.equal(node('post-processor').value,'grbl');assert.equal(node('view-post-processor').textContent,'GRBL 1.1');assert.deepEqual(events,['dirty']);
 assert.equal(c.result,result);assert.equal(c.entries[0],entry);assert.equal(c.result.paths,paths);assert.deepEqual(entry,before);assert.equal(c.editingDirty,true);assert.equal(c.draftPending,true);
 c.setProjectPostProcessor('grbl');assert.deepEqual(events,['dirty'],'selecting the current post does not dirty the project again');
 c.setProjectPostProcessor('linuxcnc',{dirty:false});assert.equal(c.captureProjectState().postProcessor,'linuxcnc');assert.deepEqual(events,['dirty']);
 for(const invalid of [null,'unknown'])assert.throws(()=>c.setProjectPostProcessor(invalid));assert.equal(c.selectedPostProcessor,'linuxcnc');assert.equal(node('post-processor').value,'linuxcnc');assert.deepEqual(events,['dirty']);
 const snapshot=c.projectSnapshot();assert.equal(parseProject(snapshot.raw).postProcessor,'linuxcnc');assert.equal(snapshot.slotId,'slot-one');
 const outcome=await c.persistProjectSnapshot(snapshot);assert.equal(outcome.recoverySaved,true);assert.equal(outcome.fileSaved,false);assert.equal(parseProject(h.saved[0].raw).postProcessor,'linuxcnc');assert.equal(h.saved[0].raw,snapshot.raw);
 c.setProjectPostProcessor('mach3');assert.equal(parseProject(h.saved[0].raw).postProcessor,'linuxcnc','stored recovery is an immutable portable snapshot');
 c.applyProjectState(parseProject(h.saved[0].raw));assert.equal(c.selectedPostProcessor,'linuxcnc');assert.equal(node('post-processor').value,'linuxcnc');assert.equal(c.projectDirty,false);assert.equal(c.entries[0].result,null,'opening retains the existing recalculation policy');
}
{
 const {c,node,events,result,entry}=harness();
 for(const postProcessor of [null,'unknown'])assert.throws(()=>c.applyProjectState({...baseline,postProcessor}));
 assert.equal(c.result,result);assert.equal(c.entries[0],entry);assert.equal(c.projectRestoring,false);assert.deepEqual(events,[],'bad controller metadata fails before destructive restoration');
 c.setProjectPostProcessor('grbl');const legacy={...baseline};delete legacy.postProcessor;c.applyProjectState(legacy);assert.equal(c.selectedPostProcessor,'mach3');assert.equal(node('post-processor').value,'mach3');
}
console.log('PASS: post selection is strict portable metadata; legacy default, save/open/recovery, actual app setter atomicity, no recalculation or draft/path changes, and UI restoration.');
