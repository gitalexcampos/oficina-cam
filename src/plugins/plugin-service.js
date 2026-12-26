import {pluginStore} from './plugin-store.js';
import {pluginCatalog} from './plugin-catalog.js';
import {verifyPackage} from './plugin-package.js';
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

// Never start a worker on a catalog read. Yield before decoding another
// envelope during a long idle restoration, even on a fast crypto backend.
let lastYield=0;
async function restorePackage(raw,edition){
 if(performance.now()-lastYield>8){
  await new Promise(resolve=>setTimeout(resolve,0));
  lastYield=performance.now();
 }
 return verifyPackage(raw,edition);
}
let service,context;
export function installedPlugins(){
 return service??=Object.freeze(pluginCatalog(pluginStore(window),verifyInWorker,restorePackage));
}
// Settings loads on demand. Keep the read-only project port local to the host.
export function bindPluginContext(read){
 if(!context)context=read;
}
export function currentPluginContext(){
 return context?.();
}

// This is the only boot hook. Empty installations do not load any UI or VM.
export function connectPluginUI(ports){
 bindPluginContext(ports.pluginContext);
 const catalog=installedPlugins();
 let host,request=0;
 async function refresh(){
  const ticket=++request;
  try{
   const view=await catalog.presentation();
   if(ticket!==request||!view.records.length&&!host)return;
   if(!host){
    const {pluginUI}=await import('./plugin-ui.js');
    if(ticket!==request)return;
    host=pluginUI(ports);
   }
   host.render(view);
  }catch{if(ticket===request)host?.render({token:null,records:[]});}
 }
 const suspend=()=>{request++;host?.suspend();};
 catalog.watch(()=>{suspend();if(!document.hidden)void refresh();});
 window.addEventListener('pagehide',suspend);
 window.addEventListener('pageshow',refresh);
 document.addEventListener('freeze',suspend);
 document.addEventListener('resume',refresh);
 document.addEventListener('visibilitychange',()=>document.hidden?suspend():refresh());
 void refresh();
 return {current:()=>host?.current(),active:()=>host?.active(),restore:value=>host?.restore(value)};
}
