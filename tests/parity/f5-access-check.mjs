// @ts-check
// Check that a pitch edit, pilot confirmation, calculation and save all
// remain accessible on a short screen. Reuse the reviewed F5 workers.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';

const entry='6c4481cdb851be69969f6cecc4239dfc09dd212c';
const base='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const dir='docs/migracao-rust/inventario/fe9df17';
const file='F5-ACESSO-DADOS.json';
const read=name=>JSON.parse(readFileSync(join(dir,name),'utf8'));
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const digest=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
const record=process.argv[2]==='--record';
const tested=record?git('rev-parse','HEAD'):read(file).tested;
const review=read('F5-REVISAO-DADOS.json');
assert.equal(review.tested,entry);
assert.equal(review.base,base);
git('merge-base','--is-ancestor',entry,tested);
git('merge-base','--is-ancestor',tested,'HEAD');
function checkTree(){
 git('diff','--quiet',base,'--','src','tests/auto','tests/helpers','tests/browser','tests/fixtures','package.json','package-lock.json');
 git('diff','--quiet',entry,'--','cam-core','native','tests/parity/f5-review-check.mjs',
  ':(exclude)native/ui/src/operation_editor.rs',':(exclude)native/ui/tests/operation_editor/centers.rs');
 const paths=['native','tests/parity/f5','tests/parity/f5-access-check.mjs',join(dir,'F5-REVISAO-DADOS.json')];
 git('diff','--quiet',tested,'--',...paths);
 assert.equal(git('ls-files','--others','--exclude-standard','--',...paths),'');
}
checkTree();
const root=resolve('artifacts/131/f5-review');
const panel=resolve('artifacts/131/f5-access');
function builds(){
 const original={worker:digest('native/ui/examples/operation_worker.js'),windows:digest('native/ui/target/debug/examples/machining.exe')};
 for(const name of ['operation_web','machining_web']){
  for(const suffix of ['.js','_bg.wasm'])original[name+suffix]=digest(join(root,name+suffix));
 }
 assert.deepEqual(original,review.artifacts);
 return {js:digest(join(panel,'operation_web.js')),wasm:digest(join(panel,'operation_web_bg.wasm'))};
}
const artifacts=builds();
const env={...process.env,OFICINA_REGION_FIELDS:root,OFICINA_F5_PANEL:panel};
const run=(file,...args)=>JSON.parse(execFileSync(process.execPath,['tests/parity/f5/'+file+'.mjs',...args],{env,encoding:'utf8'}));
const compact=run('panels','compact');
assert.deepEqual([compact.cases,compact.languages.length,compact.clicks,compact.edits,compact.outputs],[10,10,40,10,20]);
console.log('compact',compact.cases);
const controls=run('controls');
assert.deepEqual(controls,read('F5-PAINEIS-DADOS.json').controls);
console.log('protected',controls.cases,'families',controls.families.length);
const threads=run('panels','threads');
assert.deepEqual(threads,read('F5-PASSO-DADOS.json').panel);
console.log('threads',threads.cases);
checkTree();
assert.deepEqual(builds(),artifacts);
const report={base,entry,tested,compact,controls,threads,artifacts};
if(record)writeFileSync(join(dir,file),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
else assert.deepEqual(report,read(file));
console.log({tested,scope:'F5 parcial'});
