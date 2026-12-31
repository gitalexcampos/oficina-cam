// Supplement to the unmasked comparison. Locate the two unobstructed
// mouse instructions against the dark viewport. Do not assert font parity.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {join,resolve,dirname}=require('node:path');
const {createHash}=require('node:crypto');
const {PNG}=require(join(dirname(require.resolve('playwright-core/package.json')),'lib/utilsBundle.js'));
const dir=resolve(process.env.OFICINA_REGION_FIELDS);
assert.equal(dirname(dir),resolve('artifacts/131/region-live'));
assert.match(dir.slice(dirname(dir).length+1),/^run-\d+$/);
const ref=resolve('artifacts/131/region-drag/reference');
const hash=b=>createHash('sha256').update(b).digest('hex');
const raw=fs.readFileSync(join(ref,'report.json'));
assert.equal(hash(raw),'30b6382babdd6a9cd48e03557572317ac9cd3883d957625b038d24badde23fc6');
const report=JSON.parse(raw);
const probe=process.argv.includes('--probe');
const rows=[];
function sample(png,x0,y0,box){
 const [x,y,width,height]=box.map(Math.round);
 const xs=[],ys=[];
 for(let j=y;j<y+height;j++)for(let i=x;i<x+width;i++){
  const u=x0+i,v=y0+j;
  assert.ok(u>=0&&v>=0&&u<png.width&&v<png.height);
  const z=4*(v*png.width+u);
  // Threshold strictly between the brightest base (#303336)
  // and the full instruction color (#a5afbb).
  if(png.data[z+1]>=100){xs.push(i);ys.push(j)}
 }
 return xs.length?[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys),xs.length]:null;
}
for(const r of report.runs){
 const s=r.states[0],hints=r.hints;
 assert.equal(s.state,'advance');
 const [x0,y0]=s.rect.map(Math.round);
 const h=Math.round(s.rect[3]);
 const src=fs.readFileSync(join(ref,s.shot.file));
 assert.equal(hash(src),s.shot.hash);
 const left=PNG.sync.read(src);
 const classic=hints.mouse.visible;
 // Tablet timeline covers the same row in portrait. Its final ten
 // unobstructed pixels and the left gutter are not a complete visibility test.
 const boxes=classic?[0,2].map(i=>{
  const [,x,y,w,h]=hints.mouse.ranges[i];
  return [x-2,y+s.rect[1]-y0,w+4,h];
 }):[r.mode==='landscape'?[12,h-26,110,14]:[12,h-10,110,9]];
 for(const route of ['native','web','gl','absent']){
  const file=r.mode+'-advance.'+route+'.png';
  if(probe&&!fs.existsSync(join(dir,file)))continue;
  const candidate=PNG.sync.read(fs.readFileSync(join(dir,file)));
  const reference=boxes.map(b=>sample(left,x0,y0,b));
  const actual=boxes.map(b=>sample(candidate,0,0,b));
  rows.push({file,boxes,reference,actual});
  if(probe)console.log(file,JSON.stringify([reference,actual]));
  for(let i=0;i<boxes.length;i++){
   assert.equal(!!reference[i],classic);
   assert.equal(!!actual[i],classic);
  }
 }
}
if(!probe){
 assert.equal(rows.length,12);
 fs.writeFileSync(join(dir,'hint-positions.json'),JSON.stringify(rows,null,2)+'\n',{flag:'wx'});
 console.log(rows.length,'instruction visibility observations');
}
