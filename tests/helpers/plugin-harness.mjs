import {Worker} from 'node:worker_threads';
import assert from 'node:assert/strict';
import {runtimeBytes} from '../../scripts/build/sources.mjs';
import {verifyPackage} from '../../src/plugins/plugin-package.js';

// Run the exact distributed worker in another thread, with a minimal browser
// message port. Only the built, trusted host bundle is loaded by Node.
const entry=new URL('data:text/javascript;base64,'+Buffer.from(`
 import {parentPort} from 'node:worker_threads';
 globalThis.self=globalThis;
 globalThis.DedicatedWorkerGlobalScope=Object;
 self.postMessage=value=>parentPort.postMessage(value);
 parentPort.once('message',data=>self.onmessage({data}));
 `+runtimeBytes('plugin-worker.js')).toString('base64'));
export let saved,workers=0,live=0;
export const hooks={};
const document=globalThis.document=new EventTarget();
const window=globalThis.window=Object.assign(new EventTarget(),{
 document,location:{search:''},localStorage:{setItem(){}},
 __TAURI__:{core:{async invoke(command,args){
  if(command==='read_plugin_catalog_bytes')return new TextEncoder().encode(saved?JSON.stringify(saved):'').buffer;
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
  hooks.started?.();
  if(hooks.intercept)return hooks.intercept(this,packet);
  this.thread=new Worker(entry);
  this.thread.on('message',data=>this.onmessage?.({data}));
  this.thread.on('error',error=>{console.error(error.message.slice(0,128));this.onerror?.();});
  this.thread.postMessage(packet);
 }
 terminate(){if(!this.verifier)live--;void this.thread?.terminate();}
};
