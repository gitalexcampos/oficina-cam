import {machineHolderResultMatches} from '../../../src/machines/machine-tool.js';
import {defaultMachineProfile,validateMachineProfile} from '../../../src/machines/machine-profile.js';
import {getPostProcessor} from '../../../src/postprocessors/post-processors.js';
import {planarWallWarning} from '../../../src/cam/2d/planar-wall-warning.js';
import {translateText,selectedOperationsLabel} from '../../../src/i18n/i18n.js';
import {flatFinishIcon} from '../../../src/ui/workspace.js';
import {reportMillimeters} from '../../../src/ui/unit-display.js';
import assert from 'node:assert/strict';
import {validateFixtures} from '../../../src/safety/fixtures.js';
import fs from 'node:fs';
import vm from 'node:vm';
import * as machiningTime from '../../../src/cam/time-estimate.js';
import {normalize,rotateModel,generate,validate} from '../../../src/cam/engine.js';
import {selectedCavities} from '../../../src/cam/3d/cavity.js';
import {isSpecialMill,isMillCompatible,cutterLabel,cutterProfile,validateTaper,validateDovetail,isSlotTool,isUndercutTool,validateSlotTool} from '../../../src/tools/cutter.js';
import {syncCuttingParameters} from '../../../src/tools/feed-per-tooth.js';
import {savePreset,presetProposal,presetReferenceCutter,serializePresetLibrary,parsePresetLibrary} from '../../../src/tools/preset-library.js';
import * as program from '../../../src/postprocessors/program.js';
import {updateSetupParameters} from '../../../src/projects/setup-update.js';
import {serializeProject,parseProject} from '../../../src/projects/project.js';
import {validateLibraryTool,serializeToolLibrary,readToolLibrary,TOOL_LIBRARY_KEY} from '../../../src/tools/tool-library.js';

