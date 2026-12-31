// Compare the actual Windows eframe client (no chrome) to the live portable.
// Inputs are taken at native scale. Never resize, paste UI or exclude pixels.
'use strict';
const {join,dirname}=require('node:path');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {PNG}=require(join(dirname(require.resolve('playwright-core/package.json')),'lib/utilsBundle.js'));
const {compare}=require('./add-check.cjs');
const root=join(__dirname,'../../artifacts/131');
const control=join(root,'classic-dpi/reference');
const workspace=process.argv.includes('--workspace');
const out=join(root,workspace?'windows-workspace/classic':'windows-initial/classic');
const hash=b=>createHash('sha256').update(b).digest('hex');
function read(path,expected){
 const b=fs.readFileSync(path);
 if(expected)assert.equal(hash(b),expected);
 return b;
}
const ref=JSON.parse(read(join(control,'tool-125.json'),'59b2145aa3cdc25f6d7f04c7d550f3214c186a65be90ca279bf3a54477986c06'));
assert.equal(ref.sha,'fe9df17bdc9875d3366f924650b79fb10d4da0c5');
assert.equal(ref.dpr,1.25);
assert.equal(ref.nodes.add.disabled,true);
assert.equal(ref.nodes.add.css.opacity,'0.35');
assert.equal(ref.focus,'tab-tool');
const left=read(join(control,'tool-125.png'),ref.png);
const right=read(join(out,'initial.png'));
const raw=PNG.sync.read(left),other=PNG.sync.read(right);
for(const image of [raw,other])assert.deepEqual([image.width,image.height],[1800,1125]);
const metrics=bytes=>{
 const result={};
 for(const key of ['view','diameter','flutes','generate','add']){
  const {pixels,changed,buttonPixels,buttonChanged}=compare(left,bytes,ref.nodes[key].deviceBox);
  result.full={pixels,changed};
  result[key]={pixels:buttonPixels,changed:buttonChanged};
 }
 return result;
};
const report={sha:ref.sha,ref:hash(left),candidate:hash(right),scale:ref.dpr,current:metrics(right)};
const first=join(root,workspace?'windows-initial/classic/initial.png':'windows-live/classic/initial.png');
if(fs.existsSync(first)){
 const prior=read(first,workspace?readPrior():'add41ca29dec48f67b8149e0939b63f2fa5dc95d1f6e9cade805eb156ba28d0f');
 report.previous={hash:hash(prior),metrics:metrics(prior)};
}
function keep(name,bytes){
 const path=join(out,name);
 if(fs.existsSync(path))assert.ok(read(path).equals(bytes),'use an unused evidence location');
 else fs.writeFileSync(path,bytes,{flag:'wx'});
}
function readPrior(){
 return JSON.parse(read(join(root,'windows-initial/classic/comparison.json'),'29ee2645aa35098bfe656daf80a614546de3261ebc1d3db2c8d0bcf4dd6208a0')).candidate;
}
const pair=new PNG({width:3600,height:1125});
PNG.bitblt(raw,pair,0,0,1800,1125,0,0);
PNG.bitblt(other,pair,0,0,1800,1125,1800,0);
const data=PNG.sync.write(pair);
report.pair=hash(data);
keep(workspace?'Oficina-CAM-131-Janela-Estrutura.png':'Oficina-CAM-131-Janela-Windows.png',data);
keep('comparison.json',Buffer.from(JSON.stringify(report,null,2)+'\n'));
console.log(JSON.stringify(report));
if(!process.argv.includes('--measure'))assert.equal(report.current.full.changed,0,'Windows image differs');
