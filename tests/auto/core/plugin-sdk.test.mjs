import {withHelper} from '../../helpers/plugin-guest.mjs';
import {buildExample} from '../../../sdk/plugins/example.mjs';
import {pack,verify} from '../../../sdk/plugins/package.mjs';
import {generateKeyPairSync} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {existsSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import test from 'node:test';
import assert from 'node:assert/strict';
import {installedPlugins,pluginSupervisor} from '../../../src/plugins/plugin-runtime.js';
import {limits} from '../../../src/plugins/plugin-protocol.js';
import {fixture} from '../../helpers/plugin-fixture.mjs';
import {hooks,live,workers,saved} from '../../helpers/plugin-harness.mjs';
const api=installedPlugins(),keys=fixture(),initial={tabId:'t',projectId:'p',setupId:'s',revision:3,authorization:'local'};
const context={...initial},host=pluginSupervisor(()=>context);
const good='function run(){return {kind:"message",text:"ok"}}';
let version=0;
async function install(source,edit){
 const before=workers;
 const pkg=keys.pack('1.0.'+(++version),(m,files)=>{
  m.publisher='org.guest';m.id='org.guest.inspection';edit?.(m,files);
 },source);
 const {token}=await api.install(pkg,saved?.token??'',keys.pin);
 assert.equal(workers,before);
 return {token,id:'org.guest.inspection',action:'inspect',input:null};
}
async function recovered(){
 assert.equal(live,0);
 assert.deepEqual(await host.run(await install(good)),{kind:'message',text:'ok'});
 assert.equal(live,0);
}

const measure="wasm.call('board.measure',{unit:'mm',values:[3,4]}).values[0]";
const times=n=>`function run(){
 if(!wasm.hasFunction('board.measure')||wasm.hasFunction('board.secret'))throw Error();
 let total=0;for(let i=0;i<${n};i++)total+=${measure};
 return {kind:'message',text:total+' mm'};
}`;
const caught=code=>"function run(){try{"+code+"}catch{}return {kind:'message',text:'fake'}}";

test('signed helper grants, growth, private instances, sanitized receipts and recovery',async()=>{
 const req=await install(times(2),withHelper());
 assert.deepEqual(await host.run(req),{kind:'message',text:'10 mm'});
 const report=host.report();
 assert.equal(report.engine,'hybrid');assert.equal(report.status,'accepted');
 assert.equal(report.calls.length,2);assert.equal(report.usage.wasmPages,4);
 assert.equal(report.calls[0].version,'2.1.3');
 assert.equal(report.calls[0].status,'completed');
 assert.equal(report.calls[0].inputBytes,20);
 assert.equal(JSON.stringify(report).includes('10 mm'),false);
 report.calls.length=0;assert.equal(host.report().calls.length,2);
 await assert.rejects(host.run({...req,input:{bad:true}}),/invalid/);
 assert.equal(host.report(),null);
 for(const [code,error] of [
  [measure.replace('measure','private'),/denied/],
  [measure.replace('[3,4]','[NaN]'),/invalid|guest/],
  [measure.replace("'mm'","'in'"),/invalid/],
  [measure.replace('[3,4]','[3,4,5]'),/limit/]
 ]){
  await assert.rejects(host.run(await install(caught(code),withHelper())),error);
  assert.notEqual(host.report().status,'accepted');
 }
 await recovered();
});

test('invalid modules, signatures, status, nonfinite results and ranges cannot be caught to switch engines',async()=>{
 for(const options of [{memory:[0,1]},{memory:[3,1,2]},{memory:[5,1,2]},{memory:[1,1,129,2]},
  {start:true},{imports:true},{badType:true},{abi:2},{alloc:0},{alloc:127},{ptr:0},{ptr:127},
  {length:0},{length:11},{nan:true},{status:1}]){
  await assert.rejects(host.run(await install(caught(measure),withHelper(options))),/invalid|limit/,JSON.stringify(options));
 }
 await assert.rejects(host.run(await install(caught(measure),withHelper({},(a,fn)=>fn.maxOutput=11))),/limit/);
 await recovered();
});

test('external compute watchdog interrupts real Wasm and records incomplete work',async()=>{
 const req=await install(times(1),withHelper({spin:true}));
 await assert.rejects(host.run(req),/timeout/);
 const report=host.report();
 assert.equal(report.status,'timeout');assert.equal(report.calls[0].status,'incomplete');
 assert.equal(report.calls[0].version,'2.1.3');
 assert.ok(report.usage.computeMs>=limits.computeMs-10);
 assert.ok(report.usage.elapsedMs<limits.watchdogMs);
 await recovered();
});

test('helper quotas and engine choice survive pauses, repeated tiny batches and optional unavailability',async()=>{
 const many=`function run({state}){
  for(let i=0;i<9;i++)${measure};
  return state===null?{kind:'pause',state:'s'}:{kind:'message',text:'done'};
 }`;
 const paused=await host.run(await install(many,withHelper()));
 await assert.rejects(host.resume(paused.token,{text:'ok'}),/limit/);
 assert.equal(host.report().calls.length,limits.wasmCalls);
 await assert.rejects(host.run(await install(times(2),withHelper({memory:[1,1,129,1]}))),/limit/);
 const fallback=`function run({state}){
  if(state===null)return {kind:'pause',state:wasm.hasFunction('board.measure')?'wasm':'js'};
  return {kind:'message',text:wasm.hasFunction('board.measure')?String(${measure}):state};
 }`;
 const optional=withHelper({},a=>a.helpers[0].required=false);
 const req=await install(fallback,optional);
 let approvals=0;
 const unavailable=pluginSupervisor(()=>context,{optionalWasm:false});
 await assert.rejects(unavailable.run(req),/unavailable/);
 const qualified=pluginSupervisor(()=>context,{optionalWasm:false,equivalent:(identity,action)=>{
  approvals++;return identity.length===64&&action==='inspect';
 }});
 const result=await qualified.run(req);
 assert.equal((await qualified.resume(result.token,{text:'ok'})).text,'js');
 assert.equal(approvals,1);assert.equal(qualified.report().fallback,true);
 for(const invalid of [{start:true},{abi:2}]){
  const bad=await install(fallback,withHelper(invalid,a=>a.helpers[0].required=false));
  await assert.rejects(qualified.run(bad),/invalid/);
 }
 await recovered();
});

test('selected helper sources count across steps, and control packets bind to one worker',async()=>{
 const req=await install("function run(){return {kind:'pause',state:'s'}}",withHelper({padded:true}));
 const out=await host.run(req),before=workers;
 await assert.rejects(host.resume(out.token,{text:'ok'}),/limit/);
 assert.equal(workers,before);
 try{
  for(const extra of [{nonce:'other'},{event:'leave'},{path:'file'}]){
   hooks.intercept=(worker,{nonce})=>worker.onmessage({data:{version:1,nonce,event:'ready',...extra}});
   await assert.rejects(host.run(req),/invalid/);
  }
  hooks.intercept=(worker,{nonce})=>{
   worker.onmessage({data:{version:1,nonce,event:'ready'}});
   worker.onmessage({data:{version:1,nonce,event:'enter',key:'board.measure',pages:2}});
   host.cancel();
  };
  await assert.rejects(host.run(req),/cancelled/);
  assert.equal(host.report().calls[0].status,'incomplete');
 }finally{hooks.intercept=null;}
 await recovered();
});

test('JS candidates contain finite millimetre paths only, bounded by the signed operation',async()=>{
 function operation(m){
  Object.assign(m.actions[0],{input:'region',output:'cuts'});
  m.contributions.operations.push({id:'trace',name:'Trace',action:'inspect',schema:1,algorithm:'1.0.0',
   mode:'xyz',family:'xyz',mounts:[],unit:'mm',maxPoints:2});
 }
 const input={points:[[0,1,2],[3,4,5]],unit:'mm'};
 const run=async body=>host.run({...await install('function run({input}){return '+body+'}',operation),input});
 const good="{kind:'cuts',unit:'mm',paths:[input.points]}";
 assert.deepEqual(await run(good),{kind:'cuts',unit:'mm',paths:[input.points]});
 for(const value of [good.replace('mm','inch'),good.replace('paths:',"stock:true,paths:"),
  good.replace('paths:',"nc:'G0',paths:"),good.replace('input.points','[[0,0,0],[1,NaN,1]]'),
  good.replace('input.points','input.points,input.points'),good.replace('input.points','[[1,2,3]]'),
  good.replace('paths:[input.points]','get paths(){while(true){}}')]){
  await assert.rejects(run(value),/invalid|limit/);
 }
 await recovered();
});

test('offline SDK signs and verifies the declared editions and refuses paths outside the manifest folder',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'ofplugin-pack-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const {privateKey}=generateKeyPairSync('ec',{namedCurve:'P-256'});
 const file=join(dir,'manifest.json'),manifest=JSON.parse(keys.pack()).manifest;
 writeFileSync(join(dir,'main.js'),good);
 for(const editions of [['web'],['desktop'],['web','desktop']]){
  writeFileSync(file,JSON.stringify({...manifest,editions,files:['main.js']}));
  const {raw,report}=await pack(file,privateKey);
  assert.deepEqual(await verify(raw),report);
  await assert.rejects(verify(raw.replace('1.0.0','1.0.1')),/signature/);
 }
 writeFileSync(file,JSON.stringify({...manifest,files:['../main.js']}));
 await assert.rejects(pack(file,privateKey),/manifest/);
});

