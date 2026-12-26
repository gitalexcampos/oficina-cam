import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture,id,publisher} from '../../helpers/plugin-fixture.mjs';
import {pluginCatalog} from '../../../src/plugins/plugin-catalog.js';
import {publisherProof} from '../../../src/plugins/plugin-settings.js';
import {pluginText} from '../../../src/plugins/plugin-labels.js';
import {createPublicKey} from 'node:crypto';

function storage(edition){
 let saved;
 return {
  edition,read:()=>structuredClone(saved),
  commit(expected,next){
   assert.equal(expected,saved?.token??'');
   saved=structuredClone(next);
  }
 };
}
const host=(store,pins)=>pluginCatalog(store,undefined,undefined,pins);
const policy=(key,source='official',id=publisher)=>({id,fingerprint:key.pin,source});
const alias='org.another';
test('independent publisher files accept only one complete fingerprint or a P-256 public key',async()=>{
 const author=fixture(),raw=author.pack();
 const publicKey=Buffer.from(JSON.parse(raw).publicKey,'base64');
 const pem=createPublicKey({key:publicKey,format:'der',type:'spki'}).export({type:'spki',format:'pem'});
 for(const [name,data] of [['pub.pem',pem.replaceAll('\n','\r\n')],['publisher.txt','\ufeff '+author.pin.toUpperCase()+'\r\n'],['key.sha256',author.pin]]){
  assert.equal(await publisherProof(new File([data],name)),author.pin);
 }
 for(const [name,data] of [
  ['key.txt',raw],['key.txt',''],['key.txt',author.pin.slice(1)],['key.txt',author.pin+'f'],
  ['key.pem',pem+pem],['key.pem',pem.replaceAll('PUBLIC','PRIVATE')],
  ['key.txt',' '.repeat(1024)+author.pin],['key.txt',author.pin+'\u200b'],['wrong.ofplugin',author.pin],
  ['key.txt',Buffer.concat([Buffer.from([0xff]),Buffer.from(author.pin)])]
 ])await assert.rejects(publisherProof(new File([data],name)),/fingerprint/);
});

const reviewKeys=['trustOfficial','trustStore','trustKnown','trustExternal','trustExample','keyHelp','keyChoose','trustInstall','confirmAccess','fingerprint','publisher'];
test('publisher review labels exist for every supported UI language',()=>{
 // These specific review messages have distinct translations. Other UI terms may share English wording.
 for(const key of reviewKeys){
  const english=pluginText('en',key).trim();
  assert.ok(english,key);
  for(const language of ['pt','es','de','it','fr','ru','tr','pl']){
   const text=pluginText(language,key).trim();
   assert.ok(text,key+' '+language);
   assert.notEqual(text,english,key+' '+language+' fell back to English');
  }
 }
});
test('unknown languages fall back to English for publisher review',()=>{
 for(const key of reviewKeys)assert.equal(pluginText('unknown',key),pluginText('en',key));
});
function release(key,version='1.0.0',owner=publisher){
 return key.pack(version,m=>{
  m.publisher=owner;m.id=owner+'.inspection';
  m.contributions.workbenches.push({id:'bench',name:'Inspection',actions:['inspect']});
 });
}

test('host policy rejects ambiguous or malformed publisher pins at construction',()=>{
 const pin=policy(fixture()),other=policy(fixture(),'store');
 for(const pins of [
  null,{},[null],[{}],[pin,pin],[pin,other],[pin,{...pin,id:alias}],
  [{...pin,source:'known'}],[{...pin,source:'Official'}],[{...pin,source:['official']}],
  [{...pin,id:'native.tools'}],[{...pin,id:'org.Example'}],[{...pin,trusted:true}],
  [{...pin,fingerprint:'A'.repeat(64)}],[{...pin,fingerprint:pin.fingerprint.slice(1)}]
 ])assert.throws(()=>host(storage('web'),pins));
});

