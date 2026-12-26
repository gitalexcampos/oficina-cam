import {paintPathSegments} from '../../../src/ui/path-renderer.js';
import {syncDovetailSection} from '../../../src/simulation/simulation-tool-view.js';
import {machineHolderResultMatches} from '../../../src/machines/machine-tool.js';
import {defaultMachineProfile,validateMachineProfile} from '../../../src/machines/machine-profile.js';
import {planarWallWarning} from '../../../src/cam/2d/planar-wall-warning.js';
import {translateText,selectedOperationsLabel} from '../../../src/i18n/i18n.js';
import {updateSimulationAlert} from '../../../src/safety/simulation-alerts.js';
import {monitorSimulation} from '../../../src/safety/simulation-safety.js';
import {flatFinishIcon} from '../../../src/ui/workspace.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as planarContext from '../../../src/postprocessors/program.js';
import * as machiningTime from '../../../src/cam/time-estimate.js';
import {generate,normalize} from '../../../src/cam/engine.js';
import {createProgram,programGcodeLines,snapshotOperationResult,operationNames,requiresToolChange,toolSignature} from '../../../src/postprocessors/program.js';
import {cutterProfile,cutterLabel} from '../../../src/tools/cutter.js';
import {selectedCavities} from '../../../src/cam/3d/cavity.js';
import {updateSetupParameters} from '../../../src/projects/setup-update.js';

