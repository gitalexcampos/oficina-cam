import {installedPlugins as catalog,currentPluginContext} from './plugin-service.js';
import {limits,requirePlugin,exact,byteCount,copyMessage,copyInput,checkAction,checkOutput,bindings} from './plugin-protocol.js';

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
 clearTimeout(job.computeTimer);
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
 const lease=job.lease;
 if(job.pending)job.pending.status=['cancelled','timeout','stale','denied','unavailable'].includes(code)?'incomplete':'failed';
 const measured=job.running?Math.min(job.compute,Math.ceil(elapsed(job.running))):0;
 job.owner.last={
  version:lease?.version,action:lease?.entry.id,actionVersion:lease?.entry.version,
  engine:lease?.entry.entry.endsWith('.wasm')?'wasm':job.trace.length?'hybrid':'js',
  fallback:job.fallback,status:code??'accepted',calls:job.trace,limits,
  unit:lease?.entry.output==='cuts'?'mm':undefined,
  usage:{steps:job.calls,messages:job.messages,controls:job.controls,
   computeMs:code&&!job.running&&job.compute===limits.computeMs?null:limits.computeMs-job.compute+measured,
   elapsedMs:limits.watchdogMs-job.watchdog+(job.resumeToken?0:Math.ceil(elapsed(job))),
   sourceBytes:job.sources,heapBytes:job.heap,wasmPages:job.pages,transferBytes:job.transferred,outputBytes:job.expanded}
 };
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
  calls:0,messages:0,controls:0,heap:0,envelopes:0,sources:0,transferred:0,expanded:0,pages:0,trace:[],fallback:false};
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
// Fixed metadata only. Never accept control packets originating in a guest.
function control(job,packet,expected){
 const {version,nonce,event}=packet;
 requirePlugin(version===1&&nonce===expected&&job.allowed.size&&++job.controls<=limits.calls+2*limits.wasmCalls);
 const header=['version','nonce','event'];
 if(event==='ready'){
  exact(packet,header);
  requirePlugin(!job.running);
  job.running={start:performance.now(),wall:Date.now()};
  job.computeTimer=setTimeout(()=>finish(job,'timeout'),job.compute);
  return;
 }
 requirePlugin(job.running&&!job.fallback);
 if(event==='enter'){
  exact(packet,[...header,'key','pages']);
  const {key,pages}=packet;
  requirePlugin(!job.pending&&job.allowed.has(key)&&Number.isSafeInteger(pages));
  requirePlugin(job.trace.length<limits.wasmCalls,'limit');
  const {mod,fn}=job.allowed.get(key);
  requirePlugin(pages>0&&pages<=mod.memoryPages&&pages<=limits.wasmPages);
  job.pending={module:mod.id,function:fn.id,version:mod.version,abi:mod.abi,status:'running',pages,
   input:fn.input,output:fn.output,maxInput:fn.maxInput,maxOutput:fn.maxOutput,unit:fn.output==='bytes'?'byte':'mm'};
  job.trace.push(job.pending);
  requirePlugin(job.pages+pages<=limits.wasmPages,'limit');
  job.pages+=pages;return;
 }
 exact(packet,[...header,'inputBytes','outputBytes']);
 const {inputBytes,outputBytes}=packet;
 requirePlugin(job.pending&&event==='leave'&&Number.isSafeInteger(inputBytes)&&Number.isSafeInteger(outputBytes));
 requirePlugin(inputBytes>0&&inputBytes<=job.pending.maxInput&&outputBytes>0&&outputBytes<=job.pending.maxOutput);
 job.transferred+=inputBytes+outputBytes;
 job.expanded+=outputBytes;
 requirePlugin(job.transferred<=limits.transferBytes&&job.expanded<=limits.outputBytes,'limit');
 Object.assign(job.pending,{status:'completed',inputBytes,outputBytes});
 job.pending=null;
}
function accept(job,packet,expected){
 requirePlugin(packet?.version===1&&packet.nonce===expected);
 const failed=Object.hasOwn(packet,'error');
 exact(packet,['version','nonce',...(failed?['error']:['elapsed','result'])]);
 if(failed){
  requirePlugin(['invalid','guest','limit','timeout','denied','unavailable'].includes(packet.error));
  throw Error(packet.error);
 }
 requirePlugin(!job.pending&&(!job.allowed.size||job.running));
 requirePlugin(Number.isSafeInteger(packet.elapsed)&&packet.elapsed>0&&packet.elapsed<=job.compute,'timeout');
 job.running=null;
 job.compute-=packet.elapsed;
 const result=checkOutput(packet.result,job.lease.entry,job.maxPoints);
 if(result.kind!=='pause'){
  for(const [key,{required}] of job.allowed){
   if(required)requirePlugin(job.trace.some(c=>c.module+'.'+c.function===key&&c.status==='completed'),'denied');
  }
 }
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
   const {entry,raw,identity,edition,wireBytes,sourceBytes,contributions}=job.lease;
   job.maxPoints=checkAction(entry,job.input,contributions);
   if(!job.allowed){
    job.allowed=bindings(entry,contributions);
    if(entry.helpers?.length&&job.owner.optionalWasm===false){
     requirePlugin(entry.helpers.every(h=>!h.required)&&!entry.requires.includes('wasm')&&
      job.owner.equivalent?.(identity,entry.id)===true,'unavailable');
     job.fallback=true;
    }
   }
   // Account separately for each transfer of the signed envelope, decoded
   // entry and small typed payloads, even when resuming the same release.
   job.envelopes+=wireBytes;job.sources+=sourceBytes;
   requirePlugin(job.envelopes<=limits.envelopeBytes&&job.lease.largestSource<=limits.sourceBytes&&
    job.sources<=limits.totalSourceBytes,'limit');
   const step={input:job.input,state:job.state??null,reply};
   charge(job,step);
   if(entry.entry.endsWith('.js'))job.heap+=limits.stepHeap;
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
    try{
     current(job);
     requirePlugin(!job.running||elapsed(job.running)<job.compute,'timeout');
     if(data&&Object.hasOwn(data,'event'))return control(job,data,expected);
     disposeWorker(job);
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
   const budget={transfer:limits.transferBytes-job.transferred,output:limits.outputBytes-job.expanded,
    pages:limits.wasmPages-job.pages,calls:limits.wasmCalls-job.trace.length};
   worker.postMessage({version:1,nonce:expected,raw,identity,edition,action:entry.id,step,computeMs:job.compute,budget,fallback:job.fallback});
  }
  start().catch(fail);
 });
}

