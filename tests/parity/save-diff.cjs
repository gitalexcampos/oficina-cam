// Full RGBA screens and original button rectangles, without masks or scaling.
// --measure only relaxes the final visual verdict. --compare writes before pairs.
'use strict';
const fs=require('node:fs');
const {join,resolve,dirname}=require('node:path');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {PNG}=require(join(dirname(require.resolve('playwright-core/package.json')),'lib/utilsBundle.js'));
const {compare}=require('./add-check.cjs');
const root=resolve(__dirname,'../../artifacts/131');
const base=join(root,'save-copy/reference'),out=join(root,'save-dock');
const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const reportHash='34cdea15873218f8af756c6177910855d7349ebfea93773d0264750e5354ae3b';
const hash=b=>createHash('sha256').update(b).digest('hex');
const modes={classic:[1440,900],landscape:[1024,768],portrait:[768,1024]};
const pairRoute={classic:'windows',landscape:'auto',portrait:'absent'};
function verified(name,digest){
 const bytes=fs.readFileSync(join(base,name));
 assert.equal(hash(bytes),digest,'reference changed: '+name);
 return bytes;
}
function references(){
 const manifest=JSON.parse(verified('report.json',reportHash));
 assert.equal(manifest.sha,sha);
 const frames=[];
 for(const [mode,viewport] of Object.entries(modes)){
  const run=manifest.runs.find(r=>r.variant===mode);
  assert.ok(run?.passed);
  assert.deepEqual([run.width,run.height],viewport);
  assert.equal(run.blocked,0);
  assert.deepEqual(run.errors,[]);
  const stages=mode==='classic'?['before','cancelled']:['added','before','cancelled'];
  // Verify the entire frozen manifest, including the states outside this comparison.
  for(const meta of run.records){
   const stage=meta.stage,name=mode+'-'+stage;
   const ref=JSON.parse(verified(name+'.json',meta.digest));
   assert.deepEqual([ref.sha,ref.bundle,ref.variant,ref.stage,ref.viewport,ref.dpr,ref.offline],
    [sha,manifest.bundle,mode,stage,viewport,1,true]);
   assert.equal(ref.png,meta.png);
   const image=verified(name+'.png',ref.png);
   assert.deepEqual(ref.crops,meta.crops);
   for(const [key,crop] of Object.entries(meta.crops))verified(name+'-'+key+'.png',crop.hash);
   if(!stages.includes(stage))continue;
   const target=stage==='added'?'project':'save';
   const button=ref.nodes[target];
   assert.ok(button.visible&&!button.disabled&&button.hitGrid[4],name);
   assert.deepEqual(button.box,meta[target]);
   assert.equal(ref.project.document.hash,manifest.committed);
   const decoded=PNG.sync.read(image);
   assert.deepEqual([decoded.width,decoded.height],viewport);
   frames.push({mode,stage,name,target,rect:button.box,image,meta});
  }
  assert.deepEqual(frames.filter(f=>f.mode===mode).map(f=>f.stage),stages);
 }
 assert.equal(frames.length,8);
 return frames;
}
function pair(left,right){
 const a=PNG.sync.read(left),b=PNG.sync.read(right);
 const {width,height}=a;
 assert.deepEqual([b.width,b.height],[width,height]);
 const canvas=new PNG({width:2*width,height});
 PNG.bitblt(a,canvas,0,0,width,height,0,0);
 PNG.bitblt(b,canvas,0,0,width,height,width,0);
 return PNG.sync.write(canvas);
}
function main(){
 const outputs=new Map();
 const report={sha,referenceReport:reportHash,runs:[],pairs:[]};
 for(const {mode,stage,name,target,rect,image,meta} of references()){
  for(const backend of ['windows','auto','absent']){
   const file=backend+'-'+name+'.png';
   const actual=fs.readFileSync(join(out,file));
   const diff=compare(image,actual,rect);
   const view=JSON.parse(fs.readFileSync(join(root,'ref-'+mode,'07-committed.json')));
   assert.equal(view.sha,sha);
   const viewBox=view.fields.find(f=>f.id==='view').box;
   const status=JSON.parse(verified(name+'.json',meta.digest)).nodes.autosave;
   const area=box=>{
    const {buttonPixels:pixels,buttonChanged:changed}=compare(image,actual,box);
    return {pixels,changed};
   };
   const scene=stage==='added'?null:area(viewBox);
   const footer=stage==='added'?null:area(status.box);
   assert.ok(diff.buttonPixels>0,file);
   const record={backend,mode,stage,target,rect,file,hash:hash(actual),
    reference:name+'.png',referenceHash:meta.png,referenceJsonHash:meta.digest,scene,footer,
    diff,buttonMatch:diff.buttonChanged===0,match:diff.changed===0};
   report.runs.push(record);
   console.log(file,'screen',diff.changed,'/',diff.pixels,'button',diff.buttonChanged,'/',diff.buttonPixels);
   if(stage==='before'&&backend===pairRoute[mode]){
    const filename='pair-'+mode+'.png';
    if(process.argv.includes('--compare')||fs.existsSync(join(out,filename))){
     const bytes=pair(image,actual);
     report.pairs.push({mode,backend,file:filename,hash:hash(bytes),left:record.reference,right:file});
     outputs.set(filename,bytes);
    }
   }
  }
 }
 assert.equal(report.runs.length,24);
 if(process.argv.includes('--compare'))assert.equal(report.pairs.length,3);
 report.match=report.runs.every(r=>r.match);
 report.buttonMatch=report.runs.every(r=>r.buttonMatch);
 outputs.set('diff.json',Buffer.from(JSON.stringify(report,null,2)+'\n'));
 // Keep previous evidence intact. A strict rerun may reuse identical measurements.
 for(const [file,bytes] of outputs){
  const path=join(out,file);
  if(fs.existsSync(path))assert.ok(fs.readFileSync(path).equals(bytes),'existing evidence differs: '+file);
 }
 for(const [file,bytes] of outputs){
  const path=join(out,file);
  if(!fs.existsSync(path))fs.writeFileSync(path,bytes,{flag:'wx'});
  console.log(file,hash(bytes));
 }
 console.log('full-screen match',report.match,'button match',report.buttonMatch);
 if(!process.argv.includes('--measure'))assert.ok(report.match,'visual parity failed');
}
if(require.main===module)main();
module.exports={references};
