// One explicit resume, two real frame timestamps. Compare the simulation
// core only. No browser rendering, clock injection into main or NC output.
'use strict';
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {createHash}=require('node:crypto');
const fs=require('node:fs');
const {dirname,join,resolve}=require('node:path');

const root=resolve('artifacts/131/region-live'),dir=resolve(process.env.OFICINA_REGION_FIELDS||'');
assert.equal(dirname(dir),root);
assert.match(dir.slice(root.length+1),/^run-\d+$/);
assert.ok(fs.lstatSync(dir).isDirectory());
const output=join(dir,'resume-compare.json');
assert.ok(!fs.existsSync(output),'Use a fresh run directory');
const hash=b=>createHash('sha256').update(b).digest('hex');
const script=name=>hash(fs.readFileSync(join(__dirname,name),'utf8').replaceAll('\r\n','\n'));
const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
execFileSync('git',['diff','--quiet',sha,'--','src','tests/auto','scripts/build','package.json','package-lock.json'],
 {windowsHide:true});
const source=join(root,'../region-resume/reference');
const raw=fs.readFileSync(join(source,'report.json'));
const reference=hash(raw);
assert.equal(reference,'5f710957d2efac1c5d289fe38ded30d9b6673b2bd67f71bf07e5e0f33cc54773');
const ref=JSON.parse(raw);
assert.equal(ref.sha,sha);
assert.equal(ref.script,script('region-resume.cjs'));
assert.equal(ref.producer,script('assembly-reference.cjs'));
assert.equal(ref.bundle,hash(fs.readFileSync('portable-output/Oficina-CAM.html')));
assert.deepEqual(ref.runs.map(r=>r.mode),['classic','landscape','portrait']);

const coverageEnd=8.02057039958589;
const labels=['stop','start','first-tick','second-stop'];
const names=['time','target','x','y','z','index','revision','volume','paused','playing',
 'acknowledged','collision','fraction','gap'];
const side=288,stride=8*(names.length+side*side),bytes=labels.length*stride;

// No observed contact, stock, requested time or pose is an input.
function encode({setup,segments,trace:{ticks}}){
 const {duration,size,diameter,components,margin,motion}=setup;
 assert.deepEqual([setup.operation,setup.tool,diameter,setup.step,setup.offset,setup.resolution,
  setup.marginX,setup.marginY,setup.fixtures,setup.missing,margin],['parallel','ball',4,1,'G54',.5,0,0,0,[],1]);
 assert.deepEqual(components.map(c=>[c.name,c.low,c.high,c.radius]),
  [['cutter',0,12,2],['shank',12,40,2],['holder',40,75,14]]);
 const shank=components[1],dwell=motion[0];
 assert.deepEqual([dwell.kind,dwell.start,dwell.end,dwell.b],['dwell',0,3,dwell.a]);
 assert.equal(motion.findIndex(s=>s.arc),31);
 assert.equal(motion[30].end,coverageEnd);
 assert.equal(motion[31].start,coverageEnd);
 assert.equal(segments.length,motion.length);
 const values=[duration,...size,diameter,shank.low,shank.high,shank.radius,margin,dwell.end];
 for(let i=1;i<=30;i++){
  const s=motion[i],p=s.profile,meta=segments[i];
  assert.deepEqual([s.kind,s.arc,s.a,s.start],[i===1?'plunge':'cut',false,motion[i-1].b,motion[i-1].end]);
  assert.deepEqual([meta.operation,meta.path,meta.link,meta.microLift,meta.smoothLoop],[0,0,false,false,false]);
  assert.ok(s.end>s.start&&p.length>0);
  values.push(...s.a,...s.b,s.start,s.end,p.length,p.entrySpeed,p.exitSpeed,p.peakSpeed,
   p.acceleration,p.accelerationTime,p.cruiseTime,p.accelerationDistance);
 }
 assert.ok(ticks.length===2&&ticks[1]>ticks[0]&&ticks[0]>0);
 values.push(...ticks);
 assert.ok(values.length===492&&values.every(Number.isFinite));
 const buf=Buffer.alloc(values.length*8);
 values.forEach((value,i)=>buf.writeDoubleLE(value,i*8));
 return buf;
}

function expected(row){
 return [row.time,row.target,...row.position,row.index,row.revision,row.volume,+row.paused,
  +row.playing,+row.acknowledged,+row.hit.collision,row.hit.fraction,row.hit.gap];
}

