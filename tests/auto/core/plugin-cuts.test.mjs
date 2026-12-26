import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {existsSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pack} from '../../../sdk/plugins/package.mjs';
import {buildCrosshatch,regionDXF,crosshatchManifest} from '../../../sdk/plugins/crosshatch-example.mjs';
import {readDXF,prepareDXFDrawing,dxfPaths,dxfStockModel} from '../../../src/importers/dxf.js';
import {resolveOrigin,fromWork,toWork,gcodeLines} from '../../../src/cam/engine.js';
import {Simulation,simulationMotionSegments} from '../../../src/simulation/simulation.js';
import {validateFixtures,createFixtureCollisionQuery} from '../../../src/safety/fixtures.js';
import {defaultProjectMachine} from '../../../src/machines/machine-profile.js';
import {stageLocalOutput,localOutputReference} from '../../../src/application/local-output.js';
import {pluginRegistry} from '../../../src/plugins/plugin-registry.js';
import {installedPlugins,pluginSupervisor} from '../../../src/plugins/plugin-runtime.js';
import {acceptCuts,cutterFields,cutContract,prepareCuts,replayCuts,stageCuts} from '../../../src/plugins/plugin-cuts.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';
import {configurationDocument,createConfigurationBook,stageExternalOperation} from '../../../src/projects/project-configurations.js';
import {hooks,live,saved,workers} from '../../helpers/plugin-harness.mjs';

const engine={resolveOrigin,fromWork,toWork,gcodeLines,Simulation,simulationMotionSegments,
 validateFixtures,createFixtureCollisionQuery,stageLocalOutput};
