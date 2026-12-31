import {PACKAGE_LIMIT,check,shape,checkPublisher,checkIdentity,versionParts,compareVersion,verifyPackage} from './plugin-package.js';

import {verifyDirectory,advance,blocked,matchPackage,compatible,fresh,directoryLimit} from './plugin-directory.js';
const hex=value=>typeof value==='string'&&/^[0-9a-f]{64}$/.test(value);
const unique=items=>new Set(items).size===items.length;
const empty=()=>({version:1,generation:0,token:'',safe:false,publishers:[],records:[]});
function token(){return Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');}
function validateCatalog(c){
 const remote=c.version===2;
 shape(c,['version','generation','token','safe','publishers','records',...(remote?['directory']:[])]);
 if(remote)check(typeof c.directory==='string'&&c.directory.length<=directoryLimit,'storage');
 check((remote||c.version===1)&&typeof c.safe==='boolean'&&Number.isSafeInteger(c.generation)&&c.generation>0,'storage');
 check(typeof c.token==='string'&&/^[0-9a-f]{32}$/.test(c.token),'storage');
 for(const list of [c.publishers,c.records])check(Array.isArray(list)&&list.length<=256&&unique(list.map(item=>item.id)),'storage');
 check(unique(c.publishers.map(item=>item.fingerprint)),'storage');
 const publishers=new Map();
 for(const p of c.publishers){
  shape(p,['id','fingerprint','revoked'],remote?['limited']:[]);
  check(!('limited' in p)||p.limited===true,'storage');
  checkPublisher(p.id);
  check(hex(p.fingerprint)&&typeof p.revoked==='boolean','storage');
  publishers.set(p.id,p);
 }
 let total=0,installed=0;
 for(const row of c.records){
  shape(row,['id','publisher','highest','identity','enabled','hidden','current','previous'],remote?['managed']:[]);
  check(!('managed' in row)||row.managed===true,'storage');
  checkIdentity(row.id,row.publisher);versionParts(row.highest);
  check(publishers.has(row.publisher)&&hex(row.identity)&&typeof row.enabled==='boolean','storage');
  check(Array.isArray(row.hidden)&&row.hidden.length<=64&&unique(row.hidden)&&row.hidden.every(id=>typeof id==='string'&&/^[a-z][a-z0-9-]{0,39}$/.test(id)),'storage');
  if(!row.current)check(row.current===null&&!row.enabled&&row.previous===null&&!row.hidden.length,'storage');
  else installed++;
  for(const slot of [row.current,row.previous]){
   if(slot===null)continue;
   shape(slot,['raw','identity'],remote?['receipt']:[]);
   if('receipt' in slot){
    check(typeof slot.receipt==='string'&&slot.receipt.length>0&&slot.receipt.length<=directoryLimit,'storage');
    total+=slot.receipt.length;
   }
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
 const trust=policy(m.publisher,fingerprint)??(publisher&&!publisher.limited?'known':'external');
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
  manifest:active?.manifest,unavailable:active?.unavailable??[],hidden:row.hidden,identity:active?.identity,
  previous:previous?.manifest,damaged:!active||!!row.previous&&!previous
 };
}
export function pluginCatalog(store,verify=verifyPackage,restore=verify,pins=[],manualReview){
 // Store complete signed proofs alongside both slots. On a cold start no network is needed.
 const indexes=new Map();
 async function directory(raw){
  if(!raw)return null;
  if(indexes.has(raw))return indexes.get(raw);
  const result=await verifyDirectory(raw);
  if(indexes.size>=4)indexes.delete(indexes.keys().next().value);
  indexes.set(raw,result);
  return result;
 }
 async function approve(c,v,raw,receipt,acquiring=false){
  const index=await directory(c.directory);
  if(acquiring)check(!blocked(index,v.manifest),'revoked');
  if(!receipt){
   await manualReview?.(raw,v);
   return;
  }
  const proof=await directory(receipt);
  const entry=proof.entries.find(e=>e.manifest.id===v.manifest.id);
  const pinned=policy(v.manifest.publisher,v.fingerprint);
  check(entry,'missing');
  if(entry.kind==='paid')check(!pinned||pinned==='official','publisher');
  else check(entry.kind==='community'?!pinned:pinned==='official','publisher');
  await matchPackage(entry,raw,v);
  if(acquiring){
   check(receipt===c.directory,'conflict');
   fresh(proof);
   check(compatible(entry,edition,store.appVersion),'compatibility');
  }
 }
 async function acquisition(c,v,raw,fromDirectory,row,trust){
  const index=await directory(c.directory);
  const entry=index?.entries.find(e=>e.manifest.id===v.manifest.id);
  const community=entry?.kind==='community';
  const paid=entry?.kind==='paid';
  check(!paid||!fromDirectory,'denied');
  const managed=fromDirectory||community||paid||row?.managed;
  if(managed){
   check(entry,'missing');
   check(globalThis.navigator?.onLine!==false,'offline');
   await approve(c,v,raw,c.directory,true);
   return {receipt:c.directory,trust:community?'community':trust};
  }
  await approve(c,v,raw,null,true);
  return {trust};
 }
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
   if(result!=null){
    validateCatalog(result);
    if(result.version===2)check(await directory(result.directory),'storage');
   }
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
    if(owner.limited)check(slot.receipt,'publisher');
    await approve(c,v,slot.raw,slot.receipt);
    check(v.identity===slot.identity&&v.fingerprint===owner.fingerprint&&v.manifest.id===row.id);
    const diff=compareVersion(v.manifest.version,row.highest);
    check(diff<0||diff===0&&row.identity===v.identity);
    return v;
   }catch{return null;}
  }
  const active=await verifySlot(row.current);
  const index=await directory(c.directory);
  const suspended=active&&blocked(index,active.manifest);
  if(presentation){
   if(!active||suspended)return null;
   const {manifest,unavailable,icons,translations,identity}=active;
   if(!manifest.contributions.ribbon.length&&!manifest.contributions.workbenches.length)return null;
   return {manifest,unavailable,icons,translations,identity,hidden:row.hidden};
  }
  const previous=await verifySlot(row.previous);
  const record=publicRecord(row,active,previous,owner,c.safe||forcedSafe||suspended);
  if(suspended)record.suspended=true;
  if(previous&&blocked(index,previous.manifest))record.previous=null;
  return record;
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
  const index=await directory(c.directory);
  const entries=index?.entries.map(entry=>{
   const conflict=c.publishers.some(p=>(p.id===entry.manifest.publisher)!==(p.fingerprint===entry.fingerprint));
   return {...entry,conflict,compatible:compatible(entry,edition,store.appVersion)};
  });
  const info=index?{directory:{sequence:index.sequence,expires:index.expires,entries}}:{};
  return structuredClone({token:c.token,generation:c.generation,safe:c.safe||forcedSafe,forcedSafe,edition,records,
   publishers:c.publishers,...info});
 }
 async function commit(c){
  const expected=c.token;
  c.generation++;c.token=token();validateCatalog(c);
  await store.commit(expected,c);
  invalidate(c);
  return snapshot(c.token);
 }
 async function refreshDirectory(raw,expected){
  const c=await read(expected);
  const incoming=await directory(raw);
  check(incoming,'signature');
  advance(await directory(c.directory),incoming,raw===c.directory);
  if(c.directory===raw)return snapshot(expected);
  c.version=2;
  c.directory=raw;
  for(const row of c.records){
   if(!row.current||!row.enabled)continue;
   const record=await inspect(c,row);
   if(record.suspended)row.enabled=false;
  }
  return commit(c);
 }
 async function stage(raw,expected,fromDirectory=false){
  const v=await verified(raw),c=await read(expected);
  const existing=canInstall(c,v,policy);
  const {row}=existing;
  const {trust}=await acquisition(c,v,raw,fromDirectory,row,existing.trust);
  const previous=row?.current?(await inspect(c,row)).manifest:null;
  return structuredClone({token:c.token,manifest:v.manifest,unavailable:v.unavailable,previous,
   trust,trusted:trust!=='external'});
 }
 async function install(raw,expected,independentFingerprint,reviewed=false,fromDirectory=false){
  check(typeof expected==='string','conflict');
  const v=await verified(raw),c=await read(expected);
  const existing=canInstall(c,v,policy);
  const {publisher,row}=existing;
  const {manifest:m,identity,fingerprint}=v;
  const {receipt,trust}=await acquisition(c,v,raw,fromDirectory,row,existing.trust);
  if(trust==='external'){
   check(typeof independentFingerprint==='string'&&independentFingerprint.trim().toLowerCase()===fingerprint,'fingerprint');
   if(publisher)delete publisher.limited;
  }
  if(!publisher){
   const owner={id:m.publisher,fingerprint,revoked:false};
   if(trust==='community')owner.limited=true;
   c.publishers.push(owner);
  }
  const record=row??{id:m.id,publisher:m.publisher};
  if(!row)c.records.push(record);
  const old=row?.current?await inspect(c,row):null;
  check(!accessChanges(m,old?.manifest).length||reviewed===true,'access');
  const previous=old?.manifest&&row.current.identity!==identity?row.current:old?.previous&&row.previous.identity!==identity?row.previous:null;
  const current=receipt?{raw,identity,receipt}:{raw,identity};
  if(trust==='community'||receipt&&!fromDirectory)record.managed=true;
  Object.assign(record,{highest:m.version,identity,current,previous,enabled:old?old.enabled:true,
   hidden:old?.hidden.filter(id=>m.actions.some(a=>a.id===id))??[]});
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
     row.current=row.previous;
     row.previous=null;
     row.hidden=[];
    }else{
     check(record.manifest,'file');
     if(command==='enable'){
      check(!record.suspended,'revoked');
      row.enabled=true;
     }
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
   const visible=entry?.connector||['geometry','operation','cuts','setup-report'].includes(entry?.output)||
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
   check(next.directory===c.directory&&active?.current?.receipt===row.current.receipt,'denied');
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
 return {snapshot,presentation,stage,install,change,lease,refreshDirectory,
  watch(callback){views.add(callback);return ()=>views.delete(callback);}};
}
