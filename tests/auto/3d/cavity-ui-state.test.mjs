import {syncContourPasses} from '../../../src/ui/profile-line-ui.js';
import {startOriginPicker} from '../../../src/ui/origin-picker.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {showPocketSelection} from '../../../src/ui/pocket-selection.js';
import {selectedCavities} from '../../../src/cam/3d/cavity.js';

// Exercise the actual event handlers, controlling worker completion order.
// Browser rendering and geometric containment have separate integration tests.
const source=fs.readFileSync('src/app/app.js','utf8');
const between=(from,to)=>{const start=source.indexOf(from),end=source.indexOf(to,start+from.length);assert.ok(start>=0&&end>start,'handler boundaries exist: '+from);return source.slice(start,end);};
const invalidate=between('function invalidate(','function setModel(');
const handlers=[
 invalidate,
 source.match(/function clearAreaSelection\(\)\{[^\n]*\}/)[0],
 source.match(/function leaveGeometrySelection\(\)\{[^\n]*\}/)[0],
 between('function cancelCavityDetection(','function draftFaceOutline('),
 between('function draftFaceOutline(','function updateAreaUI('),
 between('function updateAreaUI(','for(const id of [\'cavity-height-mode\''),
 between('function pickCavityAt(','document.addEventListener(\'keydown\''),
 between('function zeroPickHint(','function chooseZeroOnBlock(')
].join('\n');
const plain=value=>JSON.parse(JSON.stringify(value));
function node(){return {value:'',checked:false,disabled:false,hidden:false,textContent:'',children:[],attributes:{},dataset:{},style:{},
 setAttribute(name,value){this.attributes[name]=value;},replaceChildren(...items){this.children=items;},append(...items){this.children.push(...items);},
 parentElement:{classList:{toggle(){}}}};}
function harness(){
 const nodes=new Map(),workers=[],messages=[];
 const context={showPocketSelection,syncContourPasses,startOriginPicker,camWorkspace:null,rotary:null,zeroPick:null,
  simActive:false,simulationPanelOpen:false,originHoles:()=>[],originalModel:null,assembly:null,fixtureManager:null,projectSource:null,cadProfileSelections:[],
  operation:'parallel',profileTabPoints:[],pickingProfileTabs:false,
  cavitySelections:[],cavityWorker:null,pickingArea:true,zRegionPicking:false,pickingZero:false,selectedFaces:new Set(),
  faceProjection:([x,y,z])=>[20+2*x,100-2*y,z],pitch:Math.PI/2,yaw:0,
  model:{size:[30,20,10],triangles:[]},version:0,worker:null,result:null,calculationTimer:0,
  entries:[],editingId:null,editingDirty:false,selectedOperationId:null,draftPending:false,projectDefaultParameters:{},simPlaying:false,sim:null,projectRestoring:false,projectDirty:false,
  outlineModel:null,outlineKey:'',draftOutline:null,simulationOutlines:new WeakMap(),selectedCavities,
  $(id){if(!nodes.has(id))nodes.set(id,node());return nodes.get(id);},
  document:{createElement:node},
  status(message,kind='info'){messages.push({message,kind});},
  markProjectChanged(){if(!context.projectRestoring)context.projectDirty=true;},
  currentOrigin(){return {zLabel:'topo do STL'};},workAxisAngle(){return 0;},
  faceOutline(){return {edges:[],bounds:null};},clearTimeout(){},
  Worker:class{
   constructor(){this.terminated=false;this.messages=[];workers.push(this);}
   postMessage(data){if(context.failPost)throw Error('postagem indisponível');this.messages.push(structuredClone(data));}
   terminate(){this.terminated=true;}
  }
 };
 for(const name of ['cancelProgramRecalculation','updateMeshUI','updateToolUI','clearSimulation','updateOriginPreview','updateLimitsPreview','updateFacePreview','renderProgram','draw','updateSimulationUI'])context[name]=()=>{};
 context.$('areaMode').value='cavity';context.$('cavity-height-mode').value='auto';context.$('cavity-height').value='0';
 vm.createContext(context);vm.runInContext(handlers,context);
 context.updateAreaUI();
 assert.equal(context.$('profile-geometry').hidden,true,'cavity operations keep the shared geometry controls');
 assert.equal(context.$('common-area-fields').hidden,false);
 return {context,nodes,workers,messages,
  click(x,y){context.pickCavityAt(20+2*x,100-2*y);return workers.at(-1);},
  complete(worker,cavity){worker.onmessage({data:{cavity:structuredClone(cavity)}});},
  selected(){return plain(context.cavitySelections);}
 };
}
const cavity=(x,z)=>({planeZ:z,loops:[[[x,2],[x+7,2],[x+7,16],[x,16]]],bounds:{min:[x,2],max:[x+7,16]},seed:[x+2,8]});
const a=cavity(2,0),b=cavity(19,-3);

