// @ts-check
// Compare observable decisions and exact output bytes. The selection trace is independent of Rust.
'use strict';
const assert=require('node:assert/strict');
const {readFileSync,writeFileSync}=require('node:fs');
const {join}=require('node:path');
const {createHash}=require('node:crypto');
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const root='artifacts/131';
const number=process.env.OFICINA_REOPEN_RUN;
assert.match(number??'',/^[1-9]\d*$/);
const dir=join(root,'face-reopen','run-'+number);
const trace=readFileSync(join(root,'f1-selection/reference.json'));
assert.equal(hash(trace),'4c6b9a66a845c1ed6daded686c4d5787bbb2d6ca3a8787c65253369315e26aec');
const report={reference:hash(trace),runs:[]};
const read=file=>readFileSync(join(dir,file));
for(const {mode,states} of JSON.parse(trace).runs){
 const preview=readFileSync(join(root,'save-dock',mode+'-draft.oracle'));
 for(const target of ['native','web']){
  const log=read(mode+'.selection.'+target+'.txt');
  const lines=log.toString().trimEnd().split(/\r?\n/);
  assert.equal(lines.length,states.length);
  const rows=[];
  for(const [i,s] of states.entries()){
   const ready=s.paths!==null;
   const key=mode+'-'+s.stage+'.selection.'+target;
   assert.equal(s.simulate,s.export);
   assert.equal(s.selectedOperationId,null);
   assert.equal(s.editingId,null);
   assert.equal(s.selected,s.checked);
   assert.equal(lines[i],[s.stage,s.checked,s.revision,s.version,s.pressed,s.state,s.simulate,ready,
    s.summary,s.timing,s.estimate].join('|'),key);
   const copy=hash(read(key+'.ofcam'));
   const view=read(key+'.preview');
   assert.equal(copy,s.copy,key);
   assert.ok(view.equals(ready && s.checked?preview:Buffer.alloc(0)),key);
   rows.push({stage:s.stage,copy,view:hash(view)});
  }
  console.log(mode,target,lines.length,'passed');
  report.runs.push({mode,target,log:hash(log),rows});
 }
}
const body=JSON.stringify(report,null,2)+'\n';
writeFileSync(join(dir,'selection.json'),body,{flag:'wx'});
console.log(hash(body));
