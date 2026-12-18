import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {machineHolderResultMatches} from '../../../src/machines/machine-tool.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as planarContext from '../../../src/postprocessors/program.js';
import {normalize,generate,validate} from '../../../src/cam/engine.js';
import {getMaterialPreset} from '../../../src/tools/material-presets.js';
import {serializeProject,parseProject} from '../../../src/projects/project.js';
import {defaultLibraryTools,serializeToolLibrary,readToolLibrary,TOOL_LIBRARY_KEY} from '../../../src/tools/tool-library.js';
import {savePreset,defaultPresetForTool,readPresetLibrary,getPresetForTool,presetReferenceCutter,presetProposal} from '../../../src/tools/preset-library.js';
import {createProgram,snapshotOperationResult,operationNames} from '../../../src/postprocessors/program.js';
import {CAM_HELP} from '../../../src/ui/help-content.js';

// Run the real app callback and operation save lifecycle. Only browser/view
// effects are doubled; parameter reading, invalidation and persistence are real.
const source=fs.readFileSync('src/app/app.js','utf8');
function appFunction(name){
 const match=new RegExp('(?:^|\\n)((?:async )?function '+name+'\\()').exec(source);assert.ok(match,name);
 const start=match.index+(source[match.index]==='\n'?1:0);
 for(let end=source.indexOf('\n',start);end>=0;end=source.indexOf('\n',end+1)){
  const candidate=source.slice(start,end);try{new vm.Script(candidate);return candidate;}catch{}
 }
 throw Error('Cannot isolate '+name);
}
const plain=value=>JSON.parse(JSON.stringify(value));
const model=normalize([[0,0,0,12,0,3,12,10,3],[0,0,0,12,10,3,0,10,0]]);
const base={parallelAngle:0,profilePassMode:'multiple',profileWidth:0,profileRampAngle:2,profileTabs:false,profileTabShape:'rectangular',profileTabWidth:4,profileTabHeight:1,profileTabPosition:'distance',profileTabSpacing:32,profileTabCount:4,profileTabPoints:[],operation:'parallel',pathControl:'continuous',tool:'flat',libraryToolId:'flat-4',diameter:4,flute:15,flutes:2,reach:40,taperAngle:4.18,step:.5,resolution:1,feed:800,plunge:150,rpm:12000,safe:12,depth:2,allowance:.2,marginX:0,marginY:0,top:0,bottomMargin:0,direction:'x',meshMode:'adaptive',meshTolerance:.1,originAxis:'x+',originRef:'stock',originPoint:4,originZ:'stock-top',originX:0,originY:0,originZValue:0,limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'model-bottom',limitBottomOffset:0,areaMode:'stock',areaFaces:[],faceZ:0,faceExtension:1,facePattern:'zigzag',faceMarginX:0,faceMarginY:0,faceExtraPasses:1,faceSelectionMode:'curved',faceAngle:20,contourHeight:'surface',adaptiveLoad:1.6,adaptiveFineStep:1,adaptiveHelixDiameter:2,adaptiveRampAngle:3};
const savedResult=generate(model,base);
function harness(operation='parallel',{editing=true}={}){
 const parameters={...structuredClone(base),operation},nodes=new Map(),messages=[],stored=new Map([[TOOL_LIBRARY_KEY,serializeToolLibrary(defaultLibraryTools())]]);
 const c={machineHolderResultMatches,selectedMachine:defaultMachineProfile(),fixtureManager:null,operation,model,entries:[{id:1,name:'Operação atual',toolNumber:1,selected:true,parameters:structuredClone(parameters),result:savedResult},{id:2,name:'Outra operação',toolNumber:1,selected:false,parameters:{...structuredClone(base),feed:900},result:savedResult}],
  editingId:editing?1:null,editingDirty:false,draftPending:false,draftNeedsAreaReview:false,selectedOperationId:1,nextOperationId:3,result:savedResult,
  worker:null,cavityWorker:null,recalculationRun:null,rotationPending:false,projectIOBusy:false,projectRestoring:false,projectDefaultParameters:structuredClone(base),projectDirty:false,
  selectedFaces:new Set(),cavitySelections:[],profileTabPoints:[],pickingProfileTabs:false,pickingArea:false,pickingZero:false,calculationTimer:0,version:0,sim:{running:true},marks:0,
  ids:vm.runInNewContext(source.match(/,ids=(\[[^\n]*?\]);let model=/)[1]),
  ...planarContext,structuredClone,Math,Number,Array,Object,Set,Error,JSON,validate,createProgram,snapshotOperationResult,operationNames,
  window:{localStorage:{getItem:key=>stored.get(key)??null,setItem:(key,value)=>stored.set(key,value)}},
  $(id){if(!nodes.has(id))nodes.set(id,{get value(){return this._value??'';},set value(value){this._value=String(value);},hidden:false,disabled:false,textContent:'',checked:false});return nodes.get(id);},
  status(message,kind='info'){messages.push({message,kind});},markProjectChanged(){c.projectDirty=true;c.marks++;},clearTimeout(){},
  cancelProgramRecalculation(){},cancelCavityDetection(){},updateMeshUI(){},updateToolUI(){},clearSimulation(){c.sim=null;},updateOriginPreview(){},updateLimitsPreview(){},updateFacePreview(){},updateAreaUI(){},updateProfileUI(){},renderProgram(){},draw(){},showProgram(){},
  selectedEntries(){return c.entries.filter(entry=>entry.selected!==false);}
 };
 c.appStorage=()=>c.window.localStorage;
 for(const [key,value] of Object.entries(parameters))if(c.ids.includes(key))c.$(key).value=value;
 c.$('smoothingTolerance').value='0.01'; // Match the optional field's HTML default.
 for(const key of ['shankDiameter'])c.$(key).value=''; // Optional assembly geometry starts unknown.
 c.$('libraryToolId').value=parameters.libraryToolId;
 c.$('operation-name').value='Operação atual';c.$('tool-number').value=1;c.$('cavity-height-mode').value='auto';c.$('cavity-height').value=0;
 vm.createContext(c);vm.runInContext(['readParameters','captureProjectParameters','applyMaterialPreset','invalidate','operationParameters','checkOperationMetadata','saveOperation','resetDraft','programReady'].map(appFunction).join('\n'),c);
 return {c,messages,stored};
}
function unchangedState(h){const {c}=h;return {parameters:plain(c.captureProjectParameters()),entries:plain(c.entries),storage:[...h.stored],result:c.result,sim:c.sim,version:c.version,dirty:c.editingDirty,pending:c.draftPending,marks:c.marks,messages:h.messages.length};}

