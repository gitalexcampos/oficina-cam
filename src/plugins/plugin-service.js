import {pluginStore} from './plugin-store.js';
import {pluginCatalog} from './plugin-catalog.js';
function verifyInWorker(raw,edition){
 return new Promise((resolve,reject)=>{
  const worker=new Worker('./plugin-verifier-worker.js',{type:'module'});
  const timer=setTimeout(()=>finish(null,'timeout'),15000);
  function finish(value,error){
   clearTimeout(timer);worker.terminate();
   if(error)reject(Error(error));else resolve(value);
  }
  worker.onmessage=({data})=>finish(data.verified,data.failure);
  worker.onmessageerror=worker.onerror=event=>{event?.preventDefault();finish(null,'verifier');};
  try{worker.postMessage({raw,edition});}
  catch{finish(null,'verifier');}
 });
}

let service,context;
export function installedPlugins(){
 return service??=Object.freeze(pluginCatalog(pluginStore(window),verifyInWorker));
}
// Settings loads on demand. Keep the read-only project port local to the host.
export function bindPluginContext(read){
 if(!context)context=read;
}
export function currentPluginContext(){
 return context?.();
}
