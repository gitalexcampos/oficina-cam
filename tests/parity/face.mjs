// Standalone numerical comparison. No NC generation or machine access.
// From the worktree root: node tests/parity/face.mjs --wasm --captures
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {demo,generate,generateFace,resolveFacePasses,resolveMachiningLimits,resolveOrigin} from '../../src/cam/engine.js';
import {stockMargins} from '../../src/geometry/stock.js';

const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const root=path.resolve(import.meta.dirname,'../..');
const cwd={cwd:root,windowsHide:true,encoding:'utf8'};
execFileSync('git',['diff','--exit-code',sha,'--','src/cam','src/geometry','tests/auto/2d/face-passes.test.mjs'],cwd);
const folder=path.join(root,'artifacts/131/face');
fs.mkdirSync(folder,{recursive:true});
const binary=path.join(folder,process.platform==='win32'?'face_check.exe':'face_check');
const wasm=path.join(folder,'face.wasm');
const useWasm=process.argv.includes('--wasm');
const hash=value=>createHash('sha256').update(value).digest('hex');
const save=(name,value)=>fs.writeFileSync(path.join(folder,name+'.json'),JSON.stringify(value,null,2)+'\n');
const cases=[];
function bits(n){
 assert.equal(typeof n,'number');
 const b=Buffer.allocUnsafe(8);
 b.writeDoubleBE(n);
 return b.toString('hex');
}
function encode({face:f,paths}){
 assert.equal(f.reference,'stock-top');
 const fields=[f.top,f.target,f.layers,f.extraPasses,f.stepdown,f.removed,f.marginX,f.marginY,
  f.roundingLift,f.offset,f.lanes,f.cutPasses,f.extension,...f.levels,paths.length];
 for(const section of paths){
  fields.push(section.length);
  for(const [x,y,z] of section)fields.push(x,y,z);
 }
 return fields.map(bits).join('');
}
function sample(name,model,p,scenario='sweep'){
 assert.equal(p.operation,'face');
 assert.equal(p.tool,'flat');
 assert.equal(p.areaMode,'stock');
 assert.equal(p.rotaryAngle,undefined);
 assert.equal(p.assemblyIds,undefined);
 assert.ok(['x','y'].includes(p.direction));
 assert.ok(['zigzag','oneway'].includes(p.facePattern));
 const origin=resolveOrigin(model.size,p);
 const limits=resolveMachiningLimits(model.size,p);
 const margins=stockMargins(p);
 const args=[...model.size.slice(0,2),...margins,p.faceMarginX??0,p.faceMarginY??0,p.top,origin.position[2],
  limits.bottom,p.safe,+(p.direction==='y'),+origin.axisX.startsWith('y'),p.diameter,p.step,p.faceExtension,
  +(p.facePattern==='oneway'),+(p.faceMultiPass===true)];
 if(p.faceMultiPass)args.push(p.faceExtraPasses===undefined?1:p.faceExtraPasses,p.depth,p.flute);
 const line=args.map(bits).join(' ');
 const entry={name,scenario,line};
 if(scenario==='passes-error'||scenario==='sweep-error'){
  const check=scenario==='passes-error'?()=>resolveFacePasses(model.size,p,limits):()=>generateFace(model,p);
  assert.throws(check,error=>{
   entry.error=error.message;
   entry.expected='error '+error.message;
   return true;
  });
 }else{
  const passes=resolveFacePasses(model.size,p,limits);
  const {face,paths}=generateFace(model,p);
  for(const [key,value] of Object.entries(passes))assert.deepEqual(face[key],value);
  if(scenario==='capture'){
   const complete=generate(model,p);
   assert.deepEqual(complete.paths,paths);
   assert.deepEqual(complete.face,face);
   save(name,{sha,parameters:p,modelSize:model.size,origin,limits,margins,passes,face,paths});
  }
  entry.paths=paths;
  entry.face=face;
  entry.expected=encode({paths,face});
 }
 cases.push(entry);
 return entry;
}

// Same independent XY margins, setup axes and depth cases as tests/auto/2d/face-passes.test.mjs:6-23.
const rect=(z)=>[[0,0,z,20,0,z,20,12,z],[0,0,z,20,12,z,0,12,z]];
const model={size:[20,12,8],triangles:[...rect(0),...rect(-8)]};
const base={operation:'face',diameter:4,step:2,resolution:.5,feed:1800,plunge:300,rpm:15000,
 safe:10,depth:.5,flute:2,reach:40,allowance:.4,marginX:1,marginY:2,top:1.5,tool:'flat',direction:'x',
 faceExtension:2,facePattern:'zigzag',originRef:'stock',originPoint:4,originZ:'stock-top',areaMode:'stock',
 meshMode:'adaptive',meshTolerance:.1,limitTopRef:'stock-top',limitTopOffset:0,
 limitBottomRef:'model-bottom',limitBottomOffset:0};