function frames(run){
 assert.ok(run.passed&&!run.errors.length&&run.op==='parallel');
 const {states,trace}=run,[stop,again]=states;
 assert.deepEqual(states.map(s=>s.state),['stop','second-stop']);
 for(const s of states){
  assert.equal(s.shot.file,run.mode+'-'+s.state+'.png');
  assert.equal(hash(fs.readFileSync(join(source,s.shot.file))),s.shot.hash);
 }
 assert.equal(trace.reason,'second-stop');
 assert.deepEqual(trace.clicks,[{trusted:true,paused:true,playing:false,time:stop.time}]);
 assert.equal(trace.frames.length,2);
 const [first,second]=trace.frames;
 const samples=[stop,trace.start,first,second];
 for(const [i,s] of samples.entries()){
  const active=i===1||i===2;
  assert.deepEqual([s.nx,s.ny,s.stockQuality,s.region,s.speed,s.kind,s.index,s.same],
   [side,side,'detail','',1,'cut',2,true]);
  assert.deepEqual([s.paused,s.playing,s.acknowledged,s.hit.component,s.hit.obstacle,s.hit.collision],
   [!active,active,active,'shank','stock',true]);
  assert.ok(s.target===s.time&&s.time<coverageEnd&&s.hit.fraction>0&&s.hit.fraction<1);
  if(active){
   assert.deepEqual(s.ack,stop.hit);
   for(const key of ['time','position','revision','volume','hit','heights'])assert.deepEqual(s[key],stop[key]);
  }
 }
 assert.deepEqual(trace.ticks,[first.last,second.lastDraw]);
 assert.equal(first.requestedTarget,stop.time);
 assert.equal(second.requestedTarget,first.time+Math.min(.1,(trace.ticks[1]-trace.ticks[0])/1000));
 assert.ok(trace.frames.every(f=>f.requestedTarget<coverageEnd));
 assert.ok(second.time>first.time&&second.time<second.requestedTarget);
 assert.ok(second.revision>first.revision&&second.volume>first.volume&&second.heights!==first.heights);
 assert.deepEqual(expected(second),expected(again));
 assert.equal(second.heights,again.heights);
 return samples;
}

const exe=resolve('native/target/debug/examples/resume_frames.exe');
const wasm=fs.readFileSync('native/target/wasm32-unknown-unknown/debug/examples/resume_wasm.wasm');
const moduleWasm=new WebAssembly.Module(wasm);
assert.deepEqual(WebAssembly.Module.imports(moduleWasm),[]);
const routes={
 windows(input){
  return execFileSync(exe,[],{input,windowsHide:true,maxBuffer:bytes+4096});
 },
 wasm(input){
  const api=new WebAssembly.Instance(moduleWasm).exports;
  const offset=api.reserve(input.length/8);
  assert.ok(offset>0&&offset%8===0&&offset+input.length<=api.memory.buffer.byteLength);
  Buffer.from(api.memory.buffer,offset,input.length).set(input);
  const ptr=api.run();
  // run can grow memory. Always get the output view after the call.
  assert.ok(ptr>0&&ptr%8===0&&ptr+bytes<=api.memory.buffer.byteLength);
  return Buffer.from(api.memory.buffer,ptr,bytes);
 },
};

const rows=[];
for(const run of ref.runs){
 assert.deepEqual(run.setup,ref.runs[0].setup);
 assert.deepEqual(run.segments,ref.runs[0].segments);
 const samples=frames(run),input=encode(run);
 for(const [route,invoke] of Object.entries(routes)){
  const data=invoke(input);
  assert.equal(data.length,bytes,route+' output size');
  for(const [i,s] of samples.entries()){
   const start=i*stride;
   const values=names.map((_,j)=>data.readDoubleLE(start+8*j));
   const heights=hash(data.subarray(start+8*names.length,start+stride));
   const wanted=expected(s),delta=[];
   assert.equal(wanted.length,names.length);
   for(const [j,value] of values.entries()){
    if(!Object.is(value,wanted[j]))delta.push({field:names[j],actual:String(value),expected:wanted[j]});
   }
   if(heights!==s.heights)delta.push({field:'heights',actual:heights,expected:s.heights});
   rows.push({mode:run.mode,route,state:labels[i],input:hash(input),values,heights,delta});
  }
 }
}

const failures=rows.filter(row=>row.delta.length);
const report={sha,reference,script:ref.script,producer:ref.producer,browser:ref.browser,bundle:ref.bundle,
 checker:script('region-resume-check.cjs'),windows:hash(fs.readFileSync(exe)),wasm:hash(wasm),
 linearMotions:30,coverageEnd,grid:[side,side],names,rows,passed:!failures.length};
fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
for(const {mode,route,state,delta} of failures)console.error(mode,route,state,delta);
console.log('Resume core:',rows.length-failures.length,'of',rows.length,'exact frames including height hashes');
assert.equal(failures.length,0,'Resume core differs from the frozen reference');
