import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import initializeOCCT from 'occt-import-js';
import {createAssembly} from '../../../src/assembly/assembly.js';
import {generate,gcode,rotateModel} from '../../../src/cam/engine.js';
import {detectCavity} from '../../../src/cam/3d/cavity.js';
import {leadErrors,leadGeometryKey,leadPositionRefs,normalizeLeads} from '../../../src/cam/leads/options.js';
import {CAD_TOLERANCE_MM,convertCADMesh,encodeSTEPSource} from '../../../src/importers/model-import.js';
import {updateConfigurationCAD} from '../../../src/projects/configuration-cad-update.js';
import {remapProjectRegions} from '../../../src/projects/project-regions.js';
import {rotateOperationRegions,updateSetupParameters} from '../../../src/projects/setup-update.js';
import {loadConfigurationState,parseProject,serializeProject,validateOperationParameters} from '../../../src/projects/project.js';
import {plate} from '../../helpers/roughing-3d-lead-model.mjs';

const model=plate(),ops=['parallel','zContour','scallop'];
const areaCavities=[15,57].map(x=>detectCavity(model,{x,y:15}));
const shape={enabled:true,match:false,in:{length:.7,radius:.3,angle:55,vertical:.1},
 out:{length:.25,radius:.2,angle:110,vertical:.2,side:'right'}};
function parameters(operation,patch={}){
 const p={operation,tool:'ball',diameter:4,flute:14,reach:28,shankDiameter:4,feed:1000,plunge:180,
  areaMode:'cavity',areaCavities,...(operation==='parallel'?{parallelAngle:35}:{zPrecleared:true}),...patch};
 const id=leadGeometryKey(p),pick=y=>({mode:'preferred',x:15,y,id,additional:[{x:57,y,id}]});
 return {...p,leads:normalizeLeads({...shape,entry:pick(8),exit:pick(22)},operation)};
}
function project(p){
 const item={name:p.operation,toolNumber:1,parameters:p};
 return {name:'Finishing',modelName:'Two cavities.stl',originalModel:model,setup:{},tools:[],
  draft:{...structuredClone(item),pending:true,editingId:1,editingDirty:true},operations:[{...item,id:1}]};
}
const restore=state=>parseProject(serializeProject(state));

test('Finishing · editable draft and multi-region picks survive reopening, disabled leads preserve legacy files',()=>{
 for(const operation of ops){
  const p=parameters(operation),state=project(p);
  const draft=state.draft.parameters;
  draft.leads.in.length=2.5;
  draft.leads.followSurface=false;
  const raw=serializeProject(state),saved=parseProject(raw);
  assert.equal(JSON.parse(raw).version,42);
  assert.deepEqual(saved.operations[0].parameters.leads,p.leads);
  assert.equal(saved.operations[0].needsAreaReview,false);
  assert.equal(saved.operations[0].parameters.leads.followSurface,operation!=='zContour');
  assert.deepEqual(saved.draft.parameters.leads,draft.leads);
  assert.ok(saved.draft.editingDirty&&saved.draft.pending&&saved.draft.editingId===1);
  assert.equal(serializeProject(saved),raw);
  const draftOnly={...state,draft:{...state.draft,editingId:null},operations:[]};
  assert.deepEqual(restore(draftOnly).draft.parameters.leads,draft.leads);
  const legacy=serializeProject(project({...p,leads:undefined}));
  assert.equal(serializeProject(project({...p,leads:{enabled:false}})),legacy);
  assert.ok(JSON.parse(legacy).version<38);
 }
});

