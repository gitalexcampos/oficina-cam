import test from 'node:test';
import assert from 'node:assert/strict';
import {readDXF,prepareDXFDrawing,dxfStockModel,dxfTracePaths} from '../../../src/importers/dxf.js';
import fs from 'node:fs';
import initializeOCCT from 'occt-import-js';
import {convertCADMesh,encodeSTEPSource,CAD_TOLERANCE_MM} from '../../../src/importers/model-import.js';
import {stepProfilesForModel} from '../../../src/importers/step-profiles.js';
import {modelContourLines} from '../../../src/cam/2d/model-lines.js';
import {rotateModel} from '../../../src/cam/engine.js';
import {chamferCADId,chamferSelections} from '../../../src/cam/2d/chamfer-geometry.js';
import {serializeProject,parseProject,validateOperationParameters} from '../../../src/projects/project.js';
import {remapConfigurationRegions,updateConfigurationCAD} from '../../../src/projects/configuration-cad-update.js';
import {rotateOperationRegions} from '../../../src/projects/setup-update.js';
import {remapProjectRegions} from '../../../src/projects/project-regions.js';
import {updateAssemblyParameters} from '../../../src/assembly/assembly-cam.js';
const occt=await initializeOCCT();
function step(name){
 const bytes=fs.readFileSync(new URL('../../fixtures/closed-profile-'+name+'.step',import.meta.url));
 const {model,translationMM}=convertCADMesh(occt.ReadStepFile(bytes,{linearUnit:'millimeter',linearDeflectionType:'absolute_value',linearDeflection:CAD_TOLERANCE_MM,angularDeflection:.25}));
 const source={key:'test',name:name+'.step',format:'step',lastModified:0,size:bytes.length,step:encodeSTEPSource(Uint8Array.from(bytes).buffer,translationMM)};
 const profiles=stepProfilesForModel(source,model,model).filter(q=>q.z===0);
 const lines=modelContourLines(model,{source,includeArcs:true}).filter(l=>l.a[2]===0);
 return {model,source,profiles,lines};
}
const base={operation:'chamfer',tool:'vbit',diameter:6,tipDiameter:.2,vAngle:90,flute:2.9,reach:20,feed:500,plunge:180,rpm:12000,
 top:0,safe:5,meshTolerance:.01,allowance:0,millDirection:'climb',profileLineSide:'right',chamferMode:'sharp',
 chamferWidth:.6,chamferDimension:'width',chamferTipOffset:.2,chamferPasses:1,blankConfirmed:true};
function project({model,source},p){
 return {name:'Chanfro',originalModel:model,source,tools:[],rotation:[0,0,0],draft:{parameters:p,editingId:1,editingDirty:true,toolNumber:1},operations:[{name:'Chanfro',id:1,parameters:p,toolNumber:1}]};
}
const part=step('hole'),{model,source,profiles,lines}=part;
const circle=profiles.find(p=>p.circle);
const edge=lines.find(l=>l.id==='step-66');
const mixed={...base,areaMode:'cad-profile',cadProfile:circle,profileLines:[edge],chamferSides:[{id:edge.id,side:'right'},{id:chamferCADId(circle),side:'inside'}]};

test('v46 protects mixed STEP picks and individual sides in the draft, operation and nested setups',()=>{
 const job=project(part,mixed);
 const raw=serializeProject(job),header=JSON.parse(raw),restored=parseProject(raw);
 assert.equal(header.version,46);
 assert.equal(restored.draft.editingId,1);assert.equal(restored.draft.editingDirty,true);
 for(const {parameters:p} of [restored.draft,...restored.operations]){
  assert.deepEqual(p.chamferSides,mixed.chamferSides);
  assert.deepEqual(p.cadProfile,circle);assert.deepEqual(p.profileLines,[edge]);
 }
 assert.equal(serializeProject(restored),raw);
 assert.throws(()=>parseProject(JSON.stringify({...header,version:45})),/versão/);
 assert.throws(()=>parseProject(JSON.stringify({...header,version:header.leadBaseVersion})),/versão/);
 const mixedOnly={...mixed};delete mixedOnly.chamferSides;
 assert.equal(JSON.parse(serializeProject(project(part,mixedOnly))).version,46);
 const auto={...base,areaMode:'model-lines',profileLines:[edge],chamferAutoChain:true};
 const prior=serializeProject(project(part,auto));
 assert.equal(JSON.parse(prior).version,45);
 assert.equal(parseProject(prior).draft.parameters.chamferSides,undefined);
 const id='87b1e33e-d98a-4a05-ac42-000000000001';
 const nested=serializeProject({...job,activeConfigurationId:id,configurations:[{id,name:'A',state:job}]});
 assert.deepEqual(parseProject(nested,{lazyConfigurations:true}).draft.parameters.chamferSides,mixed.chamferSides);
});