// Exercise the app's actual library application and project/operation lifecycle.
// Tool parameters are operation snapshots, not references into either library.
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
const original=normalize([[0,0,0,12,0,3,12,10,3],[0,0,0,12,10,3,0,10,0]]);
const base={operation:'parallel',pathControl:'continuous',tool:'ball',diameter:4,flute:15,flutes:2,taperAngle:4.18,step:.5,resolution:1,feed:800,plunge:150,rpm:12000,safe:12,depth:2,allowance:.2,marginX:0,marginY:0,top:0,bottomMargin:0,direction:'x',meshMode:'fixed',meshTolerance:.1,originAxis:'x+',originRef:'stock',originPoint:4,originZ:'stock-top',originX:0,originY:0,originZValue:0,limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'model-bottom',limitBottomOffset:0,areaMode:'stock',areaFaces:[],faceZ:0,faceExtension:1,facePattern:'zigzag',contourHeight:'surface',adaptiveLoad:1.6,adaptiveFineStep:1,adaptiveHelixDiameter:2,adaptiveRampAngle:3};
const savedResult=generate(original,base);
const libraryTool={id:'library-replacement',name:'Esférica nova',toolNumber:1,tool:'ball',diameter:2,flute:12,taperAngle:4.18,feed:1234,plunge:222,rpm:18000,notes:'Dados locais'};
const view={yaw:-.65,pitch:.8,zoom:1,panX:0,panY:0,showPath:true,showLimits:true,simulationQuality:'detail',simulationView:'stock',simulationSpeed:50,lighting:'studio',lightAngle:315,contrast:60,showTool:true};
function element(){return {
 get value(){return this._value??'';},set value(value){this._value=String(value);},
 disabled:false,hidden:false,textContent:'',checked:false,children:[],attributes:{},dataset:{},style:{},listeners:{},
 addEventListener(type,handler){this.listeners[type]=handler;},dispatch(type){this.listeners[type]?.({target:this});},
 classList:{toggle(){},add(){},remove(){}},setAttribute(name,value){this.attributes[name]=String(value);},getAttribute(name){return this.attributes[name];},removeAttribute(name){delete this.attributes[name];},
 replaceChildren(...children){this.children=children;},append(...children){this.children.push(...children);},prepend(...children){this.children.unshift(...children);},click(){if(!this.disabled)this.onclick?.();},focus(){},scrollIntoView(){},
 parentElement:{classList:{toggle(){}}}
};}
function harness(){
 const nodes=new Map(),messages=[],calls=[],stored=new Map([[TOOL_LIBRARY_KEY,serializeToolLibrary([libraryTool])]]);
 const storage={getItem:key=>stored.get(key)??null,setItem(key,value){stored.set(key,value);}};
 const c={slotToolUI:null,isSpecialMill,isMillCompatible,isSlotTool,isUndercutTool,validateDovetail,validateSlotTool,fixtureManager:null,validateFixtures,entries:[],editingId:null,editingDirty:false,draftPending:false,selectedOperationId:null,nextOperationId:3,result:null,worker:null,cavityWorker:null,
  projectSource:null,linkedSTLHandle:null,projectDirty:false,projectRestoring:false,projectIOBusy:false,projectRecovery:null,projectIOVersion:0,recalculationRun:null,recalculationProgress:null,
  projectDefaultParameters:structuredClone(base),projectDefaultView:structuredClone(view),originalModel:structuredClone(original),model:structuredClone(original),appliedRotation:[0,0,0],rotationPending:false,draftNeedsAreaReview:false,version:0,calculationTimer:0,
  selectedFaces:new Set(),cavitySelections:[],pickingArea:false,pickingZero:false,simulationOutlines:new WeakMap(),operation:'parallel',yaw:0,pitch:.8,roll:0,zoom:1,panX:0,panY:0,sim:null,simulationPanelOpen:false,
  rotationIds:['rotate-x','rotate-y','rotate-z'],setupIds:['originAxis','flip-origin-axes','marginX','marginY','top','bottomMargin','originRef','originPoint','originZ','originX','originY','originZValue'],
  ids:vm.runInNewContext(source.match(/,ids=(\[[^\n]*?\]);let model=/)[1]),
  ...machiningTime,structuredClone,Math,Number,Array,Object,Set,Map,WeakMap,Error,Promise,JSON,console,validate,rotateModel,selectedCavities,cutterLabel,cutterProfile,validateTaper,syncCuttingParameters,updateSetupParameters,validateLibraryTool,readToolLibrary,...program,
  window:{localStorage:storage},
  $(id){if(['project-tool-select','project-tool-use','project-tool-summary'].includes(id))return null;if(!nodes.has(id))nodes.set(id,Object.assign(element(),{id}));return nodes.get(id);},
  document:{createElement:element,querySelectorAll:()=>[],querySelector(){return {click(){},classList:{toggle(){}}};}},
  status(message,kind='info'){messages.push({message,kind});c.$('status').textContent=message;},clearTimeout(){},setTimeout(){return 1;},
  markProjectChanged(){if(!c.projectRestoring)c.projectDirty=true;},
  camWorkspace:{open(...args){calls.push(['open',...args]);},close(){},sync(){}},
  clearSimulation(){c.sim=null;},prepareSimulation(){},showProgram(){},
  updateRotationUI(){},updateMeshUI(){},setupChanged(){},updateOriginPreview(){},updateLimitsPreview(){},updateFacePreview(){},updateAreaUI(){},draw(){},cancelCavityDetection(){},setZeroPicking(){},
 };
 for(const [key,value] of Object.entries(base))if(c.ids.includes(key))c.$(key).value=value;
 c.$('smoothingTolerance').value='0.01'; // Match the optional field's HTML default.
 for(const key of ['shankDiameter'])c.$(key).value=''; // Optional assembly geometry starts unknown.
 for(const id of c.rotationIds)c.$(id).value=0;
 c.$('operation-name').value='Acabamento';c.$('tool-number').value=1;c.$('cavity-height-mode').value='auto';c.$('cavity-height').value=0;c.$('project-name').value='Projeto de teste';c.$('filename').textContent='teste.stl';
 c.$('operation-library-select').options=[{value:''},...readToolLibrary(storage).map(tool=>({value:tool.id}))];
 for(const [key,id] of Object.entries({simulationQuality:'sim-quality',simulationView:'sim-view',simulationSpeed:'sim-speed',lighting:'sim-lighting',lightAngle:'sim-light-angle',contrast:'sim-contrast'}))c.$(id).value=view[key];
 Object.assign(c,{reportMillimeters,machineHolderResultMatches,planarWallWarning,translateText,selectedOperationsLabel,flatFinishIcon,defaultMachineProfile,validateMachineProfile,selectedMachine:defaultMachineProfile(),machineLibraryUI:null,selectedPostProcessor:'mach3',getPostProcessor,renderPostProcessorUI(){}});vm.createContext(c);vm.runInContext(appFunction('setProjectPostProcessor'),c);
 const names=['allowsSpecialMill','rotationInputs','readParameters','captureProjectParameters','captureProjectDraft','captureSharedSetup','projectToolKey','collectProjectTools','captureProjectState','applyLibraryTool','updateToolNumberWarning','invalidate','cancelProgramRecalculation','selectedEntries','operationParameters','programReady','checkOperationMetadata','operationOptimizationText','renderProgram','applyParameterInputs','editOperation','saveOperation','resetDraft','exportTarget','projectMessage','updateProjectUI','updateRecalculationProgress','applyProjectState','updateModelLabels'];
 vm.runInContext([...names,'currentModelName','setModelNameLabels','updateToolUI','applyMaterialPreset'].map(appFunction).join('\n'),c);
 const inputHandlers=source.split('\n').filter(line=>line.startsWith('for(const id of ids)')||line.startsWith("$('feedPerTooth').addEventListener")||line.startsWith("$('cuttingSpeed').addEventListener"));assert.equal(inputHandlers.length,3);vm.runInContext(inputHandlers.join('\n'),c);c.updateToolUI();
 const toolNumberHandler=source.split('\n').find(line=>line.startsWith("for(const id of ['operation-name','tool-number'])"));assert.ok(toolNumberHandler);vm.runInContext(toolNumberHandler,c);
 return {c,nodes,messages,calls,storage};
}
function populate(c){
 c.entries=[
  {id:1,name:'Acabamento primeiro',toolNumber:1,selected:true,parameters:structuredClone(base),result:savedResult},
  {id:2,name:'Acabamento segundo',toolNumber:1,selected:false,parameters:{...structuredClone(base),feed:900,direction:'y'},result:generate(original,{...base,feed:900,direction:'y'})}
 ];
}

