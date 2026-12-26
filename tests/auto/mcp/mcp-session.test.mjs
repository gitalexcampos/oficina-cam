import {createProjectDraft} from '../../../src/application/project-draft.js';
import {projectStockStamp,invalidateStockSessions,setupHistory,markSetupResult} from '../../../src/projects/configuration-work.js';
import {validate,resolveOrigin} from '../../../src/cam/engine.js';
import {prepareMachiningContext,usesMachiningDependencies} from '../../../src/postprocessors/program.js';
import {calculationNotice,createCalculationJobs} from '../../../src/application/calculation-jobs.js';
import {remapConfigurationRegions} from '../../../src/projects/configuration-cad-update.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {normalize,rotateModel} from '../../../src/cam/engine.js';
import {remapProjectRegions} from '../../../src/projects/project-regions.js';
import {createMCPController} from '../../../src/desktop/mcp-desktop.js';
import {createMCPApplication} from '../../../src/desktop/mcp-app.js';
import {loadConfigurationState} from '../../../src/projects/project.js';
import {getLanguage,INTERFACE_LANGUAGES} from '../../../src/i18n/i18n.js';
import {defaultLibraryTools} from '../../../src/tools/tool-library.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {invalidateMachiningDependencies} from '../../../src/postprocessors/program.js';

