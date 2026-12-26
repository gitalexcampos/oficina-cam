import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createProjectDraft} from '../../../src/application/project-draft.js';

const path=()=>({paths:[[[0,1,2],[1,2,3]]]});
function harness(){
 const src={id:'inactive',setupId:'secondary',active:false,activeSetupId:'first',identity:{},revision:7,documentGeneration:9,
  machine:{holder:12},model:{triangles:[]},originalModel:{},setup:{marginX:2},rotation:[0,0,0],stockStamp:'stock-1',
  entries:[1,2,3].map(id=>({id,name:'Secret '+id,toolNumber:id,parameters:{operation:'parallel',areaFaces:[id]},result:path()}))};
 const prior=src.entries,authority={session:{},owner:{},generation:2,valid:()=>true};
 let commits=0;
 const target={projectId:src.id,setupId:src.setupId,expectedRevision:7};
 const draft=createProjectDraft({
  state:(id,setup)=>id===src.id&&setup===src.setupId?{...src}:null,
  publish(entries){commits++;src.entries=entries;src.revision++;return src.revision;}
 },target,authority);
 return {src,authority,prior,draft,ticket:draft.ticket,commits:()=>commits};
}
test('inactive project proposals detach inputs and retain untouched result identity through one publication',()=>{
 const {src,prior,draft,ticket,commits}=harness();
 const edit={...prior[1],result:null,parameters:{operation:'adaptive3d',restMachining:true,areaFaces:[50]}};
 const next=draft.propose(ticket,[3,edit]);
 edit.parameters.areaFaces.push(51);
 const impact=draft.summary(next);
 assert.equal(impact.draftRevision,1);assert.deepEqual(impact.removed,[1]);
 assert.deepEqual(impact.operations.map(e=>[e.id,e.from,e.to,e.invalidated,e.dependencies]),[[3,2,0,false,[]],[2,1,1,true,[3]]]);
 assert.doesNotMatch(JSON.stringify(impact),/Secret|parameters|paths|areaFaces|owner/);
 assert.equal(src.entries,prior);
 assert.throws(()=>draft.apply(ticket),{code:'DRAFT_CONFLICT'});
 assert.throws(()=>draft.apply({...next,draftId:'other'}),{code:'DRAFT_CONFLICT'});
 assert.equal(draft.apply(next),8);
 assert.equal(src.entries[0],prior[2]);assert.equal(src.entries[0].result,prior[2].result);
 assert.equal(src.entries[1].result,null);assert.deepEqual(src.entries[1].parameters.areaFaces,[50]);
 assert.throws(()=>draft.apply(next),{code:'DRAFT_CONFLICT'});assert.equal(commits(),1);
});
test('malformed changes, discarded tickets and concurrent attempts never publish',async()=>{
 const {draft,ticket,src,prior,commits}=harness();
 for(const rows of [[1,1],[prior[0]],[4]])assert.throws(()=>draft.propose(ticket,rows));
 let resume;
 const pending=draft.calculate(ticket,2,()=>new Promise(resolve=>{resume=resolve;}));
 assert.throws(()=>draft.propose(ticket,[1,2]),{code:'APP_BUSY'});
 draft.discard(ticket);resume(path());
 await assert.rejects(pending,{code:'DRAFT_CONFLICT'});
 assert.throws(()=>draft.summary(ticket),{code:'DRAFT_CONFLICT'});
 assert.equal(commits(),0);assert.equal(src.entries,prior);
});
test('revision, setup, model, policy and ABA replacements fence the final transaction',()=>{
 for(const change of [
  s=>s.revision++,s=>s.identity={},s=>s.originalModel={},s=>s.model.triangles=[],s=>s.documentGeneration++,
  s=>s.setupId='new',s=>s.activeSetupId='secondary',s=>s.stockStamp='stock-2',s=>s.machine.holder++,
  s=>s.catalogGeneration=3,s=>s.policyId='new',s=>s.pendingEdits=true,s=>s.projectPending=true,
  s=>s.entries[0].result=path(),(_,a)=>a.session={},(_,a)=>a.owner={},(_,a)=>a.generation++,(_,a)=>a.valid=()=>false
 ]){
  const {draft,ticket,src,authority,commits}=harness();
  const key=draft.propose(ticket,[1,2]);
  change(src,authority);
  assert.throws(()=>draft.apply(key),undefined,String(change));assert.equal(commits(),0);
  draft.discard(key);
 }
});
test('an unsuccessful final calculation rolls back, a retry consumes the staged physical sequence',async()=>{
 const {draft,ticket,src,prior,commits}=harness();
 await assert.rejects(draft.calculate(ticket,null,async({id})=>id===3?{paths:[[]]}:path()),{code:'CALCULATION_FAILED'});
 assert.equal(src.entries,prior);assert.equal(commits(),0);assert.equal(draft.summary(ticket).operations.length,0);
 const first=path();
 const key=await draft.calculate(ticket,null,async({id,entries,p})=>{
  assert.equal(src.entries,prior);assert.equal(p.marginX,2);
  p.areaFaces.push(999);
  if(id>1)assert.equal(entries[0].result,first);
  return id===1?first:path();
 });
 assert.equal(draft.apply(key),8);assert.equal(src.entries[0].result,first);
 assert.deepEqual(prior[0].parameters.areaFaces,[1]);assert.deepEqual(src.entries[0].parameters.areaFaces,[1]);
});

