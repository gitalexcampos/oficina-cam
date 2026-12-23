import {camBase64} from './cam-bytes.js';

// Compile on first use per worker. Only immutable code is shared: each
// calculation gets its own instance, including during hybrid validation.
let compiled;
// Keep the original Node override for existing parity checks and benchmarks.
export function camCoreDisabled(){
 return typeof process!=='undefined'&&(process.env?.OFICINA_CAM_CORE_JS==='1'||process.env?.OFICINA_ROUGHING_JS==='1');
}
export function camKernel(){
 if(camCoreDisabled())return null;
 if(compiled===null)return null;
 try{
  if(!compiled){
   // Decode straight into a typed buffer, without a temporary JS array
   // of one number per byte on the first simulation or machining job.
   const binary=atob(camBase64),bytes=new Uint8Array(binary.length);
   for(let i=0;i<bytes.length;i++)bytes[i]=binary.charCodeAt(i);
   compiled=new WebAssembly.Module(bytes);
  }
  const kernel=new WebAssembly.Instance(compiled).exports;
  if(kernel.kernel_version?.()===1&&typeof kernel.stock_init==='function')return kernel;
 }catch{
  // Missing Wasm support, a restricted CSP or an unusable local payload.
 }
 // Only initialization can fall back. Errors during cutting must propagate.
 compiled=null;
 return null;
}
