import {originHoles,projectedOriginRims} from '../../../src/geometry/origin-holes.js';
import {createCalculationJobs} from '../../../src/application/calculation-jobs.js';
import {remapConfigurationRegions} from '../../../src/projects/configuration-cad-update.js';
import {setMeasureReadout} from '../../../src/ui/unit-display.js';
import {MODEL_MAX_BYTES,modelFileFormat} from '../../../src/importers/model-import.js';
import {machineHolderResultMatches} from '../../../src/machines/machine-tool.js';
import {defaultMachineProfile,validateMachineProfile} from '../../../src/machines/machine-profile.js';
import {planarWallWarning} from '../../../src/cam/2d/planar-wall-warning.js';
import {translateText,selectedOperationsLabel} from '../../../src/i18n/i18n.js';
import {flatFinishIcon} from '../../../src/ui/workspace.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {appFunction,appSource as source,appParameterIds,parameterInputBinding} from '../../helpers/app-source.mjs';
import {element,createDocument} from '../../helpers/operation-dom.mjs';
import * as planarContext from '../../../src/postprocessors/program.js';
import * as machiningTime from '../../../src/cam/time-estimate.js';
import {normalize,rotateModel,generate,validate,parseSTL,resolveOrigin} from '../../../src/cam/engine.js';
import {selectedCavities} from '../../../src/cam/3d/cavity.js';
import {cutterLabel} from '../../../src/tools/cutter.js';
import {createProgram,operationNames,requiresToolChange,toolSignature,snapshotOperationResult} from '../../../src/postprocessors/program.js';
import * as setupHelpers from '../../../src/projects/setup-update.js';
import {remapProjectRegions} from '../../../src/projects/project-regions.js';

