import test from 'node:test';
import assert from 'node:assert/strict';
import {changeConfiguration,configurationDocument,configurationRows,configurationSession,createConfigurationBook} from '../../../src/projects/project-configurations.js';
import {isDeferredConfiguration,parseProject,serializeProject} from '../../../src/projects/project.js';
import {createProjectAutosave} from '../../../src/projects/project-persistence.js';
import {photoBlock} from '../../../src/images/photo-vcarve.js';
import {dxfStockModel,dxfPaths,validateDXFDrawing} from '../../../src/importers/dxf.js';
import {rotateModel} from '../../../src/cam/engine.js';

function session(name='Frente',size=30){
 const document={
  name:'Painel',modelName:name+'.stl',originalModel:photoBlock(size,20,4),rotation:[0,0,0],
  source:{key:'source',name:name+'.stl',size:684,lastModified:42},setup:{marginX:2},postProcessor:'mach3',
  draft:{toolNumber:2,parameters:{operation:'parallel'},pending:true,editingDirty:true,editingId:1,name:'Pendente'},
  operations:[{id:1,name:'Acabamento',toolNumber:2,parameters:{operation:'parallel',feed:1200}}],tools:[]
 };
 return {document,fields:{'project-name':{value:'Painel'},feed:{value:'1210'}},labels:{'project-summary':{text:'OK'}},
  entries:[{...document.operations[0],result:{paths:[[1]]}}],sim:{time:2},projectFileHandle:{name:'A.ofcam'},projectRevision:2,
  projectAutosaveEnabled:true,projectRecovery:{raw:'a private recovery'},projectSource:document.source,projectDirty:true};
}
const change=(book,current,action,id,name)=>changeConfiguration(book,{action,id,name},current,session('Exemplo',20),'Configuração 1');

test('Duplicating keeps the setup independent and never reuses live paths, drafts, or CAD connections',()=>{
 const first=createConfigurationBook(),a=session();
 a.document.source.solidcraft={automatic:true,bodyId:'body'};
 const {next,state}=change(first,a,'duplicate',first.activeId,'Verso');
 assert.equal(first.items.length,1);
 assert.equal(next.items[0].session.projectRecovery,undefined);
 assert.equal(next.items[0].session.projectFileHandle,undefined);
 assert.equal(next.items[0].session.sim,a.sim);
 assert.equal(next.items[0].session.entries[0].result,a.entries[0].result);
 assert.equal(state.draft.editingId,null);
 assert.equal(state.draft.pending,false);
 assert.equal(state.source.solidcraft.automatic,false);
 assert.equal(a.document.source.solidcraft.automatic,true);
 state.operations[0].parameters.feed=400;
 assert.notEqual(state.originalModel,a.document.originalModel);
 assert.equal(state.originalModel.triangles,a.document.originalModel.triangles);
 assert.throws(()=>{state.originalModel.triangles[0][0]+=1;},TypeError);
 assert.throws(()=>{state.originalModel.triangles.splice(1,1);},TypeError);
 assert.throws(()=>{a.document.originalModel.triangles[0].fill(0);},TypeError);
 const rotated=rotateModel(state.originalModel,[0,0,90]);
 assert.deepEqual(rotated.size,[20,30,4]);
 state.originalModel=photoBlock(25,18,4);
 state.setup.marginX=10;
 assert.equal(a.document.operations[0].parameters.feed,1200);
 assert.notDeepEqual(a.document.originalModel,state.originalModel);
 assert.equal(a.document.setup.marginX,2);
 assert.deepEqual(configurationRows(next,state.operations,'Setup 1').map(row=>row.stale),[false,true]);
 const copied=change(next,{document:state},'emptyCopy',first.activeId,'Teste');
 assert.deepEqual(copied.state.operations,[]);
 assert.equal(copied.state.setup.marginX,2);
 assert.equal(copied.state.draft.editingId,null);
 assert.equal(copied.state.draft.editingDirty,false);
 assert.equal(copied.state.originalModel.triangles,a.document.originalModel.triangles);
});

