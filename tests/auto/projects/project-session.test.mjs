import {createCalculationJobs} from '../../../src/application/calculation-jobs.js';
import {remapConfigurationRegions} from '../../../src/projects/configuration-cad-update.js';
import {MODEL_MAX_BYTES,modelFileFormat} from '../../../src/importers/model-import.js';
import {machineHolderResultMatches} from '../../../src/machines/machine-tool.js';
import {defaultMachineProfile,validateMachineProfile} from '../../../src/machines/machine-profile.js';
import {getPostProcessor} from '../../../src/postprocessors/post-processors.js';
import {validateFixtures} from '../../../src/safety/fixtures.js';
import {planarWallWarning} from '../../../src/cam/2d/planar-wall-warning.js';
import {translateText,selectedOperationsLabel} from '../../../src/i18n/i18n.js';
import {flatFinishIcon} from '../../../src/ui/workspace.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as planarContext from '../../../src/postprocessors/program.js';
import * as machiningTime from '../../../src/cam/time-estimate.js';
import {normalize,rotateModel,generate,validate,parseSTL} from '../../../src/cam/engine.js';
import {selectedCavities} from '../../../src/cam/3d/cavity.js';
import {remapProjectRegions} from '../../../src/projects/project-regions.js';
import {defaultLibraryTools} from '../../../src/tools/tool-library.js';
import {cutterLabel} from '../../../src/tools/cutter.js';
import {createProgram,operationNames,requiresToolChange,toolSignature,snapshotOperationResult} from '../../../src/postprocessors/program.js';
import * as setupHelpers from '../../../src/projects/setup-update.js';
import {exportBinarySTL,stlExportFilename} from '../../../src/importers/stl-export.js';

// Execute the actual app functions; a controlled worker boundary lets us
// deliver stale replies and failures without relying on browser timing.
const source=fs.readFileSync('src/app/app.js','utf8');
function appFunction(name){
 const match=new RegExp('(?:^|\\n)((?:async )?function '+name+'\\()').exec(source);
 assert.ok(match,'app function exists: '+name);
 const start=match.index+(source[match.index]==='\n'?1:0);
 let end=source.indexOf('\n',start);
 while(end>=0){const candidate=source.slice(start,end);try{new vm.Script(candidate);return candidate;}catch{}end=source.indexOf('\n',end+1);}
 throw Error('Cannot isolate app function '+name);
}
const plain=value=>JSON.parse(JSON.stringify(value));
function element(){return {get value(){return this._value??'';},set value(value){this._value=String(value);},disabled:false,hidden:false,textContent:'',checked:false,children:[],attributes:{},dataset:{},style:{},
 classList:{toggle(){},add(){},remove(){}},setAttribute(name,value){this.attributes[name]=value;},getAttribute(name){return this.attributes[name];},removeAttribute(name){delete this.attributes[name];},
 replaceChildren(...children){this.children=children;},append(...children){this.children.push(...children);},prepend(...children){this.children.unshift(...children);},click(){this.onclick?.();},focus(){},scrollIntoView(){},
 parentElement:{classList:{toggle(){}}}};}
