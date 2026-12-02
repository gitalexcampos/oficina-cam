import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {generate,normalize} from './dist/engine.js';
import {createProgram,programGcodeLines,snapshotOperationResult,operationNames,toolSignature} from './dist/program.js';
import {cutterProfile,cutterLabel} from './dist/cutter.js';
import {selectedCavities} from './dist/cavity.js';

// Run the application's actual selection and drawing functions. Only the DOM,
// Canvas and simulation scheduler are replaced; record which complete result
// reaches the path renderer rather than asserting implementation text.
const source=fs.readFileSync('dist/app.js','utf8');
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
function element(){
 return {value:'0',checked:false,disabled:false,hidden:false,textContent:'',children:[],attributes:{},dataset:{},style:{},
 parentElement:{hidden:false,classList:{toggle(){}}},closest(){return this.parentElement;},
 classList:{toggle(){},add(){},remove(){}},setAttribute(name,value){this.attributes[name]=value;},getAttribute(name){return this.attributes[name];},
 replaceChildren(...children){this.children=children;},append(...children){this.children.push(...children);},click(){this.onclick?.();},focus(){},scrollIntoView(){}};
}
const model=normalize([[0,0,0,12,0,3,12,10,3],[0,0,0,12,10,3,0,10,0]]);
const base={operation:'parallel',pathControl:'continuous',tool:'ball',diameter:4,flute:15,taperAngle:4.18,step:2,resolution:1,feed:800,plunge:150,rpm:12000,safe:10,depth:1,allowance:.2,marginX:0,marginY:0,top:0,bottomMargin:0,direction:'x',meshMode:'fixed',meshTolerance:.1,areaMode:'stock',areaFaces:[]};
const first=generate(model,base),second=generate(model,{...base,direction:'y',step:2.5});
function harness(names){
 const nodes=new Map(),rendered=[],messages=[],prepared=[];
 const context={
  model,entries:[{id:1,name:'Passadas X',toolNumber:1,parameters:structuredClone(first.p),result:first},{id:2,name:'Passadas Y',toolNumber:1,parameters:structuredClone(second.p),result:second}],
  result:second,editingId:null,editingDirty:false,selectedOperationId:null,previewOperationId:null,simulationPanelOpen:false,nextOperationId:3,
  sim:null,simActive:false,simPlaying:false,simTarget:0,simFrame:0,simLast:0,simLastDraw:0,worker:null,cavityWorker:null,recalculationRun:null,
  projectDirty:false,projectRestoring:false,projectIOBusy:false,draftNeedsAreaReview:false,rotationPending:false,version:0,calculationTimer:0,
  operation:'parallel',selectedFaces:new Set(),cavitySelections:[],pickingArea:false,pickingZero:false,
  yaw:0,pitch:.6,zoom:1,panX:0,panY:0,W:500,H:400,orientationCube:null,faceProjection:null,
  pathDisplayCache:new WeakMap(),PATH_COLORS:{travel:'yellow',cut:'green',entry:'red'},
  projectDefaultParameters:{...base,faceZ:0,faceZRef:'stock-top',faceExtension:2,facePattern:'zigzag'},
  ids:vm.runInNewContext(source.match(/,ids=(\[[^\n]*?\]);let model=/)[1]),setupIds:[],
  structuredClone,Math,Number,Array,Object,Set,Map,WeakMap,Error,console,createProgram,snapshotOperationResult,operationNames,toolSignature,cutterProfile,cutterLabel,selectedCavities,
  $(id){if(!nodes.has(id))nodes.set(id,element());return nodes.get(id);},
  document:{createElement:element,querySelectorAll:()=>[],querySelector(){return {click(){},classList:{toggle(){}}};}},
  ctx:new Proxy({measureText:()=>({width:0})},{get(target,key){return key in target?target[key]:()=>{};}}),
  modelRenderer:{draw:()=>true},stockRenderer:{clear(){}},
  projectViewDirection:p=>p,currentLimits:()=>null,currentOrigin:()=>null,workAxisAngle:()=>0,
  drawStock(){},drawTool(){},drawLimits(){},updateZeroHandles(){},
  toolpathDisplay(target){rendered.push(target);return {segments:[],simplified:false};},
  status(message,kind){messages.push({message,kind});},
  cancelAnimationFrame(){},requestAnimationFrame:()=>1,clearTimeout(){},scheduleSimulation(){},
  updateRotationUI(){},updateMeshUI(){},updateToolUI(){},updateOriginPreview(){},updateLimitsPreview(){},updateFacePreview(){},updateAreaUI(){},updateProjectUI(){},cancelCavityDetection(){},cancelProgramRecalculation(){},
  describeSimulation(){},updateSimulationUI(){},
  Simulation:class{constructor(target){this.result=target;this.currentParameters=target.p;this.plan={duration:100};this.time=0;this.stock={quality:'detail'};this.position=[0,0,10];this.kind='ready';prepared.push(target);}reset(){this.time=0;}},
  camWorkspace:{open(){},close(){},sync(){}},
 };
 for(const [id,value] of Object.entries(base))if(context.ids.includes(id))context.$(id).value=String(value);
 context.$('showpath').checked=true;context.$('sim-quality').value='detail';context.$('sim-view').value='stock';context.$('areaMode').value='stock';context.$('operation-name').value='';context.$('tool-number').value='1';
 vm.createContext(context);vm.runInContext(names.map(appFunction).join('\n'),context);
 const draw=()=>{rendered.length=0;context.pathDisplayCache=new WeakMap();context.draw();return rendered;};
 return {context,nodes,messages,prepared,draw};
}

