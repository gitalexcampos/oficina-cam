import assert from 'node:assert/strict';
import {Worker} from 'node:worker_threads';
import {runtimeBytes} from '../../scripts/build/sources.mjs';

let source;
export function distributedObject(packet,signal){
 source??='const {parentPort}=require("node:worker_threads");globalThis.self=globalThis;globalThis.DedicatedWorkerGlobalScope=Object;'+
  'self.postMessage=(data,transfer)=>parentPort.postMessage(data,transfer);parentPort.once("message",data=>self.onmessage({data}));\n'+
  runtimeBytes('plugin-object-worker.js');
 return new Promise((resolve,reject)=>{
  const worker=new Worker(source,{eval:true});
  function done(value,error){
   signal.removeEventListener('abort',abort);void worker.terminate();
   if(error||value?.error)reject(error??Error('invalid'));else resolve(value);
  }
  const abort=()=>done(null,Error('aborted'));
  signal.addEventListener('abort',abort,{once:true});
  worker.once('error',error=>done(null,error));
  worker.once('message',done);worker.postMessage(packet);
 });
}
export function profile(){
 const map=new Map();
 return {map,getItem:key=>map.get(key)??null,setItem(key,value){map.set(key,value);}};
}
// No socket, DNS, native IPC or browser default transport. Both host adapters
// must supply the same conditional requests and accept the same receipts.
export function objectService(){
 const objects=new Map(),requests=[];
 let counter=0;
 const service={objects,requests,
  async exchange(o,body){
   requests.push(o);
   const {method,account,destination}=o,old=objects.get(destination);
   const empty={account,request:'',etag:'',digest:''};
   await service.before?.(o);
   if(method==='PUT'){
    if(service.conflict||(old?.etag??'*')!==o.match)return {...empty,status:412};
    assert.ok(body?.length);
    const record={account,digest:o.digest,request:o.request,etag:'"r'+(++counter)+'"',body:body.slice()};
    if(!service.dropped)objects.set(destination,record);
    if(service.replayed)return {...empty,status:412};
    if(service.lost||service.dropped)throw Error('connection lost');
    return {...record,status:201,body:undefined};
   }
   if(!old)return {...empty,status:404};
   return {...old,status:200,body:method==='GET'?old.body.slice():undefined};
  },
  async fetch(url,init){
   assert.equal(init.redirect,'error');assert.equal(init.credentials,'omit');assert.equal(init.mode,'cors');
   assert.equal(init.referrerPolicy,'no-referrer');assert.equal(init.cache,'no-store');
   const h=new Headers(init.headers);
   const o={method:init.method,destination:url,account:h.get('x-account'),match:h.get('if-match')??h.get('if-none-match'),
    digest:h.get('x-content-sha256'),request:h.get('x-request-id')};
   const r=await service.exchange(o,init.body);
   const response=new Response(r.body,{status:r.status,headers:{'X-Account':r.account,'ETag':r.etag,
    'X-Content-SHA256':r.digest,'X-Request-ID':r.request}});
   Object.defineProperty(response,'url',{value:url});
   return response;
  },
  async invoke(command,body,{headers}){
   assert.equal(command,'plugin_object');
   assert.match(headers['x-ofcam-attempt'],/^[a-f0-9]{32}$/);
   const o=JSON.parse(headers['x-ofcam-object']);
   assert.deepEqual(Object.keys(o).sort(),['account','action','digest','folder','id','identity','match','method','name','request','token']);
   assert.equal(o.action,o.method==='GET'?'open':'save');
   assert.ok(body instanceof Uint8Array);
   const destination='https://'+o.id.split('.').at(-1)+'.test/v1/'+o.account+'/'+o.folder+'/'+o.name+'.ofcam';
   const {body:data,...meta}=await service.exchange({...o,destination},body);
   const head=new TextEncoder().encode(JSON.stringify(meta)+'\n'),out=new Uint8Array(head.length+(data?.length??0));
   out.set(head);if(data)out.set(data,head.length);
   return out.buffer;
  }
 };
 return service;
}
