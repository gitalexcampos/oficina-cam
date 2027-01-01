// @ts-check
// Keep both raw worker contracts unchanged, including the 19 refusals.
// Verify the unmodified controls against the frozen JS, separately from UX.
import {cases} from './f5/profile-extra.mjs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import * as priorWeb from '../../artifacts/131/floor-editor-01/machining_web.js';
import * as web from '../../artifacts/131/profile-inclusion-02/machining_web.js';

const archive='docs/migracao-rust/inventario/fe9df17/';
execFileSync('git',['diff','--quiet','fe9df17b','--','src','tests/fixtures','tests/helpers']);
execFileSync('git',['diff','--quiet','52e4a681','--','cam-core','native/src','native/project/src/machining/planar',
 'native/project/src/machining/planar.rs','native/project/src/machining.rs','native/ui/examples','tests/parity/f5',
 'tests/parity/f5-reference',archive+'F5-*-DADOS.json']);
const frozen=JSON.parse(readFileSync(archive+'F5-PREPARACAO-DADOS.json','utf8')).profile;
const dir='artifacts/131/';
const before=dir+'profile-inclusion-01/machining.before.exe';
const after='native/ui/target/debug/examples/machining.exe';
const digest=buf=>createHash('sha256').update(buf).digest('hex');
assert.equal(digest(readFileSync(before)),'272d34adf036c7f539d262041d41a514af453be6be88dd38260a9724646ac1bd');
const earlier=readFileSync(dir+'floor-editor-01/machining_web_bg.wasm');
assert.equal(digest(earlier),'6b78e42ea2569ae4d2b0a68802e0a46cecc4b98089d1fae944b7fcf3e556fc96');
priorWeb.initSync({module:earlier});
web.initSync({module:readFileSync(dir+'profile-inclusion-02/machining_web_bg.wasm')});
const rows=cases();
assert.equal(digest(JSON.stringify(rows)),frozen.sha256);
const pending=new Map(frozen.pending.map(r=>[r.id,r.actual]));
assert.equal(pending.size,19);
const inputs=rows.flatMap(({input})=>[input,{probe:'editor',request:input,number:3}]);
const native=exe=>execFileSync(exe,{input:inputs.map(r=>JSON.stringify(r)).join('\n')+'\n',
 encoding:'utf8',maxBuffer:32e6}).trim().split(/\r?\n/).map(line=>JSON.parse(line));
const wasm=(api,input,at=0)=>{
 try{return {expected:JSON.parse(api.calculate(JSON.stringify(input),at))}}
 catch(e){if(typeof e!=='string')throw e;return {error:e}}
};
const old=native(before);
const current=native(after);
assert.equal(current.length,44);
assert.equal(old.length,44);
for(const [i,input] of inputs.entries()){
 const row=rows[Math.floor(i/2)];
 const key=row.id+(i%2?'.editor':'.direct');
 assert.deepEqual(current[i],old[i],key);
 assert.deepEqual(wasm(priorWeb,input),old[i],key);
 assert.deepEqual(wasm(web,input),old[i],key);
 if(pending.has(row.id)){
  assert.deepEqual(current[i],{error:'unsupported planar context'},key);
  assert.equal(pending.get(row.id),current[i].error);
  assert.deepEqual(wasm(web,input,2),wasm(priorWeb,input,2),key);
 }else if(i%2===0){
  assert.deepEqual(current[i],JSON.parse(JSON.stringify({expected:row.expected})),key);
 }else{
  assert.deepEqual(current[i].expected.paths,JSON.parse(JSON.stringify(row.expected.paths)),key);
  assert.equal(current[i].expected.eligible,false);
 }
}
console.log(JSON.stringify({originals:rows.length,perHost:current.length,refused:pending.size,
 controls:rows.length-pending.size,sha256:digest(JSON.stringify(current))}));