// Only trusted host adapters supply this port. Project identity and approval
// stay in this realm. No guest can submit a scope, an entry path or JS text.
export function pluginSupervisor(read=currentPluginContext,{optionalWasm=true,equivalent}={}){
 const owner={optionalWasm,equivalent,last:null};
 async function run(request){
  requirePlugin(!active,'busy');
  owner.last=null;
  exact(request,['token','id','action','input']);
  const {token,id,action,input}=request;
  requirePlugin(typeof token==='string'&&/^[a-f0-9]{32}$/.test(token)&&
   typeof id==='string'&&id.length<=245&&typeof action==='string'&&action.length<=40);
  requirePlugin(typeof Worker==='function'&&typeof WebAssembly==='object','unavailable');
  const job=begin(owner,read,copyInput(input));
  return dispatch(job,{token,id,action},null);
 }
 async function resume(token,reply){
  const job=active;
  if(!job)owner.last=null;
  requirePlugin(job?.owner===owner&&job.resumeToken&&job.resumeToken===token,'denied');
  job.resumeToken=null;
  try{
   current(job);
   return dispatch(job,null,copyMessage(reply));
  }catch(error){finish(job,error.message);throw error;}
 }
 function cancel(){if(active?.owner===owner)finish(active,'cancelled');}
 function report(){return structuredClone(owner.last);}
 return Object.freeze({run,resume,cancel,report});
}
