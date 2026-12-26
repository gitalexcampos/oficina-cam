import assert from 'node:assert/strict';
import {normalize,rotateModel,generate,gcodeLines} from '../../../src/cam/engine.js';
import {defaultLibraryTools} from '../../../src/tools/tool-library.js';
import {serializeProject,parseProject,PROJECT_FORMAT,PROJECT_VERSION,PROJECT_MAX_BYTES} from '../../../src/projects/project.js';
import {createSelectionGeometry} from '../../../src/geometry/selection-geometry.js';
import {dxfPaths,dxfStockModel,prepareDXFDrawing,readDXF} from '../../../src/importers/dxf.js';
import {rotateOperationRegions} from '../../../src/projects/setup-update.js';

const model=normalize([[13.123456789,7.987654321,20,43.987654321,7.987654321,29.123456789,43.987654321,41.234567891,29.123456789],[13.123456789,7.987654321,20,43.987654321,41.234567891,29.123456789,13.123456789,41.234567891,20]]);
const base={operation:'parallel',pathControl:'continuous',tool:'ball',diameter:4,flute:15,step:1,resolution:.5,feed:800,plunge:150,rpm:12000,safe:12,depth:2,allowance:.2,marginX:1,marginY:2,top:0,bottomMargin:0,direction:'x',meshMode:'adaptive',meshTolerance:.1,originAxis:'y-',originRef:'stock',originPoint:4,originZ:'stock-top',originX:0,originY:0,originZValue:0,limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'model-bottom',limitBottomOffset:0,areaMode:'stock',areaFaces:[]};
const cavity={planeZ:-1,seed:[3,3],loops:[[[1,1],[5,1],[5,5],[1,5]],[[2,2],[2,2.5],[2.5,2.5],[2.5,2]]],bounds:{min:[1,1],max:[5,5]},clippedToModelBounds:true};
const state={name:'Peça com cavidades',modelName:'Peça.stl',originalModel:model,rotation:[20,-15,30],setup:{marginX:1,marginY:2,bottomMargin:0,top:0,originRef:'stock',originPoint:4,originZ:'stock-top',originAxis:'y-'},source:{key:'stl-123abc',name:'Peça.stl',size:1024,lastModified:1731000000000},draft:{parameters:{...base,pathControl:'exact',meshTolerance:null,areaMode:'cavity',areaCavities:[cavity],cavityHeightMode:'manual',cavityHeight:-1},name:'Acabamento atual',toolNumber:2,editingId:20,editingDirty:true,pending:true,needsAreaReview:true,rotationInputs:[90,null,15],rotationPending:true},operations:[{id:10,name:'Desbaste',toolNumber:1,selected:false,parameters:{...base,operation:'rough',tool:'flat',areaMode:'faces',areaFaces:[0]},result:{paths:[[[0,0,0],[2,2,-1]]]}},{id:20,name:'Acabamento',toolNumber:2,selected:true,parameters:{...base,pathControl:'exact',areaMode:'cavity',areaCavities:[cavity]},needsAreaReview:true}],tools:defaultLibraryTools(),view:{yaw:-.4,pitch:.8,zoom:1.5,panX:2,panY:3,showPath:true,showLimits:false,simulationQuality:'finish',simulationView:'stock',simulationSpeed:50,lighting:'raking',lightAngle:315,contrast:60,showTool:false}};
const raw=serializeProject(state),saved=JSON.parse(raw),opened=parseProject(raw);
// A normal single-setup autosave should produce the exact same project on
// browsers with and without the typed-array base64 method. Cross chunk boundaries.
{
 const dense={...state,originalModel:{...model,triangles:Array.from({length:1152},(_,i)=>model.triangles[i%2])}};
 const descriptor=Object.getOwnPropertyDescriptor(Uint8Array.prototype,'toBase64');
 let calls=0;
 try{
  Object.defineProperty(Uint8Array.prototype,'toBase64',{configurable:true,value(){
   calls++;return descriptor?.value?descriptor.value.call(this):Buffer.from(this).toString('base64');
  }});
  const accelerated=serializeProject(dense);assert.equal(calls,1);
  delete Uint8Array.prototype.toBase64;
  assert.equal(serializeProject(dense),accelerated);
  assert.deepEqual(parseProject(accelerated).originalModel.triangles,dense.originalModel.triangles);
 }finally{
  if(descriptor)Object.defineProperty(Uint8Array.prototype,'toBase64',descriptor);
  else delete Uint8Array.prototype.toBase64;
 }
}