test('Finishing · reopening and regenerating the operation preserves Mach3 output, paths and markers',()=>{
 for(const operation of ops){
  const p=parameters(operation,{diameter:2,shankDiameter:2,step:.5,depth:.5,safe:6,rpm:15000,top:0,marginX:0,marginY:0,
   direction:'x',originRef:'model',originZ:'model-top',resolution:.25,meshTolerance:.05,meshMode:'adaptive',
   pathControl:'continuous',allowance:0,limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'model-bottom',limitBottomOffset:0,
   ...(operation==='parallel'?{parallelAngle:0}:operation==='scallop'?{scallopHeight:.06,zSlopeMax:45}:{})});
  if(operation==='parallel')p.leads.precleared=true;
  const run=job=>generate(job.originalModel,job.operations[0].parameters);
  const optimized={...p.leads,optimizeTransfers:true,reduceFragments:true};
  const cases=[p,{...p,leads:optimized}];
  if(operation==='scallop')for(const leads of [undefined,optimized])cases.push({...p,leads,scallopRefine:true});
  for(const params of cases){
   const original=project(params),before=run(original),after=run(restore(original));
   if(params.leads)assert.ok(before.leadMarkers?.length&&before.finishingLeads?.rows.length,operation);
   assert.equal(!!before.finishingLinks,!!params.leads?.optimizeTransfers,operation);
   assert.deepEqual(after.finishingLinks,before.finishingLinks);
   assert.deepEqual(after.leadMarkers,before.leadMarkers);
   assert.deepEqual(after.paths,before.paths);
   assert.ok(gcode(before,{postProcessor:'mach3'})===gcode(after,{postProcessor:'mach3'}),operation);
  }
 }
});

test('Parallel · prior-roughing confirmation survives editing and WCS changes but not new stock or stale picks',()=>{
 const p=parameters('parallel',{marginX:2,marginY:3,top:1,bottomMargin:.25});
 p.leads.precleared=true;
 const saved=restore(project(p));
 for(const item of [saved.draft,...saved.operations])assert.equal(item.parameters.leads.precleared,true);
 const edit=updateSetupParameters(saved.operations[0].parameters,{originPoint:1,originX:4,originY:6,marginX:2,top:1});
 assert.equal(edit.leads.precleared,true);
 for(const setup of [{marginX:3},{marginY:4},{top:2},{bottomMargin:0}])
  assert.equal(updateSetupParameters(edit,setup).leads.precleared,undefined);
 const rotated=rotateModel(model,[0,0,90]);
 for(const params of [edit,{...edit,leads:normalizeLeads({...shape,precleared:true},'parallel')}]){
  assert.equal(rotateOperationRegions(model,rotated,params).parameters.leads.precleared,undefined);
  assert.equal(remapProjectRegions(model,structuredClone(model),params).parameters.leads.precleared,undefined);
 }
 saved.draft.parameters.leads.entry.id='review';
 const edited=restore(saved);
 assert.equal(edited.draft.parameters.leads.precleared,undefined);
 assert.equal(edited.operations[0].parameters.leads.precleared,true);
 assert.throws(()=>restore(project({...p,parallelMultiLayer:true})),{message:leadErrors.unsupported});
 for(const operation of ['zContour','scallop']){
  const invalid=parameters(operation);
  invalid.leads.precleared=true;
  assert.throws(()=>restore(project(invalid)),{message:leadErrors.unsupported});
 }
});

test('Finishing · v42 guards mixed strategies, result parameters and lazy setup storage, v41 remains readable',()=>{
 const roughing=project({operation:'adaptive3d',tool:'flat',areaMode:'cavity',areaCavities,
  adaptiveEngagement:true,adaptiveStrategy:'auto',leads:normalizeLeads(shape,'adaptive3d')});
 assert.equal(JSON.parse(serializeProject(roughing)).version,41);
 const mixed=structuredClone(roughing);
 for(const operation of ops)mixed.operations.push({name:operation,id:mixed.operations.length+1,toolNumber:2,result:{p:parameters(operation)}});
 const file=JSON.parse(serializeProject(mixed));
 assert.equal(file.version,42);
 assert.equal(file.leadBaseVersion,19);
 for(const version of [2,19,38,39,40,41])assert.throws(()=>parseProject(JSON.stringify({...file,version})),/versão/);
 for(const patch of [{leadBaseVersion:2},{leadBaseVersion:18},{baseVersion:undefined}])
  assert.throws(()=>parseProject(JSON.stringify({...file,...patch})),/versão/);
 const configurations=[roughing,mixed].map((state,i)=>({id:'47c6eb47-3696-4bab-9b2b-3d0113430db'+i,name:'Setup '+i,state}));
 const raw=serializeProject({...roughing,activeConfigurationId:configurations[0].id,configurations});
 const lazy=parseProject(raw,{lazyConfigurations:true});
 for(const saved of [lazy,restore(lazy)]){
  const [first,second]=saved.configurations.map(c=>loadConfigurationState(c.state));
  assert.deepEqual(first.operations[0].parameters.leads,roughing.operations[0].parameters.leads);
  assert.deepEqual(second.operations.slice(1).map(op=>op.parameters.leads),ops.map(op=>parameters(op).leads));
 }
});

