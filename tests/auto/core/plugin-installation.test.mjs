import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture,id,publisher} from '../../helpers/plugin-fixture.mjs';
import {verifyPackage,PACKAGE_LIMIT} from '../../../src/plugins/plugin-package.js';
import {pluginCatalog} from '../../../src/plugins/plugin-catalog.js';
import {pluginStore} from '../../../src/plugins/plugin-store.js';

function storage(edition='web'){
 let saved;
 const observers=[];
 return {
  edition,watch(callback){observers.push(callback);},notify(){return Promise.all(observers.map(f=>f()));},
  read(){return structuredClone(saved);},
  commit(expected,next){
   if(expected!==(saved?.token??''))throw Error('conflict');
   if(this.interrupted)throw Error('quota');
   saved=structuredClone(next);
  },
  damage(){saved.records[0].current.raw=saved.records[0].current.raw.replace('Inspection','Injected');},
  clear(){saved=undefined;}
 };
}
test('ECDSA proof binds identity, action policy, inventory and bytes in both editions',async()=>{
 const {pack,pin}=fixture(),raw=pack('3.0.0');
 const changedBytes=raw.replace('"data":"Z','"data":"A');
 const size=value=>Buffer.from(JSON.parse(value).files[0].data,'base64').length;
 assert.equal(size(changedBytes),size(raw));
 const cases=[
  [raw.replace('Inspection','Spoof'),{message:'signature'}],
  [raw.replace('"scopes":[]','"scopes":["storage.private"]'),{message:'compatibility'}],
  [changedBytes,{message:'file'}],
  [raw.replace('"format":','"format":"other","format":'),{message:'format'}],
  [raw.replace('"version":"3.0.0"','"version":"3.0.0","version":"3.0.0"'),{message:'format'}],
  [raw.replace('"signature":"','"signature":"0'),{message:'limit'}],
  [raw+'\n',{message:'format'}],['\ufeff'+raw,SyntaxError]
 ];
 for(const edition of ['desktop','web']){
  assert.equal((await verifyPackage(raw,edition)).fingerprint,pin);
  const store=storage(edition),api=pluginCatalog(store);
  const first=await api.install(pack(),'',pin),before=await api.install(pack('2.0.0'),first.token);
  assert.equal(before.records[0].manifest.version,'2.0.0');
  assert.equal(before.records[0].previous.version,'1.0.0');
  const saved=store.read(),lease=await api.lease(before.token,id,'inspect');
  for(const [changed,reason] of cases){
   assert.notEqual(changed,raw);
   await assert.rejects(verifyPackage(changed,edition),reason);
   await assert.rejects(api.install(changed,before.token),reason);
   assert.deepEqual(store.read(),saved);
   assert.deepEqual(await api.snapshot(),before);
   await lease.assertCurrent();
  }
  assert.equal((await api.install(raw,before.token)).records[0].manifest.version,'3.0.0');
 }
 assert.equal(globalThis.ofpluginInstallExecuted,undefined);
});
test('untrusted package cannot introduce aliases, links, undeclared bytes, schema extensions or incompatible operations',async()=>{
 const {pack}=fixture();
 const manifest=[
  m=>{m.id='native.face';},m=>{m.name='evil\u202etest';},m=>{m.version='1.01.0';},
  m=>{m.dependencies=['host'];},
  m=>{m.capabilities=['rotary.indexed'];},m=>{m.actions[0].version=2;},
  m=>{m.actions[0].scopes=['machine.write'];},m=>{m.actions.push(m.actions[0]);},
  m=>{m.files[0].size=3*1024*1024;},m=>{m.files[0].href='https://example.org';},
  (m,f)=>{m.files.push(m.files[0]);f.push(f[0]);},(m,f)=>{f.push(f[0]);},
  (m,f)=>{f[0].link='file:///root';},
  m=>{m.contributions.workbenches.push({id:'bench',name:'PCB',actions:['unknown']});},
  m=>{m.contributions.ribbon.push({id:'menu',name:'Menu',placement:'menu',target:'native.calculate',priority:0,actions:['inspect']});},
  m=>{m.contributions.operations.push({id:'face',action:'inspect'});},
  m=>{m.contributions.importers.push({id:'reader',action:'inspect',name:'Reader',files:[],maxBytes:32});},
  m=>{m.contributions.modules.push({id:'board',path:'main.js',abi:'helper/1',memoryPages:0,functions:[]});}
 ];
 for(const path of ['../x.js','sub/../main.js','file:///main.js','x:main.js','x%2fmain.js','/main.js','aux.js','Main.js','sub\\main.js','a.dll','bad.svg','a.native.js','a.js\0']){
  manifest.push((m,f)=>{m.files[0].path=m.actions[0].entry=f[0].path=path;});
 }
 // The fixture signs the edited manifest, so each refusal exercises the declared rule.
 const invalid={manifest,
  compatibility:[m=>{m.editions=['desktop'];},m=>{m.sdk.min=2;},m=>{m.actions[0].scopes=['project.read'];}],
  file:[m=>{m.files[0].size++;},m=>{m.files[0].sha256='a'.repeat(64);}],
  limit:[(m,f)=>{f[0].data+='==';}]
 };
 for(const [message,edits] of Object.entries(invalid))for(const edit of edits)
  await assert.rejects(verifyPackage(pack('1.0.0',edit),'web'),{message},String(edit));
 await assert.rejects(verifyPackage('x'.repeat(PACKAGE_LIMIT+1),'web'),/limit/);
});
test('optional actions can be unavailable without rejecting compatible commands',async()=>{
 const {pack}=fixture();
 const raw=pack('1.0.0',m=>{
  m.actions.push({...m.actions[0],id:'remote',optional:true,scopes:['network.https'],origins:['https://example.org']});
  m.contributions.workbenches.push({id:'bench',name:'Inspect',actions:['inspect']});
  m.contributions.ribbon.push({id:'group',placement:'group',target:'bench',name:'Tools',priority:1,actions:['inspect','remote']});
 });
 assert.deepEqual((await verifyPackage(raw,'web')).unavailable,['remote']);
 const store=storage(),api=pluginCatalog(store);
 const {pin,pack:other}=fixture();
 const installed=await api.install(other('1.0.0',m=>{m.actions[0].requires=['rotary.indexed'];m.actions[0].optional=true;}),'',pin);
 await assert.rejects(api.lease(installed.token,id,'inspect'),/denied/);
});
for(const edition of ['web','desktop'])test(edition+' pins independent key, commits one generation, restores and revokes without evaluating code',async()=>{
 const {pack,pin}=fixture(),store=storage(edition),api=pluginCatalog(store);
 const first=pack(),next=pack('2.0.0');
 const staged=await api.stage(first,'');
 assert.equal(staged.trusted,false);
 assert.equal(staged.fingerprint,undefined);
 for(const fingerprint of [undefined,'',fixture().pin])await assert.rejects(api.install(first,'',fingerprint),/fingerprint/);
 assert.equal(store.read(),undefined);
 let view=await api.install(first,'',pin);
 assert.equal(view.generation,1);
 const lease=await api.lease(view.token,id,'inspect');
 await store.notify();
 assert.equal(lease.signal.aborted,false);
 await lease.assertCurrent();
 await assert.rejects(api.stage(fixture().pack('3.0.0'),view.token),/publisher/);
 await assert.rejects(api.stage(pack('1.0.0',m=>{m.name='Repacked';}),view.token),/downgrade/);
 store.interrupted=true;
 await assert.rejects(api.install(next,view.token),/quota/);
 assert.deepEqual(await pluginCatalog(store).snapshot(),view);
 store.interrupted=false;
 const stale=view;
 view=await api.install(next,view.token);
 assert.equal(view.records[0].previous.version,'1.0.0');
 assert.ok(lease.signal.aborted);
 const newJob=await api.lease(view.token,id,'inspect');
 await assert.rejects(lease.assertCurrent());
 await assert.rejects(api.change(stale.token,'remove',id),/conflict/);
 await newJob.assertCurrent();
 assert.equal(newJob.signal.aborted,false);
 view=await api.change(view.token,'configure',id,['inspect']);
 assert.deepEqual(view.records[0].hidden,['inspect']);
 view=await api.change(view.token,'disable',id);
 await assert.rejects(api.lease(view.token,id,'inspect'),/denied/);
 view=await api.change(view.token,'enable',id);
 const job=await api.lease(view.token,id,'inspect');
 view=await pluginCatalog(store).change(view.token,'safe',null,true);
 await store.notify();
 assert.ok(job.signal.aborted);
 assert.equal((await pluginCatalog(store).snapshot()).records[0].active,false);
 view=await api.change(view.token,'safe',null,false);
 view=await api.change(view.token,'rollback',id);
 assert.equal(view.records[0].manifest.version,'1.0.0');
 await assert.rejects(api.stage(first,view.token),/downgrade/);
 view=await api.install(next,view.token);
 const beforeDamage=await api.lease(view.token,id,'inspect');
 store.damage();
 await assert.rejects(beforeDamage.assertCurrent(),/denied/);
 const restored=await pluginCatalog(store).snapshot();
 assert.equal(restored.records[0].active,false);
 assert.equal(restored.records[0].damaged,true);
 view=await api.change(view.token,'rollback',id);
 view=await api.change(view.token,'revoke',publisher);
 await assert.rejects(api.change(view.token,'enable',id),/revoked/);
 view=await api.change(view.token,'remove',id);
 assert.equal(view.records.length,0);
 await assert.rejects(api.install(next,view.token,pin),/revoked/);
 store.clear();
 await assert.rejects(api.install(next,view.token,pin),/conflict/);
 await assert.rejects(api.install(next,''),/fingerprint/);
 assert.equal(globalThis.ofpluginInstallExecuted,undefined);
});
test('an outstanding catalog read cannot revoke a newer lease after a settings change',async()=>{
 const {pack,pin}=fixture(),store=storage(),api=pluginCatalog(store);
 const before=await api.install(pack(),'',pin),saved=store.read();
 const read=store.read,old=Promise.withResolvers();
 store.read=()=>old.promise;
 const pending=api.lease(before.token,id,'inspect');
 store.read=read;
 const next=await api.change(before.token,'configure',id,['inspect']);
 const lease=await api.lease(next.token,id,'inspect');
 old.resolve(saved);
 await assert.rejects(pending,/conflict/);
 await lease.assertCurrent();
 assert.equal(lease.signal.aborted,false);
});
function desktopReader(invoke){
 return pluginStore({__TAURI__:{core:{invoke}},location:{search:''},addEventListener(){},document:{addEventListener(){}}});
}
test('desktop binary catalog retains signed slots and rereads the authoritative generation',async()=>{
 const local=storage('desktop'),{pack,pin}=fixture();
 await pluginCatalog(local).install(pack('1.0.0',m=>{
  m.name='Inspeção';
  m.contributions.ribbon.push({id:'test',name:'Inspect',target:'project.open',placement:'menu',priority:0,actions:['inspect']});
 }),'',pin);
 const row=local.read(),encode=value=>new TextEncoder().encode(JSON.stringify(value)).buffer;
 let reads=0;
 const store=desktopReader(async command=>{
  assert.equal(command,'read_plugin_catalog_bytes');reads++;
  return encode(row);
 });
 const api=pluginCatalog(store);
 const view=await api.presentation();
 assert.equal(reads,2);
 assert.equal(view.records[0].manifest.name,'Inspeção');
 assert.equal((await api.lease(view.token,id,'inspect')).raw,row.records[0].current.raw);
 reads=0;
 const moved=pluginCatalog(desktopReader(async()=>{
  if(++reads===2)row.token='f'.repeat(32);
  return encode(row);
 }));
 await assert.rejects(moved.presentation(),/conflict/);
});
test('binary transport distinguishes absence from corrupt bytes without a JSON fallback',async()=>{
 const bytes=s=>new TextEncoder().encode(s).buffer;
 assert.equal(await desktopReader(async()=>new ArrayBuffer(0)).read(),null);
 for(const bad of [null,{},'{}',new Uint8Array([0xff]).buffer,bytes('null'),bytes('[]'),bytes('{'),
  bytes('\ufeff{}'),new ArrayBuffer(32*1024*1024+1)]){
  const calls=[];
  await assert.rejects(desktopReader(async command=>{calls.push(command);return bad;}).read(),/storage/);
  assert.deepEqual(calls,['read_plugin_catalog_bytes']);
 }
 let calls=0;
 await assert.rejects(desktopReader(async()=>{calls++;throw Error('storage');}).read(),/storage/);
 assert.equal(calls,1);
});
test('older desktop shells and nonbinary bridges use only the legacy JSON command after detection',async()=>{
 for(const reason of ['Command read_plugin_catalog_bytes not found','binary-unavailable']){
  const calls=[];
  const store=desktopReader(async command=>{
   calls.push(command);
   if(command==='read_plugin_catalog_bytes')throw reason;
   return {generation:1};
  });
  assert.deepEqual(await store.read(),{generation:1});
  await store.read();
  assert.deepEqual(calls,['read_plugin_catalog_bytes','read_plugin_catalog','read_plugin_catalog']);
 }
});
test('HTTP and blocked IDB writes fail closed, including a late success callback',async()=>{
 assert.throws(()=>pluginStore({location:{protocol:'http:'}}),/storage/);
 const request={};
 const store=pluginStore({location:{protocol:'https:',search:''},isSecureContext:true,indexedDB:{open(){return request;}},addEventListener(){},document:{addEventListener(){}}});
 const pending=store.commit('',{generation:1});
 request.onblocked();await assert.rejects(pending,/storage/);
 let closed=false;
 request.result={close(){closed=true;},transaction(){assert.fail('late commit');}};
 request.onsuccess();assert.equal(closed,true);
});
for(const mode of ['already aborted','request error','commit error'])test('IndexedDB quota failure preserves the previous generation and original error · '+mode,async()=>{
 const previous={generation:7,token:'old'},next={generation:8,token:'new'};
 const quota=new DOMException('test','QuotaExceededError');
 let saved=previous,notices=0;
 const indexedDB={open(){
  const request={result:{close(){},transaction(){
   const tx={
    objectStore(){return {get(){
     const read={result:saved};
     queueMicrotask(()=>{read.onsuccess();if(!attempted)tx.oncomplete?.();});
     return read;
    },put(value){
     attempted=true;
     if(mode==='already aborted'){tx.abort();throw quota;}
     queueMicrotask(()=>{
      if(mode==='request error'){
       tx.onerror({target:{error:quota}});
       tx.error=new DOMException('aborted','AbortError');
      }else tx.error=quota;
      if(tx.error)tx.onabort?.();
      else{saved=value;tx.oncomplete?.();}
     });
    }};},
    abort(){
     if(aborted)throw new DOMException('inactive','InvalidStateError');
     aborted=true;queueMicrotask(()=>tx.onabort?.());
    }
   };
   let attempted=false,aborted=false;
   return tx;
  }}};
  queueMicrotask(()=>request.onsuccess());return request;
 }};
 const store=pluginStore({location:{protocol:'https:',search:''},isSecureContext:true,indexedDB,
  localStorage:{setItem(){notices++;}},addEventListener(){},document:{addEventListener(){}}});
 await assert.rejects(store.commit(previous.token,next),error=>error===quota);
 assert.equal(await store.read(),previous);
 assert.equal(notices,0);
});