for(const direction of ['x','y']){
 for(const originAxis of ['x+','x-','y+','y-']){
  for(const facePattern of ['zigzag','oneway']){
   const p={...base,direction,originAxis,facePattern};
   const id=direction+'-'+originAxis+'-'+facePattern;
   sample(id+'-top',model,p);
   sample(id+'-extra',model,{...p,faceMarginX:3,faceMarginY:.75,faceMultiPass:true,faceExtraPasses:3});
   sample(id+'-fractional',model,{...p,step:1.75,faceExtension:0,originZ:'custom',originZValue:-3.1234,
    depth:.3333,faceMultiPass:true,faceExtraPasses:4});
  }
 }
}
for(const originZValue of [.45678,-3.1234,20.00049]){
 for(const depth of [.3333,.9999,1.00001]){
  sample('g54-'+originZValue+'-'+depth,model,{...base,originRef:'custom',originX:.1234,originY:-.1234,
   originZ:'custom',originZValue,depth,flute:depth,faceMultiPass:true,faceExtraPasses:4});
 }
}
sample('default-extra-count',model,{...base,faceMultiPass:true});
sample('legacy-stale',model,{...base,faceMultiPass:false,depth:NaN,faceExtraPasses:NaN});
sample('last-valid-floor',model,{...base,faceMultiPass:true,faceExtraPasses:19});
for(const [i,change] of [{faceMarginX:-1},{faceMarginY:NaN},{faceMarginX:10001},{faceExtraPasses:0},
 {faceExtraPasses:1.5},{faceExtraPasses:NaN},{faceExtraPasses:100001},{depth:.0009},{depth:3},
 {depth:NaN},{depth:.5,faceExtraPasses:20}].entries()){
 sample('passes-error-'+i,model,{...base,faceMultiPass:true,...change},'passes-error');
}
sample('layer-budget',{size:[20,12,2000]},{...base,faceMultiPass:true,faceExtraPasses:90000,depth:.001},'passes-error');
sample('row-budget',model,{...base,step:.1,faceMarginY:10000},'sweep-error');
sample('extension-error',model,{...base,faceExtension:10001},'sweep-error');
if(process.argv.includes('--captures')){
 const fixture=demo();
 for(const layout of ['classic','landscape','portrait']){
  const read=name=>JSON.parse(fs.readFileSync(path.join(root,'artifacts/131/ref-'+layout,name+'.json'),'utf8'));
  const report=read('report');
  for(const stage of ['before','after']){
   const p=read(stage+'-params');
   assert.equal(p.diameter,6.5);
   assert.equal(hash(JSON.stringify(Object.fromEntries(Object.keys(p).sort().map(k=>[k,p[k]])))),report[stage].params);
   const result=sample('ref-'+layout+'-'+stage,fixture,p,'capture');
   assert.equal(result.face.lanes,73);
   assert.equal(result.face.cutPasses,73);
   assert.equal(result.paths.length,1);
   assert.equal(result.paths[0].length,146);
   assert.deepEqual(result.paths,read(stage+'-path'));
   assert.equal(hash(JSON.stringify(result.paths)),report[stage].paths);
  }
 }
}
const flags=['--edition=2021','-Dwarnings','-O','native/examples/face.rs'];
const version=execFileSync('rustc',['--version'],cwd).trim();
execFileSync('rustc',[...flags,'-o',binary],cwd);
const lines=execFileSync(binary,[],{...cwd,input:cases.map(c=>c.line+'\n').join(''),maxBuffer:16*1024*1024})
 .trimEnd().split(/\r?\n/);
assert.equal(lines.length,cases.length);
let module;
if(useWasm){
 execFileSync('rustc',[...flags,'--target=wasm32-unknown-unknown','--crate-type=cdylib','-o',wasm],cwd);
 const {instance}=await WebAssembly.instantiate(fs.readFileSync(wasm));
 module=instance.exports;
}
function compare(actual,item,target){
 if(actual!==item.expected){
  let k=0;
  while(actual[k]===item.expected[k])k++;
  const word=Math.floor(k/16);
  const part=s=>s.startsWith('error ')?s:s.slice(16*word,16*(word+1));
  assert.fail(target+' '+item.name+' field '+word+' '+part(actual)+' != '+part(item.expected));
 }
}
for(const [index,item] of cases.entries()){
 compare(lines[index],item,'native');
 if(!module)continue;
 module.reset_case();
 for(const b of Buffer.from(item.line))module.append_byte(b);
 const length=module.compare_case();
 const output=Buffer.from(module.memory.buffer,module.output_ptr(),length).toString('utf8');
 compare(output,item,'wasm');
}
const totals={cases:cases.length,captures:cases.filter(c=>c.scenario==='capture').length,
 rejected:cases.filter(c=>c.error).length,sections:cases.reduce((s,c)=>s+(c.paths?.length??0),0),
 points:cases.reduce((s,c)=>s+(c.paths?.reduce((sum,v)=>sum+v.length,0)??0),0)};
const targets=useWasm?['native','wasm']:['native'];
save('report',{sha,version,node:process.version,targets,totals,
 cases:cases.map(({name,scenario,line,face,expected,error})=>({name,scenario,line,face,hash:hash(expected),error}))});
console.log('PASS',sha,targets,totals);
