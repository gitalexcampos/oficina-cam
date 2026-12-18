import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {curvedFace} from '../../../src/geometry/curved-faces.js';
import {faceOutline} from '../../../src/cam/2d/area.js';
import {selectedCavities} from '../../../src/cam/3d/cavity.js';
import {createSelectionGeometry} from '../../../src/geometry/selection-geometry.js';
import {normalize,generate} from '../../../src/cam/engine.js';

// Run the actual application's picking, selection-mode, input and restore
// handlers. Only DOM/rendering/scheduling are doubles; facet detection and CAM
// containment below use the production geometry implementations.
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
const triangleKey=t=>[t.slice(0,3),t.slice(3,6),t.slice(6,9)].map(p=>p.join(',')).sort().join('|');
const triangles=[];
for(const offset of [0,14])for(let x=0;x<8;x++){
 const z0=-((x-4)**2)/32,z1=-((x-3)**2)/32;
 triangles.push([offset+x,0,z0,offset+x+1,0,z1,offset+x+1,8,z1],[offset+x,0,z0,offset+x+1,8,z1,offset+x,8,z0]);
}
const model=normalize(triangles),left=Array.from({length:16},(_,i)=>i),right=left.map(i=>i+16);
const base={operation:'parallel',pathControl:'continuous',meshMode:'adaptive',faceSelectionMode:'curved',faceAngle:20,meshTolerance:.05,tool:'ball',diameter:1,flute:15,reach:null,taperAngle:4.18,step:.5,resolution:.5,feed:800,plunge:150,rpm:12000,safe:10,depth:1,allowance:0,marginX:0,marginY:0,top:0,bottomMargin:0,direction:'x',originAxis:'x+',originRef:'stock',originPoint:4,originZ:'stock-top',originX:0,originY:0,originZValue:0,limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'model-bottom',limitBottomOffset:0,areaMode:'stock',areaFaces:[]};
function element(){return {value:'0',checked:false,disabled:false,hidden:false,textContent:'',children:[],attributes:{},dataset:{},listeners:{},style:{},
 setAttribute(name,value){this.attributes[name]=value;},replaceChildren(...items){this.children=items;},append(...items){this.children.push(...items);},
 addEventListener(name,callback){(this.listeners[name]??=[]).push(callback);},dispatch(name){for(const callback of this.listeners[name]??[])callback({target:this});},
 click(){if(!this.disabled)this.onclick?.();},parentElement:{classList:{toggle(){}}}};}
function harness(){
 const nodes=new Map(),messages=[],strategy=element();
 const context={fixtureManager:null,model,operation:'parallel',profileTabPoints:[],pickingProfileTabs:false,selectedFaces:new Set(),cavitySelections:[],pickingArea:false,pickingZero:false,cavityWorker:null,
  faceProjection:([x,y,z])=>[20+10*x,120-10*y,z],pitch:Math.PI/2,yaw:0,version:0,worker:null,result:null,calculationTimer:0,
  entries:[],editingId:null,editingDirty:false,selectedOperationId:null,draftPending:false,projectDefaultParameters:structuredClone(base),projectRestoring:false,projectDirty:false,
  outlineModel:null,outlineKey:'',draftOutline:null,simulationOutlines:new WeakMap(),selectedCavities,faceOutline,curvedFace,
  ids:vm.runInNewContext(source.match(/,ids=(\[[^\n]*?\]);let model=/)[1]),setupIds:[],
  structuredClone,Math,Number,Array,Object,Set,Map,WeakMap,Error,console,
  $(id){if(!nodes.has(id))nodes.set(id,element());return nodes.get(id);},
  document:{createElement:element,querySelector(){return strategy;}},
  status(message,kind='info'){messages.push({message,kind});},markProjectChanged(){if(!context.projectRestoring)context.projectDirty=true;},
  workAxisAngle(){return 0;},setZeroPicking(active){context.pickingZero=active;},clearTimeout(){},
 };
 for(const name of ['cancelProgramRecalculation','updateMeshUI','updateToolUI','clearSimulation','updateOriginPreview','updateLimitsPreview','updateFacePreview','renderProgram','draw','setupChanged'])context[name]=()=>{};
 for(const [id,value] of Object.entries(base))if(context.ids.includes(id))context.$(id).value=value===null?'':String(value);
 context.$('smoothingTolerance').value='0.01'; // Match the optional field's HTML default.
 for(const key of ['shankDiameter','holderDiameter','holderLength'])context.$(key).value=''; // Optional assembly geometry starts unknown.
 // Match the form's initial edge count instead of the generic numeric zero.
 context.$('flutes').value='2';
 context.$('cavity-height-mode').value='auto';context.$('cavity-height').value='0';
 context.cadFaceLoops=[];context.projectSource=null;
 vm.createContext(context);
 const functions=['readParameters','captureProjectParameters','applyParameterInputs','cancelCavityDetection','cavityOutline','cavityHeightLabel','removeCavitySelection','draftFaceOutline','facePickerMode','updateProfileUI','updateAreaUI','setAreaPicking','visibleMeshHitAt','pickFaceAt','clearAreaSelection','leaveGeometrySelection','invalidate'];
 vm.runInContext(functions.map(appFunction).join('\n'),context);
 const events=source.split('\n').filter(line=>line.startsWith('for(const id of ids)$(id).addEventListener')||/^\s*\$\('(?:pick-curved-boundary|area-clear|areaMode)'\)\.(?:onclick|addEventListener)/.test(line));
 const cavityBinding=source.match(/^\s*\$\('pick-cavity'\)\.onclick=[\s\S]*?(?=^\s*\$\('area-clear'\)\.onclick=)/m)?.[0];
 assert.ok(cavityBinding);
 events.push(cavityBinding);
 assert.equal(events.length,5,'unified faces/cavities buttons, area change and parameter input handlers are installed');
 vm.runInContext(events.join('\n'),context);context.updateAreaUI();
 return {context,messages,selected:()=>[...context.selectedFaces].sort((a,b)=>a-b),click(x,y){context.pickFaceAt(20+10*x,120-10*y);}};
}

