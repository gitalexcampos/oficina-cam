import {invalidateStockSessions,configurationWorkMessage} from '../../../src/projects/configuration-work.js';
import * as configurationApi from '../../../src/projects/project-configurations.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {machineHolderResultMatches} from '../../../src/machines/machine-tool.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {getPostProcessor} from '../../../src/postprocessors/post-processors.js';
import {renderPostProcessorUI} from '../../../src/postprocessors/post-processor-ui.js';

// Exercise the real app transaction functions with controlled file/autosave
// boundaries. Geometry algorithms and portable-file validation have their own
// suites; here they are deliberately cheap so races are reproducible.
const source=fs.readFileSync('src/app/app.js','utf8');
function appFunction(name){
 const found=new RegExp('(?:^|\\n)((?:async )?function '+name+'\\()').exec(source);assert.ok(found,name);
 const start=found.index+(source[found.index]==='\n'?1:0);let end=source.indexOf('\n',start);
 while(end>=0){const text=source.slice(start,end);try{new vm.Script(text);return text;}catch{}end=source.indexOf('\n',end+1);}
 throw Error('Cannot isolate '+name);
}
const functionNames=['activeProjectTab','projectTabHasWork','projectTabUnsaved','projectTabNavigationBusy','syncProjectTabs','projectTabFields','captureProjectTabState','storeActiveProjectTab','restoreProjectTabState','projectTabCanLeave','flushProjectTab','createProjectTabRecord','activateProjectTab','newProjectTab','findProjectTabForHandle','openProjectInTab','closeProjectTab','anyProjectTabUnsaved','refreshProjectRecoveries','initProjectTabs','setSimulationPanelOpen','openProjectFile','setProjectPostProcessor'];
function node(){return {value:'',checked:false,disabled:false,textContent:'',dataset:{},options:[],append(value){this.options.push(value);},replaceChildren(){this.options=[];}};}
function harness(){
 const nodes=new Map(),events=[],models={demo:{name:'demo',triangles:[],size:[10,10,2]}},ctx={};let uid=0,closeChoice='cancel',flush=async()=>true,save=async()=>({ok:true}),reach=null,binding=null,view=null;
 const $=id=>{if(!nodes.has(id))nodes.set(id,node());return nodes.get(id);};
 Object.assign(ctx,{
  machineHolderResultMatches,selectedMachine:defaultMachineProfile(),projectTabUI:null,projectTabs:[],activeProjectTabId:null,projectTabsBusy:false,projectTabTemplate:null,recoveryListVersion:0,selectedPostProcessor:'mach3',getPostProcessor,renderPostProcessorUI,
  projectSource:null,projectFileHandle:null,linkedSTLHandle:null,projectDirty:false,projectRestoring:false,projectIOBusy:false,projectAutosaveEnabled:false,projectRevision:0,projectSessionVersion:0,projectIOVersion:0,projectRecovery:null,projectSaveMessage:'',
  entries:[],result:null,selectedOperationId:null,nextOperationId:1,editingDirty:false,draftPending:false,rotationPending:false,worker:null,cavityWorker:null,recalculationRun:null,recalculationProgress:null,version:0,
  roughing2dDraft:{},roughing3dDraft:{},originalModel:models.demo,model:models.demo,operation:'parallel',sim:null,simTarget:0,simPlaying:false,simFrame:0,simLast:0,simLastDraw:0,simActive:false,simulationPanelOpen:false,simulationViewBefore:null,
  drag:null,pointerStart:null,faceProjection:null,outlineModel:null,outlineKey:'',draftOutline:null,ids:['feed','diameter','marginX'],setupIds:['marginX'],rotationIds:['rotate-x'],
  structuredClone,Array,Object,Number,Date,Map,Set,Math,Error,Promise,console,globalThis:null,crypto:{randomUUID:()=> 'tab-'+(++uid)},$: $,translateText:text=>text==='Projeto CAM'?'CAM Project':text,
  document:{createElement:node,getElementById:$},cancelAnimationFrame(){},draw(){},leaveGeometrySelection(){},markProjectChanged(){ctx.projectDirty=true;ctx.projectRevision++;},
  toolLibrary:{hasUnsavedChanges:()=>false},presetLibraryUI:{hasUnsavedChanges:()=>false},settingsBackupUI:{hasPendingImport:()=>false},
  toolReachUI:{isBusy:()=>false,cancel(){reach=null;},captureSession:()=>reach,restoreSession:value=>{reach=value;}},
  getDesktop:()=>({getSolidCraftController:()=>({captureBinding:()=>binding,restoreBinding:value=>{binding=value;}})}),
  projectAutosave:{async flush(){events.push('flush');return flush();},reset(){events.push('reset');},markDirty(){events.push('autosave-pending');}},
  camWorkspace:{getViewState:()=>view,restoreViewState(value){view=value;ctx.setSimulationPanelOpen(value?.panel==='simulation');},sync(){},close(){view=null;}},
  simulationTimeline:{setVisible(){}},describeSimulation(){},updateSimulationUI(){},updateMeshUI(){},updateToolUI(){},updateOriginPreview(){},updateLimitsPreview(){},updateFacePreview(){},updateAreaUI(){},renderProgram(){},
  projectMessage(message,kind){events.push({message,kind});},projectSaveStatus(message){ctx.projectSaveMessage=message;},
  initProjectTabsUI(options){return {options,render(value){events.push({tabs:value});},async askClose(){return closeChoice;}};},
  captureProjectState(){return {postProcessor:ctx.selectedPostProcessor,name:$('project-name').value,modelName:$('filename').textContent,originalModel:ctx.originalModel,source:ctx.projectSource,draft:{parameters:{feed:$('feed').value,diameter:$('diameter').value},editingDirty:ctx.editingDirty,pending:ctx.draftPending,rotationPending:ctx.rotationPending},operations:ctx.entries.map(e=>({...e,result:undefined}))};},
  applyProjectState(data,model=data.originalModel){ctx.setProjectPostProcessor(data.postProcessor===undefined?'mach3':data.postProcessor,{dirty:false});ctx.version++;ctx.originalModel=data.originalModel;ctx.model=model;ctx.entries=data.operations.map(e=>({...e,result:null}));ctx.result=null;ctx.projectSource=data.source;ctx.projectDirty=false;ctx.editingDirty=!!data.draft.editingDirty;ctx.draftPending=!!data.draft.pending;ctx.rotationPending=!!data.draft.rotationPending;ctx.sim=null;$('project-name').value=data.name;$('filename').textContent=data.modelName;for(const [key,value]of Object.entries(data.draft.parameters))$(key).value=value;},
  saveProjectFile:()=>save(),listProjectRecoveries:async()=>[],readProjectRecovery:async()=>null,
  resetProjectPersistence(handle){ctx.projectSessionVersion++;ctx.projectRevision=0;ctx.projectFileHandle=handle;ctx.projectAutosaveEnabled=false;ctx.projectAutosave.reset();delete $('project-name').dataset.fileName;},
  parseProject:JSON.parse,rotateModel:model=>model,projectWritePermission:async()=>true,PROJECT_MAX_BYTES:40*1024*1024,updateProjectUI(){},
 });
 ctx.globalThis=ctx;$('project-name').value='Projeto CAM';$('feed').value='1800';$('diameter').value='4';$('filename').textContent='Example';
 vm.createContext(ctx);vm.runInContext(functionNames.map(appFunction).join('\n'),ctx);ctx.initProjectTabs();
 return {ctx,$,events,models,set closeChoice(value){closeChoice=value;},set flush(value){flush=value;},set save(value){save=value;},set reach(value){reach=value;},get reach(){return reach;},set binding(value){binding=value;},get binding(){return binding;},set view(value){view=value;},get view(){return view;}};
}
function working(h,name='Part A'){
 const c=h.ctx;c.projectSource={key:name,name:name+'.stl'};c.originalModel=c.model={name,size:[20,30,4],triangles:[]};h.$('project-name').value=name;c.projectDirty=true;c.projectRevision++;
 const result={paths:[{x:1,y:2,z:3}],mesh:{tolerance:.01}};c.entries=[{id:1,name:'Finish',result,parameters:{feed:900}}];c.result=result;c.selectedOperationId=1;c.nextOperationId=7;return result;
}
const file=(data,name='Part.ofcam')=>({name,size:100,text:async()=>JSON.stringify(data)});

