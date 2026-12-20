import test from 'node:test';
import assert from 'node:assert/strict';
import {photoBlock} from '../../../src/images/photo-vcarve.js';
import {createAssembly,addAssemblyModel,duplicateInstance} from '../../../src/assembly/assembly.js';
import {createConfigurationBook,changeConfiguration,configurationDocument,configurationRows} from '../../../src/projects/project-configurations.js';
import {configurationBindings,propagateConfigurationCAD,dropConfigurationSources,shareRecoveredCADFaces} from '../../../src/projects/configuration-cad.js';
import {isDeferredConfiguration,parseProject,serializeProject} from '../../../src/projects/project.js';
import {updateConfigurationCAD} from '../../../src/projects/configuration-cad-update.js';

function fixture(){
 const source={name:'Block.stl',key:'cad-1',size:684,lastModified:0,solidcraftOrigin:true,
  solidcraft:{documentId:'doc-1',bodyId:'body-1',documentName:'Document',bodyName:'Block',automatic:true,revision:1}};
 const parameters={operation:'parallel',feed:1120};
 const document={name:'Block',modelName:source.name,originalModel:photoBlock(30,20,5),source,rotation:[0,0,0],
  setup:{marginX:2},draft:{parameters,toolNumber:2},operations:[{id:1,name:'Finish',parameters,toolNumber:2}],tools:[]};
 return {document,entries:[{...document.operations[0],result:{paths:[[[0,0,0]]]}}],projectSource:source,
  solidCraftBinding:{...source.solidcraft},sim:{time:15},projectFileHandle:{name:'A.ofcam'}};
}
const action=(book,current,action,name,id=book.activeId)=>changeConfiguration(book,{action,id,name},current,null,'Front');
const pack=(book,state)=>serializeProject(configurationDocument(book,state));

test('CAD sharing is explicit, scoped to peers, and survives a lazy reopen without reviving a desktop session',()=>{
 const first=createConfigurationBook(),a=fixture();
 const {next:book,state}=action(first,a,'duplicateLinked','Back');
 assert.deepEqual(configurationBindings(book,state).solidCraftBinding,a.solidCraftBinding);
 assert.deepEqual(configurationRows(book,[],null,state).map(r=>r.sharedWith),[['Back'],['Front']]);
 assert.equal(state.source.solidcraft.automatic,true);
 assert.notEqual(state.source.solidcraft,a.document.source.solidcraft);
 assert.ok(configurationRows(book,[],null,state).every(row=>row.linked&&row.canLink));
 state.rotation=[0,0,90];state.setup.marginX=8;state.operations[0].parameters.feed=555;
 const raw=pack(book,state);
 assert.equal(JSON.parse(raw).version,36);
 const opened=parseProject(raw,{lazyConfigurations:true}),restored=createConfigurationBook(opened);
 assert.equal(isDeferredConfiguration(restored.items[0].state),true);
 assert.equal(configurationBindings(restored,opened).solidCraftBinding,null);
 assert.deepEqual(configurationRows(restored,[],null,opened).map(row=>row.canLink),[true,true]);
 assert.equal(serializeProject(opened),raw);
 const model=photoBlock(32,22,5),newSource={...state.source,solidcraft:{...state.source.solidcraft,revision:2}};
 for(const target of [book,restored]){
  const changed=propagateConfigurationCAD(target,state.source,model,newSource);
  const front=changed.items[0];
  assert.equal(front.session,undefined);assert.equal(front.state.operations[0].result,undefined);
  assert.equal(front.state.operations[0].parameters.feed,1120);
  assert.deepEqual(front.state.rotation,[0,0,0]);assert.equal(front.state.setup.marginX,2);
  assert.equal(front.state.originalModel.triangles,model.triangles);
  const back=updateConfigurationCAD(state,null,model,newSource);
  const round=parseProject(pack(changed,back));
  assert.deepEqual(round.configurations.map(c=>c.state.originalModel.size),[[32,22,5],[32,22,5]]);
  assert.deepEqual(round.rotation,[0,0,90]);assert.equal(round.operations[0].parameters.feed,555);
 }
 assert.equal(book.items[0].session.entries[0].result,a.entries[0].result);
 assert.equal(pack(book,state),raw);
});

test('SolidCraft metadata changes keep cached paths. Changing body, mismatched stored revisions and orphan links are refused',()=>{
 const a=fixture(),{next:book,state}=action(createConfigurationBook(),a,'duplicateLinked','Back');
 const source=structuredClone(state.source);source.solidcraft.revision=2;
 const next=propagateConfigurationCAD(book,state.source,state.originalModel,source,{geometry:false});
 assert.equal(next.items[0].session.entries,a.entries);
 assert.equal(next.items[0].session.sim,a.sim);
 assert.equal(next.items[0].session.solidCraftBinding.revision,2);
 assert.equal(a.solidCraftBinding.revision,1);
 assert.throws(()=>pack(next,state),/compartilhada/);
 const raw=pack(next,{...state,source});
 source.solidcraft.bodyId='another-body';
 assert.throws(()=>propagateConfigurationCAD(book,state.source,state.originalModel,source),/CAD/);
 for(const corrupt of [
  file=>delete file.configurations[0].cadLinks,
  file=>file.configurations[0].cadLinks[0].key='another',
  file=>file.configurations[0].cadLinks.push(file.configurations[0].cadLinks[0]),
  file=>file.version=35
 ]){
  const file=JSON.parse(raw);corrupt(file);
  assert.throws(()=>parseProject(JSON.stringify(file),{lazyConfigurations:true}),/compartilhada/);
 }
});