const base={operation:'parallel',pathControl:'continuous',tool:'ball',diameter:4,flute:15,step:1,resolution:1,feed:800,plunge:150,rpm:12000,safe:12,depth:2,allowance:.2,marginX:1,marginY:2,top:0,bottomMargin:0,direction:'x',meshMode:'fixed',meshTolerance:.1,originAxis:'y-',originRef:'stock',originPoint:4,originZ:'stock-top',originX:0,originY:0,originZValue:0,limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'model-bottom',limitBottomOffset:0,areaMode:'stock',areaFaces:[]};
const original=normalize([[0,0,0,12,0,4,12,10,4],[0,0,0,12,10,4,0,10,0]]);
const cavity={planeZ:-1,seed:[3,3],loops:[[[1,1],[5,1],[5,5],[1,5]]],bounds:{min:[1,1],max:[5,5]}};
function harness(names){
 const nodes=new Map(),messages=[],workers=[],calls=[];
 const context={calculationJobs:createCalculationJobs(),fixtureManager:null,validateFixtures,
  entries:[],editingId:null,editingDirty:false,draftPending:false,selectedOperationId:null,simulationPanelOpen:false,nextOperationId:1,result:null,worker:null,cavityWorker:null,
  projectSource:null,linkedSTLHandle:null,projectFileHandle:null,projectAutosaveEnabled:false,projectDirty:false,projectRestoring:false,projectIOBusy:false,projectIOVersion:0,recalculationRun:null,recalculationProgress:null,
  projectDefaultParameters:{...base,faceZ:0,faceExtension:1,facePattern:'zigzag',contourHeight:'surface',adaptiveLoad:1.6,adaptiveFineStep:1,adaptiveHelixDiameter:2,adaptiveRampAngle:3,taperAngle:4.18},
  projectDefaultView:{yaw:-.65,pitch:.8,roll:0,zoom:1,panX:0,panY:0,showPath:true,showLimits:true,simulationQuality:'detail',simulationView:'stock',simulationSpeed:50,lighting:'studio',lightAngle:315,contrast:60,showTool:true},
  originalModel:structuredClone(original),model:structuredClone(original),appliedRotation:[0,0,0],rotationPending:false,draftNeedsAreaReview:false,version:0,calculationTimer:0,
  selectedFaces:new Set(),cavitySelections:[],pickingArea:false,pickingZero:false,simulationOutlines:new WeakMap(),outlineModel:null,outlineKey:'',draftOutline:null,
  operation:'parallel',yaw:-.65,pitch:.8,roll:0,zoom:1,panX:0,panY:0,sim:null,simPlaying:false,simTarget:0,simFrame:0,simActive:false,
  rotationIds:['rotate-x','rotate-y','rotate-z'],setupIds:['originAxis','flip-origin-axes','marginX','marginY','top','bottomMargin','originRef','originPoint','originZ','originX','originY','originZValue'],
  ids:vm.runInNewContext(source.match(/,ids=(\[[^\n]*?\]);let model=/)[1]),
  ...planarContext,...machiningTime,structuredClone,Map,Set,WeakMap,Math,Number,Array,Object,JSON,Error,Promise,console,validate,normalize,rotateModel,MODEL_MAX_BYTES,modelFileFormat,parseSTL,remapProjectRegions,selectedCavities,cutterLabel,createProgram,operationNames,requiresToolChange,toolSignature,snapshotOperationResult,...setupHelpers,crypto:{randomUUID:()=> 'test-source-key'},
  $(id){if(!nodes.has(id))nodes.set(id,element());return nodes.get(id);},
  document:{createElement:element,querySelectorAll:()=>[],querySelector(){return {click(){},classList:{toggle(){}}};}},
  status(message,kind='info'){messages.push({message,kind});},
  clearTimeout(){},setTimeout(){return 1;},
  camWorkspace:{open(...args){calls.push(['open',...args]);},close(){},sync(){}},
  Worker:class{constructor(){this.terminated=false;this.messages=[];workers.push(this);}postMessage(data){this.messages.push(structuredClone(data));if(context.failPost)throw Error('postagem indisponível');}terminate(){this.terminated=true;}},
  clearSimulation(){context.sim=null;context.simPlaying=false;calls.push(['clearSimulation']);},
  prepareSimulation(target=context.result){calls.push(['prepareSimulation',target]);},
  updateToolNumberWarning(){},updateProjectUI(){},updateRotationUI(){},updateMeshUI(){},updateToolUI(){},updateOriginPreview(){},updateLimitsPreview(){},updateFacePreview(){},updateAreaUI(){},draw(){},setZeroPicking(){},cancelCavityDetection(){},leaveGeometrySelection(){},showProgram(){calls.push(['showProgram']);},
  rememberSTLHandle:async()=>true,recallSTLHandle:async()=>null,
  markProjectChanged(){if(!context.projectRestoring)context.projectDirty=true;},
 };
 for(const [key,value] of Object.entries(base))if(context.ids.includes(key))context.$(key).value=String(value);
 context.$('smoothingTolerance').value='0.01'; // Match the optional field's HTML default.
 for(const key of ['shankDiameter'])context.$(key).value=''; // Optional assembly geometry starts unknown.
 for(const id of context.rotationIds)context.$(id).value='0';
 context.$('project-name').value='Projeto de teste';context.$('filename').textContent='original.stl';context.$('tool-number').value='2';context.$('cavity-height-mode').value='auto';context.$('cavity-height').value='0';
 Object.assign(context,{machineHolderResultMatches,remapConfigurationRegions,planarWallWarning,translateText,selectedOperationsLabel,flatFinishIcon,defaultMachineProfile,validateMachineProfile,selectedMachine:defaultMachineProfile(),machineLibraryUI:null,selectedPostProcessor:'mach3',getPostProcessor,renderPostProcessorUI(){}});vm.createContext(context);vm.runInContext([...new Set([...names,'setProjectPostProcessor','readParameters','captureProjectParameters','captureSharedSetup','updateRecalculationProgress','stlFingerprint','sameSTLGeometry','currentModelName','setModelNameLabels'])].map(appFunction).join('\n'),context);
 return {context,nodes,messages,workers,calls};
}