// Extract the actual application transactions. Browser controls are replaced by
// small stateful ports, not copies of the code under test.
const source=fs.readFileSync('src/app/app.js','utf8');
function appFunction(name){
 const match=new RegExp('(?:^|\\n)((?:async )?function '+name+'\\()').exec(source);assert.ok(match,name);
 const start=match.index+(source[match.index]==='\n'?1:0);
 for(let end=source.indexOf('\n',start);end>=0;end=source.indexOf('\n',end+1)){
  const text=source.slice(start,end);try{new vm.Script(text);return text;}catch{}
 }
 throw Error('Cannot isolate '+name);
}
const names=['calculateProjectOperation','cancelProgramRecalculation','mcpProjectState','mcpBusy','mcpSyncEditor','mcpCommitOperations','mcpCommitSetup','mcpImportModel','mcpCalculate','mcpPublishDraft','mcpApplicationPorts','sameSTLGeometry','replaceProjectModel','projectTabCanLeave','flushProjectTab','activateProjectTab','newProjectTab'];
const geometry=width=>normalize([[0,0,0,width,0,0,0,10,0],[0,0,-2,0,10,-2,width,0,-2]]);
const base={operation:'parallel',tool:'ball',diameter:4,flute:12,flutes:2,reach:40,step:.5,resolution:.5,feed:1800,plunge:300,rpm:15000,safe:5,depth:2,allowance:0,marginX:0,marginY:0,top:0,bottomMargin:0,direction:'x',meshMode:'adaptive',meshTolerance:.05,originRef:'stock',originPoint:0,originZ:'stock-top',originAxis:'x+',originX:0,originY:0,originZValue:0,areaMode:'stock',limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'model-bottom',limitBottomOffset:0,adaptiveLoad:1,adaptiveFineStep:1,adaptiveHelixDiameter:2,adaptiveRampAngle:2,faceExtension:0,facePattern:'zigzag'};
function harness(){
 const nodes=new Map(),events=[],tools=defaultLibraryTools(),machine=defaultMachineProfile();let uid=0;
 const $=id=>{if(!nodes.has(id))nodes.set(id,{value:'',checked:false,textContent:'',dataset:{},click(){events.push(['click',id]);}});return nodes.get(id);};
 const setup=Object.fromEntries(['marginX','marginY','top','bottomMargin','originRef','originPoint','originZ','originAxis','originX','originY','originZValue'].map(key=>[key,base[key]]));
 const original=geometry(10),other=geometry(25),savedEntries=[{id:7,name:'Other finish',parameters:{...base},result:{paths:[[[1,1,-1],[2,1,-1]]]},selected:false}];
 const saved={projectRevision:17,model:other,nextOperationId:8,entries:savedEntries,simulationPanelOpen:false,sim:null,document:{name:'Other project',modelName:'other.stl',originalModel:other,setup:{...setup,marginX:2},rotation:[0,0,0],machine,source:{key:'other-source',name:'other.stl'},draft:{editingDirty:false,pending:false,rotationPending:false}}};
 const workers=[];
 const c={calculationNotice,calculationJobs:createCalculationJobs(),createProjectDraft,validate,prepareMachiningContext,usesMachiningDependencies,
  projectStockStamp,invalidateStockSessions,setupHistory,markSetupResult,
  projectSessionVersion:1,currentSetupHistory:()=>null,readParameters:()=>base,updateRecalculationProgress(){},setTimeout,clearTimeout,
  Worker:class{
   constructor(){workers.push(this);}
   postMessage(message){this.request=structuredClone(message);}
   terminate(){this.terminated=true;}
  },loadConfigurationState,unitUI:null,fixtureManager:null,$,structuredClone,console,Array,Object,Number,String,Math,Map,Set,WeakMap,Promise,Error,Date,crypto:{randomUUID:()=>`id-${++uid}`},
  activeProjectTabId:'active',projectTabs:[{id:'active',inProgress:true,snapshot:null},{id:'other',inProgress:true,snapshot:saved}],projectRevision:3,projectDirty:false,projectDefaultParameters:structuredClone(base),projectTabsBusy:false,projectTabTemplate:{document:{name:'New',modelName:'demo',originalModel:original}},
  projectRestoring:false,projectIOBusy:false,worker:null,cavityWorker:null,recalculationRun:null,projectAutosaveEnabled:true,version:1,
  projectSource:{key:'original',name:'original.stl'},linkedSTLHandle:{nativePath:'private-original.stl'},originalModel:original,model:original,entries:[],nextOperationId:1,selectedMachine:machine,selectedPostProcessor:'mach3',appliedRotation:[0,0,0],
  editingId:null,editingDirty:false,draftPending:false,draftNeedsAreaReview:false,rotationPending:false,pickingArea:false,pickingZero:false,pickingProfileTabs:false,selectedFaces:new Set(),cavitySelections:[],profileTabPoints:[],selectedOperationId:null,result:null,
  simulationPanelOpen:false,simActive:false,simPlaying:false,sim:null,simulationOutlines:new WeakMap(),recalculationProgress:null,rotationIds:['rotate-x','rotate-y','rotate-z'],
  toolLibrary:{hasUnsavedChanges:()=>false},presetLibraryUI:{hasUnsavedChanges:()=>false},settingsBackupUI:{hasPendingImport:()=>false},toolReachUI:{isBusy:()=>false,cancel(){events.push(['cancel-reach']);}},startupUI:{isOpen:()=>false},machineLibraryUI:{resetToProject(){events.push(['machine-ui']);}},
  getLanguage,readToolLibrary:()=>tools,readPresetLibrary:()=>[],readMachineLibrary:()=>[{...machine,id:'machine-1'}],appStorage:()=>null,
  getDesktop:()=>({getSolidCraftController:()=>({isBusy:()=>false,restoreBinding:value=>events.push(['binding',value])})}),
  captureSharedSetup:()=>({...setup}),operationParameters:entry=>structuredClone(entry.parameters),
  applyParameterInputs:p=>{c.operation=p.operation;for(const[key,value]of Object.entries(p))$(key).value=String(value??'');},
  checkOperationMetadata:entries=>{if(entries.some(e=>!Number.isInteger(e.toolNumber)||e.toolNumber<1||e.toolNumber>999))throw Error('Invalid tool number');},
  markProjectChanged(){if(!c.projectRestoring){c.projectRevision++;c.projectDirty=true;events.push(['dirty']);}},
  clearSimulation(){c.sim=null;c.simActive=false;events.push(['clear-simulation']);},
  invalidate(){c.result=null;c.version++;events.push(['invalidate']);},
  leaveGeometrySelection(){c.pickingArea=false;c.pickingProfileTabs=false;},
  renderProgram(){events.push(['render']);},draw(){events.push(['draw']);},status:message=>events.push(['status',message]),
  updateModelLabels:name=>{$('filename').textContent=name;},updateProjectUI(){},updateOriginPreview(){},updateLimitsPreview(){},updateMeshUI(){},updateToolUI(){},updateFacePreview(){},updateAreaUI(){},
  setZeroPicking:value=>{c.pickingZero=value;},rotateModel,remapProjectRegions,
  captureProjectDraft:()=>({parameters:structuredClone(base),name:'Draft',toolNumber:2,editingId:null,editingDirty:false,pending:false,needsAreaReview:false}),
  setModel(next,name){c.model=c.originalModel=next;c.entries=[];c.updateModelLabels(name);events.push(['set-model']);},
  projectAutosave:{flush:async()=>true,markDirty(){events.push(['dirty']);}},projectMessage:(message,kind)=>events.push(['message',message,kind]),syncProjectTabs(){},
  storeActiveProjectTab(){events.push(['store-tab',c.activeProjectTabId]);return c.projectTabs.find(tab=>tab.id===c.activeProjectTabId);},
  createProjectTabRecord:()=>({id:`new-${++uid}`,inProgress:false}),
  captureProjectTabState:()=>({document:{name:$('project-name').value}}),
  restoreProjectTabState(snapshot){events.push(['restore-tab',c.activeProjectTabId]);$('project-name').value=snapshot.document.name;},
  captureProjectState:()=>({name:$('project-name').value}),serializeProject:JSON.stringify,
  canvas:{toDataURL:()=> 'data:image/png;base64,AA=='},camWorkspace:{open(){c.sim={time:0};return true;},close(){c.simulationPanelOpen=false;}},

 };
 $('project-name').value='Active project';$('filename').textContent='original.stl';
 c.remapConfigurationRegions=remapConfigurationRegions;vm.createContext(c);vm.runInContext([...names,'currentModelName'].map(appFunction).join('\n'),c);
 return {c,$,events,workers,tools,saved,setup,ports:c.mcpApplicationPorts()};
}
const count=(h,name)=>h.events.filter(event=>event[0]===name).length;
const tick=()=>new Promise(resolve=>setImmediate(resolve));