test('Finishing · v43 protects independent transfer and fragment controls without upgrading old projects',()=>{
 for(const operation of ops){
  const p=parameters(operation);
  const old=serializeProject(project(p));
  for(const [transfers,fragments] of [[false,false],[true,false],[false,true],[true,true]]){
   const leads={...p.leads,optimizeTransfers:transfers,reduceFragments:fragments};
   const state=project({...p,leads});
   const raw=serializeProject(state),file=JSON.parse(raw),saved=parseProject(raw);
   if(!transfers&&!fragments){
    assert.equal(raw,old);
    assert.throws(()=>parseProject(JSON.stringify({...file,version:43})),/versão/);
    continue;
   }
   assert.equal(file.version,43);
   assert.equal(serializeProject(saved),raw);
   for(const item of [saved.draft,saved.operations[0]]){
    assert.deepEqual(item.parameters.leads,{...p.leads,...(transfers&&{optimizeTransfers:true}),...(fragments&&{reduceFragments:true})});
    assert.ok(!item.needsAreaReview);
   }
   for(const version of [41,42])assert.throws(()=>parseProject(JSON.stringify({...file,version})),/versão/);
   const draftOnly={...state,draft:{...state.draft,editingId:null},operations:[]};
   assert.equal(JSON.parse(serializeProject(draftOnly)).version,43);
   assert.equal(serializeProject(project({...p,leads:{...leads,enabled:false}})),serializeProject(project({...p,leads:undefined})));
  }
  for(const option of ['optimizeTransfers','reduceFragments']){
   assert.throws(()=>serializeProject(project({...p,leads:{...p.leads,[option]:'true'}})),{message:leadErrors.invalid});
   const incompatible=project({operation:'adaptive3d',tool:'flat',areaMode:'cavity',areaCavities,
    leads:{...shape,[option]:true}});
   assert.throws(()=>serializeProject(incompatible),{message:leadErrors.unsupported});
  }
 }
});

test('Scallop · v44 preserves refinement independently of leads and rejects invalid or downgraded files',()=>{
 const p=parameters('scallop');
 for(const leads of [undefined,p.leads,{...p.leads,optimizeTransfers:true,reduceFragments:true}]){
  const legacy={...p,leads},refined={...legacy,scallopRefine:true};
  assert.equal(serializeProject(project({...legacy,scallopRefine:false})),serializeProject(project(legacy)));
  const raw=serializeProject(project(refined)),file=JSON.parse(raw),saved=parseProject(raw);
  assert.equal(file.version,44);
  assert.equal(serializeProject(saved),raw);
  for(const item of [saved.draft,...saved.operations]){
   assert.equal(item.parameters.scallopRefine,true);
   assert.deepEqual(item.parameters.leads,leads);
  }
  for(const version of [file.leadBaseVersion,42,43])assert.throws(()=>parseProject(JSON.stringify({...file,version})),/versão/);
  for(const item of [file.draft,...file.operations])delete item.parameters.scallopRefine;
  assert.throws(()=>parseProject(JSON.stringify(file)),/versão/);
  const editing=project(legacy);
  editing.draft.parameters.scallopRefine=true;
  const reopened=restore(editing);
  assert.equal(reopened.draft.parameters.scallopRefine,true);
  assert.equal(reopened.operations[0].parameters.scallopRefine,undefined);
 }
 for(const invalid of [null,1,'true',{}].map(scallopRefine=>({...p,scallopRefine})).concat(
  parameters('parallel',{scallopRefine:true}),parameters('zContour',{scallopRefine:true}))){
  assert.throws(()=>validateOperationParameters(invalid,model.triangles.length),/Reforço de cobertura/);
  assert.throws(()=>serializeProject(project(invalid)),/Reforço de cobertura/);
 }
});