// Run the application's actual selection and drawing functions. Only the DOM,
// Canvas and simulation scheduler are replaced; record which complete result
// reaches the path renderer rather than asserting implementation text.
const source=fs.readFileSync('src/app/app.js','utf8');
function appFunction(name){
 const match=new RegExp('(?:^|\\n)((?:async )?function '+name+'\\()').exec(source);
 assert.ok(match,'app function exists: '+name);
 const start=match.index+(source[match.index]==='\n'?1:0);
 for(let end=source.indexOf('\n',start);end>=0;end=source.indexOf('\n',end+1)){
  const candidate=source.slice(start,end);try{new vm.Script(candidate);return candidate;}catch{}
 }
 throw Error('Cannot isolate '+name);
}
const plain=value=>JSON.parse(JSON.stringify(value));
function element(tag='div'){
 return {tagName:tag.toUpperCase(),value:'0',checked:false,disabled:false,hidden:false,textContent:'',children:[],attributes:{},dataset:{},style:{},
 parentElement:{hidden:false,classList:{toggle(){}}},closest(){return this.parentElement;},
 classList:{toggle(){},add(){},remove(){}},setAttribute(name,value){this.attributes[name]=value;},getAttribute(name){return this.attributes[name];},
 replaceChildren(...children){this.children=children;},append(...children){this.children.push(...children);},prepend(...children){this.children.unshift(...children);},click(){if(!this.disabled)this.onclick?.();},focus(){},scrollIntoView(){}};
}
const model=normalize([[0,0,0,12,0,3,12,10,3],[0,0,0,12,10,3,0,10,0]]);
const base={operation:'parallel',pathControl:'continuous',tool:'ball',diameter:4,flute:15,taperAngle:4.18,step:2,resolution:1,feed:800,plunge:150,rpm:12000,safe:10,depth:1,allowance:.2,marginX:0,marginY:0,top:0,bottomMargin:0,direction:'x',meshMode:'fixed',meshTolerance:.1,areaMode:'stock',areaFaces:[]};
const first=generate(model,base),second=generate(model,{...base,direction:'y',step:2.5});
function harness(names){
 const nodes=new Map(),rendered=[],messages=[],prepared=[],scene={model:0,stock:0,clears:0};
 const context={syncDovetailSection,fixtureManager:null,updateSimulationAlert,monitorSimulation,
  projectSource:null,projectFileHandle:null,projectAutosaveEnabled:false,
  model,entries:[{id:1,name:'Passadas X',toolNumber:1,selected:true,parameters:structuredClone(first.p),result:first},{id:2,name:'Passadas Y',toolNumber:1,selected:true,parameters:structuredClone(second.p),result:second}],
  result:second,editingId:null,editingDirty:false,selectedOperationId:2,previewOperationId:null,simulationPanelOpen:false,simulationViewBefore:null,nextOperationId:3,
  toolReachUI:null,sim:null,simActive:false,simPlaying:false,simTarget:0,simFrame:0,simLast:0,simLastDraw:0,worker:null,cavityWorker:null,recalculationRun:null,
  projectDirty:false,projectRestoring:false,projectIOBusy:false,draftNeedsAreaReview:false,draftPending:false,rotationPending:false,version:0,calculationTimer:0,
  operation:'parallel',selectedFaces:new Set(),cadSelectedIds:[],cavitySelections:[],pickingArea:false,pickingZero:false,
  yaw:0,pitch:.6,roll:0,zoom:1,panX:0,panY:0,W:500,H:400,orientationCube:null,faceProjection:null,cameraFrame:null,
  pathDisplayCache:new WeakMap(),pathRenderer:null,paintPathSegments,
  projectDefaultParameters:{...base,faceZ:0,faceZRef:'stock-top',faceExtension:2,facePattern:'zigzag'},
  ids:vm.runInNewContext(source.match(/,ids=(\[[^\n]*?\]);let model=/)[1]),setupIds:[],
  ...planarContext,...machiningTime,structuredClone,Math,Number,Array,Object,Set,Map,WeakMap,Error,console,createProgram,snapshotOperationResult,operationNames,requiresToolChange,toolSignature,cutterProfile,cutterLabel,selectedCavities,updateSetupParameters,
  $(id){if(!nodes.has(id))nodes.set(id,element());return nodes.get(id);},
  document:{getElementById:id=>context.$(id),createElement:element,querySelectorAll:()=>[],querySelector(){return {click(){},classList:{toggle(){}}};}},
  ctx:new Proxy({measureText:()=>({width:0})},{get(target,key){return key in target?target[key]:()=>{};}}),
  modelRenderer:{draw:()=>{scene.model++;return true;}},stockRenderer:{clear(){scene.clears++;}},
  projectViewDirection:p=>p,currentLimits:()=>null,currentOrigin:()=>null,workAxes:origin=>origin.axes,workAxisAngle:()=>0,
  drawStock(){scene.stock++;},drawTool(){},drawLimits(){},updateZeroHandles(){},
  toolpathDisplay(target){rendered.push(target);return {segments:[],simplified:false};},
  status(message,kind){messages.push({message,kind});},
  markProjectChanged(){if(!context.projectRestoring)context.projectDirty=true;},
  cancelAnimationFrame(){},requestAnimationFrame:()=>1,clearTimeout(){},scheduleSimulation(){},
  updateRotationUI(){},updateMeshUI(){},updateToolUI(){},updateOriginPreview(){},updateLimitsPreview(){},updateFacePreview(){},updateAreaUI(){},updateToolNumberWarning(){},updateProjectUI(){},cancelCavityDetection(){},cancelProgramRecalculation(){},
  describeSimulation(){},updateSimulationUI(){},
  Simulation:class{constructor(target){this.result=target;this.currentParameters=target.p;this.plan={duration:100};this.time=0;this.stock={quality:'detail'};this.position=[0,0,10];this.kind='ready';prepared.push(target);}reset(){this.time=0;}},
  camWorkspace:{open(){},close(){},sync(){}},
 };
 for(const [id,value] of Object.entries(base))if(context.ids.includes(id))context.$(id).value=String(value);
 context.$('smoothingTolerance').value='0.01'; // Match the optional field's HTML default.
 for(const key of ['shankDiameter'])context.$(key).value=''; // Optional assembly geometry starts unknown.
 context.$('showpath').checked=true;context.$('sim-quality').value='detail';context.$('sim-view').value='stock';context.$('areaMode').value='stock';context.$('operation-name').value='';context.$('tool-number').value='1';
 Object.assign(context,{machineHolderResultMatches,planarWallWarning,translateText,selectedOperationsLabel,flatFinishIcon,defaultMachineProfile,validateMachineProfile,selectedMachine:defaultMachineProfile(),machineLibraryUI:null});vm.createContext(context);vm.runInContext([...names,'watchSimulation','readParameters','captureProjectParameters','captureSharedSetup'].map(appFunction).join('\n'),context);
 const draw=()=>{rendered.length=0;scene.model=scene.stock=0;context.pathDisplayCache=new WeakMap();context.draw();return rendered;};
 return {context,nodes,messages,prepared,scene,draw};
}