// An external transfer must always allocate a fresh tab, even over a blank
// document. A revoked receipt while flushing must leave the current tab intact.
{
 const h=harness(),c=h.ctx,first=c.activeProjectTabId;
 const data={...c.captureProjectState(),name:'Incoming'};
 const initial=c.projectRevision;
 let checks=0;
 const options={filename:'copy.ofcam',authorizeOpen:async()=>()=>{checks++;}};
 assert.equal((await c.openProjectInTab(data,data.originalModel,options)).ok,true);
 assert.equal(checks,1);assert.equal(c.projectTabs.length,2);assert.notEqual(first,c.activeProjectTabId);
 assert.equal(c.projectFileHandle,null);assert.equal(c.linkedSTLHandle,null);
 await c.activateProjectTab(first);assert.equal(c.projectRevision,initial);
 const result=working(h);c.editingDirty=true;c.projectAutosaveEnabled=true;
 let valid=true;
 h.flush=async()=>{valid=false;};
 await assert.rejects(c.openProjectInTab(data,data.originalModel,{...options,authorizeOpen:async()=>()=>{
  if(!valid)throw Error('revoked');
 }}),/revoked/);
 assert.equal(c.projectTabs.length,2);assert.equal(c.activeProjectTabId,first);assert.equal(c.result,result);
 assert.equal(c.editingDirty,true);assert.equal(c.projectDirty,true);assert.equal(c.projectTabsBusy,false);
}