// Exercise the real final synchronous transaction, including failure after
// capturing the replacement snapshot in the same tab.
for(const newProject of [false,true])for(const fail of ['serialize','observer',null]){
 const h=harness(),{c,ports}=h;
 const original=c.projectTabs[0],other=c.projectTabs[1],book={activeId:'base-setup'};
 original.configurationBook=book;
 const snapshot={document:{name:'Original'},entries:c.entries,revision:c.projectRevision};
 original.snapshot=snapshot;
 Object.assign(c,{
  projectTabHasWork:()=>false,activeProjectTab:()=>original,projectIOVersion:1,projectRecovery:null,
  resetProjectPersistence(){c.projectRevision=0;},refreshProjectRecoveries(){},
  applyProjectState(data){h.$('project-name').value=data.name;c.entries=[];},
  serializeProject(document){if(fail==='serialize')throw Error('Late failure');return JSON.stringify(document);},
  restoreProjectTabState(saved){
   assert.equal(saved,snapshot);c.entries=saved.entries;c.projectRevision=saved.revision;
   h.$('project-name').value=saved.document.name;
  },
  syncProjectTabs(){if(fail==='observer')throw Error('Observer failed');}
 });
 const entries=[{id:1,toolNumber:1,result:{paths:[]}}];
 const apply=()=>ports.publishDraft({newProject,guard:()=>assert.equal(c.activeProjectTabId,'active'),
  document:{name:'P01'},model:geometry(80),entries,baseRevision:3});
 if(fail==='serialize'){
  assert.throws(apply,{code:'COMMIT_FAILED'});
  assert.equal(c.activeProjectTabId,'active');assert.equal(c.entries,snapshot.entries);assert.equal(c.projectRevision,3);
  assert.equal(original.snapshot,snapshot);assert.equal(h.$('project-name').value,'Original');
  assert.equal(c.projectTabs.length,2);assert.equal(count(h,'dirty'),0);
 }else{
  const receipt=apply();
  assert.equal(receipt.revision,newProject?1:4);assert.equal(receipt.projectId,c.activeProjectTabId);
  assert.equal(receipt.warning,fail?'REFRESH_OR_AUTOSAVE_FAILED':undefined);
  assert.equal(count(h,'dirty'),1);assert.equal(c.entries,entries);assert.equal(c.projectTabs.length,newProject?3:2);
  if(newProject)assert.equal(original.snapshot,snapshot);
 }
 assert.equal(c.projectTabsBusy,false);assert.equal(original.configurationBook,book);
 assert.equal(!!book.assisted,!newProject&&fail!=='serialize');
 if(fail!=='serialize')assert.equal(c.projectTabs.find(t=>t.id===c.activeProjectTabId).configurationBook.assisted,true);
 assert.equal(c.projectTabs[1],other);assert.equal(other.snapshot,h.saved);
}

// Read every tab's own model/source/setup, not the currently displayed mesh.
{
 const h=harness(),{c}=h,active=c.mcpProjectState('active'),other=c.mcpProjectState('other');
 assert.equal(active.model,c.model);assert.equal(active.source.key,'original');assert.equal(other.model,h.saved.model);assert.equal(other.source.key,'other-source');assert.equal(other.setup.marginX,2);assert.equal(other.revision,17);assert.equal(other.entries,h.saved.entries);assert.equal(other.active,false);assert.equal(c.mcpProjectState('missing'),null);
 c.sim={time:12};c.simPlaying=true;assert.equal(c.mcpProjectState('active').simulation.playing,true);assert.equal(c.mcpProjectState('other').simulation.playing,false);
 const list=h.ports.projects();assert.deepEqual(Array.from(list,item=>item.projectId),['active','other']);assert.equal(list[1].operations,1);
}

