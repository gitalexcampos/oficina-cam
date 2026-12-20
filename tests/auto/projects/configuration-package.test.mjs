import test from 'node:test';
import assert from 'node:assert/strict';
import {photoBlock} from '../../../src/images/photo-vcarve.js';
import {parseProject,serializeProject,isDeferredConfiguration,loadConfigurationState,PROJECT_MAX_BYTES} from '../../../src/projects/project.js';
import {changeConfiguration,configurationDocument,configurationRows,createConfigurationBook} from '../../../src/projects/project-configurations.js';
import {decompressProjectText,projectTextChecksum} from '../../../src/projects/project-compression.js';

const id=i=>'e665aac2-aa8f-4f1c-958c-'+String(i).padStart(12,'0');
function model(width){
 const m=photoBlock(width,25,7);
 m.triangles=Array.from({length:600},(_,i)=>m.triangles[i%12].slice());
 return m;
}
function job(width=40){
 return {name:'Conjunto',modelName:'Modelo '+width,originalModel:model(width),rotation:[0,0,0],setup:{marginX:2},
  draft:{parameters:{operation:'parallel'},toolNumber:2,pending:false},
  operations:[{id:1,name:'Acabamento',parameters:{operation:'parallel',tool:'ball',diameter:4,feed:1100},toolNumber:2}],tools:[]};
}
function save(...states){
 const configurations=states.map((state,i)=>({id:id(i),name:'Peça '+(i+1),state}));
 return serializeProject({...states[0],activeConfigurationId:id(0),configurations});
}
const lazy=raw=>parseProject(raw,{lazyConfigurations:true});
test('Packed setups · an inactive DXF reuses the validated segments, preserving a separate origin and thickness',()=>{
 const points=[[0,0],[30,0],[30,20],[0,20]];
 const dxf={name:'Painel.dxf',unit:'mm',thickness:3,originMM:[0,0],segments:points.map((a,i)=>({a,b:points[(i+1)%4]}))};
 const drawing={...job(),modelName:dxf.name,originalModel:{dxf,triangles:[],size:[30,20,3]},operations:[],
  draft:{parameters:{operation:'profile2d',areaMode:'dxf-profile',dxfProfileIds:[0],tool:'flat'},toolNumber:1}};
 const opened=lazy(save(drawing,job(),drawing));
 const second=loadConfigurationState(opened.configurations[2].state).originalModel.dxf;
 assert.equal(second.segments,opened.originalModel.dxf.segments);
 assert.throws(()=>second.segments[0].a[0]=5,TypeError);
 second.thickness=8;second.originMM[0]=11;
 assert.equal(opened.originalModel.dxf.thickness,3);assert.deepEqual(opened.originalModel.dxf.originMM,[0,0]);
});

const plain=doc=>{
 const old=structuredClone(doc);
 for(const asset of old.configurationAssets)if(asset.packed){
  asset.value=JSON.parse(decompressProjectText(asset.packed,PROJECT_MAX_BYTES));
  delete asset.packed;delete asset.checksum;
 }
 for(const row of old.configurations)if(row.state.packedState)row.state=JSON.parse(decompressProjectText(row.state.packedState,PROJECT_MAX_BYTES));
 old.version=34;return JSON.stringify(old);
};

test('Packed setups · legacy migration, metadata, payload sharing and lossless geometry',()=>{
 const first=job(),second=job(60),third=job();
 third.rotation=[0,0,90];third.setup.marginX=9;
 const raw=save(first,second,third),encoded=JSON.parse(raw),old=plain(encoded);
 assert.equal(encoded.version,35);assert.equal(encoded.configurationAssets.length,2);
 assert.ok(raw.length<old.length/3);
 const opened=lazy(raw);
 assert.deepEqual(opened.originalModel,first.originalModel);
 assert.deepEqual(opened.configurations.map(c=>isDeferredConfiguration(c.state)),[false,true,true]);
 assert.equal(serializeProject(opened),raw);
 assert.equal(serializeProject(lazy(old)),raw);
 const other=loadConfigurationState(opened.configurations[2].state);
 assert.equal(other.originalModel.triangles,opened.originalModel.triangles);
 assert.notEqual(other.originalModel,opened.originalModel);
 assert.deepEqual(other.rotation,third.rotation);assert.equal(other.setup.marginX,9);
 assert.throws(()=>other.originalModel.triangles[0][0]++,TypeError);
 other.originalModel=model(90);
 assert.deepEqual(opened.originalModel,first.originalModel);
 const current={...opened.configurations[0].state,setup:{marginX:13}};
 const rows=createConfigurationBook(opened);
 assert.deepEqual(configurationRows(rows,[],'').map(x=>x.count),[0,1,1]);
 const again=lazy(serializeProject(configurationDocument(rows,current)));
 assert.equal(again.setup.marginX,13);
 assert.equal(loadConfigurationState(again.configurations[1].state).originalModel.size[0],60);
 assert.equal(loadConfigurationState(again.configurations[2].state).setup.marginX,9);
});