// Switching documents must not upgrade a legacy 2D draft or share its load,
// motion, manual helix, circular-pass flag or previous conventional stepover.
{
 const h=harness(),c=h.ctx,first=c.activeProjectTabId;working(h);
 c.roughing2dDraft={legacy:true,circular:true,contours2d:'2.2'};
 h.$('roughing2dStrategy').value='engagement';h.$('adaptive2dMotion').value='exact';
 h.$('adaptive2dHelixDiameter').value='';h.$('optimizeAdaptiveLinks').checked=true;
 await c.newProjectTab();const second=c.activeProjectTabId;working(h,'Modern');
 assert.equal(c.roughing2dDraft.legacy,undefined);
 c.roughing2dDraft={legacy:false,contours2d:'0.27',adaptive2d:'0.38'};
 h.$('roughing2dStrategy').value='auto';h.$('adaptive2dMotion').value='hybrid';
 h.$('adaptive2dHelixDiameter').value='1.250';h.$('optimizeAdaptiveLinks').checked=false;
 await c.activateProjectTab(first);
 assert.deepEqual({...c.roughing2dDraft},{legacy:true,circular:true,contours2d:'2.2'});
 assert.equal(h.$('roughing2dStrategy').value,'engagement');assert.equal(h.$('adaptive2dMotion').value,'exact');
 assert.equal(h.$('adaptive2dHelixDiameter').value,'');assert.ok(h.$('optimizeAdaptiveLinks').checked);
 c.roughing2dDraft.contours2d='4.0';
 await c.activateProjectTab(second);
 assert.deepEqual({...c.roughing2dDraft},{legacy:false,contours2d:'0.27',adaptive2d:'0.38'});
 assert.equal(h.$('roughing2dStrategy').value,'auto');assert.equal(h.$('adaptive2dMotion').value,'hybrid');
 assert.equal(h.$('adaptive2dHelixDiameter').value,'1.250');assert.equal(h.$('optimizeAdaptiveLinks').checked,false);
}

// Lead fields cached while switching 3D strategies belong to their own tab.
{
 const h=harness(),c=h.ctx,first=c.activeProjectTabId;working(h);
 c.roughing3dDraft={strategy:'trochoidal',contour:{enabled:true,in:{length:1.5}}};
 h.$('adaptiveStrategy').value='trochoidal';
 await c.newProjectTab();const second=c.activeProjectTabId;working(h,'Another pocket');
 assert.equal(c.roughing3dDraft.contour,undefined);
 c.roughing3dDraft={strategy:'auto',contour:{enabled:true,in:{length:.35}}};
 h.$('adaptiveStrategy').value='auto';
 await c.activateProjectTab(first);
 assert.equal(h.$('adaptiveStrategy').value,'trochoidal');
 assert.equal(c.roughing3dDraft.strategy,'trochoidal');
 assert.equal(c.roughing3dDraft.contour.in.length,1.5);
 await c.activateProjectTab(second);
 assert.equal(h.$('adaptiveStrategy').value,'auto');
 assert.equal(c.roughing3dDraft.strategy,'auto');
 assert.equal(c.roughing3dDraft.contour.in.length,.35);
}

