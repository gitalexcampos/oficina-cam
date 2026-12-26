import {PACKAGE_LIMIT,check,shape,checkPublisher,checkIdentity,versionParts,compareVersion,verifyPackage} from './plugin-package.js';

const hex=value=>typeof value==='string'&&/^[0-9a-f]{64}$/.test(value);
const unique=items=>new Set(items).size===items.length;
const empty=()=>({version:1,generation:0,token:'',safe:false,publishers:[],records:[]});
function token(){return Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');}
function validateCatalog(c){
 shape(c,['version','generation','token','safe','publishers','records']);
 check(c.version===1&&typeof c.safe==='boolean'&&Number.isSafeInteger(c.generation)&&c.generation>0,'storage');
 check(typeof c.token==='string'&&/^[0-9a-f]{32}$/.test(c.token),'storage');
 for(const list of [c.publishers,c.records])check(Array.isArray(list)&&list.length<=256&&unique(list.map(item=>item.id)),'storage');
 check(unique(c.publishers.map(item=>item.fingerprint)),'storage');
 const publishers=new Map();
 for(const p of c.publishers){
  shape(p,['id','fingerprint','revoked']);checkPublisher(p.id);
  check(hex(p.fingerprint)&&typeof p.revoked==='boolean','storage');
  publishers.set(p.id,p);
 }
 let total=0,installed=0;
 for(const row of c.records){
  shape(row,['id','publisher','highest','identity','enabled','hidden','current','previous']);
  checkIdentity(row.id,row.publisher);versionParts(row.highest);
  check(publishers.has(row.publisher)&&hex(row.identity)&&typeof row.enabled==='boolean','storage');
  check(Array.isArray(row.hidden)&&row.hidden.length<=64&&unique(row.hidden)&&row.hidden.every(id=>typeof id==='string'&&/^[a-z][a-z0-9-]{0,39}$/.test(id)),'storage');
  if(!row.current)check(row.current===null&&!row.enabled&&row.previous===null&&!row.hidden.length,'storage');
  else installed++;
  for(const slot of [row.current,row.previous]){
   if(slot===null)continue;
   shape(slot,['raw','identity']);
   check(typeof slot.raw==='string'&&slot.raw.length<=PACKAGE_LIMIT&&hex(slot.identity),'storage');
   total+=slot.raw.length;
  }
 }
 check(total<=24*1024*1024&&installed<=32,'limit');
}
// Only the host supplies policy. Keep a private copy, reserving each ID and
// each signing key even if this machine trusted a different pairing earlier.
function publisherPolicy(pins){
 check(Array.isArray(pins),'publisher');
 const byId=new Map(),byKey=new Map();
 for(const pin of pins){
  shape(pin,['id','fingerprint','source']);
  const {id,fingerprint,source}=pin;
  checkPublisher(id);
  check(hex(fingerprint)&&['official','store','example'].includes(source),'publisher');
  check(!byId.has(id)&&!byKey.has(fingerprint),'publisher');
  const entry={source};
  byId.set(id,entry);byKey.set(fingerprint,entry);
 }
 return (id,fingerprint)=>{
  const entry=byId.get(id);
  check(entry===byKey.get(fingerprint),'publisher');
  return entry?.source;
 };
}
function canInstall(c,verified,policy){
 const {manifest:m,fingerprint,identity}=verified;
 const publisher=c.publishers.find(p=>p.id===m.publisher);
 const owner=c.publishers.find(p=>p.fingerprint===fingerprint);
 check(!publisher?.revoked&&!owner?.revoked,'revoked');
 check(publisher===owner,'publisher');
 const trust=policy(m.publisher,fingerprint)??(publisher?'known':'external');
 const row=c.records.find(r=>r.id===m.id);
 if(row){
  const diff=compareVersion(m.version,row.highest);
  check(diff>0||(diff===0&&row.identity===identity),'downgrade');
 }
 return {publisher,row,trust};
}
// Compare each command separately. Moving an existing scope to a different
// command or changing the remote destination also needs a fresh review.
export function accessChanges(next,previous){
 if(!previous)return [];
 const changes=next.capabilities.filter(cap=>!previous.capabilities.includes(cap));
 for(const action of next.actions){
  const before=previous.actions.find(a=>a.id===action.id);
  for(const field of ['scopes','origins','requires']){
   for(const value of action[field]??[]){
    if(field==='requires'&&(value==='js'||value==='wasm'))continue;
    if(!before?.[field]?.includes(value))changes.push(action.id+' · '+value);
   }
  }
  for(const field of ['purpose','client']){
   const value=action.connector?.[field];
   if(value&&value!==before?.connector?.[field])changes.push(action.id+' · '+field+' · '+value);
  }
 }
 return changes;
}
function publicRecord(row,active,previous,owner,safe){
 return {
  id:row.id,publisher:row.publisher,fingerprint:owner.fingerprint,revoked:owner.revoked,
  enabled:row.enabled,active:!!active&&!safe&&!owner.revoked&&row.enabled,
  manifest:active?.manifest,unavailable:active?.unavailable??[],hidden:row.hidden,
  previous:previous?.manifest,damaged:!active||!!row.previous&&!previous
 };
}
export function pluginCatalog(store,verify=verifyPackage,restore=verify,pins=[]){
 const policy=publisherPolicy(pins);
 const {edition,forcedSafe=false}=store,cache=new Map(),views=new Set();
 let currentToken,controller=new AbortController();
 function invalidate(catalog,source){
  const next=catalog?.token;
  if(next!==undefined&&next===currentToken)return;
  const initialized=currentToken!==undefined;
  currentToken=next;
  const old=controller;controller=new AbortController();old.abort();
  // Do not retain discarded envelopes, including staged and rolled-back
  // versions, beyond the generation that referenced them.
  const retained=new Set();
  for(const row of catalog?.records??[]){
   if(row.current)retained.add(row.current.raw);
   if(row.previous)retained.add(row.previous.raw);
  }
  for(const raw of cache.keys())if(!retained.has(raw))cache.delete(raw);
  // The first observer can be a lease check, a Settings read or a broadcast.
  // Publish once regardless of which one first observed the generation.
  if(initialized)for(const refresh of views)try{refresh(source);}catch{}
 }
 store.watch?.(async()=>{
  try{await read();}catch{} // read() already invalidated every outstanding lease.
 });
 async function verified(raw,validate=verify){
  if(cache.has(raw))return cache.get(raw);
  const epoch=controller,value=await validate(raw,edition);
  if(epoch!==controller)return value;
  // Retain both slots for every installed plugin. Bound memory independently
  // from the item count so repeated staging cannot grow the cache without limit.
  let size=raw.length;
  for(const key of cache.keys())size+=key.length;
  while(cache.size>=68||size>30*1024*1024){
   const first=cache.keys().next().value;
   cache.delete(first);size-=first.length;
  }
  cache.set(raw,value);
  return value;
 }
 async function read(expected,source){
  const epoch=controller;
  let c;
  try{
   const result=await store.read();
   if(result!=null)validateCatalog(result);
   c=result??empty();
  }catch(error){if(epoch===controller)invalidate();throw error;}
  // A delayed read started on another generation cannot invalidate leases
  // already issued on the new one. Never publish its result either.
  check(epoch===controller||c.token===currentToken,'conflict');
  invalidate(c,source);
  check(expected===undefined||expected===c.token,'conflict');
  return c;
 }
 async function inspect(c,row,presentation=false){
  const owner=c.publishers.find(p=>p.id===row.publisher);
  if(presentation&&(!row.enabled||owner.revoked||c.safe||forcedSafe))return null;
  async function verifySlot(slot){
   if(!slot)return null;
   try{
    policy(owner.id,owner.fingerprint);
    const v=await verified(slot.raw,restore);
    check(v.identity===slot.identity&&v.fingerprint===owner.fingerprint&&v.manifest.id===row.id);
    const diff=compareVersion(v.manifest.version,row.highest);
    check(diff<0||diff===0&&row.identity===v.identity);
    return v;
   }catch{return null;}
  }
  const active=await verifySlot(row.current);
  if(presentation){
   if(!active)return null;
   const {manifest,unavailable,icons,translations,identity}=active;
   if(!manifest.contributions.ribbon.length&&!manifest.contributions.workbenches.length)return null;
   return {manifest,unavailable,icons,translations,identity,hidden:row.hidden};
  }
  const previous=await verifySlot(row.previous);
  return publicRecord(row,active,previous,owner,c.safe||forcedSafe);
 }
 // Use only the verified active slot for presentation. Never return guest bytes.
 async function presentation(signal){
  const c=await read(undefined,signal),records=[];
  if(!c.safe&&!forcedSafe)for(const row of c.records){
   check(!signal?.aborted,'stale');
   if(!row.current||!row.enabled)continue;
   const record=await inspect(c,row,true);
   if(record)records.push(record);
  }
  check(!signal?.aborted,'stale');
  if(records.length)await read(c.token);
  check(!signal?.aborted,'stale');
  return structuredClone({token:c.token,generation:c.generation,records});
 }
 async function snapshot(expected){
  const c=await read(expected),records=[];
  for(const row of c.records)if(row.current)records.push(await inspect(c,row));
  if(records.length)await read(c.token);
  return structuredClone({token:c.token,generation:c.generation,safe:c.safe||forcedSafe,forcedSafe,edition,records,publishers:c.publishers});
 }
 async function commit(c){
  const expected=c.token;
  c.generation++;c.token=token();validateCatalog(c);
  await store.commit(expected,c);
  invalidate(c);
  return snapshot(c.token);
 }
 async function stage(raw,expected){
  const v=await verified(raw),c=await read(expected),{trust,row}=canInstall(c,v,policy);
  const previous=row?.current?(await inspect(c,row)).manifest:null;
  return structuredClone({token:c.token,manifest:v.manifest,unavailable:v.unavailable,previous,
   trust,trusted:trust!=='external'});
 }
 async function install(raw,expected,independentFingerprint,reviewed=false){
  check(typeof expected==='string','conflict');
  const v=await verified(raw),c=await read(expected),{publisher,row,trust}=canInstall(c,v,policy);
  const {manifest:m,identity,fingerprint}=v;
  if(!publisher){
   if(trust==='external')check(typeof independentFingerprint==='string'&&independentFingerprint.trim().toLowerCase()===fingerprint,'fingerprint');
   c.publishers.push({id:m.publisher,fingerprint,revoked:false});
  }
  const record=row??{id:m.id,publisher:m.publisher};
  if(!row)c.records.push(record);
  const old=row?.current?await inspect(c,row):null;
  check(!accessChanges(m,old?.manifest).length||reviewed===true,'access');
  const previous=old?.manifest&&row.current.identity!==identity?row.current:old?.previous&&row.previous.identity!==identity?row.previous:null;
  Object.assign(record,{highest:m.version,identity,current:{raw,identity},previous,enabled:old?old.enabled:true,hidden:old?.hidden.filter(id=>m.actions.some(a=>a.id===id))??[]});
  return commit(c);
 }
 async function change(expected,command,id,value){
  check(typeof expected==='string','conflict');
  const c=await read(expected);
  if(command==='safe'){
   check(!forcedSafe&&typeof value==='boolean');c.safe=value;
  }else if(command==='revoke'){
   const p=c.publishers.find(p=>p.id===id);check(p);p.revoked=true;
   for(const row of c.records)if(row.publisher===id)row.enabled=false;
  }else{
   const row=c.records.find(r=>r.id===id);check(row?.current,'missing');
   const record=await inspect(c,row);
   if(command==='remove')Object.assign(row,{current:null,previous:null,enabled:false,hidden:[]});
   else if(command==='disable')row.enabled=false;
   else if(command==='revokeAccess')check(record.active,'denied'); // rotate all outstanding leases, keep installed
   else{
    check(!record.revoked,'revoked');
    if(command==='rollback'){
     check(record.previous,'missing');
     check(!accessChanges(record.previous,record.manifest).length||value===true,'access');
     row.current=row.previous;row.previous=null;row.hidden=[];
    }else{
     check(record.manifest,'file');
     if(command==='enable')row.enabled=true;
     else if(command==='configure'){
      check(Array.isArray(value)&&value.every(key=>record.manifest.actions.some(a=>a.id===key)));
      row.hidden=[...value];
     }else throw Error('manifest');
    }
   }
  }
  return commit(c);
 }
 // A lease pins the exact verified envelope. Neither the caller's view of
 // the manifest nor an action supplied by a package can select other bytes.
 async function lease(expected,id,action){
  check(typeof expected==='string','conflict');
  const c=await read(expected),row=c.records.find(r=>r.id===id);
  check(row?.current,'denied');
  check(!c.publishers.find(p=>p.id===row.publisher).revoked,'denied');
  const signal=controller.signal,record=await inspect(c,row);
  const entry=record.manifest?.actions.find(a=>a.id===action);
  const visible=entry?.connector||['geometry','operation','cuts'].includes(entry?.output)||
   record.manifest?.contributions.operations.some(op=>op.action===action);
  check(record.active&&entry&&!record.unavailable.includes(action)&&(!visible||!record.hidden.includes(action)),'denied');
  const {generation}=c,{raw,identity}=row.current;
  const {wireBytes}=await verified(raw);
  const paths=new Set([entry.entry]);
  for(const mod of record.manifest.contributions.modules){
   if(entry.helpers?.some(h=>h.module===mod.id))paths.add(mod.path);
  }
  const sizes=record.manifest.files.filter(f=>paths.has(f.path)).map(f=>f.size);
  const sourceBytes=sizes.reduce((sum,size)=>sum+size,0),largestSource=Math.max(...sizes);
  async function assertCurrent(){
   const next=await read(expected),active=next.records.find(r=>r.id===id);
   const owner=next.publishers.find(p=>p.id===record.publisher);
   check(!signal.aborted&&next.generation===generation&&!next.safe&&!forcedSafe&&active?.enabled&&
    active.current?.raw===raw&&active.current.identity===identity&&(!visible||!active.hidden.includes(action))&&active.publisher===record.publisher&&
    active.highest===row.highest&&active.identity===row.identity&&!owner?.revoked&&owner?.fingerprint===record.fingerprint,'denied');
  }
  await assertCurrent();
  const {version,contributions}=record.manifest;
  return {signal,generation,assertCurrent,raw,identity,edition,wireBytes,sourceBytes,largestSource,version,
   fingerprint:record.fingerprint,files:structuredClone(record.manifest.files.filter(file=>paths.has(file.path))),
   entry:structuredClone(entry),contributions:structuredClone(contributions)};
 }
 return {snapshot,presentation,stage,install,change,lease,watch(callback){views.add(callback);return ()=>views.delete(callback);}};
}