// Opening a portable project restores each tool verbatim even when the local
// library has a different tool with the same number. An old tool pool does not
// override the operation or survive into the new project's tool snapshots.
{
 const h=harness(),c=h.c;populate(c);const beforeLibrary=h.storage.getItem(TOOL_LIBRARY_KEY);
 c.entries[0].parameters.libraryToolId='missing-project-cutter';
 const state={name:'Projeto salvo',modelName:'teste.stl',originalModel:original,rotation:[0,0,0],setup:c.captureSharedSetup(),draft:{parameters:{...structuredClone(base),libraryToolId:'missing-project-cutter'},name:'',toolNumber:1,editingId:null,editingDirty:false,pending:false},operations:plain(c.entries),tools:[{...libraryTool,id:'legacy-unused',toolNumber:99}],view};
 const restored=parseProject(serializeProject(plain(state)));c.applyProjectState(restored);
 assert.equal(c.entries[0].result,null);assert.equal(c.entries[0].parameters.diameter,4);assert.equal(c.entries[1].parameters.feed,900);
 c.$('operation-library-select').value=libraryTool.id;c.$('operation-library-use').disabled=false;
 c.editOperation(1);assert.equal(c.$('diameter').value,'4');assert.equal(c.$('flute').value,'15');assert.equal(c.$('feed').value,'800');assert.equal(c.$('tool-number').value,'1');
 assert.equal(c.$('operation-library-select').value,'','opening an operation clears a previous library choice');assert.equal(c.$('operation-library-use').disabled,true);
 assert.equal(c.$('libraryToolId').value,'missing-project-cutter','a missing local registration must not be substituted with the same-number library tool');
 assert.equal(h.storage.getItem(TOOL_LIBRARY_KEY),beforeLibrary,'project opening/editing does not change the library');
 const captured=c.captureProjectState();assert.equal(captured.tools.some(tool=>tool.toolNumber===99),false,'unused legacy tool pool does not become a second library');
 assert.equal(captured.tools.every(tool=>tool.diameter===4),true,'saved tool snapshots come from operations rather than same-number library entries');
 const reopened=parseProject(serializeProject(plain(captured)));assert.equal(reopened.operations[0].parameters.diameter,4);assert.equal(reopened.operations[1].parameters.feed,900);
}

// Editing restores a registered cutter in the picker without reapplying its
// library geometry/rates over operation-specific changes or material presets.
{
 const h=harness(),c=h.c;populate(c);c.entries[0].parameters.libraryToolId=libraryTool.id;
 const snapshot=plain(c.entries[0].parameters),libraryBefore=h.storage.getItem(TOOL_LIBRARY_KEY);
 c.editOperation(1);
 assert.equal(c.$('operation-library-select').value,libraryTool.id);assert.equal(c.$('operation-library-use').disabled,false);
 for(const key of ['diameter','flute','feed','plunge','rpm'])assert.equal(c.$(key).value,String(snapshot[key]),key+' remains from the operation');
 assert.deepEqual(plain(c.entries[0].parameters),snapshot);assert.equal(h.storage.getItem(TOOL_LIBRARY_KEY),libraryBefore);
 const state=parseProject(serializeProject(plain(c.captureProjectState())));c.applyProjectState(state);
 assert.equal(c.$('operation-library-select').value,libraryTool.id,'reopening the project keeps its existing library link visible');
 assert.equal(c.$('feed').value,String(snapshot.feed));
 c.$('operation-library-select').options=[{value:''}];c.editOperation(1);
 assert.equal(c.$('operation-library-select').value,'');assert.equal(c.$('operation-library-use').disabled,true);
 assert.equal(c.$('feed').value,String(snapshot.feed),'a deleted registration leaves the project tool usable');
}

