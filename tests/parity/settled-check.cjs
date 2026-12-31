// Compare the admitted operation both before and after the WebGL path settles.
// Keep the first references and all full-screen failures. Never wait for a
// hard-coded number of frames as the only evidence of renderer readiness.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {join}=require('node:path');
const {createHash}=require('node:crypto');
const {compare}=require('./add-check.cjs');
const root=join(__dirname,'../../artifacts/131');
const hash=b=>createHash('sha256').update(b).digest('hex');
function read(dir,file,digest) {
  const b=fs.readFileSync(join(root,dir,file));
  assert.equal(hash(b),digest);
  return b;
}
const ref='path-visibility/reference';
const digest='6146ef796ca5456c9acc594be591af4626873be7a2e54c355aa86416d881babe';
const oracle=JSON.parse(read(ref,'report.json',digest));
assert.equal(oracle.sha,'fe9df17bdc9875d3366f924650b79fb10d4da0c5');
const current='default-frame';
const inputs=[
  [current,'53b17bd18315bf34893100cd8cb6a3cd68f18b4f8c6d00a87646156957058570'],
  ['save-frame','3c1742ad2e819fe60a0ba6fd7b8d0c17ae1d1e32e842a4ef0caccab534c25f95']
];
const web=inputs.map(([dir,d])=>JSON.parse(read(dir,'report.json',d)));
const native=JSON.parse(read(current,'visual.json','365e2e3fa7ac68dc235f947028128a919481b7ad5c724890149b74f7f51de49c'));
const report={sha:oracle.sha,source:digest,inputs,results:[]};
for(const r of oracle.runs) {
  assert.ok(r.passed && !r.errors.length && r.network===0);
  const saved=r.observations.filter(o=>o.stage==='saved');
  assert.deepEqual(saved.map(x=>x.label),['2f','250ms','1500ms']);
  const [start,ready,stable]=saved;
  assert.equal(start.state.preparation,'pending');
  assert.equal(start.state.renderer,null);
  for(const obs of saved) {
    const s=obs.state;
    assert.deepEqual([s.showPath,s.selected,s.selectedOperationId,s.entryPoints,s.paths.length,s.paths[0].diameter],
      [true,true,1,146,1,r.d]);
    if(obs!==start)assert.deepEqual([s.preparation,s.renderer],['demand','webgl']);
  }
  assert.equal(ready.canvas.rgba,stable.canvas.rgba);
  assert.equal(ready.screen.rgba,stable.screen.rgba);
  const [before,after]=[start,stable].map(x=>read(ref,x.prefix+'.png',x.screen.hash));
  const index=r.d===4?0:1;
  const [dir]=inputs[index], batch=web[index];
  assert.equal(batch.sha,oracle.sha);
  function record(engine,image){
    const delta=target=>compare(target,image,stable.state.rect);
    report.results.push({mode:r.mode,d:r.d,engine,hash:hash(image),
      prior:r.prior.saved.rgba===stable.screen.rgba?'stable':'transient',
      transient:delta(before),settled:delta(after)});
  }
  for(const run of batch.runs.filter(run=>run.mode===r.mode)){
    assert.ok(run.passed);
    const shot=index?run.added.after:run.pristine.saved;
    record(run.backend,read(dir,shot.file,shot.hash));
  }
  if(index===0){
    const capture=native.frames.find(v=>v.mode===r.mode&&v.engine==='windows'&&v.step==='saved');
    record('windows',read(current,'windows-'+r.mode+'-saved.png',capture.actual));
  }
}
assert.equal(report.results.length,15);
const contents=Buffer.from(JSON.stringify(report,null,2)+'\n');
const target=join(root,current,'settled.json');
if(fs.existsSync(target))assert.ok(contents.equals(fs.readFileSync(target)));
else fs.writeFileSync(target,contents,{flag:'wx'});
console.log(hash(contents),report.results.map(x=>[x.mode,x.d,x.engine,x.prior,x.transient.buttonChanged,x.settled.buttonChanged]));
if(!process.argv.includes('--measure'))assert.ok(report.results.every(x=>!x.settled.changed));
