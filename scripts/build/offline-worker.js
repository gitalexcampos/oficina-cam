// Generated preamble supplies revision and the SHA-256 of each asset in this build.
/* global revision, files, self, caches, fetch, Response, crypto */
const prefix='oficina-web:'+self.registration.scope+':';
const current=prefix+revision;
const local=name=>new URL(name,self.registration.scope).href;
const catalog=new Map(Object.keys(files).map(name=>[local(name),name]));
catalog.set(local('./'),'index.html');

async function checked(name){
 const response=await fetch(local(name),{cache:'no-store',redirect:'error'});
 if(!response.ok)throw Error(name);
 const bytes=await response.clone().arrayBuffer();
 const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
 const hex=Array.from(digest,n=>n.toString(16).padStart(2,'0')).join('');
 if(hex!==files[name])throw Error(name);
 return response;
}

async function notify(name){
 const clients=await self.clients.matchAll({includeUncontrolled:true,type:'window'});
 for(const client of clients)client.postMessage({type:'oficina-missing',name});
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
    await notify(name);
    throw error;
   }
  }
 }catch(error){
  await caches.delete(current);
  throw error;
 }
}

self.addEventListener('install',event=>event.waitUntil(install()));
// No skipWaiting, claim, navigation or forced reload. Old clients finish with their own version.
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