// Applying a same-number library tool is allowed and warns about the other
// saved operation. Until explicitly saved, even the edited entry is unchanged.
{
 const h=harness(),c=h.c;populate(c);c.editOperation(1);const before=plain(c.entries),otherResult=c.entries[1].result,libraryBefore=h.storage.getItem(TOOL_LIBRARY_KEY);
 assert.doesNotThrow(()=>c.applyLibraryTool(structuredClone(libraryTool)));
 for(const key of ['tool','diameter','taperAngle','flute','feed','plunge','rpm'])assert.equal(c.$(key).value,String(libraryTool[key]),'applied '+key);
 assert.equal(c.result,null);assert.equal(c.editingDirty,true);assert.equal(c.$('tool-number').value,'1');assert.deepEqual(plain(c.entries),before);assert.equal(c.entries[1].result,otherResult);
 assert.equal(c.$('tool-number-warning').hidden,false);assert.match(c.$('tool-number-warning').textContent,/T1/);assert.match(c.$('tool-number-warning').textContent,/Acabamento segundo/);assert.equal(h.messages.at(-1).kind==='error',false);
 assert.equal(h.storage.getItem(TOOL_LIBRARY_KEY),libraryBefore);assert.equal(c.saveOperation(),false,'replacement still requires a new toolpath before ordinary save');
 const freshResult=generate(original,c.readParameters());c.result=freshResult;assert.equal(c.saveOperation(),true,'same-number distinct geometry does not block saving');
 assert.equal(c.entries.length,2);assert.equal(c.entries[0].id,1);assert.equal(c.entries[0].parameters.diameter,2);assert.equal(c.entries[0].parameters.feed,1234);assert.equal(c.entries[0].result.paths.length,freshResult.paths.length);
 assert.deepEqual(plain(c.entries[1]),before[1]);assert.equal(c.entries[1].selected,false);assert.equal(c.entries[1].result,otherResult);
 assert.doesNotThrow(()=>c.checkOperationMetadata(c.entries));assert.equal(program.createProgram(c.entries).toolChanges,1,'same-number distinct tools still need manual replacement');
 c.editOperation(1);assert.equal(c.$('diameter').value,'2');assert.equal(c.$('feed').value,'1234','subsequent editing uses the replacement snapshot');
 c.editingDirty=false;c.editOperation(2);assert.equal(c.$('diameter').value,'4');assert.equal(c.$('feed').value,'900','the other operation keeps its own tool and feeds');
}

// Repeated numbers are an informational warning even with identical geometry;
// the current saved operation does not warn about itself, and changing T clears
// the warning through the real metadata input handler.
{
 const h=harness(),c=h.c;populate(c);c.editOperation(1);c.updateToolNumberWarning();assert.equal(c.$('tool-number-warning').hidden,false);assert.match(c.$('tool-number-warning').textContent,/Acabamento segundo/);
 c.$('tool-number').value=9;c.$('tool-number').dispatch('input');assert.equal(c.$('tool-number-warning').hidden,true);assert.equal(c.editingDirty,true);assert.equal(c.entries[0].toolNumber,1);
 c.$('tool-number').value=1;c.entries=c.entries.slice(0,1);c.updateToolNumberWarning();assert.equal(c.$('tool-number-warning').hidden,true,'an operation does not conflict with its own number');
}