test('project overrides must be unique, bounded, selected and valid for the original directed pick',()=>{
 const [open,closed]=mixed.chamferSides;
 assert.deepEqual(validateOperationParameters(mixed,model.triangles.length).chamferSides,mixed.chamferSides);
 for(const chamferSides of [null,{},[null],[open,open],[{...open,side:'outside'}],[{...closed,side:'left'}],
  [{...open,id:lines.find(l=>l!==edge).id}],[{...closed,id:chamferCADId(profiles.find(p=>!p.circle))}],
  [{...open,id:'step-'+'1'.repeat(49000)}],[{...open,extra:true}],Array(40001).fill(open)])
  assert.throws(()=>serializeProject(project(part,{...mixed,chamferSides})),/lado de corte/);
 for(const patch of [{profileLines:[]},{cadProfile:undefined},{profileLines:[{...edge,id:'mesh-0'}]},
  {operation:'profile2d',tool:'flat'},{operation:'trace',tool:'flat'}])
  assert.throws(()=>serializeProject(project(part,{...mixed,...patch})));
 assert.throws(()=>serializeProject(project({model},mixed)));
 const bad=JSON.parse(serializeProject(project(part,mixed)));
 bad.operations[0].parameters.chamferSides[0].id='step-999';
 assert.throws(()=>parseProject(JSON.stringify(bad)),/lado de corte/);
});

test('replacement rechecks both selectors, retaining only verified members and marking any loss for review',()=>{
 const refresh=(next,p=mixed)=>remapConfigurationRegions(model,model,source,next.model,next.model,next.source)(p);
 const same=refresh(step('hole'));
 assert.equal(same.needsAreaReview,false);assert.equal(same.keptCount,2);
 assert.deepEqual(same.parameters.chamferSides,mixed.chamferSides);
 const edited=refresh(step('hole-edited'));
 assert.equal(edited.needsAreaReview,true);assert.equal(edited.keptCount,2);
 assert.deepEqual(edited.parameters.chamferSides,[mixed.chamferSides[0]]);
 const removed=step('hole-removed'),reduced=refresh(removed);
 assert.equal(reduced.needsAreaReview,true);assert.equal(reduced.lostCount,1);
 assert.equal(reduced.parameters.areaMode,'model-lines');assert.equal(reduced.parameters.cadProfile,undefined);
 assert.deepEqual(reduced.parameters.profileLines,[edge]);
 assert.deepEqual(reduced.parameters.chamferSides,[mixed.chamferSides[0]]);
 const state=updateConfigurationCAD(project(part,mixed),null,removed.model,removed.source);
 const reopened=parseProject(serializeProject(state));
 for(const item of [reopened.draft,...reopened.operations]){
  assert.equal(item.needsAreaReview,true);assert.equal(item.parameters.areaMode,'model-lines');
  assert.deepEqual(item.parameters.chamferSides,[mixed.chamferSides[0]]);
 }
 const stale={...edge,b:[49,0,0]};
 const partial=refresh(part,{...mixed,profileLines:[stale]});
 assert.equal(partial.needsAreaReview,true);assert.equal(partial.keptCount,1);
 assert.equal(partial.parameters.profileLines,undefined);
 assert.deepEqual(partial.parameters.chamferSides,[mixed.chamferSides[1]]);
 const lost=remapProjectRegions(model,model,mixed);
 assert.equal(lost.lostCount,2);assert.equal(lost.parameters.profileLines,undefined);
 assert.equal(lost.parameters.chamferSides,undefined);
});

test('rotating the setup keeps proven closed sides but requires fresh directed picks',()=>{
 const spun=rotateModel(model,[0,0,90]),turned=rotateOperationRegions(model,spun,mixed);
 assert.equal(turned.needsAreaReview,true);assert.equal(turned.lostCount,1);
 assert.equal(turned.parameters.profileLines,undefined);
 assert.deepEqual(turned.parameters.cadProfile.circle.center,[23,27]);
 assert.deepEqual(turned.parameters.chamferSides,[mixed.chamferSides[1]]);
 const tipped=rotateOperationRegions(model,rotateModel(model,[25,0,0]),mixed);
 assert.equal(tipped.lostCount,2);assert.equal(tipped.parameters.chamferSides,undefined);
 const rim={...base,areaMode:'silhouette'};
 rim.chamferSides=[{id:chamferSelections(model,rim)[0].id,side:'outside'}];
 assert.deepEqual(remapProjectRegions(model,structuredClone(model),rim).parameters.chamferSides,rim.chamferSides);
 const moved=rotateOperationRegions(model,spun,rim);
 assert.equal(moved.needsAreaReview,true);assert.equal(moved.parameters.chamferSides,undefined);
});

