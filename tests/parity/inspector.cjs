// Entire viewport comparison, plus a narrower decision about path changes.
// The narrower check does not waive differences in the complete image.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {join,dirname}=require('node:path');
const {createHash}=require('node:crypto');
const {PNG}=require(join(dirname(require.resolve('playwright-core/package.json')),'lib/utilsBundle.js'));
const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const overlays=process.argv.includes('--overlays');
const guided=overlays||process.argv.includes('--guides');
const dir=overlays?'artifacts/131/overlays':guided?'artifacts/131/guides':'artifacts/131/inspector';
const ref='artifacts/131/generate-control/measured';
const camera='artifacts/131/scene-reference/reference';
const hash=b=>createHash('sha256').update(b).digest('hex');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const runs=read(join(dir,'report.json'));
const recovery=process.argv.includes('--recovery');
if(recovery){
 const extra=read(join(dir,'recovery.json'));
 assert.deepEqual(extra.assets,runs.assets);
 assert.equal(extra.sha,sha);
 assert.ok(extra.runs.length===6&&extra.runs.every(r=>r.passed&&r.backend==='Gl'));
 runs.runs.push(...extra.runs);
}
const files={};
function png(p,expected){
 const bytes=fs.readFileSync(p);
 files[p.replaceAll('\\','/')]=hash(bytes);
 if(expected)assert.equal(files[p.replaceAll('\\','/')],expected);
 return PNG.sync.read(bytes);
}
function comparison(a,b,[x,y,w,h]){
 assert.equal(a.width,b.width);assert.equal(a.height,b.height);
 assert.ok(x>=0&&y>=0&&x+w<=a.width&&y+h<=a.height);
 const left=new Uint32Array(a.data.buffer,a.data.byteOffset,a.data.length/4);
 const right=new Uint32Array(b.data.buffer,b.data.byteOffset,b.data.length/4);
 let count=0;
 for(let r=y;r<y+h;r++)for(let col=x;col<x+w;col++){
  const i=r*a.width+col;
  if(left[i]!==right[i])count++;
 }
 return count;
}
assert.equal(runs.sha,sha);
assert.ok(runs.runs.length===(recovery?12:6)&&runs.runs.every(r=>r.passed));
const rows=[];
for(const mode of ['classic','landscape','portrait']){
 const scene=read(join(camera,mode+'-preview.json'));
 const meta=read(join(ref,mode+'-after.json'));
 assert.equal(scene.sha,sha);assert.equal(meta.sha,sha);assert.equal(meta.dpr,1);
 const view=[...scene.view.box.slice(0,2).map(Math.round),...scene.model.size];
 const control=png(join(ref,mode+'-after.png'),meta.png);
 const screen=[0,0,...meta.viewport];
 for(const target of ['windows','auto','absent',...(recovery?['null','device']:[])]){
  const capture=runs.runs.find(r=>r.mode===mode&&r.route===target);
  const grab=(name,digest)=>png(join(dir,target+'-'+mode+name+'.png'),digest);
  const before=grab('',capture?.traces[0].image);
  const valid=grab('-draft',capture?.traces[0].afterImage);
  const edit=grab('-edit',capture?.traces[1].afterImage);
  const invalid=grab('-invalid',capture?.traces[2].afterImage);
  // When framing follows input, compare each click with its own pre-click state.
  const clear=guided?grab('-invalid-before',capture?.traces[2].preClick):before;
  const next=guided?grab('-edit-before',capture?.traces[1].preClick):before;
  const row={mode,target,view,screenDelta:comparison(control,valid,screen),
   viewDelta:comparison(control,valid,view),painted:comparison(before,valid,view),
   changed:comparison(valid,edit,view),editPainted:comparison(next,edit,view),residue:comparison(clear,invalid,view)};
  rows.push(row);
 }
}
console.table(rows.map(({view,...row})=>row));
fs.writeFileSync(join(dir,recovery?'recovery-comparison.json':'comparison.json'),JSON.stringify({sha,files,rows},null,2)+'\n');
assert.ok(rows.every(r=>r.painted>0&&r.editPainted>0&&r.changed>0&&r.residue===0),'trajectory activation, invalidation or replacement');
if(!process.argv.includes('--measure'))assert.ok(rows.every(r=>r.screenDelta===0),'strict screen comparison failed');
