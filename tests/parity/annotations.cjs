// The oracle observes Canvas2D calls, not model-space estimates. Compare
// the semantic drawing instructions separately from whole-window pixels.
const fs=require('node:fs');
const {join}=require('node:path');
const {createHash}=require('node:crypto');
const assert=require('node:assert/strict');
const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const root='artifacts/131/overlays';
const oracle='artifacts/131/overlay-reference/verified';
const hash=b=>createHash('sha256').update(b).digest('hex');
function read(folder,file,expected){
 const b=fs.readFileSync(join(folder,file));
 if(expected)assert.equal(hash(b),expected);
 return JSON.parse(b.toString());
}
const manifest=read(oracle,'report.json','9dd4eccde9a5b5bd2d651099cbeb45cdd2145ffb94fcb287642142589783dff3');
assert.equal(manifest.sha,sha);
assert.equal(manifest.runs.length,3);
const native=process.argv.includes('--native');
const recovery=!native&&process.argv.includes('--recovery');
const web=native?null:read(root,'report.json');
if(web){
 assert.equal(web.sha,sha);
 assert.equal(web.assets['/labels'],'4d59199834e7439c67ea4949407639961060b21b173833f566eb60ac6fd8f5af');
 if(recovery){
  const extra=read(root,'recovery.json');
  assert.equal(extra.sha,sha);assert.deepEqual(extra.assets,web.assets);
  web.runs.push(...extra.runs);
 }
}
const rows=[];
for(const run of manifest.runs){
 const source=read(oracle,run.file,run.hash);
 const {ops,labels}=source;
 const mode=run.mode;
 assert.equal(ops.length,27);assert.equal(labels.length,3);
 for(const t of ['windows',...(!native?['auto','absent']:[]),...(recovery?['null','device']:[])]){
  const b=fs.readFileSync(join(root,t+'-'+mode+'-draft.lines'));
  const digest=hash(b);
  if(t!=='windows'){
   const row=web.runs.find(r=>r.mode===mode&&r.route===t);
   assert.ok(row.passed);assert.equal(digest,row.traces[0].lines);
  }
  let index=54*38;
  function num(){
   const v=b.readDoubleLE(index);index+=8;assert.ok(Number.isFinite(v));return v;
  }
  function color(){const n=b.subarray(index,index+3);index+=3;return '#'+n.toString('hex')+'ff'}
  function text(){
   const end=b.indexOf(0,index);assert.ok(end>index);
   const s=b.toString('utf8',index,end);index=end+1;return s;
  }
  const errors=[],widths=[];
  function compare(tag,values){
   values.forEach((want,i)=>{
    const got=num();
    if(got!==want)errors.push({tag,i,got,want,abs:Math.abs(got-want),f32:Math.fround(got)!==Math.fround(want)});
   });
  }
  for(const label of labels){
   compare('plane',label.vertices.flat());
   compare('leader',label.anchor.concat(label.end));
   compare('box',label.rect);
   const op=ops[label.textIndex];
   const advance=num();
   if(advance!==op.metrics.width)widths.push({name:op.text,want:op.metrics.width,advance});
   assert.equal(color(),op.color);
   assert.equal(text(),op.text);
  }
  for(let i=0;i<3;i++){
   const tip=ops[15+3*i].path[1].slice(1);
   const head=ops[16+3*i].path.slice(1,3).flatMap(p=>p.slice(1));
   compare('axis',tip);compare('arrow',head);
   assert.equal(color(),ops[17+3*i].color);assert.equal(text(),ops[17+3*i].text);
  }
  compare('zero',ops[24].path[0].slice(1,3));
  assert.equal(text(),ops[26].text);
  assert.equal(index,b.length);
  rows.push({mode,target:t,delta:errors.length,f32:errors.filter(e=>e.f32).length,
    max:Math.max(0,...errors.map(x=>x.abs)),advance:widths.length,errors,widths,digest});
 }
}
console.table(rows.map(({errors,widths,digest,...r})=>r));
if(rows.some(r=>r.delta||r.advance)){
 const r=rows.find(r=>r.delta||r.advance);
 console.log(JSON.stringify({first:r.errors.slice(0,3),widths:r.widths}));
}
fs.writeFileSync(join(root,native?'planes-windows.json':recovery?'planes-recovery.json':'planes.json'),JSON.stringify({sha,rows},null,2)+'\n');
if(!process.argv.includes('--measure'))assert.ok(rows.every(r=>!r.delta&&!r.advance),'overlay coordinate or metrics mismatch');
