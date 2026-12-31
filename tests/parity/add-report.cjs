// Read-only strict comparator of the two-frame inclusion probes across targets.
// --measure prints pixel deltas without changing the strict verdict in the report.
'use strict';
const {references,compare}=require('./add-check.cjs');
const fs=require('node:fs');
const {join,resolve,dirname}=require('node:path');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {PNG}=require(join(dirname(require.resolve('playwright-core/package.json')),'lib/utilsBundle.js'));
const root=resolve('artifacts/131');
const timing=process.argv.includes('--status');
const dir=join(root,timing?'status':'add-checkpoint');
const hash=b=>createHash('sha256').update(b).digest('hex');
const report=JSON.parse(fs.readFileSync(join(dir,'report.json')));
const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
assert.equal(report.sha,sha);
assert.equal(report.runs.length,18);
const read=(path,expected)=>{
 const data=fs.readFileSync(path);
 if(expected)assert.equal(hash(data),expected);
 return data;
};
// Keep both experiments, including the failed early images in two browser runs.
// Require the *same* late image at every interval without any pixel mask.
function stable(mode,after){
 let first;
 for(const [name,digest] of [
  ['frames','f5c0699aba9a6d29325c2aa677ed32dfd92aee2d845597ca817786fe739155b2'],
  ['frames-repeat','2fae47ab1442d9ebc5217873154852da5bca9fd2ea54a47c97f2324fc7e7d87a']
 ]){
  const base=join(root,'add-reference',name);
  const r=JSON.parse(read(join(base,'report.json'),digest));
  assert.equal(r.sha,sha);
  const run=r.runs.find(x=>x.variant===mode);
  assert.equal(run.blocked,0);
  assert.deepEqual(run.errors,[]);
  for(const ms of [300,1200,3000]){
   const tag='frame-'+ms;
   const record=run.records.find(i=>i.stage===tag);
   const path=join(base,mode+'-'+tag);
   const data=JSON.parse(read(path+'.json',record.digest));
   assert.deepEqual(data.state,after.data.state);
   assert.deepEqual(data.entry,after.data.entry);
   assert.equal(data.message,after.data.message);
   assert.equal(data.png,record.png);
   const image=read(path+'.png',record.png);
   if(first)assert.ok(image.equals(first));
   else first=image;
  }
 }
 return first;
}
const evidence={sha,webReport:hash(read(join(dir,'report.json'))),runs:[]};
const modes=['classic','landscape','portrait'];
for(const [i,mode] of modes.entries())for(const scenario of ['ready','pending','invalid']){
 const {before,after,expected}=references(mode,scenario);
 const stableImage=scenario==='ready'?stable(mode,after):after.image;
 for(const backend of ['windows','auto','absent']){
  const stem='add-'+backend+'-'+mode+'-'+scenario;
  const item=report.runs.find(x=>x.route===backend&&x.mode===mode&&x.scenario===scenario);
  let document;
  if(backend==='windows'){
   const bytes=read(join(dir,stem+'.bin'));
   document={bytes:bytes.length,hash:hash(bytes)};
   assert.equal(read(join(dir,stem+'.message')).toString(),after.data.message);
   if(scenario==='ready')assert.ok(bytes.equals(read(join(root,'project-oracle/sample',mode+'-committed.ofcam'))));
  }else{
   assert.ok(item?.passed,item?.error||stem);
   assert.equal(item.backend,backend==='auto'?'BrowserWebGpu':'Gl');
   assert.equal(item.added.state,scenario);
   assert.equal(item.added.message,after.data.message);
   document=item.added.document;
  }
  assert.deepEqual(document,expected);
  const shot=stage=>read(join(dir,stem+'-'+stage+'.png'),item?.added[stage].hash);
  const a=shot('before'),b=shot('after');
  const start=compare(before.image,a,before.data.button.box);
  const end=compare(after.image,b,after.data.button.box);
  const settled=scenario==='ready'?compare(stableImage,b,after.data.button.box):end;
  const record={mode,scenario,backend,document,start,end,settled,match:!start.changed&&!end.changed&&!settled.changed,
   hashes:[before.image,a,after.image,stableImage,b].map(hash)};
  if(timing){
   const {readBar,verifyBar}=require('./status-check.cjs');
   record.bars={};
   for(const [stage,ref,frame,candidate] of [['before',before,before.image,a],['after',after,stableImage,b]]){
    const bar=item?.added[stage].bar??readBar(join(dir,stem+'-'+stage+'.bar'));
    verifyBar(mode,scenario,stage,ref,bar);
    const [width,height]=ref.data.viewport;
    const h=mode==='classic'?29:30;
    const diff=compare(frame,candidate,[0,height-h,width,h]);
    assert.equal(diff.buttonPixels,width*h);
    record.bars[stage]={...bar,pixels:diff.buttonPixels,different:diff.buttonChanged};
   }
  }
  evidence.runs.push(record);
  console.log(stem,start.changed,end.changed,settled.changed,start.buttonChanged);
  if(scenario==='ready'&&backend===['windows','auto','absent'][i]&&process.argv.includes('--compare')){
   const pair=[stableImage,b].map(v=>PNG.sync.read(v));
   const {width,height}=pair[0];
   const canvas=new PNG({width:2*width,height});
   pair.forEach((img,index)=>PNG.bitblt(img,canvas,0,0,width,height,index*width,0));
   const file='Oficina-CAM-131-'+(timing?'Tempo-':'Adicionar-')+mode+'.png';
   const output=PNG.sync.write(canvas);
   fs.writeFileSync(join(dir,file),output,{flag:'wx'});
   console.log(file,hash(output));
  }
 }
}
assert.equal(evidence.runs.length,27);
evidence.match=evidence.runs.every(r=>r.match);
const data=Buffer.from(JSON.stringify(evidence,null,2)+'\n');
const file=join(dir,'comparison.json');
if(fs.existsSync(file))assert.ok(data.equals(read(file)),'existing measurement differs');
else fs.writeFileSync(file,data,{flag:'wx'});
console.log(hash(data),'visual match',evidence.match);
if(!process.argv.includes('--measure'))assert.ok(evidence.match,'visual parity failed');
