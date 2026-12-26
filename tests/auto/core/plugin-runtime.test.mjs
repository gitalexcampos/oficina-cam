import test from 'node:test';
import assert from 'node:assert/strict';
import {Worker} from 'node:worker_threads';
import {createHash} from 'node:crypto';
import {runtimeBytes} from '../../../scripts/build/sources.mjs';
import {verifyPackage} from '../../../src/plugins/plugin-package.js';
import {pluginCatalog} from '../../../src/plugins/plugin-catalog.js';
import {pluginStore} from '../../../src/plugins/plugin-store.js';
import {installedPlugins,pluginSupervisor} from '../../../src/plugins/plugin-runtime.js';
import {limits} from '../../../src/plugins/plugin-protocol.js';
import {fixture,id,publisher} from '../../helpers/plugin-fixture.mjs';

// Run the exact distributed worker in another thread, with a minimal browser
// message port. Only the built, trusted host bundle is loaded by Node.
const entry=new URL('data:text/javascript;base64,'+Buffer.from(`
 import {parentPort} from 'node:worker_threads';
 globalThis.self=globalThis;
 globalThis.DedicatedWorkerGlobalScope=Object;
 self.postMessage=value=>parentPort.postMessage(value);
 parentPort.once('message',data=>self.onmessage({data}));
 `+runtimeBytes('plugin-worker.js')).toString('base64'));
let saved,workers=0,live=0,intercept,started;
const document=globalThis.document=new EventTarget();
const window=globalThis.window=Object.assign(new EventTarget(),{
 document,location:{search:''},localStorage:{setItem(){}},
 __TAURI__:{core:{async invoke(command,args){
  if(command==='read_plugin_catalog')return structuredClone(saved);
  assert.equal(command,'commit_plugin_catalog');
  assert.equal(args.expected,saved?.token??'');
  saved=structuredClone(args.next);
 }}}
});
globalThis.Worker=class{
 constructor(url){this.verifier=url==='./plugin-verifier-worker.js';if(!this.verifier)assert.equal(url,'./plugin-worker.js');}
 postMessage(packet){
  if(this.verifier){
   verifyPackage(packet.raw,packet.edition).then(verified=>this.onmessage({data:{verified}}),()=>this.onmessage({data:{failure:'signature'}}));
   return;
  }
  workers++;assert.equal(++live,1);
  started?.();
  if(intercept)return intercept(this,packet);
  this.thread=new Worker(entry);
  this.thread.on('message',data=>this.onmessage?.({data}));
  this.thread.on('error',error=>{console.error(error.message.slice(0,128));this.onerror?.();});
  this.thread.postMessage(packet);
 }
 terminate(){if(!this.verifier)live--;void this.thread?.terminate();}
};
const api=installedPlugins(),keys=fixture(),initial={tabId:'t',projectId:'p',setupId:'s',revision:3,authorization:'local'};
const context={...initial},host=pluginSupervisor(()=>context);
const good='function run(){return {kind:"message",text:"ok"}}';
const pause='function run({state,reply}){return state===null?{kind:"pause",state:"abc"}:{kind:"message",text:state+reply.text}}';
let version=0;
async function install(source,edit){
 const before=workers;
 const pkg=keys.pack('1.0.'+(++version),edit,source);
 const {token}=await api.install(pkg,saved?.token??'',keys.pin);
 assert.equal(workers,before);
 return {token,id,action:'inspect',input:null};
}
async function recovered(){
 assert.equal(live,0);
 assert.deepEqual(await host.run(await install(good)),{kind:'message',text:'ok'});
 assert.equal(live,0);
}

test('signed entry runs inside fresh QuickJS with no host capabilities, identity or memory',async()=>{
 const req=await install(`function run(input){
  const absent=["window","self","document","location","navigator","process","require","fetch","XMLHttpRequest",
   "WebSocket","Worker","postMessage","importScripts","WebAssembly","SharedArrayBuffer","Atomics","Date",
   "performance","localStorage","indexedDB","crypto","__TAURI__","__TAURI_INTERNALS__","setTimeout","console","Proxy"];
  if(absent.some(k=>typeof globalThis[k]!=="undefined")||Math.random!==undefined||globalThis.used)throw Error();
  if(Object.keys(input).sort().join(",")!=="input,reply,state")throw Error();
  globalThis.used=true;
  return {kind:"message",text:input.input.text+"!"};
 }`,m=>m.actions[0].input='message');
 req.input={text:'Olá'};
 for(let n=0;n<2;n++)assert.deepEqual(await host.run(req),{kind:'message',text:'Olá!'});
 assert.equal(globalThis.used,undefined);
 await assert.rejects(host.run({...req,source:good}),/invalid/);
 await assert.rejects(host.run({...req,input:{text:'ok',approved:true}}),/invalid/);
 await assert.rejects(host.run({...req,input:{text:'x'.repeat(limits.textBytes+1)}}),/limit/);
 await assert.rejects(host.run({...req,action:'other'}),/denied/);
 await assert.rejects(host.run(await install(good,m=>m.actions[0].output='geometry')),/denied/);
 assert.equal(live,0);
});