// Exercise the application's session transitions with real parameter/geometry
// helpers and deliberately controlled worker replies. Rendering is a DOM double.
const plain=value=>JSON.parse(JSON.stringify(value));
const flush=()=>new Promise(resolve=>setImmediate(resolve));
const base={operation:'parallel',pathControl:'continuous',tool:'ball',diameter:4,flute:15,taperAngle:4.18,step:2,resolution:1,feed:800,plunge:150,rpm:12000,safe:12,depth:2,allowance:.2,marginX:1,marginY:2,top:0,bottomMargin:0,direction:'x',meshMode:'fixed',meshTolerance:.1,originAxis:'x+',originRef:'stock',originPoint:4,originZ:'stock-top',originX:0,originY:0,originZValue:0,limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'model-bottom',limitBottomOffset:0,areaMode:'stock',areaFaces:[],faceZ:0,faceExtension:1,facePattern:'zigzag',contourHeight:'surface',adaptiveLoad:1.6,adaptiveFineStep:1,adaptiveHelixDiameter:2,adaptiveRampAngle:3};
const original=normalize([[0,0,0,12,0,4,12,10,4],[0,0,0,12,10,4,0,10,0]]);
const oldResult=generate(original,base);
const cavity={planeZ:-1,seed:[3,3],loops:[[[1,1],[5,1],[5,5],[1,5]]],bounds:{min:[1,1],max:[5,5]}};
function harness(){
 const nodes=new Map(),workers=[],messages=[],calls=[];
 const c={originHoles,projectedOriginRims,zeroPick:null,assembly:null,calculationJobs:createCalculationJobs(),setMeasureReadout,fixtureManager:null,projectFileHandle:null,projectAutosaveEnabled:false,
  entries:[],editingId:null,editingDirty:false,draftPending:false,selectedOperationId:null,nextOperationId:9,result:null,worker:null,cavityWorker:null,
  projectSource:null,linkedSTLHandle:null,projectDirty:false,projectRestoring:false,projectIOBusy:false,projectRecovery:null,projectIOVersion:0,recalculationRun:null,recalculationProgress:null,
  projectDefaultParameters:structuredClone(base),originalModel:structuredClone(original),model:structuredClone(original),appliedRotation:[0,0,0],rotationPending:false,draftNeedsAreaReview:false,version:0,calculationTimer:0,
  selectedFaces:new Set(),cavitySelections:[],pickingArea:false,pickingZero:false,simulationOutlines:new WeakMap(),outlineModel:null,outlineKey:'',draftOutline:null,
  operation:'parallel',yaw:0,pitch:.8,roll:0,zoom:1,panX:0,panY:0,sim:null,simPlaying:false,simTarget:0,simFrame:0,simActive:false,simulationPanelOpen:false,
  rotationIds:['rotate-x','rotate-y','rotate-z'],setupIds:['originAxis','flip-origin-axes','marginX','marginY','top','bottomMargin','originRef','originPoint','originZ','originX','originY','originZValue'],
  ids:appParameterIds(),
  ...planarContext,...machiningTime,structuredClone,Math,Number,Array,Object,Set,Map,WeakMap,Error,Promise,console,validate,rotateModel,parseSTL,MODEL_MAX_BYTES,modelFileFormat,resolveOrigin,remapProjectRegions,selectedCavities,cutterLabel,createProgram,operationNames,requiresToolChange,toolSignature,snapshotOperationResult,...setupHelpers,crypto:{randomUUID:()=> 'updated-source'},rememberSTLHandle:async()=>true,
  $(id){if(!nodes.has(id))nodes.set(id,element());return nodes.get(id);},
  document:createDocument(),
  status(message,kind='info'){messages.push({message,kind});},clearTimeout(){},setTimeout(){return 1;},
  markProjectChanged(){if(!c.projectRestoring)c.projectDirty=true;},
  Worker:class{constructor(){this.terminated=false;this.messages=[];workers.push(this);}postMessage(data){this.messages.push(structuredClone(data));}terminate(){this.terminated=true;}},
  camWorkspace:{open(...args){calls.push(['open',...args]);},close(){},sync(){},syncRecalculationProgress(progress){calls.push(['recalculation-popup',progress?structuredClone(progress):null]);}},
  clearSimulation(){c.sim=null;c.simPlaying=false;calls.push(['clearSimulation']);},prepareSimulation(){},showProgram(){calls.push(['showProgram']);},
  updateToolNumberWarning(){},updateProjectUI(){c.updateRecalculationProgress();},updateMeshUI(){},updateToolUI(){},updateOriginPreview(){},updateLimitsPreview(){},updateFacePreview(){},updateAreaUI(){},draw(){},cancelCavityDetection(){},leaveGeometrySelection(){},setZeroPicking(){},updateModelLabels(){},
 };
 for(const [key,value] of Object.entries(base))if(c.ids.includes(key))c.$(key).value=value;
 c.$('smoothingTolerance').value='0.01'; // Match the optional field's HTML default.
 for(const key of ['shankDiameter'])c.$(key).value=''; // Optional assembly geometry starts unknown.
 for(const id of c.rotationIds)c.$(id).value=0;
 c.$('operation-name').value='Acabamento';c.$('tool-number').value=2;c.$('cavity-height-mode').value='auto';c.$('cavity-height').value=0;
 Object.assign(c,{machineHolderResultMatches,remapConfigurationRegions,planarWallWarning,translateText,selectedOperationsLabel,flatFinishIcon,defaultMachineProfile,validateMachineProfile,selectedMachine:defaultMachineProfile(),machineLibraryUI:null});vm.createContext(c);
 const names=['updateProjectUI','rotationInputs','updateRotationUI','readParameters','captureProjectParameters','captureProjectDraft','captureSharedSetup','setupChanged','applyRotation','invalidate','cancelProgramRecalculation','selectedEntries','operationParameters','programReady','checkOperationMetadata','operationOptimizationText','renderProgram','applyParameterInputs','editOperation','exportTarget','projectMessage','updateRecalculationProgress','calculateProjectOperation','recalculateProgram','loadSTLFile','setModel','replaceProjectModel','updateModelLabels'];
 vm.runInContext([...names,'currentModelName','setModelNameLabels','stlFingerprint','sameSTLGeometry','currentOrigin','workAxisAngle','zeroPickHint','profileNearestPoint','zeroRimDistance','zeroRimHits','zeroHoleOrigin','pointAtZeroHole','paintZeroRims','setZeroPicking','chooseZeroOnBlock','updateZeroHandles'].map(appFunction).join('\n'),c);
 vm.runInContext(source.split('\n').filter(line=>line.startsWith('const zeroPointNames=')||line.startsWith('const zeroHandleButtons=')||line.startsWith("$('pick-zero').onclick=")||line.startsWith("$('pick-zero-from-panel').onclick=")).join('\n'),c);
 vm.runInContext(parameterInputBinding(),c);
 const rotationHandlers=source.split('\n').find(line=>line.startsWith('for(const id of rotationIds)'));assert.ok(rotationHandlers,'orientation input bindings exist');vm.runInContext(rotationHandlers,c);
 return {c,nodes,workers,messages,calls};
}
function populate(c){
 c.entries=[
  {id:4,name:'Desbaste',toolNumber:2,selected:true,parameters:{...structuredClone(base),feed:700},result:oldResult},
  {id:7,name:'Acabamento',toolNumber:2,selected:false,parameters:{...structuredClone(base),feed:900,step:.5,direction:'y',areaMode:'cavity',areaCavities:[structuredClone(cavity)]},result:oldResult}
 ];
 return c.entries;
}