const h=harness(),c=h.context;
c.$('pick-curved-boundary').click();
assert.equal(c.$('areaMode').value,'faces');assert.equal(c.$('faceSelectionMode').value,'curved');assert.equal(c.pickingArea,true);
assert.equal(c.$('pick-curved-boundary').attributes['aria-pressed'],'true');assert.equal(c.$('pick-curved-boundary').textContent,'✓ Concluir faces');assert.equal(c.$('pick-cavity').attributes['aria-pressed'],'false');assert.equal(c.$('curved-face-fields').hidden,false);
h.click(2.3,3.1);assert.deepEqual(h.selected(),left,'one click grows the complete connected curved patch');assert.equal(c.draftPending,true);assert.equal(c.pickingArea,true);
h.click(16.3,3.1);assert.deepEqual(h.selected(),left.concat(right),'successive clicks add separate curved surfaces');
const allParameters=plain(c.captureProjectParameters());assert.equal(allParameters.faceSelectionMode,'curved');assert.equal(allParameters.faceAngle,20);
const oldVersion=c.version;h.click(11,4);assert.deepEqual(h.selected(),left.concat(right));assert.equal(c.version,oldVersion,'clicking empty space must not invalidate or replace a completed selection');assert.match(h.messages.at(-1).message,/superfície/);
h.click(2.3,3.1);assert.deepEqual(h.selected(),right,'clicking the selected patch again removes only that patch');h.click(2.3,3.1);

// The angle affects the next click, never re-grows existing geometry. Editing a
// draft selection cannot silently mutate the saved operation's indices.
c.entries=[{id:1,name:'Curvas salvas',parameters:structuredClone(allParameters)}];const savedBefore=plain(c.entries);
c.$('faceAngle').value='10';c.$('faceAngle').dispatch('input');assert.deepEqual(h.selected(),left.concat(right));assert.deepEqual(plain(c.entries),savedBefore);assert.equal(c.readParameters().faceAngle,10);
for(const invalid of ['', '0', '61', 'abc']){
 c.$('faceAngle').value=invalid;c.$('faceAngle').dispatch('input');const version=c.version;
 h.click(2.3,3.1);assert.deepEqual(h.selected(),left.concat(right));assert.equal(c.version,version);assert.match(h.messages.at(-1).message,/ângulo/i);
}
c.$('faceAngle').value='';assert.equal(c.captureProjectParameters().faceAngle,null,'unfinished numeric angles remain portable draft blanks');
c.$('faceAngle').value='20';c.$('faceAngle').dispatch('input');
const previousModel=c.model,previousProjection=c.faceProjection,versionBeforeFailure=c.version;
c.model={size:[1,4,3],triangles:[[2,0,-3,2,4,-3,2,4,0]]};c.faceProjection=([x,y,z])=>[20+10*y,120+10*z,x];
c.pickFaceAt(50,100);assert.match(h.messages.at(-1).message,/projeção XY/);assert.deepEqual(h.selected(),left.concat(right));assert.equal(c.version,versionBeforeFailure,'a geometrically unusable new surface preserves the completed selection');
c.model=previousModel;c.faceProjection=previousProjection;
c.$('pick-curved-boundary').click();assert.equal(c.pickingArea,false);assert.equal(c.$('pick-curved-boundary').attributes['aria-pressed'],'false');assert.deepEqual(h.selected(),left.concat(right));
c.$('pick-curved-boundary').click();c.leaveGeometrySelection();assert.equal(c.pickingArea,false);assert.deepEqual(h.selected(),left.concat(right),'leaving the geometry panel completes selection without clearing it');
c.cavitySelections=[{planeZ:0,seed:[3,3],loops:[[[1,1],[5,1],[5,5],[1,5]]],bounds:{min:[1,1],max:[5,5]}}];
c.$('area-clear').click();assert.deepEqual(h.selected(),[]);assert.deepEqual(plain(c.cavitySelections),[]);assert.deepEqual(plain(c.entries),savedBefore);assert.equal(c.$('areaMode').value,'faces');assert.equal(c.$('faceSelectionMode').value,'curved');assert.equal(c.$('area-clear').disabled,true);