const h=harness(),c=h.context;
const adaptive=harness();
adaptive.context.operation='adaptive2d';
adaptive.context.pitch=-Math.PI/2;
adaptive.click(5,8);
assert.equal(adaptive.workers.length,0,'bottom view cannot launch an opening search');
assert.match(adaptive.messages.at(-1).message,/Topo/);
adaptive.context.pitch=Math.PI/2;
adaptive.complete(adaptive.click(5,8),a);
adaptive.complete(adaptive.click(22,8),b);
assert.deepEqual(adaptive.selected(),[a,b],'2D Adaptive can retain two operation-local mesh cavities');
adaptive.complete(adaptive.click(5,8),a);
assert.deepEqual(adaptive.selected(),[b],'2D Adaptive toggles a selected cavity like 2D Roughing');
const first=h.click(5,8),versionDuringFirst=c.version;
assert.equal(c.$('generate').disabled,true);
assert.deepEqual(first.messages[0].seed,{x:5,y:8});
h.click(22,8);
assert.equal(h.workers.length,1,'a second click cannot discard the pending first selection');
assert.equal(first.terminated,false);assert.equal(c.version,versionDuringFirst);
assert.equal(h.messages.at(-1).kind,'busy');assert.match(h.messages.at(-1).message,/Aguarde/);
h.complete(first,a);
assert.deepEqual(h.selected(),[a]);assert.equal(c.pickingArea,true,'selection remains active after adding a region');
assert.equal(c.draftPending,true,'selecting machining geometry marks the new operation as pending for the panel-close guard');
assert.equal(c.$('generate').disabled,false);assert.equal(first.terminated,true);
const second=h.click(22,8);h.complete(second,b);
assert.deepEqual(h.selected(),[a,b]);
assert.equal(c.$('cavity-list').children.length,2);
assert.match(c.$('pick-cavity').textContent,/2/);
assert.match(c.$('area-summary').textContent,/2 cavidade/);
const snapshot=c.cavitySelections;
// A fresh worker result uses a new object and can originate at another seed.
const sameA={...structuredClone(a),seed:[6,9]};
h.complete(h.click(6,9),sameA);
assert.deepEqual(h.selected(),[b],'a second click on the same chain removes it');
assert.deepEqual(plain(snapshot),[a,b],'editing the selection does not mutate previous references');

c.$('cavity-height-mode').value='manual';c.$('cavity-height').value='-5';
c.cavityHeightChanged();assert.deepEqual(h.selected(),[b],'next-selection height preserves existing regions');
const lowerB={...structuredClone(b),planeZ:-5};
const manual=h.click(22,8);assert.equal(manual.messages[0].seed.z,-5);h.complete(manual,lowerB);
assert.deepEqual(h.selected(),[b,lowerB],'the same XY chain at another height is a distinct explicit selection');
const beforeDisplay=h.selected();
const outline=c.cavityOutline(c.cavitySelections,2.5);
assert.deepEqual([...new Set(outline.edges.flatMap(edge=>edge.map(point=>point[2])))],[2.5],'pink outlines are projected to the displayed stock top');
assert.equal(outline.edges.length,8);
c.$('top').value='2.5';
assert.deepEqual(plain(c.draftFaceOutline()),plain(outline));
const savedParameters={areaMode:'cavity',areaCavities:structuredClone(beforeDisplay),top:4};
const simOutline=c.simulationFaceOutline(savedParameters);
assert.deepEqual([...new Set(simOutline.edges.flatMap(edge=>edge.map(point=>point[2])))],[4],'simulation uses the stock top stored with the operation');
assert.deepEqual(savedParameters.areaCavities,beforeDisplay);
assert.deepEqual(h.selected(),beforeDisplay,'display projection never changes the machining section heights');
c.$('cavity-list').children[0].children[1].onclick();
assert.deepEqual(h.selected(),[lowerB],'the individual remove control targets its own region');
assert.equal(c.$('cavity-list').children.length,1);

const failed=h.click(22,8);failed.onmessage({data:{error:'Cadeia aberta'}});
assert.deepEqual(h.selected(),[lowerB],'failed detection keeps previous selections');
assert.equal(c.cavityWorker,null);assert.equal(c.$('generate').disabled,false);
assert.match(h.messages.at(-1).message,/Cadeia aberta/);

