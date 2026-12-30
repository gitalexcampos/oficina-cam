import {stageLocalOutput} from '../../../src/application/local-output.js';
import {remapConfigurationRegions} from '../../../src/projects/configuration-cad-update.js';
import {machineHolderResultMatches} from '../../../src/machines/machine-tool.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {validateFixtures} from '../../../src/safety/fixtures.js';
import {fixtureResultMatches,fixturePlanningWarning} from '../../../src/safety/fixture-manager.js';
import {translateText} from '../../../src/i18n/i18n.js';
import {serializeProject,parseProject} from '../../../src/projects/project.js';
import {defaultMachineProfile,validateMachineProfile} from '../../../src/machines/machine-profile.js';
import {getPostProcessor} from '../../../src/postprocessors/post-processors.js';
import {rotateModel} from '../../../src/cam/engine.js';
import {updateSetupParameters} from '../../../src/projects/setup-update.js';
import {remapProjectRegions} from '../../../src/projects/project-regions.js';
import {limitZoom} from '../../../src/ui/spacemouse-camera.js';

// Run the app's actual lifecycle transactions and click handlers. The small
// manager port models only owned fixture storage; its geometry/worker/gesture
// behaviors have separate tests. DOM and downloads stay deterministic here.
const source=fs.readFileSync('src/app/app.js','utf8');
function appFunction(name){
 const match=new RegExp('(?:^|\\n)((?:async )?function '+name+'\\()').exec(source);assert.ok(match,name);
 const start=match.index+(source[match.index]==='\n'?1:0);
 for(let end=source.indexOf('\n',start);end>=0;end=source.indexOf('\n',end+1)){
  const code=source.slice(start,end);try{new vm.Script(code);return code;}catch{}
 }
 throw Error('Cannot isolate '+name);
}
function appStatement(prefix){
 const start=source.indexOf(prefix);assert.ok(start>=0,prefix);
 for(let end=source.indexOf(';',start);end>=0;end=source.indexOf(';',end+1)){
  const code=source.slice(start,end+1);try{new vm.Script(code);return code;}catch{}
 }
 throw Error('Cannot isolate '+prefix);
}
const functions=['captureSharedSetup','captureProjectState','projectTabFields','captureProjectTabState','restoreProjectTabState','applyProjectState','setModel','replaceProjectModel','updateModelLabels','fixturesChanged','programReady'];
const fixture={id:'left',name:'Left clamp',type:'box',x:-10,y:5,z:-2,width:8,depth:20,height:5,diameter:10,rotation:30,clearance:2};
const cylinder={id:'right',name:'Right bolt',type:'cylinder',x:20,y:5,z:-2,width:10,depth:10,height:10,diameter:6,rotation:0,clearance:1};
const geometry=width=>({size:[width,10,2],triangles:[[0,0,-2,width,0,0,0,10,0]]});
const parameters={operation:'parallel',tool:'ball',diameter:4,flute:12,flutes:2,reach:40,step:.5,resolution:.5,feed:1800,plunge:300,rpm:15000,safe:5,depth:2,allowance:0,marginX:0,marginY:0,top:0,bottomMargin:0,direction:'x',meshMode:'adaptive',meshTolerance:.05,originRef:'stock',originPoint:0,originZ:'stock-top',originAxis:'x+',originX:0,originY:0,originZValue:0,areaMode:'stock',limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'model-bottom',limitBottomOffset:0};
const plain=value=>structuredClone(value);
function harness(){
 const nodes=new Map(),events=[],c={};let fixtures=[];
 const $=id=>{if(!nodes.has(id))nodes.set(id,{value:'',checked:false,textContent:'',hidden:false,disabled:false,dataset:{},children:[],replaceChildren(...items){this.children=items;},append(...items){this.children.push(...items);},showModal(){this.open=true;},close(){this.open=false;}});return nodes.get(id);};
 // Snapshots created in vm have a different Object prototype; cross the
 // harness realm boundary before running the real plain-object validator.
 const none=()=>{};
 Object.assign(c,{$,structuredClone,console,Array,Object,Number,String,Math,Map,Set,WeakMap,Promise,Error,Date,Blob,
  machineHolderResultMatches,validateFixtures,validateMachineProfile:value=>validateMachineProfile(structuredClone(value)),defaultMachineProfile,getPostProcessor,rotateModel,updateSetupParameters,remapProjectRegions,
  roughing2dDraft:{},roughing3dDraft:{},model:geometry(10),originalModel:geometry(10),appliedRotation:[0,0,0],parameters:{...parameters},entries:[],result:null,selectedOperationId:null,nextOperationId:1,
  selectedMachine:defaultMachineProfile(),selectedPostProcessor:'mach3',projectSource:null,linkedSTLHandle:null,projectFileHandle:null,projectDirty:false,projectRestoring:false,projectIOBusy:false,projectIOVersion:0,projectSessionVersion:0,projectRevision:0,projectAutosaveEnabled:false,projectRecovery:null,projectSaveMessage:'',
  editingId:null,editingDirty:false,draftPending:false,draftNeedsAreaReview:false,rotationPending:false,version:0,selectedFaces:new Set(),cavitySelections:[],profileTabPoints:[],pickingProfileTabs:false,pickingArea:false,
  yaw:-.65,pitch:.8,roll:0,zoom:1,panX:0,panY:0,drag:null,pointerStart:null,faceProjection:null,outlineModel:null,outlineKey:'',draftOutline:null,
  sim:null,simTarget:0,simActive:false,simPlaying:false,simFrame:0,simLast:0,simLastDraw:0,simulationPanelOpen:false,simulationViewBefore:null,simulationOutlines:new WeakMap(),recalculationProgress:null,simulationTimeline:null,
  ids:['feed','diameter'],setupIds:['marginX','marginY','top','bottomMargin','originRef','originPoint','originZ','originAxis','originX','originY','originZValue'],rotationIds:['rotate-x','rotate-y','rotate-z'],projectDefaultView:{},
  fixtureManager:{getFixtures:()=>structuredClone(fixtures),isResultCurrent:value=>fixtureResultMatches(value,fixtures),restore(value=[]){fixtures=validateFixtures(value);events.push(['fixtures-restored']);},invalidate(){events.push(['fixture-invalidate']);}},
  machineLibraryUI:{resetToProject:none},toolReachUI:{cancel:none,captureSession:()=>null,restoreSession:none},camWorkspace:{sync:none,getViewState:()=>null,restoreViewState:none},projectAutosave:{reset:none,markDirty:none},
  getDesktop:()=>null,document:{createElement:()=>({textContent:''}),querySelectorAll:()=>[]},
  captureProjectDraft:()=>({parameters:structuredClone(c.parameters),name:'Draft',toolNumber:2,editingId:c.editingId,editingDirty:c.editingDirty,pending:c.draftPending,rotationInputs:c.appliedRotation.slice(),rotationPending:c.rotationPending,needsAreaReview:c.draftNeedsAreaReview}),
  collectProjectTools:()=>[],operationParameters:entry=>entry.parameters,applyParameterInputs:p=>{c.parameters=structuredClone(p);for(const [key,value]of Object.entries(p))$(key).value=String(value??'');},
  setProjectPostProcessor:id=>{c.selectedPostProcessor=id;},invalidate(){c.result=null;c.version++;c.fixtureManager?.invalidate();},clearSimulation(){c.sim=null;c.simActive=false;},
  markProjectChanged(){if(!c.projectRestoring){c.projectDirty=true;c.projectRevision++;}},status:(message,kind)=>events.push(['status',message,kind]),
  projectSaveStatus:message=>{c.projectSaveMessage=message;},refreshProjectRecoveries:async()=>{},syncProjectTabs:none,leaveGeometrySelection:none,setZeroPicking:none,
  updateMeshUI:none,updateToolUI:none,updateOriginPreview:none,updateLimitsPreview:none,updateFacePreview:none,updateAreaUI:none,updateRotationUI:none,renderProgram:none,draw:none,describeSimulation:none,updateSimulationUI:none
 });
 $('project-name').value='Fixture project';$('filename').textContent='Part.stl';
 for(const [key,value]of Object.entries(parameters))$(key).value=String(value);
 for(const [key,value]of Object.entries({'sim-quality':'standard','sim-material':'default','sim-view':'stock','sim-speed':'1','sim-lighting':'studio','sim-light-angle':'45','sim-contrast':'50'}))$(key).value=value;
 c.limitZoom=limitZoom;c.remapConfigurationRegions=remapConfigurationRegions;c.translateText=translateText;vm.createContext(c);vm.runInContext([...functions,'currentModelName','setModelNameLabels'].map(appFunction).join('\n'),c);
 return {c,$,events,get fixtures(){return structuredClone(fixtures);},set fixtures(value){fixtures=validateFixtures(value);}};
}

