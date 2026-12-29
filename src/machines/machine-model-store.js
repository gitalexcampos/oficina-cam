// @ts-check
// Binary data is kept out of the machine settings JSON and every project snapshot.
const storeName='machines';
function openModels(){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('oficina-cam.machine-models',1);
  req.onupgradeneeded=()=>req.result.createObjectStore(storeName);
  req.onerror=()=>reject(req.error);
  req.onblocked=()=>reject(Error('storage'));
  req.onsuccess=()=>resolve(req.result);
 });
}
async function transaction(edit,run){
 let db;
 try{
  db=await openModels();
  return await new Promise((resolve,reject)=>{
   const tx=db.transaction(storeName,edit?'readwrite':'readonly');
   let result;
   tx.onabort=()=>reject(tx.error);
   tx.oncomplete=()=>resolve(result);
   run(tx.objectStore(storeName),v=>{result=v;},error=>{reject(error);tx.abort();});
  });
 }catch(error){
  throw Error(error instanceof DOMException&&error.name==='QuotaExceededError'?'quota':'storage');
 }finally{
  db?.close();
 }
}
// The stock tab only needs to know if the machine has a drawing. Don't clone the GLB until expanded.
export function hasLocalModel(id){
 if(!id)return Promise.resolve(false);
 return transaction(false,(store,done)=>{
  const req=store.count(id);
  req.onsuccess=()=>done(req.result>0);
 });
}
export function readLocalModel(id){
 if(!id)return Promise.resolve(null);
 return transaction(false,(store,done)=>{
  const req=store.get(id);
  req.onsuccess=()=>done(req.result??null);
 });
}
export async function writeLocalModel(id,record,previous,revision=crypto.randomUUID()){
 if(!id)throw Error('saveFirst');
 const ok=await transaction(true,(store,done,abort)=>{
  const q=store.get(id);
  q.onsuccess=()=>{
   if(previous!==undefined&&previous!==(q.result?.revision??null))return;
   try{
    if(record)store.put({...record,revision},id);
    else store.delete(id);
    done(true);
   }catch(error){abort(error);}
  };
 });
 if(!ok)throw Error('conflict');
}
export async function pruneLocalModels(previous,current){
 const removed=previous.filter(id=>!current.some(machine=>machine.id===id));
 if(!removed.length||!globalThis.indexedDB)return;
 await transaction(true,store=>{
  for(const id of removed) store.delete(id);
 });
}
