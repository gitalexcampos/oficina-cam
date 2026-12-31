import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pluginCatalog} from '../../../src/plugins/plugin-catalog.js';
import {verifyDirectory,entryShape,offerPrice,sellerAddress} from '../../../src/plugins/plugin-directory.js';
import {previewPin,reviewedPackage} from '../../../src/plugins/plugin-official.js';
import {paidPin} from '../../../src/plugins/plugin-market-root.js';
import {downloadDirectory} from '../../../src/plugins/plugin-directory-download.js';
import {verifyPackage} from '../../../src/plugins/plugin-package.js';

const read=path=>readFileSync(new URL('../../fixtures/official-catalog/'+path,import.meta.url),'utf8');
const index=(suffix='')=>read('market'+suffix+'.json');
const pkg=n=>read('purchase/'+n+'/units-1.0.'+(n==='official'?0:n)+'.ofplugin');
test('price, identity, artifact-free listings and strict external destinations',async t=>{
 const [,,a,b]=(await verifyDirectory(index())).entries;
 assert.match(offerPrice(a,'en'),/USD.*12\.90/);
 assert.match(offerPrice({priceMinor:1290,currency:'JPY'},'en'),/JPY.*1,290/);
 assert.equal(offerPrice(b,'en'),'');
 for(const patch of [{file:'p'},{priceMinor:0},{currency:'ZZZ'},{priceMinor:0.1},{code:'x'},{license:'private'},{fingerprint:''}])
  assert.throws(()=>entryShape({...a,...patch}));
 for(const url of ['http://x.org/a','https://a:b@x.org/','https://127.0.0.1/','https://a.local/','https://a.org/?x',
  'https://a.org/#','https://bit.ly/foo','https://x.org:443/','https://xn--foo.org/','https://x.org/../abc'])
  assert.throws(()=>sellerAddress(url));
 await assert.rejects(verifyDirectory(index('-bad')));
 const invoke=t.mock.fn(async()=>new TextEncoder().encode(index()).buffer);
 t.after(()=>{delete globalThis.__TAURI__;});
 globalThis.__TAURI__={core:{invoke}};
 const directory=await downloadDirectory();
 await assert.rejects(directory.packageFor(a),/denied/);
 await assert.rejects(directory.packageFor(b),/denied/);
 assert.equal(invoke.mock.callCount(),1);
});
for(const edition of ['web','desktop'])test('paid file, independent author, pin, update, offline restart and suspension '+edition,async t=>{
 let data;
 const now=JSON.parse(index()).payload.issued;
 t.mock.method(Date,'now',()=>now+10000);
 const store={edition,appVersion:'0.100.2',read:()=>structuredClone(data),commit(expected,next){
  assert.equal(data?.token??'',expected);
  data=structuredClone(next);
 }};
 const boot=()=>pluginCatalog(store,verifyPackage,verifyPackage,[previewPin,paidPin],reviewedPackage);
 const api=boot(),fp=read('purchase/0/publisher.sha256');
 await assert.rejects(api.stage(pkg('official'),''),/publisher/);
 let v=await api.refreshDirectory(index(),'');
 const [,,external,official]=v.directory.entries;
 const id=external.manifest.id;
 await assert.rejects(api.install(pkg(0),v.token,fp,false,true),/denied/);
 await assert.rejects(api.install(pkg(0),v.token),/fingerprint/);
 await assert.rejects(api.install(pkg(0),v.token,official.fingerprint),/fingerprint/);
 await assert.rejects(api.install(pkg(1),v.token,fp),/signature/);
 await assert.rejects(api.install(pkg(0).replace('Units Pro','Spoof'),v.token,fp));
 v=await api.install(pkg(0),v.token,fp);
 v=await api.install(pkg('official'),v.token);
 v=await api.refreshDirectory(index('-update'),v.token);
 await assert.rejects(api.install(pkg(1),v.token),/access/);
 v=await api.install(pkg(1),v.token,undefined,true);
 assert.equal((await boot().lease(v.token,id,'show')).version,'1.0.1');
 v=await api.change(v.token,'rollback',id);
 Date.now.mock.mockImplementation(()=>now+31*86400000);
 await assert.rejects(api.install(pkg(1),v.token,undefined,true),/expired/);
 assert.equal((await boot().lease(v.token,id,'show')).version,'1.0.0');
 assert.equal((await boot().lease(v.token,official.manifest.id,'show')).version,'1.0.0');
 Date.now.mock.mockImplementation(()=>now+10000);
 v=await api.refreshDirectory(index('-suspended'),v.token);
 assert.ok(v.records.every(r=>!r.active));
});