for(const simulationMaterial of ['default','wood','walnut','oak','pine','ipe','peroba','mdf','plywood','aluminum','graphite','steel']){
 const materialProject=parseProject(serializeProject({...state,view:{...state.view,simulationMaterial}}));
 assert.equal(materialProject.view.simulationMaterial,simulationMaterial,'appearance survives a portable project round-trip');
 assert.deepEqual(materialProject.operations,opened.operations,'appearance cannot change machining parameters');
 assert.deepEqual(materialProject.originalModel,opened.originalModel);
}
assert.equal(opened.view.simulationMaterial,undefined,'legacy projects retain the original appearance fallback');
assert.throws(()=>serializeProject({...state,view:{...state.view,simulationMaterial:'unsupported'}}),/simulationMaterial/);
const reachState=structuredClone(state);reachState.draft.parameters.reach=null;reachState.operations[0].parameters.reach=30;reachState.operations[1].parameters.reach=35;reachState.tools[0].reach=30;
const reachOpened=parseProject(serializeProject(reachState));assert.equal(reachOpened.draft.parameters.reach,null);assert.equal(reachOpened.operations[0].parameters.reach,30);assert.equal(reachOpened.operations[1].parameters.reach,35);assert.equal(reachOpened.tools[0].reach,30);assert.equal(opened.operations[0].parameters.reach,undefined,'old projects keep reach unspecified');
assert.equal(saved.format,PROJECT_FORMAT);assert.equal(saved.version,PROJECT_VERSION);
assert.equal(saved.model.encoding,'triangles-f64le-base64');assert.equal(saved.model.triangleCount,2);
assert.deepEqual(opened.originalModel,model,'Float64 geometry must round-trip exactly without float32 STL quantization');
assert.deepEqual(rotateModel(opened.originalModel,opened.rotation),rotateModel(model,state.rotation),'restored orientation uses the embedded original mesh');
assert.deepEqual(opened.setup,state.setup);assert.deepEqual(opened.draft,{...state.draft,parameters:{...state.draft.parameters,pathControl:'continuous',meshMode:'adaptive',flutes:2}});assert.deepEqual(opened.tools,state.tools);assert.deepEqual(opened.view,state.view);assert.deepEqual(opened.source,state.source);
// One geometry snapshot makes the document portable. Source metadata locates
// an optional future refresh; it cannot replace or duplicate the saved mesh.
assert.equal(Object.hasOwn(saved,'originalModel'),false);assert.equal(Object.hasOwn(saved,'stl'),false);
assert.equal((raw.match(/triangles-f64le-base64/g)??[]).length,1,'the complete original mesh is encoded once');
assert.equal(atob(saved.model.data).length,model.triangles.length*9*8,'all original coordinates are embedded as Float64');
for(const source of [undefined,null,{...state.source,key:'from-another-computer',name:'renamed-or-moved.stl',size:1,lastModified:0}]){
 const portable=parseProject(serializeProject({...state,source}));
 assert.deepEqual(portable.originalModel,model,'missing or unrelated external metadata cannot change the embedded STL');
 assert.deepEqual(portable.operations,opened.operations);assert.deepEqual(portable.draft,opened.draft);assert.deepEqual(portable.rotation,opened.rotation);
}
{
 const localHandle={kind:'file',getFile(){throw Error('The original STL must not be read to save/open a project.');}};
 const external={...state.source,path:'C:\\other-pc\\original.stl',handle:localHandle};
 const portable=serializeProject({...state,source:external,sourceHandle:localHandle,linkedSTLHandle:localHandle,stl:'extra copy must not be stored'});
 assert.equal(portable,raw,'local paths, browser handles and redundant STL copies are excluded');
 assert.deepEqual(parseProject(portable).originalModel,model);
 const revisedModel=normalize([[0,0,0,6,0,2,6,4,2],[0,0,0,6,4,2,0,4,0]]),updated=serializeProject({...state,originalModel:revisedModel});
 assert.deepEqual(parseProject(updated).originalModel,revisedModel,'saving after an explicit model refresh embeds the replacement geometry');
 assert.notEqual(JSON.parse(updated).model.data,saved.model.data);assert.deepEqual(parseProject(raw).originalModel,model,'the earlier document retains its own snapshot');
 assert.equal((updated.match(/triangles-f64le-base64/g)??[]).length,1,'updating replaces the embedded mesh rather than appending another copy');
}
// Edge counts belong to each tool snapshot, not the same-number library entry.
for(const flutes of [1,2,3,12]){
 const configured=structuredClone(state);configured.draft.parameters.flutes=flutes;configured.operations[0].parameters.flutes=flutes;configured.operations[1].parameters.flutes=2;configured.tools[0].flutes=flutes;
 const encoded=serializeProject(configured),roundTrip=parseProject(encoded);
 assert.equal(roundTrip.draft.parameters.flutes,flutes);assert.equal(roundTrip.operations[0].parameters.flutes,flutes);assert.equal(roundTrip.operations[1].parameters.flutes,2);assert.equal(roundTrip.tools[0].flutes,flutes);
 assert.equal(roundTrip.operations[0].parameters.feed,state.operations[0].parameters.feed,'persisting cutting edges never reapplies a material preset');
 assert.equal(serializeProject(roundTrip),encoded,'cutting-edge counts preserve deterministic save/open/save');
}
for(const version of [1,PROJECT_VERSION]){
 const legacy=JSON.parse(raw);legacy.version=version;for(const item of [legacy.draft,...legacy.operations])delete item.parameters.flutes;for(const tool of legacy.tools)delete tool.flutes;
 const migrated=parseProject(JSON.stringify(legacy));assert.ok([migrated.draft,...migrated.operations].every(item=>item.parameters.flutes===2));assert.ok(migrated.tools.every(tool=>tool.flutes===2));
 assert.deepEqual(migrated.operations.map(item=>item.parameters.feed),state.operations.map(item=>item.parameters.feed));
}
assert.equal(Object.hasOwn(state.draft.parameters,'flutes'),false,'migration does not mutate the live legacy draft');
// Library IDs are optional local preset links, never authoritative tool data.
for(const libraryToolId of ['default-flat-4-15','local_tool_2','a'.repeat(80),'',null]){
 const linked=structuredClone(state);linked.draft.parameters.libraryToolId=libraryToolId;linked.operations[0].parameters.libraryToolId=libraryToolId;
 const encoded=serializeProject(linked),roundTrip=parseProject(encoded);assert.equal(roundTrip.draft.parameters.libraryToolId,libraryToolId);assert.equal(roundTrip.operations[0].parameters.libraryToolId,libraryToolId);
 assert.equal(Object.hasOwn(roundTrip.operations[1].parameters,'libraryToolId'),false,'another operation does not acquire this link');assert.equal(roundTrip.operations[0].parameters.feed,state.operations[0].parameters.feed);assert.equal(roundTrip.operations[0].parameters.diameter,state.operations[0].parameters.diameter,'a link matching a differently configured library entry does not override the operation');assert.deepEqual(roundTrip.tools,state.tools);
 assert.equal(serializeProject(roundTrip),encoded,'library links remain portable metadata');
}
for(const version of [1,PROJECT_VERSION]){const legacy=JSON.parse(raw);legacy.version=version;const migrated=parseProject(JSON.stringify(legacy));assert.ok([migrated.draft,...migrated.operations].every(item=>!Object.hasOwn(item.parameters,'libraryToolId')),'legacy operations remain unlinked');}
// Autosave must preserve a temporarily emptied cutting-edge field. The blank
// remains explicit in the editable draft and never becomes an assumed two.
const blankFlutesState=structuredClone(state);blankFlutesState.draft.parameters.flutes=null;
const blankFlutesRaw=serializeProject(blankFlutesState),blankFlutesOpened=parseProject(blankFlutesRaw);
assert.equal(JSON.parse(blankFlutesRaw).draft.parameters.flutes,null);
assert.equal(blankFlutesOpened.draft.parameters.flutes,null);
assert.equal(blankFlutesOpened.draft.editingDirty,true);assert.equal(blankFlutesOpened.draft.pending,true);
assert.deepEqual(blankFlutesOpened.operations,opened.operations,'an unfinished draft does not change saved operations');
assert.deepEqual(blankFlutesOpened.tools,opened.tools,'an unfinished draft does not change project tool snapshots');
assert.deepEqual(blankFlutesOpened.originalModel,model);
assert.equal(serializeProject(blankFlutesOpened),blankFlutesRaw,'blank drafts survive repeated autosave/open cycles');
assert.equal(blankFlutesState.draft.parameters.flutes,null,'saving does not repair the live input silently');
assert.throws(()=>generate(blankFlutesOpened.originalModel,blankFlutesOpened.draft.parameters),/Número de cortes/,'a blank draft can be saved but cannot calculate a toolpath');
const fingerprint='0123456789abcdef'.repeat(4),fingerprintedRaw=serializeProject({...state,source:{...state.source,fingerprint}});
// The embedded mesh remains authoritative while a CAD application is closed or
// on another computer. A link is bounded provenance; native credentials and
// connection state cannot become portable project data.
{
 const solidcraft={documentId:'session-123-1',bodyId:JSON.stringify([12,'Peça principal']),documentName:'Montagem',bodyName:'Peça principal',revision:25,automatic:true};
 const linkedSource={...state.source,fingerprint,solidcraft},linkedRaw=serializeProject({...state,source:linkedSource}),linked=parseProject(linkedRaw);
 assert.deepEqual(linked.source,linkedSource);
 assert.deepEqual(linked.originalModel,opened.originalModel);
 assert.deepEqual(linked.operations,opened.operations,'linking CAD preserves operation parameters and does not serialize cached paths');
 assert.deepEqual(linked.setup,opened.setup);assert.deepEqual(linked.rotation,opened.rotation);assert.deepEqual(linked.draft,opened.draft);
 assert.equal(serializeProject(linked),linkedRaw,'CAD metadata has stable repeated serialization');
 const documentKey='file-sha256:'+'0123456789abcdef'.repeat(4),persistentMetadata={...solidcraft,documentKey};
 const persistentRaw=serializeProject({...state,source:{...linkedSource,solidcraft:persistentMetadata}}),persistent=parseProject(persistentRaw);
 assert.deepEqual(persistent.source.solidcraft,persistentMetadata,'saved-file identity survives closing and reopening the project');
 assert.deepEqual(persistent.originalModel,linked.originalModel);assert.deepEqual(persistent.operations,linked.operations);
 assert.equal(serializeProject(persistent),persistentRaw,'saved-file identity has deterministic serialization');
 assert.equal(Object.hasOwn(linked.source.solidcraft,'documentKey'),false,'legacy CAD references remain valid without a persistent document key');
 assert.equal(serializeProject(parseProject(linkedRaw)),linkedRaw,'adding optional saved-file identity does not rewrite older references');
 for(const documentKey of [null,undefined,1,true,[],{},'','file-sha256:','file-sha256:'+'a'.repeat(63),'file-sha256:'+'a'.repeat(65),'file-sha256:'+'A'.repeat(64),'file-sha256:'+'g'.repeat(64),'sha256:'+'a'.repeat(64),'C:/private/design.scad','https://example.com/design','file-sha256:'+'a'.repeat(64)+'\n']){
  const invalidMetadata={...solidcraft,documentKey};
  assert.throws(()=>serializeProject({...state,source:{...state.source,solidcraft:invalidMetadata}}),/persistente do SolidCraft/,'save rejects a malformed or raw-path document identity');
  if(documentKey!==undefined){const invalid=JSON.parse(raw);invalid.source.solidcraft=invalidMetadata;assert.throws(()=>parseProject(JSON.stringify(invalid)),/persistente do SolidCraft/,'open rejects invalid persistent identity');}
 }
 const privatePersistent=JSON.parse(persistentRaw);Object.assign(privatePersistent.source.solidcraft,{path:'C:/private/design.scad',token:'secret',endpoint:'127.0.0.1:27878'});
 assert.equal(serializeProject(parseProject(JSON.stringify(privatePersistent))),persistentRaw,'persistent linking never serializes raw path, token or endpoint');
 for(const automatic of [undefined,false,true]){
  const metadata={...solidcraft};if(automatic===undefined)delete metadata.automatic;else metadata.automatic=automatic;
  const roundTrip=parseProject(serializeProject({...state,source:{...state.source,solidcraft:metadata}}));
  assert.deepEqual(roundTrip.source.solidcraft,metadata,'an absent automatic preference is not silently enabled');
 }
 const privateData={token:'secret-token',path:'C:/private/design.scad',endpoint:'127.0.0.1:27878',connected:true};
 const privateSource={...linkedSource,...privateData,solidcraft:{...solidcraft,...privateData}};
 assert.equal(serializeProject({...state,source:privateSource}),linkedRaw,'whitelist excludes credentials, local paths and connection state');
 const injected=JSON.parse(linkedRaw);Object.assign(injected.source.solidcraft,privateData);Object.assign(injected.source,privateData);
 assert.deepEqual(parseProject(JSON.stringify(injected)).source,linkedSource,'opening cannot restore serialized native authority');
 const badMetadata=[null,[],1,'SolidCraft',{},...['documentId','bodyId','documentName','bodyName'].flatMap(key=>['',' ',7,null,[],{},'bad\ntext','bad\ttext','bad\u007ftext','x'.repeat(key==='bodyId'?601:key==='documentId'?257:256)].map(value=>({...solidcraft,[key]:value}))),...[-1,.5,NaN,Infinity,Number.MAX_SAFE_INTEGER+1,'25',null,true].map(revision=>({...solidcraft,revision})),...[null,0,1,'true',[],{}].map(automatic=>({...solidcraft,automatic}))];
 for(const metadata of badMetadata){
  assert.throws(()=>serializeProject({...state,source:{...state.source,solidcraft:metadata}}),/SolidCraft/);
  const invalid=JSON.parse(raw);invalid.source.solidcraft=metadata;
  assert.throws(()=>parseProject(JSON.stringify(invalid)),/SolidCraft/);
 }
 const boundary={...solidcraft,documentId:'d'.repeat(256),bodyId:'b'.repeat(600),documentName:'n'.repeat(255),bodyName:'n'.repeat(255),revision:Number.MAX_SAFE_INTEGER};
 assert.deepEqual(parseProject(serializeProject({...state,source:{...state.source,solidcraft:boundary}})).source.solidcraft,boundary);
 for(const version of [1,PROJECT_VERSION]){
  const legacy=JSON.parse(raw);legacy.version=version;
  assert.equal(Object.hasOwn(parseProject(JSON.stringify(legacy)).source,'solidcraft'),false);
  assert.equal(serializeProject(parseProject(JSON.stringify(legacy))),raw,'legacy project metadata remains equivalent');
 }
}
assert.equal(parseProject(fingerprintedRaw).source.fingerprint,fingerprint,'optional SHA-256 survives portable save/open');
assert.equal(serializeProject(parseProject(fingerprintedRaw)),fingerprintedRaw,'SHA-256 reference remains stable across repeated saves');
for(const version of [1,PROJECT_VERSION]){const oldSource=JSON.parse(raw);oldSource.version=version;assert.equal(Object.hasOwn(parseProject(JSON.stringify(oldSource)).source,'fingerprint'),false,'legacy source references remain valid without a hash');}
for(const invalid of ['',null,1,true,'a'.repeat(63),'a'.repeat(65),'g'.repeat(64),'A'.repeat(64),[fingerprint],{hash:fingerprint}]){
 assert.throws(()=>serializeProject({...state,source:{...state.source,fingerprint:invalid}}),/Assinatura do STL inválida/,'save rejects a malformed fingerprint');
 const malformed=JSON.parse(raw);malformed.source.fingerprint=invalid;
 assert.throws(()=>parseProject(JSON.stringify(malformed)),/Assinatura do STL inválida/,'open rejects a malformed fingerprint');
}
assert.deepEqual(saved.operations.map(o=>o.selected),[false,true],'checked operation selection is written to the project');
assert.deepEqual(opened.operations.map(o=>o.selected),[false,true],'checked operation selection survives opening on another computer');
assert.deepEqual(opened.operations.map(o=>o.id),[10,20]);assert.equal(opened.operations[1].parameters.areaCavities[0].loops.length,2,'cavity island preserved');
assert(!('result' in saved.operations[0]));assert(!('result' in opened.operations[0]));assert(!raw.includes('paths'),'no previous toolpath survives serialization');
assert.deepEqual(parseProject('\uFEFF'+raw),opened,'UTF-8 BOM accepted');
assert.equal(serializeProject(opened),raw,'save/open/save is deterministic');
assert.equal(opened.draft.parameters.meshTolerance,null,'unfinished numeric fields preserved');
assert.equal(saved.draft.pending,true);assert.equal(opened.draft.pending,true,'a configured draft keeps its pending state across computers');
assert.equal(parseProject(serializeProject({...state,draft:{...state.draft,pending:false}})).draft.pending,false,'a clean draft remains clean');
assert.equal(saved.draft.parameters.pathControl,'continuous');assert.equal(opened.draft.parameters.pathControl,'continuous','draft uses the application motion mode');
assert.deepEqual(saved.operations.map(o=>o.parameters.pathControl),['continuous','continuous']);
assert.deepEqual(opened.operations.map(o=>o.parameters.pathControl),['continuous','continuous']);
// Legacy strategies migrate without changing tolerance, step, support grid or selection.
for(const version of [1,PROJECT_VERSION])for(const operation of ['parallel','rough','face','contours2d','adaptive3d']){
 const legacy=JSON.parse(raw);legacy.version=version;
 for(const item of [legacy.draft,...legacy.operations])Object.assign(item.parameters,{operation,pathControl:'exact',meshMode:'fixed',meshTolerance:.01,step:.1,resolution:.75});
 const migrated=parseProject(JSON.stringify(legacy));
 for(const item of [migrated.draft,...migrated.operations]){
  assert.equal(item.parameters.pathControl,'continuous');assert.equal(item.parameters.meshMode,'adaptive');
  assert.equal(item.parameters.meshTolerance,.01);assert.equal(item.parameters.step,.1);assert.equal(item.parameters.resolution,.75);
  assert.equal('result' in item,false);assert.equal('paths' in item.parameters,false);
 }
 assert.deepEqual(migrated.operations.map(item=>item.selected),[false,true]);
 const savedAgain=serializeProject(migrated);assert.equal(serializeProject(parseProject(savedAgain)),savedAgain);
}
for(const version of [1,PROJECT_VERSION]){
 const legacy=JSON.parse(raw);legacy.version=version;
 for(const item of [legacy.draft,...legacy.operations]){delete item.parameters.pathControl;delete item.parameters.meshMode;}
 const imported=parseProject(JSON.stringify(legacy));
 for(const item of [imported.draft,...imported.operations]){
  assert.equal(item.parameters.pathControl,'continuous');assert.equal(item.parameters.meshMode,'adaptive');
 }
}
assert.equal(state.draft.parameters.pathControl,'exact','serialization never changes the live input draft');
for(const version of [1,PROJECT_VERSION]){const older=JSON.parse(raw);older.version=version;delete older.draft.pending;assert.equal(parseProject(JSON.stringify(older)).draft.pending,false,'older projects do not create a spurious draft prompt');for(const entry of older.operations)delete entry.selected;assert.deepEqual(parseProject(JSON.stringify(older)).operations.map(o=>o.selected),[true,true],'projects before checkboxes select every saved operation');}
for(const toolNumber of [null,0,1000,1.5])assert.equal(parseProject(serializeProject({...state,draft:{...state.draft,toolNumber}})).draft.toolNumber,toolNumber,'unfinished tool number remains editable');

