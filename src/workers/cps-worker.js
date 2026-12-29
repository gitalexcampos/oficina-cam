import {loadCpsVM,runCpsVM} from '../postprocessors/cps-vm.js';

// Bundled with the local, single-file WASM variant. One job per worker.
self.onmessage=async event=>{
 if(event.origin&&event.origin!==self.location?.origin)return;
 if(event.source!=null||event.isTrusted===false||self.document||!event.data||typeof event.data!=='object'||Array.isArray(event.data))return;
 const {data}=event;
 try{
  await loadCpsVM();
  self.postMessage({result:runCpsVM(data)});
 }catch(error){self.postMessage({error:String(error?.message??error).slice(0,400)});}
};