// Controller dialect belongs to each document/tab, never a global preference.
// A new tab always uses the initial Mach3 template, even after another export.
{
 const h=harness(),c=h.ctx,first=c.activeProjectTabId,result=working(h);
 c.editingDirty=true;c.draftPending=true;c.setProjectPostProcessor('grbl');assert.equal(c.result,result);assert.equal(c.entries[0].result,result);
 await c.newProjectTab();const second=c.activeProjectTabId;assert.equal(c.selectedPostProcessor,'mach3');assert.equal(h.$('post-processor').value,'mach3');
 working(h,'Part B');c.setProjectPostProcessor('linuxcnc');const secondResult=c.result;
 await c.activateProjectTab(first);assert.equal(c.selectedPostProcessor,'grbl');assert.equal(h.$('post-processor').value,'grbl');assert.equal(h.$('view-post-processor').textContent,'GRBL 1.1');assert.equal(c.result,result);assert.equal(c.editingDirty,true);assert.equal(c.draftPending,true);
 await c.activateProjectTab(second);assert.equal(c.selectedPostProcessor,'linuxcnc');assert.equal(h.$('post-processor').value,'linuxcnc');assert.equal(c.result,secondResult);
 const data={...c.captureProjectState(),name:'Saved GRBL',postProcessor:'grbl'};
 assert.equal((await c.openProjectFile(file(data))).ok,true);assert.equal(c.selectedPostProcessor,'grbl');assert.equal(c.projectTabs.length,3);
 const legacy={...data,name:'Old Mach3'};delete legacy.postProcessor;assert.equal((await c.openProjectFile(file(legacy,'Legacy.ofcam'))).ok,true);assert.equal(c.selectedPostProcessor,'mach3');
 await c.activateProjectTab(second);assert.equal(c.selectedPostProcessor,'linuxcnc');assert.equal(c.result,secondResult,'opening another project cannot invalidate an existing tab');
}

// Unnamed tabs follow the interface language, while explicit names stay intact.
{
 const h=harness(),c=h.ctx;
 assert.equal(h.events.filter(event=>event.tabs).at(-1).tabs.tabs[0].name,'CAM Project');
 c.translateText=text=>text==='Projeto CAM'?'Proyecto CAM':text;
 c.syncProjectTabs();assert.equal(h.events.filter(event=>event.tabs).at(-1).tabs.tabs[0].name,'Proyecto CAM');
 working(h,'Projeto CAM');c.syncProjectTabs();assert.equal(h.events.filter(event=>event.tabs).at(-1).tabs.tabs[0].name,'Projeto CAM');
}

