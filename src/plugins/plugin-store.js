// One record includes the active and rollback envelopes, trust pins and
// downgrade floor. A commit never depends on a second container or transaction.
import {check} from './plugin-package.js';

const database='oficina-cam.plugins.v1';
function transaction(idb,expected,next){
 return new Promise((resolve,reject)=>{
  let blocked=false;
  const request=idb.open(database,1);
  request.onupgradeneeded=()=>request.result.createObjectStore('catalog');
  request.onerror=()=>reject(request.error);
  request.onblocked=()=>{blocked=true;reject(Error('storage'));};
  request.onsuccess=()=>{
   const db=request.result;
   if(blocked){db.close();return;}
   let tx,result,error;
   try{
    tx=db.transaction('catalog',next?'readwrite':'readonly');
    const store=tx.objectStore('catalog'),read=store.get('current');
    function finish(failure){
     tx.oncomplete=tx.onabort=tx.onerror=null;
     if(failure)reject(failure);else resolve(result);
    }
    // Keep the first request error and allow the normal IndexedDB abort.
    // A quota failure may also arrive at commit time with only tx.error.
    tx.onerror=event=>{error??=event.target?.error;};
    tx.oncomplete=()=>finish(error);
    tx.onabort=()=>finish(error||tx.error||Error('storage'));
    read.onsuccess=()=>{
     result=read.result;
     if(!next)return;
     try{
      const token=result===undefined?'':result.token;
      check(token===expected&&next.generation===(result===undefined?0:result.generation)+1,'conflict');
      store.put(next,'current');
     }catch(e){
      error=e;
      // A failing put may already have aborted the transaction. In that
      // case abort() throws InvalidStateError before onabort is delivered.
      try{tx.abort();}catch{finish(error);}
     }
    };
   }catch(e){reject(e);}
   finally{db.close();}
  };
 });
}
function desktopReader(invoke){
 let binary=true;
 const decode=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true});
 return async()=>{
  if(!binary)return invoke('read_plugin_catalog');
  let data;
  try{data=await invoke('read_plugin_catalog_bytes');}
  catch(error){
   // Older shells have only the JSON command. A failed read or invalid
   // response is never a reason to retry through another transport.
   if(error!=='binary-unavailable'&&error!=='Command read_plugin_catalog_bytes not found')throw error;
   binary=false;return invoke('read_plugin_catalog');
  }
  check(data instanceof ArrayBuffer&&data.byteLength<=32*1024*1024,'storage');
  if(!data.byteLength)return null;
  let catalog;
  try{catalog=JSON.parse(decode.decode(data));}catch{throw Error('storage');}
  check(catalog&&typeof catalog==='object'&&!Array.isArray(catalog),'storage');
  return catalog;
 };
}
export function pluginStore(host){
 const invoke=host.__TAURI__?.core?.invoke;
 const loopback=host.location.origin==='http://127.0.0.1:19109';
 if(!invoke)check((host.location.protocol==='https:'||loopback)&&host.isSecureContext&&host.indexedDB,'storage');
 const channel=host.BroadcastChannel?new host.BroadcastChannel(database):null;
 const listeners=new Set();
 function changed(){for(const listener of listeners)listener();}
 function storage(event){if(event.key===database)changed();}
 function close(event){
  if(event.persisted)return;
  if(channel){channel.onmessage=null;channel.close();}
  else host.removeEventListener('storage',storage);
  host.removeEventListener('focus',changed);
  host.removeEventListener('pagehide',close);
  listeners.clear();
 }
 if(channel)channel.onmessage=changed;
 else host.addEventListener('storage',storage);
 // The presentation owner handles visibility/pageshow as one restore.
 host.addEventListener('pagehide',close);
 host.addEventListener('focus',changed);
 return {
  edition:invoke?'desktop':'web',
  appVersion:host.document?.querySelector?.('meta[name="application-version"]')?.content,
  forcedSafe:new URLSearchParams(host.location.search).get('plugins')==='off',
  watch(callback){listeners.add(callback);return ()=>listeners.delete(callback);},
  read:invoke?desktopReader(invoke):()=>transaction(host.indexedDB),
  async commit(expected,next){
   if(invoke)await invoke('commit_plugin_catalog',{expected,next});
   else await transaction(host.indexedDB,expected,next);
   try{
    if(channel)channel.postMessage(next.token);
    else host.localStorage.setItem(database,next.token);
   }catch{} // The reader always rechecks storage before applying any effect.
  }
 };
}