test('a changed STEP arc cannot inherit a choice by reusing both endpoints and the same number',()=>{
 const rounded=step('rounded'),{model,source,lines}=rounded;
 const arc=lines.find(l=>l.id==='step-63'),straight=lines.find(l=>l.id==='step-82');
 const profileLines=[arc,straight],chamferSides=profileLines.map(({id})=>({id,side:'right'}));
 const p={...base,areaMode:'model-lines',profileLines,chamferSides};
 const data=Buffer.from(Buffer.from(source.step.data,'base64').toString()
  .replace("#63=EDGE_CURVE('',#52,#28,#62,.T.)","#63=EDGE_CURVE('',#52,#28,#62,.F.)")).toString('base64');
 const changed={...source,step:{...source.step,data}};
 const saved=parseProject(serializeProject(project(rounded,p))).draft.parameters;
 assert.deepEqual(saved.chamferSides,chamferSides);
 for(const [before,after] of [[source,changed],[changed,source]]){
  const update=remapConfigurationRegions(model,model,before,model,model,after)(saved);
  assert.equal(update.needsAreaReview,true);assert.equal(update.lostCount,1);
  assert.deepEqual(update.parameters.profileLines,[straight]);
  assert.deepEqual(update.parameters.chamferSides,[chamferSides[1]]);
 }
});

test('DXF overrides distinguish numeric closed paths from s-prefixed segments and reject recycled IDs',()=>{
 function drawing(x){
  const raw=[0,'SECTION',2,'HEADER',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'ENTITIES',
   0,'LWPOLYLINE',90,4,70,1,10,0,20,0,10,64,20,0,10,64,20,40,10,0,20,40,
   0,'CIRCLE',10,x,20,19,40,7,0,'ENDSEC',0,'EOF',''].join('\n');
  return dxfStockModel(prepareDXFDrawing(readDXF(raw),{name:'plate.dxf',unit:'mm',thickness:8}));
 }
 const view=drawing(17),{segments,byId}=dxfTracePaths(view.dxf);
 const open=segments.find(p=>p.parentId!==undefined).id,closed=[...byId.values()].find(p=>p.circle).id;
 const chamferSides=[{id:'dxf-'+open,side:'right'},{id:'dxf-'+closed,side:'inside'}];
 const p={...base,areaMode:'dxf-profile',dxfProfileIds:[open,closed],chamferSides};
 const raw=serializeProject(project({model:view},p));
 assert.equal(JSON.parse(raw).version,46);
 assert.deepEqual(parseProject(raw).draft.parameters.chamferSides,chamferSides);
 for(const [i,side] of [[0,'inside'],[1,'left']]){
  const bad=structuredClone(p);bad.chamferSides[i].side=side;
  assert.throws(()=>serializeProject(project({model:view},bad)),/lado de corte/);
 }
 assert.deepEqual(remapProjectRegions(view,drawing(17),p).parameters.chamferSides,chamferSides);
 const changed=remapProjectRegions(view,drawing(18),p);
 assert.equal(changed.needsAreaReview,true);assert.deepEqual(changed.parameters.dxfProfileIds,[]);
 assert.equal(changed.parameters.chamferSides,undefined);
});

test('standalone overrides cannot be transferred into instance coordinates through assembly edits or file changes',()=>{
 const assembly={size:[60,50,10],selectedId:'i1',margins:[0,0,0,0],sources:[{id:'s1',name:'Plate',model,source}],
  instances:[{id:'i1',sourceId:'s1',name:'Plate',position:[1,1,1],rotation:[0,0,0]}]};
 const rim={...base,areaMode:'silhouette'},id=chamferSelections(model,rim)[0].id;
 const standalone={...rim,chamferSides:[{id,side:'outside'}]},targeted={...rim,assemblyIds:['i1']};
 const changed=updateAssemblyParameters({...standalone,assemblyIds:['i1']},assembly);
 assert.equal(changed.review,true);assert.equal(changed.param.chamferSides,undefined);
 const fromMixed=updateAssemblyParameters(mixed,assembly);
 assert.equal(fromMixed.review,true);assert.equal(fromMixed.param.profileLines,undefined);
 assert.equal(fromMixed.param.chamferSides,undefined);
 assert.throws(()=>serializeProject({...project(part,standalone),assembly}),/ontagem/);
 const packed=JSON.parse(serializeProject({...project(part,targeted),assembly}));
 packed.leadBaseVersion=packed.version;packed.version=46;
 packed.operations[0].parameters.chamferSides=standalone.chamferSides;
 assert.throws(()=>parseProject(JSON.stringify(packed)),/ontagem/);
 const single=JSON.parse(serializeProject(project(part,standalone)));
 single.draft.parameters.assemblyIds=['i1'];
 assert.throws(()=>parseProject(JSON.stringify(single)),/montagem/);
});