const functions=['visibleToolpathResults','selectedEntries','setOperationSelected','setSimulationPanelOpen','operationParameters','programReady','checkOperationMetadata','operationOptimizationText','renderProgram','applyParameterInputs','editOperation','saveOperation','resetDraft','removeOperation','moveOperation','showProgram','prepareSimulation','clearSimulation','invalidate','exportTarget','limitView','draw'];
const h=harness(functions),c=h.context,originalEntries=plain(c.entries);
const ids=entries=>plain(entries.map(entry=>entry.id));
const pathShapes=results=>plain(results.map(value=>value.paths));
const rowFor=(context,id)=>context.$('program-list').children[context.entries.findIndex(entry=>entry.id===id)];
const checkbox=(context,id)=>rowFor(context,id).children.find(child=>child.type==='checkbox');
const info=(context,id)=>rowFor(context,id).children.find(child=>child.className==='operation-node');
function toggle(context,id,selected){const input=checkbox(context,id);assert.ok(input,'each saved operation has a selection checkbox');input.checked=selected;input.onchange();}

// Pending rows can survive unrelated edits. Exercise the incremental DOM
// branch, including the closures for index-based move and ID-based removal.
{
 const {context:view}=harness(functions);
 const list=view.$('program-list');
 list.replaceChild=(next,old)=>{const index=list.children.indexOf(old);assert.ok(index>=0);list.children[index]=next;};
 Object.defineProperty(list,'lastElementChild',{get(){return {remove:()=>list.children.pop()};}});
 view.result=null;view.selectedOperationId=null;
 view.entries=[1,2,3].map(id=>({...view.entries[0],id,name:'Pending '+id,result:null}));
 view.renderProgram();
 const firstRow=rowFor(view,1),lastRow=rowFor(view,3);
 const buttons=id=>rowFor(view,id).children.at(-1).children;
 assert.ok(buttons(3)[1].disabled);
 view.entries.push({...view.entries[0],id:4,name:'Pending 4'});
 view.renderProgram();
 assert.equal(rowFor(view,1),firstRow);
 assert.notEqual(rowFor(view,3),lastRow);
 assert.equal(buttons(3)[1].disabled,false);
 buttons(3)[1].click();assert.deepEqual(ids(view.entries),[1,2,4,3]);
 buttons(3)[0].click();assert.deepEqual(ids(view.entries),[1,2,3,4]);
 assert.equal(rowFor(view,1),firstRow);
 toggle(view,1,false);assert.equal(checkbox(view,1).checked,false);
 view.entries[1].toolNumber=2;view.renderProgram();
 assert.match(info(view,3).children[1].textContent,/pausa para troca/);
 view.recalculationRun={currentId:3};view.renderProgram();
 assert.equal(rowFor(view,3).dataset.state,'calculating');
 assert.ok(buttons(3).every(button=>button.disabled));
 view.recalculationRun=null;view.renderProgram();buttons(3)[3].click();
 assert.deepEqual(ids(view.entries),[1,2,4]);assert.equal(list.children.length,3);
 assert.equal(checkbox(view,1).checked,false);assert.ok(view.$('export-program').disabled);
}