// The opt-in stays inside one manual batch. Even when a previous valid
// response reaches the new handler of the same worker, it cannot publish.
for(const mode of ['success','stale','cancel','crash','messageerror','malformed','fresh']){
 const h=harness(),c=h.c;populate(c);c.entries[1].parameters.areaMode='stock';
 c.calculationJobs=createCalculationJobs({batchMode:mode==='fresh'?'0':'1'});
 const pending=c.recalculateProgram(),first=h.workers[0];
 const reply=(request,result)=>({workerGeneration:request.workerGeneration,result,
  timing:{received:1,finished:2,progressCalls:0,progressSent:0}});
 const one=reply(first.messages[0],generate(original,first.messages[0].p));
 first.onmessage({data:one});await flush();
 const second=h.workers.at(-1),request=second.messages.at(-1),last=second.onmessage;
 assert.equal(second===first,mode!=='fresh');
 assert.ok(Number.isSafeInteger(request.workerGeneration)&&request.workerGeneration>one.workerGeneration);
 const two=reply(request,generate(original,request.p));
 if(mode==='cancel')c.cancelProgramRecalculation();
 else if(mode==='stale')last({data:one});
 else if(mode==='crash')second.onerror({preventDefault(){}});
 else if(mode==='messageerror')second.onmessageerror();
 else if(mode==='malformed')last({data:{...two,result:{paths:[]}}});
 else last({data:two});
 await pending;
 assert.ok(h.workers.every(w=>w.terminated));
 last({data:two});
 assert.equal(c.entries[0].result,one.result);
 assert.equal(c.entries[1].result,['success','fresh'].includes(mode)?two.result:null);
 assert.equal(c.recalculationRun,null);
 const next=c.recalculateProgram();
 assert.ok(![first,second].includes(h.workers.at(-1)));
 c.cancelProgramRecalculation();await next;
}

