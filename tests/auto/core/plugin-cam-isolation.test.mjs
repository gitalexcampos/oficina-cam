import test from 'node:test';
import assert from 'node:assert/strict';
import {stageLocalOutput} from '../../../src/application/local-output.js';
import {measureCamKernel} from '../../../src/cam/cam-kernel.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {pluginRegistry} from '../../../src/plugins/plugin-registry.js';
import {installedPlugins,pluginSupervisor} from '../../../src/plugins/plugin-runtime.js';
import {toolpathDisplay} from '../../../src/ui/path-display.js';
import expected from '../../fixtures/cam-reference.json' with {type:'json'};
import {calculateReference,fingerprint,manualFacing,postReference,referenceCase} from '../../helpers/cam-reference.mjs';
import {fixture} from '../../helpers/plugin-fixture.mjs';
import {withHelper} from '../../helpers/plugin-guest.mjs';
import {live,workers} from '../../helpers/plugin-harness.mjs';

// Use the ordinary single-operation download path, including its output checks.
// Observe the calculation before the writer can contribute any kernel calls.
async function checkFacing(fallback=null){
 const input=manualFacing(),stats=measureCamKernel();
 const result=calculateReference(structuredClone(input));
 measureCamKernel(false);
 assert.equal(stats.fallback,fallback);
 if(fallback){
  assert.equal(stats.calls,0);
 }else{
  assert.ok(stats.completed>0);
  assert.equal(stats.completed,stats.calls);
 }
 const project={id:'p',setupId:'s',revision:1,model:input.model,entries:[],result,
  fixtures:[],machine:defaultMachineProfile(),postProcessor:'mach3'};
 const staged=await stageLocalOutput(()=>project);
 const nc=await staged.blob.text();
 staged.check();
 assert.deepEqual(fingerprint(input,result,nc,toolpathDisplay(result)),expected.face);
}

test('JS CAM and an independent signed Wasm package survive a failed helper update and rollback',async t=>{
 for(const key of ['OFICINA_CAM_CORE_JS','OFICINA_ROUGHING_JS','OFICINA_NC_JS']){
  const before=process.env[key];
  delete process.env[key];
  t.after(()=>{if(before===undefined)delete process.env[key];else process.env[key]=before;});
 }
 t.after(()=>measureCamKernel(false));
 const api=installedPlugins(),host=pluginSupervisor(()=>({
  tabId:'t',projectId:'p',setupId:'s',revision:1,authorization:'local'
 }));
 const keys=fixture(),other=fixture();
 function release(id,signer,{version='1.0.0',status=0}={}){
  const source=`function run(){
   const value=wasm.call('board.measure',{unit:'mm',values:[3,4]}).values[0];
   return {kind:'message',text:value+' mm'};
  }`;
  return signer.pack(version,(m,files)=>{
   m.publisher=id.slice(0,id.lastIndexOf('.'));m.id=id;
   m.contributions.workbenches.push({id:'bench',name:'Inspection',actions:['inspect']});
   withHelper({status})(m,files);
  },source);
 }
 const first='org.example.tool0',second='org.other.tool';
 let view=await api.snapshot();
 const compile=t.mock.method(WebAssembly,'Module');
 for(let i=0;i<19;i++)view=await api.install(release('org.example.tool'+i,keys),view.token,keys.pin);
 view=await api.install(release(second,other),view.token,other.pin);
 const registry=pluginRegistry(await api.presentation(),'en');
 assert.equal(registry.workbenches.length,20);
 assert.equal(workers,0);
 assert.equal(compile.mock.callCount(),0);
 compile.mock.restore();

 const run=id=>host.run({id,token:view.token,action:'inspect',input:null});
 async function measure(id){
  assert.deepEqual(await run(id),{kind:'message',text:'5 mm'});
  const report=host.report();
  assert.equal(report.engine,'hybrid');
  assert.equal(report.fallback,false);
  assert.deepEqual(report.calls.map(c=>c.status),['completed']);
  assert.equal(live,0);
 }
 process.env.OFICINA_CAM_CORE_JS='1';
 await checkFacing('disabled');
 await measure(first);
 view=await api.install(release(first,keys,{version:'1.1.0',status:1}),view.token);
 await assert.rejects(run(first),/invalid/);
 assert.equal(host.report().calls[0].status,'failed');
 assert.equal(live,0);
 await checkFacing('disabled');
 await measure(second);

 // Repeat both native P01 operations with the failed release still installed.
 const plate=await referenceCase('p01'),program=calculateReference(structuredClone(plate));
 assert.deepEqual(fingerprint(plate,program,postReference(program),toolpathDisplay(program)),expected.p01);

 view=await api.change(view.token,'safe',null,true);
 assert.deepEqual((await api.presentation()).records,[]);
 await assert.rejects(run(first),/denied/);
 assert.equal(workers,3);
 view=await api.change(view.token,'rollback',first);
 await checkFacing('disabled');
 view=await api.change(view.token,'safe',null,false);
 await measure(first);
 assert.equal(host.report().version,'1.0.0');
 delete process.env.OFICINA_CAM_CORE_JS;
 await checkFacing();

 // Losing WebAssembly disables the guest sandbox too. Manual CAM still works.
 const wasm=globalThis.WebAssembly;
 try{
  globalThis.WebAssembly=undefined;
  await assert.rejects(run(second),/unavailable/);
  assert.equal(workers,4);
  await checkFacing('unavailable');
 }finally{globalThis.WebAssembly=wasm;}
});
