// @ts-check
// F5. Compare the affected hole operations and panels. Report unsupported
// pairs of profiles separately from both matching paths and matching errors.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {cases as profiles} from './f5/profile-extra.mjs';

const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const hash=data=>createHash('sha256').update(data).digest('hex');
const digest=path=>hash(readFileSync(path));
const dir='docs/migracao-rust/inventario/fe9df17';
const read=file=>JSON.parse(readFileSync(join(dir,file),'utf8'));
const file='F5-PREPARACAO-DADOS.json';
const initial=read('F5-DADOS.json');
const prior=read('F5-PAINEIS-DADOS.json');
const entry='0a7a50a7085058d9a0f9c0350df77b557993c839';
const base='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const record=process.argv[2]==='--record';
const tested=record?git('rev-parse','HEAD'):read(file).tested;
assert.equal(initial.base,base);
assert.equal(prior.base,base);
git('merge-base','--is-ancestor',prior.tested,entry);
git('merge-base','--is-ancestor',entry,tested);
git('merge-base','--is-ancestor',tested,'HEAD');
function checkTree(){
 git('diff','--quiet',base,'--','src','tests/auto','tests/browser','tests/helpers','tests/fixtures','package.json','package-lock.json');
 git('diff','--quiet',entry,'--','cam-core','native/src','native/Cargo.lock','native/ui/Cargo.lock','native/project/Cargo.lock',
  'native/project/src/drafts/plunge.rs','native/project/src/machining/holes.rs','native/project/src/machining/planar.rs',
  'native/project/src/machining/planar','native/ui/examples','tests/parity/f5-placement-check.mjs',
  ...['holes','compare','delivery','editor-gaps','cycles-panel','centers-panel'].map(id=>'tests/parity/f5/'+id+'.mjs'),
  ...['F5-DADOS.json','F5-PAINEIS-DADOS.json','F5-PAINEIS.md'].map(name=>join(dir,name)));
 const sources=['native','tests/parity/f5','tests/parity/f5-variants-check.mjs'];
 git('diff','--quiet',tested,'--',...sources);
 assert.equal(git('ls-files','--others','--exclude-standard','--',...sources),'');
}
checkTree();
function builds(folder,exe){
 const files={windows:digest(exe),worker:digest('native/ui/examples/operation_worker.js')};
 for(const name of ['machining_web','operation_web']){
  for(const suffix of ['.js','_bg.wasm'])files[name+suffix]=digest(join(folder,name+suffix));
 }
 return files;
}
const saved=resolve('artifacts/131/f5-worker-03');
assert.deepEqual(builds(saved,join(saved,'machining.exe')),prior.artifacts);
const root=resolve('artifacts/131/f5-worker-04');
const binding=join(root,'machining_web.js');
const exe='native/ui/target/debug/examples/machining.exe';
const artifacts=builds(root,exe);
const env={...process.env,OFICINA_REGION_FIELDS:root,OFICINA_F5_WASM:binding,OFICINA_F5_REPORT:''};
const run=(file,key)=>JSON.parse(execFileSync(process.execPath,['tests/parity/f5/'+file+'.mjs',key],{env,encoding:'utf8'}));
const regression=run('compare','holes');
assert.deepEqual(regression,initial.summary.find(s=>s.name==='holes'));
const groups=['preparation','compatibility'];
const summary=groups.map(name=>run('compare',name));
assert.deepEqual(summary.map(s=>s.name),groups);
assert.deepEqual(summary.map(s=>s.total),[166,183]);
assert.deepEqual(summary.map(s=>s.errors),[101,115]);
assert.deepEqual(summary.map(s=>s.interrupted),[62,66]);
assert.deepEqual(summary.map(s=>s.late),[3,2]);
for(const s of summary)assert(s.wasm&&s.total===s.passed);
const url=pathToFileURL(binding);
const wasm=await import(url.href);
wasm.initSync({module:readFileSync(new URL('machining_web_bg.wasm',url))});
const normalized=value=>JSON.parse(JSON.stringify(value));
const controls=['profile-extra-separate','profile-extra-interior','profile-extra-above'];
const pending=[];
const rows=profiles();
assert.equal(rows.length,22);
for(const {id,input,...ref} of rows){
 const raw=JSON.stringify(input);
 const windows=JSON.parse(execFileSync(exe,{input:raw+'\n',encoding:'utf8',maxBuffer:8*1024*1024}));
 let web;
 try{
  web={expected:JSON.parse(wasm.calculate(raw,0))};
 }catch(e){
  web={error:String(e)};
 }
 assert.deepEqual(normalized(windows),normalized(web),id);
 let points=0;
 for(const path of ref.expected?.paths??[]){
  assert(path.length&&path.every(p=>p.length===3&&p.every(Number.isFinite)),id);
  points+=path.length;
 }
 if(controls.includes(id)){
  assert(points>0);
  assert.deepEqual(normalized(windows),normalized(ref),id);
 }else{
  assert.deepEqual(windows,{error:'unsupported planar context'},id);
  const source=ref.error?{error:ref.error}:{paths:ref.expected.paths.length,points};
  pending.push({id,source,actual:windows.error,sha256:hash(JSON.stringify({id,input,...ref}))});
 }
}
assert.deepEqual(rows.filter(r=>controls.includes(r.id)).map(r=>r.id),controls);
assert.equal(pending.length,19);
assert.equal(pending.filter(r=>r.source.error).length,9);
const profile={controls,pending,sha256:hash(JSON.stringify(rows))};
console.log({tested,regression:regression.total,groups:summary.map(s=>s.passed),pending:pending.length});
const panels=[];
for(const name of ['choices','centers','cycles']){
 const row=run('panels',name);
 assert.equal(row.name,name);
 assert.equal(row.languages.length,10);
 if(name==='choices'){
  assert.deepEqual([row.cases,row.clicks,row.edits,row.fields,row.refusals,row.outputs],[32,323,37,303,15,105]);
 }else assert.deepEqual(row,prior.panels.find(p=>p.name===name));
 panels.push(row);
 console.log(name,row.cases);
}
checkTree();
assert.deepEqual(builds(root,exe),artifacts);
const report={base,entry,tested,summary,regression,profile,panels,artifacts};
if(record)writeFileSync(join(dir,file),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
else assert.deepEqual(report,read(file));
console.log({tested,scope:'F5 parcial'});