// Validation is atomic even when a valid field precedes the invalid field.
for(const operation of ['parallel','rough','adaptive3d','contours2d','face']){
 const h=harness(operation),c=h.c;
 const forbidden=['operation','tool','libraryToolId','diameter','flute','flutes','reach','taperAngle','safe','top','originX','areaFaces','allowance','faceZ','limitBottomOffset','adaptiveHelixDiameter','adaptiveRampAngle',...(operation==='adaptive3d'?['step']:['adaptiveLoad','adaptiveFineStep']),...(['rough','adaptive3d','profile2d'].includes(operation)?[]:['depth'])];
 for(const key of forbidden){const before=unchangedState(h);assert.throws(()=>c.applyMaterialPreset({feed:1900,[key]:1}),/preset inválidos/);assert.deepEqual(unchangedState(h),before,key+' cannot partially apply a preset');}
 for(const value of [NaN,Infinity,-Infinity,0,-1,'1800',null,true]){const before=unchangedState(h);assert.throws(()=>c.applyMaterialPreset({rpm:16000,feed:value}),/preset inválidos/);assert.deepEqual(unchangedState(h),before);}
 for(const value of [null,undefined,{},[],{unknown:1}]){const before=unchangedState(h);assert.throws(()=>c.applyMaterialPreset(value),/preset inválidos/);assert.deepEqual(unchangedState(h),before);}
 for(const [key,value] of [['feed',3000.001],['plunge',3000.001],['rpm',24000.001],[operation==='adaptive3d'?'adaptiveLoad':'step',3.201],...(['rough','adaptive3d','profile2d'].includes(operation)?[['depth',15.001]]:[])]){
  const before=unchangedState(h);assert.throws(()=>c.applyMaterialPreset({feed:1800,[key]:value}),/limites da máquina ou da ferramenta/);assert.deepEqual(unchangedState(h),before,key+' must respect machine/cutter limits before any fields are changed');
 }
 if(operation==='adaptive3d'){
  const before=unchangedState(h);assert.throws(()=>c.applyMaterialPreset({feed:1800,depth:.5,adaptiveFineStep:1}),/limites da máquina ou da ferramenta/);assert.deepEqual(unchangedState(h),before,'wall passes must fit the newly proposed axial layer');
 }
}
for(const operation of ['parallel','rough','adaptive3d','contours2d','face']){
 const h=harness(operation),changes={feed:3000,plunge:3000,rpm:24000,[operation==='adaptive3d'?'adaptiveLoad':'step']:3.2,...(['rough','adaptive3d','profile2d'].includes(operation)?{depth:15}:{}),...(operation==='adaptive3d'?{adaptiveFineStep:0}:{})};
 h.c.applyMaterialPreset(changes);const after=plain(h.c.readParameters());for(const [key,value] of Object.entries(changes))assert.equal(after[key],value,'inclusive maximum/disabled wall passes: '+key);
}
for(const busy of ['projectIOBusy','worker','cavityWorker','recalculationRun','rotationPending']){
 const h=harness(),c=h.c;c[busy]=busy.endsWith('Worker')||busy==='worker'||busy==='recalculationRun'?{}:true;const before=unchangedState(h);
 assert.throws(()=>c.applyMaterialPreset({feed:1800,rpm:15000,plunge:300,step:.1}),/Aguarde/);assert.deepEqual(unchangedState(h),before,busy+' prevents preset application');
}

