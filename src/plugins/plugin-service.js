import {pluginStore} from './plugin-store.js';
import {pluginCatalog} from './plugin-catalog.js';
import {verifyPackage} from './plugin-package.js';
// Host policy only. Populate at build time with independently reviewed
// {id, fingerprint, source} records. Never read pins from guests or settings.
import {previewPin,reviewedPackage} from './plugin-official.js';
import {paidPin} from './plugin-market-root.js';
const publisherPins=[previewPin,paidPin];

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
 return service??=Object.freeze(pluginCatalog(pluginStore(window),verifyInWorker,restorePackage,publisherPins,reviewedPackage));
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
 return connectPluginView(ports,installedPlugins(),window,()=>import('./plugin-ui.js'));
}

// Only presentation is frame-bound. The catalog's own watcher still checks
// focus and storage changes immediately, including while a page is frozen.
export function connectPluginView(ports,catalog,page,load){
 const doc=page.document;
 let host,frame,pending,disposed=false,suspended=doc.hidden;
 async function refresh(ticket){
  const {signal}=ticket;
  try{
   const view=await catalog.presentation(signal);
   if(signal.aborted||doc.hidden||!view.records.length&&!host)return;
   if(!host){
    const {pluginUI}=await load();
    if(signal.aborted||doc.hidden)return;
    host=pluginUI(ports);
   }
   host.render(view);
  }catch{if(!signal.aborted)host?.suspend();}
  finally{if(pending===ticket)pending=null;}
 }
 function request(){
  if(disposed||suspended||doc.hidden||frame)return;
  const ticket=frame={};
  ticket.id=page.requestAnimationFrame(()=>{
   if(frame!==ticket)return;
   frame=null;
   if(!doc.hidden)void refresh(pending=new AbortController());
  });
 }
 function invalidate(){
  pending?.abort();pending=null;
  host?.suspend();
 }
 function suspend(){
  if(disposed||suspended)return;
  suspended=true;
  if(frame)page.cancelAnimationFrame(frame.id);
  frame=null;invalidate();
 }
 function resume(){
  if(disposed||doc.hidden||!suspended)return;
  suspended=false;request();
 }
 function visibility(){if(doc.hidden)suspend();else resume();}
 function hide(event){if(event.persisted)suspend();else dispose();}
 const unwatch=catalog.watch(source=>{
  // A restore can itself discover a changed catalog. That same fresh
  // presentation will still recheck its token before it is published.
  if(disposed||suspended||source&&source===pending?.signal)return;
  invalidate();request();
 });
 function dispose(){
  if(disposed)return;
  suspend();disposed=true;unwatch();
  page.removeEventListener('pagehide',hide);
  page.removeEventListener('pageshow',resume);
  doc.removeEventListener('freeze',suspend);
  doc.removeEventListener('resume',resume);
  doc.removeEventListener('visibilitychange',visibility);
  host=null;
 }
 page.addEventListener('pagehide',hide);
 page.addEventListener('pageshow',resume);
 doc.addEventListener('freeze',suspend);
 doc.addEventListener('resume',resume);
 doc.addEventListener('visibilitychange',visibility);
 request();
 return {review:op=>host?.review(op),current:()=>host?.current(),active:()=>host?.active(),restore:value=>host?.restore(value),dispose};
}
