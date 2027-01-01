// @ts-check
// Recheck the locally retained F1 controls without rebuilding or replacing any input.
'use strict';
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {createHash}=require('node:crypto');
const {readFileSync}=require('node:fs');
const path='artifacts/131/';
const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const code='9238876973d6061f2350a79666275ff09437c8fc';
const git=(...args)=>execFileSync('git',args,{windowsHide:true});
git('diff','--quiet',sha,'--','src','tests/auto','tests/browser','tests/helpers','scripts/build','package.json','package-lock.json');
git('diff','--quiet',code,'--','native','cam-core');
function sealed(file,digest){
 const raw=readFileSync(path+file);
 assert.equal(createHash('sha256').update(raw).digest('hex'),digest,file);
 return raw;
}
function json(file,digest){
 return JSON.parse(sealed(file,digest).toString('utf8'));
}
const inventory='f1-inventory-QMYkLx/';
const index=json(inventory+'report.json','2b25590547fde7d8ffbe769eb8cf2faeb7177083ca77db81fef2932f612d9f6e');
assert.equal(index.reference,sha);
assert.deepEqual(index.pending,[]);
assert.deepEqual([index.matrix.total,index.tests.total,index.fields.total],[6818,3907,685]);
for(const [file,digest] of Object.entries(index.hashes))sealed(inventory+file,digest);
const prefs=json('f1-preferences-02/report.json','ce6a468269b10c44f2db983302b977c2a2baa97f59e151213455356c4891f6f7');
assert.equal(prefs.sha,sha);
assert.deepEqual(prefs.native,prefs.web);
assert.equal(prefs.web.fields,233);
const languages=Object.values(prefs.counts).reduce((a,b)=>a+b,0);
assert.equal(languages,5739);
const tools=json('f1-tools/run-1.json','f104225ad6c675e93feab576071f4bdf7ea496a38e5c24e1b5c2438ea2ee039c');
assert.equal(tools.sha,sha);
assert.equal(tools.bundle,prefs.app);
assert.deepEqual([tools.events,tools.refusals,tools.tools,tools.presets],[688,272,29,116]);
const counts={languages,tools:tools.events};
for(const [name,dir,hash,count] of [
 ['program','f1-program-3x57xx/','9311e038f964e5eb2e0723f4bd1771f57ab1ba18d7591dd94ad0e93cc5554a30',615],
 ['drafts','f1-drafts-wGujVX/','f4064c9becaf8c00a2ba481bb662768358613eb22b00639968a04546da744d2d',307],
 ['calculation','f1-calculation-5Va4gc/','c57fc9fa4dd03d461364fd2989dca03545007c83f66b2f8d4da45c590e2397ca',280]
]){
 const r=json(dir+'report.json',hash);
 assert.equal(r.sha,sha);
 assert.equal(r.cases??r.total,count);
 if(r.input)sealed(dir+'input.json',r.input);
 else sealed(dir+'cases.txt','336dbf245a3d16def9694680b6b557b4fbffea791f8ee614dae8dee1ccd6a12b');
 for(const target of ['reference','native','web']){
  assert.equal(r[target],r.reference);
  sealed(dir+target+(r.input?'.json':'.txt'),r.reference);
 }
 counts[name]=count;
}

const dir='face-reopen/run-5/';
const trace=json(dir+'selection.json','50b514b565b1473b61b4d6327df49175907c0b3c37bfbef3a04ca29c98cd023f');
const original=json('f1-selection/reference.json',trace.reference);
const measure=json(dir+'measure.json','222e1dba91e9da781eade9abf630d397df4487bc835116b5397c207d86a0a00c');
const web=json(dir+'web.json',measure.web);
for(const report of [measure,web,original])assert.equal(report.sha,sha);
assert.equal(original.bundle,prefs.app);
assert.equal(measure.divergent,0);
assert.equal(measure.runs.length,6);
assert.equal(trace.runs.length,6);
const unchecked='65551680329d12cbc81a518c877a2b7748485cd983f7586593d155ca5e7ca84e';
sealed('f1-selection/unchecked.ofcam',unchecked);
let openings=0,selection=0;
for(const mode of ['classic','landscape','portrait']){
 const w=web.runs.find(r=>r.mode===mode);
 assert.equal(w.backend,mode==='portrait'?'Gl':'BrowserWebGpu');
 assert.equal(w.save.hash,w.save.recovery);
 sealed(dir+'command_web_bg.wasm',w.save.build.wasm);
 const source=original.runs.find(r=>r.mode===mode);
 for(const target of ['native','web']){
  const run=measure.runs.find(r=>r.mode===mode&&r.route===target);
  assert.equal(run.source.hash,original.saved);
  sealed(dir+mode+'-saved.'+target+'.ofcam',original.saved);
  for(const s of run.states){
   assert.deepEqual([s.differences.length,s.values.length,s.text.length],[0,72,12]);
   openings++;
  }
  const check=trace.runs.find(r=>r.mode===mode&&r.target===target);
  sealed(dir+mode+'.selection.'+target+'.txt',check.log);
  assert.deepEqual(check.rows.map(r=>r.stage),source.states.map(s=>s.stage));
  for(const [i,row] of check.rows.entries()){
   const filename=dir+mode+'-'+row.stage+'.selection.'+target;
   const state=source.states[i];
   assert.equal(row.copy,state.checked?original.saved:unchecked);
   sealed(filename+'.ofcam',row.copy);
   const visible=sealed(filename+'.preview',row.view).length>0;
   assert.equal(visible,state.checked&&!!state.paths);
   selection++;
  }
 }
}
assert.deepEqual([openings,selection],[46,48]);
console.log({sha,code,counts,openings,selection,divergent:measure.divergent});