test('A layout copy keeps its primary source aligned, shares geometry and isolates transforms and CAD link metadata',()=>{
 const a=session(),first=createConfigurationBook(),other=photoBlock(15,15,6);
 other.cadFaceRanges=[{id:'occt:1234567890abcdef',first:0,last:1}];
 other.cadTessellationToleranceMM=.02;
 const link={key:'body',name:'Body.step',lastModified:10,size:4,format:'step',
  step:{encoding:'base64',data:btoa('STEP'),translationMM:[-2,3,7],toleranceMM:.02},
  solidcraft:{documentId:'doc',bodyId:'body',documentName:'CAD',bodyName:'Base',revision:1,automatic:true}};
 a.document.assembly={size:[125,90,36],selectedId:'p1',
  sources:[{id:'s0',name:'A',model:a.document.originalModel,source:a.document.source},{id:'s1',name:'B',model:other,source:link}],
  instances:[{id:'p0',sourceId:'s0',name:'A',position:[0,0,0],rotation:[0,0,0]},
   {id:'p1',sourceId:'s1',name:'B',position:[55,0,1],rotation:[0,0,90]}]};
 const {next,state}=change(first,a,'duplicate',first.activeId,'Cópia');
 const [base,cad]=state.assembly.sources;
 assert.equal(base.model,state.originalModel);
 assert.equal(base.source,state.source);
 assert.notEqual(base.source,a.document.source);
 assert.equal(cad.model.triangles,other.triangles);
 assert.equal(cad.model.cadFaceRanges,other.cadFaceRanges);
 assert.throws(()=>{cad.model.cadFaceRanges[0].id='edited';},TypeError);
 assert.equal(cad.source.solidcraft.automatic,false);
 assert.equal(link.solidcraft.automatic,true);
 cad.source.step.translationMM[2]=5;
 cad.source.solidcraft.bodyId='Body 2';
 state.assembly.instances[1].position[0]=65;
 assert.equal(a.document.assembly.instances[1].position[0],55);
 assert.equal(link.step.translationMM[2],7);
 assert.equal(link.solidcraft.bodyId,'body');
 const reopened=parseProject(serializeProject(configurationDocument(next,state)));
 assert.equal(reopened.assembly.instances[1].position[0],65);
 assert.equal(reopened.assembly.sources[1].source.step.translationMM[2],5);
});

test('Vector duplicates keep independent stock thickness and origin while sharing immutable points, arcs and path metadata',()=>{
 const first=createConfigurationBook(),a=session();
 const drawing=validateDXFDrawing({name:'Selo.svg',sourceFormat:'svg',unit:'mm',thickness:4,originMM:[5,8],
  segments:[{a:[20,10],b:[20,10],c:[10,10],r:10,t:0,s:2*Math.PI,full:true}],
  vectorPaths:[{first:0,count:1,closed:true,group:0,rule:'nonzero'}]});
 a.document.originalModel=dxfStockModel(drawing);
 const {state}=change(first,a,'emptyCopy',first.activeId,'Novo');
 const copy=state.originalModel.dxf;
 assert.notEqual(copy,drawing);
 assert.equal(copy.segments,drawing.segments);
 assert.equal(copy.vectorPaths,drawing.vectorPaths);
 assert.deepEqual(dxfPaths(copy),dxfPaths(drawing));
 assert.throws(()=>{copy.segments[0].c[0]=1;},TypeError);
 assert.throws(()=>{copy.vectorPaths[0].first=2;},TypeError);
 copy.originMM[0]=22;copy.thickness=9;
 assert.equal(drawing.originMM[0],5);
 assert.equal(drawing.thickness,4);
});

test('Older inactive previews release stock and analysis, retaining operations and the camera without mutating the old book',()=>{
 const first=createConfigurationBook(),a=session(),b=session('B'),c=session('C');
 a.workspace={workbench:'xyz',panel:'simulation',tab:'simulation'};
 a.simulationPanelOpen=true;a.simActive=true;a.simTarget=100;
 a.simulationViewBefore={yaw:.31,pitch:.6,zoom:2,panX:10,panY:0,roll:.5,showLimits:false};
 a.document.view={yaw:.9,simulationMaterial:'oak',showPath:false};
 a.reachAnalysis={analysis:{mesh:[1]},sourceModel:a.document.originalModel,displayModel:{},choice:'current',resolution:2};
 const second=change(first,a,'new',null,'B').next;
 const third=change(second,b,'new',null,'C').next;
 const old=third.items[0].session;
 assert.equal(second.items[0].session.sim,a.sim);
 assert.equal(second.items[0].session.workspace.panel,'simulation');
 assert.equal(second.items[0].session.document.view.yaw,.9);
 assert.equal(third.items[1].session.sim,b.sim);
 assert.equal(old.sim,null);
 assert.equal(old.simTarget,0);
 assert.equal(old.simActive,false);
 assert.equal(old.simulationPanelOpen,false);
 assert.equal(old.workspace.panel,null);
 assert.equal(old.simulationViewBefore,null);
 assert.equal(old.document.view.yaw,.31);
 assert.equal(old.document.view.showLimits,false);
 assert.equal(old.document.view.simulationMaterial,'oak');
 assert.equal(old.fields.showpath.checked,true);
 assert.deepEqual(old.reachAnalysis,{choice:'current',resolution:2});
 assert.equal(old.entries[0].result,a.entries[0].result);
 assert.equal(old.document.draft,a.document.draft);
 assert.equal(third.items[0].state,old.document);
 const back=change(third,c,'activate',second.activeId);
 assert.equal(back.session.sim,b.sim);
 assert.equal(back.next.items[2].session.sim,c.sim);
});