test('guest cannot smuggle effects, use getters or send unbounded, malformed or async output',async()=>{
 for(const [body,error] of [
  ['return {kind:"message",text:"ok",cuts:[]}',/invalid/],
  ['return {kind:"message",get text(){while(true){}}}',/invalid/],
  ['return {kind:"message",text:"x\\0y"}',/invalid/],
  ['return {kind:"message",text:"\\ud800"}',/invalid/],
  ['return {kind:"message",text:"x".repeat(4097)}',/limit/],
  ['return {kind:"message",text:"é".repeat(2049)}',/limit/],
  ['return Promise.resolve({kind:"message",text:"ok"})',/invalid/],
  ['Promise.resolve().then(()=>{});return {kind:"message",text:"ok"}',/invalid/],
  ['throw {toString(){while(true){}}}',/guest/],
  ['return {kind:"message",text:fetch("https://invalid")}',/guest/]
 ])await assert.rejects(host.run(await install('function run(){'+body+'}')),error,body);
 const req=await install('function run(){return {kind:"message",text:"é".repeat(2048)}}');
 assert.equal((await host.run(req)).text.length,2048);
 await recovered();
});

test('loop, exhausted heap, recursion and oversized source stop before any output',async()=>{
 for(const [source,error] of [
  ['while(true){}',/timeout/],
  ['function run(){return run()+1}',/guest/],
  ['function run(){return new ArrayBuffer(64*1024*1024)}',/guest/],
  ['//'+ 'x'.repeat(limits.sourceBytes),/limit/]
 ])await assert.rejects(host.run(await install(source)),error);
 await recovered();
});

test('one-use continuation releases the worker, retains only bounded state and binds its owner and context',async()=>{
 const req=await install(pause);
 const other=pluginSupervisor(()=>context);
 const out=await host.run(req);
 assert.equal(live,0);assert.deepEqual(Object.keys(out).sort(),['kind','token']);
 await assert.rejects(other.run(req),/busy/);
 await assert.rejects(other.resume(out.token,{text:'x'}),/denied/);
 const resumed=host.resume(out.token,{text:'ok'});
 await assert.rejects(host.resume(out.token,{text:'x'}),/denied/);
 assert.deepEqual(await resumed,{kind:'message',text:'abcok'});
 await assert.rejects(host.resume(out.token,{text:'x'}),/denied/);
 for(const field of Object.keys(context)){
  const next=await host.run(req);
  context[field]=field==='revision'?45:'changed';
  await assert.rejects(host.resume(next.token,{text:'x'}),/stale/);
  context[field]=initial[field];
 }
 const cancelled=await host.run(req);
 host.cancel();
 await assert.rejects(host.resume(cancelled.token,{text:'x'}),/denied/);
 await recovered();
});