// Save/Open/legacy reset use the real app's fixture manager boundary, not a
// global library. Invalid explicit geometry is rejected before mutating state.
{
 const h=harness(),c=h.c;h.fixtures=[fixture,cylinder];
 const saved=plain(c.captureProjectState());
 assert.deepEqual(saved.fixtures,validateFixtures([fixture,cylinder]));
 h.fixtures=[{...fixture,x:-40}];assert.equal(saved.fixtures[0].x,-10);
 const portable=parseProject(serializeProject(saved));c.applyProjectState(portable);
 assert.deepEqual(h.fixtures,validateFixtures([fixture,cylinder]));
 portable.fixtures[0].x=99;assert.equal(h.fixtures[0].x,-10);
 const before=plain(c.captureProjectState()),bad={...portable,fixtures:[{...fixture,height:0}]};
 assert.throws(()=>c.applyProjectState(bad));assert.deepEqual(plain(c.captureProjectState()),before,'a rejected fixture cannot partially replace a project');
 const legacy={...saved};delete legacy.fixtures;c.applyProjectState(legacy);assert.deepEqual(h.fixtures,[],'opening a legacy file clears previous project fixtures');
 c.applyProjectState(saved);assert.equal(h.fixtures.length,2);
 c.applyProjectState({...saved,fixtures:[]});assert.deepEqual(h.fixtures,[],'an explicitly empty setup stays empty');
}

