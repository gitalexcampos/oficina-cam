import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {appendFileSync,copyFileSync,existsSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pack} from '../../../sdk/plugins/package.mjs';
import {compileRust} from '../../../sdk/plugins/compile.mjs';
import {crosshatchManifest,regionDXF} from '../../../sdk/plugins/crosshatch-example.mjs';
import {createMCPApplication} from '../../../src/desktop/mcp-app.js';
import {readDXF,prepareDXFDrawing,dxfPaths,dxfStockModel} from '../../../src/importers/dxf.js';
import {defaultProjectMachine} from '../../../src/machines/machine-profile.js';
import {withMachineHolder} from '../../../src/machines/machine-tool.js';
import {resolveOrigin,fromWork,toWork,generate} from '../../../src/cam/engine.js';
import {simulationMotionSegments} from '../../../src/simulation/simulation.js';
import {validateFixtures,createFixtureCollisionQuery} from '../../../src/safety/fixtures.js';
import {localOutputReference} from '../../../src/application/local-output.js';
import {assistedStockHistory} from '../../../src/projects/configuration-work.js';
import {pluginRegistry} from '../../../src/plugins/plugin-registry.js';
import {installedPlugins,pluginSupervisor} from '../../../src/plugins/plugin-runtime.js';
import {acceptCuts,calculationIdentity,cutterFields,cutContract,prepareCuts} from '../../../src/plugins/plugin-cuts.js';
import {hooks,live,saved,workers} from '../../helpers/plugin-harness.mjs';
import {plateProject} from '../../helpers/cam-reference.mjs';

