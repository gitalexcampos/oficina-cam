import {newQuickJSWASMModuleFromVariant} from 'quickjs-emscripten-core';
import variant from '@jitl/quickjs-singlefile-browser-release-sync';
import {installCpsApi} from './cps-api.js';

// No host callbacks, module loader, filesystem or capability handles are
// exposed. Only primitive strings cross the WebAssembly boundary. A browser
// also kills the entire disposable worker if the guest fails to yield.
let engine;
export async function loadCpsVM(){
 const module=await newQuickJSWASMModuleFromVariant(variant);
 engine=module;
}
export function runCpsVM({source,config,inspect,diagnostics}){
 if(!engine)throw Error('CPS · runtime unavailable');
 const rt=engine.newRuntime();
 rt.setMemoryLimit(96*1024*1024);
 rt.setMaxStackSize(384*1024);
 const deadline=performance.now()+(inspect?600:4000);
 let interrupted=false;
 rt.setInterruptHandler(()=>interrupted||=performance.now()>deadline);
 const vm=rt.newContext();
 const unwrap=result=>{
  if(!result.error)return result.value;
  let message='script failed';
  try{
   if(!interrupted)message=vm.getString(result.error).slice(0,300).replace(/[\x00-\x1f]/g,' ');
  }finally{result.error.dispose();}
  throw Error('CPS · '+(interrupted?'execution time limit':message));
 };
 // Install the driver before the untrusted file. Its lexical bindings and
 // output accumulator do not become host objects or shared mutable state.
 // Check before vm.getString(): the native UTF-8 bridge stops at NUL.
 // Capture the intrinsic before the post can replace String.prototype.
 const init='(function(input){const api=('+installCpsApi.toString()+')(JSON.parse(input));'+
  'const stringify=JSON.stringify,includes=Function.call.bind(String.prototype.includes);'+
  'globalThis.Date=undefined;Math.random=undefined;'+
  'return '+(inspect?'()=>stringify(api.inspect())':
   'notes=>{if(notes===true)return stringify(api.runtimeWarnings);'+
   'const nc=api.run();if(typeof nc!=="string"||includes(nc,"\\0"))throw "invalid output";return nc;}')+';})';
 const evaluate=(code,file)=>unwrap(vm.evalCode(code,file,{type:'global',strict:false}));
 try{
  const bootstrap=evaluate(init,'oficina-cps-api.js');
  const input=vm.newString(JSON.stringify(config));
  let invoke;
  try{invoke=unwrap(vm.callFunction(bootstrap,vm.undefined,input));}
  finally{input.dispose();bootstrap.dispose();}
  try{
   evaluate(source.replace(/^\ufeff/,''),'import.cps').dispose();
   const result=unwrap(vm.callFunction(invoke,vm.undefined));
   try{
    if(rt.hasPendingJob()||vm.typeof(result)!=='string')throw Error('CPS · asynchronous or invalid output');
    const text=vm.getString(result);
    if(text.length>(inspect?262144:8388608))throw Error('CPS · output limit');
    if(inspect)return JSON.parse(text);
    if(diagnostics!==true)return text;
    // Only the bounded list of strings crosses as JSON. The NC bytes above
    // never enter a JSON wrapper or any guest serialization callback.
    const notices=unwrap(vm.callFunction(invoke,vm.undefined,vm.true));
    try{
     const warnings=JSON.parse(vm.getString(notices));
     if(!Array.isArray(warnings)||warnings.length>16||warnings.some(w=>typeof w!=='string'||w.length>200))
      throw Error('CPS · invalid diagnostics');
     return {text,warnings};
    }finally{notices.dispose();}
   }finally{result.dispose();}
  }finally{invoke.dispose();}
 }finally{vm.dispose();rt.dispose();}
}