// Source-less examples and old in-memory entries can be saved without STL bytes.
const oldShape={...state,source:null,operations:[{id:10,name:'Operação pronta',toolNumber:2,result:{p:{...base,pathControl:'exact',meshMode:'fixed'},paths:[[[0,0,0],[1,1,0]]]}}],draft:{...state.draft,editingId:null},tools:[state.tools[0],{...state.tools[0],id:'another-version',feed:1000}]};
const oldOpened=parseProject(serializeProject(oldShape));assert.equal(oldOpened.operations[0].selected,true,'old in-memory operation shape defaults to selected');assert.equal(oldOpened.source,null);assert.deepEqual(oldOpened.operations[0].parameters,{...base,flutes:2});assert.equal(oldOpened.tools[1].feed,1000,'tool snapshots with reused T numbers remain independent');
const recalculated=generate(oldOpened.originalModel,oldOpened.operations[0].parameters);assert(recalculated.paths.length>0,'restored parameters can generate a new toolpath');
assert.equal(recalculated.mesh.mode,'adaptive');const rebuiltNC=[...gcodeLines(recalculated)];assert.ok(rebuiltNC.includes('G54 G64'));assert.equal(rebuiltNC.some(line=>/(?:^|\s)G61(?:\s|$)/.test(line)),false,'legacy exact-stop projects recalculate/export in G64');
assert.notEqual(opened.operations[0].parameters,state.operations[0].parameters);opened.operations[0].parameters.feed=1;assert.equal(state.operations[0].parameters.feed,800,'opened data is independent');