// A real suggestion changes only its advertised fields. Existing operation
// snapshots/library stay untouched until explicit save of the edited item.
{
 const h=harness('face'),c=h.c;c.$('faceMultiPass').checked=true;
 const before=plain(c.entries);c.applyMaterialPreset({feed:1800,depth:.5});
 assert.equal(c.readParameters().depth,.5);assert.equal(c.readParameters().faceMultiPass,true);
 assert.deepEqual(plain(c.entries),before,'face preset depth only changes the current draft');
 c.$('faceMultiPass').checked=false;
 assert.throws(()=>c.applyMaterialPreset({depth:1}),/preset inválidos/,'top-only face keeps the current depth inactive');
}
for(const operation of ['parallel','rough','adaptive3d','contours2d','face']){
 const h=harness(operation),c=h.c,before=plain(c.readParameters()),entriesBefore=plain(c.entries),libraryBefore=[...h.stored];
 const proposal=getMaterialPreset('plywood',before);assert.equal(proposal.blocked,undefined);const changes=structuredClone(proposal.changes),version=c.version;
 c.applyMaterialPreset(changes);
 const after=plain(c.readParameters());assert.deepEqual(after,{...before,...changes},operation+' only changes preview fields');assert.deepEqual(changes,proposal.changes,'callback never mutates the proposal');
 assert.equal(after.libraryToolId,'flat-4','applying a material keeps the linked cutter');
 assert.deepEqual(plain(c.entries),entriesBefore);assert.deepEqual([...h.stored],libraryBefore);assert.equal(c.result,null);assert.equal(c.sim,null);assert.equal(c.editingDirty,true);assert.equal(c.projectDirty,true);assert.equal(c.version,version+1);assert.equal(h.messages.at(-1).kind,'success');
 assert.equal(c.saveOperation(),false,'old calculated result cannot save the modified preset');
 assert.equal(c.saveOperation({allowPending:true}),true,h.messages.at(-1)?.message);assert.equal(c.entries[0].result,null);assert.deepEqual(plain(c.entries[1]),entriesBefore[1]);assert.deepEqual([...h.stored],libraryBefore);
 for(const [key,value] of Object.entries(changes))assert.equal(c.entries[0].parameters[key],value,key+' numeric value saved in operation');
 const state={name:'Teste dos presets',modelName:'Teste.stl',originalModel:model,rotation:[0,0,0],setup:{},draft:{name:'',toolNumber:1,editingId:null,editingDirty:false,pending:false,parameters:plain(c.captureProjectParameters())},operations:plain(c.entries),tools:defaultLibraryTools()};
 const reopened=parseProject(serializeProject(state));for(const [key,value] of Object.entries(changes))assert.equal(reopened.operations[0].parameters[key],value,key+' survives portable save/open without a preset lookup');
 assert.equal(reopened.operations[0].parameters.libraryToolId,'flat-4');
 assert.deepEqual(reopened.operations[1].parameters,entriesBefore[1].parameters);assert.deepEqual(reopened.tools,defaultLibraryTools());
}
{
 const h=harness('parallel',{editing:false}),c=h.c,entries=plain(c.entries);c.applyMaterialPreset({feed:1800,rpm:15000,plunge:300,step:.1});
 assert.equal(c.draftPending,true);assert.equal(c.editingDirty,false);assert.equal(c.selectedOperationId,null);assert.equal(c.result,null);assert.deepEqual(plain(c.entries),entries,'a new draft does not overwrite a selected saved operation');
 assert.equal(c.saveOperation({allowPending:true}),true);assert.equal(c.entries.length,3);assert.deepEqual(plain(c.entries.slice(0,2)),entries);assert.equal(c.entries[2].parameters.feed,1800);
}
// Use the app's real lookup and application: one material carries independent
// values for all strategies; only the current operation receives its profile.
{
 const tool=defaultLibraryTools()[0],operations=['face','rough','adaptive3d','contours2d','profile2d','parallel'];
 const record={...defaultPresetForTool(tool,'softwood'),id:'custom-integration-preset',material:'custom-integration',name:'Material de teste',needsReview:false,reviewReason:'',operations:Object.fromEntries(operations.map((operation,index)=>[operation,{stepPercent:5+index,depthPercent:30+index*10,feed:700+index*100,plunge:100+index*20,rpm:14000+index*1000}]))};
 for(const operation of operations){
  const h=harness(operation),c=h.c;c.$('libraryToolId').value=tool.id;
  savePreset(c.window.localStorage,record);
  Object.assign(c,{readToolLibrary,readPresetLibrary,getPresetForTool,presetReferenceCutter:value=>presetReferenceCutter(plain(value)),presetProposal:(input,p,options)=>presetProposal(plain(input),plain(p),plain(options))});
  vm.runInContext(['resolvePresetTool','getOperationPreset','getOperationPresetMaterials'].map(appFunction).join('\n'),c);
  const before=unchangedState(h),parameters=c.readParameters(),profile=record.operations[operation];
  assert.deepEqual(plain(c.getOperationPresetMaterials(parameters)),[{id:'custom-integration',label:'Material de teste'}]);
  const proposal=c.getOperationPreset('custom-integration',parameters);assert.equal(proposal.blocked,undefined);
  assert.equal(proposal.changes.feed,profile.feed);assert.equal(proposal.changes.plunge,profile.plunge);assert.equal(proposal.changes.rpm,profile.rpm);
  assert.equal(proposal.changes[operation==='adaptive3d'?'adaptiveLoad':'step'],tool.diameter*profile.stepPercent/100);
  assert.equal(proposal.changes.depth,['rough','adaptive3d','profile2d'].includes(operation)?tool.diameter*profile.depthPercent/100:undefined);
  c.applyMaterialPreset(proposal.changes);
  assert.equal(c.readParameters().feed,profile.feed);assert.deepEqual(plain(c.entries),before.entries);assert.deepEqual([...h.stored],before.storage,'apply never mutates the preset profiles');
  const noLink={...parameters,libraryToolId:'unknown'};assert.deepEqual(plain(c.getOperationPresetMaterials(noLink)),[]);
 }
}
for(const key of ['flutes','library-flutes','material-preset-select','material-preset-apply'])assert.ok(CAM_HELP[key]?.title&&CAM_HELP[key]?.text,'contextual help for '+key);
assert.equal(CAM_HELP['library-flutes'],CAM_HELP.flutes);
console.log('PASS: material preset callback is transactional, blocks busy/invalid changes, only edits permitted operation fields, invalidates current paths, preserves saved operations/library, and saves portable numeric parameters.');

