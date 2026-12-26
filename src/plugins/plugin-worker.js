import {DefaultIntrinsics,newQuickJSWASMModuleFromVariant} from 'quickjs-emscripten-core';
import variant from '@jitl/quickjs-singlefile-browser-release-sync';
import {PACKAGE_LIMIT,verifyPackage} from './plugin-package.js';
import {limits,requirePlugin,exact,checkAction,checkStep,checkOutput,byteCount} from './plugin-protocol.js';

// This closure lives entirely in QuickJS. It captures the language primitives
// before loading the entry and serializes only one bounded primitive. Never
// stringify a guest object, coerce a thrown value, or invoke a guest getter.
const driver=String.raw`(function(encoded,max){
 "use strict";
 const input=JSON.parse(encoded),stringify=JSON.stringify,proto=Object.prototype;
 const getPrototype=Object.getPrototypeOf,descriptor=Object.getOwnPropertyDescriptor;
 const keys=Reflect.ownKeys,own=Object.hasOwn;
 delete globalThis.Date;
 delete globalThis.Proxy;
 delete globalThis.SharedArrayBuffer;
 delete globalThis.Atomics;
 delete Math.random;
 return function(){
  const out=run(input);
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

function execute(engine,source,step,computeMs){
 const start=performance.now(),rt=engine.newRuntime();
 let vm,interrupted=false;
 const expired=()=>interrupted||=performance.now()-start>=computeMs;
 function unwrap(result){
  if(result.error){
   result.error.dispose();
   throw Error(expired()?'timeout':'guest');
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
  let call;
  try{call=unwrap(vm.callFunction(boot,vm.undefined,input,max));}
  finally{boot.dispose();input.dispose();max.dispose();}
  try{
   evaluate(source,'action.js').dispose();
   const output=unwrap(vm.callFunction(call,vm.undefined));
   try{
    requirePlugin(!rt.hasPendingJob()&&vm.typeof(output)==='string');
    const wire=vm.getString(output);
    requirePlugin(wire!=='!','limit');
    requirePlugin(wire[0]==='m'||wire[0]==='p');
    const value=JSON.parse(wire.slice(1));
    const result=checkOutput(wire[0]==='m'?{kind:'message',text:value}:{kind:'pause',state:value});
    const elapsed=Math.max(1,Math.ceil(performance.now()-start));
    requirePlugin(!expired()&&elapsed<=computeMs,'timeout');
    return {result,elapsed};
   }finally{output.dispose();}
  }finally{call.dispose();}
 }finally{try{vm?.dispose();}finally{rt.dispose();}}
}

async function run(packet){
 exact(packet,['version','nonce','raw','identity','edition','action','step','computeMs']);
 const {version,nonce,raw,identity,edition,action,step,computeMs}=packet;
 requirePlugin(version===1&&typeof nonce==='string'&&/^[a-f0-9]{32}$/.test(nonce));
 requirePlugin(typeof raw==='string'&&raw.length<=PACKAGE_LIMIT&&['desktop','web'].includes(edition));
 requirePlugin(Number.isSafeInteger(computeMs)&&computeMs>0&&computeMs<=limits.computeMs);
 checkStep(step);
 requirePlugin(byteCount(step)<=limits.transferBytes,'limit');
 // The host pins the installed release. Recheck the package inside this
 // worker, then select the signed entry by action ID, never by host URL.
 const verified=await verifyPackage(raw,edition);
 requirePlugin(verified.identity===identity&&!verified.unavailable.includes(action),'denied');
 const entry=verified.manifest.actions.find(item=>item.id===action);
 checkAction(entry,step.input);
 const index=verified.manifest.files.findIndex(item=>item.path===entry.entry);
 requirePlugin(verified.manifest.files[index].size<=limits.sourceBytes,'limit');
 const binary=atob(JSON.parse(raw).files[index].data);
 const bytes=new Uint8Array(binary.length);
 for(let i=0;i<bytes.length;i++)bytes[i]=binary.charCodeAt(i);
 const source=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
 let engine;
 try{engine=await newQuickJSWASMModuleFromVariant(variant);}
 catch{throw Error('unavailable');}
 return execute(engine,source,step,computeMs);
}

if(typeof DedicatedWorkerGlobalScope==='function'&&self instanceof DedicatedWorkerGlobalScope)self.onmessage=async({data})=>{
 self.onmessage=null;
 const nonce=typeof data?.nonce==='string'&&data.nonce.length===32?data.nonce:null;
 try{self.postMessage({version:1,nonce,...await run(data)});}
 catch(error){
  const code=['timeout','limit','invalid','denied','unavailable'].includes(error?.message)?error.message:'guest';
  self.postMessage({version:1,nonce,error:code});
 }
};
