import assert from 'node:assert/strict';
import test from 'node:test';
import {createDraftTree} from '../../../src/ui/draft-tree.js';
import {photoBlock} from '../../../src/images/photo-vcarve.js';
import {parseProject,serializeProject,loadConfigurationState,isDeferredConfiguration} from '../../../src/projects/project.js';
import {parkedEdits} from '../../../src/projects/operation-drafts.js';

test('rotation revokes all local stock confirmations and isolates the tab snapshot',()=>{
 const shelf=createDraftTree({changed(){}});
 shelf.restore(['zContour','scallop','parallel'].map(operation=>({parameters:{operation,zPrecleared:true,leads:{precleared:true}}})));
 const original=shelf.snapshot();
 shelf.restore(shelf.transformed(p=>p));
 assert.ok(shelf.snapshot().drafts.every(d=>d.needsAreaReview&&!d.parameters.zPrecleared));
 assert.ok(!shelf.snapshot().drafts[2].parameters.leads.precleared);
 assert.ok(original.drafts.every(d=>d.parameters.zPrecleared));
});
function job(n=1){
 const parameters={operation:'parallel',tool:'ball',diameter:4,feed:900,areaMode:'faces',areaFaces:[1,2]};
 const draft={name:'Live',toolNumber:2,parameters,pending:false};
 const operations=Array.from({length:n},(_,i)=>({...draft,id:i+1}));
 const edit={...draft,name:'A',editingId:1,editingDirty:true,toolNumber:7,parameters:{...parameters,areaFaces:[3,4],feed:610}};
 return {name:'Config',originalModel:photoBlock(60,35,8),setup:{marginX:2},draft,operations,tools:[],drafts:[edit]};
}
test('Extra editors use a protected document only when needed and never carry toolpaths',()=>{
 const doc=job();
 const saved=serializeProject({...doc,drafts:undefined});
 assert.equal(saved,serializeProject({...doc,drafts:[]}));
 doc.drafts.push({...doc.draft,name:'B',pending:true,result:{paths:['fake']}});
 const raw=serializeProject(doc);
 assert.equal(JSON.parse(raw).version,54);
 assert.ok(!raw.includes('fake'));
 assert.throws(()=>parseProject(raw,{externalTransfer:true}));
 const restored=parseProject(raw);
 assert.deepEqual(restored.drafts.map(d=>[d.name,d.toolNumber,d.parameters.feed,d.parameters.areaFaces]),
  [['A',7,610,[3,4]],['B',2,900,[1,2]]]);
 assert.ok(parkedEdits(restored,restored.operations));
 assert.ok(!parkedEdits(restored,[]));
 assert.deepEqual(restored.operations,parseProject(saved).operations);
 assert.equal(serializeProject({...doc,drafts:[]}),saved);
});
test('20 saved items allow edits but never a new 21st item, duplicate, unknown id, bad selections or type switch',()=>{
 const doc=job(20);
 const {drafts:[edit]}=parseProject(serializeProject(doc));
 for(const drafts of [[edit,edit],[{...edit,editingId:21}],[{...doc.draft,pending:true}],
  [{...edit,parameters:{...edit.parameters,operation:'face'}}],[{...edit,parameters:{...edit.parameters,areaFaces:[500000]}}]]){
  assert.throws(()=>serializeProject({...doc,drafts}));
 }
 assert.throws(()=>serializeProject({...doc,draft:edit}));
});
test('Deferred packed configurations and linked stock retain isolated edits even on immediate resave',()=>{
 const id='bc07ab82-d8bf-4a7e-b3a7-000000000001';
 const doc={name:'Test',activeConfigurationId:id,configurations:[
  {id,name:'Setup A',state:{...job(),drafts:[]}},
  {id:id.slice(0,-1)+'2',name:'Setup B',stockFrom:id,workOffset:'G56',state:job(20)}]};
 const parsed=parseProject(serializeProject(doc),{lazyConfigurations:true});
 assert.ok(!parsed.drafts);
 const other=parsed.configurations[1].state;
 assert.ok(isDeferredConfiguration(other)&&parkedEdits(other));
 assert.equal(loadConfigurationState(other).drafts[0].name,'A');
 const next=parseProject(serializeProject(parsed));
 assert.equal(next.configurations[1].state.drafts[0].parameters.feed,610);
 assert.equal(next.configurations[1].stockFrom,id);
});