const api=installedPlugins(),engine={resolveOrigin,fromWork,toWork,simulationMotionSegments,validateFixtures,createFixtureCollisionQuery};
const target={tabId:'xyz',projectId:'xyz',setupId:'S1',revision:3,authorization:'local:1'};
const base={contractVersion:2,projectId:'xyz',setupId:'S1',expectedRevision:3};
const cutter=Object.fromEntries(Object.entries(cutterFields).map(([k,[v]])=>[k,v]));
const publisher='org.candidate',id=publisher+'.test',action='plan';
const keys=generateKeyPairSync('ec',{namedCurve:'P-256'});
async function build(t,variant){
 const dir=mkdtempSync(join(tmpdir(),'xyz-mcp-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const manifest=crosshatchManifest(variant);
 Object.assign(manifest,{publisher,id});
 manifest.contributions.operations[0].id='raster-test';
 const source=name=>new URL('../../../sdk/plugins/example/'+name,import.meta.url);
 copyFileSync(source(variant+'-raster.js'),join(dir,'raster.js'));
 if(variant==='hybrid'){
  copyFileSync(source('raster.rs'),join(dir,'raster.rs'));
  compileRust(join(dir,'raster.rs'),join(dir,'raster.wasm'));
 }
 async function release(){
  const path=join(dir,'manifest.json');
  writeFileSync(path,JSON.stringify(manifest));
  return pack(path,keys.privateKey);
 }
 const first=await release();
 if(variant!=='hybrid')return [first];
 // Different signed helper bytes and helper revision, identical JS/algorithm.
 appendFileSync(join(dir,'raster.wasm'),Buffer.from([0,3,1,120,1]));
 manifest.contributions.modules[0].version=manifest.version='1.2.1';
 return [first,await release()];
}
async function install({raw,report}){
 const {token}=await api.install(raw,saved?.token??'',report.fingerprint);
 const command=pluginRegistry(await api.presentation(),'en').commands.get(id+':'+action);
 const lease=await api.lease(token,id,action);
 const contract=cutContract(command,lease,target);
 return {contract,token,calculation:calculationIdentity(contract),generation:lease.generation};
}

function harness(){
 const drawing=prepareDXFDrawing(readDXF(regionDXF()),{unit:'mm',name:'private.dxf',thickness:5});
 const model=dxfStockModel(drawing),view={size:model.size,drawing,paths:dxfPaths(drawing)};
 const state={id:'xyz',active:true,identity:{},setupId:'S1',activeSetupId:'S1',revision:3,model,originalModel:model,entries:[],
  rotation:[0,0,0],postProcessor:'mach3',options:{postProcessor:'mach3',language:'en'},workOffset:'G54',
  machine:defaultProjectMachine(),fixtures:[],setup:{originRef:'stock',originPoint:0,originZ:'model-top',originAxis:'x+',
   marginX:0,marginY:0,top:0,bottomMargin:0}};
 let records=[],intent=0,observed;
 const ports={activeProjectId:()=>state.id,state:()=>state,busy:()=>null,xyzCandidate:{
  qualifications:()=>records,context:()=>target,read:()=>state,
  engine:{...engine,simulationMotionSegments(result){observed=structuredClone(result);return simulationMotionSegments(result);}}}};
 let now=Date.now();
 const app=createMCPApplication(ports,{now:()=>now});
 const owner=new AbortController();
 const context={session:{},generation:1,owner:1,allowChanges:true,signal:owner.signal,sessionExpiresAt:Date.now()+60000};
 const query={contractVersion:2,scope:'prepare'};
 async function call(name,args,who=context,application=app){
  const reply=await application.call(name,args,who);
  assert.doesNotMatch(JSON.stringify(reply),/private\.dxf|G54 G61|M30|"points"|"token"|"entryHash"|"segments"|"triangles"|"raw"/);
  return reply.structuredContent;
 }
 async function ok(...args){
  const result=await call(...args);
  assert.ok(!result.error||result.jobId,JSON.stringify(result));return result;
 }
 const discover=(...rest)=>ok('get_capabilities',query,...rest);
 function approve({calculation,generation}){
  const approval=new AbortController();
  records=[{calculation,generation,signal:approval.signal,cutter}];
  return approval;
 }
 async function draft(){
  const {candidates,policyId}=await discover();
  assert.equal(candidates.length,1);
  const [{operation,catalogVersion}]=candidates;
  assert.equal(operation,id+':raster-test');
  const edit=extra=>({policyId,intentId:'i'+(++intent),...extra});
  const start=edit({...base,candidate:operation,catalogVersion});
  const {draftId}=await ok('begin_draft',start);
  const read={...base,draftId,expectedRevision:0};
  const schema=await ok('get_operation_schema',{...read,operation,catalogVersion});
  assert.deepEqual(schema.cutter,cutter);
  const row={operation,selectionRef:schema.selectionRef,parameters:schema.defaults};
  const propose=patch=>edit({...read,catalogVersion,operations:[{...row,...patch}]});
  const discard=expectedRevision=>ok('discard_draft',edit({...read,expectedRevision,baseRevision:3}));
  async function apply(){
   const proposal=propose();
   const {planId,operationIds}=await ok('propose_plan',proposal);
   assert.deepEqual(operationIds,[1]);
   const selection={...read,planId,catalogVersion,operationIds};
   assert.equal((await call('apply_plan',edit(selection))).error.code,'VALIDATION_REQUIRED');
   assert.equal((await ok('validate_plan',{...read,planId})).valid,true);
   const applied=await ok('apply_plan',edit(selection));
   assert.equal(applied.draftRevision,1);
   const calculate=edit({...selection,expectedRevision:1});
   const job=async({jobId})=>{
    for(let i=0;i<500;i++){
     const info=await ok('get_job',{...read,expectedRevision:1,jobId});
     if(!['running','queued'].includes(info.state))return info;
     await new Promise(resolve=>setTimeout(resolve,10));
    }
    throw Error('job timeout');
   };
   return {calculate,job,proposal,planId};
  }
  return {read,apply,start,edit,propose,discard};
 }
 return {ports,context,owner,state,view,discover,draft,ok,call,approve,observed:()=>observed,expire:()=>{now=context.sessionExpiresAt;}};
}

test('host qualification is separate from installation, physical context and session authority',async t=>{
 const h=harness(),[js]=await build(t,'js'),initial=workers;
 assert.deepEqual((await h.discover()).candidates,[]);
 const installed=await install(js);
 assert.deepEqual((await h.discover()).candidates,[]);
 const {qualifications,...cuts}=h.ports.xyzCandidate;
 const production=createMCPApplication({...h.ports,xyzCandidate:cuts});
 h.approve(installed);
 assert.deepEqual((await h.discover(h.context,production)).candidates,[]);
 assert.deepEqual((await h.discover({...h.context,owner:2,allowChanges:false})).candidates,[]);
 for(const change of [{entryHash:'0'.repeat(64)},{algorithm:'2.0.0'},{unit:'in'},{operation:'other'}]){
  h.approve({...installed,calculation:{...installed.calculation,...change}});
  assert.deepEqual((await h.discover()).candidates,[]);
 }
 const approval=h.approve(installed);
 for(const change of [{stockHistory:{}},{rotary:true},{assembly:true},{assisted:true},{entries:[{}]},{pendingEdits:true}]){
  const before={...h.state};Object.assign(h.state,change);
  assert.deepEqual((await h.discover()).candidates,[]);
  Object.assign(h.state,before);
  for(const key in change)if(!(key in before))delete h.state[key];
 }
 const d=await h.draft();
 for(const patch of [{paths:[]},{approval:true},{points:[]},{toolId:'abc'},{parameters:{depth:1,pitch:3,feed:500}},
  {parameters:{depth:2,pitch:4}},{selectionRef:'forged'},{operation:'drill'},{operation:'org.other.test:raster'}])
  assert.ok((await h.call('propose_plan',d.propose(patch))).error);
 assert.equal(workers,initial);
 const applied=await d.apply();
 assert.equal((await h.call('calculate_operations',{...applied.calculate,policyId:'forged'})).error.code,'POLICY_DENIED');
 h.state.machine.maxFeed--;
 assert.equal((await h.call('calculate_operations',applied.calculate)).error.code,'REVISION_CONFLICT');
 await d.discard(1);
 const second=await h.draft(),p=await second.apply();
 let started;
 const running=new Promise(resolve=>started=resolve);
 hooks.started=started;
 const submitted=await h.ok('calculate_operations',p.calculate);
 await running;delete hooks.started;
 approval.abort();
 assert.equal((await p.job(submitted)).state,'stale');
 assert.equal(live,0);assert.equal(h.observed(),undefined);
 assert.ok((await h.call('calculate_operations',p.calculate)).error);
 assert.deepEqual((await h.discover()).candidates,[]);
 await second.discard(1);
 h.owner.abort();
 await cancellations(installed);
});

async function cancellations(installed){
 const h=harness();
 h.approve(installed);
 const first=await h.draft();
 h.state.model.dxf.segments[0].a[0]+=.01;
 assert.equal((await h.call('propose_plan',first.propose())).error.code,'REVISION_CONFLICT');
 h.state.model.dxf.segments[0].a[0]-=.01;
 await first.discard(0);
 const d=await h.draft(),p=await d.apply(),acks=[];
 const pending={...h.context,onAcknowledgement:ack=>acks.push(ack)};
 const initial=workers;
 const [one,repeated]=await Promise.all([1,2].map(()=>h.ok('calculate_operations',p.calculate,pending)));
 assert.deepEqual(one,repeated);assert.equal(acks.length,1);
 const retry={...p.calculate,intentId:'busy'};
 assert.equal((await h.call('calculate_operations',retry)).error.code,'APP_BUSY');
 assert.equal((await h.call('calculate_operations',{...p.calculate,planId:'different'})).error.code,'INTENT_CONFLICT');
 const cancel=d.edit({...d.read,expectedRevision:1,jobId:one.jobId});
 assert.equal((await h.ok('cancel_job',cancel)).state,'cancelled');
 await acks[0](true);
 assert.equal((await p.job(one)).state,'cancelled');assert.equal(workers,initial);
 let started;
 const running=new Promise(resolve=>started=resolve);
 hooks.started=started;
 const two=await h.ok('calculate_operations',{...retry,intentId:'running'});
 await running;delete hooks.started;
 await d.discard(1);
 assert.equal((await p.job(two)).state,'cancelled');assert.equal(live,0);
 assert.ok((await h.call('begin_draft',d.start)).error);
 const fresh=await h.draft(),plan=await fresh.apply();
 const result=await plan.job(await h.ok('calculate_operations',plan.calculate));
 assert.equal(result.state,'succeeded');assert.equal(result.result.paths,25);
 assert.equal(result.result.softwareOnly,true);assert.equal(result.result.physicalApproval,false);
 h.expire();
 assert.equal((await h.call('calculate_operations',plan.calculate)).error.code,'REQUEST_EXPIRED');
 h.owner.abort();
}

test('signed helper replacement requires a new qualified plan, matches editor motion and fails closed on revoke',async t=>{
 const rust=spawnSync('rustc',['--target','wasm32-unknown-unknown','--print','target-libdir'],{encoding:'utf8'});
 if(rust.status!==0||!existsSync(rust.stdout.trim()))return t.skip('Install rustc and wasm32-unknown-unknown');
 const h=harness(),[hybrid,update]=await build(t,'hybrid'),first=await install(hybrid);
 h.approve(first);
 const d=await h.draft(),p=await d.apply();
 let started;
 const running=new Promise(resolve=>started=resolve);
 hooks.started=started;
 const submitted=await h.ok('calculate_operations',p.calculate);
 await running;delete hooks.started;
 const next=await install(update);
 assert.equal(first.calculation.entryHash,next.calculation.entryHash);
 assert.notEqual(first.calculation.helpers[0].hash,next.calculation.helpers[0].hash);
 assert.equal((await p.job(submitted)).state,'stale');
 assert.equal(live,0);assert.equal(h.observed(),undefined);
 assert.deepEqual((await h.discover()).candidates,[]);
 h.approve(next);
 assert.ok((await h.call('calculate_operations',p.calculate)).error);
 assert.ok((await h.call('propose_plan',p.proposal)).error);
 await d.discard(1);
 const fresh=await h.draft(),plan=await fresh.apply();
 const job=await h.ok('calculate_operations',plan.calculate);
 const accepted=await plan.job(job);
 assert.equal(accepted.state,'succeeded',JSON.stringify(accepted));
 assert.equal(accepted.result.paths,25);assert.equal(accepted.result.nc,false);
 const values={...cutter,pitch:3,depth:1,outer:0,island:4};
 const prepared=prepareCuts(engine,next.contract,h.state,h.view,values);
 const batch=await pluginSupervisor(()=>target).run({token:next.token,id,action,input:prepared.input});
 const reference=acceptCuts(engine,prepared,batch);
 assert.deepEqual(h.observed(),reference);
 assert.deepEqual([...simulationMotionSegments(h.observed())],[...simulationMotionSegments(reference)]);
 assert.deepEqual(h.state.entries,[]);assert.equal(h.state.revision,3);
 const commit=fresh.edit({...fresh.read,expectedRevision:1,planId:plan.planId,baseRevision:3});
 assert.ok((await h.call('commit_draft',commit)).error);
 assert.equal((await h.call('export_gcode',{projectId:'xyz'})).error.code,'NC_ACCESS_DENIED');
 await api.change(next.token,'revoke',publisher);
 assert.deepEqual((await h.discover()).candidates,[]);
 const stale=await plan.job(job);
 assert.equal(stale.state,'stale');assert.equal(stale.result,undefined);
 assert.ok((await h.call('calculate_operations',plan.calculate)).error);
 assert.ok((await h.call('begin_draft',fresh.start)).error);
 const setups=[{id:'raster',externalOperation:prepared.change.recipe},{id:'dependent',stockFrom:'raster'},{id:'independent'}];
 const dependent={...h.state,setups,setupId:'dependent',result:h.observed()};
 assert.throws(()=>assistedStockHistory(dependent),{code:'stockUnsupported'});
 assert.throws(()=>localOutputReference(dependent,{},100000),{code:'OUTPUT_INCOMPLETE'});
 const plate=await plateProject(),drill=plate.operations[1];
 const result=generate(plate.originalModel,withMachineHolder(drill.parameters,h.state.machine));
 const independent={...h.state,model:plate.originalModel,originalModel:plate.originalModel,setup:plate.setup,setups,
  setupId:'independent',activeSetupId:'independent',entries:[{...drill,result,selected:true}]};
 assert.equal(assistedStockHistory(independent),undefined);
 assert.deepEqual(localOutputReference(independent,{},100000).operationIds,[drill.id]);
 h.owner.abort();
});