// Both picker commands offer the real top and bottom of the stock. Selecting
// a height updates the shared work zero and invalidates every saved operation.
{
 const html=fs.readFileSync('src/index.html','utf8'),originSelect=html.match(/<select id="originRef">([\s\S]*?)<\/select>/)[1];
 assert.match(originSelect,/<option value="stock" selected>/);assert.equal((originSelect.match(/ selected/g)??[]).length,1);
 for(const command of ['pick-zero','pick-zero-from-panel']){
  const {c}=harness();populate(c);c.$('top').value=2;c.$('bottomMargin').value=3;c.pitch=Math.PI/2;
  c.$(command).click();assert.equal(c.pickingZero,true);assert.equal(c.$('zero-handles').hidden,false);assert.ok(Math.abs(Math.cos(c.pitch))>.12,'top view opens at an angle so both heights are visible');
  const handles=c.$('zero-handles').children;assert.equal(handles.length,18);assert.equal(new Set(handles.map(b=>b.getAttribute('aria-label'))).size,18);
  const baseCenter=handles.find(b=>b.dataset.zeroPlane==='stock-bottom'&&b.dataset.zeroPoint==='4');baseCenter.click();
  assert.equal(c.$('originRef').value,'stock');assert.equal(c.$('originPoint').value,'4');assert.equal(c.$('originZ').value,'stock-bottom');assert.deepEqual(plain(c.currentOrigin().position),[6,5,-7]);
  assert.equal(c.pickingZero,false);assert.equal(c.draftPending,false);assert.ok(c.entries.every(e=>!e.result&&e.parameters.originZ==='stock-bottom'&&e.parameters.originPoint===4));
  assert.deepEqual(c.entries.map(e=>e.parameters.feed),[700,900],'zero choice preserves independent cutting data');
  c.$(command).click();c.W=800;c.H=600;c.ctx={beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},stroke(){}};
  const project=([x,y,z])=>[100+x*20,300-y*10-z*10,z],box=[[-1,-2],[13,-2],[13,12],[-1,12]];
  c.updateZeroHandles(project,box,2,-7);
  for(const button of handles){
   const point=Number(button.dataset.zeroPoint),z=button.dataset.zeroPlane==='stock-top'?2:-7,expected=project([-1+14*(point%3)/2,-2+14*Math.floor(point/3)/2,z]);
   assert.equal(button.style.left,expected[0]+'px');assert.equal(button.style.top,expected[1]+'px');assert.equal(button.hidden,false);
   assert.equal(button.getAttribute('aria-pressed'),String(button===baseCenter),'only the selected height is highlighted');
  }
  // During a later top-down orbit, coincident projections are separated while
  // their leaders continue to point to the true stock coordinates.
  c.updateZeroHandles(([x,y,z])=>[100+x*20,300-y*10,z],box,2,-7);
  for(let point=0;point<9;point++){const pair=handles.filter(b=>Number(b.dataset.zeroPoint)===point);assert.ok(Math.abs(parseFloat(pair[0].style.left)-parseFloat(pair[1].style.left))>=34,'top and base stay separately clickable');}
  const topCorner=handles.find(b=>b.dataset.zeroPlane==='stock-top'&&b.dataset.zeroPoint==='0');topCorner.click();
  assert.equal(c.$('originZ').value,'stock-top');assert.deepEqual(plain(c.currentOrigin().position),[-1,-2,2]);assert.ok(c.entries.every(e=>e.parameters.originZ==='stock-top'));
 }
 assert.match(source,/updateZeroHandles\(project,box,top,blockBottom\)/,'the render loop passes the bottom including the stock margin');
}

// The viewport previews a rim without changing any saved state. Touching it
// without a prior hover previews it first, and ambiguity cannot commit a zero.
for(const touch of [false,true]){
 const {c}=harness();populate(c);c.result=oldResult;
 const hole={center:[3.125,4.675],radius:1,z:0},second={center:[5.725,4.675],radius:1.2,z:0};
 c.originHoles=()=>[hole,second];c.pitch=Math.PI/2;
 c.$('originAxis').value='y-';c.$('originZ').value='custom';c.$('originZValue').value='-2.375';
 c.$('pick-zero').click();c.pitch=Math.PI/2;
 const project=([x,y,z])=>[x*20,y*20,z];
 c.ctx={beginPath(){},moveTo(){},lineTo(){},stroke(){}};
 c.draw=()=>c.paintZeroRims(project,20);
 c.draw();const before=plain(c.currentOrigin());
 c.canvas={getBoundingClientRect:()=>({left:10,top:20})};
 const stockButton=c.$('zero-handles').children[0];
 stockButton.onclick({detail:1,clientX:96,clientY:113.5});
 assert.deepEqual(plain(c.currentOrigin()),before,'an overlapping stock handle cannot steal an ambiguous rim click');
 assert.match(c.$('zero-pick-message').textContent,/imprecisa/);
 assert.equal(c.zeroPick.preview,null);assert.equal(c.result,oldResult);
 c.pointAtZeroHole(0,0,true);
 assert.match(c.$('zero-pick-message').textContent,/Posição personalizada/);
 c.pointAtZeroHole(42.5,93.5,touch);
 assert.equal(c.zeroPick.preview,hole);assert.deepEqual(plain(c.currentOrigin()),before);assert.equal(c.projectDirty,false);
 assert.deepEqual(plain(c.zeroHoleOrigin(hole).position),[3.125,4.675,-2.375]);
 assert.equal(c.zeroHoleOrigin(hole).axisX,'y-');
 if(!touch){
  c.$('pick-zero').click();assert.equal(c.zeroPick,null);assert.equal(c.result,oldResult);
  assert.deepEqual(plain(c.currentOrigin()),before);
  c.$('pick-zero').click();c.pitch=Math.PI/2;c.draw();c.pointAtZeroHole(42.5,93.5);
 }
 c.pointAtZeroHole(42.5,93.5,true);
 assert.equal(c.pickingZero,false);assert.equal(c.result,null);assert.equal(c.projectDirty,true);
 assert.equal(c.$('originRef').value,'custom');assert.equal(c.$('originAxis').value,'y-');
 assert.deepEqual(plain(c.currentOrigin().position),[3.125,4.675,-2.375]);
 assert.equal(c.draftPending,false);assert.deepEqual(c.entries.map(e=>e.parameters.feed),[700,900]);
 for(const e of c.entries){
  assert.equal(e.result,null);assert.equal(e.parameters.originRef,'custom');assert.equal(e.parameters.originAxis,'y-');
  assert.equal(e.parameters.originX,3.125);assert.equal(e.parameters.originY,4.675);
  assert.equal(e.parameters.originZ,'custom');assert.equal(e.parameters.originZValue,-2.375);
 }
 assert.throws(()=>c.exportTarget(),/Recalcule/);assert.equal(c.$('export-program').disabled,true);
}