// Actual restore/capture paths preserve each operation's choices and exact
// selected indices. Opening an older operation resets the next-pick defaults.
c.applyParameterInputs({...allParameters,faceAngle:31});c.updateAreaUI();assert.deepEqual(h.selected(),left.concat(right));assert.equal(c.$('faceAngle').value,'31');assert.equal(c.$('faceSelectionMode').value,'curved');assert.equal(c.pickingArea,false);
const restored=plain(c.captureProjectParameters());assert.equal(restored.faceAngle,31);assert.deepEqual(restored.areaFaces,left.concat(right));
const legacy={...allParameters};delete legacy.faceSelectionMode;delete legacy.faceAngle;c.applyParameterInputs(legacy);c.updateAreaUI();
assert.equal(c.$('faceSelectionMode').value,'curved');assert.equal(c.$('faceAngle').value,'20');assert.equal(c.$('curved-face-fields').hidden,false);assert.deepEqual(h.selected(),left.concat(right),'legacy picker defaults must not discard already stored faces');
c.applyParameterInputs({...allParameters,faceAngle:null});assert.equal(c.$('faceAngle').value,'');assert.equal(c.captureProjectParameters().faceAngle,null);

// Legacy mode metadata does not keep an obsolete planar-only picker active.
// The same command selects flat patches and follows the curved test surface.
for(const mode of ['planar','curved']){
 const legacyParameters={...allParameters,faceSelectionMode:mode,areaFaces:[]};
 const trial=harness(),d=trial.context;d.applyParameterInputs(legacyParameters);d.updateAreaUI();
 assert.equal(d.$('faceSelectionMode').value,'curved');assert.equal(d.readParameters().faceSelectionMode,'curved');
 d.$('pick-curved-boundary').click();trial.click(2.3,3.1);assert.deepEqual(trial.selected(),left,'old planar metadata still selects a complete curved patch');
}
{
 const flat=harness(),d=flat.context;d.model={size:[8,8,1],triangles:[[0,0,0,8,0,0,8,8,0],[0,0,0,8,8,0,0,8,0]]};
 d.$('pick-curved-boundary').click();flat.click(2.3,3.1);assert.deepEqual(flat.selected(),[0,1],'the unified picker also grows a connected planar face');
 flat.click(2.3,3.1);assert.deepEqual(flat.selected(),[],'clicking a selected flat face removes its whole patch');
 d.$('pick-curved-boundary').click();assert.equal(d.$('pick-curved-boundary').textContent,'◒ Limitar por faces');
 const html=fs.readFileSync('src/index.html','utf8');
 assert.doesNotMatch(html,/id="pick-boundary"/,'the redundant planar-only control is removed');
 assert.ok(html.includes('>◒ Limitar por faces</button>'));
}

// No screen-space bounding rectangle is used by machining. Query and sample
// the generated cutting segments against the true union of both selected
// projections; the gap remains excluded even where rows cross between patches.
const geometry=createSelectionGeometry(model,allParameters);assert(geometry.query(4,4).distance>0);assert(geometry.query(18,4).distance>0);assert(geometry.query(11,4).distance<0);
const result=generate(model,allParameters);assert(result.paths.length>1);let checked=0,cutLeft=false,cutRight=false;
for(const row of result.paths)for(let i=1;i<row.length;i++)for(let j=0;j<=4;j++){
 const t=j/4,x=row[i-1][0]+(row[i][0]-row[i-1][0])*t,y=row[i-1][1]+(row[i][1]-row[i-1][1])*t;
 assert(geometry.query(x,y).distance>=allParameters.diameter/2-1e-6,'full cutting footprint must stay in the two selected curved projections');
 cutLeft||=x<8;cutRight||=x>14;checked++;
}
assert(cutLeft&&cutRight&&checked>20,'both selected patches produce bounded cuts');
assert.deepEqual(model.triangles.map(triangleKey),normalize(triangles).triangles.map(triangleKey),'selection and calculation never modify the source surface');
console.log('PASS: curved-face UI multi-selection/toggle, unified planar/curved picking, immutable saved regions, angle errors, clear/exit, legacy restore defaults and real parallel containment across disconnected curved surfaces.',{checked,passes:result.paths.length});
