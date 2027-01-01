// @ts-check
// F5 review. Exercise only the affected editor controls and refusal paths.
// The set of unresolved cases is checked separately from matching results.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {inspect} from './f5/inspect-blocks.mjs';

const entry='8f7ee2558e593aac633af0b00bec465d121bfd99';
const base='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const dir='docs/migracao-rust/inventario/fe9df17';
const file='F5-REVISAO-DADOS.json';
const read=name=>JSON.parse(readFileSync(join(dir,name),'utf8'));
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const digest=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
const record=process.argv[2]==='--record';
const tested=record?git('rev-parse','HEAD'):read(file).tested;
git('merge-base','--is-ancestor',entry,tested);
git('merge-base','--is-ancestor',tested,'HEAD');
const panels=read('F5-PAINEIS-DADOS.json');
const previous=read('F5-PREPARACAO-DADOS.json');
const pitch=read('F5-PASSO-DADOS.json');
for(const prior of [panels,previous,pitch]){
 assert.equal(prior.base,base);
 git('merge-base','--is-ancestor',prior.tested,entry);
}
function checkTree(){
 git('diff','--quiet',base,'--','src','tests/auto','tests/helpers','tests/browser','tests/fixtures','package.json','package-lock.json');
 git('diff','--quiet',entry,'--','cam-core','native/src','native/Cargo.lock','native/ui/Cargo.lock','native/ui/examples',
  'native/project','tests/parity/f5/compare.mjs','tests/parity/f5/editor-gaps.mjs','tests/parity/f5/stock-edit.mjs',
  'tests/parity/f5/surface.mjs','tests/parity/f5/controls.mjs','tests/parity/f5/profile-extra.mjs','tests/parity/f5/boundaries.mjs',
  ...['F5-PAINEIS-DADOS.json','F5-PREPARACAO-DADOS.json','F5-PASSO-DADOS.json','BACKLOG.md'].map(name=>join(dir,name)),
  ':(exclude)native/project/src/machining/editor.rs',':(exclude)native/project/src/machining/surface/raster.rs');
 const paths=['native','tests/parity/f5','tests/parity/f5-review-check.mjs'];
 git('diff','--quiet',tested,'--',...paths);
 assert.equal(git('ls-files','--others','--exclude-standard','--',...paths),'');
}
checkTree();
const saved=resolve('artifacts/131/f5-worker-04');
const root=resolve('artifacts/131/f5-review');
const exe='native/ui/target/debug/examples/machining.exe';
const binding=join(root,'machining_web.js');
function builds(folder,windows){
 const files={windows:digest(windows),worker:digest('native/ui/examples/operation_worker.js')};
 for(const id of ['machining_web','operation_web']){
  for(const suffix of ['.js','_bg.wasm'])files[id+suffix]=digest(join(folder,id+suffix));
 }
 return files;
}
assert.deepEqual(builds(saved,join(saved,'machining.exe')),previous.artifacts);
const artifacts=builds(root,exe);
const env={...process.env,OFICINA_REGION_FIELDS:root,OFICINA_F5_WASM:binding,OFICINA_F5_REPORT:''};
const run=(file,...args)=>JSON.parse(execFileSync(process.execPath,['tests/parity/f5/'+file+'.mjs',...args],{env,encoding:'utf8'}));
const summary=['rough-limits','trace-review'].map(name=>run('compare',name));
assert.deepEqual(summary.map(s=>s.total),[60,13]);
assert.deepEqual(summary.map(s=>s.errors),[60,4]);
assert.deepEqual(summary.map(s=>s.interrupted),[0,8]);
assert.deepEqual(summary.map(s=>s.late),[0,1]);
for(const s of summary)assert(s.wasm&&s.passed===s.total);
console.log('matches',summary.map(s=>s.total));
const blocked=await inspect(exe,binding,panels.pending,previous.profile);
console.log('still blocked',blocked.refused,blocked.diagnostics,blocked.b20.coordinates);
const screens=[];
for(const [name,expected] of [
 ['blocked',[35,44,10,0,39,3]],['origins',[10,168,6,302,0,70]],['ramps',[11,53,35,145,5,37]]
]){
 const row=run('panels',name);
 assert.equal(row.name,name);
 assert.equal(row.languages.length,10);
 assert.deepEqual([row.cases,row.clicks,row.edits,row.fields,row.refusals,row.outputs],expected);
 screens.push(row);
 console.log(name,row.cases);
}
checkTree();
assert.deepEqual(builds(root,exe),artifacts);
const report={base,entry,tested,summary,blocked,screens,artifacts};
if(record)writeFileSync(join(dir,file),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
else assert.deepEqual(report,read(file));
console.log({tested,scope:'F5 parcial'});