// Exercise the real viewport gate. Changing selection, hiding paths and
// entering playback must release the optional layer without affecting NC.
{
 const {context:view,draw}=harness(functions);
 let uploads=0,cleared=0;
 Object.assign(view,{canvas:{dataset:{}},assembly:null,rotary:null,
  pathRenderer:{draw(){uploads++;return true;},clear(){cleared++;}}});
 draw();assert.equal(view.canvas.dataset.pathRenderer,'canvas2d');assert.equal(uploads,0);
 view.entries[1].selected=false;
 const before=[...programGcodeLines(view.exportTarget())].join('\n');
 draw();assert.equal(view.canvas.dataset.pathRenderer,'webgl');assert.equal(uploads,1);
 const previous=cleared;view.$('showpath').checked=false;
 draw();assert.equal(view.canvas.dataset.pathRenderer,undefined);assert.ok(cleared>previous);
 view.setSimulationPanelOpen(true);view.$('sim-show-paths').checked=true;
 draw();assert.equal(view.canvas.dataset.pathRenderer,'canvas2d');assert.equal(uploads,1);
 view.setSimulationPanelOpen(false);
 assert.equal([...programGcodeLines(view.exportTarget())].join('\n'),before);
}

// The actual checkbox handler controls path visibility and export independently
// of which operation's parameters happen to be open in the inspector.
c.renderProgram();
assert.match(info(c,1).children.find(child=>child.className==='operation-time').textContent,/Estimativa: \d+ h \d{2} min \d{2} s/);
assert.match(c.$('machining-estimate').textContent,/Total:/);const totalBeforeSelection=c.$('machining-estimate').textContent;
assert.deepEqual(pathShapes(h.draw()),pathShapes([first,second]));
assert.equal(checkbox(c,1).checked,true);assert.equal(checkbox(c,2).checked,true);
assert.match(checkbox(c,1).getAttribute('aria-label'),/Passadas X/,'checkbox has an operation-specific accessible name');
toggle(c,2,false);
assert.equal(c.$('machining-estimate').textContent,totalBeforeSelection,'total includes all operations, independently of path/export checkboxes');
assert.deepEqual(ids(c.selectedEntries()),[1]);assert.equal(c.projectDirty,true);
assert.deepEqual(pathShapes(h.draw()),pathShapes([first]));
assert.equal(c.$('simulate-program').disabled,false);assert.equal(c.$('export-program').disabled,false);
const chosen=c.exportTarget();assert.deepEqual(ids(chosen.operations),[1]);
const nc=[...programGcodeLines(chosen)].join('\n');
assert.match(nc,/OPERACAO 1: Passadas X/);assert.doesNotMatch(nc,/Passadas Y/);
const savedSelection=c.entries.map(entry=>entry.selected);
info(c,2).click();assert.equal(c.editingId,2);
assert.deepEqual(c.entries.map(entry=>entry.selected),savedSelection,'editing does not change checked operations');
assert.deepEqual(pathShapes(h.draw()),pathShapes([first]),'an unchecked operation does not become visible merely because it is edited');
assert.deepEqual(ids(c.exportTarget().operations),[1]);

// Zero selected operations must not silently fall back to the draft or all
// operations. Pending unchecked operations must not block a ready subset.
toggle(c,1,false);assert.deepEqual(h.draw(),[]);
assert.equal(c.programReady(),false);assert.equal(c.$('simulate-program').disabled,true);assert.equal(c.$('export-program').disabled,true);
assert.throws(()=>c.exportTarget(),/Selecione pelo menos uma/);
c.entries[1].result=null;toggle(c,1,true);
assert.equal(c.programReady(),true);assert.deepEqual(ids(c.exportTarget().operations),[1]);
toggle(c,2,true);assert.equal(c.programReady(),false);
assert.throws(()=>c.exportTarget(),/Recalcule/);assert.deepEqual(pathShapes(h.draw()),pathShapes([first]),'a pending checked operation never borrows another operation path');
toggle(c,2,false);c.entries[1].result=second;