// Tool substitution does not silently change the machining strategy, step,
// heights, regions or other operations. Strategy restrictions still apply.
{
 const h=harness(),c=h.c;populate(c);c.editOperation(1);const before=c.readParameters();
 const tapered={...libraryTool,toolNumber:1,tool:'tapered-ball',diameter:1,taperAngle:4.18,flute:20};c.applyLibraryTool(tapered);
 assert.equal(c.$('tool').value,'tapered-ball');assert.equal(c.$('diameter').value,'1');assert.equal(c.$('taperAngle').value,'4.18');assert.equal(c.$('flute').value,'20');
 for(const key of ['operation','step','depth','safe','allowance','areaMode','limitTopRef','limitBottomRef'])assert.equal(c.readParameters()[key],before[key],key+' stays operation-specific');
 c.operation='face';const untouched=plain(c.readParameters()),entries=plain(c.entries);assert.throws(()=>c.applyLibraryTool(libraryTool),/topo reto/);assert.deepEqual(plain(c.readParameters()),untouched);assert.deepEqual(plain(c.entries),entries);
}
assert.doesNotMatch(fs.readFileSync('src/ui/workspace.js','utf8'),/Fresas deste projeto|id="project-tool-(?:select|use|summary)"/,'obsolete project tool picker is removed from the workspace');
// New profiles must work through the real operation form. Switching back
// must remove measurements belonging to the previous cutter from the snapshot.
{
 const h=harness(),c=h.c;populate(c);c.editOperation(1);
 c.document.body={classList:{contains:()=>false}};
 const bull={...libraryTool,tool:'bull',diameter:6,cornerRadius:.75};
 const taper={...libraryTool,tool:'tapered-flat',diameter:3,taperAngle:6};
 const face={...libraryTool,tool:'face-mill',diameter:32,flutes:4,flute:2,bodyDiameter:35,bodyLength:14,leadAngle:45,reach:28,shankDiameter:12};
 const barrel={...libraryTool,tool:'barrel',diameter:10,tipDiameter:4,barrelRadius:50,cornerRadius:2,flute:21,flutes:4,shankDiameter:10};
 c.$('parallelMultiLayer').checked=true;
 c.$('zPrecleared').checked=true;
 c.applyLibraryTool(barrel);
 for(const key of ['barrelRadius','cornerRadius','tipDiameter','diameter'])assert.equal(c.readParameters()[key],barrel[key]);
 assert.equal(c.$('parallelMultiLayer').checked,false);
 assert.equal(c.$('parallel-multilayer-field').hidden,true);
 assert.equal(c.$('zPrecleared').checked,false);
 assert.equal(c.$('barrel-peak').textContent,'11.747');
 c.applyLibraryTool(bull);
 assert.equal('barrelRadius' in c.readParameters(),false);
 assert.equal(c.$('parallel-multilayer-field').hidden,false);
 assert.equal(c.readParameters().cornerRadius,.75);
 assert.equal(c.$('cornerRadius-field').hidden,false);
 assert.equal(c.$('bodyLength-field').hidden,true);
 c.applyLibraryTool(taper);
 assert.equal(c.readParameters().taperAngle,6);
 assert.equal('cornerRadius' in c.readParameters(),false);
 assert.equal(c.$('taper-field').hidden,false);
 const before=plain(c.readParameters());
 assert.throws(()=>c.applyLibraryTool(face),/incompatível/);
 assert.deepEqual(plain(c.readParameters()),before);
 c.operation='face';c.applyLibraryTool(face);
 for(const key of ['bodyDiameter','bodyLength','leadAngle','flutes'])assert.equal(c.readParameters()[key],face[key]);
 assert.equal(c.$('flutes-label').textContent,'Número de pastilhas');
 assert.equal(c.$('bodyLength-field').hidden,false);
 c.operation='adaptive3d';c.$('adaptiveStrategy').value='auto';
 assert.throws(()=>c.applyLibraryTool(bull),/incompatível/);
 c.$('adaptiveStrategy').value='contour';c.applyLibraryTool(bull);
 assert.equal('bodyLength' in c.readParameters(),false);
 assert.equal(c.$('flutes-label').textContent,'Número de cortes');
 c.camWorkspace.currentWorkbench=()=>'continuous';
 assert.throws(()=>c.applyLibraryTool(taper),/incompatível/);
}
// The cutter owns its shank and stickout; the machine owns the holder.
// Applying legacy library records cannot replace the setup holder or create
// obsolete editable holder fields in the operation snapshot.
{
 const h=harness(),c=h.c;populate(c);c.editOperation(1);const other=plain(c.entries[1]);
 c.selectedMachine={...defaultMachineProfile(),holderDiameter:25,holderLength:40};
 c.applyLibraryTool({...libraryTool,shankDiameter:4,holderDiameter:20,holderLength:30});
 assert.equal(c.captureProjectParameters().shankDiameter,4);
 for(const key of ['holderDiameter','holderLength'])assert.equal(Object.hasOwn(c.captureProjectParameters(),key),false);
 assert.equal(c.selectedMachine.holderDiameter,25);assert.equal(c.selectedMachine.holderLength,40);
 assert.equal(c.saveOperation({allowPending:true}),true);assert.deepEqual(plain(c.entries[1]),other);
 const reopened=parseProject(serializeProject(plain(c.captureProjectState())));
 assert.equal(reopened.machine.holderDiameter,25);assert.equal(reopened.machine.holderLength,40);
 assert.equal(reopened.operations[0].parameters.holderDiameter,undefined);
 assert.ok(reopened.tools.some(t=>t.shankDiameter===4));
 c.editOperation(1);assert.equal(c.$('shankDiameter').value,'4');c.editingDirty=false;c.editOperation(2);
 assert.equal(c.$('shankDiameter').value,'','legacy operation keeps shank geometry unknown');
 c.applyLibraryTool({...libraryTool,shankDiameter:4,holderDiameter:20});c.applyLibraryTool(libraryTool);
 assert.equal(c.$('shankDiameter').value,'','applying an unmeasured library tool clears prior shank measurements');
 assert.equal(c.selectedMachine.holderDiameter,25,'a cutter substitution cannot change the machine holder');
 const html=fs.readFileSync('src/index.html','utf8');
 assert.doesNotMatch(html,/<input[^>]+id="holder(?:Diameter|Length)"/);
}

