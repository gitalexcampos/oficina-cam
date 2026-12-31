import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pluginCatalog} from '../../../src/plugins/plugin-catalog.js';
import {verifyDirectory,repositoryPath} from '../../../src/plugins/plugin-directory.js';
import {review} from '../../../scripts/plugins/review-submission.mjs';
import {previewPin,reviewedPackage} from '../../../src/plugins/plugin-official.js';
import {verifyPackage} from '../../../src/plugins/plugin-package.js';

const read=path=>readFileSync(new URL('../../fixtures/official-catalog/'+path,import.meta.url),'utf8');
const index=(suffix='')=>read('community'+suffix+'.json');
const pkg=n=>read('developer/'+n+'/inch-1.0.'+n+'.ofplugin');
const id='org.example.workshop.inch';
function fixture(t,edition){
 let data;
 t.mock.method(Date,'now',()=>JSON.parse(index()).payload.issued+10000);
 const store={edition,appVersion:'0.100.2',read:()=>structuredClone(data),commit(expected,next){
  assert.equal(data?.token??'',expected);
  data=structuredClone(next);
 }};
 return ()=>pluginCatalog(store,verifyPackage,verifyPackage,[previewPin],reviewedPackage);
}
test('review binds one developer repository, commit, identity, file, publisher and permission delta',async()=>{
 const a=(await verifyDirectory(index('-first'))).entries[1],b=(await verifyDirectory(index())).entries[1];
 assert.deepEqual((await review(b,pkg(1),a)).increases,['workbench']);
 await assert.rejects(review(b,pkg(0)));
 for(const suffix of ['-bad','-duplicate','-fake'])await assert.rejects(verifyDirectory(index(suffix)));
 for(const repo of ['a/../b','a/b?x','a/b#x','a/b%2F','http://x','a\\b','gitalexcampos/oficina-cam'])
  assert.throws(()=>repositoryPath(repo,a.revision,a.file));
 assert.throws(()=>repositoryPath('a/b','main',a.file));
 assert.throws(()=>repositoryPath('a/b',a.revision,'../x.ofplugin'));
});
for(const edition of ['desktop','web'])test('community review limited to the artifact, offline restore, withdrawal and suspension '+edition,async t=>{
 const boot=fixture(t,edition);
 const api=boot();
 let v=await api.refreshDirectory(index('-first'),'');
 assert.equal((await api.stage(pkg(0),v.token,true)).trust,'community');
 await assert.rejects(api.install(pkg(1),v.token,undefined,false,true),/signature/);
 v=await api.install(pkg(0),v.token,undefined,false,true);
 assert.ok(v.publishers[0].limited);
 await assert.rejects(api.install(read('developer/other/other-1.0.0.ofplugin'),v.token),/fingerprint/);
 v=await api.refreshDirectory(index(),v.token);
 await assert.rejects(api.install(pkg(1),v.token),/access/);
 v=await api.install(pkg(1),v.token,undefined,true,true);
 await assert.rejects(api.install(pkg(2),v.token),/signature/);
 v=await api.change(v.token,'rollback',id);
 v=await api.refreshDirectory(index('-withdrawn'),v.token);
 await assert.rejects(api.install(pkg(2),v.token),/missing/);
 const restored=boot();
 const lease=await restored.lease(v.token,id,'show');
 assert.equal(lease.version,'1.0.0');
 v=await restored.refreshDirectory(index('-blocked'),v.token);
 assert.equal(v.records[0].active,false);
 assert.ok(lease.signal.aborted);
 await assert.rejects(restored.lease(v.token,id,'show'),/denied/);
});