// Shared setup work is not an operation draft, even before the first saved
// operation. A genuine draft, however, survives stock and orientation changes.
for(const pending of [false,true]){
 const {c}=harness();c.draftPending=pending;c.$('feed').value=1050;
 c.$('marginX').value=3;c.$('marginX').dispatch('input');
 assert.equal(c.draftPending,pending,'stock changes preserve the absence/presence of an operation draft without saved entries');
 assert.equal(c.editingDirty,false);assert.equal(c.projectDirty,true);assert.equal(c.entries.length,0);
 c.$('originPoint').value=8;c.$('originPoint').dispatch('input');assert.equal(c.draftPending,pending,'origin changes do not create a draft');
 c.$('rotate-z').value=90;c.$('rotate-z').dispatch('input');
 assert.equal(c.rotationPending,true);assert.equal(c.draftPending,pending,'typing orientation angles does not create a draft');
 c.applyRotation();assert.equal(c.rotationPending,false);assert.deepEqual(plain(c.appliedRotation),[0,0,90]);
 assert.equal(c.draftPending,pending,'applying orientation does not create a draft');assert.equal(c.editingDirty,false);
 assert.equal(c.$('feed').value,'1050','shared setup preserves genuine unsaved cutting parameters');
 assert.equal(c.$('viewport-stl-dimensions').textContent,'10.00 × 12.00 × 4.00');
}

// The tree offers recalculation only for pending work, including unchecked
// operations and regions that still require review.
{
 const {c}=harness();c.updateProjectUI();assert.equal(c.$('program-recalculate').hidden,true);assert.equal(c.$('project-recover').disabled,true);c.projectRecovery={name:'copy.ofcam'};c.updateProjectUI();assert.equal(c.$('project-recover').disabled,false);
 populate(c);c.updateProjectUI();assert.equal(c.$('program-recalculate').hidden,true);
 c.entries[1].result=null;c.updateProjectUI();assert.equal(c.$('program-recalculate').hidden,false);assert.equal(c.$('program-recalculate').disabled,false);
 c.worker={};c.updateProjectUI();assert.equal(c.$('program-recalculate').hidden,false);assert.equal(c.$('program-recalculate').disabled,true);
 c.worker=null;c.entries[1].result=oldResult;c.entries[1].needsAreaReview=true;c.updateProjectUI();assert.equal(c.$('program-recalculate').hidden,false);
 c.entries[1].needsAreaReview=false;c.updateProjectUI();assert.equal(c.$('program-recalculate').hidden,true);
}