// Simulation consumes the same subset and initially hides all paths while
// preserving selection. Pausing/end inspection do not expose paths implicitly.
c.editingId=null;c.editingDirty=false;c.selectedOperationId=2;
c.yaw=-.8;c.pitch=.7;c.roll=.3;c.zoom=1.8;c.panX=34;c.panY=-12;c.$('showlimits').checked=true;
const beforeView=plain({yaw:c.yaw,pitch:c.pitch,roll:c.roll,zoom:c.zoom,panX:c.panX,panY:c.panY});
c.setSimulationPanelOpen(true);
assert.equal(c.$('sim-timeline').hidden,false,'progress is visible only in the simulation view');
assert.deepEqual(ids(c.sim.result.operations),[1]);assert.equal(c.simActive,true);
assert.equal(c.$('sim-show-paths').checked,false);assert.deepEqual(h.draw(),[]);
assert.equal(h.scene.stock,1);assert.equal(h.scene.model,0,'simulation renders removed stock instead of the original STL');
assert.deepEqual(c.entries.map(entry=>entry.selected),[true,false]);
c.simPlaying=false;c.sim.time=50;c.simTarget=50;assert.deepEqual(h.draw(),[],'paused simulation hides paths by default');
vm.runInContext(source.split('\n').find(line=>line.startsWith("$('sim-material').onchange=")),c);
const materialSimulation=c.sim,materialParameters=plain(c.entries.map(entry=>entry.parameters));
const stockMenu=fs.readFileSync('src/index.html','utf8').match(/<select id="sim-material">([\s\S]*?)<\/select>/)[1];
const stockOptions=[...stockMenu.matchAll(/<option value="([^"]+)"[^>]*>([^<]+)<\/option>/g)];
assert.deepEqual(stockOptions.map(option=>option[1]),['default','walnut','oak','pine','ipe','peroba','mdf','plywood','aluminum','graphite','steel']);
assert.deepEqual(stockOptions.filter(([tag])=>tag.includes('data-wood')).map(option=>option[1]),
 ['walnut','oak','pine','ipe','peroba','mdf','plywood'],'Photo V-Carve shares the seven wood choices in simulation order');
for(const [,material,label] of stockOptions){
 if(['walnut','oak','pine','ipe','peroba'].includes(material)){
  assert.match(label,/^Madeira · /);
  for(const lang of ['en','es','de','it','fr'])assert.doesNotMatch(translateText(label,lang),/Madeira|Nogueira|Carvalho|Pinus/,material+' translated into '+lang);
 }
 if(material==='plywood'||material==='steel'){
  for(const lang of ['en','es','de','it','fr'])assert.notEqual(translateText(label,lang),label,material+' translated into '+lang);
 }
 if(material==='mdf')assert.equal(label,'MDF');
 c.$('sim-material').value=material;c.$('sim-material').onchange();
 assert.equal(c.sim,materialSimulation,'appearance changes must not recreate removal or reset progress');
 assert.equal(c.sim.time,50);assert.equal(c.simTarget,50);
 assert.deepEqual(plain(c.entries.map(entry=>entry.parameters)),materialParameters,'appearance does not apply a cutting preset');
}
c.sim.time=100;c.sim.kind='done';assert.deepEqual(h.draw(),[],'finished simulation hides paths by default');
c.$('sim-show-paths').checked=true;assert.equal(h.draw().length,1);
assert.deepEqual(ids(h.draw()[0].operations),[1],'simulation overlay contains only the simulated selected subset');
c.$('sim-show-paths').checked=false;assert.deepEqual(h.draw(),[]);