// Two disconnected curved patches are an explicit union of STL facets. The
// picker preferences belong to each operation, while the actual chosen facets
// stay authoritative; restoring a project must not grow a new selection.
const curveTriangles=[];
for(const start of [0,10])for(let x=0;x<4;x++){
 const z0=-((x-2)**2)/4,z1=-((x-1)**2)/4;
 curveTriangles.push([start+x,0,z0,start+x+1,0,z1,start+x+1,4,z1],[start+x,0,z0,start+x+1,4,z1,start+x,4,z0]);
}
const curveModel=normalize(curveTriangles),curveFaces=curveTriangles.map((_,index)=>index),curveState={...state,originalModel:curveModel,rotation:[0,0,0],draft:{...state.draft,editingId:null,parameters:{...base,areaMode:'faces',areaFaces:curveFaces,faceSelectionMode:'curved',faceAngle:25}},operations:[{id:10,name:'Curvas juntas',toolNumber:1,parameters:{...base,areaMode:'faces',areaFaces:curveFaces,faceSelectionMode:'curved',faceAngle:12}},{id:20,name:'Outra região',toolNumber:2,parameters:{...base,areaMode:'faces',areaFaces:[0,1],faceSelectionMode:'planar',faceAngle:20}}]};
const curveRaw=serializeProject(curveState),curveOpened=parseProject(curveRaw);
assert.equal(curveOpened.draft.parameters.faceSelectionMode,'curved');assert.equal(curveOpened.draft.parameters.faceAngle,25);
assert.deepEqual(curveOpened.operations.map(item=>[item.parameters.faceSelectionMode,item.parameters.faceAngle]),[['curved',12],['planar',20]],'picker preferences remain per operation');
assert.deepEqual(curveOpened.operations[0].parameters.areaFaces,curveFaces,'all noncoplanar facets survive portable save/open');
assert.equal(serializeProject(curveOpened),curveRaw,'curved selections retain deterministic round-trip');
const curveGeometry=createSelectionGeometry(curveOpened.originalModel,curveOpened.operations[0].parameters);
assert(curveGeometry.query(2,2).distance>0);assert(curveGeometry.query(12,2).distance>0);assert(curveGeometry.query(7,2).distance<0,'saving multiple curved regions must not fill their intervening gap');
curveOpened.operations[0].parameters.areaFaces.pop();curveOpened.operations[0].parameters.faceAngle=30;
assert.equal(curveState.operations[0].parameters.areaFaces.length,curveFaces.length);assert.equal(curveState.operations[0].parameters.faceAngle,12);assert.equal(curveOpened.operations[1].parameters.faceAngle,20,'edited picker preferences cannot change another operation');
const blankAngle=structuredClone(curveState);blankAngle.draft.parameters.faceAngle=null;
assert.equal(parseProject(serializeProject(blankAngle)).draft.parameters.faceAngle,null,'an unfinished picker angle is not replaced while saving a draft');
for(const version of [1,PROJECT_VERSION]){const legacy=JSON.parse(raw);legacy.version=version;const legacyOpened=parseProject(JSON.stringify(legacy));for(const item of [legacyOpened.draft,...legacyOpened.operations]){assert.equal(item.parameters.faceSelectionMode,undefined);assert.equal(item.parameters.faceAngle,undefined);}}