const shared=['selectedEntries','operationOptimizationText','operationParameters','programReady','checkOperationMetadata','renderProgram','moveOperation','removeOperation'];
const h=harness(shared),c=h.context;
c.entries=[{id:1,name:'Desbaste pendente',toolNumber:1,parameters:{...base,operation:'rough',tool:'flat'},result:null},{id:2,name:'Cavidade pendente',toolNumber:2,parameters:{...base,areaMode:'cavity',areaCavities:[]},needsAreaReview:true,result:null}];
assert.equal(c.programReady(),false);
assert.doesNotThrow(()=>c.renderProgram(),'parameter-only entries must render after opening a project');
assert.equal(c.$('program-list').children.length,2);assert.equal(c.$('program-list').children[1].dataset.state,'review');
assert.match(c.$('program-list').children[1].children.find(child=>child.className==='operation-node').children[1].textContent,/Revisar região/);
for(const id of ['simulate-program','export-program','export','code'])assert.equal(c.$(id).disabled,true,id+' remains disabled with pending paths');
assert.match(c.$('program-summary').textContent,/2 percurso\(s\) pendente/);
c.moveOperation(1,-1);assert.deepEqual(c.entries.map(e=>e.id),[2,1],'pending operations can be reordered');
c.removeOperation(2);assert.equal(c.entries.length,1);assert.equal(c.entries[0].id,1,'pending operation can be removed without trying to simulate');
const oldResult=generate(original,base);
assert.deepEqual(plain(c.operationParameters({result:oldResult})),{...oldResult.p,pathControl:'continuous',meshMode:'adaptive'},'legacy in-memory result parameters remain supported with migrated modes');
assert.deepEqual(plain(c.operationParameters({parameters:{...base,feed:900},result:oldResult})),{...base,feed:900,pathControl:'continuous',meshMode:'adaptive'},'stored editable parameters take precedence');
assert.equal(oldResult.p.meshMode,'fixed','reading legacy parameters does not mutate the old calculated result');
c.entries=[{id:1,name:'Pronta',toolNumber:2,parameters:base,result:oldResult}];
assert.equal(c.programReady(),true);c.renderProgram();assert.equal(c.$('export-program').disabled,false);
c.recalculationRun={};c.renderProgram();assert.equal(c.$('export-program').disabled,true,'batch calculation gates export');assert.equal(c.$('simulate-program').disabled,true);
c.recalculationRun=null;c.editingDirty=true;c.renderProgram();assert.equal(c.$('export-program').disabled,true,'draft edits gate export');

const projectHandlers=[...shared,'rotationInputs','readParameters','captureProjectParameters','captureProjectDraft','applyParameterInputs','editOperation','invalidate','cancelProgramRecalculation','updateModelLabels','replaceProjectModel','applyProjectState','projectMessage','calculateProjectOperation','recalculateProgram','loadSTLFile','requestSTL'];
const refresh=harness([...projectHandlers,'captureProjectState']),r=refresh.context;
r.collectProjectTools=()=>[];
r.appliedRotation=[0,0,90];r.model=rotateModel(original,r.appliedRotation);
r.rotationIds.forEach((id,i)=>r.$(id).value=String(r.appliedRotation[i]));
const faceParameters={...base,areaMode:'faces',areaFaces:[0]};
r.entries=[{id:5,name:'Faces',toolNumber:2,parameters:structuredClone(faceParameters),result:oldResult},{id:8,name:'Bloco',toolNumber:2,parameters:structuredClone(base),result:oldResult}];
r.editingId=5;r.editingDirty=true;r.$('operation-name').value='Edição não salva';r.$('feed').value='912';r.$('areaMode').value='faces';r.selectedFaces=new Set([0]);
const beforeDraft=plain(r.captureProjectDraft()),beforeEntries=plain(r.entries),beforeSetup=r.setupIds.filter(id=>id!=='flip-origin-axes').map(id=>[id,r.$(id).value]);
const replacement=normalize(original.triangles.map(t=>t.map((v,i)=>i%3===2?v*1.3:v)));
const link={kind:'file',getFile(){}},sourceMetadata={key:'updated-model',name:'rev-b.stl',size:150,lastModified:1};
r.worker=new r.Worker();const staleWorker=r.worker;r.result=oldResult;
const reviewCount=r.replaceProjectModel(replacement,'rev-b.stl',sourceMetadata,link);
assert.equal(staleWorker.terminated,true,'replacement cancels an active draft worker');
assert.equal(r.originalModel,replacement);assert.deepEqual(plain(r.model),plain(rotateModel(replacement,[0,0,90])));
assert.deepEqual(plain(r.appliedRotation),[0,0,90]);assert.equal(r.projectSource,sourceMetadata);assert.equal(r.linkedSTLHandle,link);
assert.equal(r.entries.length,2);assert.deepEqual(r.entries.map(e=>e.id),[5,8]);assert.deepEqual(r.entries.map(e=>e.name),['Faces','Bloco']);
for(const entry of r.entries){assert.equal(entry.result,null);assert.equal(entry.parameters.feed,800);assert.equal(entry.parameters.marginX,1);assert.equal(entry.parameters.originAxis,'y-');}
assert.equal(r.entries[0].parameters.areaMode,'faces','unmatched region never broadens to whole stock');
assert.equal(r.entries[0].needsAreaReview,true);assert.ok(reviewCount>=1);
assert.equal(r.editingId,5);assert.equal(r.editingDirty,true);assert.equal(r.$('operation-name').value,beforeDraft.name);assert.equal(r.$('feed').value,'912','unfinished draft stays separate from saved parameters');
assert.deepEqual(beforeSetup,r.setupIds.filter(id=>id!=='flip-origin-axes').map(id=>[id,r.$(id).value]));
assert.equal(r.result,null);assert.equal(r.projectDirty,true);assert.equal(r.projectRestoring,false);
assert.equal(beforeEntries[0].result.paths.length>0,true,'old snapshot is independent');

