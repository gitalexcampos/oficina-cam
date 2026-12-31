// Retest the primary-pointer hint only in the profile where it is visible.
// Require the same stock, commands, projected samples and all other pixels.
// Compare the whole scene to the reference separately, without masking.
'use strict';
const fs=require('node:fs');
const {dirname,join,resolve}=require('node:path');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {PNG}=require(join(dirname(require.resolve('playwright-core/package.json')),'lib/utilsBundle.js'));
const pair=require('./viewport-pair.cjs');
const dir=resolve(process.env.OFICINA_REGION_FIELDS);
const prior=resolve(process.env.OFICINA_HINT_PREVIOUS);
assert.notEqual(dir,prior);
for(const folder of [dir,prior]){
 assert.equal(dirname(folder),resolve('artifacts/131/region-live'));
 assert.match(folder.slice(dirname(folder).length+1),/^run-\d+$/);
}
const hash=b=>createHash('sha256').update(b).digest('hex');
const ref=resolve('artifacts/131/region-drag/reference');
const read=(folder,name)=>fs.readFileSync(join(folder,name));
const raw=read(ref,'report.json');
assert.equal(hash(raw),'30b6382babdd6a9cd48e03557572317ac9cd3883d957625b038d24badde23fc6');
const r=JSON.parse(raw).runs.find(t=>t.mode==='classic');
const old=JSON.parse(read(prior,'comparison.json'));
assert.equal(old.rows.length,60);
assert.ok(old.rows.every(row=>!row.delta.length));
const put=(file,bytes)=>fs.writeFileSync(join(dir,file),bytes,{flag:'wx'});
const rows=[];
assert.ok(r.hints.mouse.visible&&!r.hints.coarse);
assert.ok(read(prior,'classic.input').equals(read(dir,'classic.input')));
function crop(png,x,y,w,h){
 const result=new PNG({width:w,height:h});
 PNG.bitblt(png,result,x,y,w,h,0,0);
 return PNG.sync.write(result);
}
function same(a,b,i){return a.data.readUInt32LE(i)===b.data.readUInt32LE(i)}
function bounds(image,l,y,w,h){
 const xs=[],ys=[];
 for(let row=y;row<y+h;row++)for(let col=l;col<l+w;col++){
  if(image.data[4*(row*image.width+col)+1]>=100){xs.push(col);ys.push(row)}
 }
 assert.ok(xs.length);
 return [Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];
}
const probe=process.argv.includes('--probe');
for(const s of r.states){
 const [x,y,w,h]=s.rect.map(Math.round);
 const shot=read(ref,s.shot.file);
 assert.equal(hash(shot),s.shot.hash);
 const left=crop(PNG.sync.read(shot),x,y,w,h);
 const main=PNG.sync.read(left);
 const [l,top,bw,bh]=r.hints.mouse.rect.map(Math.round);
 for(const route of ['native','web','gl','absent']){
  const key='classic-'+s.state+'.'+route;
  const file=key+'.png';
  if(probe&&!fs.existsSync(join(dir,file)))continue;
  const last=old.rows.find(row=>row.key===key);
  assert.equal(hash(left),last.source);
  for(const ext of ['.txt','.cube',route==='native'?'.bin':'.sha256']){
   assert.ok(read(prior,key+ext).equals(read(dir,key+ext)),key+ext);
  }
  const oldImage=PNG.sync.read(read(prior,file));
  assert.equal(hash(crop(oldImage,0,0,w,h)),last.candidate);
  const next=PNG.sync.read(read(dir,file));
  assert.deepEqual([next.width,next.height],[oldImage.width,oldImage.height]);
  const diffs={changed:0,outside:0,was:0,now:0};
  for(let j=0;j<next.height;j++)for(let i=0;i<next.width;i++){
   const k=4*(j*next.width+i);
   if(!same(oldImage,next,k)){
    diffs.changed++;
    if(i<l||i>=l+bw||j<top||j>=top+bh)diffs.outside++;
   }
   if(i>=l&&i<l+bw&&j>=top&&j<top+bh){
    const expected=main.data[4*(j*w+i)+1];
    diffs.was+=Math.abs(oldImage.data[k+1]-expected);
    diffs.now+=Math.abs(next.data[k+1]-expected);
   }
  }
  const words=[0,2].map(i=>{
   const [,leftX,,width]=r.hints.mouse.ranges[i];
   const bx=[Math.round(leftX)-2,top,Math.round(width)+4,bh];
   return [main,oldImage,next].map(p=>bounds(p,...bx));
  });
  if(probe){console.log(key,JSON.stringify([diffs,words]));continue}
  const data=pair({ref:()=>left,get:()=>crop(next,0,0,w,h),put,hash,PNG},
   'Dica',key,{file:s.shot.file,hash:hash(left)});
  rows.push({...data,words,diffs});
 }
}
if(probe)return;
assert.equal(rows.length,20);
put('alignment.json',JSON.stringify(rows,null,2)+'\n');
console.log('pairs',rows.length,'different',rows.filter(row=>row.different).length,
 'outside',Math.max(...rows.map(t=>t.diffs.outside)),'max residual ratio',
 Math.max(...rows.map(t=>t.diffs.now/t.diffs.was)));
for(const {words,diffs} of rows){
 assert.equal(diffs.outside,0);
 assert.ok(diffs.changed>0&&diffs.now<diffs.was);
 for(const [reference,,current] of words){
  assert.deepEqual([current[1],current[3]],[reference[1],reference[3]]);
 }
}