const functions=['visibleToolpathResult','setSimulationPanelOpen','operationParameters','programReady','checkOperationMetadata','renderProgram','applyParameterInputs','editOperation','saveOperation','resetDraft','removeOperation','moveOperation','showProgram','prepareSimulation','clearSimulation','invalidate','exportTarget','draw'];
const h=harness(functions),c=h.context,originalEntries=plain(c.entries);
c.sim=new c.Simulation(createProgram(c.entries));
assert.deepEqual(h.draw(),[second],'a prepared combined simulation cannot replace the current operation preview');

// The same click handler installed on each tree node must select just that
// operation, even if all-program simulation was previously prepared.
c.renderProgram();c.$('showpath').checked=false;
c.$('program-list').children[0].children[0].click();
assert.equal(c.selectedOperationId,1);assert.equal(c.editingId,1);assert.equal(c.$('showpath').checked,true);
assert.equal(h.draw().length,1);assert.deepEqual(plain(h.draw()[0].paths),plain(first.paths));
assert.ok(!h.draw()[0].operations,'single selection never sends a combined program to the renderer');
c.$('program-list').children[1].children[0].click();
assert.equal(c.selectedOperationId,2);assert.deepEqual(plain(h.draw()[0].paths),plain(second.paths));
assert.deepEqual(plain(c.entries),originalEntries,'tree selection leaves saved geometry and parameters unchanged');

const complete=c.exportTarget();
assert.equal(complete.operations.length,2,'selecting one operation keeps the complete program export');
assert.equal(complete.paths.length,first.paths.length+second.paths.length);
const nc=[...programGcodeLines(complete)].join('\n');
assert.match(nc,/OPERACAO 1: Passadas X/);assert.match(nc,/OPERACAO 2: Passadas Y/);

// Simulation hides the overlay, including after pausing, seeking and reaching
// its end. Closing it restores the selected path without changing checkbox
// preferences or substituting the combined program for the selected operation.
c.showProgram();assert.equal(c.sim.result.operations.length,2);
const savedPreference=c.$('showpath').checked;
c.setSimulationPanelOpen(true);assert.deepEqual(h.draw(),[]);assert.equal(c.simActive,true);
assert.equal(c.$('showpath').checked,savedPreference);
c.simPlaying=false;c.sim.time=50;c.simTarget=50;assert.deepEqual(h.draw(),[],'paused simulation hides paths');
c.sim.time=100;c.sim.kind='done';assert.deepEqual(h.draw(),[],'final material inspection hides paths');
c.setSimulationPanelOpen(false);assert.equal(c.simActive,false);assert.equal(c.$('showpath').checked,savedPreference);
assert.deepEqual(plain(h.draw()[0].paths),plain(second.paths));
c.$('showpath').checked=false;c.setSimulationPanelOpen(true);c.setSimulationPanelOpen(false);
assert.equal(c.$('showpath').checked,false,'manually hidden paths stay hidden after simulation');assert.deepEqual(h.draw(),[]);
c.$('showpath').checked=true;c.simActive=true;assert.deepEqual(h.draw(),[],'simulation actions also hide paths with the panel closed');c.simActive=false;

// Changing the selected operation's parameters invalidates its draft. Do not
// fall back to the older saved path or another operation until recalculated.
c.invalidate();assert.equal(c.result,null);assert.equal(c.editingDirty,true);
assert.deepEqual(h.draw(),[]);assert.deepEqual(plain(c.entries),originalEntries);
assert.throws(()=>c.exportTarget(),/Atualize ou descarte/);
c.editingDirty=false;c.resetDraft();assert.equal(c.selectedOperationId,null);assert.deepEqual(h.draw(),[]);

// A pending selection never borrows a stale draft or another operation's path.
c.entries.push({id:3,name:'Pendente',toolNumber:1,parameters:{...base},result:null});
c.result=second;c.editOperation(3);assert.equal(c.selectedOperationId,3);assert.equal(c.result,null);assert.deepEqual(h.draw(),[]);
c.removeOperation(3);assert.equal(c.selectedOperationId,null);assert.equal(c.result,null);assert.deepEqual(h.draw(),[]);

c.editOperation(1);c.moveOperation(0,1);assert.equal(c.selectedOperationId,1);
assert.deepEqual(plain(h.draw()[0].paths),plain(first.paths),'reordering keeps selection by stable ID');
assert.deepEqual(c.exportTarget().operations.map(e=>e.id),[2,1]);
c.removeOperation(1);assert.equal(c.selectedOperationId,null);assert.equal(c.result,null);assert.deepEqual(h.draw(),[],'removing the selected operation cannot leave its ghost path');

const saving=harness(functions),s=saving.context;
s.$('operation-name').value='Nova passada';s.saveOperation();assert.equal(s.entries.length,3);assert.equal(s.selectedOperationId,3);
assert.deepEqual(plain(saving.draw()[0].paths),plain(second.paths),'saving selects the saved operation instead of drawing every operation');
assert.equal(s.exportTarget().operations.length,3);s.showProgram();assert.equal(s.sim.result.operations.length,3,'Simular todas still includes every saved operation');
assert.deepEqual(plain(s.entries.slice(0,2)),originalEntries);
s.invalidate();assert.equal(s.editingId,null);assert.deepEqual(saving.draw(),[],'changing a new draft cannot retain the previously saved operation overlay');
s.result=first;assert.deepEqual(plain(saving.draw()[0].paths),plain(first.paths),'a newly calculated draft is visible even when the preceding saved operation was selected');
console.log('PASS: actual tree selection and canvas path routing, hidden overlays through simulation, restored visibility preference, no stale pending/deleted paths, and unchanged combined simulation/export.');
