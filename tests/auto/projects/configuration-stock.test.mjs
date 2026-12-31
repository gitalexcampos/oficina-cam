import {setupOutputJobs,setupHistory,invalidateStockSessions,markSetupResult,configurationWorkMessage,checkSetupOrder,projectStockStamp,checkStockSequence,updatedSetupBook} from '../../../src/projects/configuration-work.js';
import {createConfigurationBook,changeConfiguration} from '../../../src/projects/project-configurations.js';
import {createProjectDraft} from '../../../src/application/project-draft.js';
import {createPlanarWallClearance} from '../../../src/cam/2d/planar-wall-clearance.js';
import {createMCPApplication} from '../../../src/desktop/mcp-app.js';
import {setupProgramLines} from '../../../src/postprocessors/setup-program.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {validateFixtures} from '../../../src/safety/fixtures.js';

import test from 'node:test';
import assert from 'node:assert/strict';
import {previousSetupOperations,setupStockSeed} from '../../../src/projects/configuration-stock.js';
import {resolveOrigin,generate} from '../../../src/cam/engine.js';
import {createRestStock} from '../../../src/cam/3d/rest-stock.js';
import {createProgram,prepareMachiningContext,minimumCutHeight} from '../../../src/postprocessors/program.js';
import {createStock} from '../../../src/simulation/simulation.js';
import {photoBlock} from '../../../src/images/photo-vcarve.js';
import {createAssembly} from '../../../src/assembly/assembly.js';

function setup(id,overrides={},y=4){
 const model=photoBlock(20,14,5);
 const block={marginX:1,marginY:2,top:0,bottomMargin:1,originRef:'model',originAxis:'x+',originZ:'model-top',...overrides};
 const p={...block,operation:'parallel',areaMode:'stock',tool:'flat',diameter:3,flute:8,reach:20,feed:1000,plunge:300,safe:5,rpm:15000,step:1,resolution:.2,direction:'x'};
 const operation={id:1,name:'Pass '+id,toolNumber:1,parameters:p,selected:false};
 const result={p,modelSize:model.size,orientation:[0,0,0],origin:resolveOrigin(model.size,p),paths:[[[2,y,-2],[18,y,-2]]],limits:{stockTop:0,top:0,bottom:-5}};
 return {id,name:'Setup '+id,document:{originalModel:model,rotation:[0,0,0],setup:block,operations:[operation]},entries:[{...operation,result}]};
}
const at=(s,x,y)=>s.heights[Math.floor((y-s.y0)/s.h)*s.nx+Math.floor((x-s.x0)/s.h)];

test('carry over physical stock across XYZ zeros and axis directions without replaying earlier cuts in the destination program',()=>{
 const a=setup('A',{originRef:'custom',originX:1.1114,originY:-2.2223,originZ:'custom',originZValue:2.0004});
 const b=setup('B',{originRef:'stock',originPoint:8,originZ:'stock-bottom',originAxis:'y-'},10);
 const original=structuredClone(a);
 const previous=previousSetupOperations([a],b),prior=previous[0].result,result=b.entries[0].result;
 assert.equal(previous[0].id,'setup/A/1');
 assert.deepEqual(prior.origin,result.origin);
 assert.equal(prior.sourceSetupOrigin,a.entries[0].result.origin);
 assert.equal(prior.paths,a.entries[0].result.paths);
 assert.equal(minimumCutHeight(prior),minimumCutHeight(a.entries[0].result));
 const program=createProgram(b.entries),seed=setupStockSeed(program,previous);
 const direct=createRestStock(a.document.originalModel,a.entries[0].result.p,a.entries,seed);
 assert.deepEqual(seed.heights,direct.heights,'replay rounded in the source coordinate system');
 assert.ok(at(seed,5,4)<-1.99);
 assert.equal(at(seed,5,10),0);
 assert.equal(seed.sources[0].id,'setup/A/1');
 const sim=createStock({...program,restStock:seed});
 assert.equal(sim.initialState,'previous-operations');
 assert.ok(sim.initialHeights.some(z=>z<-1.99));
 assert.equal(program.operations.length,1);
 assert.equal(program.paths[0][0][1],10);
 assert.deepEqual(a,original);
});