const restored={name:'Projeto salvo',modelName:'original.stl',originalModel:original,rotation:[30,0,0],setup:{marginX:3,marginY:4,top:1,originRef:'stock',originPoint:8,originAxis:'x-'},source:sourceMetadata,tools:defaultLibraryTools(),operations:[{id:15,name:'Acabamento',toolNumber:2,parameters:structuredClone(base),needsAreaReview:false}],draft:{parameters:{...base,pathControl:'exact',feed:999,areaMode:'cavity',areaCavities:[cavity],cavityHeightMode:'manual',cavityHeight:-1},name:'Rascunho independente',toolNumber:3,editingId:15,editingDirty:true,rotationPending:true,rotationInputs:[45,null,0],needsAreaReview:true},view:{yaw:.4,pitch:.5,zoom:2,panX:10,panY:20,showPath:false,showLimits:false,simulationQuality:'finish',simulationView:'model',simulationSpeed:200,lighting:'raking',lightAngle:100,contrast:80,showTool:false}};
restored.machine={...defaultMachineProfile(),id:'other-computer',name:'Máquina do arquivo',maxFeed:2400,acceleration:90,axes:{z:{acceleration:45}}};let machineRefreshes=0;r.machineLibraryUI={resetToProject(){machineRefreshes++;}};
restored.view.simulationMaterial='wood';r.applyProjectState(restored);
assert.deepEqual(r.selectedMachine,restored.machine);assert.notEqual(r.selectedMachine,restored.machine);assert.equal(machineRefreshes,1,'loading the project refreshes the machine editor from its snapshot');
assert.equal(r.$('sim-material').value,'walnut','opening a legacy wood project selects walnut');
assert.equal(restored.view.simulationMaterial,'wood','legacy view data remains intact');
for(const simulationMaterial of ['walnut','oak','pine','ipe','peroba','mdf','plywood','aluminum','graphite','steel']){
 r.applyProjectState({...restored,view:{...restored.view,simulationMaterial}});
 assert.equal(r.$('sim-material').value,simulationMaterial);
 assert.equal(r.captureProjectState().view.simulationMaterial,simulationMaterial);
}
assert.deepEqual(plain(r.model),plain(rotateModel(original,[30,0,0])));assert.equal(r.nextOperationId,16);assert.equal(r.entries[0].result,null);assert.equal(r.editingId,15);assert.equal(r.editingDirty,true);assert.equal(r.draftNeedsAreaReview,true);
assert.equal(r.$('feed').value,'999');assert.equal(r.entries[0].parameters.feed,800);assert.equal(r.$('marginX').value,'3');assert.equal(r.$('project-name').value,'Projeto salvo');assert.equal(r.$('operation-name').value,'Rascunho independente');
for(const [key,value] of Object.entries(restored.setup))assert.equal(r.entries[0].parameters[key],value,'restored shared setup replaces old operation snapshots: '+key);
assert.equal(r.rotationPending,true);assert.equal(r.$('rotate-y').value,'');assert.deepEqual(plain(r.appliedRotation),[30,0,0]);assert.deepEqual(plain(r.cavitySelections),[cavity]);
assert.equal(r.zoom,2);assert.equal(r.$('sim-quality').value,'finish');assert.equal(r.$('showpath').checked,false);assert.equal(r.linkedSTLHandle,null);assert.equal(r.entries[0].parameters.flute,15,'restored operation tool is not replaced by the same-number library default');assert.equal(r.projectDirty,false);
assert.equal(r.$('pathControl').value,'continuous');assert.equal(r.captureProjectDraft().parameters.pathControl,'continuous','restoring an exact-stop draft migrates to continuous motion');
assert.equal(r.$('meshMode').value,'adaptive');assert.equal(r.captureProjectDraft().parameters.meshMode,'adaptive','restoring a fixed-resolution draft migrates to tolerance planning');
assert.equal(r.entries[0].parameters.pathControl,'continuous');assert.equal(r.entries[0].parameters.meshMode,'adaptive','saved operation snapshots use current planning modes');
r.editingDirty=false;r.editOperation(15);assert.equal(r.readParameters().pathControl,'continuous');assert.equal(r.readParameters().meshMode,'adaptive','editing a migrated operation keeps tolerance planning');
const legacyOperations=structuredClone(restored.operations);for(const entry of legacyOperations){delete entry.parameters.pathControl;delete entry.parameters.meshMode;}
const partial={...restored,operations:legacyOperations,setup:{},draft:{...restored.draft,parameters:{operation:'parallel',diameter:6},editingId:null,editingDirty:false,rotationPending:false,needsAreaReview:false},view:{zoom:1.25}};
r.$('adaptiveLoad').value='55';r.$('facePattern').value='oneway';r.$('pathControl').value='exact';r.$('meshMode').value='fixed';
r.applyProjectState({...partial,machine:undefined});
assert.deepEqual(r.selectedMachine,defaultMachineProfile(),'legacy projects use the default machine, not the previous project or a library record');
assert.equal(r.$('sim-material').value,'default','legacy projects reset to the original appearance');
assert.equal(r.$('diameter').value,'6','explicit restored parameters override defaults');assert.equal(r.$('feed').value,'800','missing parameters use startup defaults, not the prior project');
assert.equal(r.readParameters().pathControl,'continuous','legacy draft resets to continuous rather than inheriting the previous project');
assert.equal(r.captureProjectDraft().parameters.pathControl,'continuous','saving a legacy draft persists the default');
assert.equal(r.captureProjectDraft().parameters.meshMode,'adaptive','saving a legacy draft persists tolerance planning');
r.editOperation(15);assert.equal(r.readParameters().pathControl,'continuous','legacy operation selected from tree uses the continuous default');assert.equal(r.readParameters().meshMode,'adaptive');
assert.equal(r.$('adaptiveLoad').value,'1.6');assert.equal(r.$('facePattern').value,'zigzag');assert.equal(r.$('marginX').value,'1');
assert.equal(r.zoom,1.25);assert.equal(r.yaw,-.65);assert.equal(r.panX,0);assert.equal(r.$('sim-quality').value,'detail');assert.equal(r.$('sim-lighting').value,'studio');assert.equal(r.$('sim-light-angle').value,'315');assert.equal(r.$('showpath').checked,true,'partial view does not inherit previous hidden paths');
assert.equal(r.cavitySelections.length,0);assert.equal(r.selectedFaces.size,0);
r.applyProjectState({...partial,view:undefined});assert.equal(r.zoom,1);assert.equal(r.$('sim-speed').value,'50','absent view uses all startup view defaults');

