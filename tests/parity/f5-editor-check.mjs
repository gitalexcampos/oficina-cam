// @ts-check
// Run both F5 worker batches and the second set of egui user actions.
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
const dir='docs/migracao-rust/inventario/fe9df17';
const read=file=>JSON.parse(readFileSync(join(dir,file),'utf8'));
const file='F5-EDITOR-DADOS.json';
const previous=read('F5-DADOS.json');
const entry='b430ba3754aabdc21a6f2315c1fa07dfde0b16ec';
const base='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const record=process.argv[2]==='--record';
const tested=record?git('rev-parse','HEAD'):read(file).tested;
assert.equal(git('rev-parse',tested+'^'),entry);
assert.equal(git('rev-parse',entry+'^'),previous.tested);
assert.equal(previous.base,base);
git('merge-base','--is-ancestor',tested,'HEAD');
const fixed=['src','tests/auto','tests/browser','tests/helpers','tests/fixtures','package.json','package-lock.json'];
git('diff','--quiet',base,'--',...fixed);
git('diff','--quiet',entry,'--','cam-core','native/Cargo.lock','native/ui/Cargo.lock','native/project/Cargo.lock',
 'tests/parity/f5-check.mjs',join(dir,'F5-DADOS.json'),join(dir,'F5-OPERACOES.md'));
const sources=['native','tests/parity/f5','tests/parity/f5-editor-check.mjs'];
git('diff','--quiet',tested,'--',...sources);
assert.equal(git('ls-files','--others','--exclude-standard','--',...sources),'');
const old=previous.artifacts;
assert.equal(old.dir,'f5-worker-01');
const archives=evidence(old.dir);
archives.windows=hash(readFileSync(join('artifacts/131',old.dir,'machining.exe')));
assert.deepEqual(archives,old);
const root=resolve('artifacts/131/f5-worker-02');
const binding=join(root,'machining_web.js');
const exe='native/ui/target/debug/examples/machining.exe';
const env={...process.env,OFICINA_REGION_FIELDS:root,OFICINA_F5_WASM:binding,OFICINA_F5_REPORT:''};
const node=(file,...args)=>execFileSync(process.execPath,['tests/parity/f5/'+file+'.mjs',...args],{env,encoding:'utf8'}).trim();
const names=previous.summary.map(s=>s.name);
const next=['editor','instances','poses','profile','stock-edit'];
const rows=node('compare',...names,...next).split(/\r?\n/).map(row=>JSON.parse(row));
assert.deepEqual(rows.slice(0,names.length),previous.summary);
const summary=rows.slice(names.length);
assert.deepEqual(summary.map(s=>s.name),next);
assert.deepEqual(summary.map(s=>s.total),[615,76,186,15,134]);
for(const s of summary)assert(s.wasm&&s.passed===s.total);
const total=rows.reduce((n,s)=>n+s.total,0);
const refused=rows.reduce((n,s)=>n+s.errors,0);
assert.deepEqual([total,refused],[2985,827]);
const boundaries=node('boundaries');
assert.match(boundaries,/checked: 217\b/);
assert.match(boundaries,/nonFiniteLegacy: 6\b/);
const workers=node('browser','setup','holes','planar','surface','pockets');
assert.match(workers,/generations: 18\b/);
const controls=JSON.parse(node('controls'));
const pending=await gaps(exe,binding);
const artifacts={windows:hash(readFileSync(exe))};
for(const key of ['machining_web','operation_web']){
 for(const suffix of ['.js','_bg.wasm']){
  artifacts[key+suffix]=hash(readFileSync(join(root,key+suffix)));
 }
}
const trusted=authorizedCases();
assert.equal(trusted.length,59);
const profiles={total:trusted.length,refusals:trusted.filter(r=>r.error).length,sha256:hash(JSON.stringify(trusted))};
const report={base,entry,tested,total,refused,summary,controls,profiles,pending,artifacts};
if(record)writeFileSync(join(dir,file),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
else assert.deepEqual(report,read(file));
console.log({tested,total,refused,pending:pending.length,controls,scope:'F5 parcial'});
