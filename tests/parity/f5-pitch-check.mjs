// @ts-check
// P29. Reuse the verified Windows and WASM engines. Only the egui form
// has a new WASM build. Scenarios are generated again from the frozen JS.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {scenarios} from './f5/pitch-panel.mjs';

const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const digest=path=>hash(readFileSync(path));
const dir='docs/migracao-rust/inventario/fe9df17';
const read=file=>JSON.parse(readFileSync(join(dir,file),'utf8'));
const file='F5-PASSO-DADOS.json';
const proof='F5-PREPARACAO-DADOS.json';
const prior=read(proof);
const entry='9cf9ae710687e1eba2985d91baa9b5f8c4bd7977';
const base='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
assert.equal(prior.base,base);
assert.equal(prior.tested,entry);
const record=process.argv[2]==='--record';
const tested=record?git('rev-parse','HEAD'):read(file).tested;
git('merge-base','--is-ancestor',entry,tested);
git('merge-base','--is-ancestor',tested,'HEAD');
function checkTree(){
 git('diff','--quiet',base,'--','src','tests/auto','tests/browser','tests/fixtures','tests/helpers','package.json','package-lock.json');
 git('diff','--quiet',entry,'--','cam-core','native/src','native/ui/examples','native/project','native/ui/Cargo.lock','native/Cargo.lock',
  ':(exclude)native/project/src/machining/editor/cycles.rs');
 git('diff','--quiet',entry,'--','tests/parity/f5-variants-check.mjs',
  ...['choices-panel','cycles-panel','centers-panel','thread-choices','cutter-fields','holes'].map(k=>'tests/parity/f5/'+k+'.mjs'));
 const sources=['native','tests/parity/f5','tests/parity/f5-pitch-check.mjs',join(dir,proof)];
 git('diff','--quiet',tested,'--',...sources);
 assert.equal(git('ls-files','--others','--exclude-standard','--',...sources),'');
}
checkTree();
const root=resolve('artifacts/131/f5-worker-04');
const ui=resolve('artifacts/131/f5-pitch');
function builds(){
 const original={windows:digest('native/ui/target/debug/examples/machining.exe'),worker:digest('native/ui/examples/operation_worker.js')};
 for(const name of ['operation_web','machining_web']){
  for(const suffix of ['.js','_bg.wasm'])original[name+suffix]=digest(join(root,name+suffix));
 }
 assert.deepEqual(original,prior.artifacts);
 return {js:digest(join(ui,'operation_web.js')),wasm:digest(join(ui,'operation_web_bg.wasm')),prior:digest(join(dir,proof))};
}
const artifacts=builds();
const rows=scenarios();
assert.equal(rows.length,13);
const steps=rows.flatMap(r=>r.steps);
const actions=['click','key','field','error','result','disabled','invalidated'];
const counts=Object.fromEntries(actions.map(key=>[key,steps.filter(s=>key in s).length]));
assert.deepEqual(Object.values(counts),[108,53,292,12,41,35,68]);
const paths=steps.flatMap(s=>s.result?.paths??[]);
const pitch={cases:rows.length,counts,paths:paths.length,points:paths.flat().length,sha256:hash(JSON.stringify(rows))};
const env={...process.env,OFICINA_REGION_FIELDS:root};
const panel=JSON.parse(execFileSync(process.execPath,['tests/parity/f5/panels.mjs','threads'],{env,encoding:'utf8'}));
assert.equal(panel.name,'threads');
assert.equal(panel.languages.length,10);
assert.deepEqual([panel.cases,panel.clicks,panel.edits,panel.fields,panel.refusals,panel.outputs],[31,309,100,569,35,101]);
checkTree();
assert.deepEqual(builds(),artifacts);
const report={base,entry,tested,pitch,panel,artifacts};
if(record)writeFileSync(join(dir,file),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
else assert.deepEqual(report,read(file));
console.log({tested,cases:pitch.cases,regression:panel.cases-pitch.cases,outputs:panel.outputs,refusals:panel.refusals,scope:'F5 parcial'});
