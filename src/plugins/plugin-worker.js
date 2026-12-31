import {DefaultIntrinsics,newQuickJSWASMModuleFromVariant} from 'quickjs-emscripten-core';
import variant from '@jitl/quickjs-singlefile-browser-release-sync';
import {PACKAGE_LIMIT,verifyPackage} from './plugin-package.js';
import {limits,requirePlugin,exact,checkAction,checkStep,checkOutput,byteCount,bindings} from './plugin-protocol.js';
import {compileGuest,invokeGuest} from './plugin-abi.js';

// This closure lives entirely in QuickJS. It captures the language primitives
// before loading the entry. Only detached, dense data crosses the bridge.
// Never stringify guest objects directly or run accessors / toJSON hooks.
const driver=String.raw`(function(encoded,max,config,bridge){
 "use strict";
 const input=JSON.parse(encoded),stringify=JSON.stringify,parse=JSON.parse,proto=Object.prototype;
 const getPrototype=Object.getPrototypeOf,descriptor=Object.getOwnPropertyDescriptor;
 const keys=Reflect.ownKeys,own=Object.hasOwn,create=Object.create,setPrototype=Object.setPrototypeOf;
 const isArray=Array.isArray,arrayProto=Array.prototype,finite=Number.isFinite;
 const {names,limit,cuts,report}=parse(config);
 let busy=false,failed=false;
 function copy(value,depth){
  if(finite(value)||value==="mm"||value==="cuts"||report&&value==="setup-report")return value;
  if(depth>4||!value||typeof value!=="object")throw 0;
  const array=isArray(value),fields=keys(value);
  if(getPrototype(value)!==(array?arrayProto:proto))throw 0;
  if(array?(value.length>limit||fields.length!==value.length+1):fields.length>3)throw 0;
  const target=array?setPrototype([],null):create(null);
  for(let i=0;i<(array?value.length:fields.length);i++){
   const key=array?i:fields[i],d=descriptor(value,key);
   if(!d||!d.enumerable||!own(d,"value")||(!array&&
    key!=="points"&&key!=="unit"&&key!=="values"&&key!=="kind"&&key!=="paths"&&
    !(report&&(key==="sections"||key==="tools"))))throw 0;
   target[key]=copy(d.value,depth+1);
  }
  return target;
 }
 const wasm=Object.freeze({
  hasFunction(name){
   for(let i=0;i<names.length;i++)if(name===names[i])return true;
   return false;
  },
  call(name,value){
   if(failed||busy){failed=true;throw 0;}
   busy=true;
   try{
    if(typeof name!=="string"||name.length>81)throw 0;
    const data=stringify(copy(value,0));
    if(data.length>limit)throw 0;
    return parse(bridge(stringify(name),data));
   }catch{failed=true;throw 0;}
   finally{busy=false;}
  }
 });
 Object.defineProperty(globalThis,"wasm",{value:wasm});
 delete globalThis.Date;
 delete globalThis.Proxy;
 delete globalThis.SharedArrayBuffer;
 delete globalThis.Atomics;
 delete Math.random;
 return function(){
  const out=run(input);
  if(failed)return "";
  if(cuts||report){
   try{
    const data=stringify(copy(out,0));
    return data.length>limit?"!":"c"+data;
   }catch{return "";}
  }
  if(!out||typeof out!=="object"||getPrototype(out)!==proto||keys(out).length!==2)return "";
  const kind=descriptor(out,"kind");
  if(!kind||!kind.enumerable||!own(kind,"value"))return "";
  const message=kind.value==="message";
  if(!message&&kind.value!=="pause")return "";
  const prop=descriptor(out,message?"text":"state");
  if(!prop||!prop.enumerable||!own(prop,"value")||typeof prop.value!=="string")return "";
  if(prop.value.length>max)return "!";
  return (message?"m":"p")+stringify(prop.value);
 };
})`;

function execute(engine,source,step,computeMs,start,entry,maxPoints,names,invoke){
 const rt=engine.newRuntime();
 let vm,interrupted=false,failure;
 const expired=()=>interrupted||=performance.now()-start>=computeMs;
 function unwrap(result){
  if(result.error){
   result.error.dispose();
   throw failure??Error(expired()?'timeout':'guest');
  }
  return result.value;
 }
 try{
  rt.setMemoryLimit(limits.stepHeap);
  rt.setMaxStackSize(limits.stackBytes);
  rt.setInterruptHandler(expired);
  vm=rt.newContext({intrinsics:{...DefaultIntrinsics,Date:false}});
  const evaluate=(code,name)=>unwrap(vm.evalCode(code,name,{type:'global',strict:true}));
  const boot=evaluate(driver,'driver.js'),input=vm.newString(JSON.stringify(step)),max=vm.newNumber(limits.textBytes);
   const config=vm.newString(JSON.stringify({names,limit:limits.transferBytes,
    cuts:entry.output==='cuts',report:entry.output==='setup-report'}));
  const bridge=vm.newFunction('batch',(name,data)=>{
   try{
    if(failure)throw failure;
    requirePlugin(!expired(),'timeout');
    const key=JSON.parse(vm.getString(name)),payload=vm.getString(data);
    requirePlugin(payload.length<=limits.transferBytes,'limit');
    const output=invoke(key,JSON.parse(payload));
    return vm.newString(JSON.stringify(output));
   }catch(error){
    failure=error;
    return vm.undefined;
   }
  });
  let call;
  try{call=unwrap(vm.callFunction(boot,vm.undefined,input,max,config,bridge));}
  finally{boot.dispose();input.dispose();max.dispose();config.dispose();bridge.dispose();}
  try{
   evaluate(source,'action.js').dispose();
   const output=unwrap(vm.callFunction(call,vm.undefined));
   try{
    if(failure)throw failure;
    requirePlugin(!rt.hasPendingJob()&&vm.typeof(output)==='string');
    const wire=vm.getString(output);
    requirePlugin(wire!=='!','limit');
    requirePlugin(['m','p','c'].includes(wire[0]));
    const value=JSON.parse(wire.slice(1));
    return checkOutput(wire[0]==='c'?value:wire[0]==='m'?{kind:'message',text:value}:{kind:'pause',state:value},entry,maxPoints);
   }finally{output.dispose();}
  }finally{call.dispose();}
 }finally{try{vm?.dispose();}finally{rt.dispose();}}
}