test('retain all previous stock operations in order even with repeated local IDs and unchecked rows',()=>{
 const a=setup('A'),b=setup('B',{},10),c=setup('C');
 const list=previousSetupOperations([a,b],c),result=c.entries[0].result;
 const context=prepareMachiningContext({...result.p,operation:'adaptive3d',restMachining:true},[...list,...c.entries],1);
 assert.deepEqual(context.previousOperations.map(e=>e.id),['setup/A/1','setup/B/1']);
 const stock=setupStockSeed(result,context.previousOperations);
 assert.ok(at(stock,6,4)<-1.99&&at(stock,6,10)<-1.99);
 assert.equal(at(stock,6,7),0);
 assert.equal(setupStockSeed(result,[]),null);
 assert.deepEqual(previousSetupOperations([],c),[]);
 assert.throws(()=>previousSetupOperations([a,b,a],c),{code:'stockIncompatible'});
 assert.throws(()=>previousSetupOperations([a,c],c),{code:'stockIncompatible'});
});

test('a real rest planner uses stock and IDs from the previous setup',()=>{
 const model={size:[20,14,5],triangles:[[0,0,-5,20,0,-5,20,14,-5],[0,0,-5,20,14,-5,0,14,-5]]};
 const a=setup('A'),b=setup('B',{originRef:'stock',originPoint:4});
 for(const item of [a,b])item.document.originalModel=model;
 const p={...b.entries[0].result.p,operation:'adaptive3d',restMachining:true,diameter:2,step:.5,depth:2,allowance:0,
  meshMode:'adaptive',meshTolerance:.1,adaptiveLoad:.5,adaptiveFineStep:0,adaptiveHelixDiameter:.8,adaptiveRampAngle:5};
 const previous=previousSetupOperations([a],b),context=prepareMachiningContext(p,previous);
 const result=generate(model,p,()=>{},context);
 assert.ok(result.paths.length);
 assert.ok(at(result.restStock,6,4)<-1.99);
 assert.equal(at(result.restStock,6,10),0);
 assert.deepEqual(result.restMachining.sourceOperationIds,['setup/A/1']);
});

test('invalid, missing and stale sources cannot certify removed stock',()=>{
 for(const mutate of [
  a=>{a.entries.length=0;},a=>{a.entries[0].result=null;},a=>{a.entries[0].needsAreaReview=true;},
  a=>{a.document.operations[0].needsAreaReview=true;},a=>{a.entries[0].result.paths=[];},
  a=>{a.entries[0].result.origin.position[2]=3;},a=>{a.entries[0].result.origin.axes[0][0]=-1;},
  a=>{a.entries[0].result.p.originPoint=5;},a=>{a.entries[0].result.orientation[1]=90;},
  a=>{a.entries[0].result.p.top=1;},a=>{a.entries[0].result.p.diameter=0;},
  a=>{a.entries[0].result.fixtureFingerprint='[{}]';},a=>{a.entries[0].result.machineHolderFingerprint='[12,10]';}
 ]){
  const a=setup('A');
  mutate(a);
  assert.throws(()=>previousSetupOperations([a],setup('B')),{code:'stockRecalculate',setupName:'Setup A'},String(mutate));
 }
});

test('reject incompatible physical stock, placements, indexed machining and cutters with hidden undercuts',()=>{
 for(const mutate of [
  a=>{a.document.rotation=[0,180,0];},a=>{a.document.originalModel.triangles[1][0]=.001;},
  a=>{a.document.setup.marginY=.5;},a=>{a.document.setup.bottomMargin=4;},
  a=>{a.document.fixtures=[{type:'box'}];},a=>{a.document.machine={holderDiameter:20,holderLength:15};}
 ]){
  const a=setup('A');mutate(a);
  assert.throws(()=>previousSetupOperations([a],setup('B')),{code:'stockIncompatible'},String(mutate));
 }
 for(const mutate of [
  a=>{a.document.rotary={};},a=>{a.document.workbench='continuous';},a=>{a.entries[0].result.p.rotaryAngle=0;},
  a=>{a.entries[0].result.p.tool='dovetail';},a=>{a.entries[0].result.p.tool='keyhole';},a=>{a.entries[0].result.operations=[];}
 ]){
  const a=setup('A');mutate(a);
  assert.throws(()=>previousSetupOperations([a],setup('B')),{code:'stockUnsupported'},String(mutate));
 }
 const a=setup('A'),b=setup('B');
 a.document.assembly=createAssembly({model:photoBlock(10,10,4),name:'Part',rotation:[0,0,0],size:[20,14,5],position:[2,2,0]});
 b.document.assembly=structuredClone(a.document.assembly);
 assert.equal(previousSetupOperations([a],b).length,1);
 b.document.assembly.instances[0].position[0]++;
 assert.throws(()=>previousSetupOperations([a],b),{code:'stockIncompatible'});
});