test('Finishing · remapping and rotating revoke Z clearance and flag lost regions',()=>{
 const replacement=structuredClone(model),rotated=rotateModel(model,[0,0,90]);
 for(const operation of ['zContour','scallop']){
  for(const [selection,lostCount] of [
   [{areaMode:'stock',zRegion:[[4,4],[14,36]]},1],
   [{areaMode:'faces',areaCavities},1],
   [{areaMode:'stock'},0],
   [{areaMode:'stock',areaCavities},0]
  ]){
   const p={operation,zPrecleared:true,...selection},original=structuredClone(p);
   for(const [map,next] of [[remapProjectRegions,replacement],[rotateOperationRegions,rotated]]){
    const result=map(model,next,p);
    assert.deepEqual(result,{parameters:{operation,zPrecleared:false,areaMode:p.areaMode,areaFaces:[],areaCavities:[]},
     needsAreaReview:lostCount>0,keptCount:0,lostCount});
    assert.deepEqual(p,original);
   }
  }
 }
});

for(const [operation,tool] of [['zContour','ball'],['scallop','ball'],['parallel','barrel'],['parallel','form']]){
 test('Region confirmation follows saved '+operation+' / '+tool+' even without optimized links',()=>{
  const base=parameters(operation,{tool,zPrecleared:true,marginX:1,marginY:1,top:1,bottomMargin:0});
  for(const leads of [undefined,base.leads]){
   const p={...base,leads};
   for(const patch of [{},{marginX:1},{originPoint:2},{originZValue:3}])
    assert.equal(updateSetupParameters(p,patch).zPrecleared,true);
   for(const patch of [{marginX:2},{marginY:2},{top:2},{bottomMargin:1}]){
    assert.equal(updateSetupParameters(p,patch).zPrecleared,false,JSON.stringify(patch));
   }
   const rotated=rotateOperationRegions(model,rotateModel(model,[0,0,90]),p);
   assert.equal(rotated.parameters.zPrecleared,false);
   assert.equal(remapProjectRegions(model,structuredClone(model),p).parameters.zPrecleared,false);
   assert.equal(p.zPrecleared,true);
  }
 });
}

test('Scallop · refinement without links requires renewed clearance after stock or geometry changes',()=>{
 const p=parameters('scallop',{scallopRefine:true,top:1,marginX:2,marginY:2});
 delete p.leads;
 assert.equal(updateSetupParameters(p,{originPoint:1,marginY:2}).zPrecleared,true);
 const stale=project(p);
 stale.draft.needsAreaReview=true;
 const saved=restore(stale);
 assert.equal(saved.operations[0].parameters.zPrecleared,true);
 for(const params of [updateSetupParameters(p,{top:2}),updateSetupParameters(p,{marginX:0}),
  rotateOperationRegions(model,rotateModel(model,[0,0,90]),p).parameters,
  remapProjectRegions(model,structuredClone(model),p).parameters,saved.draft.parameters]){
  assert.equal(params.scallopRefine,true);
  assert.equal(params.zPrecleared,false);
 }
});

test('Finishing · optimized and legacy setups keep distinct policies across lazy loading and resaving',()=>{
 const legacy=project(parameters('parallel')),mixed=structuredClone(legacy);
 mixed.operations.push({id:2,name:'3D',toolNumber:1,parameters:{operation:'adaptive3d',tool:'flat',areaMode:'cavity',areaCavities,
  adaptiveEngagement:true,adaptiveStrategy:'auto',leads:normalizeLeads(shape,'adaptive3d')}});
 const optimized=parameters('scallop');
 optimized.leads.reduceFragments=true;
 mixed.operations.push({id:3,name:'Scallop',toolNumber:1,result:{p:optimized}});
 const file=JSON.parse(serializeProject(mixed));
 assert.equal(file.version,43);
 assert.equal(file.leadBaseVersion,19);
 for(const patch of [{leadBaseVersion:2},{leadBaseVersion:18},{baseVersion:undefined}]){
  assert.throws(()=>parseProject(JSON.stringify({...file,...patch})),/versão/);
 }
 const refined=structuredClone(mixed);
 refined.operations[2].result.p.scallopRefine=true;
 const configurations=[legacy,mixed,refined].map((state,i)=>({id:'47c6eb47-3696-4bab-9b2b-3d0113430db'+i,name:'Setup '+i,state}));
 configurations[1].workOffset='G55';
 const raw=serializeProject({...legacy,activeConfigurationId:configurations[0].id,configurations});
 const lazy=parseProject(raw,{lazyConfigurations:true});
 for(const saved of [restore(lazy),lazy]){
  assert.equal(saved.configurations[1].workOffset,'G55');
  const [first,second,third]=saved.configurations.map(c=>loadConfigurationState(c.state));
  assert.equal(JSON.parse(serializeProject(first)).version,42);
  assert.equal(JSON.parse(serializeProject(second)).version,43);
  assert.equal(JSON.parse(serializeProject(third)).version,44);
  assert.equal(second.operations[2].parameters.scallopRefine,undefined);
  assert.equal(third.operations[2].parameters.scallopRefine,true);
  assert.deepEqual(third.operations[2].parameters.leads,optimized.leads);
  assert.equal(second.operations[0].parameters.leads.reduceFragments,undefined);
  assert.deepEqual(second.operations[2].parameters.leads,optimized.leads);
 }
});