// A shared edit invalidates every path but never copies the operation currently
// open in the inspector over the independent settings of another operation.
{
 const h=harness(),c=h.c;populate(c);c.editingId=4;c.selectedOperationId=4;c.result=oldResult;
 c.$('feed').value=1234;c.$('marginX').value=3;c.$('marginY').value=4;c.$('top').value=1;c.$('bottomMargin').value=2;c.$('originAxis').value='y-';c.$('originPoint').value=8;
 c.$('marginX').dispatch('input');
 assert.equal(c.$('viewport-stl-dimensions').textContent,'12.00 × 10.00 × 4.00');
 assert.equal(c.$('viewport-stock-dimensions').textContent,'18.00 × 18.00 × 7.00','persistent stock readout includes both side margins and top/bottom');
 assert.deepEqual(plain(c.entries.map(({id,name,toolNumber,selected})=>({id,name,toolNumber,selected}))),[{id:4,name:'Desbaste',toolNumber:2,selected:true},{id:7,name:'Acabamento',toolNumber:2,selected:false}]);
 for(const entry of c.entries){assert.equal(entry.result,null);for(const [key,value] of Object.entries({marginX:3,marginY:4,top:1,bottomMargin:2,originAxis:'y-',originPoint:8}))assert.equal(entry.parameters[key],value);}
 assert.deepEqual(c.entries.map(e=>e.parameters.feed),[700,900]);assert.equal(c.entries[1].parameters.step,.5);assert.equal(c.entries[1].parameters.direction,'y');assert.deepEqual(plain(c.entries[1].parameters.areaCavities),[cavity]);
 assert.equal(c.editingDirty,false,'setup changes do not create an unsaved operation edit');assert.equal(c.draftPending,false);assert.equal(c.editingId,4);assert.equal(c.result,null);assert.equal(c.projectDirty,true);
 assert.throws(()=>c.exportTarget(),/Recalcule/);assert.equal(c.$('export-program').disabled,true);
 for(const id of [...c.setupIds,...c.rotationIds,'apply-rotation','reset-rotation','pick-zero','pick-zero-from-panel'])assert.equal(c.$(id).disabled,false,id+' remains editable with saved operations');
 for(const row of c.$('program-list').children)assert.equal(row.dataset.state,'stale','the tree marks invalid paths');
 c.editOperation(7);assert.equal(c.$('marginX').value,'3');assert.equal(c.$('originAxis').value,'y-');assert.equal(c.$('feed').value,'900','opening another operation keeps its own cutting values');
 c.$('feed').dispatch('input');assert.equal(c.editingDirty,true,'operation-specific inputs still mark the edited operation dirty');assert.equal(c.entries[1].parameters.feed,900);
}

// Unsaved operation parameters remain unsaved when a setup change is applied.
{
 const {c}=harness();populate(c);c.editingId=4;c.editingDirty=true;c.$('feed').value=999;c.$('operation-name').value='Nome não salvo';c.$('marginX').value=5;
 c.setupChanged();assert.equal(c.editingDirty,true);assert.equal(c.$('feed').value,'999');assert.equal(c.$('operation-name').value,'Nome não salvo');assert.equal(c.entries[0].name,'Desbaste');assert.equal(c.entries[0].parameters.feed,700);
 const another=harness().c;populate(another);another.draftPending=true;another.$('feed').value=1001;another.$('top').value=1;another.setupChanged();assert.equal(another.draftPending,true);assert.equal(another.$('feed').value,'1001');
}

// Updating an unchecked operation by stable ID does not recalculate or discard
// its ready neighbours and never changes the export/simulation selection.
{
 const h=harness(),c=h.c;populate(c);const neighbour=c.entries[0].result;c.entries[1].parameters.areaMode='stock';
 const pending=c.recalculateProgram(7);assert.equal(h.workers.length,1);assert.equal(h.workers[0].messages[0].p.feed,900);assert.equal(c.entries[0].result,neighbour);assert.equal(c.entries[1].result,null);assert.equal(c.entries[1].selected,false);assert.equal(c.$('export-program').disabled,true);
 const replacement=generate(original,c.entries[1].parameters);h.workers[0].onmessage({data:{result:replacement}});await pending;
 assert.equal(h.workers.length,1);assert.equal(c.entries[0].result,neighbour);assert.equal(c.entries[1].result,replacement);assert.equal(c.entries[1].selected,false);assert.equal(c.recalculationRun,null);assert.equal(c.$('export-program').disabled,false);
}

