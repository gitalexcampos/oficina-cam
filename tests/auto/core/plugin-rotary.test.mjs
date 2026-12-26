import {resolveOrigin,toWork,gcodeLines} from '../../../src/cam/engine.js';
import {Simulation,simulationMotionSegments,simulationTimingSummary} from '../../../src/simulation/simulation.js';
import {stoppedLinearMotionDuration} from '../../../src/machines/machine-motion.js';
import {createFixtureCollisionQuery} from '../../../src/safety/fixtures.js';
import {defaultProjectMachine,validateMachineProfile} from '../../../src/machines/machine-profile.js';
import {stageLocalOutput} from '../../../src/application/local-output.js';
import {createProgram,requiresToolChange,validateControllerProgram,validateMach4Tools} from '../../../src/postprocessors/program.js';
import {getPostProcessor,postRotaryLines} from '../../../src/postprocessors/post-processors.js';
import {cutterProfile} from '../../../src/tools/cutter.js';
import {ROTARY_ASSETS} from '../../../src/cam/rotary/rotary-loader.js';
const kit=Object.assign({},...await Promise.all(ROTARY_ASSETS.filter(x=>x.endsWith('.js')&&!['rotary-surface.js','rotary-rest.js'].includes(x)).map(name=>import('../../../src/cam/rotary/'+name))));
const engine={resolveOrigin,toWork,gcodeLines,Simulation,simulationMotionSegments,simulationTimingSummary,stoppedLinearMotionDuration,createFixtureCollisionQuery,validateMachineProfile,stageLocalOutput,createProgram,requiresToolChange,validateControllerProgram,validateMach4Tools,getPostProcessor,postRotaryLines,cutterProfile};
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,mkdtempSync,rmSync,readFileSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {generateKeyPairSync} from 'node:crypto';
import {buildRotary,rotaryManifest} from '../../../sdk/plugins/rotary-example.mjs';
import {pack} from '../../../sdk/plugins/package.mjs';
import {pluginRegistry} from '../../../src/plugins/plugin-registry.js';
import {installedPlugins,pluginSupervisor} from '../../../src/plugins/plugin-runtime.js';
import {rotaryContract,prepareRotary,acceptRotary,stageRotary,auditRotary,replayRotary} from '../../../src/plugins/plugin-rotary.js';
import {verifyPackage} from '../../../src/plugins/plugin-package.js';
import {proposedEditors} from '../../../src/plugins/plugin-rotary-ui.js';
import {checkAction} from '../../../src/plugins/plugin-protocol.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';
import {configurationDocument,createConfigurationBook,stageExternalOperation} from '../../../src/projects/project-configurations.js';
import {photoBlock} from '../../../src/images/photo-vcarve.js';
import {hooks,live,saved,workers} from '../../helpers/plugin-harness.mjs';

