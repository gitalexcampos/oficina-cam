// The reference changes its caption before ResizeObserver moves the panel.
// Keep the transient DOM measurement. Match the settled panel from the real
// screenshots against a separately captured DOM box after two animation frames.
'use strict';
const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');
module.exports=({hash,ref,PNG,reference})=>{
 const read=(dir,sha)=>{
  const bytes=readFileSync('artifacts/131/'+dir+'/reference/report.json');
  assert.equal(hash(bytes),sha);
  const r=JSON.parse(bytes);
  assert.equal(r.sha,reference.sha);
  assert.equal(r.bundle,reference.bundle);
  assert.equal(r.browser,reference.browser);
  return mode=>r.runs.find(v=>v.mode===mode).states[0];
 };
 const timeline=read('detail-timeline','b13a011c069fad0db87051ceb23ae22e6cc94d9942d80350af9787afa513b7e8');
 const panel=read('detail-panel','aae627c9e9e6263e9060c880ff707596ed45c15e03c71c4def80dd3a7b957bc8');
 const result=new Map();
 for(const r of reference.runs){
  const t=timeline(r.mode),p=panel(r.mode);
  assert.equal(t.state,'pause');
  assert.equal(t.shot.hash,p.shot.hash);
  assert.equal(t.shot.file,r.mode+'-pause.png');
  const bytes=readFileSync('artifacts/131/detail-timeline/reference/'+t.shot.file);
  assert.equal(hash(bytes),t.shot.hash);
  const before=PNG.sync.read(bytes);
  const [left,top,w,h]=t.boxes[0];
  const [sx,sy,sw,sh]=p.speed;
  for(const series of r.series){
   const raw=ref(series.id+'-pause.png');
   assert.equal(hash(raw),series.pause);
   const image=PNG.sync.read(raw);
   assert.deepEqual([image.width,image.height],[before.width,before.height]);
   let matched=0;
   for(let y=top;y<top+h;y++)for(let x=left;x<left+w;x++){
    // Only the reference-to-reference placement check varies the selector.
    // The candidate-to-reference comparison always measures every pixel.
    if(series.speed!==p.multiplier&&x>=sx&&x<sx+sw&&y>=sy&&y<sy+sh)continue;
    const idx=(image.width*y+x)*4;
    assert.equal(image.data.readUInt32LE(idx),before.data.readUInt32LE(idx),series.id+' panel position');
    matched++;
   }
   const [,reset,box]=series.frames.at(-1).boxes;
   const dy=box[1]-top;
   assert.deepEqual(box,[left,top+dy,w,h]);
   assert.deepEqual(reset,t.boxes[3].map((v,n)=>n===1?v+dy:v));
   assert.equal(box[1],series.frames[1].boxes[2][1]);
   result.set(series.id,{boxes:[...t.boxes[3],...t.boxes[0]],preResizeOffset:dy,matched,source:t.shot.hash});
  }
 }
 return result;
};