test('Packed setups · reorder, delete and autosave remap unopened asset IDs',()=>{
 const opened=lazy(save(job(),job(50),job(60),job(70)));
 const current=opened.configurations[0].state;
 const moved=changeConfiguration(createConfigurationBook(opened),{action:'up',id:id(3)}).next;
 const deleted=changeConfiguration(moved,{action:'delete',id:id(1)}).next;
 const renamed=changeConfiguration(deleted,{action:'rename',id:id(2),name:'Tampa'}).next;
 const raw=serializeProject(configurationDocument(renamed,current));
 assert.equal(JSON.parse(raw).configurationAssets.length,3);
 assert.ok(renamed.items.slice(1).every(item=>isDeferredConfiguration(item.state)));
 const read=parseProject(raw);
 assert.deepEqual(read.configurations.map(i=>[i.name,i.state.originalModel.size[0]]),[['Peça 1',40],['Peça 4',70],['Tampa',60]]);
});

test('Packed setups · linked STEP and multi-model assembly keep source metadata, layout and active model identity',()=>{
 const a=job(),b=job(),step=btoa('ISO-10303-21;HEADER;ENDSEC;'.repeat(600));
 a.source={name:'Teste.step',key:'source',size:atob(step).length,lastModified:3,format:'step',
  step:{encoding:'base64',data:step,translationMM:[1,2,-10],toleranceMM:.01}};
 b.assembly={size:[140,60,10],selectedId:'i1',sources:[{id:'part1',name:'A',model:b.originalModel,source:null},
  {id:'part2',name:'B',model:a.originalModel,source:a.source}],instances:[
   {id:'i1',sourceId:'part1',name:'A',rotation:[0,0,0],position:[0,0,1]},
   {id:'i2',sourceId:'part2',name:'B',rotation:[0,0,0],position:[60,0,1]}]};
 const raw=save(a,b),file=JSON.parse(raw);
 assert.deepEqual(file.configurationAssets.map(a=>[a.kind,!!a.packed]),[['model',true],['step',true]]);
 const data=lazy(raw),state=loadConfigurationState(data.configurations[1].state);
 assert.equal(state.assembly.sources[0].model,state.originalModel);
 assert.equal(state.assembly.sources[1].model.triangles,data.originalModel.triangles);
 assert.equal(state.assembly.sources[1].source.step.data,step);
 state.assembly.sources[1].source.step.translationMM[0]=99;
 assert.deepEqual(data.source.step.translationMM,[1,2,-10]);
 assert.deepEqual(state.assembly.instances[1].position,[60,0,1]);
 assert.equal(serializeProject(data),raw);
});

test('Packed setups · broken blocks, oversized claims and malicious references fail closed',()=>{
 const input=JSON.parse(save(job(),job(50)));
 for(const mutate of [
  file=>file.configurationAssets[1].packed.bytes=PROJECT_MAX_BYTES+1,
  file=>file.configurationAssets[1].packed.data='AAAA',
  file=>file.configurationAssets[1].packed.crc32=0,
  file=>file.configurationAssets[0].packed.codec='unknown',
  file=>file.configurationAssets[0].value={},
  file=>file.configurations[1].state.model=11,
  file=>file.version=34
 ]){
  const file=structuredClone(input);mutate(file);
  assert.throws(()=>lazy(JSON.stringify(file)));
 }
 // An intentionally forged outer checksum must not bypass validation on
 // activation. This also proves no inactive mesh was inflated on open/save.
 const asset=input.configurationAssets[1],p=asset.packed;
 p.crc32=(p.crc32+1)>>>0;asset.checksum=projectTextChecksum(p.codec+'|'+p.bytes+'|'+p.crc32+'|'+p.data);
 const raw=JSON.stringify(input);
 const opened=lazy(raw);
 assert.equal(serializeProject(opened),raw);
 const book=createConfigurationBook(opened);
 const current={document:opened.configurations[0].state};
 for(const action of ['activate','duplicate','delete']){
  assert.throws(()=>changeConfiguration(book,{action,id:id(action==='delete'?0:1),name:'Cópia'},current),/compactados/);
  assert.equal(book.activeId,id(0));assert.equal(book.items.length,2);
 }
 assert.throws(()=>parseProject(raw),/compactados/);
});

test('Packed setups · large metadata preserves operation drafts and rejects corrupt compressed state',()=>{
 const a=job();a.operations=Array.from({length:20},(_,i)=>({...a.operations[0],id:i+1,name:'Operação longa '.repeat(4)+i}));
 a.draft.editingId=17;a.draft.editingDirty=true;
 const raw=save(job(50),a),file=JSON.parse(raw);
 assert.ok(file.configurations[1].state.packedState);
 const saved=lazy(raw),state=saved.configurations[1].state;
 assert.ok(isDeferredConfiguration(state));assert.equal(state.operations.length,20);assert.equal(state.draft.editingDirty,true);
 assert.equal(loadConfigurationState(state).draft.editingId,17);
 file.configurations[1].state.packedState.data='XXXX';
 assert.throws(()=>lazy(JSON.stringify(file)),/compactados/);
});
