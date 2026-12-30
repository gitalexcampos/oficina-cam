// Generated preamble supplies revision and the SHA-256 of each asset in this build.
/* global revision, buildVersion, files, self, caches, fetch, Response, crypto */
const prefix='oficina-web:'+self.registration.scope+':';
const current=prefix+revision;
const local=name=>new URL(name,self.registration.scope).href;
const catalog=new Map(Object.keys(files).map(name=>[local(name),name]));
catalog.set(local('./'),'index.html');

async function checked(name){
 const response=await fetch(local(name),{cache:'no-store',redirect:'error'});
 if(!response.ok)throw Error(name);
 await verify(name,response.clone());
 return response;
}

async function verify(name,response){
 const bytes=await response.arrayBuffer();
 const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
 const hex=Array.from(digest,n=>n.toString(16).padStart(2,'0')).join('');
 if(hex!==files[name])throw Error(name);
}

async function notify(name,installing=false){
 const clients=await self.clients.matchAll({includeUncontrolled:true,type:'window'});
 for(const client of clients)if(appWindow(client))client.postMessage({type:'oficina-missing',name,installing});
}

async function install(){
 const cache=await caches.open(current);
 const names=Object.keys(files);
 // Keep peak memory bounded on tablets. A failed install never replaces the active worker.
 try{
  for(const name of names){
   try{
    await cache.put(local(name),await checked(name));
   }catch(error){
    await notify(name,true);
    throw error;
   }
  }
 }catch(error){
  await caches.delete(current);
  throw error;
 }
}

self.addEventListener('install',event=>event.waitUntil(install()));
// Only an explicit request from the sole open app can switch an installed revision.
// Recheck the staged cache (storage may have been evicted) before releasing the old worker.
function appWindow(client){
 if(client?.type!=='window')return false;
 const url=new URL(client.url);
 url.search='';
 url.hash='';
 return catalog.get(url.href)==='index.html';
}

// A page that timed out, closed or became busy during cache validation cannot commit.
function confirmPage(port){
 return new Promise(resolve=>{
  const timer=setTimeout(()=>resolve(0),5000);
  port.onmessage=event=>{
   clearTimeout(timer);
   resolve(event.data?.confirmUntil||0);
  };
  port.postMessage({state:'verified'});
 });
}

async function activateUpdate(source,port){
 try{
  const cache=await caches.open(current);
  for(const name of Object.keys(files)){
   const response=await cache.match(local(name));
   try{
    if(!response?.ok)throw Error(name);
    await verify(name,response);
   }catch{
    // A retry can mend an evicted entry, but only with bytes from this exact revision.
    try{
     await cache.put(local(name),await checked(name));
    }catch{
     port.postMessage({state:'missing',name});
     return;
    }
   }
  }
  const deadline=await confirmPage(port);
  const windows=await self.clients.matchAll({includeUncontrolled:true,type:'window'});
  const apps=windows.filter(appWindow);
  if(apps.length!==1||apps[0].id!==source.id){
   port.postMessage({state:'windows'});
   return;
  }
  if(!Number.isFinite(deadline)||Date.now()>=deadline){
   port.postMessage({state:'cancelled'});
   return;
  }
  if(!self.registration.waiting)throw Error('obsolete');
  await self.skipWaiting();
  port.postMessage({state:'accepted'});
 }catch{
  port.postMessage({state:'failed'});
 }
}

self.addEventListener('message',event=>{
 if(event.origin!==self.location.origin)return;
 const port=event.ports?.[0];
 if(!port||!appWindow(event.source))return;
 if(event.data?.type==='oficina-version'){
  port.postMessage({revision,version:buildVersion});
 }else if(event.data?.type==='oficina-apply'&&event.data.revision===revision&&self.registration.waiting){
  event.waitUntil(activateUpdate(event.source,port));
 }
});

self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==current)await caches.delete(key);
})()));

async function retrieve(name){
 const cache=await caches.open(current);
 const match=await cache.match(local(name));
 if(match)return match;
 try{
  const response=await checked(name);
  try{await cache.put(local(name),response.clone());}catch{await notify(name);}
  return response;
 }catch{
  await notify(name);
  return new Response('Oficina CAM · Offline · '+name,{status:503,headers:{'Content-Type':'text/plain;charset=utf-8'}});
 }
}

self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET')return;
 const url=new URL(event.request.url);
 url.search='';
 url.hash='';
 const name=catalog.get(url.href);
 if(name)event.respondWith(retrieve(name));
});