for(const edition of ['web','desktop']){
 test(edition+' new access needs confirmation again on update, changed destination and rollback',async()=>{
  const author=fixture(),store=storage(edition),api=host(store,[policy(author,'store')]);
  const network=(v,origin)=>author.pack(v,m=>{
   Object.assign(m.actions[0],{optional:true,scopes:['network.https'],origins:[origin]});
  });
  let view=await api.install(author.pack(),'');
  for(const raw of [network('1.1.0','https://one.test'),network('1.2.0','https://two.test')]){
   for(const approved of [undefined,{},1,'true',false]){
    await assert.rejects(api.install(raw,view.token,author.pin,approved),/access/);
    assert.deepEqual(await api.snapshot(),view);
   }
   view=await api.install(raw,view.token,undefined,true);
  }
  view=await api.install(network('1.3.0','https://two.test'),view.token);
  view=await api.install(author.pack('1.4.0'),view.token);
  await assert.rejects(api.change(view.token,'rollback',id),/access/);
  assert.deepEqual(await api.snapshot(),view);
  view=await api.change(view.token,'rollback',id,true);
  assert.equal(view.records[0].manifest.version,'1.3.0');
 });
 test(edition+' external proof establishes local trust only, independently of staged data',async()=>{
  const key=fixture(),store=storage(edition),api=pluginCatalog(store);
  const raw=key.pack('1.0.0',m=>{m.author='Official';m.name='Store';});
  const preview=await api.stage(raw,'');
  assert.equal(preview.publisherFingerprint,undefined);assert.equal(preview.fingerprint,undefined);
  assert.equal(preview.trust,'external');assert.equal(preview.trusted,false);
  preview.trust='official';preview.trusted=true;
  for(const proof of [undefined,preview,policy(key),true,'official',fixture().pin]){
   await assert.rejects(api.install(raw,'',proof),/fingerprint/);
  }
  assert.equal(store.read(),undefined);
  const view=await api.install(raw,'',' '+key.pin.toUpperCase()+' ');
  const update=release(key,'2.0.0'),known=await pluginCatalog(store).stage(update,view.token);
  assert.equal(known.trust,'known');assert.equal(known.trusted,true);
  assert.equal((await host(store,[policy(key)]).stage(update,view.token)).trust,'official');
  await api.install(update,view.token);
 });

 test(edition+' two host publishers with the same status cannot exchange keys',async()=>{
  const one=fixture(),two=fixture(),store=storage(edition);
  const api=host(store,[policy(one),policy(two,'official',alias)]);
  for(const [key,owner] of [[one,publisher],[two,alias]]){
   assert.equal((await api.stage(release(key,'1.0.0',owner),'')).trust,'official');
   const swapped=release(key,'1.0.0',owner===alias?publisher:alias);
   await assert.rejects(api.stage(swapped,''),/publisher/);
   await assert.rejects(api.install(swapped,'',key.pin),/publisher/);
  }
  assert.equal(store.read(),undefined);
 });

 for(const source of ['official','store','example'])test(edition+' '+source+' pins authorize only the verified pair and preserve local restrictions',async()=>{
  const key=fixture(),other=fixture(),store=storage(edition),raw=release(key);
  const pins=[policy(key,source)],api=host(store,pins);
  Object.assign(pins[0],policy(other,'store',alias));pins.length=0;
  const preview=await api.stage(raw,'');
  assert.equal(preview.trust,source);assert.equal(preview.trusted,true);
  for(const [bad,proof] of [[release(other),other.pin],[release(key,'1.0.0',alias),key.pin]]){
   await assert.rejects(api.stage(bad,''),/publisher/);
   await assert.rejects(api.install(bad,'',proof),/publisher/);
  }
  assert.equal((await api.stage(release(other,'1.0.0',alias),'')).trust,'external');
  const tampered=raw.replace('Inspection','Altered');
  await assert.rejects(api.stage(tampered,''),/signature/);
  await assert.rejects(api.install(tampered,''),/signature/);
  const claimed=other.pack('1.0.0',m=>{m.publisher=alias;m.id=alias+'.inspection';m.trust='official';});
  await assert.rejects(api.stage(claimed,''),/manifest/);
  assert.equal(store.read(),undefined);
  let view=await api.install(raw,'');
  assert.deepEqual(store.read().publishers,[{id:publisher,fingerprint:key.pin,revoked:false}]);
  assert.equal((await api.presentation()).records.length,1);
  assert.equal((await pluginCatalog(store).stage(raw,view.token)).trust,'known');
  const next=release(key,'2.0.0');
  assert.equal((await api.stage(next,view.token)).trust,source);
  view=await api.install(next,view.token);
  await assert.rejects(api.stage(raw,view.token),/downgrade/);
  await assert.rejects(api.install(raw,view.token,key.pin),/downgrade/);
  const lease=await api.lease(view.token,id,'inspect');
  view=await api.change(view.token,'revoke',publisher);
  assert.equal(lease.signal.aborted,true);
  await assert.rejects(lease.assertCurrent());
  assert.deepEqual((await api.presentation()).records,[]);
  await assert.rejects(api.lease(view.token,id,'inspect'),/denied/);
  view=await api.change(view.token,'remove',id);
  const restarted=host(store,[policy(key,source)]);
  for(const revoked of [next,release(key,'3.0.0',alias),release(other,'3.0.0')]){
   await assert.rejects(restarted.stage(revoked,view.token),/revoked/);
   await assert.rejects(restarted.install(revoked,view.token,key.pin),/revoked/);
  }
 });

 test(edition+' host reservations quarantine both slots of conflicting local pins without blocking removal',async()=>{
  const key=fixture(),other=fixture(),store=storage(edition),local=pluginCatalog(store);
  const first=await local.install(release(key),'',key.pin);
  const {token}=await local.install(release(key,'2.0.0'),first.token);
  for(const pin of [policy(other),policy(key,'store',alias)]){
   const api=host(store,[pin]),saved=store.read();
   const [record]=(await api.snapshot()).records;
   assert.equal(record.active,false);assert.equal(record.damaged,true);
   assert.equal(record.manifest,undefined);assert.equal(record.previous,undefined);
   assert.deepEqual((await api.presentation()).records,[]);
   await assert.rejects(api.lease(token,id,'inspect'),/denied/);
   await assert.rejects(api.change(token,'enable',id),/file/);
   await assert.rejects(api.change(token,'rollback',id),/missing/);
   for(const raw of [release(key,'3.0.0'),release(pin.id===alias?key:other,'3.0.0',pin.id)]){
    await assert.rejects(api.stage(raw,token),/publisher/);
    await assert.rejects(api.install(raw,token,pin.fingerprint),/publisher/);
   }
   assert.deepEqual(store.read(),saved);
  }
  const api=host(store,[policy(other)]);
  const disabled=await api.change(token,'disable',id);
  const removed=await api.change(disabled.token,'remove',id);
  assert.deepEqual(removed.records,[]);
  await assert.rejects(api.install(release(other,'3.0.0'),removed.token),/publisher/);
 });
}