r.applyProjectState({...partial,draft:{...partial.draft,pending:true}});assert.equal(r.draftPending,true,'restoring an independent pending draft retains the close/edit guard');
assert.equal(r.captureProjectDraft().pending,true,'app project capture writes the pending draft flag');
r.applyProjectState(partial);assert.equal(r.draftPending,false,'legacy draft without pending flag stays clean');

const batch=harness(projectHandlers),b=batch.context;
b.entries=[{id:1,name:'Primeira',toolNumber:2,parameters:structuredClone(base),result:oldResult},{id:2,name:'Segunda',toolNumber:2,parameters:{...base,pathControl:'exact',feed:900},result:oldResult}];
assert.equal(b.draftPending,false);
const batchPromise=b.recalculateProgram();
assert.equal(b.draftPending,false,'recalculating saved operations does not create a pending new draft');
assert.equal(batch.workers.length,1);assert.equal(batch.workers[0].messages[0].p.pathControl,'continuous');assert.equal(batch.workers[0].messages[0].p.meshMode,'adaptive');assert.equal(b.entries.every(e=>e.result===null),true,'batch removes old toolpaths before starting');
assert.equal(b.$('export-program').disabled,true);
batch.workers[0].onmessage({data:{result:oldResult}});await new Promise(resolve=>setImmediate(resolve));
assert.equal(batch.workers.length,2);assert.equal(batch.workers[1].messages[0].p.pathControl,'continuous','batch recalculation migrates exact-stop snapshots');assert.equal(batch.workers[1].messages[0].p.meshMode,'adaptive','batch recalculation migrates fixed-resolution snapshots');assert.equal(b.entries[0].result,oldResult);
batch.workers[1].onmessage({data:{error:'Malha inválida'}});await batchPromise;
assert.equal(b.programReady(),false);assert.equal(b.entries[1].result,null);assert.equal(b.$('export-program').disabled,true);assert.match(batch.messages.at(-1).message,/Segunda: Malha inválida/);
const retry=b.recalculateProgram(),retryFirst=batch.workers.at(-1);retryFirst.onmessage({data:{result:oldResult}});await new Promise(resolve=>setImmediate(resolve));
const retrySecond=batch.workers.at(-1),secondResult={...oldResult,p:{...oldResult.p,pathControl:'continuous',meshMode:'adaptive',feed:900}};retrySecond.onmessage({data:{result:secondResult}});await retry;
assert.equal(b.draftPending,false,'completed recalculation keeps an initially clean draft clean');
assert.equal(b.programReady(),true);assert.equal(b.$('export-program').disabled,false);assert.equal(b.recalculationProgress.state,'done');assert.equal(b.recalculationProgress.completed,2);assert.match(batch.messages.at(-1).message,/2 operação\(ões\) recalculada/);