// Active tab snapshots own independent fixture arrays and restore alongside
// their live paths; editing one tab cannot move the other tab's obstacles.
{
 const h=harness(),c=h.c;h.fixtures=[fixture];
 c.result={paths:[[[0,0,0],[1,0,0]]],fixtureAvoidance:{version:1},fixtureFingerprint:JSON.stringify(h.fixtures)};c.entries=[{id:1,name:'A',toolNumber:2,parameters:{...parameters},result:c.result}];
 const a=c.captureProjectTabState();
 h.fixtures=[cylinder];h.$('project-name').value='Second';c.entries=[];c.result=null;
 const b=c.captureProjectTabState();c.restoreProjectTabState(a);
 assert.deepEqual(h.fixtures,validateFixtures([fixture]));assert.equal(c.result,a.result);assert.equal(c.entries[0].result,a.result);
 h.fixtures=[{...fixture,x:-60}];assert.equal(a.document.fixtures[0].x,-10);
 const revised=c.captureProjectTabState();c.restoreProjectTabState(b);assert.deepEqual(h.fixtures,validateFixtures([cylinder]));
 c.restoreProjectTabState(revised);assert.equal(h.fixtures[0].x,-60);assert.equal(b.document.fixtures[0].x,20);
}

// Initial import creates a different setup; refreshing the linked CAD/STL
// replaces the part while retaining the actual clamps around it.
{
 const h=harness(),c=h.c;h.fixtures=[fixture,cylinder];
 c.result={paths:[[[0,0,0],[1,0,0]]]};c.entries=[{id:1,name:'A',toolNumber:2,parameters:{...parameters},result:c.result}];
 c.replaceProjectModel(geometry(15),'Updated.stl',{key:'source',name:'Updated.stl'},null);
 assert.deepEqual(h.fixtures,validateFixtures([fixture,cylinder]));assert.equal(c.model.size[0],15);assert.equal(c.entries[0].result,null,'the changed part invalidates its old trajectory');
 const before=plain(c.captureProjectState());
 assert.throws(()=>c.replaceProjectModel(geometry(18),'Expired.stl',null,null,{isCurrent:()=>false}));
 assert.deepEqual(plain(c.captureProjectState()),before);
 c.setModel(geometry(20),'New.stl');assert.deepEqual(h.fixtures,[]);assert.equal(c.entries.length,0);assert.equal(c.projectSource,null);
}