test('Switching back preserves a live simulation and path but uses the most recent Save As and revision',()=>{
 const book=createConfigurationBook(),a=session(),b=session('B');
 const {next}=change(book,a,'new',null,'B');
 b.fields['project-name'].value=b.document.name='Painel alterado';
 b.projectRevision=8;b.projectFileHandle={name:'Painel alterado.ofcam'};
 b.projectRecovery={raw:'current'};b.projectDirty=false;
 const back=change(next,b,'activate',book.activeId);
 const restored=configurationSession(back.session,b);
 assert.equal(restored.entries[0].result,a.entries[0].result);
 assert.equal(restored.sim,a.sim);
 assert.equal(restored.document.draft.editingId,1);
 assert.equal(restored.projectRevision,8);
 assert.equal(restored.projectFileHandle,b.projectFileHandle);
 assert.equal(restored.projectRecovery,b.projectRecovery);
 assert.equal(restored.projectDirty,false);
 assert.equal(restored.fields['project-name'].value,b.document.name);
 assert.equal(restored.document.name,b.document.name);
 assert.equal(restored.fields.feed,a.fields.feed);
});

test('One autosave includes edits made on both sides of a switch and reopens on the same setup',async()=>{
 let book=createConfigurationBook(),current=session(),raw;
 const original=book.activeId;
 const snapshot=()=>serializeProject(configurationDocument(book,current.document));
 assert.equal(snapshot(),serializeProject(current.document));
 const scheduler=createProjectAutosave({save:async()=>{raw=snapshot();}});
 current.document.setup.marginX=3;scheduler.markDirty();
 const copy=change(book,current,'duplicate',original,'Fundo');
 book=copy.next;current={document:copy.state};
 current.document.postProcessor='grbl';
 current.document.operations[0].parameters.feed=500;
 scheduler.markDirty();
 await scheduler.flush();
 const data=parseProject(raw);
 assert.equal(data.activeConfigurationId,book.activeId);
 assert.equal(data.postProcessor,'grbl');
 assert.equal(data.operations[0].parameters.feed,500);
 assert.equal(data.configurations[0].state.setup.marginX,3);
 assert.equal(data.configurations[0].state.operations[0].parameters.feed,1200);
 assert.equal(data.configurations[0].state.draft.editingDirty,true);
 assert.equal(raw.includes('private recovery'),false);
 assert.equal(raw.includes('A.ofcam'),false);
 const opened=createConfigurationBook(data);
 const back=change(opened,current,'activate',original);
 assert.equal(back.session,undefined);
 assert.equal(back.state.postProcessor,'mach3');
 assert.equal(back.state.operations[0].result,undefined);
 assert.equal(parseProject(serializeProject(configurationDocument(back.next,back.state))).activeConfigurationId,original);
});

test('Order, renaming and deletion never change the selected setup by index or remove the last one',()=>{
 const first=createConfigurationBook(),a=session(),b=session('B');
 assert.throws(()=>change(first,a,'delete',first.activeId));
 const copy=change(first,a,'new',null,'Outra');
 assert.equal(copy.state.modelName,'Exemplo.stl');
 const id=copy.next.activeId;
 const moved=change(copy.next,null,'up',id).next;
 assert.equal(moved.items[0].id,id);
 assert.equal(moved.activeId,id);
 const renamed=change(moved,null,'rename',first.activeId,'Tampa').next;
 assert.throws(()=>change(renamed,null,'rename',id,' tampa '));
 const deleted=change(renamed,b,'delete',id);
 assert.equal(deleted.next.activeId,first.activeId);
 assert.equal(deleted.next.items[0].name,'Tampa');
 assert.equal(deleted.state,a.document);
 const remaining=change(renamed,null,'delete',first.activeId);
 assert.equal(remaining.next.activeId,id);
 assert.equal(remaining.next.items.length,1);
});

test('Duplicating an unopened configuration resolves its own inputs without consuming the deferred source',()=>{
 const first=createConfigurationBook(),a=session(),b=session('B');
 const second=change(first,a,'duplicate',first.activeId,'B');
 b.document=second.state;b.document.setup.marginX=12;
 const raw=serializeProject(configurationDocument(second.next,b.document));
 const loaded=parseProject(raw,{lazyConfigurations:true});
 const {configurations,activeConfigurationId,...active}=loaded;
 const opened=createConfigurationBook(loaded);
 const untouched=configurations[0].state;
 assert.equal(isDeferredConfiguration(untouched),true);
 assert.equal(untouched.originalModel,undefined);
 assert.deepEqual(configurationRows(opened,b.entries,'A').map(r=>r.count),[1,1]);
 const duplicate=change(opened,{...b,document:active},'duplicate',first.activeId,'C');
 assert.equal(duplicate.state.setup.marginX,2);
 assert.equal(duplicate.state.originalModel.triangles,active.originalModel.triangles);
 duplicate.state.setup.marginX=21;
 assert.equal(duplicate.next.items[0].state,untouched);
 assert.equal(isDeferredConfiguration(untouched),true);
 const reopened=parseProject(serializeProject(configurationDocument(duplicate.next,duplicate.state)));
 assert.deepEqual(reopened.configurations.map(s=>s.state.setup.marginX),[2,21,12]);
 assert.equal(reopened.configurations[2].id,activeConfigurationId);
 assert.equal(reopened.activeConfigurationId,duplicate.next.activeId);
 const original=change(duplicate.next,{document:duplicate.state},'activate',first.activeId);
 assert.equal(original.state.setup.marginX,2);
 assert.equal(original.state.originalModel.triangles,duplicate.state.originalModel.triangles);
});
