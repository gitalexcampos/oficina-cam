// Typed numeric contracts only. Keep the computation, real fixture and
// independent reference separate. Never send a calculated result to Rust.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const {createHash}=require('node:crypto');
const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const hash=b=>createHash('sha256').update(b).digest('hex');
const dir=path.resolve(process.env.OFICINA_REGION_FIELDS);
assert.equal(path.dirname(dir),path.resolve('artifacts/131/region-live'));
assert.match(path.basename(dir),/^run-\d+$/);
execFileSync('git',['diff','--quiet',sha,'--','src','tests/auto'],{windowsHide:true});

const cases=[];
function add(p,size=[10,20,5],point=[12.3456,7.8912,-3.4567]){
 cases.push({size,point,p});
}
add({});
for(const originAxis of ['x+','y+','x-','y-']){
 for(const margins of [{margin:2},{margin:2,marginX:0,marginY:3.25},{margin:2,marginX:1.5}]){
  for(const originRef of ['model','stock'])for(let originPoint=0;originPoint<9;originPoint++){
   for(const originZ of ['model-top','stock-top','bottom','stock-bottom']){
    add({originAxis,originRef,originPoint,originZ,top:1,bottomMargin:3,...margins});
   }
  }
 }
 add({originAxis,originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.3456});
}
for(const originPoint of [-1,.5,9])add({originPoint});
for(const p of [{originAxis:'flip-y'},{originRef:'invalid'},{originZ:'bad'},{originZ:'stock-top'},
 {originRef:'custom',originY:0},{originZ:'custom'},{originPoint:null,originRef:null,originZ:null,originAxis:null},
 {originRef:'stock',marginX:null,margin:2,originZ:'bottom'}])add(p);
for(const key of ['originX','originY','originZValue']){
 for(const n of [-100000.00001,-100000,100000,100000.00001]){
  add({originRef:'custom',originZ:'custom',originX:0,originY:0,originZValue:0,[key]:n});
 }
}
const raw=fs.readFileSync('artifacts/131/region-origin-handles/reference/report.json');
assert.equal(hash(raw),'261fca1d9099f9c8ecfdd6c92f1502279644bdf8323c685b26a6f52636ff6754');
const reference=JSON.parse(raw).runs[0].states[1];
for(const h of reference.handles){
 const a=reference.setup;
 add({originRef:'stock',originPoint:h.point,originZ:h.plane,top:a.top,bottomMargin:0,
  originAxis:'x+',marginX:a.mx,marginY:a.my},a.size,reference.position);
}

async function main(){
 const {resolveOrigin,toWork,fromWork}=await import('../../src/cam/engine.js');
 const expected=cases.map(({size,p,point})=>{
  try{
   const origin=resolveOrigin(size,p);
   const work=toWork(point,origin);
   return {origin,work,restored:fromWork(work,origin)};
  }catch(e){return {error:e.message}}
 });
 for(const [i,h] of reference.handles.entries())assert.deepEqual(expected.at(i-18).origin.position,h.xyz);
 const input=Buffer.from(JSON.stringify(cases));
 const exe=path.resolve('native/project/target/debug/examples/work_origin.exe');
 const {work_origins}=require(path.join(dir,'work_origin_web.cjs'));
 const windows=execFileSync(exe,[],{input,windowsHide:true,maxBuffer:4*1024*1024});
 const web=Buffer.from(work_origins(input));
 // JSON loses negative zero in JS. No tolerance for any magnitude.
 const normalized=rows=>JSON.parse(JSON.stringify(rows));
 const wanted=normalized(expected);
 const errors=wanted.filter(r=>r.error).length;
 assert.ok(errors>0);
 for(const [name,data] of Object.entries({windows,web})){
  const actual=normalized(JSON.parse(data.toString()));
  assert.equal(actual.length,cases.length);
  for(const [i,row] of actual.entries())assert.deepEqual(row,wanted[i],name+' '+i+' '+JSON.stringify(cases[i]));
  console.log(name,cases.length,'exact typed cases, including',errors,'errors');
 }
 const report={sha,reference:hash(raw),script:hash(fs.readFileSync(__filename,'utf8').replaceAll('\r\n','\n')),
  native:hash(fs.readFileSync(exe)),wasm:hash(fs.readFileSync(path.join(dir,'work_origin_web_bg.wasm'))),
  counts:{all:cases.length,errors},input:hash(input),expected:hash(JSON.stringify(wanted)),windows:hash(windows),web:hash(web)};
 if(!process.argv.includes('--probe'))fs.writeFileSync(path.join(dir,'work-origin.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
}
main().catch(e=>{console.error(e);process.exitCode=1});