test('Detaching pauses only the detached automatic connection and deletes the orphan group. Independent copies cannot propagate',()=>{
 const a=fixture(),{next:b,state}=action(createConfigurationBook(),a,'duplicateLinked','Back');
 const current={...a,document:state,projectSource:state.source};
 const {next:c,state:independent}=action(b,current,'duplicate','Other');
 assert.equal(propagateConfigurationCAD(c,independent.source,photoBlock(35,20,5),independent.source),c);
 const detached=action(b,current,'unlink');
 assert.equal(detached.session.projectSource.solidcraft.automatic,false);
 assert.equal(detached.next.items[0].session.projectSource.solidcraft.automatic,true);
 assert.equal(detached.session.entries,a.entries);
 assert.ok(detached.next.items.every(i=>!i.cadLinks));
 assert.ok(JSON.parse(pack(detached.next,detached.state)).version<36);
 const removed=action(b,current,'delete');
 assert.equal(removed.next.items[0].cadLinks,undefined);
 assert.equal(removed.next.items[0].state,undefined);
 assert.equal(removed.session.entries,a.entries);
 const three=action(b,current,'duplicateLinked','Side');
 const two=action(three.next,null,'unlink',null,b.items[0].id);
 assert.deepEqual(two.next.items.map(i=>!!i.cadLinks),[false,true,true]);
 assert.equal(two.next.items[0].state.source.solidcraft.automatic,false);
 assert.equal(two.next.items[1].state.source.solidcraft.automatic,true);
});

test('Restoring legacy STEP face ranges keeps a single verified asset across linked copies',()=>{
 const a=fixture(),source=a.document.source;
 Object.assign(source,{format:'step',size:3,step:{encoding:'base64',data:'QUJD',translationMM:[0,0,0],toleranceMM:.05}});
 const {next:book,state}=action(createConfigurationBook(),a,'duplicateLinked','Back');
 const loaded=parseProject(pack(book,state),{lazyConfigurations:true}),next=createConfigurationBook(loaded);
 const geometry={...loaded.originalModel,cadFaceRanges:[{id:'occt:1234567890abcdef',first:0,last:1}],cadTessellationToleranceMM:.05};
 const items=shareRecoveredCADFaces(next.items,next.activeId,source.key,geometry);
 const updated={...state,originalModel:geometry};
 const reopened=parseProject(pack({...next,items},updated));
 assert.deepEqual(reopened.configurations.map(c=>c.state.originalModel.cadFaceRanges),[geometry.cadFaceRanges,geometry.cadFaceRanges]);
 assert.equal(isDeferredConfiguration(next.items[0].state),true);
});

test('In an assembly update only the specified CAD body, retain placements, and reject a collision without mutating the book',()=>{
 const a=fixture(),d=a.document;
 const other={...d.source,key:'second',solidcraft:{...d.source.solidcraft,bodyId:'second'}};
 let assembly=createAssembly({model:d.originalModel,source:d.source,name:'First',size:[150,70,20]});
 assembly=addAssemblyModel(assembly,{model:photoBlock(15,15,5),name:'Other',source:other});
 assembly=duplicateInstance(assembly,assembly.selectedId);
 assembly.instances.forEach((inst,i)=>inst.position=[5+45*i,5,2]);
 d.assembly=assembly;
 a.assemblyBindings=[{sourceId:assembly.sources[1].id,binding:other.solidcraft}];
 const {next:book,state}=action(createConfigurationBook(),a,'duplicateLinked','Back');
 assert.deepEqual(configurationBindings(book,state).assemblyBindings,a.assemblyBindings);
 assert.equal(book.items[0].cadLinks.length,2);
 const original=pack(book,state),revision={...other,solidcraft:{...other.solidcraft,revision:2}};
 const updated=propagateConfigurationCAD(book,other,photoBlock(12,15,5),revision);
 const next=updated.items[0].state;
 assert.equal(next.originalModel,d.originalModel);
 assert.equal(next.assembly.sources[1].source.solidcraft.revision,2);
 assert.deepEqual(next.assembly.instances.map(p=>p.position),assembly.instances.map(p=>p.position));
 assert.throws(()=>propagateConfigurationCAD(book,other,photoBlock(60,15,5),revision),/invalidLayout/);
 assert.equal(pack(book,state),original);
 const dropped=dropConfigurationSources(book,new Set([other.key]));
 assert.deepEqual(dropped.items.map(i=>i.cadLinks.map(l=>l.key)),[['cad-1'],['cad-1']]);
});
