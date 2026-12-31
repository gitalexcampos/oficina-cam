import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pluginCatalog} from '../../../src/plugins/plugin-catalog.js';
import {previewPin,reviewedPackage} from '../../../src/plugins/plugin-official.js';
import {advance,blocked,verifyDirectory,compatible,matchPackage,fresh} from '../../../src/plugins/plugin-directory.js';
import {verifyPackage,catalogCompatibility} from '../../../src/plugins/plugin-package.js';
import {directoryLabels} from '../../../src/plugins/plugin-directory-labels.js';
import {downloadDirectory} from '../../../src/plugins/plugin-directory-download.js';

const read=path=>readFileSync(new URL('../../../plugins/'+path,import.meta.url),'utf8');
const index=name=>read('../tests/fixtures/official-catalog/'+name+'.json');
const pkg=v=>read('official/setup-sheet/Oficina-Setup-Sheet-1.0.'+v+'.ofplugin');
const id=previewPin.id+'.setup-sheet';
const boot=store=>pluginCatalog(store,verifyPackage,verifyPackage,[previewPin],reviewedPackage);
function memory(edition='web'){
 let data;
 return {edition,appVersion:'0.100.2',read:()=>structuredClone(data),commit(expected,next){
  if(this.fail)throw Error('storage');
  assert.equal(data?.token??'',expected);
  data=structuredClone(next);
 }};
}
// Fixed signed fixtures keep the tests reproducible after the distribution window ends.
function clock(t){
 t.mock.method(Date,'now',()=>JSON.parse(index('index')).payload.issued+10000);
}
const get=(api,token,v)=>api.install(pkg(v),token,undefined,false,true);
test('directory authority, canonical forms, expiry, divergence and older snapshots',async t=>{
 clock(t);
 const raw=index('index'),p=await verifyDirectory(raw);
 const first=await verifyDirectory(index('first'));
 const fork=await verifyDirectory(index('fork'));
 for(const bad of [raw+' ',raw.replace('"sequence":2','"sequence":1'),raw.replace('"sequence":2','"sequence":2,"sequence":2'),
  raw.replace('official-free','third-party'),raw.replace('"signature":"','"signature":"X'),raw.slice(1),'x'.repeat(1048577)]){
  await assert.rejects(verifyDirectory(bad));
 }
 assert.throws(()=>fresh(p,p.expires),/expired/);
 assert.throws(()=>fresh(p,p.issued-1),/expired/);
 assert.throws(()=>advance(p,first,false),/downgrade/);
 assert.throws(()=>advance(p,fork,false),/downgrade/);
 advance(p,p,true);
 await assert.rejects(verifyDirectory(index('unsupported')),/signature/);
 const entry=p.entries[0];
 const verified=await verifyPackage(pkg(1),'web');
 await matchPackage(entry,pkg(1),verified);
 for(const key of ['sha256','bytes','fingerprint','identity','manifest']){
  await assert.rejects(matchPackage({...entry,[key]:null},pkg(1),verified));
 }
 await assert.rejects(matchPackage(entry,pkg(0),await verifyPackage(pkg(0),'web')));
 assert.equal(compatible(entry,'web','0.100.1'),false);
 assert.equal(compatible(entry,'web','0.100.2'),true);
 assert.equal(compatible({...entry,manifest:{...entry.manifest,editions:['desktop']}},'web','0.100.2'),false);
 assert.throws(()=>catalogCompatibility({...entry.manifest,capabilities:['network.https']},'web'));
 for(const language of ['pt','en','es','de','fr','it','pl','tr','ru','zh-TW']){
  const labels=directoryLabels(language);
  assert.equal(Object.values(labels).filter(Boolean).length,15);
  if(language!=='en')assert.notEqual(labels.offline,directoryLabels('en').offline);
 }
});
test('fixed HTTPS origin, no credentials or redirects, stream limit, cancellation and bad responses',async t=>{
 const original=Object.getOwnPropertyDescriptor(globalThis,'location');
 Object.defineProperty(globalThis,'location',{configurable:true,value:{origin:'https://oficina.invalid'}});
 t.after(()=>{
  if(original)Object.defineProperty(globalThis,'location',original);
  else delete globalThis.location;
 });
 const raw=index('community');
 const {payload}=JSON.parse(raw);
 t.mock.method(Date,'now',()=>payload.issued+1000);
 const entry=payload.entries[1];
 let mode='ok';
 const stub=t.mock.method(globalThis,'fetch',async(url,options)=>{
  assert.equal(options.credentials,'omit');
  assert.equal(options.redirect,'error');
  assert.equal(options.referrerPolicy,'no-referrer');
  assert.equal(options.cache,'no-store');
  const base='https://raw.githubusercontent.com/';
  const address=base+'gitalexcampos/oficina-cam/main/plugins/catalog/index.json';
  if(url!==address)assert.equal(url,base+entry.repository+'/'+entry.revision+'/plugins/'+entry.file);
  if(mode==='cors')throw TypeError('cors');
  if(mode==='redirect')return new Response('',{status:302});
  if(mode==='too-large')return new Response(new Uint8Array(1048577));
  if(mode==='bad-bytes')return new Response(Uint8Array.of(255));
  if(mode==='cancel')return new Promise((_,reject)=>options.signal.addEventListener('abort',()=>reject(Error('cancel'))));
  return new Response(url===address?raw:'ok');
 });
 const directory=await downloadDirectory();
 assert.equal(directory.raw,raw);
 assert.equal(await directory.packageFor(entry),'ok');
 for(const patch of [{revision:'preview'},{file:'../other'},{repository:'someone/other'},{identity:''},{sha256:''}]){
  await assert.rejects(directory.packageFor({...entry,...patch}),/conflict/);
 }
 await assert.rejects(directory.packageFor(payload.entries[0]));
 t.mock.method(Date,'now',()=>payload.expires);
 await assert.rejects(directory.packageFor(entry),/expired/);
 assert.equal(stub.mock.callCount(),2);
 for(mode of ['cors','redirect','too-large','bad-bytes'])await assert.rejects(downloadDirectory());
 mode='cancel';
 const controller=new AbortController();
 const request=downloadDirectory(controller.signal);
 controller.abort();
 await assert.rejects(request,/cancel/);
});
for(const edition of ['web','desktop']){
 test(edition+' persists approvals, retains working slot on failed write, replays without network after expiry',async t=>{
  clock(t);
  const store=memory(edition),api=boot(store);
  let view=await api.refreshDirectory(index('first'),'');
  await assert.rejects(get(api,view.token,1),/signature/);
  view=await get(api,view.token,0);
  const old=view.token;
  view=await api.refreshDirectory(index('index'),view.token);
  await assert.rejects(get(api,old,1),/conflict/);
  const second=boot(store);
  store.fail=true;
  await assert.rejects(get(api,view.token,1),/storage/);
  assert.equal((await second.snapshot()).records[0].manifest.version,'1.0.0');
  store.fail=false;
  view=await get(api,view.token,1);
  await assert.rejects(second.change(old,'remove',id),/conflict/);
  const later=JSON.parse(index('index')).payload.expires+1000;
  t.mock.method(Date,'now',()=>later);
  const cold=boot(store);
  const lease=await cold.lease(view.token,id,'print-sheet');
  await lease.assertCurrent();
  await assert.rejects(get(cold,view.token,1),/expired/);
  view=await cold.change(view.token,'rollback',id);
  assert.equal(view.records[0].manifest.version,'1.0.0');
  assert.equal(view.records[0].active,true);
  await assert.rejects(lease.assertCurrent());
  view=await cold.change(view.token,'remove',id);
  assert.equal(view.records.length,0);
  await assert.rejects(cold.install(pkg(0),view.token),/downgrade/);
 });
}
test('migrates local installs, suspends active + manual + rollback and never restores permissions silently',async t=>{
 clock(t);
 const store=memory(),api=boot(store);
 let view=await api.install(pkg(0),'');
 assert.equal(store.read().version,1);
 view=await api.refreshDirectory(index('index'),view.token);
 view=await get(api,view.token,1);
 const lease=await api.lease(view.token,id,'print-sheet');
 view=await api.refreshDirectory(index('blocked'),view.token);
 assert.ok(lease.signal.aborted);
 assert.equal(view.records[0].enabled,false);
 assert.equal((await api.presentation()).records.length,0);
 await assert.rejects(api.change(view.token,'enable',id),/revoked/);
 await assert.rejects(api.install(pkg(1),view.token),/revoked/);
 await assert.rejects(api.lease(view.token,id,'print-sheet'));
 view=await api.refreshDirectory(index('withdrawn'),view.token);
 assert.equal(view.records[0].enabled,false);
 view=await api.change(view.token,'enable',id);
 assert.equal(view.records[0].active,true);
 for(const name of ['suspended','revoked']){
  view=await api.refreshDirectory(index(name),view.token);
  assert.equal(view.records[0].previous,null);
  assert.ok(blocked(await verifyDirectory(index(name)),view.records[0].manifest));
  await assert.rejects(api.change(view.token,'rollback',id));
 }
 view=await api.change(view.token,'revoke',previewPin.id);
 view=await api.refreshDirectory(index('restored'),view.token);
 await assert.rejects(get(api,view.token,1),/revoked/);
 assert.equal(view.records[0].revoked,true);
});
test('cached metadata cannot approve a different artifact, older clients, or a corrupted local receipt',async t=>{
 clock(t);
 const store=memory(),api=boot(store);
 let view=await api.refreshDirectory(index('index'),'');
 view=await get(api,view.token,1);
 const tampered=store.read();
 tampered.records[0].current.receipt=index('first');
 const client=boot({...store,read:()=>structuredClone(tampered)});
 assert.equal((await client.snapshot()).records[0].damaged,true);
 await assert.rejects(client.lease(view.token,id,'print-sheet'));
 view=await api.refreshDirectory(index('newer'),view.token);
 assert.equal(view.directory.entries[0].compatible,false);
 await assert.rejects(get(api,view.token,1),/compatibility/);
 assert.equal(view.records[0].active,true);
});
