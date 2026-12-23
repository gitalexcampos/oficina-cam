import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import initializeOCCT from 'occt-import-js';
import {assemblyCamModel} from '../../../src/assembly/assembly-cam.js';
import {assemblyCAD} from '../../../src/assembly/assembly-cad.js';
import {assemblyChamferLines,assemblyChamferSources} from '../../../src/assembly/assembly-chamfer.js';
import {chamferCADId,chamferSelections} from '../../../src/cam/2d/chamfer-geometry.js';
import {photoBlock} from '../../../src/images/photo-vcarve.js';
import {convertCADMesh,encodeSTEPSource,CAD_TOLERANCE_MM} from '../../../src/importers/model-import.js';
import {serializeProject,parseProject} from '../../../src/projects/project.js';

const originalModel=photoBlock(20,10,8);
const panel={size:[175,65,8],selectedId:'i1',sources:[{id:'source',name:'Plate',model:originalModel}],
 instances:[{id:'i1',name:'Plate',sourceId:'source',rotation:[0,0,0],position:[2,3,0]},
  {id:'i10',name:'Copy',sourceId:'source',rotation:[0,0,90],position:[35,7,0]}]};
const ids=['i10','i1'],model=assemblyCamModel(panel);
const lines=assemblyChamferLines(panel,model,ids);
const one=lines.find(l=>l.id.startsWith('i1:')&&l.a[2]===0);
const copy=lines.find(l=>l.id==='i10:'+one.id.slice(3));
const base={operation:'chamfer',tool:'vbit',diameter:6,tipDiameter:.2,vAngle:90,flute:2.9,reach:20,
 feed:500,plunge:180,rpm:12000,top:0,safe:5,meshTolerance:.01,allowance:0,assemblyIds:ids,
 chamferWidth:.5,chamferDimension:'width',chamferTipOffset:.2,chamferPasses:1,blankConfirmed:true,
 chamferAutoChain:true,chamferAutoSide:true};
const directional={...base,areaMode:'model-lines',profileLines:[one,copy],
 chamferSides:[{id:one.id,side:'right'},{id:copy.id,side:'left'}]};
function project(parameters,assembly=panel){
 return {name:'Panel',originalModel,assembly,tools:[],draft:{parameters,toolNumber:1,editingId:1,editingDirty:true},
  operations:[{name:'Edges',parameters,id:1,toolNumber:1}]};
}

test('v47 saves independent sides on copies, even with the same local mesh edge and different rotations',()=>{
 const input=project(directional),raw=serializeProject(input),header=JSON.parse(raw);
 assert.equal(header.version,47);assert.equal(header.leadBaseVersion,33);assert.equal(header.operationVersion,25);
 assert.equal(raw.match(/triangles-f64le-base64/g).length,1);
 const restored=parseProject(raw),scene=assemblyCamModel(restored.assembly);
 assert.equal(restored.draft.editingId,1);assert.equal(restored.draft.editingDirty,true);
 for(const {parameters:p} of [restored.draft,...restored.operations]){
  assert.deepEqual(p.chamferSides,directional.chamferSides);
  assert.deepEqual(p.profileLines,[one,copy]);
  assert.deepEqual(assemblyChamferSources(restored.assembly,scene,ids,p.profileLines),[one,copy]);
 }
 assert.equal(serializeProject(restored),raw);
 for(const version of [25,33,45,46])assert.throws(()=>parseProject(JSON.stringify({...header,version})));
 const auto=project({...directional,chamferSides:undefined});
 assert.equal(JSON.parse(serializeProject(auto)).version,47);
 const id='c51cb024-d44b-49a9-a018-dbc549f82c6a';
 const nested=serializeProject({...input,activeConfigurationId:id,configurations:[{id,name:'Panel',state:input}]});
 assert.deepEqual(parseProject(nested,{lazyConfigurations:true}).operations[0].parameters.chamferSides,directional.chamferSides);
});