function paired(){
 const a=setup('A'),b=setup('B',{originPoint:4},10);
 for(const job of [a,b]){
  Object.assign(job.document,{machine:defaultMachineProfile(),postProcessor:'mach3',fixtures:[]});
  job.entries[0].selected=true;
 }
 const from={id:'A',name:'First',state:a.document,session:a};
 const to={id:'B',name:'Second',workOffset:'G59',stockFrom:'A'};
 const book={activeId:'B',items:[from,to]};
 markSetupResult(b.entries[0].result,setupHistory(book,b));
 const output=()=>setupOutputJobs(book,b,['B','A'],'mach3',b.document.machine);
 return {book,a,b,from,to,output};
}

test('combined output uses tree order, the correct active and inactive WCS and each operation only once',()=>{
 const {output,book,b}=paired(),jobs=output();
 assert.deepEqual(jobs.map(job=>[job.workOffset,job.program.operations.length]),[['G54',1],['G59',1]]);
 const lines=[...setupProgramLines(jobs,{postProcessor:'mach3',language:'en'})];
 assert.equal(lines.filter(line=>line==='M0').length,1);
 assert.equal(lines.filter(line=>line==='M30').length,1);
 assert.equal(lines.at(-1),'M30');
 assert.throws(()=>setupOutputJobs(book,b,['B','B'],'mach3',b.document.machine),{code:'sameMachine'});
});

test('extended XYZ offsets require a compatible controller on every selected setup',()=>{
 for(const post of ['linuxcnc','fluidnc','mach3','grbl']){
  const {book,a,b,from,to}=paired();
  from.workOffset='G59.1';to.workOffset='G59.3';
  a.document.postProcessor=b.document.postProcessor=post;
  const output=()=>setupOutputJobs(book,b,['A','B'],post,b.document.machine);
  if(post==='linuxcnc'||post==='fluidnc'){
   const jobs=output();
   assert.deepEqual(jobs.map(j=>j.workOffset),['G59.1','G59.3']);
   const blocks=[...setupProgramLines(jobs,{postProcessor:post})].filter(l=>!l.startsWith('('));
   for(const wcs of ['G59.1','G59.3'])assert(blocks.some(line=>line.split(' ').includes(wcs)),wcs);
   assert(!blocks.some(line=>line.split(' ').includes('G54')));
  }else{
   assert.throws(output,{code:'incompatibleOffset',setupName:'First'});
   from.workOffset='G56';
   assert.throws(output,{code:'incompatibleOffset',setupName:'Second'});
  }
 }
});

test('joint export refuses stale setups, omitted stock sources, mismatched posts and machines, and unchecked paths',()=>{
 for(const [change,code] of [
  [s=>{s.a.entries[0].result=null;},'stockRecalculate'],
  [s=>{s.from.state.postProcessor='grbl';},'sameMachine'],
  [s=>{s.from.state.machine.acceleration+=1;},'sameMachine'],
  [s=>{s.b.entries[0].result.setupStockStamp='old';},'stockRecalculate'],
  [s=>{s.a.entries[0].needsAreaReview=true;},'stockRecalculate'],
  [s=>{s.a.entries[0].selected=false;},'stockRecalculate'],
  [s=>{s.b.document.draft={editingDirty:true};},'stockRecalculate'],
  [s=>{s.a.document.drafts=[{editingId:1,editingDirty:true}];},'stockRecalculate'],
  [s=>{s.b.document.drafts=[{editingId:1,editingDirty:true}];},'stockRecalculate'],
  [s=>{s.from.state.rotary={};},'sameMachine'],
  [s=>{s.a.entries.push({...s.a.entries[0],id:2,selected:false});},'stockMissing'],
  [s=>{s.b.entries[0].result.fixtureFingerprint='obsolete';},'stockRecalculate']
 ]){
  const s=paired();change(s);assert.throws(s.output,{code},String(change));
 }
});