test('Finishing · geometry edits keep optimization preferences but revoke low access and stale points',()=>{
 for(const operation of ops){
  const p=parameters(operation,{marginX:2,marginY:2,top:1});
  Object.assign(p.leads,{optimizeTransfers:true,reduceFragments:true});
  if(operation==='parallel')p.leads.precleared=true;
  assert.deepEqual(updateSetupParameters(p,{originPoint:1,marginY:2}).leads,p.leads);
  const stale=project(p);
  stale.draft.parameters.leads.entry.id='review';
  const saved=restore(stale);
  assert.equal(saved.draft.needsAreaReview,true);
  assert.equal(saved.operations[0].needsAreaReview,false);
  for(const changed of [updateSetupParameters(p,{top:2}),updateSetupParameters(p,{marginX:0}),
   rotateOperationRegions(model,rotateModel(model,[0,0,90]),p).parameters,
   remapProjectRegions(model,structuredClone(model),p).parameters,saved.draft.parameters]){
   assert.ok(changed.leads.optimizeTransfers&&changed.leads.reduceFragments);
   assert.equal(changed.leads.precleared,undefined);
   if(operation!=='parallel')assert.equal(changed.zPrecleared,false);
  }
  assert.deepEqual(saved.operations[0].parameters.leads,p.leads);
 }
});

test('Finishing · custom cutter profile is retained separately from lead shapes, incompatible settings are blocked',()=>{
 const form={tool:'form',diameter:6,formProfile:{reference:'tip',points:[{r:1,z:0,bulge:Math.tan(Math.PI/8)},{r:3,z:2},{r:3,z:14}]}};
 for(const operation of ['parallel','zContour']){
  const p=parameters(operation,{...form,zPrecleared:true});
  const saved=restore(project(p));
  assert.deepEqual(saved.operations[0].parameters.formProfile,p.formProfile);
  assert.deepEqual(saved.operations[0].parameters.leads,p.leads);
 }
 const assembly=createAssembly({model,name:'Pockets.stl',size:[80,40,12],position:[0,0,0]});
 const rotary={axis:'A',shape:'box',length:75,width:34,height:12,offsetY:0,offsetZ:0,clearance:6,fixtureRadius:21,degreesPerMinute:4200,reverse:false};
 for(const operation of ops){
  const p=parameters(operation),reject=patch=>assert.throws(()=>validateOperationParameters({...p,...patch},model.triangles.length),
   {message:leadErrors.unsupported});
  if(operation==='parallel')assert.throws(()=>validateOperationParameters({...p,tool:'drill'},model.triangles.length),
   {message:'Escolha uma ferramenta compatível com o ciclo de furação.'});
  else reject({tool:'flat'});
  const indexed={...project({...p,rotaryAngle:0,leads:undefined}),rotary,postProcessor:'mach3'};
  assert.equal(restore(indexed).operations[0].parameters.rotaryAngle,0);
  indexed.operations[0].parameters.leads=p.leads;
  assert.throws(()=>serializeProject(indexed),{message:leadErrors.unsupported});
  reject({leads:{...p.leads,reverse:true}});
  reject({leads:{...p.leads,entry:{...p.leads.entry,mode:'required'}}});
  if(operation==='zContour')reject({leads:{...p.leads,followSurface:true}});
  assert.throws(()=>serializeProject({...project(p),assembly}),{message:leadErrors.unsupported});
  assert.throws(()=>serializeProject(project({...p,leads:{...p.leads,followSurface:'true'}})),{message:leadErrors.invalid});
 }
});