// Resolve a different setup inside an inactive tab through the actual
// adapter. Do not activate, capture, save or expose private document fields.
{
 const h=harness(),{c,saved}=h,api=createMCPApplication(h.ports);
 const doc={...saved.document,modelName:'C:\\PRIVATE\\part.step',originalModel:geometry(38),rotation:[0,0,0],
  source:{format:'step',path:'PRIVATE',step:{data:'PRIVATE'}},setup:{marginX:8,token:'PRIVATE'},
  machine:{...saved.document.machine,secret:'PRIVATE'},operations:[{id:23,name:'Finish',toolNumber:1,
   parameters:{...base,token:'PRIVATE',areaFaces:[1],cadProfileSelections:[{data:'PRIVATE'}],formProfile:{path:'PRIVATE'}}}]};
 c.projectTabs[1].configurationBook={activeId:'first',items:[
  {id:'first',name:'A'},{id:'second',name:'B',workOffset:'G56',state:doc}]};
 const target={projectId:'other',setupId:'second',expectedRevision:17};
 const get=async args=>(await api.call('get_project',args)).structuredContent;
 const result=await get(target);
 assert.equal(result.active,false);assert.equal(result.activeSetupId,'first');assert.equal(result.setupId,'second');
 assert.equal(result.model.source,'step');assert.equal(result.model.size[0],38);assert.equal(result.setup.marginX,8);
 assert.equal(result.workOffset,'G56');assert.equal(result.operations[0].id,23);
 assert.doesNotMatch(JSON.stringify(result),/PRIVATE|areaFaces|cadProfileSelections|formProfile/);
 result.model.size[0]=-1;result.rotation[0]=-1;result.setup.marginX=-1;result.machine.name='changed';
 result.operations[0].parameters.feed=-1;result.setups[0].name='changed';
 const after=await get(target);
 assert.equal(after.model.size[0],38);assert.equal(after.setup.marginX,8);assert.equal(after.rotation[0],0);
 assert.equal(after.operations[0].parameters.feed,base.feed);assert.equal(after.setups[0].name,'A');
 assert.notEqual(after.machine.name,'changed');
 assert.equal((await get({...target,projectId:'active'})).error.code,'SETUP_NOT_FOUND');
 assert.equal((await get({...target,expectedRevision:16})).error.code,'REVISION_CONFLICT');
 assert.equal((await get({...target,approved:true})).error.code,'INVALID_ARGUMENT');
 assert.equal(c.activeProjectTabId,'active');assert.equal(c.projectTabs[1].configurationBook.activeId,'first');
 assert.equal(h.events.length,0);
}

// Exercise a claimed native envelope through the controller, dispatcher and
// real project ports. The desktop generation comes from the host, never args.
{
 const h=harness(),api=createMCPApplication(h.ports);
 const native={enabled:true,running:true,port:49731,url:'http://127.0.0.1:49731/mcp',token:'session-test-credentials',allowChanges:false};
 let generation=1,serial=0,reply;
 const controller=createMCPController({
  confirmProjectCopy:({projectId,expectedRevision})=>projectId==='other'&&expectedRevision===17,
  status:async()=>native,listen:async()=>()=>{},claim:async()=>true,
  complete:async(id,result)=>{reply=result;return true;},call:api.call,
  rotate:async()=>({...native,token:'rotated-session-test-credentials'}),
  configure:async config=>Object.assign(native,config)
 });
 await controller.start();
 async function invoke(name,args){
  reply=null;
  await controller.receive({requestId:String(++serial),name,arguments:args,allowChanges:native.allowChanges,generation,expiresAt:Date.now()+5000});
  assert.ok(reply);return reply.structuredContent;
 }
 const target={projectId:'other'};
 Object.assign(h.saved.document,{draft:{parameters:base,toolNumber:2},operations:[],tools:[],source:null});
 const first=await invoke('export_project',target);
 assert.equal(first.kind,'ofcam');assert.equal(first.revision,17);
 const ref={artifactId:first.artifactId};
 const copy=await invoke('read_artifact',ref);
 assert.equal(JSON.parse(copy.text).name,'Other project');
 assert.equal((await invoke('export_gcode',target)).error.code,'NC_ACCESS_DENIED');
 assert.equal((await invoke('read_artifact',{...ref,generation:1})).error.code,'INVALID_ARGUMENT');
 await controller.regenerate();generation++;
 assert.equal((await invoke('read_artifact',ref)).error.code,'ARTIFACT_NOT_FOUND');
 const fresh=await invoke('export_project',target);
 await controller.apply({enabled:true,port:49731,allowChanges:true});generation++;
 assert.equal((await invoke('read_artifact',{artifactId:fresh.artifactId})).error.code,'ARTIFACT_NOT_FOUND');
 assert.equal((await invoke('export_gcode',{...target,approved:true})).error.code,'NC_ACCESS_DENIED');
 assert.equal(h.c.activeProjectTabId,'active');assert.equal(count(h,'dirty'),0);
 controller.destroy();
}

