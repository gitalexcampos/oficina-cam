import {roughingBase64} from './roughing-bytes.js';

// Compile on first use per worker. Only immutable code is shared: each
// candidate/level needs its own stock, including during hybrid validation.
let compiled;
export function roughingKernel(){
 if(typeof process!=='undefined'&&process.env?.OFICINA_ROUGHING_JS==='1')return null;
 if(compiled===null)return null;
 try{
  if(!compiled){
   const bytes=Uint8Array.from(atob(roughingBase64),c=>c.charCodeAt(0));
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