test('a parked edit blocks reuse of earlier stock until discarded, while an uncommitted new pass stays out',()=>{
 const {book,from,b}=paired();
 from.state.drafts=[{editingId:1,editingDirty:true}];
 assert.throws(()=>setupHistory(book,b),{code:'stockRecalculate'});
 from.state.drafts=[{editingId:null,pending:true}];
 assert.doesNotThrow(()=>setupHistory(book,b));
});

test('a lazy stock predecessor needs recalculation, not an incompatible geometry warning',()=>{
 const {book,from,b}=paired();
 delete from.session;
 from.state={draft:{},operations:[{}]};
 assert.throws(()=>setupHistory(book,b),{code:'stockRecalculate',setupName:'First'});
});

test('an inactive fixture collision blocks output even if the stored fingerprint matches',()=>{
 const {a,to,b,output}=paired();
 delete to.stockFrom;delete b.entries[0].result.setupStockStamp;
 const fixtures=validateFixtures([{id:'jaw',name:'Jaw',type:'box',x:8,y:4,z:-3,width:4,depth:4,height:5,diameter:4,rotation:0,clearance:.1}]);
 a.document.fixtures=fixtures;
 Object.assign(a.entries[0].result,{fixtureFingerprint:JSON.stringify(fixtures),fixtureAvoidance:{version:1}});
 assert.throws(output,{code:'FIXTURE_COLLISION'});
});

test('changing a source invalidates descendants transitively without invalidating independent setups',()=>{
 const {book,a,b,from,to}=paired();
 const c=setup('C',{},7);
 Object.assign(c.document,{machine:defaultMachineProfile(),fixtures:[]});
 Object.assign(to,{state:b.document,session:b});
 const third={id:'C',name:'C',stockFrom:'B'};
 book.activeId='C';book.items.push(third);
 markSetupResult(c.entries[0].result,setupHistory(book,c));
 Object.assign(third,{state:c.document,session:c});
 const independent={id:'D',session:{entries:[]}};
 book.items.push(independent);
 book.activeId='A';delete from.session;delete from.state;
 a.entries[0].selected=false;
 invalidateStockSessions(book,a.entries);
 assert.equal(to.session,b);assert.equal(third.session,c);
 a.entries[0].result=structuredClone(a.entries[0].result);
 invalidateStockSessions(book,a.entries);
 assert.equal(to.session,undefined);assert.equal(third.session,undefined);
 assert.equal(third.state,c.document);assert.ok(independent.session);
});

test('stock provenance cannot fill a missing local cut and errors identify the setup in eight languages',()=>{
 const {b}=paired(),first=b.entries[0],id=first.result.setupStockIds[0];
 const second={...first,id:2,result:{...first.result,p:{...first.result.p,operation:'adaptive3d',restMachining:true},
  restStock:{},restMachining:{sourceOperationIds:[id,1]}}};
 assert.equal(createProgram([first,second]).operations.length,2);
 second.result.restMachining.sourceOperationIds.push(3);
 assert.throws(()=>createProgram([first,second]),/omite/);
 const labels=['pt','en','es','fr','de','it','ru','tr'].map(lang=>configurationWorkMessage({code:'stockRecalculate',setupName:'Frente',operationName:'R2'},lang));
 assert.equal(new Set(labels).size,8);assert.ok(labels.every(t=>t.startsWith('Frente · R2 · ')));
});