const context={projectId:'project',tabId:'A',setupId:'setup',revision:5,authorization:'local:2'};
const api=installedPlugins(),host=pluginSupervisor(()=>context);
function inputs(){
 const drawing=prepareDXFDrawing(readDXF(regionDXF()),{unit:'mm',name:'region.dxf',thickness:5});
 const model=dxfStockModel(drawing),view={size:model.size,drawing,paths:dxfPaths(drawing)};
 const state={id:'project',setupId:'setup',activeSetupId:'setup',revision:5,model,entries:[],postProcessor:'mach3',
  options:{postProcessor:'mach3',language:'en'},workOffset:'G54',machine:defaultProjectMachine(),fixtures:[],
  setup:{originRef:'stock',originPoint:0,originZ:'model-top',originAxis:'x+',marginX:0,marginY:0,top:0,bottomMargin:0}};
 const values={outer:0,island:4,pitch:3,depth:1,...Object.fromEntries(Object.entries(cutterFields).map(([key,[v]])=>[key,v]))};
 return {state,view,values};
}
function temp(t){
 const dir=mkdtempSync(join(tmpdir(),'ofplugin-xyz-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 return dir;
}
async function install({raw,report}){
 const before=workers;
 const {token}=await api.install(raw,saved?.token??'',report.fingerprint);
 const {id}=report,action='plan',key=id+':'+action;
 const registry=pluginRegistry(await api.presentation(),'en');
 const command=registry.commands.get(key);
 assert.equal(command.token,token);assert.equal(workers,before);
 const lease=await api.lease(token,id,action);
 const contract=cutContract(command,lease,context);
 const request={id,token,action};
 return {request,command,contract,lease,run:input=>host.run({...request,input})};
}
function task(inst,data=inputs()){
 const {state,view,values}=data;
 const job=prepareCuts(engine,inst.contract,state,view,values);
 const validate=batch=>acceptCuts(engine,job,batch);
 const stage=(result,preview=true)=>stageCuts(engine,{job,result,read:()=>state,authorize:inst.lease.assertCurrent,preview});
 return {job,validate,stage,...data};
}
const source=readFileSync(new URL('../../../sdk/plugins/example/js-raster.js',import.meta.url),'utf8');
const keys=generateKeyPairSync('ec',{namedCurve:'P-256'});
let version=0;
async function independent(t,change='',edit=()=>{}){
 const dir=temp(t),manifest=crosshatchManifest('js');
 manifest.id='org.review.other';manifest.publisher='org.review';manifest.version='2.0.'+(++version);
 manifest.contributions.operations[0].id='another-pattern';
 edit(manifest);
 const file=join(dir,'manifest.json');
 writeFileSync(file,JSON.stringify(manifest));
 writeFileSync(join(dir,'raster.js'),source.replace('return {kind:',change+'\n return {kind:'));
 return pack(file,keys.privateKey);
}
test('signed alternate ID, real worker, full motion, fixture and controller review',async t=>{
 const inst=await install(await independent(t,'for(const row of paths)row.reverse();'));
 const {job,state,validate,stage}=task(inst);
 const batch=await inst.run(job.input),result=validate(batch);
 assert.equal(result.paths.length,25);
 assert.deepEqual(result.paths[0],[[29.9,2.1,-1],[2.1,2.1,-1]]);
 assert.throws(()=>localOutputReference({...state,result},{},100000));
 await assert.rejects(stageLocalOutput(()=>({...state,result})));
 await assert.rejects(stage(result,false));
 const preview=await stage(result);
 assert.equal(preview.text,await (await stage(result,false)).blob.text());
 for(const [a,b] of [['G54','G55'],['G40','G41'],['G61','G64'],['G21','G20'],['X29.900','X40.000'],
  ['G1 Z-1.000','G0 Z-1.000'],['G0 Z5.000','G0 Z0.000'],['S12000','S16000'],['M30','M30\nG1 X1']]){
  const bad=preview.text.replace(a,b);
  assert.notEqual(bad,preview.text);
  assert.throws(()=>replayCuts(engine,job,result,bad,{...state.options,workOffset:'G54',outputUnit:'mm'}));
 }
 const moves=[...simulationMotionSegments(result)];
 assert.equal(moves.length,99);
 assert.deepEqual(moves.slice(0,4).map(m=>m.kind),['plunge','cut','rapid','rapid']);
 state.assisted=true;await assert.rejects(stage(result));state.assisted=false;
 result.paths[0].reverse();await assert.rejects(stage(result,false));result.paths[0].reverse();
 const rotated=inputs();
 rotated.state.setup.originAxis='y-';rotated.state.setup.originPoint=4;
 rotated.state.units={display:'mm',output:'in'};
 const other=task(inst,rotated),inch=other.validate(batch);
 const code=(await other.stage(inch)).text;
 assert.match(code,/G20 G17/);assert.match(code,/X0.38976378 Y0.54724409/);
 assert.equal(code,await (await other.stage(inch,false)).blob.text());
 const {token}=await api.change(inst.request.token,'configure',inst.request.id,['plan']);
 await assert.rejects(stage(result));await assert.rejects(api.lease(token,inst.request.id,'plan'));
 await api.change(token,'configure',inst.request.id,[]);
});
test('two valid ends crossing an island, tool edge, incomplete, duplicate and scrambled batches are atomic',async t=>{
 for(const change of [
  'paths[2][1][0]=29.9;', // valid end, protected interior
  'paths[2][1][0]=10.1;', // centre stays outside, cutter reaches the island
  'paths.pop();','paths[3]=paths[2];','paths.reverse();','paths[0][0][0]=1.9;',
  'paths[0].push(paths[0][1]);','paths[0][1][2]=-1.5;','paths[0][1][0]=Infinity;'
 ]){
  const inst=await install(await independent(t,change)),{job,validate}=task(inst);
  await assert.rejects(async()=>validate(await inst.run(job.input)));
  assert.equal(live,0);
 }
});
test('reject unsafe inputs, incomplete assembly and sweeps through a clamp',async t=>{
 const inst=await install(await independent(t)),{job}=task(inst),batch=await inst.run(job.input);
 for(const changes of [{outer:4},{island:0},{diameter:4.001},{pitch:.1},{pitch:4},{feed:3001},
  {plunge:0},{reach:8},{flute:1},{depth:5},{compensation:'G41'}]){
  const data=inputs();Object.assign(data.values,changes);assert.throws(()=>task(inst,data));
 }
 for(const mutate of [
  s=>s.machine.holderLength=null,s=>s.workOffset='G55',s=>s.postProcessor='grbl',s=>s.options.manualPause=true,
  s=>s.assisted=true,s=>s.entries.push({}),s=>s.setup.marginX=2,s=>s.model.dxf.segments[0].b[0]-=.0001
 ]){
  const data=inputs();mutate(data.state);assert.throws(()=>task(inst,data));
 }
 for(const [x,z,component] of [[2.1,-.5,'cutter'],[2.1,9,'shank'],[-6,21,'holder']]){
  const data=inputs();data.values.safe=30;
  data.state.fixtures=[{id:'clamp',name:component,type:'box',x,y:2.1,z,width:1,depth:1,height:1,clearance:0}];
  const review=task(inst,data);
  assert.throws(()=>review.validate(batch),/fixtures/);
 }
 const clear=inputs();clear.state.fixtures=[{id:'a',name:'away',type:'box',x:50,y:50,z:0,height:1}];
 const review=task(inst,clear);await review.stage(review.validate(batch));
 for(const change of [m=>m.contributions.operations[0].strategy.compensation='radius',
  m=>m.contributions.operations[0].strategy.parameters.depth.initial=50,
  m=>m.contributions.operations.push({...m.contributions.operations[0],id:'duplicate'})])
  await assert.rejects(independent(t,'',change));
});
test('the shared adapter binds physical context even with a still-current publisher lease',async t=>{
 const inst=await install(await independent(t)),{job,state,validate,stage}=task(inst);
 const result=validate(await inst.run(job.input));
 const {text}=await stage(result);
 assert.equal(await (await stage(result,false)).blob.text(),text);
 const changes=[
  {id:'other'},{identity:{}},{tabId:'B'},{revision:6},{setupId:'other',activeSetupId:'other'},
  {documentGeneration:2},{modelRevision:5},{model:{...state.model}},
  {setup:{...state.setup,originPoint:8}},{machine:{...state.machine,maxFeed:345}},
  {units:{display:'in',output:'in'}},{options:{...state.options,language:'pt'}},
  {fixtures:[{id:'a',name:'away',type:'box',x:50,y:50,z:0,height:1}]}
 ];
 const invalidSetups=[{model:{...state.model,dxf:structuredClone(state.model.dxf)}},{activeSetupId:'other'}];
 for(const [message,edits] of [['stale',changes],['setup',invalidSetups]])for(const change of edits){
  const stale={...state,...change};
  for(const preview of [true,false]){
   let active=state,count=0;
   const authorize=async()=>{await inst.lease.assertCurrent();if(++count===2)active=stale;};
   const published=[];
   const adapter={...engine,async stageLocalOutput(...args){
    const output=await stageLocalOutput(...args);
    published.push(output);
    return output;
   }};
   await assert.rejects(stageCuts(adapter,{job,result,read:()=>active,authorize,preview}),{message});
   assert.equal(count,2);
   count=0;
   await assert.rejects(stageCuts(adapter,{job,result,read:()=>stale,authorize,preview}),{message});
   assert.equal(count,0);
   assert.deepEqual(published,[]);
  }
 }
 await inst.lease.assertCurrent();
 const out=await stage(result,false);
 state.model.dxf.segments[0].b[0]-=.01;
 assert.throws(out.check,{code:'OUTPUT_CHANGED'});
});
test('updating a running implementation invalidates its lease and suppresses stale output',async t=>{
 const inst=await install(await independent(t)),next=await independent(t);
 const {job,validate,stage}=task(inst);
 const result=validate(await inst.run(job.input));
 await stage(result);
 const ready=Promise.withResolvers();
 let updated;
 t.mock.timers.enable({apis:['setTimeout','setInterval']});
 hooks.intercept=()=>ready.resolve();
 try{
  const pending=assert.rejects(inst.run(job.input),{message:'denied'});
  await ready.promise;
  assert.equal(live,1);
  assert.equal(inst.lease.signal.aborted,false);
  updated=await install(next);
  assert.equal(inst.lease.signal.aborted,true);
  assert.equal(live,0);
  await pending;
  assert.equal(host.report().status,'denied');
 }finally{delete hooks.intercept;t.mock.timers.reset();}
 await assert.rejects(inst.lease.assertCurrent(),{message:'conflict'});
 for(const preview of [true,false])await assert.rejects(stage(result,preview),{message:'conflict'});
 const now=task(updated);
 assert.equal(now.validate(await updated.run(now.job.input)).paths.length,25);
});
test('the catalog update also stops a real non-returning planner',async t=>{
 const inst=await install(await independent(t,'while(true){}')),next=await independent(t);
 const ready=Promise.withResolvers();
 hooks.started=ready.resolve;
 try{
  const pending=assert.rejects(inst.run(task(inst).job.input),{message:'denied'});
  await ready.promise;
  await install(next);
  await pending;
 }finally{delete hooks.started;}
 assert.equal(inst.lease.signal.aborted,true);
 assert.equal(live,0);
});
test('reinstall, consented update in a copy, interrupted commit and lease rollback',async t=>{
 const initial=await independent(t),installed=await install(initial),first=task(installed);
 const result=first.validate(await installed.run(first.job.input)),expected=(await first.stage(result)).text;
 const current={name:'Drawing',originalModel:first.state.model,modelName:'region.dxf',machine:first.state.machine,
  draft:{toolNumber:1,parameters:{operation:'profile2d',areaMode:'dxf-profile'}},operations:[],setup:first.state.setup,tools:[]};
 const recipe=first.job.change.recipe;recipe.opaque=[11,7,255,0];
 const book=stageExternalOperation(createConfigurationBook(),undefined,recipe,current,'First',serializeProject);
 const raw=serializeProject(configurationDocument(book,current)),before=workers;
 await api.change(installed.request.token,'remove',installed.request.id);
 const restored=parseProject(raw,{lazyConfigurations:true}),reopened=createConfigurationBook(restored);
 const doc=restored.configurations[0].state,prior=reopened.items[0].externalOperation;
 assert.equal(before,workers);
 await assert.rejects(first.stage(result,false));
 const recovered=await install(initial);
 assert.notEqual(recovered.contract.generation,installed.contract.generation);
 function replay(inst,approve=false){
  const data=inputs(),{state,view}=data;
  state.model=doc.originalModel;view.drawing=state.model.dxf;view.paths=dxfPaths(view.drawing);
  state.setupId=state.activeSetupId=reopened.activeId;state.setups=reopened.items;
  state.machine=doc.machine;state.setup=doc.setup;
  const job=prepareCuts(engine,inst.contract,state,view,prior.values,approve);
  return {state,job,async calculate(){
   const result=acceptCuts(engine,job,await inst.run(job.input));
   return preview=>stageCuts(engine,{job,result,read:()=>state,authorize:inst.lease.assertCurrent,preview});
  }};
 }
 const exact=replay(recovered),stage=await exact.calculate();
 assert.equal((await stage(true)).text,expected);
 assert.equal(await (await stage(false)).blob.text(),expected);
 const release=await independent(t,'',m=>{m.contributions.operations[0].algorithm='3.1.0';});
 const newer=await install(release);
 await assert.rejects(stage(false));
 assert.throws(()=>replay(newer),/compatibility/);
 const update=replay(newer,true),review=await update.calculate();
 assert.equal((await review(true)).text,expected);
 await assert.rejects(review(false));
 const stageCopy=serialize=>stageExternalOperation(reopened,prior,update.job.change.recipe,doc,'First',serialize);
 assert.throws(()=>stageCopy(()=>{throw Error('quota');}),/quota/);
 assert.throws(()=>stageExternalOperation(reopened,recipe,recipe,doc,'First',serializeProject),/stale/);
 const copy=stageCopy(serializeProject);
 assert.equal(copy.items[0].externalOperation.calculation.algorithm,'3.1.0');
 assert.deepEqual(copy.items[0].externalOperation.opaque,prior.opaque);
 const rollback=await api.change(newer.request.token,'rollback',newer.request.id);
 await assert.rejects(newer.lease.assertCurrent());
 await assert.rejects(review(true));
 assert.equal(serializeProject(configurationDocument(reopened,doc)),raw);
 const {id,action}=newer.request,command=pluginRegistry(await api.presentation(),'en').commands.get(id+':'+action);
 const lease=await api.lease(rollback.token,id,action);
 assert.equal(replay({contract:cutContract(command,lease,context)}).job.change.update,false);
});
test('signed JS / Rust planner / QuickJS and required Rust clipper agree end to end',async t=>{
 const target=spawnSync('rustc',['--target','wasm32-unknown-unknown','--print','target-libdir'],{encoding:'utf8'});
 if(target.status!==0||!existsSync(target.stdout.trim()))return t.skip('Install rustc and wasm32-unknown-unknown');
 const releases=await buildCrosshatch(temp(t));
 assert.equal(new Set(releases.map(r=>r.report.fingerprint)).size,1);
 let reference,previous;
 for(const [i,release] of releases.entries()){
  const inst=await install(release),{job,validate,state,stage}=task(inst);
  if(previous)await assert.rejects(previous());
  const result=validate(await inst.run(job.input)),report=host.report();
  assert.equal(report.engine,['js','wasm','hybrid'][i]);
  assert.equal(report.calls.length,i?1:0);
  if(i){
   assert.equal(report.calls[0].status,'completed');
   assert.equal(report.calls[0].inputBytes,i===1?148:148+48*17);
   assert.equal(report.calls[0].outputBytes,4+52*25);
  }
  const sim=new Simulation(result,{machine:state.machine});
  while(!sim.advance(sim.plan.duration,200,20)){}
  const output=await stage(result);
  assert.equal(output.text,await (await stage(result,false)).blob.text());
  assert.equal(sim.plan.segmentCount,100);assert.ok(sim.stock.removed>0);
  const actual={paths:result.paths,time:sim.time,stock:sim.stock.heights,removed:sim.stock.removed,nc:output.text};
  if(reference)assert.deepEqual(actual,reference);else reference=actual;
  previous=()=>stage(result);
  t.diagnostic(JSON.stringify({engine:report.engine,usage:report.usage,paths:result.paths.length,time:sim.time,removed:sim.stock.removed}));
 }
});