const rejects=(change,pattern=/inválid|reconhecid|não confere|não existe|repetid|até 20|muito grand/i)=>{const value=JSON.parse(raw);change(value);assert.throws(()=>parseProject(JSON.stringify(value)),pattern);};
for(const libraryToolId of ['../tool','https://example.com/tool','tool/name','C:\\tool','two words','á','a'.repeat(81),2,true,[],{},'bad\nlink']){
 rejects(v=>v.draft.parameters.libraryToolId=libraryToolId,/Vínculo da ferramenta/);rejects(v=>v.operations[0].parameters.libraryToolId=libraryToolId,/Vínculo da ferramenta/);
 assert.throws(()=>serializeProject({...state,draft:{...state.draft,parameters:{...state.draft.parameters,libraryToolId}}}),/Vínculo da ferramenta/);
 assert.throws(()=>serializeProject({...state,operations:state.operations.map((entry,index)=>index===0?{...entry,parameters:{...entry.parameters,libraryToolId}}:entry)}),/Vínculo da ferramenta/);
}
for(const flutes of [0,13,-1,1.5,null,'2',true,[],{},NaN,Infinity]){
 // JSON has no NaN/Infinity: stringifying either yields null, which is a valid
 // unfinished draft. Direct in-memory serialization still rejects both.
 if(flutes!==null){
  if(typeof flutes!=='number'||Number.isFinite(flutes))rejects(v=>v.draft.parameters.flutes=flutes,/Número de cortes/);
  assert.throws(()=>serializeProject({...state,draft:{...state.draft,parameters:{...state.draft.parameters,flutes}}}),/Número de cortes/);
 }
 rejects(v=>v.operations[0].parameters.flutes=flutes,/Número de cortes/);rejects(v=>v.tools[0].flutes=flutes,/Número de cortes/);
 assert.throws(()=>serializeProject({...state,operations:state.operations.map((entry,index)=>index===0?{...entry,parameters:{...entry.parameters,flutes}}:entry)}),/Número de cortes/);
}
for(const faceAngle of [0,60.01,-1,'20',true,[],{}]){
 rejects(v=>v.draft.parameters.faceAngle=faceAngle,/faceAngle/);rejects(v=>v.operations[0].parameters.faceAngle=faceAngle,/faceAngle/);
 assert.throws(()=>serializeProject({...curveState,draft:{...curveState.draft,parameters:{...curveState.draft.parameters,faceAngle}}}),/faceAngle/);
}
for(const faceAngle of [1,20,60])assert.equal(parseProject(serializeProject({...curveState,draft:{...curveState.draft,parameters:{...curveState.draft.parameters,faceAngle}}})).draft.parameters.faceAngle,faceAngle);
for(const faceSelectionMode of ['',null,'surface',1,true,[],{}]){
 rejects(v=>v.draft.parameters.faceSelectionMode=faceSelectionMode,/faceSelectionMode/);rejects(v=>v.operations[0].parameters.faceSelectionMode=faceSelectionMode,/faceSelectionMode/);
 assert.throws(()=>serializeProject({...curveState,draft:{...curveState.draft,parameters:{...curveState.draft.parameters,faceSelectionMode}}}),/faceSelectionMode/);
}
assert.throws(()=>parseProject('{'),/JSON/);assert.throws(()=>parseProject('[]'),/inválido/);assert.throws(()=>parseProject('x'.repeat(PROJECT_MAX_BYTES+1)),/64 MB/);
for(const invalid of ['G64','G61','',1,null]){
 rejects(v=>v.draft.parameters.pathControl=invalid,/pathControl.*inválido/);
 rejects(v=>v.operations[0].parameters.pathControl=invalid,/pathControl.*inválido/);
 assert.throws(()=>serializeProject({...state,draft:{...state.draft,parameters:{...state.draft.parameters,pathControl:invalid}}}),/pathControl.*inválido/);
}
for(const invalid of ['tolerance','',1,null]){
 rejects(v=>v.draft.parameters.meshMode=invalid,/meshMode.*inválido/);
 rejects(v=>v.operations[0].parameters.meshMode=invalid,/meshMode.*inválido/);
 assert.throws(()=>serializeProject({...state,draft:{...state.draft,parameters:{...state.draft.parameters,meshMode:invalid}}}),/meshMode.*inválido/);
}
for(const pending of [null,0,1,'true','false',[],{}]){
 rejects(v=>v.draft.pending=pending,/Operação atual pendente.*inválido/);
 assert.throws(()=>serializeProject({...state,draft:{...state.draft,pending}}),/Operação atual pendente.*inválido/);
}
for(const selected of [null,0,1,'true','false',[],{}]){
 rejects(v=>v.operations[0].selected=selected,/Seleção da operação.*inválido/);
 assert.throws(()=>serializeProject({...state,operations:state.operations.map((entry,index)=>index===0?{...entry,selected}:entry)}),/Seleção da operação.*inválido/);
}
rejects(v=>v.version=PROJECT_VERSION+1);rejects(v=>v.format='other-format');rejects(v=>v.model.encoding='stl');rejects(v=>v.model.data+='AAAA');rejects(v=>v.model.data='!'+v.model.data.slice(1));rejects(v=>v.model.triangleCount=250001);rejects(v=>v.model.triangleCount=0);rejects(v=>v.model.size[0]+=1);
rejects(v=>{const bytes=Buffer.from(v.model.data,'base64');bytes.writeDoubleLE(NaN,0);v.model.data=bytes.toString('base64');});
rejects(v=>v.rotation=[0,0,360001]);rejects(v=>v.rotation=[0]);rejects(v=>v.operations[0].parameters.operation='drilling');rejects(v=>v.operations[0].parameters.feed='800');rejects(v=>v.operations[0].parameters.areaFaces=[2]);rejects(v=>v.operations[0].parameters.areaFaces=[0,0]);rejects(v=>v.operations[0].toolNumber=1000);rejects(v=>v.operations[1].id=10);rejects(v=>v.draft.editingId=999);rejects(v=>v.draft.editingDirty='true');rejects(v=>v.operations=Array(21).fill(v.operations[0]));
rejects(v=>v.draft.parameters.areaCavities[0].loops=[[[1,1],[2,2]]]);rejects(v=>v.draft.parameters.areaCavities[0].seed=[1]);rejects(v=>v.draft.parameters.areaCavities[0].loops[0][0]=[null,1]);rejects(v=>v.draft.parameters.areaCavities[0].clippedToModelBounds='yes');rejects(v=>v.tools[0].diameter=0,/Diâmetro/);rejects(v=>v.tools[2].taperAngle=90,/Ângulo/);rejects(v=>v.source.key='../path');rejects(v=>v.source.name='C:\\secret\\Peça.stl',/somente o nome/);rejects(v=>v.view.simulationQuality='ultra');
for(const [key,value] of [['zoom',0],['pitch',4],['lightAngle',361],['contrast',101],['simulationSpeed',17]])rejects(v=>v.view[key]=value,/faixa|inválida/);
const optional=JSON.parse(raw);delete optional.view;delete optional.source;delete optional.rotation;delete optional.setup;delete optional.draft.rotationInputs;delete optional.draft.rotationPending;
const optionalOpened=parseProject(JSON.stringify(optional));assert.deepEqual(optionalOpened.rotation,[0,0,0]);assert.deepEqual(optionalOpened.setup,{});assert.equal(optionalOpened.source,null);assert.equal(optionalOpened.view,undefined);
const poison=JSON.parse(raw);poison.__proto__={polluted:'bad'};poison.operations[0].parameters.__proto__={polluted:'bad'};
assert.throws(()=>serializeProject({...state,setup:poison.operations[0].parameters}),/inválid/,'objects with foreign prototypes are rejected');
const parsedPoison=JSON.parse(raw);Object.defineProperty(parsedPoison.operations[0].parameters,'__proto__',{value:{polluted:'bad'},enumerable:true});parsedPoison.operations[0].parameters.paths=[['cached']];
const sanitized=parseProject(JSON.stringify(parsedPoison));assert.equal({}.polluted,undefined);assert.equal(Object.hasOwn(sanitized.operations[0].parameters,'__proto__'),false);assert.equal(Object.hasOwn(sanitized.operations[0].parameters,'paths'),false);
assert.throws(()=>serializeProject({...state,originalModel:{...model,triangles:[[NaN,0,0,1,1,1,2,2,2]]}}),/Coordenada/);
{
 const adaptive={...base,operation:'adaptive2d',tool:'flat'};
 const adaptiveProject=(parameters,extras={})=>({name:'Adaptive geometry',modelName:'Pocket',originalModel:model,setup:{},
  draft:{parameters,toolNumber:1},operations:[{id:1,name:'Adaptive',parameters,toolNumber:1}],tools:[],...extras});
 const cadPocket={...cavity,matchKey:'pocket-floor'};
 const cadParameters={...adaptive,areaMode:'cad-pocket',cadPocket};
 // The document codec treats STEP bytes as opaque. Verify the source is carried through intact.
 const stepBytes=Buffer.from('ISO-10303-21;');
 const source={key:'step-pocket',name:'Pocket.step',format:'step',size:stepBytes.length,lastModified:0,
  step:{encoding:'base64',data:stepBytes.toString('base64'),toleranceMM:.05,translationMM:[2,3,4]}};
 const cadProject=adaptiveProject(cadParameters,{source});
 const cadRaw=serializeProject(cadProject),cadOpened=parseProject(cadRaw);
 assert.deepEqual(cadOpened.source,source);
 assert.deepEqual(cadOpened.operations[0].parameters.cadPocket,cadPocket);
 assert.deepEqual(cadOpened.draft.parameters.cadPocket,cadPocket);
 assert.equal(serializeProject(cadOpened),cadRaw);
 assert.throws(()=>serializeProject(adaptiveProject(cadParameters)),/STEP original/);
 assert.throws(()=>serializeProject(adaptiveProject({...cadParameters,operation:'parallel'},{source})),/Fundo CAD/);
 const rotated=rotateOperationRegions(model,rotateModel(model,[0,0,90]),cadOpened.operations[0].parameters);
 assert.equal(rotated.needsAreaReview,false);
 assert.equal(rotated.parameters.cadPocket.matchKey,cadPocket.matchKey);
 assert.equal(rotated.parameters.cadPocket.loops.length,2);
 const tilted=rotateOperationRegions(model,rotateModel(model,[20,0,0]),cadOpened.operations[0].parameters);
 assert.equal(tilted.needsAreaReview,true);
 assert.equal(tilted.parameters.cadPocket,undefined);
 const staleProject=adaptiveProject(tilted.parameters,{source});
 staleProject.operations[0].needsAreaReview=tilted.needsAreaReview;
 const stale=parseProject(serializeProject(staleProject)).operations[0];
 assert.equal(stale.needsAreaReview,true);
 assert.equal(stale.parameters.areaMode,'cad-pocket','a stale selection never reopens as a broader area');
 for(const selection of [{areaMode:'faces',areaFaces:[0]},{areaMode:'cavity',areaCavities:[cavity]},{areaMode:'silhouette',silhouetteSide:'outside'}]){
  const restored=parseProject(serializeProject(adaptiveProject({...adaptive,...selection}))).operations[0].parameters;
  for(const [key,value] of Object.entries(selection))assert.deepEqual(restored[key],value);
 }
 const drawingText=[0,'SECTION',2,'ENTITIES',0,'CIRCLE',10,10,20,10,40,10,
  0,'LINE',10,25,20,0,11,30,21,0,0,'ENDSEC',0,'EOF'].join('\n');
 const originalModel=dxfStockModel(prepareDXFDrawing(readDXF(drawingText),{unit:'mm',thickness:3,name:'Pocket.dxf'}));
 const profiles=dxfPaths(originalModel.dxf),closed=profiles.find(path=>path.kind==='closed'),open=profiles.find(path=>path.kind==='open');
 const dxfParameters={...adaptive,areaMode:'dxf-profile',dxfProfileIds:[closed.id],contourDepthMode:'fixed',contourDepth:2};
 const dxfRaw=serializeProject(adaptiveProject(dxfParameters,{originalModel})),dxfOpened=parseProject(dxfRaw);
 assert.deepEqual(dxfOpened.originalModel.dxf,originalModel.dxf);
 for(const key of ['dxfProfileIds','contourDepthMode','contourDepth'])assert.deepEqual(dxfOpened.operations[0].parameters[key],dxfParameters[key]);
 assert.equal(serializeProject(dxfOpened),dxfRaw);
 const invalid=JSON.parse(dxfRaw);
 invalid.operations[0].parameters.dxfProfileIds=[open.id];
 assert.throws(()=>parseProject(JSON.stringify(invalid)),/Seleção DXF inválida/);
 console.log('PASS: Adaptive 2D STEP pocket, DXF profile, legacy mesh selection and project review state round-trip.');
}
console.log('PASS: portable project exact embedded mesh, rotation, setup, draft, ordered operations, cavities/islands, tools, per-operation selection, view round-trip and legacy G64/tolerance mode migration; no stale paths; recalculation and malformed project rejection.');