async function run(packet){
 exact(packet,['version','nonce','raw','identity','edition','action','step','computeMs','budget','fallback']);
 const {version,nonce,raw,identity,edition,action,step,computeMs,budget,fallback}=packet;
 requirePlugin(version===1&&typeof nonce==='string'&&/^[a-f0-9]{32}$/.test(nonce));
 requirePlugin(typeof raw==='string'&&raw.length<=PACKAGE_LIMIT&&['desktop','web'].includes(edition));
 requirePlugin(Number.isSafeInteger(computeMs)&&computeMs>0&&computeMs<=limits.computeMs);
 exact(budget,['transfer','output','pages','calls']);
 for(const [key,max] of Object.entries({transfer:limits.transferBytes,output:limits.outputBytes,pages:limits.wasmPages,calls:limits.wasmCalls})){
  requirePlugin(Number.isSafeInteger(budget[key])&&budget[key]>=0&&budget[key]<=max,'limit');
 }
 requirePlugin(typeof fallback==='boolean');
 checkStep(step);
 requirePlugin(byteCount(step)<=limits.transferBytes,'limit');
 // The host pins the installed release. Recheck the package inside this
 // worker, then select the signed entry by action ID, never by host URL.
 const verified=await verifyPackage(raw,edition);
 requirePlugin(verified.identity===identity&&!verified.unavailable.includes(action),'denied');
 const entry=verified.manifest.actions.find(item=>item.id===action);
 const {contributions,files}=verified.manifest;
 const maxPoints=checkAction(entry,step.input,contributions),inventory=JSON.parse(raw).files;
 function read(path){
  const index=files.findIndex(item=>item.path===path);
  requirePlugin(files[index].size<=limits.sourceBytes,'limit');
  const binary=atob(inventory[index].data);
  const bytes=new Uint8Array(binary.length);
  for(let i=0;i<bytes.length;i++)bytes[i]=binary.charCodeAt(i);
  return bytes;
 }
 const js=entry.entry.endsWith('.js');
 let engine;
 if(js){
  try{engine=await newQuickJSWASMModuleFromVariant(variant);}
  catch{throw Error('unavailable');}
 }
 const allowed=bindings(entry,contributions),compiled=new Map();
 const control=(event,fields)=>self.postMessage({version:1,nonce,event,...fields});
 if(allowed.size)control('ready');
 const start=performance.now();
 for(const {mod,required} of allowed.values()){
  requirePlugin(!fallback||!required,'denied');
  if(!compiled.has(mod.id))compiled.set(mod.id,compileGuest(read(mod.path),mod));
 }
 function invoke(key,input){
  requirePlugin(!fallback&&allowed.has(key),'denied');
  requirePlugin(budget.calls>0,'limit');
  budget.calls--;
  const {mod,fn}=allowed.get(key),module=compiled.get(mod.id);
  const record={inputBytes:0,outputBytes:0};
  control('enter',{key,pages:module.pages});
  const value=invokeGuest(module,fn,input,budget,maxPoints,record);
  control('leave',record);
  return value;
 }
 const result=js?execute(engine,new TextDecoder('utf-8',{fatal:true}).decode(read(entry.entry)),
  step,computeMs,start,entry,maxPoints,fallback?[]:[...allowed.keys()],invoke)
  :invoke(allowed.keys().next().value,step.input);
 const elapsed=Math.max(1,Math.ceil(performance.now()-start));
 requirePlugin(elapsed<=computeMs,'timeout');
 return {result,elapsed};
}

if(typeof DedicatedWorkerGlobalScope==='function'&&self instanceof DedicatedWorkerGlobalScope)self.onmessage=async event=>{
 if(event.origin&&event.origin!==self.location?.origin)return;
 if(event.source!=null||event.isTrusted===false||self.document||!event.data||typeof event.data!=='object'||Array.isArray(event.data))return;
 const {data}=event;
 self.onmessage=null;
 const nonce=typeof data?.nonce==='string'&&data.nonce.length===32?data.nonce:null;
 try{self.postMessage({version:1,nonce,...await run(data)});}
 catch(error){
  const code=['timeout','limit','invalid','denied','unavailable'].includes(error?.message)?error.message:'guest';
  self.postMessage({version:1,nonce,error:code});
 }
};