test('Finishing · XY rotations transform every preference, while tilted and revised stock require review',()=>{
 const rotated=rotateModel(model,[0,0,90]),tilted=rotateModel(model,[90,0,0]);
 const revised=structuredClone(model);
 // Same opening and XY extents, but the old surface underneath has moved.
 for(const triangle of revised.triangles)for(let i=2;i<9;i+=3)if(triangle[i]===-6.5)triangle[i]=-5;
 for(const operation of ops){
  const p=parameters(operation);
  assert.deepEqual(updateSetupParameters(p,{originPoint:3,marginX:5}).leads,p.leads);
  const moved=rotateOperationRegions(model,rotated,p);
  assert.equal(moved.needsAreaReview,false);
  const refs=leadPositionRefs(moved.parameters.leads);
  assert.deepEqual(refs.map(ref=>Math.round(ref.y)),[15,57,15,57]);
  assert.ok(refs.every(ref=>ref.id===leadGeometryKey(moved.parameters)));
  for(const result of [rotateOperationRegions(model,tilted,p),remapProjectRegions(model,revised,p)]){
   assert.ok(result.needsAreaReview);
   assert.ok(leadPositionRefs(result.parameters.leads).every(ref=>ref.id==='review'));
   assert.equal(restore(project(result.parameters)).operations[0].needsAreaReview,true);
  }
  const stale=structuredClone(p);
  stale.leads.entry.additional[0].id='old-selection';
  const item=restore(project(stale)).operations[0];
  assert.equal(item.needsAreaReview,true);
  assert.equal(item.parameters.leads.entry.additional[0].id,'review');
  assert.throws(()=>generate(model,item.parameters),{message:leadErrors.stale});
  if(operation!=='parallel'){
   const limited=parameters(operation,{areaMode:'stock',areaCavities:[],zRegion:[[2,2],[68,28]]});
   const saved=restore(project(limited));
   assert.equal(saved.operations[0].needsAreaReview,false);
   saved.operations[0].parameters.zRegion[1][0]=28;
   const edited=restore(saved);
   assert.equal(edited.operations[0].needsAreaReview,true);
   assert.equal(edited.draft.needsAreaReview,false);
  }
 }
});

test('Finishing · STEP updates retain a surviving face but require fresh contact points after a hole edit',async()=>{
 const occt=await initializeOCCT();
 function step(name){
  const bytes=Uint8Array.from(readFileSync(new URL('../../fixtures/'+name,import.meta.url)));
  const raw=occt.ReadStepFile(bytes,{linearUnit:'millimeter',linearDeflectionType:'absolute_value',
   linearDeflection:CAD_TOLERANCE_MM,angularDeflection:.25});
  const {model,translationMM}=convertCADMesh(raw,{cadTessellationToleranceMM:CAD_TOLERANCE_MM});
  return {model,source:{key:'fixture',name,lastModified:0,format:'step',size:bytes.length,step:encodeSTEPSource(bytes.buffer,translationMM)}};
 }
 const initial=step('closed-profile-hole.step'),changed=step('closed-profile-hole-edited.step');
 const face=initial.model.cadFaceRanges.find(old=>changed.model.cadFaceRanges.some(next=>old.id===next.id));
 assert.ok(face);
 for(const operation of ops){
  const p=parameters(operation,{areaMode:'faces',areaCavities:[],cadFaces:[face.id]});
  const state=restore({...project(p),originalModel:initial.model,modelName:initial.source.name,source:initial.source});
  assert.equal(state.operations[0].needsAreaReview,false);
  const updated=restore(updateConfigurationCAD(state,null,changed.model,changed.source));
  for(const item of [updated.draft,...updated.operations]){
   assert.deepEqual(item.parameters.cadFaces,p.cadFaces);
   assert.equal(item.needsAreaReview,true);
   assert.ok(leadPositionRefs(item.parameters.leads).every(ref=>ref.id==='review'));
   assert.throws(()=>generate(updated.originalModel,item.parameters),{message:leadErrors.stale});
  }
  p.leads=normalizeLeads(shape,operation);
  const automatic=restore({...project(p),originalModel:initial.model,modelName:initial.source.name,source:initial.source});
  assert.equal(restore(updateConfigurationCAD(automatic,null,changed.model,changed.source)).operations[0].needsAreaReview,false);
 }
});
