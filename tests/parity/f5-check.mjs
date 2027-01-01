// @ts-check
// Verify one F5 checkpoint against the frozen JS oracle and the local build
// artifacts. Never count a blocked host case as numerical parity.
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {evidence} from './f5/evidence.mjs';
import {replay} from './f5/delivery.mjs';
const dir='docs/migracao-rust/inventario/fe9df17';
const data=JSON.parse(readFileSync(dir+'/F5-DADOS.json','utf8'));
const {base,tested,summary,artifacts}=data;
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',windowsHide:true}).trim();
const entry='61b1a073c092cf55d909e82b036641686f6d7b19';
const client='faced43b47d00397fd2afadf918671bfd8a309bd';
assert.equal(base,'fe9df17bdc9875d3366f924650b79fb10d4da0c5');
assert.match(tested,/^[0-9a-f]{40}$/);
assert.equal(git('rev-parse',tested+'^'),client);
assert.equal(git('rev-parse',client+'^'),entry);
git('merge-base','--is-ancestor',tested,'HEAD');
const protectedFiles=['src','tests/auto','tests/fixtures','tests/helpers','tests/browser','package.json','package-lock.json'];
git('diff','--quiet',base,tested,'--',...protectedFiles);
git('diff','--quiet',base,'--',...protectedFiles);
git('diff','--quiet',entry,tested,'--','cam-core','native/Cargo.lock','native/ui/Cargo.lock','native/project/Cargo.lock');
git('diff','--quiet',tested,'--','native','tests/parity/f5');
assert.equal(artifacts.dir,'f5-worker-01');
assert.deepEqual(evidence(artifacts.dir),artifacts);
const names=['setup','selection','step','assembly','indexed','rotary','holes','planar','surface','pockets'];
assert.deepEqual(summary.map(r=>r.name),names);
const families=new Set();
let total=0,refusals=0,points=0,accepted=0,late=0;
for(const batch of summary){
 const rows=JSON.parse(JSON.stringify(await (await import('./f5/'+batch.name+'.mjs')).cases()));
 const delayed=replay(rows);
 const entries=rows.concat(delayed);
 const digest=createHash('sha256');
 const counts={};
 for(const row of entries){
  digest.update(JSON.stringify(row)+'\n');
  if(row.input.probe)continue;
  const family=row.input.p.operation;
  const stats=counts[family]??={paths:0,points:0,refusals:0};
  if(row.error)stats.refusals++;
  else{
   families.add(family);
   stats.paths++;
   for(const path of row.expected.paths)stats.points+=path.length;
  }
 }
 assert.equal(digest.digest('hex'),batch.sha256,batch.name);
 assert.deepEqual(counts,batch.counts);
 assert.equal(batch.wasm,true);
 assert.equal(batch.total,entries.length);
 assert.equal(batch.passed,batch.total);
 assert.equal(batch.errors,entries.filter(r=>'error' in r).length);
 assert.equal(batch.late,delayed.length);
 assert.equal(batch.interrupted,rows.filter(r=>!r.input.probe&&r.expected).length);
 total+=batch.passed;
 refusals+=batch.errors;
 late+=batch.late;
 accepted+=batch.interrupted;
 for(const stats of Object.values(counts))points+=stats.points;
}
assert.equal(families.size,18);
assert.equal(late,families.size);
assert.deepEqual([total,refusals,accepted,points],[1959,648,420,86587]);
console.log({tested,total,refusals,accepted,points,late,families:families.size,scope:'F5 parcial'});