// Changing selection while paused rebuilds from the original stock, avoiding
// removal left behind by an operation that is no longer selected.
const previousSim=c.sim;toggle(c,2,true);
assert.notEqual(c.sim,previousSim);assert.equal(c.sim.time,0);assert.equal(c.simPlaying,false);
assert.deepEqual(ids(c.sim.result.operations),[1,2]);assert.deepEqual(h.draw(),[]);
toggle(c,1,false);assert.deepEqual(ids(c.sim.result.operations),[2]);
toggle(c,2,false);assert.equal(c.sim,null);assert.deepEqual(h.draw(),[]);
toggle(c,1,true);assert.deepEqual(ids(c.sim.result.operations),[1]);

// Closing exits material preview, restores the pre-simulation camera/limits,
// and shows the checked operations without changing their checkboxes.
c.yaw=2;c.pitch=1.2;c.roll=-.8;c.zoom=3;c.panX=-80;c.panY=25;c.$('showlimits').checked=false;c.$('sim-show-paths').checked=true;
c.setSimulationPanelOpen(false);
assert.equal(c.$('sim-timeline').hidden,true,'progress leaves the view when simulation closes');
assert.equal(c.sim,null);assert.equal(c.simActive,false);assert.equal(c.simPlaying,false);
assert.equal(c.$('showpath').checked,true);assert.equal(c.$('sim-show-paths').checked,false);
assert.deepEqual(plain({yaw:c.yaw,pitch:c.pitch,roll:c.roll,zoom:c.zoom,panX:c.panX,panY:c.panY}),beforeView);
assert.equal(c.$('showlimits').checked,true);assert.deepEqual(c.entries.map(entry=>entry.selected),[true,false]);
assert.deepEqual(pathShapes(h.draw()),pathShapes([first]));assert.equal(h.scene.model,1);assert.equal(h.scene.stock,0,'closing restores the unmachined model/stock scene');
assert.ok(h.scene.clears>0,'removed stock renderer cache is cleared');
c.$('showpath').checked=true;assert.deepEqual(pathShapes(h.draw()),pathShapes([first]));
c.setSimulationPanelOpen(true);assert.equal(c.$('sim-show-paths').checked,false);assert.deepEqual(h.draw(),[],'reopening starts with hidden paths');
c.setSimulationPanelOpen(false);

// Edits invalidate only their own displayed draft, keeping other selected
// saved paths visible; export cannot silently use parameters from before edit.
toggle(c,2,true);info(c,1).click();c.invalidate();
assert.equal(c.result,null);assert.equal(c.editingDirty,true);
assert.deepEqual(pathShapes(h.draw()),pathShapes([second]));assert.throws(()=>c.exportTarget(),/Atualize ou descarte/);
assert.deepEqual(plain(c.entries.map(entry=>entry.parameters)),originalEntries.map(entry=>entry.parameters),'editing never mutates saved parameter snapshots');
c.editingDirty=false;c.resetDraft();assert.equal(c.editingId,null);
assert.deepEqual(pathShapes(h.draw()),pathShapes([first,second]));

// Selection follows stable operation IDs across reorder/removal, and the
// selected program follows the visible project sequence rather than click order.
for(const active of ['worker','cavityWorker']){c[active]={};c.moveOperation(0,1);c.removeOperation(2);assert.deepEqual(ids(c.entries),[1,2],'active '+active+' preserves the sequence used to resolve previous height');c[active]=null;}
c.moveOperation(0,1);assert.deepEqual(ids(c.entries),[2,1]);assert.deepEqual(ids(c.exportTarget().operations),[2,1]);
assert.deepEqual(pathShapes(h.draw()),pathShapes([second,first]));
c.removeOperation(2);assert.deepEqual(ids(c.exportTarget().operations),[1]);
assert.deepEqual(pathShapes(h.draw()),pathShapes([first]),'removed operations leave no ghost path');