const pendingDraft=harness(projectHandlers),pd=pendingDraft.context;
pd.entries=[{id:1,name:'Salva',toolNumber:2,parameters:structuredClone(base),result:oldResult}];pd.draftPending=true;pd.$('feed').value='950';
const pendingDraftRun=pd.recalculateProgram();assert.equal(pd.draftPending,true,'batch recalculation preserves an existing independent draft');
pendingDraft.workers[0].onmessage({data:{result:oldResult}});await pendingDraftRun;
assert.equal(pd.draftPending,true);assert.equal(pd.$('feed').value,'950','saved-operation recalculation leaves editable draft parameters intact');

const cancelling=harness(projectHandlers),x=cancelling.context;
x.entries=[{id:1,name:'Cancelar',toolNumber:2,parameters:structuredClone(base),result:oldResult}];
const cancelledPromise=x.recalculateProgram(),cancelledWorker=cancelling.workers[0];
x.invalidate();cancelledWorker.onmessage({data:{result:oldResult}});await cancelledPromise;
assert.equal(cancelledWorker.terminated,true);assert.equal(x.entries[0].result,null,'late worker response cannot restore a cancelled toolpath');assert.equal(x.recalculationRun,null);assert.equal(x.$('export-program').disabled,true);
const malformedPromise=x.recalculateProgram();cancelling.workers.at(-1).onmessage({data:{result:{paths:[]}}});await malformedPromise;
assert.equal(x.entries[0].result,null);assert.match(cancelling.messages.at(-1).message,/percurso válido/);
const count=cancelling.workers.length;x.editingDirty=true;await x.recalculateProgram();assert.equal(cancelling.workers.length,count);x.editingDirty=false;x.rotationPending=true;await x.recalculateProgram();assert.equal(cancelling.workers.length,count);
x.rotationPending=false;x.entries[0].needsAreaReview=true;await x.recalculateProgram();assert.equal(cancelling.workers.length,count);assert.equal(x.entries[0].needsAreaReview,true);assert.equal(x.entries[0].result,null,'unmatched geometry remains pending rather than calculating a broader area');assert.equal(x.recalculationProgress.state,'error');assert.match(cancelling.messages.at(-1).message,/Revise e confirme/);