// Requests cannot replace pending edits, start during startup or race workers.
{
 const h=harness(),{c}=h;assert.equal(c.mcpBusy(),null);
 for(const key of ['projectTabsBusy','projectRestoring','projectIOBusy','worker','cavityWorker','recalculationRun','editingDirty','draftPending','rotationPending','pickingArea','pickingZero','pickingProfileTabs']){c[key]=true;assert.equal(typeof c.mcpBusy(),'string',key);c[key]=false;}
 c.startupUI.isOpen=()=>true;assert.match(c.mcpBusy(),/startup/);c.startupUI.isOpen=()=>false;
 for(const component of [c.toolLibrary,c.presetLibraryUI]){component.hasUnsavedChanges=()=>true;assert.match(c.mcpBusy(),/library/);component.hasUnsavedChanges=()=>false;}
 c.settingsBackupUI.hasPendingImport=()=>true;assert.match(c.mcpBusy(),/settings/);c.settingsBackupUI.hasPendingImport=()=>false;
 c.simActive=true;assert.match(c.mcpBusy(),/simulation/);assert.equal(c.mcpBusy({simulation:true}),null);
}

// Real MCP parameter validation feeds real app commits. Each operation update
// dirties once, keeps its strategy and its independent tool snapshot, and leaves
// shared library records and inactive projects untouched.
{
 const h=harness(),{c}=h,beforeTools=JSON.stringify(h.tools),beforeOther=JSON.stringify(h.saved),api=createMCPApplication(h.ports),context={allowChanges:true,isCurrent:()=>true};
 const first=await api.call('add_operation',{projectId:'active',expectedRevision:3,operation:'parallel'},context);
 assert.equal(first.isError,undefined,first.content?.[0]?.text);assert.equal(c.entries.length,1);assert.equal(c.entries[0].parameters.operation,'parallel');assert.equal(c.entries[0].parameters.tool,'ball');assert.equal(c.entries[0].parameters.libraryToolId,h.tools[1].id);assert.equal(count(h,'dirty'),1);assert.equal(c.projectRevision,4);
 c.editingId=1;const second=await api.call('update_operation',{projectId:'active',expectedRevision:4,operationId:1,parameters:{feed:2100}},context);
 assert.equal(second.isError,undefined,second.content?.[0]?.text);assert.equal(c.entries[0].parameters.feed,2100);assert.equal(c.operation,'parallel');assert.equal(h.$('feed').value,'2100');assert.equal(count(h,'dirty'),2);assert.equal(c.editingDirty,false);assert.equal(c.draftPending,false);
 const rejected=await api.call('update_operation',{projectId:'active',expectedRevision:5,operationId:1,parameters:{operation:'adaptive3d'}},context);
 assert.equal(rejected.isError,true);assert.equal(count(h,'dirty'),2);assert.equal(c.entries[0].parameters.operation,'parallel');assert.equal(JSON.stringify(h.tools),beforeTools);assert.equal(JSON.stringify(h.saved),beforeOther);
 assert.throws(()=>c.mcpCommitOperations([],()=>false),/expired/);assert.equal(c.entries.length,1);assert.equal(count(h,'dirty'),2);
}

// The adapter applies already validated dependency updates atomically. Machine
// changes keep paths; a setup change receives invalidated entries from the API.
{
 const h=harness(),{c}=h,path={paths:[[[0,0,-1],[1,0,-1]]]},entry={id:1,name:'A',toolNumber:1,parameters:{...base},result:path};c.entries=[entry];
 c.mcpCommitSetup({model:c.model,rotation:[0,0,0],setup:h.setup,machine:{...c.selectedMachine,maxFeed:2000},name:'Machine edit',entries:c.entries,geometryChanged:false});
 assert.equal(c.entries[0].result,path);assert.equal(c.selectedMachine.maxFeed,2000);assert.equal(count(h,'dirty'),1);assert.equal(count(h,'invalidate'),0);
 const next=[{...entry,result:null,staleReason:'Setup changed'}];c.mcpCommitSetup({model:c.model,rotation:[0,0,0],setup:{...h.setup,marginX:2},machine:c.selectedMachine,name:'Stock edit',entries:next,geometryChanged:true});
 assert.equal(c.entries,next);assert.equal(c.entries[0].result,null);assert.equal(h.$('marginX').value,'2');assert.equal(count(h,'dirty'),2);assert.equal(count(h,'invalidate'),1);
}

// Expiration or an intervening edit during autosave must stop New/Activate
// before switching tabs or changing names. These are actual async tab functions.
for(const action of ['new','activate']){
 const h=harness(),{c}=h;let finish,current=true;c.projectAutosave.flush=()=>new Promise(resolve=>{finish=resolve;});
 const pending=action==='new'?h.ports.newProject('Requested name',()=>current):h.ports.activate('other',()=>current);await tick();assert.equal(c.projectTabsBusy,true);current=false;finish();assert.equal(await pending,false);assert.equal(c.activeProjectTabId,'active');assert.equal(c.projectTabs.length,2);assert.equal(h.$('project-name').value,'Active project');assert.equal(count(h,'dirty'),0);assert.equal(count(h,'restore-tab'),0);assert.equal(c.projectTabsBusy,false);
}
{
 const h=harness(),{c}=h;let finish;c.projectAutosave.flush=()=>new Promise(resolve=>{finish=resolve;});const pending=h.ports.activate('other',()=>true);await tick();h.saved.projectRevision++;finish();assert.equal(await pending,false);assert.equal(c.activeProjectTabId,'active');assert.equal(count(h,'restore-tab'),0,'target revision changes invalidate a queued activation');
}