// A setup edit while a worker is active cancels that generation and invalidates
// even operations outside an individual recalculation. Its late reply is inert.
{
 const h=harness(),c=h.c;populate(c);const pending=c.recalculateProgram(4),worker=h.workers[0];
 c.$('marginY').value=6;c.setupChanged();worker.onmessage({data:{result:oldResult}});await pending;
 assert.equal(worker.terminated,true);assert.equal(c.recalculationRun,null);assert.equal(c.entries.every(e=>e.result===null),true);assert.equal(c.entries.every(e=>e.parameters.marginY===6),true);assert.equal(c.$('export-program').disabled,true);assert.throws(()=>c.exportTarget(),/Recalcule/);
}

// The batch uses the latest shared setup and reports progress while preserving
// each operation's saved cutting settings and the independent draft.
{
 const h=harness(),c=h.c;populate(c);c.entries[1].parameters.areaMode='stock';c.$('marginX').value=2;c.setupChanged();c.draftPending=true;c.$('feed').value=1300;
 const pending=c.recalculateProgram();assert.equal(h.workers.length,1);assert.equal(h.workers[0].messages[0].p.marginX,2);assert.equal(h.workers[0].messages[0].p.feed,700);
 assert.equal(h.calls.filter(call=>call[0]==='recalculation-popup').at(-1)[1].state,'running','starting the batch opens its progress popup');
 h.workers[0].onmessage({data:{progress:{message:'Faixa 1 de 2',percent:50}}});
 assert.equal(c.$('recalc-progress').hidden,false,'batch progress is visible while calculating');
 assert.match(c.$('recalc-progress-label').textContent,/Faixa 1 de 2/,'worker activity is reported while the current operation is pending');
 h.workers[0].onmessage({data:{result:generate(original,h.workers[0].messages[0].p)}});await flush();assert.equal(h.workers.length,2);assert.equal(h.workers[1].messages[0].p.marginX,2);assert.equal(h.workers[1].messages[0].p.feed,900);
 assert.equal(Number(c.$('recalc-progress-bar').value),50,'one of two operations has completed');
 h.workers[1].onmessage({data:{result:generate(original,h.workers[1].messages[0].p)}});await pending;
 assert.equal(c.entries.every(e=>e.result?.paths?.length),true);assert.equal(c.draftPending,true);assert.equal(c.$('feed').value,'1300');assert.equal(c.editingDirty,false);assert.equal(c.recalculationRun,null);
 assert.equal(Number(c.$('recalc-progress-bar').value),100);assert.equal(c.$('recalc-progress').dataset.state,'done');
 const popup=h.calls.filter(call=>call[0]==='recalculation-popup').at(-1)[1];assert.equal(popup.state,'done');assert.equal(popup.completed,2);assert.equal(popup.total,2);assert.equal(popup.message,'Percursos atualizados.');
}

// Cancelling after one result arrived keeps that valid result and ignores an
// eventual late response from the interrupted second operation.
{
 const h=harness(),c=h.c;populate(c);c.entries[1].parameters.areaMode='stock';
 const pending=c.recalculateProgram(),firstResult=generate(original,h.workers[0].messages[0].p);
 h.workers[0].onmessage({data:{result:firstResult}});await flush();const interrupted=h.workers[1];assert.ok(interrupted);
 c.cancelProgramRecalculation();interrupted.onmessage({data:{result:oldResult}});await pending;
 assert.equal(interrupted.terminated,true);assert.equal(c.entries[0].result,firstResult,'completed result remains available after cancellation');assert.equal(c.entries[1].result,null,'cancelled operation remains pending');assert.equal(c.recalculationRun,null);assert.equal(c.recalculationProgress.completed,1);assert.equal(c.recalculationProgress.state,'cancelled');assert.deepEqual(c.entries.map(e=>e.selected),[true,false]);
 assert.equal(h.calls.filter(call=>call[0]==='recalculation-popup').at(-1)[1].state,'cancelled','cancellation leaves its result visible in the popup');
}