test('assembly selection ownership, bounds, duplicate sides and invalid source tags fail closed',()=>{
 const clean=JSON.parse(serializeProject(project(directional)));
 for(const edit of [
  p=>p.chamferSides.push({...p.chamferSides[0]}),
  p=>p.chamferSides[0].id=one.id.slice(3),
  p=>p.chamferSides[0].side='inside',
  p=>p.chamferSides[0].id='i2:'+one.id.slice(3),
  p=>p.profileLines[0].a[0]+=60,
  p=>p.profileLines[0].id=one.id.slice(3),
  p=>p.profileLines[0].id=p.chamferSides[0].id='i1:step-1',
  p=>p.profileLines[0].id=p.chamferSides[0].id='i10:mesh-345',
  p=>p.operation='profile2d',
  p=>p.assemblyIds=['i1']
 ]){
  for(const which of ['draft','operation']){
   const bad=structuredClone(clean);
   edit((which==='draft'?bad.draft:bad.operations[0]).parameters);
   assert.throws(()=>parseProject(JSON.stringify(bad)));
  }
 }
});

test('an implicit assembly rim keeps its instance prefix and legacy automatic assemblies retain v45',()=>{
 const p={...base,areaMode:'silhouette'};
 const view=assemblyCAD(panel,model).partView('i1').oriented;
 const id='i1:'+chamferSelections(view,p)[0].id;
 const old=serializeProject(project(p));
 assert.equal(JSON.parse(old).version,45);
 assert.equal(parseProject(old).draft.parameters.chamferSides,undefined);
 const selected={...p,chamferSides:[{id,side:'outside'}]};
 const saved=serializeProject(project(selected));
 assert.equal(JSON.parse(saved).version,47);
 assert.deepEqual(parseProject(saved).draft.parameters.chamferSides,selected.chamferSides);
 assert.throws(()=>serializeProject(project({...selected,assemblyIds:['i10']})),/montagem/);
 assert.throws(()=>serializeProject(project({...selected,areaMode:'faces',areaFaces:[model.assemblyParts[1].start]})),/montagem/);
});

test('mixed STL-first projects retain original STEP arcs and scoped CAD profiles with an opaque match key',async()=>{
 const occt=await initializeOCCT(),assembly=structuredClone(panel);
 assembly.sources[0].model=originalModel;
 for(const [name,x] of [['hole',50],['rounded',108]]){
  const bytes=readFileSync(new URL('../../fixtures/closed-profile-'+name+'.step',import.meta.url));
  const {model,translationMM}=convertCADMesh(occt.ReadStepFile(bytes,{linearUnit:'millimeter',
   linearDeflectionType:'absolute_value',linearDeflection:CAD_TOLERANCE_MM,angularDeflection:.25}));
  const source={key:name,name:name+'.step',format:'step',lastModified:0,size:bytes.length,
   step:encodeSTEPSource(Uint8Array.from(bytes).buffer,translationMM)};
  assembly.sources.push({id:name,name,model,source});
  assembly.instances.push({id:'p-'+name,name,sourceId:name,position:[x,1,8-model.size[2]],rotation:[0,0,0]});
 }
 const assemblyIds=['i1','p-hole','p-rounded'],stock=assemblyCamModel(assembly);
 const arc=assemblyChamferLines(assembly,stock,assemblyIds).find(q=>q.arc&&q.a[2]===0);
 const cadProfile=assemblyCAD(assembly,stock).profiles(['p-hole']).find(q=>q.circle&&q.z===0);
 assert.ok(arc&&cadProfile);
 const p={...base,assemblyIds,areaMode:'cad-profile',cadProfile,profileLines:[one,arc],
  chamferSides:[{id:one.id,side:'left'},{id:arc.id,side:'right'},{id:'p-hole:'+chamferCADId(cadProfile),side:'inside'}]};
 const raw=serializeProject(project(p,assembly)),reopened=parseProject(raw);
 assert.deepEqual(reopened.operations[0].parameters.chamferSides,p.chamferSides);
 assert.deepEqual(reopened.draft.parameters.profileLines,p.profileLines);
 assert.deepEqual(reopened.draft.parameters.cadProfile,p.cadProfile);
 const wrong=JSON.parse(raw);
 wrong.operations[0].parameters.chamferSides[2].id='p-rounded:'+chamferCADId(cadProfile);
 assert.throws(()=>parseProject(JSON.stringify(wrong)),/lado de corte/);
 const stale=JSON.parse(raw);
 stale.draft.parameters.cadProfile.matchKey=stale.draft.parameters.cadProfile.matchKey.replace('p-hole:','p-rounded:');
 delete stale.draft.parameters.chamferSides;
 assert.throws(()=>parseProject(JSON.stringify(stale)),/montagem/);
});