{
 const h=harness(),c=h.c;populate(c);c.editOperation(1);c.$('operation-library-message').textContent='Erro anterior';c.$('operation-library-message').hidden=false;c.applyLibraryTool({...libraryTool,reach:30});assert.equal(c.$('operation-library-message').hidden,true);assert.equal(c.$('operation-library-message').textContent,'');assert.equal(c.$('reach').value,'30');assert.equal(c.captureProjectParameters().reach,30);
 assert.equal(c.saveOperation({allowPending:true}),true);assert.equal(c.entries[0].parameters.reach,30);assert.equal(c.entries[1].parameters.reach,undefined);
 const reopened=parseProject(serializeProject(plain(c.captureProjectState())));assert.equal(reopened.operations[0].parameters.reach,30);assert.ok(reopened.tools.some(t=>t.reach===30));
 c.editOperation(1);assert.equal(c.$('reach').value,'30');c.editingDirty=false;c.editOperation(2);assert.equal(c.$('reach').value,'','a legacy operation cannot inherit another mounting');
 c.applyLibraryTool({...libraryTool,reach:40});c.applyLibraryTool(libraryTool);assert.equal(c.$('reach').value,'','applying a legacy library tool clears a previously measured reach');
 c.operation='adaptive3d';const before=c.captureProjectParameters(),openCalls=h.calls.length;assert.throws(()=>c.applyLibraryTool(libraryTool),/topo reto/);assert.deepEqual(c.captureProjectParameters(),before);assert.equal(h.calls.length,openCalls,'an incompatible tool cannot navigate away or alter the draft');
}
// Cutter edge counts follow the applied operation tool across edit/save/open.
// Updating one operation must not overwrite another operation or the library.
{
 const h=harness(),c=h.c;populate(c);c.editOperation(1);const beforeLibrary=h.storage.getItem(TOOL_LIBRARY_KEY),other=plain(c.entries[1]);
 c.applyLibraryTool({...libraryTool,flutes:3});assert.equal(c.$('flutes').value,'3');assert.equal(c.readParameters().flutes,3);
 assert.equal(c.saveOperation({allowPending:true}),true);assert.equal(c.entries[0].parameters.flutes,3);assert.deepEqual(plain(c.entries[1]),other);assert.equal(h.storage.getItem(TOOL_LIBRARY_KEY),beforeLibrary);
 const reopened=parseProject(serializeProject(plain(c.captureProjectState())));assert.deepEqual(reopened.operations.map(entry=>entry.parameters.flutes),[3,2]);assert.ok(reopened.tools.some(tool=>tool.flutes===3));
 c.editOperation(1);assert.equal(c.$('flutes').value,'3');c.editingDirty=false;c.editOperation(2);assert.equal(c.$('flutes').value,'2');
 c.applyLibraryTool({...libraryTool,flutes:1});assert.equal(c.captureProjectParameters().flutes,1);c.applyLibraryTool(libraryTool);assert.equal(c.$('flutes').value,'2','legacy library cutters cannot inherit the preceding edge count');
 for(const flutes of [0,13,1.5,null,'3']){const before=plain(c.captureProjectParameters());assert.throws(()=>c.applyLibraryTool({...libraryTool,flutes}),/Número de cortes/);assert.deepEqual(plain(c.captureProjectParameters()),before);}
}
// A temporarily blank draft remains portable, without inventing a two-edge
// tool snapshot in the legacy project tools pool.
{
 const {c}=harness();c.$('flutes').value='';const state=c.captureProjectState();
 assert.equal(state.draft.parameters.flutes,null);assert.equal(state.tools.length,0);
 const reopened=parseProject(serializeProject(plain(state)));assert.equal(reopened.draft.parameters.flutes,null);assert.equal(reopened.tools.length,0);
}
// The actual input handlers couple chip load to feed without changing saved
// entries or library records until the current operation is explicitly saved.
{
 const h=harness(),c=h.c;populate(c);c.editOperation(1);const other=plain(c.entries[1]),library=h.storage.getItem(TOOL_LIBRARY_KEY);
 const input=(id,value)=>{c.$(id).value=value;c.$(id).dispatch('input');};
 assert.ok(Math.abs(Number(c.$('feedPerTooth').value)-800/(12000*2))<1e-12);
 input('feedPerTooth','0.05');assert.equal(c.$('feed').value,'1200');assert.equal(c.$('rpm').value,'12000');assert.equal(c.$('flutes').value,'2');
 input('rpm','15000');assert.equal(c.$('feed').value,'1500');assert.equal(c.$('feedPerTooth').value,'0.05');
 input('flutes','3');assert.equal(c.$('feed').value,'2250');assert.equal(c.$('feedPerTooth').value,'0.05');
 input('feed','1800');assert.equal(c.$('feedPerTooth').value,'0.04');
 input('rpm','12000');assert.equal(c.$('feed').value,'1440');assert.equal(c.$('feedPerTooth').value,'0.04');
 input('flutes','2');assert.equal(c.$('feed').value,'960');
 assert.equal(c.editingDirty,true);assert.equal(c.result,null);assert.deepEqual(plain(c.entries[1]),other);assert.equal(h.storage.getItem(TOOL_LIBRARY_KEY),library);
 // A preset supplies a new feed/RPM pair; its values must not be recomputed
 // using the chip load of the preceding manual edit.
 c.applyMaterialPreset({feed:1800,rpm:18000,plunge:333,step:.1});assert.equal(c.$('feed').value,'1800');assert.equal(c.$('feedPerTooth').value,'0.05');
 input('feedPerTooth','0');assert.equal(c.$('feedPerTooth').value,'0');assert.equal(c.$('feed').value,'');assert.equal(c.saveOperation({allowPending:true}),false,'invalid chip load cannot save a stale cutting feed');
 input('feedPerTooth','0.05');assert.equal(c.$('feed').value,'1800');
 for(const [id,invalid,valid] of [['rpm','0','18000'],['flutes','1.5','2']]){input(id,invalid);assert.equal(c.$('feed').value,'');assert.equal(c.$('feedPerTooth').value,'0.05');input(id,valid);assert.equal(c.$('feed').value,'1800');}
 assert.equal(c.saveOperation({allowPending:true}),true);assert.equal(c.entries[0].parameters.feed,1800);assert.equal(Object.hasOwn(c.entries[0].parameters,'feedPerTooth'),false,'project schema keeps the authoritative feed/RPM/cutting-edge data');
 const reopened=parseProject(serializeProject(plain(c.captureProjectState())));c.applyProjectState(reopened);c.editOperation(1);assert.equal(c.$('feed').value,'1800');assert.equal(c.$('feedPerTooth').value,'0.05');assert.deepEqual(plain(c.entries[1].parameters),{...other.parameters,meshMode:'adaptive'});
}
// Vc is a derived reference, but editing it updates the operation's actual
// RPM/feed. Loading a preset or project must not reuse a preceding Vc value.
{
 const h=harness(),c=h.c;populate(c);c.editOperation(1);
 const other=plain(c.entries[1]),library=h.storage.getItem(TOOL_LIBRARY_KEY);
 const input=(id,value)=>{c.$(id).value=value;c.$(id).dispatch('input');};
 const close=(actual,expected)=>assert.ok(Math.abs(Number(actual)-expected)<=Math.max(1e-8,Math.abs(expected)*1e-10),`${actual} ≈ ${expected}`);
 close(c.$('cuttingSpeed').value,Math.PI*4*12000/1000);
 input('feedPerTooth','0.05');input('cuttingSpeed','240');
 assert.equal(c.$('cuttingSpeed').value,'240','the source text is not rewritten');
 const rotation=240000/(Math.PI*4);close(c.$('rpm').value,rotation);close(c.$('feed').value,rotation*.1);assert.equal(c.$('feedPerTooth').value,'0.05');
 input('rpm','15000');close(c.$('cuttingSpeed').value,Math.PI*4*15);assert.equal(c.$('feed').value,'1500');
 input('diameter','6');close(c.$('cuttingSpeed').value,Math.PI*6*15);assert.equal(c.$('rpm').value,'15000');assert.equal(c.$('feed').value,'1500');assert.equal(c.$('feedPerTooth').value,'0.05');
 input('flutes','3');assert.equal(c.$('feed').value,'2250');close(c.$('cuttingSpeed').value,Math.PI*6*15);
 input('feed','1800');assert.equal(c.$('feedPerTooth').value,'0.04');close(c.$('cuttingSpeed').value,Math.PI*6*15);
 assert.equal(c.editingDirty,true);assert.equal(c.result,null);assert.deepEqual(plain(c.entries[1]),other);assert.equal(h.storage.getItem(TOOL_LIBRARY_KEY),library);
 for(const invalid of ['',0,-10,'Infinity']){input('cuttingSpeed',invalid);assert.equal(c.$('rpm').value,'');assert.equal(c.$('feed').value,'');assert.equal(c.$('feedPerTooth').value,'0.04');assert.equal(c.saveOperation({allowPending:true}),false);}
 input('cuttingSpeed','200');close(c.$('rpm').value,200000/(Math.PI*6));close(c.$('feed').value,200000/(Math.PI*6)*3*.04);
 // Replacing the operation tool and applying material rates retain their
 // authoritative values and derive both references from those values.
 c.applyLibraryTool(libraryTool);assert.equal(c.$('rpm').value,'18000');assert.equal(c.$('feed').value,'1234');close(c.$('cuttingSpeed').value,Math.PI*2*18);
 c.applyMaterialPreset({feed:1800,rpm:15000,plunge:300,step:.5});assert.equal(c.$('feed').value,'1800');assert.equal(c.$('rpm').value,'15000');close(c.$('cuttingSpeed').value,Math.PI*2*15);assert.equal(c.$('feedPerTooth').value,'0.06');
 input('cuttingSpeed','120');const expected=c.readParameters();close(expected.rpm,120000/(Math.PI*2));close(expected.feed,expected.rpm*2*.06);
 assert.equal(c.saveOperation({allowPending:true}),true);assert.equal(Object.hasOwn(c.entries[0].parameters,'cuttingSpeed'),false);
 const reopened=parseProject(serializeProject(plain(c.captureProjectState())));c.applyProjectState(reopened);c.editOperation(1);
 assert.equal(c.readParameters().rpm,expected.rpm);assert.equal(c.readParameters().feed,expected.feed);close(c.$('cuttingSpeed').value,120);close(c.$('feedPerTooth').value,.06);
 assert.deepEqual(plain(c.entries[1].parameters),{...other.parameters,meshMode:'adaptive'});
}
// Saved preset references must replace the current operation's fz and Vc,
// including when its previous values differ and the preset uses fractional RPM.
{
 const h=harness(),c=h.c;populate(c);c.editOperation(1);c.applyLibraryTool(libraryTool);
 const other=plain(c.entries[1]),library=h.storage.getItem(TOOL_LIBRARY_KEY);
 const cutter=presetReferenceCutter({...libraryTool,flutes:2});
 const fields=Object.fromEntries(Object.entries({feed:1800,rpm:15000,flutes:2,diameter:2,tooth:'',vc:''}).map(([key,value])=>[key,{value:String(value)}]));
 syncCuttingParameters(fields);fields.tooth.value='0.04';syncCuttingParameters(fields,'tooth');fields.vc.value='120';syncCuttingParameters(fields,'vc');
 const baseline={stepPercent:25,depthPercent:150,feed:1000,plunge:150,rpm:15000};
 const profiles=Object.fromEntries(['face','rough','adaptive3d','contours2d','profile2d','parallel'].map(op=>[op,{...baseline}]));
 profiles.parallel={...baseline,stepPercent:10,feed:Number(fields.feed.value),rpm:Number(fields.rpm.value)};
 const saved=savePreset(h.storage,{toolId:libraryTool.id,name:'Preset com fz e Vc',material:'custom-cutting-references',...baseline,referenceCutter:cutter,operations:profiles});
 const [reopened]=parsePresetLibrary(serializePresetLibrary([saved]));
 c.$('feedPerTooth').value='0.025';c.$('feedPerTooth').dispatch('input');c.$('cuttingSpeed').value='90';c.$('cuttingSpeed').dispatch('input');
 const proposal=presetProposal(reopened,plain(c.readParameters()),{tools:readToolLibrary(h.storage)});assert.equal(proposal.blocked,undefined);c.applyMaterialPreset(proposal.changes);
 assert.equal(c.$('rpm').value,fields.rpm.value);assert.equal(c.$('feed').value,fields.feed.value);
 assert.ok(Math.abs(Number(c.$('feedPerTooth').value)-.04)<1e-10);assert.ok(Math.abs(Number(c.$('cuttingSpeed').value)-120)<1e-8);
 assert.equal(c.editingDirty,true);assert.equal(c.result,null);assert.deepEqual(plain(c.entries[1]),other);assert.equal(h.storage.getItem(TOOL_LIBRARY_KEY),library);
 assert.equal(c.saveOperation({allowPending:true}),true);const project=parseProject(serializeProject(plain(c.captureProjectState())));c.applyProjectState(project);c.editOperation(1);
 assert.ok(Math.abs(Number(c.$('feedPerTooth').value)-.04)<1e-10);assert.ok(Math.abs(Number(c.$('cuttingSpeed').value)-120)<1e-8);
}
console.log('Operation tools: portable per-operation snapshots, nonblocking same-number replacement, isolated edits, cutting-edge counts, warning lifecycle and no project tool picker OK.');