function deferred(){let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});return {promise,resolve,reject};}
// Fixture edits invalidate the whole physical sequence, including unchecked
// predecessors used to predict stock. Parameters and selections are retained.
{
 const h=harness(),c=h.c;h.fixtures=[fixture];
 const calculated={paths:[[[0,0,0],[1,0,0]]],fixtureAvoidance:{version:1},fixtureFingerprint:JSON.stringify(h.fixtures)};
 c.result=calculated;c.entries=[{id:1,name:'A',selected:false,parameters:{...parameters},result:calculated},{id:2,name:'Rest',selected:true,parameters:{...parameters,operation:'adaptive3d',restMachining:true},result:calculated}];
 assert.equal(c.programReady(c.entries),true);h.fixtures=[{...fixture,x:100}];assert.equal(c.programReady(c.entries),false,'a moved clamp cannot leave an apparently ready program');
 c.fixturesChanged();assert.equal(c.result,null);assert.ok(c.entries.every(entry=>entry.result===null&&/Fixadores/.test(entry.staleReason)));assert.equal(c.entries[0].selected,false);assert.equal(c.entries[1].parameters.restMachining,true);
 // The last clamp being removed also requires a fresh path to recover the
 // material intentionally omitted around its previous position.
 c.entries=[{id:1,parameters:{...parameters},result:calculated}];c.result=calculated;h.fixtures=[];assert.equal(c.programReady(c.entries),false);c.fixturesChanged();assert.equal(c.entries[0].result,null);
}
// A live tab saved by the collision-check-only implementation cannot recover
// its untrimmed paths just because its fixture coordinates still match.
{
 const h=harness(),c=h.c;h.fixtures=[fixture];
 c.result={paths:[[[0,0,0],[1,0,0]]],fixtureFingerprint:JSON.stringify(h.fixtures),fixtureReport:{status:'incomplete'}};c.entries=[{id:1,name:'Old',parameters:{...parameters},result:c.result}];c.sim={};c.simActive=true;
 const saved=c.captureProjectTabState();c.restoreProjectTabState(saved);
 assert.equal(c.result,null);assert.equal(c.entries[0].result,null);assert.equal(c.sim,null);assert.equal(c.simActive,false);assert.equal(h.$('points').textContent,'—');
}
{
 const fixtures=validateFixtures([fixture]),current={fixtureAvoidance:{version:1},fixtureFingerprint:JSON.stringify(fixtures)};
 assert.equal(fixtureResultMatches(current,fixtures),true);assert.equal(fixtureResultMatches({},fixtures),false);
 assert.equal(fixtureResultMatches({...current,fixtureAvoidance:undefined},fixtures),false);
 assert.equal(fixtureResultMatches({operations:[{result:current},{result:{}}]},fixtures),false,'every operation in a combined export must be fixture-aware');
 assert.equal(fixtureResultMatches({operations:[{result:current}]},fixtures),true);
 assert.equal(fixtureResultMatches({},[]),true,'legacy files without fixtures keep their paths');
 assert.equal(fixtureResultMatches(current,[]),false);
}
{
 assert.equal(fixturePlanningWarning({}), '');
 const message=fixturePlanningWarning({fixtureAvoidance:{version:1,omittedLength:23.45,skippedGroups:2,raisedSafeZ:true,safeZ:25},origin:{position:[0,0,5]}});
 assert.match(message,/Corte omitido: 23.4 mm/);assert.match(message,/Grupos de contorno não usinados: 2/);assert.match(message,/não conclui o corte/);assert.match(message,/G54 Z20.000 mm/);
 const english=translateText(message,'en'),spanish=translateText(message,'es');assert.match(english,/does not complete the cut/);assert.match(english,/G54 Z20.000/);assert.match(spanish,/no completa el corte/);assert.doesNotMatch(english,/Fixadores considerados|Corte omitido|Grupos de contorno não/);
}
// Actual export/preview clicks await fixture verification. A rejected check
// produces neither a download nor an NC preview, and the same target is checked.
for(const button of ['export','code']){
 const h=harness(),c=h.c,gate=deferred(),target={p:{...parameters},modelSize:[10,10,2],paths:[[[0,0,-1],[1,0,-1]]]},calls=[];
 Object.assign(c,{fixtureResultIds:new WeakMap(),fixtureNextResultId:1,activeProjectTabId:'A',result:target,entries:[]});
 c.getLanguage=()=>'pt';
 const tab={};
 Object.assign(c,{stageLocalOutput,assembly:null,unitUI:null,toolFilesPanel:null,showCpsReport:()=>{},activeProjectTab:()=>tab,rotary:null,
  projectTabsBusy:false,projectTabNavigationBusy:()=>false,activeWorkOffset:()=>'G54',captureSharedSetup:()=>({}),currentSetupHistory:()=>null});
 vm.runInContext(['assertManualOutput','localOutputState','selectedEntries','fixtureTargetIdentity','postExportOptions'].map(appFunction).join('\n'),c);
 c.exportTarget=()=>null;c.fixtureManager.assertExport=async value=>{calls.push(['check',value]);await gate.promise;};
 c.saveDownload=async(blob,name)=>{calls.push(['download',await blob.text(),name]);return true;};
 vm.runInContext(appFunction('checkedOutputTarget')+'\n'+appStatement("$('"+button+"').onclick="),c);
 tab.configurationBook={assisted:true};
 await h.$(button).onclick();
 assert.deepEqual(calls,[]);assert.equal(h.$('modal').open,undefined);
 assert.match(h.events.at(-1)[1],/prepare_release/);
 delete tab.configurationBook;
 const click=h.$(button).onclick();await Promise.resolve();
 assert.deepEqual(calls,[['check',target]]);assert.equal(h.$('modal').open,undefined);
 gate.reject(Error('Fixador: conflito confirmado'));await click;
 assert.equal(calls.length,1);assert.equal(h.$('modal').open,undefined);assert.match(h.events.at(-1)[1],/conflito/);
 c.fixtureManager.assertExport=async value=>{calls.push(['check',value]);c.projectRevision++;};await h.$(button).onclick();
 assert.equal(calls.length,2);assert.equal(h.$('modal').open,undefined,'a setup change during fixture verification must cancel the old output');
 c.selectedPostProcessor='estlcam';h.$('tool-number').value='1';h.$('post-estlcam-output').value='off';h.$('post-coolant').value='off';
 c.fixtureManager.assertExport=async()=>{h.$('post-estlcam-change').value='v12';};
 await h.$(button).onclick();
 assert.equal(calls.length,2);assert.equal(h.$('modal').open,undefined,'changing M6 during fixture verification cancels output');
 c.fixtureManager.assertExport=async value=>{calls.push(['check',value]);};await h.$(button).onclick();
 if(button==='export')assert.equal(calls.at(-1)[0],'download',h.events.at(-1)?.[1]);else assert.equal(h.$('modal').open,true);
}
console.log('PASS: actual app fixture save/open/reset, tab isolation with live paths, new-model reset, linked-model refresh preservation, atomic invalid restoration and asynchronous export/preview gating.');
