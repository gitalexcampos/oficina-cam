// @ts-check
// Default is read-only. Two relative run names inspect a fresh pair of local evidence folders.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {report} from './f2/report.mjs';
import {trace} from './f2/links.mjs';

const args=process.argv.slice(2);
assert.ok(args.length===0||args.length===2);
const [run,safety]=args.length?args:['f2-BEpI0q','f2-safety-KgxY2R'];
assert.match(run,/^f2-[a-zA-Z0-9]{6}$/);
assert.match(safety,/^f2-safety-[a-zA-Z0-9]{6}$/);
const data=report(run,safety);
const {code,sha}=data.meta;
assert.match(code,/^[0-9a-f]{40}$/);
const git=(...args)=>execFileSync('git',args,{windowsHide:true});
git('diff','--quiet',sha,code,'--','src','tests/auto','tests/browser','tests/helpers','benchmarks','scripts/build','package-lock.json');
git('diff','--quiet','9238876',code,'--','native','cam-core');
assert.deepEqual(data.checks,{direct:82,safety:205});
const links=trace(sha);
if(args.length){
 console.log(JSON.stringify({...data,links},null,2));
}else{
 assert.equal(code,'fac42b116bb78958af5509dd3d02f36821b331bf');
 const file='docs/migracao-rust/inventario/fe9df17/F2-DADOS.json';
 const sealed=JSON.parse(readFileSync(file,'utf8'));
 assert.deepEqual({...data,links},sealed);
 console.log({code,run,safety,pairs:data.meta.pairs,backends:data.backends,checks:data.checks,
  routes:data.meta.proofs.map(p=>p.effective),rotary:data.rotary.poses.length});
}
