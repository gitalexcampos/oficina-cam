import test from 'node:test';
import assert from 'node:assert/strict';
import {readConfigurationImport,importConfigurationItems} from '../../../src/projects/configuration-import.js';
import {parseProject,serializeProject,PROJECT_MAX_CONFIGURATIONS} from '../../../src/projects/project.js';
import {photoBlock} from '../../../src/images/photo-vcarve.js';

const label='Configuração 1';
const uid=i=>'be745887-371d-49cc-b3ba-'+String(i).padStart(12,'0');
const book={activeId:uid(0),items:[{id:uid(0),name:null}]};
function job(size=30){
 return {name:'Projeto externo',modelName:'Caixa.stl',originalModel:photoBlock(size,20,4),
  source:{key:'original',name:'Caixa.stl',size:684,lastModified:40},setup:{marginX:3,marginY:1,originRef:'stock'},
  draft:{parameters:{operation:'parallel',parallelAngle:90},name:'Rascunho',toolNumber:2,pending:true,editingId:1},
  operations:[{id:1,name:'Acabamento',toolNumber:2,parameters:{operation:'parallel',tool:'ball',diameter:4,feed:965},
   result:{paths:[[[0,0,-3],[5,0,-3]]]}}],tools:[],rotation:[0,0,90],postProcessor:'grbl'};
}
function pack(rows){
 return serializeProject({name:'Outro projeto',activeConfigurationId:rows[0].id,configurations:rows});
}
function body(key){
 return {key,name:'Peça.step',size:4,lastModified:3,format:'step',step:{encoding:'base64',data:btoa('STEP'),translationMM:[1,2,-10],toleranceMM:.01},
  solidcraft:{documentId:'doc',bodyId:key,documentName:'Tampa',bodyName:'Corpo',revision:7,automatic:true}};
}
test('Import setups · legacy project keeps editable input and draft, never inherits the file destination, handle key or cached paths',()=>{
 const old=job();old.name='  Minha\ttampa  ';old.source.handle={path:'private'};old.projectFileHandle={};
 const source=readConfigurationImport(serializeProject(old),label);
 const [item]=source.items;
 assert.equal(item.name,'Minha tampa');assert.equal(item.count,1);
 const [copy]=importConfigurationItems(book,source,[item.id],label);
 assert.notEqual(copy.id,item.id);assert.notEqual(copy.state.source.key,item.state.source.key);
 assert.equal(copy.state.source.handle,undefined);assert.equal(copy.state.projectFileHandle,undefined);
 assert.equal(copy.state.operations[0].result,undefined);
 assert.equal(copy.state.draft.pending,true);assert.equal(copy.state.draft.editingId,1);
 assert.equal(copy.state.postProcessor,'grbl');assert.deepEqual(copy.state.rotation,[0,0,90]);
 copy.state.operations[0].parameters.feed=501;copy.state.draft.parameters.parallelAngle=10;
 assert.equal(item.state.operations[0].parameters.feed,965);assert.equal(item.state.draft.parameters.parallelAngle,90);
 assert.equal(parseProject(pack([copy])).operations[0].parameters.feed,501);
});
test('Import setups · selected jobs follow source order and collisions respect accents, default labels and the UTF-16 length limit',()=>{
 const long='a'.repeat(115)+'🔩abc';
 const target={...book,items:[...book.items,{id:uid(9),name:'PEÇA'},{id:uid(10),name:long}]};
 const names=[label,'Descartar','Pec\u0327a','Peça',long];
 const source=readConfigurationImport(pack(names.map((name,i)=>({id:uid(i+1),name,state:job(20+i)}))),label);
 const saved=structuredClone({target,source});
 const rows=importConfigurationItems(target,source,[uid(5),uid(4),uid(3),uid(1)],label);
 assert.deepEqual(rows.map(row=>row.name),[label+' (2)','Pec\u0327a (2)','Peça (3)','a'.repeat(115)+' (2)']);
 assert.deepEqual(parseProject(pack(rows)).configurations.map(row=>row.state.originalModel.size[0]),[20,22,23,24]);
 assert.deepEqual({target,source},saved);
});
test('Import setups · packed jobs keep independent placement and metadata with shared geometry, and never enable automatic CAD updates',()=>{
 const a=job();a.source=body('body-a');
 a.originalModel.triangles=Array.from({length:600},(_,i)=>a.originalModel.triangles[i%12].slice());
 const b=structuredClone(a);b.rotation=[0,0,0];b.setup.marginX=12;
 const raw=pack([{id:uid(1),name:'Frente',state:a},{id:uid(2),name:'Verso',state:b}]);
 assert.ok(JSON.parse(raw).configurationAssets.some(a=>a.packed));
 const source=readConfigurationImport(raw,label);
 const [front,back]=importConfigurationItems(book,source,[uid(1),uid(2)],label);
 assert.equal(front.cadLinks,undefined);assert.notEqual(front.state.source.key,back.state.source.key);
 assert.equal(front.state.originalModel.triangles,back.state.originalModel.triangles);
 assert.equal(front.state.source.solidcraft.automatic,false);assert.equal(back.state.source.solidcraft.automatic,false);
 assert.equal(front.state.source.solidcraft.bodyId,'body-a');assert.equal(back.state.source.step.data,btoa('STEP'));
 front.state.source.step.translationMM[0]=13;
 assert.equal(back.state.source.step.translationMM[0],1);assert.equal(source.items[0].state.source.step.translationMM[0],1);
 assert.equal(source.items[0].state.source.solidcraft.automatic,true);
 assert.equal(back.state.setup.marginX,12);assert.deepEqual(back.state.rotation,[0,0,0]);
});
test('Import setups · only links between selected peers survive, scoped anew per import, including secondary assembly sources',()=>{
 const a=job(),b=job(),c=job();
 a.source=body('body-a');b.source=body('body-b');c.source=body('body-a');
 a.rotation=[0,0,0];
 a.assembly={size:[115,64,20],selectedId:'i1',sources:[{id:'part1',name:'A',model:a.originalModel,source:a.source},
  {id:'part2',name:'B',model:b.originalModel,source:b.source}],instances:[
   {id:'i1',sourceId:'part1',name:'A',rotation:[0,0,0],position:[0,0,1]},
   {id:'i2',sourceId:'part2',name:'B',rotation:[0,0,0],position:[60,0,1]}]};
 const one={key:'body-a',group:uid(7)},two={key:'body-b',group:uid(8)};
 const raw=pack([{id:uid(1),name:'A e B',state:a,cadLinks:[one,two]},{id:uid(2),name:'B',state:b,cadLinks:[two]},
  {id:uid(3),name:'A',state:c,cadLinks:[one]}]);
 const source=readConfigurationImport(raw,label),initial=structuredClone(source);
 const select=ids=>importConfigurationItems(book,source,ids,label);
 const rows=select([uid(1),uid(2)]),[assembly,peer]=rows;
 const {sources}=assembly.state.assembly;
 assert.equal(sources[0].model,assembly.state.originalModel);assert.equal(sources[0].source,assembly.state.source);
 assert.equal(sources[1].source.solidcraft.automatic,false);
 assert.notEqual(assembly.state.source.key,'body-a');assert.notEqual(sources[1].source.key,'body-b');
 assert.equal(assembly.cadLinks.length,1);assert.deepEqual(peer.cadLinks,assembly.cadLinks);
 assert.notEqual(assembly.cadLinks[0].group,uid(8));assert.equal(assembly.cadLinks[0].key,sources[1].source.key);
 assert.equal(peer.state.source.key,sources[1].source.key);
 assert.deepEqual(parseProject(pack(rows)).configurations.map(r=>r.cadLinks),rows.map(r=>r.cadLinks));
 const again=select([uid(1),uid(2)])[0];
 assert.notEqual(again.cadLinks[0].group,assembly.cadLinks[0].group);assert.notEqual(again.cadLinks[0].key,assembly.cadLinks[0].key);
 assert.equal(select([uid(1)])[0].cadLinks,undefined);assert.deepEqual(source,initial);
});
test('Import setups · reject corrupted inactive jobs, unknown or repeated IDs and capacity overflow without partially changing the destination',()=>{
 const raw=pack([{id:uid(1),name:'A',state:job()},{id:uid(2),name:'B',state:job()}]);
 const source=readConfigurationImport(raw,label),bad=JSON.parse(raw);
 bad.configurations[1].state.operations[0].toolNumber=0;
 assert.throws(()=>readConfigurationImport(JSON.stringify(bad),label));
 assert.throws(()=>readConfigurationImport('not a project',label));
 for(const ids of [[],null,[uid(1),uid(1)],[uid(1),uid(9)]])assert.throws(()=>importConfigurationItems(book,source,ids,label));
 const full={...book,items:Array.from({length:PROJECT_MAX_CONFIGURATIONS-1},(_,i)=>({id:uid(50+i),name:'Original '+i}))};
 const before=structuredClone(full);
 assert.throws(()=>importConfigurationItems(full,source,[uid(1),uid(2)],label),/32 configurações/);
 assert.deepEqual(full,before);
});