const interrupted=h.click(5,8);
c.setZeroPicking(true);
assert.equal(interrupted.terminated,true);assert.equal(c.cavityWorker,null);
assert.equal(c.pickingArea,false);assert.equal(c.pickingZero,true);
assert.equal(c.$('generate').disabled,false,'switching to zero selection must unlock Calculate');
c.setZeroPicking(false);
assert.equal(c.$('generate').disabled,false,'cancelling zero selection must not leave Calculate stuck');
h.complete(interrupted,a);
assert.deepEqual(h.selected(),[lowerB],'late results from a cancelled search are ignored');

c.setAreaPicking(true,'cavity');
const concluded=h.click(5,8);c.setAreaPicking(false);
assert.equal(concluded.terminated,true);assert.equal(c.pickingArea,false);
assert.equal(c.$('generate').disabled,false);
h.complete(concluded,a);assert.deepEqual(h.selected(),[lowerB],'Conclude also discards pending search replies');

c.setAreaPicking(true,'cavity');
const stale=h.click(5,8),beforeChange=c.version;
c.invalidate();assert.ok(c.version>beforeChange);h.complete(stale,a);
assert.deepEqual(h.selected(),[lowerB],'parameter changes invalidate pending worker replies');
assert.equal(c.$('generate').disabled,false);
// A reply already queued for a previous model cannot alter the new selection.
const previousModel=h.click(5,8);c.model={...c.model};h.complete(previousModel,a);
assert.deepEqual(h.selected(),[lowerB]);c.cancelCavityDetection();

c.failPost=true;h.click(5,8);
assert.equal(c.cavityWorker,null);assert.equal(c.$('generate').disabled,false);
assert.deepEqual(h.selected(),[lowerB],'worker startup failure preserves selected regions');
assert.match(h.messages.at(-1).message,/postagem indisponível/);
const clearing=harness(),g=clearing.context;
g.cavitySelections=[structuredClone(a),structuredClone(b)];g.selectedFaces=new Set([3,8]);
g.entries=[{id:1,parameters:{areaMode:'cavity',areaCavities:structuredClone(g.cavitySelections),areaFaces:[3,8]}}];
const savedGeometry=plain(g.entries),pendingClear=clearing.click(5,8);
g.clearAreaSelection();
assert.equal(g.pickingArea,false);assert.equal(g.selectedFaces.size,0);assert.deepEqual(clearing.selected(),[]);
assert.equal(pendingClear.terminated,true);assert.equal(g.cavityWorker,null);assert.equal(g.result,null);
assert.equal(g.$('areaMode').value,'cavity','clearing boundaries must not silently widen machining to the full stock');
assert.equal(g.$('area-clear').hidden,false);assert.equal(g.$('area-clear').disabled,true);
assert.deepEqual(plain(g.entries),savedGeometry,'clearing the draft cannot alter saved operations');
clearing.complete(pendingClear,a);assert.deepEqual(clearing.selected(),[],'late worker replies cannot restore cleared boundaries');
g.cavitySelections=[structuredClone(b)];g.selectedFaces=new Set([8]);g.setAreaPicking(true,'cavity');
const pendingLeave=clearing.click(5,8);g.leaveGeometrySelection();
assert.equal(pendingLeave.terminated,true);assert.equal(g.pickingArea,false);
assert.deepEqual(clearing.selected(),[b]);assert.deepEqual([...g.selectedFaces],[8]);
clearing.complete(pendingLeave,a);assert.deepEqual(clearing.selected(),[b],'leaving the geometry tab preserves completed regions only');
console.log('PASS: continuous cavity selection, operation-local clear of faces/cavities, preserved area mode, geometry-tab exit, immutable saved regions, cancellation, stale replies and worker-failure recovery.');

{
 const h=harness();
 h.context.operation='profile2d';
 h.complete(h.click(4,4),{seed:[4,4],planeZ:0,loops:[[[2,2],[6,2],[6,6],[2,6]]],bounds:{min:[2,2],max:[6,6]}});
 h.complete(h.click(14,4),{seed:[14,4],planeZ:0,loops:[[[12,0],[16,0],[16,6],[12,6]]],bounds:{min:[12,0],max:[16,6]},clippedToModelBounds:true});
 assert.equal(h.selected().length,2,'2D Contour accumulates cavity clicks in the same mode');
 h.complete(h.click(4,4),{seed:[4,4],planeZ:0,loops:[[[2,2],[6,2],[6,6],[2,6]]],bounds:{min:[2,2],max:[6,6]}});
 assert.deepEqual(h.selected().map(cavity=>cavity.seed),[[14,4]]);
 assert.equal(h.selected()[0].clippedToModelBounds,true,'2D Contour accepts the same edge-clipped selection as 3D Adaptive');
}