for(const key of ['cancelled','failed','REFRESH_OR_AUTOSAVE_FAILED']){
 const notices=INTERFACE_LANGUAGES.map(lang=>calculationNotice(key,lang));
 assert.ok(notices.every(value=>typeof value==='string'&&value.length>20));
 assert.equal(new Set(notices).size,INTERFACE_LANGUAGES.length);
 assert.equal(calculationNotice(key,'unknown'),calculationNotice(key,'en'));
}
// Exercise the production project, calculation, progress and cancellation
// ports together. A mock Worker is the only simulated execution boundary.
function calculationHarness(){
 const h=harness(),{c}=h;
 const api=createMCPApplication(h.ports);
 const context={session:{},generation:5,allowChanges:true,isCurrent:()=>true};
 const call=async(name,args,ctx=context)=>(await api.call(name,args,ctx)).structuredContent;
 c.entries=[1,2].map(id=>({id,name:'PRIVATEDETAIL #'+id,parameters:{...base,feed:id*500},toolNumber:id,
  selected:id===2,result:{paths:[[[0,0,-id],[1,1,-id]]],p:{...base,feed:id*500}}}));
 const prior=c.entries;
 const start=(operationId,ctx=context)=>call('calculate_operations',{projectId:'active',expectedRevision:c.projectRevision,...(operationId?{operationId}:{})},ctx);
 const check=(job,ctx=context)=>call('get_job',{jobId:job.jobId},ctx);
 const done=async(worker=h.workers.at(-1))=>{
  const value={paths:[[[1,1,-1],[2,2,-1]]],p:worker.request.p};
  worker.onmessage({data:{result:value,kernel:{available:true,version:1,calls:4,completed:4,fallback:'PRIVATEDETAIL'}}});
  await tick();return value;
 };
 return {...h,api,context,call,start,check,done,prior};
}
{
 const h=calculationHarness(),{c,workers,prior}=h;
 const job=await h.start();
 assert.equal(job.state,'running',JSON.stringify(job));
 assert.equal(workers.length,1);
 assert.equal(c.entries,prior);assert.equal(c.projectRevision,3);
 await h.done();
 assert.equal(workers.length,2);assert.equal(c.entries,prior);
 workers[1].onmessage({data:{progress:{message:'PRIVATEDETAIL',fraction:.25,secret:'PRIVATEDETAIL'}}});
 const info=await h.check(job);assert.equal(info.progress.completed,1);assert.equal(info.progress.operations[1].fraction,.25);
 assert.doesNotMatch(JSON.stringify(info),/PRIVATEDETAIL/);
 workers[1].onmessage({data:{error:'PRIVATEDETAIL worker error'}});await tick();
 const failed=await h.check(job);
 assert.equal(failed.state,'failed');assert.equal(failed.progress.operations[0].evidence.accepted,false);
 assert.equal(c.recalculationProgress.message,calculationNotice('failed',getLanguage()));
 assert.doesNotMatch(JSON.stringify(failed),/PRIVATEDETAIL/);
 assert.equal(c.entries,prior);assert.equal(c.projectRevision,3);assert.equal(c.recalculationRun,null);
 assert.equal(count(h,'dirty'),0);assert.equal(count(h,'clear-simulation'),0);
 const again=await h.start(),first=await h.done();
 assert.equal(c.entries,prior);
 const second=await h.done();
 assert.equal(c.entries[0].result,first);assert.equal(c.entries[1].result,second);
 assert.equal(c.projectRevision,4);assert.equal(count(h,'dirty'),1);assert.equal(count(h,'clear-simulation'),1);
 const completed=await h.check(again);
 assert.equal(completed.state,'completed');assert.equal(completed.revision,4);
 assert.equal(completed.progress.operations[0].evidence.executor,'js+wasm');
 assert.equal(completed.progress.operations[0].evidence.accepted,true);
 const target=await h.start(2);await h.done();
 assert.equal((await h.check(target)).state,'completed');assert.equal(c.entries[0].result,first);
 assert.equal(c.entries[0].selected,false);assert.equal(c.entries[0].parameters.feed,500);
}
for(const hook of ['autosave','render','simulation']){
 const h=calculationHarness(),{c}=h;
 const job=await h.start(1),fail=()=>{throw Error('PRIVATEDETAIL');};
 if(hook==='autosave')c.projectAutosave.markDirty=fail;
 if(hook==='render')c.renderProgram=fail;
 if(hook==='simulation')c.clearSimulation=fail;
 const value=await h.done();
 const info=await h.check(job);
 assert.equal(info.state,'completed');assert.equal(info.warning,'REFRESH_OR_AUTOSAVE_FAILED');
 assert.equal(info.revision,4);assert.equal(c.projectDirty,true);assert.equal(c.entries[0].result,value);
 assert.equal(c.recalculationRun,null);assert.equal(c.recalculationProgress.state,'done');
 assert.equal(h.events.at(-1)[1],calculationNotice(info.warning,getLanguage()));
 assert.equal(h.events.at(-1)[2],'warning');assert.doesNotMatch(JSON.stringify(info),/PRIVATEDETAIL/);
}
for(const mode of ['manual','remote','session','aba','tab','dirty','machine','model','opt-out']){
 const h=calculationHarness(),{c,context,prior,workers}=h;
 const abort=new AbortController();context.signal=abort.signal;
 const job=await h.start();await h.done();
 const late=workers[1],args={jobId:job.jobId};
 for(const change of [{session:{}},{generation:6},{owner:{}}]){
  const other={...context,...change};
  for(const name of ['get_job','cancel_job'])assert.equal((await h.call(name,args,other)).error.code,'JOB_NOT_FOUND');
 }
 assert.equal(late.terminated,undefined);
 if(mode==='manual'){c.getLanguage=()=>'tr';c.cancelProgramRecalculation();assert.equal(c.recalculationProgress.message,calculationNotice('cancelled','tr'));}
 if(mode==='remote')assert.equal((await h.call('cancel_job',args)).state,'cancelled');
 if(mode==='session')abort.abort();
 if(mode==='aba')c.projectSessionVersion++;
 if(mode==='tab')c.projectTabs.shift();
 if(mode==='dirty')c.editingDirty=true;
 if(mode==='machine')c.selectedMachine={...c.selectedMachine,holderDiameter:123};
 if(mode==='model')c.originalModel=structuredClone(c.originalModel);
 if(mode==='opt-out')context.allowChanges=false;
 if(['manual','remote','session'].includes(mode))assert.equal(late.terminated,true);
 const retry=['manual','remote'].includes(mode)?await h.start(1):null;
 await h.done(late);
 assert.equal(c.entries,prior,mode);assert.equal(count(h,'dirty'),0,mode);
 if(mode==='dirty')assert.equal(c.editingDirty,true);
 const info=await h.check(job);
 if(mode==='session')assert.equal(info.error.code,'JOB_NOT_FOUND');
 else assert.ok(['cancelled','failed'].includes(info.state),mode);
 if(retry){
  assert.equal((await h.check(retry)).state,'running');assert.equal(workers.at(-1).terminated,undefined);
  await h.done();assert.equal((await h.check(retry)).state,'completed');
 }
}
for(const mode of ['ack','timeout','reject','disable','rotate','destroy']){
 const h=calculationHarness(),{api,workers,c,prior}=h;
 let now=10,reply;
 const native={enabled:true,running:true,allowChanges:true,port:49731,url:'http://127.0.0.1:49731/mcp',token:'test-key-123456789'};
 const controller=createMCPController({now:()=>now,call:api.call,claim:async()=>true,
  complete:async(id,result)=>{reply=result.structuredContent;return mode!=='reject';},
  configure:async options=>({...native,...options,running:options.enabled}),rotate:async()=>native});
 const request={requestId:'job',allowChanges:true,generation:3,expiresAt:20,name:'calculate_operations',arguments:{projectId:'active',expectedRevision:3}};
 if(mode==='timeout'){
  const pending=controller.receive(request);await Promise.resolve();now=20;await pending;
 }else await controller.receive(request);
 now=40;
 if(mode==='timeout'||mode==='reject'){
  assert.equal(workers.length,0);assert.equal(c.recalculationRun,null);
 }else{
  assert.equal(reply.state,'running');assert.equal(workers.length,1);
  if(mode==='disable')await controller.apply({enabled:false,allowChanges:false,port:49731});
  if(mode==='rotate')await controller.regenerate();
  if(mode==='destroy')controller.destroy();
  if(mode==='ack'){
   await h.done();await h.done();
   assert.equal(c.projectRevision,4,'native acceptance outlives the request lease');
  }else{
   assert.equal(workers[0].terminated,true);await h.done();
   assert.equal(c.entries,prior);assert.equal(c.projectRevision,3);
  }
 }
 controller.destroy();
}

