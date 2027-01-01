// @ts-check
// F5. Re-run all worker comparisons against the frozen JS and drive the
// operation, placement and drilling screens through the same browser host.
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import assert from 'node:assert/strict';
import {gaps} from './f5/editor-gaps.mjs';
import {authorizedCases} from './f5/profile.mjs';
import {evidence} from './f5/evidence.mjs';

const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const hash=data=>createHash('sha256').update(data).digest('hex');
const digest=path=>hash(readFileSync(path));
const dir='docs/migracao-rust/inventario/fe9df17';
const read=file=>JSON.parse(readFileSync(join(dir,file),'utf8'));
const file='F5-PAINEIS-DADOS.json';
const initial=read('F5-DADOS.json');
const prior=read('F5-EDITOR-DADOS.json');
const entry='7c9dda5233720e84eb91c582896ca1dc58420df8';
const base='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const record=process.argv[2]==='--record';
const tested=record?git('rev-parse','HEAD'):read(file).tested;
assert.equal(git('rev-parse',entry+'^'),prior.tested);
assert.equal(git('rev-parse',prior.entry+'^'),initial.tested);
assert.equal(git('rev-parse',prior.tested+'^'),prior.entry);
assert.equal(prior.base,base);
assert.equal(initial.base,base);
git('merge-base','--is-ancestor',entry,tested);
git('merge-base','--is-ancestor',tested,'HEAD');

function checkTree(){
 git('diff','--quiet',base,'--','src','tests/auto','tests/browser','tests/helpers','tests/fixtures','package.json','package-lock.json');
 git('diff','--quiet',entry,'--','cam-core','native/src','native/Cargo.lock','native/ui/Cargo.lock','native/project/Cargo.lock',
  'native/project/src/drafts/plunge.rs','native/project/src/machining/holes.rs','native/project/src/machining/planar.rs',
  'tests/parity/f5-check.mjs','tests/parity/f5-editor-check.mjs','tests/parity/f5/compare.mjs','tests/parity/f5/editor-gaps.mjs',
  ...['F5-DADOS.json','F5-OPERACOES.md','F5-EDITOR-DADOS.json','F5-EDITOR.md'].map(name=>join(dir,name)));
 const sources=['native','tests/parity/f5','tests/parity/f5-placement-check.mjs'];
 git('diff','--quiet',tested,'--',...sources);
 assert.equal(git('ls-files','--others','--exclude-standard','--',...sources),'');
}
checkTree();
const old=initial.artifacts;
assert.equal(old.dir,'f5-worker-01');
const archives=evidence(old.dir);
archives.windows=digest(join('artifacts/131',old.dir,'machining.exe'));
assert.deepEqual(archives,old);
const pairs=(dir,exe)=>{
 const files={windows:digest(exe)};
 for(const name of ['machining_web','operation_web']){
  for(const suffix of ['.js','_bg.wasm'])files[name+suffix]=digest(join(dir,name+suffix));
 }
 return files;
};
const saved=resolve('artifacts/131/f5-worker-02');
assert.deepEqual(pairs(saved,join(saved,'machining.exe')),prior.artifacts);
const root=resolve('artifacts/131/f5-worker-03');
const binding=join(root,'machining_web.js');
const exe='native/ui/target/debug/examples/machining.exe';
const builds=()=>({...pairs(root,exe),worker:digest('native/ui/examples/operation_worker.js')});
const artifacts=builds();
const env={...process.env,OFICINA_REGION_FIELDS:root,OFICINA_F5_WASM:binding,OFICINA_F5_REPORT:''};
const node=(file,...args)=>execFileSync(process.execPath,['tests/parity/f5/'+file+'.mjs',...args],{env,encoding:'utf8'}).trim();
const jsonLines=text=>text.split(/\r?\n/).map(line=>JSON.parse(line));
const baseline=initial.summary.concat(prior.summary);
const names=baseline.map(s=>s.name);
const next=['assembly-actions','step-remap','assembly-cad','assembly-drill'];
const rows=jsonLines(node('compare',...names,...next));
assert.deepEqual(rows.slice(0,names.length),baseline);
const summary=rows.slice(names.length);
assert.deepEqual(summary.map(s=>s.name),next);
assert.deepEqual(summary.map(s=>s.total),[76,62,50,10]);
for(const s of rows)assert(s.wasm&&s.passed===s.total);
const total=rows.reduce((n,s)=>n+s.total,0);
const refused=rows.reduce((n,s)=>n+s.errors,0);
assert.deepEqual([total,refused],[3183,854]);
const boundaries=node('boundaries');
assert.match(boundaries,/checked: 217\b/);
assert.match(boundaries,/nonFiniteLegacy: 6\b/);
const workers=node('browser','setup','holes','planar','surface','pockets');
assert.match(workers,/generations: 18\b/);
const pending=await gaps(exe,binding);
assert.deepEqual(pending,prior.pending);
const trusted=authorizedCases();
assert.deepEqual({total:trusted.length,refusals:trusted.filter(r=>r.error).length,sha256:hash(JSON.stringify(trusted))},prior.profiles);
console.log({tested,total,refused,pending:pending.length});
const controls=JSON.parse(node('controls'));
assert.deepEqual(controls,prior.controls);
const panels=[];
for(const key of ['interrupt','assembly','rotary','centers','cycles']){
 const row=JSON.parse(node('panels',key));
 assert.equal(row.name,key);
 if(key==='interrupt')assert.deepEqual([row.interruptions,row.poll],[2,80]);
 else assert.equal(row.languages.length,10);
 if(key==='rotary')assert.equal(row.interruptions,2);
 panels.push(row);
 console.log(key,row.cases??row.interruptions);
}
checkTree();
assert.deepEqual(builds(),artifacts);
const report={base,entry,tested,total,refused,summary,controls,panels,pending,artifacts};
if(record)writeFileSync(join(dir,file),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
else assert.deepEqual(report,read(file));
console.log({tested,total,refused,scope:'F5 parcial'});