// Previous-height finishing resolves the live tree at each worker dispatch.
// A selected subset never changes its predecessor, and a failed predecessor
// must not send a consumer to the worker with cached or guessed coordinates.
{
 const h=harness(projectHandlers),c=h.context;
 const rough={...base,operation:'rough',tool:'flat'},planar={...base,operation:'contours2d',tool:'flat',contourHeight:'previous'};
 const firstCut={...oldResult,p:rough,paths:[[[2,2,-2],[3,2,-.5]]]},secondCut={...oldResult,p:planar,paths:[[[2,2,-1],[3,2,-1]]]},thirdCut={...secondCut};
 const populate=()=>{c.entries=[{id:10,name:'Desbaste',toolNumber:1,selected:false,parameters:rough,result:firstCut},{id:20,name:'Primeiro plano',toolNumber:1,parameters:planar,result:secondCut},{id:30,name:'Segundo plano',toolNumber:1,parameters:planar,result:thirdCut}];};
 const turn=()=>new Promise(resolve=>setImmediate(resolve));
 populate();const batch=c.recalculateProgram();assert.equal(h.workers.length,1);
 h.workers[0].onmessage({data:{result:firstCut}});await turn();assert.equal(h.workers.length,2);
 assert.equal(h.workers[1].messages[0].p.contourPreviousZ,planarContext.minimumCutHeight(firstCut));
 assert.equal(h.workers[1].messages[0].p.contourPreviousName,'Desbaste');
 h.workers[1].onmessage({data:{result:secondCut}});await turn();assert.equal(h.workers.length,3);
 assert.equal(h.workers[2].messages[0].p.contourPreviousZ,planarContext.minimumCutHeight(secondCut),'second finish resolves the freshly calculated first finish');
 h.workers[2].onmessage({data:{result:thirdCut}});await batch;
 assert.equal(c.recalculationProgress.state,'done');assert.equal(c.entries[0].selected,false);
 const count=h.workers.length,recalculateProvider=c.recalculateProgram(10);
 assert.equal(c.entries[1].result,null);assert.equal(c.entries[2].result,null,'targeted provider update invalidates every dependent finish');
 h.workers.at(-1).onmessage({data:{result:firstCut}});await recalculateProvider;assert.equal(h.workers.length,count+1,'targeted refresh leaves dependent operations pending');
 populate();c.entries[0].result=null;const before=h.workers.length;await c.recalculateProgram(20);
 assert.equal(h.workers.length,before,'pending predecessor prevents worker dispatch');assert.match(h.messages.at(-1).message,/Recalcule primeiro a operação anterior/);
 populate();const failed=c.recalculateProgram();h.workers.at(-1).onmessage({data:{error:'Falha no desbaste'}});await failed;
 assert.equal(h.workers.length,before+1,'failed batch predecessor blocks the dependent chain');assert.ok(c.entries.every(e=>e.result===null));
 assert.match(h.messages.at(-1).message,/Falha no desbaste/);assert.equal(c.recalculationProgress.state,'error');
}