function stockChain(){
 const jobs=['A','B','C','D'].map((id,i)=>setup(id,{originPoint:i},3+i*2));
 const [a,b,c,d]=jobs;
 const model={size:[20,14,5],triangles:[[0,0,-5,20,0,-5,20,14,-5],[0,0,-5,20,14,-5,0,14,-5]]};
 for(const job of jobs){
  Object.assign(job.document,{originalModel:model,machine:defaultMachineProfile(),postProcessor:'mach3',fixtures:[],draft:{}});
  job.entries[0].parameters=structuredClone(job.entries[0].result.p);
  job.entries[0].selected=true;
 }
 const book={...createConfigurationBook(),activeId:'B',items:jobs.map((job,i)=>({
  id:job.id,name:job.name,stockFrom:[null,'A','B',null][i],session:job,state:job.document
 }))};
 const incoming=setupHistory(book,b);
 markSetupResult(b.entries[0].result,incoming);
 const p={...b.entries[0].parameters,operation:'adaptive3d',restMachining:true,diameter:2,step:.5,depth:2,
  allowance:0,meshMode:'adaptive',meshTolerance:.1,adaptiveLoad:.5,adaptiveFineStep:0,adaptiveHelixDiameter:.8,adaptiveRampAngle:5};
 const rest=generate(model,p,()=>{},prepareMachiningContext(p,[...incoming.previous,...b.entries]));
 const operation={id:2,name:'REST',toolNumber:2,parameters:p,selected:true};
 b.document.operations.push(operation);
 b.entries.push({...operation,result:markSetupResult(rest,incoming,b.entries)});
 book.activeId='C';
 const history=()=>setupHistory(book,c);
 markSetupResult(c.entries[0].result,history());
 const output=(ids=['C','B','A'])=>setupOutputJobs(book,c,ids,'mach3',c.document.machine);
 return {a,b,c,d,book,history,output,rest};
}

test('physical stock has project, setup, operation and result identity independent of labels and output selection',()=>{
 const {book,a,b,c,d,history,output,rest}=stockChain();
 const [A,B,C,D]=book.items,stamp=history().stamp;
 assert.deepEqual(rest.restMachining.sourceOperationIds,['setup/A/1',1]);
 assert.deepEqual(history().previous.map(e=>e.id),['setup/A/1','setup/B/1','setup/B/2']);
 const original=output();
 assert.deepEqual(original.map(j=>j.program.operations.map(e=>e.id)),[[1],[1,2],[1]]);
 const renamed=changeConfiguration(book,{action:'rename',id:'A',name:'Front'}).next;
 const moved=updatedSetupBook(renamed,{workOffset:'G57',stockFrom:'B'},'C','mach3');
 assert.equal(setupHistory(moved,c).stamp,stamp);
 assert.equal(setupOutputJobs(moved,c,['A','B','C'],'mach3',c.document.machine).at(-1).workOffset,'G57');
 a.entries[0].name='Facing';a.entries[0].selected=false;
 assert.equal(history().stamp,stamp);
 assert.throws(output);
 a.entries[0].selected=true;b.entries[0].selected=false;
 assert.equal(history().stamp,stamp);
 assert.throws(output,{code:'stockMissing'});
 assert.equal(createProgram([b.entries[1]]).operations.length,1,'isolated manual REST keeps its starting stock');
 b.entries[0].selected=true;
 assert.throws(()=>output(['B','C']),{code:'stockMissing'});
 assert.throws(()=>setupHistory({...book,stockScope:createConfigurationBook().stockScope},c),{code:'stockRecalculate'});
 const keep=d.entries[0].result;
 book.activeId='A';delete A.state;delete A.session;
 invalidateStockSessions(book,a.entries);assert.equal(B.session,b);assert.equal(C.session,c);
 a.entries[0].parameters.diameter++;
 invalidateStockSessions(book,a.entries);
 assert.equal(B.session,undefined);assert.equal(C.session,undefined);
 assert.equal(C.state,c.document);assert.equal(D.session,d);assert.equal(D.session.entries[0].result,keep);
 assert.equal(D.session.entries[0].result.paths,keep.paths);
});