const context={projectId:'project',tabId:'A',setupId:'setup',revision:5,authorization:'local:2'};
const api=installedPlugins(),host=pluginSupervisor(()=>context);
function inputs(indexed,axis={},reverse=false){
 const machine=defaultProjectMachine();
 delete machine.rotaryA.exampleHardware;
 machine.rotaryA.jaws.gripDiameter=38;
 Object.assign(machine.rotaryA,axis);
 const state={...context,id:'project',activeSetupId:'setup',model:{},entries:[],postProcessor:'mach3',
  options:{postProcessor:'mach3',language:'en',outputUnit:'mm'},workOffset:'G54',machine,fixtures:[]};
 const values={span:40,depth:1,length:100,stockDiameter:38,diameter:4,shankDiameter:4,flute:8,reach:20,
  safe:5,feed:500,plunge:100,rpm:12000,reverse,...indexed?{}:{quarters:1}};
 return {state,values};
}
function temp(t){
 const dir=mkdtempSync(join(tmpdir(),'ofplugin-rotary-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 return dir;
}
async function install({raw,report},action='plan'){
 const before=workers;
 const {token}=await api.install(raw,saved?.token??'',report.fingerprint);
 const {id}=report;
 const command=pluginRegistry(await api.presentation(),'en').commands.get(id+':'+action);
 assert.equal(command.token,token);assert.equal(workers,before);
 const lease=await api.lease(token,id,action);
 const contract=rotaryContract(command,lease,context);
 return {contract,lease,run:input=>host.run({id,token,action,input})};
}
function task(inst,data){
 const {state,values}=data;
 const job=prepareRotary(engine,inst.contract,state,values);
 const accept=batch=>acceptRotary(engine,kit,job,batch);
 const stage=(result,consent)=>stageRotary(engine,{job,result,read:()=>state,authorize:inst.lease.assertCurrent,
  preview:consent===undefined,consent});
 return {job,accept,stage,...data};
}
const rust=spawnSync('rustc',['--print','target-libdir','--target','wasm32-unknown-unknown'],{encoding:'utf8'});
const keys=generateKeyPairSync('ec',{namedCurve:'P-256'});
function other(t,kind,edit=m=>{}){
 const m=rotaryManifest(kind,'js'),dir=temp(t);
 m.id='org.review.'+kind;m.publisher='org.review';edit(m);
 writeFileSync(join(dir,'manifest.json'),JSON.stringify(m));
 const js=name=>readFileSync(new URL('../../../sdk/plugins/example/'+name,import.meta.url),'utf8');
 writeFileSync(join(dir,'pattern.js'),js('js-rotary.js').replace('return {kind:', 'for(const p of paths)for(const q of p)q[0]*=-1; return {kind:'));
 if(kind==='indexed')writeFileSync(join(dir,'editors.js'),js('editors.js'));
 return pack(join(dir,'manifest.json'),keys.privateKey);
}
test('second publisher can mirror axial traversal on both families, without changing the setup',async t=>{
 for(const indexed of [true,false]){
  const release=await other(t,indexed?'indexed':'cylinder');
  await assert.rejects(verifyPackage(release.raw,'desktop',new Set(['js','ribbon'])),/compatibility/);
  const inst=await install(release);
  for(const axis of [{},{orientation:'B'},{orientation:'B',outputAxis:'A'},{outputAxis:'B'}])for(const reverse of [false,true]){
   const {state,job,accept,stage}=task(inst,inputs(indexed,axis,reverse));
   const before=structuredClone(state);
   const batch=await inst.run(job.input);
   assert.equal(batch.paths[0][0][0],18);
   const {result,sim}=accept(batch);
   const {text}=await stage(result);
   assert.deepEqual(state,before);
   const letter=axis.outputAxis??axis.orientation??'A';
   assert.match(text,new RegExp(letter+(reverse?'-':'')+(indexed?'300':'90')+'\\.000'));
   assert.equal(text.includes('G93'),!indexed);
   const output=await stage(result,text);
   assert.equal(await output.blob.text(),text);
   await assert.rejects(stage(result,text+' '));
   sim.advance(sim.plan.duration,100000,10000);
   assert.equal(sim.time,sim.plan.duration);assert.ok(sim.stock.removed>0);
   assert.equal((await stage(result)).text,text);
   state.projectId='another';await assert.rejects(stage(result));
  }
 }
});
test('reopened signed index and cylinder recipes require fresh review and preserve the explicit output address',async t=>{
 for(const indexed of [true,false]){
  const release=await other(t,indexed?'indexed':'cylinder');
  const inst=await install(release);
  const data=inputs(indexed,{orientation:'B',outputAxis:'A'},true);
  if(!indexed)data.values.quarters=2;
  const first=task(inst,data),batch=await inst.run(first.job.input);
  const {result}=first.accept(batch),expected=await first.stage(result);
  const doc={name:'Review',modelName:'Sample',originalModel:photoBlock(30,20,4),machine:data.state.machine,
   setup:{},draft:{parameters:{operation:'parallel'},toolNumber:1},operations:[],tools:[]};
  const book=stageExternalOperation(createConfigurationBook(),undefined,first.job.change.recipe,doc,'Rotary',serializeProject);
  const raw=serializeProject(configurationDocument(book,doc)),before=workers;
  const opened=parseProject(raw),row=opened.configurations[0],op=row.externalOperation;
  assert.equal(workers,before);
  const next=inputs(indexed);
  Object.assign(next.state,{model:opened.originalModel,machine:opened.machine,setupId:row.id,activeSetupId:row.id,setups:[row]});
  next.values=op.values;
  const replay=task(inst,next),fresh=replay.accept(await inst.run(replay.job.input));
  await assert.rejects(replay.stage(fresh.result,expected.text));
  assert.equal((await replay.stage(fresh.result)).text,expected.text);
  assert.equal(await (await replay.stage(fresh.result,expected.text)).blob.text(),expected.text);
  row.externalOperation.values.reverse=false;
  await assert.rejects(replay.stage(fresh.result,expected.text));
  next.state.machine.rotaryA.outputAxis='B';
  assert.throws(()=>task(inst,next),/selection/);
 }
});
test('six signed releases use the real worker, controller and stock simulation',{skip:rust.status!==0||!existsSync(rust.stdout.trim())},async t=>{
 const releases=await buildRotary(temp(t)),expected=new Map();
 for(const release of releases){
  const indexed=release.report.id.endsWith('indexed');
  for(const edition of ['desktop','web'])await verifyPackage(release.raw,edition);
  const inst=await install(release);
  for(const axis of [{},{orientation:'B'}]){
   const {job,accept,stage}=task(inst,inputs(indexed,axis));
   const batch=await inst.run(job.input),{result,sim}=accept(batch);
   const {text}=await stage(result);
   sim.advance(sim.plan.duration,100000,10000);
   const key=release.report.id+':'+job.frame.mount;
   const actual={batch,text,duration:sim.plan.duration,volume:sim.stock.removed};
   if(expected.has(key))assert.deepEqual(actual,expected.get(key));
   else expected.set(key,actual);
   const report=host.report();
   assert.equal(report.engine,{'1.0.0':'js','1.1.0':'wasm','1.2.0':'hybrid'}[release.report.version]);
   assert.equal(report.calls.length,report.engine==='js'?0:1);
   console.log(key,report.engine,report.usage.transferBytes,report.usage.computeMs,actual.duration,actual.volume);
   if(!indexed){
    const sample=inputs(false,axis,true);
    sample.values.stockDiameter=sample.state.machine.rotaryA.jaws.gripDiameter=38.124;
    sample.values.quarters=4;
    const full=task(inst,sample),batch=await inst.run(full.job.input);
    const reviewed=await full.stage(full.accept(batch).result);
    assert.ok(reviewed.text.includes(full.job.frame.letter+'-360.00000'));
   }
  }
 }
});

test('reject missing, reordered or variable-depth paths, direct NC, seam crossings and unsafe final motion',async t=>{
 for(const indexed of [true,false]){
  const inst=await install(await other(t,indexed?'indexed':'cylinder'));
  const {job,accept,stage,state}=task(inst,inputs(indexed));
  const batch=await inst.run(job.input);
  for(const mutate of [
   b=>b.paths.pop(),b=>b.paths.reverse().at(0).pop(),b=>b.paths[0][1][2]-=.01,
   b=>b.paths[0][0][0]=NaN,b=>b.paths[0][1][0]+=1,b=>b.paths[0][0][1]=.01,
   b=>b.paths.at(-1).at(-1)[1]+=Math.PI*38,b=>b.paths.push(b.paths[0]),
   b=>b.nc='G0 Z-99',b=>b.paths[0][0].push(90)
  ]){
   const copy=structuredClone(batch);mutate(copy);assert.throws(()=>accept(copy));
  }
  if(indexed)assert.throws(()=>accept({...batch,paths:batch.paths.toReversed()}),/order/);
  const {result}=accept(batch),{text}=await stage(result);
  const options={...state.options,workOffset:'G54'};
  replayRotary(engine,job,result,text,options);
  for(const edit of [s=>s.replace('G54','G55'),s=>s.replace('G0 Z','G0 X'),s=>s+'\nM3',
   s=>s.replace(indexed?'G1 A60.000':'G93',indexed?'G1 A70.000':'G94'),s=>s.replace('G1 A','G1 B')])
   assert.throws(()=>replayRotary(engine,job,result,edit(text),options),/post/);
  const rogue={...result,rotaryNC:{...result.rotaryNC}};
  if(indexed){
   rogue.rotaryNC.groups=result.rotaryNC.groups.toReversed();
   assert.throws(()=>auditRotary(engine,job,rogue),/motion/);
  }else{
   rogue.rotaryNC.moves=new Array(500001);
   assert.throws(()=>auditRotary(engine,job,rogue),/limit/);
   rogue.rotaryNC.moves=result.rotaryNC.moves.map((m,i)=>i===3?{...m,feed:m.feed*10}:m);
   assert.throws(()=>auditRotary(engine,job,rogue),/motion/);
  }
  await assert.rejects(stageLocalOutput(()=>({...state,rotary:job.config}),{rotaryTarget:result,preview:true,
   confirmRotary:async()=>true}),/External review/);
  result.operations[0].result.p.safe=0;
  await assert.rejects(stage(result,text),/stale/);
 }
});
test('restrict profiles, stock, setups, stale settings, holder, posts and physical motion before output',async t=>{
 for(const indexed of [true,false]){
  const inst=await install(await other(t,indexed?'indexed':'cylinder'));
  for(const mutate of [
   s=>s.machine.rotaryA.maxAngle=75,s=>s.machine.rotaryA.orientation='C',
   s=>s.machine.rotaryA.outputAxis='D',s=>s.machine.rotaryA.jaws.gripDiameter=35,
   s=>delete s.machine.rotaryA.tailstock,s=>delete s.machine.holderDiameter,s=>s.assisted=true,
   s=>s.entries.push({parameters:{rotaryFinish:{}}}),s=>s.source={key:'DXF'},s=>s.workOffset='G55',
   s=>s.fixtures.push({}),s=>s.options.outputUnit='in',s=>s.options.manualPause=true,
   s=>s.postProcessor=s.options.postProcessor='grbl',
   s=>{s.machine.rotaryA.orientation='B';s.postProcessor=s.options.postProcessor='ddcs31';},
   (s,v)=>v.reach=5,(s,v)=>v.feed=5000,(s,v)=>v.depth=4,(s,v)=>v.length=60,
   ...indexed?[]:[(s,v)=>v.quarters=5,s=>s.machine.rotaryA.continuous=false]
  ]){
   const data=inputs(indexed);mutate(data.state,data.values);assert.throws(()=>task(inst,data));
  }
  const {job,accept,stage,state}=task(inst,inputs(indexed,{exampleHardware:true,orientation:'B'}));
  const {result}=accept(await inst.run(job.input)),{text}=await stage(result);
  assert.match(text,/EXAMPLE DIMENSIONS/);
  await assert.rejects(stage(result,text));
  state.machine.rotaryA.exampleHardware=false;await assert.rejects(stage(result));
 }
});
test('inert metadata stays inert and the native editor proposal is limited to host-eligible commands',async t=>{
 const inert=await other(t,'cylinder',m=>{
  m.capabilities=[];delete m.contributions.operations[0].strategy;
 });
 const verified=await verifyPackage(inert.raw,'web');
 assert.equal(pluginRegistry({records:[{...verified,hidden:[]}]},'en').commands.size,0);
 assert.throws(()=>checkAction(verified.manifest.actions[0],null,verified.manifest.contributions),/denied/);
 const native=await install(await other(t,'indexed'),'native'),response=await native.run(null);
 assert.deepEqual(proposedEditors(response,['rough','model']),['rough','model']);
 assert.deepEqual(proposedEditors(response,[]),[]);
 for(const item of [['trace','trace'],['rough','external'],['M30'],{id:'drill'}])
  assert.throws(()=>proposedEditors({kind:'message',text:JSON.stringify(item)},['trace','rough','drill']));
 const token=saved.token;
 await api.change(token,'configure',native.contract.packageId,['native']);
 await assert.rejects(native.lease.assertCurrent());
 await assert.rejects(api.lease(saved.token,native.contract.packageId,'native'));
});
test('rotary cancellation, page suspension and revocation respect the staged output lease',async t=>{
 const release=await other(t,'cylinder'),inst=await install(release);
 const {job,accept,stage}=task(inst,inputs(false));
 const {result}=accept(await inst.run(job.input)),{text}=await stage(result);
 for(const [message,stop] of [
  ['cancelled',()=>host.cancel()],
  ['stale',()=>document.dispatchEvent(new Event('freeze'))],
  ['denied',()=>api.change(saved.token,'disable',release.report.id)]
 ]){
  const ready=Promise.withResolvers();
  t.mock.timers.enable({apis:['setTimeout','setInterval']});
  hooks.intercept=()=>ready.resolve();
  try{
   const pending=assert.rejects(inst.run(job.input),{message});
   await ready.promise;
   assert.equal(live,1);
   assert.equal(inst.lease.signal.aborted,false);
   await stop();
   assert.equal(live,0);
   await pending;
   assert.equal(host.report().status,message);
  }finally{delete hooks.intercept;t.mock.timers.reset();}
  if(message==='stale')document.dispatchEvent(new Event('resume'));
  if(message==='denied'){
   assert.equal(inst.lease.signal.aborted,true);
   await assert.rejects(inst.lease.assertCurrent(),{message:'conflict'});
   await assert.rejects(stage(result),{message:'conflict'});
   await assert.rejects(stage(result,text),{message:'conflict'});
  }else{
   assert.equal(inst.lease.signal.aborted,false);
   await inst.lease.assertCurrent();
   assert.equal(await (await stage(result,text)).blob.text(),text);
  }
 }
 await api.change(saved.token,'enable',release.report.id);
 await assert.rejects(stage(result,text),{message:'conflict'});
 const next=await install(release);
 assert.equal((await next.run(job.input)).paths.length,1);
});
test('native cylinder cap includes the final retract, even below 500,000 input points',()=>{
 // One initial spindle dwell and four moves per stroke. Without the final
 // full lift this would be exactly 500,000. No post or preview may start.
 const {state}=inputs(false);
 const p={operation:'trace',tool:'flat',diameter:4,flute:8,reach:20,shankDiameter:4,feed:500,plunge:100,
  rpm:12000,top:0,safe:5,depth:1,cylinderTrace:{diameter:38,length:100,reverse:false,clearance:5,angle:0,offsetX:0}};
 const stroke=[[32,19*Math.PI,-1],[68,19*Math.PI,-1]];
 const result={p,modelSize:[100,38*Math.PI,1],paths:new Array(125000).fill(stroke)};
 assert.throws(()=>kit.createCylindricalProgram([{result,toolNumber:1}],state.machine,kit,engine),/Too many moves/);
});
