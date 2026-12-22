import {loadCpsVM,runCpsVM} from '../postprocessors/cps-vm.js';

// Bundled with the local, single-file WASM variant. One job per worker.
self.onmessage=async ({data})=>{
 try{
  await loadCpsVM();
  self.postMessage({result:runCpsVM(data)});
 }catch(error){self.postMessage({error:String(error?.message??error).slice(0,400)});}
};