// New reuses the initial untouched tab, then retains every live project.
{
 const h=harness(),c=h.ctx,first=c.activeProjectTabId;await c.newProjectTab();assert.equal(c.projectTabs.length,1);assert.equal(c.activeProjectTabId,first);
 const result=working(h);h.$('feed').value='';h.$('diameter').value='4.125';c.editingDirty=true;c.draftPending=true;c.rotationPending=true;h.$('rotate-x').value='12.5';
 const handle={kind:'file',nativePath:'C:/Parts/A.ofcam'},source={kind:'file',nativePath:'C:/Parts/A.stl'};c.projectFileHandle=handle;c.linkedSTLHandle=source;c.projectAutosaveEnabled=true;h.$('project-name').dataset.fileName='A.ofcam';
 const simulation={time:4,stock:{removed:7}},reach={map:['reachable']},binding={documentId:'runtime-1',bodyId:'body'};c.sim=simulation;c.simPlaying=true;c.simActive=true;c.simulationPanelOpen=true;c.simTarget=9;h.view={panel:'simulation'};h.reach=reach;h.binding=binding;
 await c.newProjectTab();assert.equal(c.projectTabs.length,2);assert.notEqual(c.activeProjectTabId,first);assert.equal(c.entries.length,0);assert.equal(c.projectFileHandle,null);assert.equal(c.linkedSTLHandle,null);assert.equal(c.projectAutosaveEnabled,false);assert.equal(c.projectDirty,false);
 working(h,'Part B');h.$('feed').value='2222';const second=c.activeProjectTabId;
 await c.activateProjectTab(first);assert.equal(c.result,result);assert.equal(c.entries[0].result,result);assert.equal(c.nextOperationId,7);assert.equal(c.selectedOperationId,1);assert.equal(h.$('feed').value,'');assert.equal(h.$('diameter').value,'4.125');assert.equal(h.$('rotate-x').value,'12.5');assert.equal(c.editingDirty,true);assert.equal(c.draftPending,true);assert.equal(c.rotationPending,true);
 assert.equal(c.projectFileHandle,handle);assert.equal(c.linkedSTLHandle,source);assert.equal(h.$('project-name').dataset.fileName,'A.ofcam');assert.equal(c.sim,simulation);assert.equal(c.simTarget,4);assert.equal(c.simPlaying,false);assert.equal(c.sim.stock.removed,7);assert.equal(h.reach,reach);assert.equal(h.binding,binding);
 assert.equal(c.projectAutosaveEnabled,true);assert.ok(c.projectSessionVersion>=3,'switches invalidate asynchronous reads');
 await c.activateProjectTab(second);assert.equal(h.$('feed').value,'2222');assert.equal(c.model.name,'Part B');assert.equal(c.entries[0].parameters.feed,900);
}

// Failed/cancelled Open never creates a phantom tab or loses the working model.
{
 const h=harness(),c=h.ctx;const result=working(h),id=c.activeProjectTabId;
 assert.equal((await c.openProjectFile(null)).cancelled,true);
 assert.equal((await c.openProjectFile({size:5,name:'bad.ofcam',text:async()=>'{bad'})).ok,false);
 assert.equal(c.projectTabs.length,1);assert.equal(c.activeProjectTabId,id);assert.equal(c.result,result);
 const data={name:'Saved B',modelName:'B.stl',originalModel:{name:'B',triangles:[],size:[5,5,5]},source:null,draft:{parameters:{feed:'1234'}},operations:[{id:8,name:'Saved operation',result:{paths:['untrusted']}}]};
 const handle={kind:'file',nativePath:'C:/Parts/B.ofcam'};
 assert.equal((await c.openProjectFile(file(data),handle)).ok,true);assert.equal(c.projectTabs.length,2);assert.equal(c.projectFileHandle,handle);assert.equal(c.entries[0].result,null,'loading disk data never trusts cached toolpaths');assert.equal(c.projectAutosaveEnabled,true);
 const loaded=c.activeProjectTabId;await c.activateProjectTab(id);assert.equal(c.result,result);
 assert.equal((await c.openProjectFile(file(data),{...handle})).existing,true);assert.equal(c.projectTabs.length,2);assert.equal(c.activeProjectTabId,loaded,'opening the same native file selects its existing tab');
 assert.equal((await c.findProjectTabForHandle({nativePath:'c:\\PARTS\\b.ofcam'})).id,loaded,'Windows file identity is not case-sensitive');
 const browserHandle={kind:'file',isSameEntry:async candidate=>candidate===handle};assert.equal((await c.findProjectTabForHandle(browserHandle)).id,loaded);
}

// Save As cannot overwrite the destination owned by another open tab.
{
 const h=harness(),c=h.ctx;working(h);const first=c.activeProjectTabId,handle={kind:'file',name:'A.ofcam',nativePath:'C:/Parts/A.ofcam'};c.projectFileHandle=handle;
 await c.newProjectTab();working(h,'Part B');const second=c.activeProjectTabId;
 Object.assign(c,{projectDocumentName:()=> 'B.ofcam',projectSuggestedFilename:name=>name+'.ofcam',canPickProjectSave:()=>true,showProjectSavePicker:async()=>({...handle}),window:{},persistProjectSnapshot:async()=>{assert.fail('Conflicting destination must never be written');}});
 vm.runInContext(appFunction('saveProjectFile'),c);
 assert.equal((await c.saveProjectFile({saveAs:true})).ok,false);assert.equal(c.projectFileHandle,null);assert.equal(c.activeProjectTabId,second);assert.equal(c.projectTabs.find(tab=>tab.id===first).handle,handle);assert.equal(c.projectDirty,true);assert.equal(c.projectIOBusy,false);
 assert.ok(h.events.some(event=>/Este arquivo já está aberto/.test(event.message??'')));
}