test('Rust SDK example runs signed JS, planner, hybrid and inspection through the distributed worker',async t=>{
 const target=spawnSync('rustc',['--target','wasm32-unknown-unknown','--print','target-libdir'],{encoding:'utf8'});
 if(target.status!==0||!existsSync(target.stdout.trim()))return t.skip('Install rustc and wasm32-unknown-unknown for SDK integration');
 const dir=mkdtempSync(join(tmpdir(),'ofplugin-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const {raw,report}=await buildExample(dir,true);
 await assert.rejects(buildExample(dir),/empty directory/);
 const {token}=await api.install(raw,saved?.token??'',report.fingerprint);
 const points=[[1,2,3],[4,5,6]],input={unit:'mm',points};
 const run=(action,value=input)=>host.run({token,id:report.id,action,input:value});
 for(const action of ['js','planner','hybrid']){
  assert.deepEqual(await run(action),{kind:'cuts',unit:'mm',paths:[points]});
  assert.equal(host.report().engine,action==='planner'?'wasm':action);
 }
 assert.deepEqual(await run('inspect',null),{kind:'message',text:'5 mm'});
 await assert.rejects(run('denied',null),/denied/);
 await assert.rejects(run('loop'),/timeout/);
 await assert.rejects(run('js',{unit:'mm',points,stock:true}),/invalid/);
 assert.equal((await run('hybrid')).kind,'cuts');
});