{
 const h=harness('drill'),c=h.c;c.drillHoles=[{kind:'manual',xy:[4,5]}];c.$('tool').value='drill';
 for(const [field,value] of Object.entries({drillAngle:118,drillCycle:'peck',drillPeck:4,drillRetract:2,'drill-safe':12}))c.$(field).value=value;
 const before=plain(c.readParameters()),entries=plain(c.entries);
 for(const changes of [{feed:360,drillPeck:0.0005},{feed:360,drillPeck:20},{feed:360,plunge:200}]){
  assert.throws(()=>c.applyMaterialPreset(changes));assert.deepEqual(plain(c.readParameters()),before);
 }
 c.applyMaterialPreset({feed:360,rpm:3600,drillPeck:3});
 assert.deepEqual(plain(c.readParameters()),{...before,feed:360,plunge:360,rpm:3600,drillPeck:3});
 assert.deepEqual(plain(c.entries),entries);assert.equal(c.result,null);
 c.$('drillCycle').value='simple';assert.throws(()=>c.applyMaterialPreset({feed:450,drillPeck:3}));
 assert.equal(c.readParameters().feed,360,'the simple cycle rejects changes to its inactive peck field');
}
console.log('PASS: drill presets update only feed, RPM and active peck, preserving heights and selected holes.');