// Active and inactive unsaved projects are protected; failed Save never closes.
{
 const h=harness(),c=h.ctx;working(h);const first=c.activeProjectTabId;await c.newProjectTab();const second=c.activeProjectTabId;
 assert.equal(c.anyProjectTabUnsaved(),true,'inactive project participates in window-close protection');
 h.closeChoice='cancel';assert.equal(await c.closeProjectTab(first),false);assert.equal(c.projectTabs.length,2);
 h.closeChoice='save';h.save=async()=>({ok:false,cancelled:true});assert.equal(await c.closeProjectTab(first),false);assert.equal(c.projectTabs.length,2);assert.equal(c.activeProjectTabId,first);
 h.save=async()=>{c.projectRevision++;return {ok:true};};assert.equal(await c.closeProjectTab(first),false);assert.equal(c.projectTabs.length,2,'edits made during Save keep the tab open');
 h.save=async()=>{c.projectDirty=false;return {ok:true};};assert.equal(await c.closeProjectTab(first),true);assert.equal(c.projectTabs.length,1);assert.equal(c.activeProjectTabId,second);
 assert.equal(await c.closeProjectTab(second),true);assert.equal(c.projectTabs.length,1,'closing the last tab starts a fresh project');assert.notEqual(c.activeProjectTabId,second);assert.equal(c.entries.length,0);
}
{
 const h=harness(),c=h.ctx;working(h);const first=c.activeProjectTabId;h.closeChoice='discard';assert.equal(await c.closeProjectTab(first),true);assert.equal(c.projectDirty,false);assert.equal(c.entries.length,0);
}

// Busy calculation/reach work and failed persistence prevent partial switches.
{
 const h=harness(),c=h.ctx;working(h);const first=c.activeProjectTabId;await c.newProjectTab();const second=c.activeProjectTabId;
 c.worker={};assert.equal(await c.activateProjectTab(first),false);assert.equal(c.activeProjectTabId,second);assert.match(h.events.at(-1).message,/Conclua ou cancele/);c.worker=null;
 c.projectAutosaveEnabled=true;h.flush=async()=>{throw Error('Storage failed');};assert.equal(await c.activateProjectTab(first),false);assert.equal(c.activeProjectTabId,second);assert.equal(c.projectTabsBusy,false);
 let finish;h.flush=()=>new Promise(resolve=>{finish=resolve;});const pending=c.activateProjectTab(first);await Promise.resolve();assert.equal(c.projectTabsBusy,true);assert.equal(await c.newProjectTab(),false);h.$('feed').value='1900';finish();assert.equal(await pending,true);await c.activateProjectTab(second);assert.equal(h.$('feed').value,'1900','edits made before the save completes stay in their owning tab');
}