// Identical STL updates change provenance without discarding valid paths. A
// changed mesh uses the actual region remapper and invalidates every operation.
{
 const h=harness(),{c}=h,oldModel=c.model,path={paths:[[[0,0,-1],[1,0,-1]]]},entry={id:1,name:'Finish',toolNumber:2,parameters:{...base,areaMode:'faces',areaFaces:[0]},result:path};c.entries=[entry];
 c.mcpImportModel(structuredClone(c.originalModel),'same.stl',184,true);assert.equal(c.model,oldModel);assert.equal(c.entries[0].result,path);assert.equal(c.linkedSTLHandle,null);assert.equal(c.projectSource.name,'same.stl');assert.equal(count(h,'dirty'),1);assert.equal(h.events.at(-3)?.[0]==='binding'||h.events.some(e=>e[0]==='binding'&&e[1]===null),true);
 const changed=geometry(12);c.mcpImportModel(changed,'changed.stl',184,true);assert.equal(c.originalModel,changed);assert.equal(c.model.size[0],12);assert.equal(c.entries[0].result,null);assert.equal(c.entries[0].needsAreaReview,true);assert.equal(c.entries[0].parameters.areaFaces.length,0);assert.equal(c.entries[0].name,'Finish');
 const kept=c.originalModel,revision=c.projectRevision;assert.throws(()=>c.mcpImportModel(geometry(14),'expired.stl',184,true,()=>false),/expir/);assert.equal(c.originalModel,kept);assert.equal(c.projectRevision,revision);
}

