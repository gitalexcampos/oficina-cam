import assert from 'node:assert/strict';
import {beforeEach,test} from 'node:test';

const flags=['OFICINA_CAM_CORE_JS','OFICINA_ROUGHING_JS'];
beforeEach(t=>{
 for(const key of flags){
  const saved=process.env[key];
  delete process.env[key];
  t.after(()=>{if(saved===undefined)delete process.env[key];else process.env[key]=saved;});
 }
});

// A distinct module URL gives each simulated worker its own loader cache.
const load=async id=>(await import('../../../src/cam/cam-kernel.js?'+id)).camKernel;

test('CAM Core decodes and compiles on first use, once per loader, with independent stock',async t=>{
 const decode=t.mock.method(globalThis,'atob'),compile=t.mock.method(WebAssembly,'Module');
 const kernel=await load('first');
 assert.equal(decode.mock.callCount(),0);
 assert.equal(compile.mock.callCount(),0);
 const first=kernel(),second=kernel();
 assert.equal(decode.mock.callCount(),1);
 assert.equal(compile.mock.callCount(),1);
 assert.notEqual(first.memory,second.memory);
 for(const k of [first,second])assert.ok(k.stock_init(2,0,0,20,12));
 first.stock_add(4,6,16,6,2);
 assert.equal(first.stock_clear(10,6),1);
 assert.equal(second.stock_clear(10,6),0);
 const other=await load('second');
 assert.ok(other());
 assert.equal(compile.mock.callCount(),2);
});

test('an unavailable WebAssembly runtime disables only the affected loader',async()=>{
 const kernel=await load('unavailable'),wasm=globalThis.WebAssembly;
 try{
  globalThis.WebAssembly=undefined;
  assert.equal(kernel(),null);
 }finally{globalThis.WebAssembly=wasm;}
 assert.equal(kernel(),null);
 assert.ok((await load('available'))());
});

test('both CAM Core and legacy JS overrides bypass Wasm without disabling later use',async t=>{
 const decode=t.mock.method(globalThis,'atob');
 const kernel=await load('overrides');
 for(const key of flags){
  process.env[key]='1';
  assert.equal(kernel(),null,key);
  delete process.env[key];
 }
 assert.equal(decode.mock.callCount(),0);
 assert.ok(kernel());
});

test('the shared opt-out also bypasses an already cached relief instance',async()=>{
 const {nativeImageBlur}=await import('../../../src/images/image-kernel.js');
 const values=new Float64Array([0,1,0,1]);
 const blur=()=>nativeImageBlur(values,2,2,1,1);
 for(const key of flags){
  const reference=blur();
  assert.ok(reference instanceof Float32Array);
  process.env[key]='1';
  assert.equal(blur(),null,key);
  delete process.env[key];
  assert.deepEqual(blur(),reference);
 }
});

test('worker evidence separates unprobed, disabled, available, called and completed',async t=>{
 const {camKernel,measureCamKernel}=await import('../../../src/cam/cam-kernel.js?telemetry');
 const decode=t.mock.method(globalThis,'atob');
 const idle=measureCamKernel();
 assert.equal(idle.available,null);assert.equal(idle.fallback,null);assert.equal(decode.mock.callCount(),0);
 process.env.OFICINA_CAM_CORE_JS='1';
 const disabled=measureCamKernel();assert.equal(camKernel(),null);assert.equal(disabled.fallback,'disabled');
 assert.equal(disabled.calls,0);delete process.env.OFICINA_CAM_CORE_JS;
 const stats=measureCamKernel(),k=camKernel();
 assert.equal(stats.available,true);assert.equal(stats.calls,0);
 assert.ok(k.stock_init(2,0,0,20,12));assert.equal(stats.calls,1);assert.equal(stats.completed,1);
 measureCamKernel(false);
 camKernel().stock_init(2,0,0,20,12);assert.equal(stats.calls,1,'later unmeasured work cannot alter prior telemetry');
});