test('nested pauses, cumulative expansion and transfer are rejected even when each individual message fits',async()=>{
 for(const [source,withInput] of [
  ['function run(){return {kind:"pause",state:"x"}}',false],
  ['function run({state}){return state===null?{kind:"pause",state:"x".repeat(4000)}:{kind:"message",text:"y".repeat(3000)}}',false],
  ['function run({state}){return state===null?{kind:"pause",state:"x".repeat(3000)}:{kind:"message",text:"ok"}}',true]
 ]){
  const req=await install(source,m=>{if(withInput)m.actions[0].input='message';});
  if(withInput)req.input={text:'x'.repeat(4000)};
  const out=await host.run(req);
  await assert.rejects(host.resume(out.token,{text:'z'.repeat(4000)}),/limit/);
 }
 await recovered();
});
test('charged signed envelope and source bytes accumulate across workers, including non-ASCII JS',async()=>{
 const other=(m,files)=>{
  const bytes=Buffer.alloc(1590000);
  bytes.set([0,97,115,109,1,0,0,0]);
  m.files.push({path:'auxiliary.wasm',size:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});
  files.push({path:'auxiliary.wasm',data:bytes.toString('base64')});
  m.contributions.modules.push({id:'extra',path:'auxiliary.wasm',version:'1.0.0',abi:'helper/1',
   memoryPages:1,functions:[{id:'measure',input:'none',output:'message',maxInput:10,maxOutput:10}]});
 };
 for(const [source,edit] of [[pause+'//'+'é'.repeat(100000),undefined],[pause,other]]){
  const req=await install(source,edit);
  const before=workers,out=await host.run(req);
  await assert.rejects(host.resume(out.token,{text:'ok'}),/limit/);
  assert.equal(workers,before+1);
 }
 await recovered();
});
test('the second step receives only the remaining compute budget',async()=>{
 const req=await install(pause),budgets=[];
 intercept=(worker,{nonce,computeMs})=>{
  budgets.push(computeMs);
  const first=budgets.length===1;
  const result=first?{kind:'pause',state:'a'}:{kind:'message',text:'late'};
  worker.onmessage({data:{version:1,nonce,result,elapsed:first?limits.computeMs-1:2}});
 };
 const out=await host.run(req);
 await assert.rejects(host.resume(out.token,{text:'ok'}),/timeout/);
 assert.deepEqual(budgets,[limits.computeMs,1]);
 intercept=null;
 await recovered();
});
test('cancel a running worker, suspend the page and reject stale or replayed responses',async()=>{
 const req=await install('while(true){}');
 const ready=Promise.withResolvers();
 started=ready.resolve;
 const task=host.run(req);
 await ready.promise;
 started=null;
 host.cancel();
 await assert.rejects(task,/cancelled/);
 assert.equal(live,0);
 let deliver;
 intercept=(worker,{nonce})=>{
  const callback=worker.onmessage;
  deliver=()=>callback({data:{version:1,nonce,elapsed:1,result:{kind:'message',text:'late'}}});
  document.dispatchEvent(new Event('freeze'));
 };
 await assert.rejects(host.run(req),/stale/);
 intercept=null;
 const next=host.run(await install(good));
 await deliver();
 assert.deepEqual(await next,{kind:'message',text:'ok'});
 assert.equal(live,0);
});

test('blocked script, malformed worker messages and mismatched responses fail closed',async()=>{
 const req=await install(good);
 let prevented=0;
 for(const name of ['onerror','onmessageerror']){
  intercept=worker=>worker[name]({preventDefault(){prevented++;}});
  await assert.rejects(host.run(req),/unavailable/);
  assert.equal(live,0);
 }
 assert.equal(prevented,2);
 const original=globalThis.WebAssembly;
 try{
  globalThis.WebAssembly=undefined;
  await assert.rejects(host.run(req),/unavailable/);
 }finally{globalThis.WebAssembly=original;}
 for(const extra of [{nonce:'replayed'},{approved:true},{version:2},{result:{kind:'message',text:'ok',file:'x'}}]){
  intercept=(worker,{nonce})=>worker.onmessage({data:{version:1,nonce,elapsed:1,result:{kind:'message',text:'ok'},...extra}});
  await assert.rejects(host.run(req),/invalid/);
 }
 intercept=null;
 await recovered();
});

test('watchdog terminates a silent worker independently and expires paused state',async t=>{
 const req=await install(pause);
 t.mock.timers.enable({apis:['setTimeout']});
 intercept=()=>t.mock.timers.tick(limits.watchdogMs);
 await assert.rejects(host.run(req),/timeout/);
 assert.equal(live,0);
 intercept=null;
 const out=await host.run(req);
 t.mock.timers.tick(limits.waitMs);
 await assert.rejects(host.resume(out.token,{text:'ok'}),/denied/);
 t.mock.timers.reset();
 await recovered();
});

test('recheck authority even without notifications and abort on another tab changing the catalog',async()=>{
 const req=await install(good);
 const other=pluginCatalog(pluginStore(window));
 intercept=async(worker,{nonce})=>{
  await other.change(req.token,'safe',null,true);
  worker.onmessage({data:{version:1,nonce,elapsed:1,result:{kind:'message',text:'stale'}}});
 };
 await assert.rejects(host.run(req),/denied/);
 assert.equal(live,0);
 await api.change(saved.token,'safe',null,false);
 intercept=null;
 await recovered();
 const loop=await install('while(true){}');
 const ready=Promise.withResolvers();
 started=ready.resolve;
 const task=host.run(loop);
 await ready.promise;
 started=null;
 await other.change(loop.token,'revoke',publisher);
 window.dispatchEvent(new Event('focus'));
 await assert.rejects(task,/denied/);
 assert.equal(live,0);
 await assert.rejects(host.run({...loop,token:saved.token}),/denied/);
 // A separately trusted publisher can still run after permanent revocation.
 const next=fixture(),newId='org.second.inspection';
 const pack=next.pack('1.0.0',m=>{m.id=newId;m.publisher='org.second';},good);
 const {token}=await api.install(pack,saved.token,next.pin);
 assert.deepEqual(await host.run({...loop,id:newId,token}),{kind:'message',text:'ok'});
 assert.equal(live,0);
});