test('wrong order, unknown sources and unverifiable REST stock never become evidence through a setup link',()=>{
 for(const rows of [[{id:'A'},{id:'A',stockFrom:'A'}],[{id:'A',stockFrom:'B'},{id:'B',stockFrom:'A'}],
  [{id:'A',stockFrom:'missing'}],[{id:'B',stockFrom:'A'},{id:'A'}]])assert.throws(()=>checkSetupOrder(rows),{code:'stockOrder'});
 const {a,b,c,book,history,output,rest}=stockChain();
 const ids=rest.restMachining.sourceOperationIds;
 for(const wrong of [[1,ids[0]],[ids[0]],[1,1],[ids[0],2],['setup/D/1',1],[]]){
  rest.restMachining.sourceOperationIds=wrong;
  assert.throws(history,{code:'stockMissing'});assert.throws(output,{code:'stockMissing'});
 }
 rest.restMachining.sourceOperationIds=ids;
 const grid=rest.restStock;rest.restStock={};assert.throws(history,{code:'stockMissing'});rest.restStock=grid;
 const result=b.entries[0].result;
 b.entries[0].result=structuredClone(result);
 assert.throws(history,{code:'stockMissing'});
 b.entries[0].result=result;
 const incoming=setupHistory(book,c,book.items[1]);
 assert.throws(()=>checkStockSequence(b.entries,incoming,[...b.entries].reverse()),{code:'stockOrder'});
 a.entries[0].parameters.step++;
 assert.throws(history,{code:'stockRecalculate'});
});

test('inactive consumer draft rechecks its own transitive source on worker return and publication',async()=>{
 const {book,a,b,c,d}=stockChain();
 book.activeId='D';
 const row=book.items[2],doc=c.document,base=c.entries;
 let commits=0;
 const state=()=>({...doc,id:'tab',setupId:'C',activeSetupId:'D',active:false,identity:book,revision:3,entries:base,
  model:doc.originalModel,setups:book.items,stockStamp:projectStockStamp(book,row,d.entries,d.document),
  stockHistory:()=>setupHistory(book,d,row)});
 const draft=()=>createProjectDraft({state,publish:()=>commits++},{projectId:'tab',setupId:'C',expectedRevision:3},
  {session:{},generation:1,valid:()=>true});
 const attempt=draft(),prior=a.entries[0].result;
 await assert.rejects(attempt.calculate(attempt.ticket,1,async()=>{
  a.entries[0].result=structuredClone(prior);
  return structuredClone(base[0].result);
 }),{code:'REVISION_CONFLICT'});
 a.entries[0].result=prior;
 const second=draft(),key=second.propose(second.ticket,[1]);
 b.document.setup.originPoint++;
 assert.throws(()=>second.apply(key),{code:'REVISION_CONFLICT'});
 assert.equal(commits,0);assert.equal(c.entries,base);
});

test('only a wall check that used a stock grid requires its hidden cuts in an assisted simulation',async()=>{
 const {document,entries}=setup('A'),first=entries[0];
 const p={...first.parameters,operation:'contours2d',contourHeight:'lower',flute:1,allowance:0};
 const guard=createPlanarWallClearance(document.originalModel,p,{previousOperations:entries});
 const finish={id:2,toolNumber:2,selected:true,name:'Wall',parameters:p};
 function cut(z){
  guard.level(z);
  finish.result=markSetupResult({...first.result,p,restStock:guard.stock(),contours:{wallClearance:guard.summary()}},null,entries);
 }
 cut(-.5);
 assert.equal(finish.result.restStock,undefined);
 checkStockSequence([first,finish],null,[finish]);
 cut(-2.5);
 assert.ok(finish.result.restStock.heights.length);
 checkStockSequence([first,finish],null);
 assert.throws(()=>checkStockSequence([first,finish],null,[finish]),{code:'stockMissing'});
 const s={id:'tab',active:true,revision:1,entries:[first,finish]};
 let opened=false;
 const api=createMCPApplication({state:()=>s,busy:()=>null,simulation:()=>{opened=true;}});
 const reply=await api.call('show_simulation',{projectId:s.id,expectedRevision:1},{allowChanges:true});
 assert.equal(reply.structuredContent.error.code,'stockMissing');assert.equal(opened,false);
});
