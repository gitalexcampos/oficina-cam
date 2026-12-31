// Compare projected paths from the live egui probe against the actual
// Canvas2D calls. No raster tolerance follows from agreement on endpoints.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {createHash}=require('node:crypto');
const {join}=require('node:path');
const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const base='artifacts/131/grid-reference/reference';
const overlays=process.argv.includes('--overlays');
const out=overlays?'artifacts/131/overlays':'artifacts/131/guides';
const digest=b=>createHash('sha256').update(b).digest('hex');
const json=(folder,f,hash)=>{
 const b=fs.readFileSync(join(folder,f));
 if(hash)assert.equal(digest(b),hash);
 return JSON.parse(b.toString());
};
const manifest=json(base,'report.json','2e5c7b0926a30e769590977e35937889a04d6cf55fd2b6e193d3877674ca9d1e');
assert.equal(manifest.sha,sha);
assert.equal(manifest.runs.length,3);
const suite=json(out,'report.json');
assert.equal(suite.sha,sha);
const recovery=process.argv.includes('--recovery');
if(recovery){
 const extra=json(out,'recovery.json');
 assert.equal(extra.sha,sha);
 assert.deepEqual(extra.assets,suite.assets);
 suite.runs.push(...extra.runs);
}
const rows=[];
for(const run of manifest.runs){
 const source=json(base,run.file,run.hash);
 assert.deepEqual(source.order,['grid','model','stock','paths']);
 assert.equal(source.form.diameter,6.5);
 assert.equal(source.grid.length,42);
 assert.equal(source.stock.length,12);
 const expected=source.grid.concat(source.stock);
 const mode=run.mode;
 for(const target of ['windows','auto','absent',...(recovery?['null','device']:[])]){
  const control=suite.runs.find(r=>r.mode===mode&&r.route===target);
  if(target!=='windows')assert.ok(control?.passed);
  const lines=['draft','edit','invalid'].map((stage,i)=>{
   const b=fs.readFileSync(join(out,target+'-'+mode+'-'+stage+'.lines'));
   if(overlays)assert.ok(b.length>54*38);else assert.equal(b.length,54*38);
   if(control)assert.equal(digest(b),control.traces[i].lines);
   return b.subarray(0,54*38);
  });
  const [draft,edit,invalid]=lines;
  assert.ok(!draft.equals(edit)&&!edit.equals(invalid)&&!invalid.equals(draft),'expected framing changes');
  let maxError=0,different=0,f32Different=0;
  expected.forEach((line,i)=>{
   const offset=i*38;
   assert.equal(line.width,1);
   assert.deepEqual(line.transform,[1,0,0,1,0,0]);
   assert.equal(line.dashOffset,0);
   assert.equal('#'+draft.subarray(offset+32,offset+36).toString('hex'),line.color);
   assert.deepEqual(Array.from(draft.subarray(offset+36,offset+38)),line.dash.length?line.dash:[0,0]);
   [...line.a,...line.b].forEach((value,j)=>{
    const n=draft.readDoubleLE(offset+8*j);
    assert.ok(Number.isFinite(n));
    if(n!==value)different++;
    if(Math.fround(n)!==Math.fround(value))f32Different++;
    maxError=Math.max(maxError,Math.abs(n-value));
   });
  });
  rows.push({mode,target,different,f32Different,maxError,sha256:lines.map(digest)});
 }
}
console.table(rows.map(({sha256,...r})=>r));
const report={sha,rows};
fs.writeFileSync(join(out,recovery?'strokes-recovery.json':'strokes.json'),JSON.stringify(report,null,2)+'\n');
assert.ok(rows.every(r=>r.f32Different===0),'coordinate mismatch at egui precision');
if(!process.argv.includes('--measure'))assert.ok(rows.every(r=>r.different===0),'projected f64 mismatch');
