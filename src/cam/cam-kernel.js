import {camBase64} from './cam-bytes.js';

// Compile on first use per worker. Only immutable code is shared: each
// calculation gets its own instance, including during hybrid validation.
let compiled,measurement;
// Opt in only inside a calculation worker. An instantiated module alone
// is not evidence that an exported computation actually ran.
export function measureCamKernel(enabled=true){
 if(!enabled){measurement=null;return;}
 return measurement={available:null,version:null,calls:0,completed:0,fallback:null};
}
function measuredKernel(kernel){
 const stats=measurement;
 if(!stats)return kernel;
 stats.available=true;stats.version=1;
 const observed={};
 for(const [key,value] of Object.entries(kernel)){
  observed[key]=typeof value!=='function'||key==='kernel_version'?value:(...args)=>{
   stats.calls++;
   const output=value(...args);
   stats.completed++;
   return output;
  };
 }
 return observed;
}
// Keep the original Node override for existing parity checks and benchmarks.
export function camCoreDisabled(){
 return typeof process!=='undefined'&&(process.env?.OFICINA_CAM_CORE_JS==='1'||process.env?.OFICINA_ROUGHING_JS==='1');
}
export function camKernel(){
 if(camCoreDisabled()){if(measurement)measurement.fallback='disabled';return null;}
 if(compiled===null){if(measurement){measurement.available=false;measurement.fallback='unavailable';}return null;}
 try{
  if(!compiled){
   // Decode straight into a typed buffer, without a temporary JS array
   // of one number per byte on the first simulation or machining job.
   const binary=atob(camBase64),bytes=new Uint8Array(binary.length);
   for(let i=0;i<bytes.length;i++)bytes[i]=binary.charCodeAt(i);
   compiled=new WebAssembly.Module(bytes);
  }
  const kernel=new WebAssembly.Instance(compiled).exports;
  if(kernel.kernel_version?.()===1&&typeof kernel.stock_init==='function')return measuredKernel(kernel);
 }catch{
  // Missing Wasm support, a restricted CSP or an unusable local payload.
 }
 // Only initialization can fall back. Errors during cutting must propagate.
 if(measurement){measurement.available=false;measurement.fallback='unavailable';}
 compiled=null;
 return null;
}
