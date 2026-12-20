import test from 'node:test';
import assert from 'node:assert/strict';
import {parseProject,serializeProject,PROJECT_MAX_CONFIGURATIONS} from '../../../src/projects/project.js';
import {photoBlock} from '../../../src/images/photo-vcarve.js';
import {dxfStockModel,validateDXFDrawing} from '../../../src/importers/dxf.js';

const id=i=>'87b1e33e-d98a-4a05-ac42-'+String(i).padStart(12,'0');
const job=(size=30)=>({
 name:'Original',modelName:'Peça.stl',originalModel:photoBlock(size,20,4),
 source:{key:'local-'+size,name:'Peça.stl',size:684,lastModified:42},setup:{marginX:3,marginY:1,originRef:'stock'},
 draft:{parameters:{operation:'parallel',parallelAngle:null},name:'Rascunho',toolNumber:2,pending:true,editingId:1},
 operations:[{id:1,name:'Acabamento',toolNumber:2,parameters:{operation:'parallel',tool:'ball',diameter:4,feed:965},
  result:{paths:[[[0,0,-3],[5,0,-3]]]}}],tools:[]
});
function documentOf(...jobs){
 const configurations=jobs.map((state,i)=>({id:id(i),name:'Peça '+(i+1),state}));
 return {...jobs.at(-1),name:'Projeto completo',activeConfigurationId:configurations.at(-1).id,configurations};
}
test('Configurations · the ordinary format is unchanged and a single renamed setup keeps its identity',()=>{
 const plain=job(),raw=serializeProject(plain),restored=parseProject(raw);
 assert.equal(JSON.parse(raw).version,2);
 assert.equal(restored.configurations,undefined);
 assert.equal(serializeProject(restored),raw);
 const data=documentOf(plain);
 data.configurations[0].name='Tampa da caixa';
 const saved=serializeProject(data),read=parseProject(saved);
 assert.equal(read.name,'Projeto completo');
 assert.equal(read.configurations[0].name,'Tampa da caixa');
 assert.equal(read.activeConfigurationId,id(0));
 assert.equal(read.configurations[0].id,id(0));
 assert.equal(serializeProject(read),saved);
});
test('Configurations · active setup, independent origins, stock, fixtures, operations and unsaved drafts',()=>{
 const one=job(),two=job(60);
 one.fixtures=[{id:'clamp',name:'Fixação',type:'box',x:1,y:2,z:1,width:2,depth:2,height:5}];
 one.operations[0].selected=false;
 two.operations[0].parameters.feed=700;two.operations[0].name='Passada da tampa';
 two.setup={marginX:6,marginY:2,originRef:'model',originPoint:4};
 two.rotation=[0,0,90];two.postProcessor='grbl';
 const empty={...job(),operations:[],draft:{toolNumber:1,parameters:{operation:'parallel'}}};
 const input=documentOf(one,two,empty);
 input.activeConfigurationId=id(1);
 const raw=serializeProject(input);
 assert.ok(!raw.includes('"paths"'));
 const restored=parseProject(raw),[a,b,c]=restored.configurations.map(e=>e.state);
 assert.deepEqual(restored.setup,two.setup);
 assert.equal(restored.originalModel.size[0],60);
 assert.equal(restored.postProcessor,'grbl');
 assert.deepEqual(restored.rotation,two.rotation);
 assert.equal(restored.operations[0].name,'Passada da tampa');
 assert.equal(a.fixtures.length,1);assert.equal(b.fixtures.length,0);
 assert.equal(a.operations[0].id,b.operations[0].id);
 assert.equal(a.operations[0].selected,false);
 assert.equal(a.draft.pending,true);assert.equal(b.draft.editingId,1);
 assert.equal(c.operations.length,0);
 assert.equal(serializeProject(restored),raw);
});
test('Configurations · equal CAD resources stored once, editable source, geometry and assembly placements remain independent',()=>{
 const first=job(),second=job();
 first.originalModel.cadFaceRanges=[{id:'occt:1234567890abcdef',first:0,last:1}];
 first.originalModel.cadTessellationToleranceMM=.02;
 first.source={key:'original',name:'Body.step',size:4,lastModified:21,format:'step',
  step:{encoding:'base64',data:btoa('STEP'),translationMM:[-1,3,4],toleranceMM:.02},
  solidcraft:{documentId:'doc',bodyId:'body-3',documentName:'Mobile',bodyName:'Box',revision:1,automatic:false}};
 second.assembly={size:[120,80,32],selectedId:'p1',
  sources:[{id:'s0',name:'Base',model:second.originalModel,source:second.source},
   {id:'s1',name:'Body',model:structuredClone(first.originalModel),source:{...first.source,key:'copied'}}],
  instances:[{id:'p0',sourceId:'s0',name:'Base',position:[0,0,0],rotation:[0,0,0]},
   {id:'p1',sourceId:'s1',name:'Body',position:[65,0,1],rotation:[0,0,90]}]};
 const original=structuredClone(second);
 const raw=serializeProject(documentOf(first,second,structuredClone(second))),read=parseProject(raw);
 assert.deepEqual(second,original);
 assert.equal(raw.split(btoa('STEP')).length-1,1);
 assert.equal(raw.split('triangles-f64le-base64').length-1,2);
 assert.equal(serializeProject(read),raw);
 const [one,two,three]=read.configurations.map(e=>e.state);
 assert.equal(two.assembly.sources[0].model,two.originalModel);
 assert.equal(two.assembly.sources[1].source.key,'copied');
 assert.equal(one.source.key,'original');
 assert.deepEqual(two.assembly.sources[1].model,one.originalModel);
 const expected=structuredClone(three);
 two.assembly.sources[1].source.step.translationMM[0]=999;
 two.assembly.sources[1].source.solidcraft.bodyId='changed';
 two.assembly.instances[1].position[0]=90;
 two.assembly.sources[1].model.triangles[0][0]=101;
 two.assembly.sources[1].model.cadFaceRanges[0].id='changed';
 two.operations[0].parameters.feed=1;
 two.draft.parameters.parallelAngle=90;
 assert.deepEqual(three,expected);
 assert.equal(one.source.step.translationMM[0],-1);
 assert.equal(one.source.solidcraft.bodyId,'body-3');
 assert.deepEqual(one.originalModel,first.originalModel);
});
test('Configurations · a 2D drawing coexists with a 3D model without converting vectors to triangles',()=>{
 const points=[[0,0],[30,0],[30,20],[0,20]];
 const drawing=validateDXFDrawing({name:'Tampa.dxf',unit:'mm',thickness:3,originMM:[0,0],
  segments:points.map((a,i)=>({a,b:points[(i+1)%4]}))});
 const parameters={operation:'profile2d',areaMode:'dxf-profile',dxfProfileIds:[0],tool:'flat'};
 const dxf={originalModel:dxfStockModel(drawing),modelName:drawing.name,draft:{parameters,toolNumber:1},
  operations:[{id:1,name:'Corte',parameters,toolNumber:1}],tools:[]};
 const raw=serializeProject(documentOf(job(),dxf,dxf)),read=parseProject(raw);
 assert.equal(raw.split('triangles-f64le-base64').length-1,1);
 assert.deepEqual(read.originalModel.dxf,drawing);
 assert.equal(serializeProject(read),raw);
 read.configurations[1].state.originalModel.dxf.segments[0].a[0]=12;
 assert.equal(read.originalModel.dxf.segments[0].a[0],0);
});
test('Configurations · the per-job operation limit and overall setup limit are checked independently',()=>{
 const state=job();
 state.source.handle={path:'private-handle'};
 state.operations=Array.from({length:20},(_,i)=>({...state.operations[0],id:i+1}));
 const data=documentOf(...Array(PROJECT_MAX_CONFIGURATIONS).fill(state));
 const raw=serializeProject(data),read=parseProject(raw);
 assert.equal(read.configurations.length,PROJECT_MAX_CONFIGURATIONS);
 assert.equal(read.configurations[0].state.operations.length,20);
 assert.equal(JSON.parse(raw).configurationAssets.length,1);
 assert.ok(!raw.includes('private-handle'));
 assert.throws(()=>serializeProject(documentOf({...state,originalModel:null})),/Geometria/);
 state.operations.push({...state.operations[0],id:21});
 assert.throws(()=>serializeProject(data),/20 operações/);
});
test('Configurations · refuse missing setups, nested projects, malformed references and invalid inactive jobs',()=>{
 const input=documentOf(job(),job(50)),saved=serializeProject(input);
 const invalid=[
  d=>d.configurations=[],
  d=>d.activeConfigurationId=id(9),
  d=>d.configurations[0].id='bad-id',
  d=>d.configurations[0].id=id(1).toUpperCase(),
  d=>d.configurations[1].name='   ',
  d=>d.configurations[0].name='X'.repeat(121),
  d=>d.configurations[0].state.configurations=[],
  d=>d.configurations[0].state.operations[0].toolNumber=-1,
  d=>d.configurations[0].state.operations.push(d.configurations[0].state.operations[0]),
  d=>d.configurations=Array.from({length:PROJECT_MAX_CONFIGURATIONS+1},(_,i)=>({...d.configurations[0],id:id(i)}))
 ];
 for(const mutate of invalid){
  const data=structuredClone(input);mutate(data);assert.throws(()=>serializeProject(data));
 }
 for(const mutate of [...invalid,d=>d.version=2,d=>d.configurations[0].state.version=34,
  d=>d.configurations[0].state.model=-1,d=>d.configurations[0].state.model=null,
  d=>d.configurations[0].state.model=0.5,d=>d.configurations[0].state.model='0',
  d=>d.configurationAssets[0].kind='step',d=>d.configurationAssets.push(d.configurationAssets[0]),
  d=>d.configurationAssets[0].value.triangleCount=999999,
  d=>d.configurationAssets[0].value.data='truncated',d=>delete d.configurationAssets]){
  const data=JSON.parse(saved);mutate(data);assert.throws(()=>parseProject(JSON.stringify(data)));
 }
});
