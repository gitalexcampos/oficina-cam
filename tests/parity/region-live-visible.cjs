// Independent raster checks at projected locations. No pixel masks are applied
// to the full comparison. This only detects absent or displaced scene layers.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {join,resolve,dirname}=require('node:path');
const {createHash}=require('node:crypto');
const {PNG}=require(join(dirname(require.resolve('playwright-core/package.json')),'lib/utilsBundle.js'));
const dir=resolve(process.env.OFICINA_REGION_FIELDS);
assert.equal(dirname(dir),resolve('artifacts/131/region-live'));
assert.match(dir.slice(dirname(dir).length+1),/^run-\d+$/);
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const reference={
 'region-live':'75c8fcf8386eae4c6710cc01a870fdb0b9e19ef2b0372059c4186d410b1b978c',
 'region-stop':'781e0ea66f703d6613be24a3d7c4204e708c8f0376efc5eb9f15c2d71f0e5002',
};
const records=[];
const probe=process.argv.includes('--probe');
function samples(image,s,x0,y0){
 const {width,height,data}=PNG.sync.read(image);
 const [,origin,xAxis,yAxis]=s.samples;
 function pixel(x,y){
  const u=x0+Math.floor(x),v=y0+Math.floor(y);
  assert.ok(u>=0&&u<width&&v>=0&&v<height);
  const i=(v*width+u)*4;
  return Array.from(data.subarray(i,i+3));
 }
 const gold=[];
 for(let y=Math.floor(origin[1])-7;y<=Math.floor(origin[1])+7;y++){
  for(let x=Math.floor(origin[0])-7;x<=Math.floor(origin[0])+7;x++){
   const [r,g,b]=pixel(x,y);
   if(r>222&&g>194&&b<161&&r>g+10)gold.push([x+0.5,y+0.5]);
  }
 }
 const center=[0,1].map(i=>gold.reduce((sum,p)=>sum+p[i],0)/gold.length);
 const surface=[];
 for(const [x,y] of [[16,42],[31,55],[52,54],[13,22]]){
  const p=origin.map((o,i)=>o+(xAxis[i]-o)*x/72+(yAxis[i]-o)*y/72);
  surface.push(pixel(p[0],p[1]));
 }
 return {support:gold.length,center,surface};
}
for(const [name,digest] of Object.entries(reference)){
const ref=resolve('artifacts/131',name,'reference');
const raw=fs.readFileSync(join(ref,'report.json'));
assert.equal(hash(raw),digest);
for(const r of JSON.parse(raw).runs)for(const s of r.states){
 const raw=fs.readFileSync(join(ref,s.shot.file));
 assert.equal(hash(raw),s.shot.hash);
 const [x,y]=s.rect.map(Math.round);
 const a=samples(raw,s,x,y);
 for(const route of ['native','web','gl','absent']){
  const file=r.mode+'-'+(name==='region-stop'?'stop-':'')+s.state+'.'+route+'.png';
  if(probe&&!fs.existsSync(join(dir,file)))continue;
  const shot=fs.readFileSync(join(dir,file));
  const b=samples(shot,s,0,0);
  const gap=Math.hypot(a.center[0]-b.center[0],a.center[1]-b.center[1]);
  // Three fixed points lie on the neutral top. The fourth can be hidden
  // by the mounted tool. One level permits rounding of an 8-bit channel.
  const count=a.surface.filter((rgb,i)=>rgb.every((v,c)=>Math.abs(v-[184,192,190][c])<=1&&Math.abs(v-b.surface[i][c])<=1)).length;
  if(!(gap<=1&&count>=3))console.log(file,gap,count,b);
  records.push({file,reference:a,candidate:b,gap,count,hash:hash(shot)});
 }
}
}
console.log('samples',records.length,'max ring gap',Math.max(...records.map(t=>t.gap)),'min matches',Math.min(...records.map(t=>t.count)));
if(!probe){
 assert.equal(records.length,156);
 fs.writeFileSync(join(dir,'visible.json'),JSON.stringify(records,null,2)+'\n',{flag:'wx'});
 assert.ok(records.every(t=>t.gap<=1&&t.count>=3));
}