// Run the actual host publication with inactive consumer setups. An observer
// failure must not leave stale results available to the next tab switch.
{
 const h=calculationHarness(),{c}=h;
 const jobFor=(id,entries)=>{
  for(const entry of entries)Object.assign(entry.result,{origin:resolveOrigin(c.model.size,entry.parameters),modelSize:c.model.size});
  return {id,entries,document:{originalModel:c.originalModel,rotation:[0,0,0],setup:h.setup,machine:c.selectedMachine,
   fixtures:[],draft:{},postProcessor:'mach3',operations:entries.map(({result,...op})=>op)}};
 };
 const [a,b,third,fourth]=['A','B','C','D'].map((id,i)=>jobFor(id,i?[structuredClone(c.entries[0])]:c.entries));
 const book=c.projectTabs[0].configurationBook={activeId:'A',stockScope:{},items:[{id:'A'},
  {id:'B',stockFrom:'A',session:b,state:b.document},{id:'C',stockFrom:'B',session:third,state:third.document},
  {id:'D',session:fourth,state:fourth.document}]};
 for(const row of book.items.slice(1,3))markSetupResult(row.session.entries[0].result,setupHistory(book,a,row));
 const prior=c.entries[0].result,independent=fourth.entries[0].result;
 const rename={projectId:'active',operationId:1,expectedRevision:3,name:'Renamed'};
 assert.equal((await h.call('update_operation',rename)).operations[0].name,'Renamed');assert.equal(c.entries[0].result,prior);
 assert.equal((await h.call('update_operation',{...rename,expectedRevision:4,toolNumber:0})).error.code,'INVALID_ARGUMENT');
 c.entries[0].needsAreaReview=true;
 assert.equal((await h.call('update_operation',{...rename,expectedRevision:4})).error.code,'GEOMETRY_REVIEW_REQUIRED');
 c.entries[0].needsAreaReview=false;
 const job=await h.start(1);c.syncProjectTabs=()=>{throw Error('observer failed');};
 await h.done();
 assert.equal((await h.check(job)).state,'completed');
 assert.equal(book.items[1].session,undefined);assert.equal(book.items[2].session,undefined);
 assert.equal(book.items[3].session.entries[0].result,independent);
}
// Downstream stock depends on every previous physical operation regardless of
// checkbox visibility. Reorder/removal invalidates, selection alone does not.
{
 const first={id:1,name:'Rough',toolNumber:1,parameters:{...base,operation:'rough'},result:{paths:[[[0,0,-1],[1,0,-1]]]},selected:false};
 const rest={id:2,name:'Rest',toolNumber:1,parameters:{...base,operation:'adaptive3d',restMachining:true},result:{paths:[[[0,0,-1],[1,0,-1]]]},selected:true};
 const finish={id:3,name:'Planar',toolNumber:1,parameters:{...base,operation:'contours2d'},result:{paths:[[[0,0,-1],[1,0,-1]]]},selected:true};
 const before=[first,rest,finish],changed=invalidateMachiningDependencies([{...first,result:null},rest,finish],before,[1]);assert.equal(changed[1].result,null);assert.equal(changed[2].result,null);
 const removed=invalidateMachiningDependencies([rest,finish],before);assert.equal(removed[0].result,null);assert.equal(removed[1].result,null);
 const selection=invalidateMachiningDependencies(before.map(e=>({...e,selected:!e.selected})),before);assert.equal(selection[1].result,rest.result);assert.equal(selection[2].result,finish.result);
}

console.log('PASS: actual MCP app transactions preserve project isolation and operation tool snapshots; dirty-once commits, busy guards, setup invalidation, autosave lease expiry, owned cancellation, STL equality/remapping and full stock dependency invalidation.');