// New operations start checked; updating an unchecked operation preserves its
// state rather than unexpectedly adding it to exported or simulated machining.
const saving=harness(functions),s=saving.context;
s.$('operation-name').value='Nova passada';s.saveOperation();assert.equal(s.entries.length,3);assert.equal(s.entries[2].selected,true);
assert.deepEqual(ids(s.exportTarget().operations),[1,2,3]);
s.setOperationSelected(2,false);s.editOperation(2);s.$('operation-name').value='Passadas Y revistas';s.saveOperation();
assert.equal(s.entries.find(entry=>entry.id===2).selected,false);assert.equal(s.entries.length,3);
assert.deepEqual(ids(s.exportTarget().operations),[1,3]);
s.showProgram();assert.deepEqual(ids(s.sim.result.operations),[1,3],'the program simulation action also uses only checked operations');
assert.deepEqual(plain(s.entries.map(entry=>entry.parameters)),[...originalEntries.map(entry=>entry.parameters),plain(second.p)]);

// Standalone calculated operations retain preview/export before anything has
// been added to the project; selection rules do not make first-use unusable.
const draft=harness(functions),d=draft.context;d.entries=[];d.editingId=null;d.selectedOperationId=null;d.result=first;
assert.deepEqual(pathShapes(draft.draw()),pathShapes([first]));assert.equal(d.exportTarget(),first);
d.setSimulationPanelOpen(true);assert.equal(d.sim.result,first);assert.deepEqual(draft.draw(),[]);
d.setSimulationPanelOpen(false);assert.equal(d.$('showpath').checked,true);assert.deepEqual(pathShapes(draft.draw()),pathShapes([first]));
{
 const view=harness(functions),v=view.context,map={triangles:[model.triangles[0]],reachStatuses:['unknown']},before=plain(v.entries),seen=[];
 let mapVisible=true;const legendClasses=new Map();v.$('reach-map-legend').parentElement.classList.toggle=(name,enabled)=>legendClasses.set(name,enabled);
 v.toolReachUI={sync(){},getDisplayModel({simulation}){return simulation||!mapVisible?null:map;},getMapLegend(){return {toolLabel:'T2 · Esférica · Ø 4 mm',coverageLabel:'Área conclusiva: 35,0% · resolução 0,5 mm'};}};
 v.modelRenderer.draw=(ctx,display)=>{seen.push(display);return true;};
 view.draw();assert.equal(seen.at(-1),map);assert.equal(v.model,model);assert.deepEqual(plain(v.entries),before,'reach display never replaces CAM model or operations');
 assert.equal(v.$('reach-map-legend').hidden,false);assert.equal(legendClasses.get('reach-map-active'),true);assert.equal(v.$('reach-map-tool').textContent,'T2 · Esférica · Ø 4 mm');assert.match(v.$('reach-map-coverage').textContent,/35,0%/);
 v.yaw+=.3;v.pitch+=.2;view.draw();assert.equal(v.$('reach-map-legend').hidden,false);assert.deepEqual(v.$('reach-map-legend').style,{},'rotation changes the canvas, not the HTML viewport legend position');
 v.simulationPanelOpen=true;view.draw();assert.equal(seen.at(-1),model,'opening simulation removes analysis colors from the model display');
 assert.equal(v.$('reach-map-legend').hidden,true);assert.equal(legendClasses.get('reach-map-active'),false,'simulation restores the regular path legend');
 v.simulationPanelOpen=false;const colored=[];v.modelRenderer.draw=()=>false;v.reachStatusColor=status=>{colored.push(status);return '#e6b94c';};view.draw();assert.deepEqual(colored,['unknown'],'Canvas fallback paints the analysis patches, not original face indices');
 assert.equal(v.$('reach-map-legend').hidden,false);mapVisible=false;view.draw();assert.equal(v.$('reach-map-legend').hidden,true);assert.equal(legendClasses.get('reach-map-active'),false);
}
console.log('PASS: operation visibility, selected G-code/simulation, guards, scene restoration, stable operation edits and separate reach-map rendering.');
