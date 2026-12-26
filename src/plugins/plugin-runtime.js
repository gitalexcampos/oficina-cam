import {installedPlugins as catalog,currentPluginContext} from './plugin-service.js';
import {limits,requirePlugin,exact,byteCount,copyMessage,checkAction,checkOutput} from './plugin-protocol.js';

export function installedPlugins(){return catalog();}

let active;
function nonce(){
 return Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');
}
function target(read){
 try{
  const {tabId,projectId,setupId,revision,authorization}=read();
  if([tabId,projectId,setupId,authorization].every(s=>typeof s==='string'&&s.length>0&&s.length<=256)&&
    Number.isSafeInteger(revision)&&revision>=0)return JSON.stringify([tabId,projectId,setupId,revision,authorization]);
 }catch{}
 throw Error('stale');
}
function elapsed(job){
 // Some monotonic clocks stop during machine sleep. Never extend a lease
 // because the wall clock moved backward or a background timer was delayed.
 return Math.max(performance.now()-job.start,Date.now()-job.wall);
}
function current(job){
 requirePlugin(active===job&&!job.lease?.signal.aborted,'denied');
 requirePlugin(elapsed(job)<job.period,'timeout');
 requirePlugin(!document.hidden&&job.target===target(job.read),'stale');
}
function disposeWorker(job){
 const worker=job.worker;
 if(!worker)return;
 job.worker=null;
 worker.onmessage=worker.onmessageerror=worker.onerror=null;
 worker.terminate();
}
function finish(job,code){
 if(active!==job)return;
 active=null;
 disposeWorker(job);
 clearTimeout(job.timer);clearInterval(job.monitor);
 job.lease?.signal.removeEventListener('abort',job.revoke);
 window.removeEventListener('pagehide',job.hide);
 document.removeEventListener('freeze',job.hide);
 document.removeEventListener('visibilitychange',job.visibility);
 if(code)job.reject?.(Error(code));
 job.reject=job.resumeToken=job.state=null;
}
function deadline(job,period){
 clearTimeout(job.timer);
 job.period=period;
 job.start=performance.now();job.wall=Date.now();
 job.timer=setTimeout(()=>finish(job,'timeout'),period);
}
function begin(owner,read,input){
 const job={owner,read,input,target:target(read),compute:limits.computeMs,watchdog:limits.watchdogMs,
  calls:0,messages:0,heap:0,envelopes:0,sources:0,transferred:0,expanded:0};
 job.hide=()=>finish(job,'stale');
 job.visibility=()=>{if(document.hidden)job.hide();};
 job.revoke=()=>finish(job,'denied');
 window.addEventListener('pagehide',job.hide);
 document.addEventListener('freeze',job.hide);
 document.addEventListener('visibilitychange',job.visibility);
 job.monitor=setInterval(()=>{
  try{current(job);}catch(error){finish(job,error.message);}
 },100);
 active=job;
 return job;
}
function charge(job,value){
 job.transferred+=byteCount(value);
 requirePlugin(++job.messages<=limits.messages&&job.transferred<=limits.transferBytes,'limit');
}
function accept(job,packet,expected){
 requirePlugin(packet?.version===1&&packet.nonce===expected);
 if(Object.hasOwn(packet,'error')){
  exact(packet,['version','nonce','error']);
  requirePlugin(['invalid','guest','limit','timeout','denied','unavailable'].includes(packet.error));
  throw Error(packet.error);
 }
 exact(packet,['version','nonce','elapsed','result']);
 requirePlugin(Number.isSafeInteger(packet.elapsed)&&packet.elapsed>0&&packet.elapsed<=job.compute,'timeout');
 job.compute-=packet.elapsed;
 const result=checkOutput(packet.result);
 charge(job,result);
 job.expanded+=byteCount(result);
 requirePlugin(job.expanded<=limits.outputBytes,'limit');
 return result;
}
async function acquire(job,request){
 try{
  if(job.lease)await job.lease.assertCurrent();
  else{
   const lease=await catalog().lease(request.token,request.id,request.action);
   current(job);
   job.lease=lease;
   lease.signal.addEventListener('abort',job.revoke,{once:true});
  }
 }catch(error){throw Error(error.message==='stale'?'stale':'denied');}
 current(job);
}
function dispatch(job,request,reply){
 deadline(job,job.watchdog);
 return new Promise((resolve,reject)=>{
  job.reject=reject;
  const fail=error=>finish(job,['invalid','guest','limit','timeout','denied','stale','unavailable'].includes(error?.message)?error.message:'unavailable');
  async function start(){
   current(job);
   await acquire(job,request);
   current(job);
   const {entry,raw,identity,edition,wireBytes,sourceBytes}=job.lease;
   checkAction(entry,job.input);
   // Account separately for each transfer of the signed envelope, decoded
   // entry and small typed payloads, even when resuming the same release.
   job.envelopes+=wireBytes;job.sources+=sourceBytes;
   requirePlugin(job.envelopes<=limits.envelopeBytes&&sourceBytes<=limits.sourceBytes&&
    job.sources<=limits.totalSourceBytes,'limit');
   const step={input:job.input,state:job.state??null,reply};
   charge(job,step);
   job.heap+=limits.stepHeap;
   requirePlugin(++job.calls<=limits.calls&&job.heap<=limits.heapBytes,'limit');
   requirePlugin(job.compute>0,'timeout');
   const expected=nonce();
   const worker=job.worker=new Worker('./plugin-worker.js');
   worker.onerror=worker.onmessageerror=event=>{
    event?.preventDefault();
    if(job.worker===worker)finish(job,'unavailable');
   };
   worker.onmessage=async({data})=>{
    if(job.worker!==worker)return;
    disposeWorker(job);
    try{
     current(job);
     const result=accept(job,data,expected);
     await acquire(job);
     current(job);
     if(result.kind==='pause'){
      requirePlugin(job.calls<limits.calls,'limit');
      job.watchdog-=Math.ceil(elapsed(job));
      requirePlugin(job.watchdog>0&&job.compute>0,'timeout');
      job.state=result.state;
      job.resumeToken=nonce();
      job.reject=null;
      deadline(job,limits.waitMs);
      resolve({kind:'pause',token:job.resumeToken});
     }else{
      finish(job);
      resolve(result);
     }
    }catch(error){fail(error);}
   };
   worker.postMessage({version:1,nonce:expected,raw,identity,edition,action:entry.id,step,computeMs:job.compute});
  }
  start().catch(fail);
 });
}

// Only trusted host adapters supply this port. Project identity and approval
// stay in this realm. No guest can submit a scope, an entry path or JS text.
export function pluginSupervisor(read=currentPluginContext){
 const owner={};
 async function run(request){
  requirePlugin(!active,'busy');
  exact(request,['token','id','action','input']);
  const {token,id,action,input}=request;
  requirePlugin(typeof token==='string'&&/^[a-f0-9]{32}$/.test(token)&&
   typeof id==='string'&&id.length<=245&&typeof action==='string'&&action.length<=40);
  requirePlugin(typeof Worker==='function'&&typeof WebAssembly==='object','unavailable');
  const job=begin(owner,read,input===null?null:copyMessage(input));
  return dispatch(job,{token,id,action},null);
 }
 async function resume(token,reply){
  const job=active;
  requirePlugin(job?.owner===owner&&job.resumeToken&&job.resumeToken===token,'denied');
  job.resumeToken=null;
  try{
   current(job);
   return dispatch(job,null,copyMessage(reply));
  }catch(error){finish(job);throw error;}
 }
 function cancel(){if(active?.owner===owner)finish(active,'cancelled');}
 return Object.freeze({run,resume,cancel});
}