// Import/update render the new model while project I/O is still busy. A final
// render after I/O finishes must re-enable the shared setup and rotation fields.
for(const updating of [false,true]){
 const h=harness(),c=h.c;if(updating)populate(c);
 const render=c.renderProgram,renders=[];c.renderProgram=()=>{render();renders.push({busy:c.projectIOBusy,margin:c.$('marginX').disabled,origin:c.$('originPoint').disabled,rotation:c.$('rotate-x').disabled,apply:c.$('apply-rotation').disabled});};
 const replacementTriangles=updating?original.triangles.map(t=>t.map((v,i)=>i%3===2?v*1.25:v)):original.triangles;
 const text='solid test\n'+replacementTriangles.map(t=>'facet normal 0 0 1\nouter loop\n'+[0,3,6].map(i=>'vertex '+t.slice(i,i+3).join(' ')).join('\n')+'\nendloop\nendfacet').join('\n')+'\nendsolid test';
 const bytes=new TextEncoder().encode(text).buffer,file={name:'novo.stl',lastModified:1,size:bytes.byteLength,arrayBuffer:async()=>bytes};
 await c.loadSTLFile(file,null,updating);
 assert.equal(h.messages.at(-1).kind,'success');assert.equal(c.projectIOBusy,false);assert.ok(renders.some(r=>r.busy&&r.margin&&r.origin&&r.rotation&&r.apply),'model update renders locked controls during file I/O');
 assert.deepEqual(renders.at(-1),{busy:false,margin:false,origin:false,rotation:false,apply:false},'final render releases controls after '+(updating?'updating':'importing')+' the STL');
 for(const id of [...c.setupIds,...c.rotationIds,'apply-rotation','reset-rotation','pick-zero','pick-zero-from-panel'])assert.equal(c.$(id).disabled,false,id+' is enabled after STL I/O');
 if(updating)assert.equal(c.entries.every(e=>e.result===null),true,'model replacement keeps saved operations pending');
 else{assert.equal(c.draftPending,false,'importing an STL opens setup without creating an operation draft');assert.equal(c.editingDirty,false);assert.equal(c.editingId,null);assert.equal(c.result,null);}
}

// A region needing review stays blocked without preventing the next independent
// operation from being updated; the progress summary keeps that failure visible.
{
 const h=harness(),c=h.c;populate(c);c.entries[0].needsAreaReview=true;c.entries[0].selected=false;c.entries[1].selected=true;c.entries[1].parameters.areaMode='stock';
 const pending=c.recalculateProgram();assert.equal(h.workers.length,1);assert.equal(h.workers[0].messages[0].p.feed,900,'reviewed entry is skipped before the next calculation');assert.equal(c.entries[0].result,null);
 h.workers[0].onmessage({data:{result:generate(original,h.workers[0].messages[0].p)}});await pending;
 assert.equal(c.entries[0].needsAreaReview,true);assert.equal(c.entries[0].result,null);assert.ok(c.entries[1].result);assert.equal(c.$('recalc-progress').dataset.state,'error');assert.match(c.$('recalc-progress-label').textContent,/Desbaste.*Revise/);assert.equal(c.programReady(),true,'an unchecked review does not block an otherwise valid selected subset');
}

// An unapplied rotation cannot be exported or recalculated against the old STL.
{
 const h=harness(),c=h.c;populate(c);c.rotationPending=true;
 assert.throws(()=>c.exportTarget(),/orientação|Recalcule/i);await c.recalculateProgram(4);assert.equal(h.workers.length,0);
 c.$('rotate-z').value=90;c.applyRotation();assert.equal(c.rotationPending,false);assert.deepEqual(plain(c.appliedRotation),[0,0,90]);assert.equal(c.entries.every(e=>e.result===null),true);assert.deepEqual(plain(c.entries.map(e=>[e.id,e.name,e.selected])),[[4,'Desbaste',true],[7,'Acabamento',false]]);
 assert.equal(c.$('viewport-stl-dimensions').textContent,'10.00 × 12.00 × 4.00','applied orientation updates persistent STL dimensions');
 assert.equal(c.$('viewport-stock-dimensions').textContent,'12.00 × 16.00 × 4.00');
 assert.equal(c.entries[1].parameters.areaMode,'cavity','an unconfirmed cavity never falls back to the whole stock');assert.equal(c.entries[1].needsAreaReview,true,'a chain absent from the actual rotated geometry requires review');
 await c.recalculateProgram(7);assert.equal(h.workers.length,0,'an individual recalc cannot bypass geometry review');
}

console.log('PASS: shared setup propagation, editable controls, preserved drafts, targeted/batch recalculation, progress and stale-worker protection.');
console.log('PASS: STL import, stock, origin and orientation do not create operation drafts; existing unsaved work is preserved.');