test('full batches clear dependency warnings and source-only recalculation leaves consumers stale',async()=>{
 for(const single of [true,false]){
  const {src,draft,ticket}=harness();
  const consumer=src.entries[1];
  const rest={...consumer,result:null,parameters:{operation:'adaptive3d',restMachining:true}};
  const planar={...src.entries[2],result:null,parameters:{operation:'contours2d',contourHeight:'previous'}};
  const proposal=draft.propose(ticket,[1,rest,planar]);
  assert.equal(draft.summary(proposal).operations.at(-1).previousHeightFrom,2);
  const key=await draft.calculate(proposal,single?1:null,async({id,p})=>{
   if(id===3)assert.equal(p.contourPreviousZ,-2);
   return {paths:[[[0,0,-2],[1,1,-2]]],origin:{position:[0,0,0]},p,...(id===2?{
    restStock:{nx:1,ny:1,h:.2,heights:new Float64Array([-2])},restMachining:{sourceOperationIds:[1]}
   }:{})};
  });
  draft.apply(key);
  for(const entry of src.entries.slice(1)){
   if(single){
    assert.equal(entry.result,null);assert.ok(entry.staleReason);
   }else{
    assert.ok(entry.result);assert.equal(entry.staleReason,null);assert.equal(entry.needsAreaReview,false);
   }
  }
 }
});

test('label-only proposals share host results and an in-place input edit cannot pass an old draft fence',()=>{
 const {src,draft,ticket,prior}=harness();
 const rename={...prior[0],parameters:structuredClone(prior[0].parameters),result:null,name:'Rename',selected:false};
 const key=draft.propose(ticket,[rename,2,3]);
 draft.apply(key);
 assert.equal(src.entries[0].name,'Rename');assert.equal(src.entries[0].selected,false);
 assert.equal(src.entries[0].result,prior[0].result);assert.equal(src.entries[0].parameters,prior[0].parameters);
 const h=harness(),later=h.draft.propose(h.ticket,[1,2]);
 h.src.entries[0].parameters.depth=2;
 assert.throws(()=>h.draft.apply(later),{code:'REVISION_CONFLICT'});
 delete h.src.entries[0].parameters.depth;
 assert.throws(()=>h.draft.apply(later),{code:'REVISION_CONFLICT'});
 assert.equal(h.commits(),0);
});

test('assisted calculation cannot assume an initial REST cut or accept only a path without stock evidence',async()=>{
 for(const isolated of [true,false]){
  const {draft,ticket,prior,commits}=harness();
  const rest={...prior[1],result:null,parameters:{operation:'adaptive3d',restMachining:true}};
  const key=draft.propose(ticket,isolated?[rest]:[1,rest]);
  let calls=0;
  await assert.rejects(draft.calculate(key,2,async({p})=>{calls++;return {...path(),p};}),{code:'stockMissing'});
  assert.equal(calls,isolated?0:1);assert.equal(commits(),0);
 }
});
