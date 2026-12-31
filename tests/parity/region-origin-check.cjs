// Compare the underlying XYZ points and projection before CSSOM rounds any
// numbers. The viewport size observed after layout is an input, not a result.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const {createHash}=require('node:crypto');
const hash=b=>createHash('sha256').update(b).digest('hex');
const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const dir=path.resolve('artifacts/131/region-origin-handles/reference');
const raw=fs.readFileSync(path.join(dir,'report.json'));
assert.equal(hash(raw),'261fca1d9099f9c8ecfdd6c92f1502279644bdf8323c685b26a6f52636ff6754');
const reference=JSON.parse(raw);
const script=name=>hash(fs.readFileSync(path.join(__dirname,name+'.cjs'),'utf8').replaceAll('\r\n','\n'));
assert.equal(reference.sha,sha);
assert.equal(reference.script,script('region-origin-handles'));
assert.equal(reference.producer,script('assembly-reference'));
assert.deepEqual(reference.runs.map(r=>r.mode),['classic','landscape','portrait']);
execFileSync('git',['diff','--quiet',sha,'--','src','tests/auto'],{windowsHide:true});
const native=path.resolve('native/target/debug/examples/origin_handles.exe');
const out=path.resolve(process.env.OFICINA_REGION_FIELDS);
assert.equal(path.dirname(out),path.resolve('artifacts/131/region-live'));
assert.match(path.basename(out),/^run-\d+$/);
const wasm=fs.readFileSync(path.join(out,'origin_handles_web_bg.wasm'));
const {project_handles}=require(path.join(out,'origin_handles_web.cjs'));
function windows(data){
 const bytes=execFileSync(native,[],{input:Buffer.from(data.buffer),windowsHide:true});
 assert.equal(bytes.length%8,0);
 return Array.from({length:bytes.length/8},(_,i)=>bytes.readDoubleLE(8*i));
}
function web(data){
 return Array.from(project_handles(data));
}
const rows=[];
for(const r of reference.runs){
 assert.ok(r.passed&&!r.errors.length&&r.op==='parallel');
 assert.deepEqual(r.states.map(s=>s.state),['stop','pick','cancel']);
 for(const s of r.states){
  assert.equal(hash(fs.readFileSync(path.join(dir,s.shot.file))),s.shot.hash);
  assert.ok(s.same&&s.paused&&!s.playing&&!s.acknowledged&&!s.region&&!s.preview&&!s.points);
  assert.ok(s.hit.collision&&s.toolVisible&&s.quality==='detail'&&s.setup.offset==='G54');
  const a=s.setup,t=s.toolBounds;
  assert.deepEqual([a.mx,a.my,a.top,t.radius,t.top,a.geometry],[0,0,0,14,85,false]);
  const plane=a.ref==='stock'?['stock-top','stock-bottom'].indexOf(a.z):-1;
  const values=[...a.size,a.mx,a.my,a.top,a.bottom,t.radius,t.top,...s.rect.slice(2),...s.view,+s.picking,plane,a.point];
  assert.equal(values.length,20);
  assert.ok(values.every(Number.isFinite));
  const n=s.picking?18:0;
  const expected=s.samples.slice(1).flat();
  for(const h of s.handles.slice(0,n)){
   assert.equal(h.id,h.plane+':'+h.point);
   expected.push(+(h.plane==='stock-bottom'),h.point,...h.xyz,...h.projection,...h.anchor,+h.hidden,+(h.pressed==='true'));
  }
  assert.equal(expected.length,15+12*n);
  for(const [target,run] of Object.entries({windows,web})){
   const actual=run(new Float64Array(values));
   assert.equal(actual.length,expected.length);
   const minusZero=[];
   for(const [i,v] of actual.entries()){
    if(Object.is(v,-0))minusZero.push(i);
    // Reference data passed through JSON.stringify, which serializes -0 as 0.
    assert.equal(v===0?0:v,expected[i],r.mode+' '+s.state+' '+target+' '+i+' actual '+v+' main '+expected[i]);
   }
   rows.push({mode:r.mode,state:s.state,target,shot:s.shot.hash,n,minusZero,actual});
  }
 }
}
assert.equal(rows.length,18);
const result={sha,reference:hash(raw),windows:hash(fs.readFileSync(native)),wasm:hash(wasm),rows};
const count=rows.reduce((sum,r)=>sum+r.n,0);
assert.equal(count,108);
console.log(rows.length,'states,',count,'stock handles,',rows.reduce((sum,r)=>sum+r.actual.length,0),'values exact');
if(!process.argv.includes('--probe')){
 fs.writeFileSync(path.join(out,'handles.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});
}