const loading=harness(projectHandlers),l=loading.context;
let releaseRead;const stlText='solid test\n'+original.triangles.map(t=>'facet normal 0 0 1\nouter loop\n'+[0,3,6].map(i=>'vertex '+t.slice(i,i+3).join(' ')).join('\n')+'\nendloop\nendfacet').join('\n')+'\nendsolid test';
const stlBytes=new TextEncoder().encode(stlText).buffer;
const file={name:'later.stl',lastModified:1,size:stlBytes.byteLength,arrayBuffer:()=>new Promise(resolve=>releaseRead=resolve)};
const priorModel=l.model,loadingPromise=l.loadSTLFile(file,null,true);l.invalidate();releaseRead(stlBytes);await loadingPromise;
assert.equal(l.model,priorModel,'a late STL read cannot replace a changed project');assert.equal(l.projectIOBusy,false);assert.match(loading.messages.at(-1).message,/mudou durante a leitura/);
await l.loadSTLFile({name:'broken.stl',size:2,arrayBuffer:async()=>new ArrayBuffer(2)},null,true);
assert.equal(l.model,priorModel,'invalid STL leaves model and operations intact');assert.match(loading.messages.at(-1).message,/STL inválido/);
let resolvePicker;l.canPickSTL=()=>true;l.showSTLPicker=()=>new Promise(resolve=>resolvePicker=resolve);let acceptedFiles=0;l.loadSTLFile=async()=>acceptedFiles++;
const pendingPicker=l.requestSTL(true);l.invalidate();resolvePicker({file,handle:link});await pendingPicker;
assert.equal(acceptedFiles,0,'a picker opened for an earlier model cannot update the current project');assert.match(loading.messages.at(-1).message,/mudou enquanto o seletor/);
const pendingIO=l.requestSTL(true);l.projectIOVersion++;resolvePicker({file,handle:link});await pendingIO;assert.equal(acceptedFiles,0,'a newer project open invalidates the pending picker');
let resolveLinked;l.linkedSTLHandle=link;l.readLinkedSTL=()=>new Promise(resolve=>resolveLinked=resolve);
const pendingPermission=l.requestSTL(true);l.invalidate();resolveLinked(file);await pendingPermission;assert.equal(acceptedFiles,0,'an earlier handle permission request cannot update a changed project');
// Desktop CAD updates use the same geometry replacement/remapping transaction.
// Test the actual application hooks with an operation already calculated.
{
 const cad=harness([...projectHandlers,'solidCraftContext','setSolidCraftLink','applySolidCraftModel']),c=cad.context;
 Object.assign(c,{solidCraftContextModel:null,solidCraftContextSession:-1,solidCraftContextId:0,projectSessionVersion:1,startupUI:null,pickingProfileTabs:false,atob,Uint8Array,stlExportFilename});
 const identity={documentId:'design-1',bodyId:'2:Plate',documentName:'Plate design',bodyName:'Plate',revision:7,automatic:true};
 c.projectSource={key:'cad-source',name:'Plate.stl',size:1,lastModified:0,solidcraft:identity};
 c.entries=[{id:5,name:'Parede',toolNumber:2,parameters:structuredClone(faceParameters),result:oldResult},{id:8,name:'Geral',toolNumber:2,parameters:structuredClone(base),result:oldResult}];
 c.appliedRotation=[0,0,90];c.model=rotateModel(original,c.appliedRotation);
 const key=c.solidCraftContext().key;
 const exported={name:'Plate.stl',bytesBase64:Buffer.from(exportBinarySTL(replacement)).toString('base64')};
 const paramsBefore=plain(c.entries[1].parameters),rotationBefore=c.appliedRotation.slice();
 const updated=await c.applySolidCraftModel(exported,{isCurrent:()=>c.solidCraftContext().key===key,link:{...identity,revision:8}});
 assert.equal(updated.unchanged,false);assert.ok(updated.reviewCount>0);
 assert.equal(c.entries.every(e=>e.result===null),true,'changed CAD geometry invalidates every calculated operation');
 assert.equal(c.entries[0].needsAreaReview,true,'unmatched face selection is flagged rather than broadened');
 assert.deepEqual(plain(c.entries[1].parameters),{...paramsBefore,meshMode:'adaptive',areaCavities:[]},'tool and setup parameters remain intact, with the existing legacy-mode migration');
 assert.deepEqual(c.appliedRotation,rotationBefore);assert.equal(c.projectSource.solidcraft.revision,8);
 assert.equal(c.projectIOBusy,false);assert.notEqual(c.solidCraftContext().key,key);
 c.entries[1].result=oldResult;
 const same=await c.applySolidCraftModel(exported,{isCurrent:()=>true,link:{...identity,revision:9}});
 assert.equal(same.unchanged,true);assert.equal(c.entries[1].result,oldResult,'non-geometric CAD changes preserve paths');
 assert.equal(c.projectSource.solidcraft.revision,9);
 const durable={...identity,documentKey:'file-sha256:'+'a'.repeat(64)};
 c.setSolidCraftLink(durable);const sourceKey=c.projectSource.key;
 const resumed=await c.applySolidCraftModel(exported,{isCurrent:()=>true,link:{...durable,documentId:'new-session-1',revision:0}});
 assert.equal(resumed.unchanged,true);assert.equal(c.projectSource.key,sourceKey,'CAD restart retains the source identity for the same saved file and body');
 assert.equal(c.projectSource.solidcraft.documentId,'new-session-1');assert.equal(c.entries[1].result,oldResult,'reconnecting unchanged geometry does not invalidate paths');
 for(const field of ['editingDirty','rotationPending','simActive','simulationPanelOpen']){
  c[field]=true;await assert.rejects(c.applySolidCraftModel(exported,{isCurrent:()=>true,link:identity}),/Conclua/);c[field]=false;
 }
 let finishHash;c.stlFingerprint=()=>new Promise(resolve=>finishHash=resolve);
 const before=c.originalModel,pending=c.applySolidCraftModel(exported,{isCurrent:()=>true,link:identity});
 c.projectSessionVersion++;finishHash(null);await assert.rejects(pending,/projeto mudou/);
 assert.equal(c.originalModel,before);assert.equal(c.entries[1].result,oldResult);assert.equal(c.projectIOBusy,false);
 let refreshes=0;c.getDesktop=()=>({getSolidCraftController:()=>({async updateNow(){refreshes++;}})});
 await c.requestSTL(true);assert.equal(refreshes,1,'Update model routes to CAD without asking for an STL path');
 c.setSolidCraftLink(null);assert.equal(c.projectSource.solidcraft,undefined);assert.equal(c.originalModel,before);assert.equal(c.entries[1].result,oldResult,'disconnect retains the embedded model and all operations');
}
console.log('Project session: portable restore, model refresh, CAD update guards/remapping, pending paths, batch failure/cancellation and stale reads OK');