// A failed restore rolls back the active project instead of leaving mixed state.
{
 const h=harness(),c=h.ctx;const result=working(h),first=c.activeProjectTabId;await c.newProjectTab();working(h,'Part B');const second=c.activeProjectTabId;
 const apply=c.applyProjectState;let failOnce=true;c.applyProjectState=(data,model)=>{if(data.name==='Part A'&&failOnce){failOnce=false;throw Error('Render unavailable');}return apply(data,model);};
 assert.equal(await c.activateProjectTab(first),false);assert.equal(c.activeProjectTabId,second);assert.equal(c.model.name,'Part B');assert.equal(c.projectTabsBusy,false);assert.equal(c.projectTabs.find(tab=>tab.id===first).snapshot.result,result);
 assert.equal(await c.activateProjectTab(first),true);assert.equal(c.result,result);
}
// The recovery selector follows the restored tab's actual recovery record.
{
 const h=harness(),c=h.ctx,select=h.$('project-recovery-select');
 c.listProjectRecoveries=async()=>[{slotId:'slot-a',name:'A',savedAt:1},{slotId:'slot-b',name:'B',savedAt:2},{slotId:'legacy',name:'Old project',savedAt:0}];
 select.value='slot-b';c.projectRecovery={slotId:'slot-a',name:'A'};await c.refreshProjectRecoveries();assert.equal(select.value,'slot-a');
 c.projectRecovery={name:'Old project'};await c.refreshProjectRecoveries();assert.equal(select.value,'legacy');
 c.projectRecovery=null;select.value='slot-b';await c.refreshProjectRecoveries();assert.equal(select.value,'','a new project prompts for a backup instead of pretending one is selected');assert.equal(select.options[0].disabled,true);
 c.projectRecovery={slotId:'removed',name:'Unavailable'};await c.refreshProjectRecoveries();assert.equal(select.value,'','a missing backup does not select an unrelated record');
}
// Configurations live inside one tab. Exercise the real navigation/rollback
// transaction separately from geometry validation and storage encoding.
{
 const h=harness(),c=h.ctx,tab=c.activeProjectTab(),path=working(h);
 const capture=c.captureProjectState;
 Object.assign(c,configurationApi,{invalidateStockSessions,configurationWorkMessage,getLanguage:()=>"en",assemblyLinks:null,configurationTree:null,
  serializeProject:JSON.stringify,hasCylinderTrace:()=>false,hasRotaryFinish:()=>false,status(){},
  captureProjectState(single){
   const input={...capture(),rotation:[0,0,0]};
   return single?input:c.configurationDocument(c.activeProjectTab().configurationBook,input);
  }
 });
 vm.runInContext(['setupFailure','runConfigurationAction','markProjectChanged'].map(appFunction).join('\n'),c);
 tab.configurationBook=c.createConfigurationBook();
 const initial=tab.configurationBook.activeId;
 c.projectAutosaveEnabled=true;c.projectFileHandle={name:'one.ofcam'};
 c.worker={};
 assert.equal(await c.runConfigurationAction('duplicate',initial,'B'),false);
 c.worker=null;
 assert.equal(await c.runConfigurationAction('duplicate',initial,'B'),true);
 assert.equal(c.projectTabs.length,1);assert.equal(c.entries[0].result,null);
 const second=tab.configurationBook.activeId;
 assert.notEqual(second,initial);assert.ok(h.events.includes('autosave-pending'));
 c.entries[0].parameters.feed=211;c.setProjectPostProcessor('grbl');
 c.projectFileHandle={name:'renamed.ofcam'};h.$('project-name').value='renamed';
 const revision=c.projectRevision;
 assert.equal(await c.runConfigurationAction('activate',initial),true);
 assert.equal(c.result,path);assert.equal(c.entries[0].parameters.feed,900);
 assert.ok(c.projectRevision>revision);assert.equal(c.projectFileHandle.name,'renamed.ofcam');
 assert.equal(h.$('project-name').value,'renamed');
 const doc=c.captureProjectState();
 assert.equal(doc.configurations[1].state.operations[0].parameters.feed,211);
 assert.equal(doc.configurations[1].state.postProcessor,'grbl');
 assert.equal(doc.postProcessor,'mach3');
 const apply=c.applyProjectState;
 c.applyProjectState=(...args)=>{c.applyProjectState=apply;throw Error('setup render failed');};
 await assert.rejects(c.runConfigurationAction('activate',second),/setup render failed/);
 assert.equal(c.projectTabsBusy,false);assert.equal(tab.configurationBook.activeId,initial);assert.equal(c.result,path);
 assert.equal(await c.runConfigurationAction('delete',initial),true);
 assert.equal(tab.configurationBook.activeId,second);
 assert.equal(c.entries[0].parameters.feed,211);
 assert.equal(await c.newProjectTab(),true);
 assert.equal(c.activeProjectTab().configurationBook.items.length,1);
 assert.equal(await c.activateProjectTab(tab.id),true);
 assert.equal(tab.configurationBook.activeId,second);
}
console.log('PASS: real app project tabs retain live paths, drafts, tools, model, view, paused stock simulation, reach map, CAD binding and file destinations; New/Open isolation, duplicate files, canceled/invalid opens, dirty close/save failure, last-tab reset, recovery selection and asynchronous save guards.');
