// Inspect whole paired frames. The second histogram is a diagnostic of the
// exact analytic RGB backdrop, never an exclusion mask for parity.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {join,resolve,dirname}=require('node:path');
const {PNG}=require(join(dirname(require.resolve('playwright-core/package.json')),'lib/utilsBundle.js'));
const dir=resolve(process.env.OFICINA_REGION_FIELDS);
assert.equal(dirname(dir),resolve('artifacts/131/region-live'));
assert.match(dir.slice(dirname(dir).length+1),/^run-\d+$/);
const {rows}=JSON.parse(fs.readFileSync(join(dir,'comparison.json')));
const counts=()=>[0,0,0,0];
const out=[];
for(const row of rows.filter(r=>/^(classic|landscape|portrait)-stop-detail\.(native|web)$/.test(r.key))){
 const {width:w,height:h}=row;
 const {width,height,data}=PNG.sync.read(fs.readFileSync(join(dir,row.file)));
 assert.deepEqual([width,height],[2*w,h]);
 const whole=counts(),background=counts();
 const phases=Array.from({length:64},()=>[0,0,0,0]);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const a=4*(y*width+x),b=a+4*w;
  let gap=0;
  for(let c=0;c<4;c++)gap=Math.max(gap,Math.abs(data[a+c]-data[b+c]));
  whole[Math.min(gap,3)]++;
  const u=(2*x+1)/w-1,v=(2*y+1)/h-1;
  const t=Math.min(1,Math.hypot(u,v)/(Math.SQRT2*.85));
  const rgb=[48-12*t,51-13*t,54-14*t];
  if(rgb.every((k,c)=>data[b+c]===Math.round(k))){
   background[Math.min(gap,3)]++;
   if(gap<=1&&t<1){
    const p=phases[8*(y%8)+x%8];
    p[0]++;
    for(let c=0;c<3;c++)p[c+1]+=data[a+c]-rgb[c];
   }
  }
 }
 assert.equal(w*h-whole[0],row.different);
 const phaseMean=phases.map(p=>p.slice(1).map(v=>v/p[0]));
 const channel=phaseMean.map(p=>p[0]);
 out.push({key:row.key,whole,background,phases,phaseMean});
 console.log(row.key,whole.join(' '),background.join(' '),Math.min(...channel).toFixed(3),Math.max(...channel).toFixed(3));
}
assert.equal(out.length,6);
fs.writeFileSync(join(dir,'diagnostic-color.json'),JSON.stringify(out,null,2)+'\n',{flag:'wx'});
