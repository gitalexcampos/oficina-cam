// Directed differential only. No NC, machine or product UI calls.
// From the worktree root: node tests/parity/face-validation.mjs --wasm
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {resolveNativeOperation} from '../../src/application/operation-resolution.js';
import {validate,resolveMachiningLimits,resolveOrigin} from '../../src/cam/engine.js';
import {stockMargins} from '../../src/geometry/stock.js';

const root=path.resolve(import.meta.dirname,'../..');
const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const cwd={cwd:root,windowsHide:true,encoding:'utf8'};
execFileSync('git',['diff','--exit-code',sha,'--','src'],cwd);
const folder=path.join(root,'artifacts/131/face-validation');
fs.mkdirSync(folder,{recursive:true});
const captures=path.join(root,'artifacts/131/face-command/reference');
const read=name=>JSON.parse(fs.readFileSync(path.join(captures,name+'.json'),'utf8'));
const report=read('report');
assert.equal(report.sha,sha);
const hash=value=>createHash('sha256').update(value).digest('hex');
const cases=[];
function bits(n){
 assert.equal(typeof n,'number');
 const b=Buffer.allocUnsafe(8);
 b.writeDoubleBE(n);
 return b.toString('hex');
}
function field([k,v]){
 if(typeof v==='string'){
  assert.doesNotMatch(v,/\s/);
  return k+'=:'+v;
 }
 if(typeof v==='boolean')return k+'='+v;
 if(Array.isArray(v)){
  assert.deepEqual(v,[]);
  return k+'=[]';
 }
 return k+'='+bits(v);
}
function line(model,p,options={}){
 const {sweep=false,mode='xyz',mesh=true,fixtures=0,size=model.size,duplicate}=options;
 const entries=Object.entries(p);
 if(duplicate)entries.push([duplicate,p[duplicate]]);
 return [sweep?'sweep':'check',mode,mesh?'mesh':'other',fixtures,...size.map(bits),...entries.map(field)].join(' ');
}
function oracle(model,p,kind,result){
 // The editor explicitly rejects invalid extension/pattern before validate().
 // Other probes directly exercise validate on already resolved parameters.
 if(kind==='editor'||result){
  const resolved=resolveNativeOperation('face',1,{channel:'editor',mode:'xyz',model,snapshot:p,authorize:()=>true});
  assert.deepEqual(resolved,p);
 }
 validate(p,model);
 const o=resolveOrigin(model.size,p),l=resolveMachiningLimits(model.size,p);
 const fields=[...model.size.slice(0,2),...stockMargins(p),p.faceMarginX,p.faceMarginY,
  p.top,o.position[2],l.bottom,p.safe,p.diameter,p.step,p.faceExtension,
  +(p.direction==='y'),+o.axisX.startsWith('y'),+(p.facePattern==='oneway')];
 if(p.faceMultiPass)fields.push(p.faceExtraPasses,p.depth,p.flute);
 if(result){
  const {face,paths}=result;
  fields.push(face.top,face.target,face.lanes,face.cutPasses,paths.length);
  for(const part of paths)fields.push(part.length,...part.flat());
 }
 return 'ok '+fields.map(bits).join(' ');
}
function sample(name,model,p,kind='engine',result){
 let expected;
 try{expected=oracle(model,p,kind,result);}
 catch(e){
  if(e.code||e.constructor!==Error)throw e;
  expected='error '+e.message;
 }
 if(result)assert.ok(expected.startsWith('ok '),name);
 cases.push({name,kind,line:line(model,p,{sweep:!!result}),expected});
}
for(const variant of ['classic','landscape','portrait']){
 for(const stage of ['draft','edit']){
  const name=variant+'-'+stage;
  const a=read(name);
  const {request,reply}=a.worker;
  const ref=report.runs.find(r=>r.variant===variant).stages.find(s=>s.stage===stage);
  assert.equal(a.sha,sha);
  assert.equal(a.click.trusted,true);
  assert.deepEqual(request.fixtures,[]);
  assert.deepEqual(Object.keys(request.model).sort(),['size','triangles']);
  assert.equal(request.model.triangles.length,1152);
  assert.equal(Object.keys(request.p).length,48);
  assert.equal(hash(JSON.stringify(request.p)),ref.resolved);
  assert.equal(hash(JSON.stringify(reply.result)),ref.result);
  assert.deepEqual(reply.result,a.appResult);
  assert.deepEqual(reply.result.p,{...request.p,holderDiameter:28,holderLength:35});
  sample(name,request.model,request.p,'worker',reply.result);
 }
}
const {model,p}=read('classic-draft').worker.request;
const check=(name,patch,kind)=>sample(name,model,{...p,...patch},kind);
const values=(key,list,patch={},kind)=>list.forEach((v,i)=>check(key+'['+i+']='+v,{...patch,[key]:v},kind));
values('faceExtension',[-1,0,10000,10001,NaN],{},'editor');
values('facePattern',['zigzag','oneway','bad'],{},'editor');
values('flutes',[NaN,0,1,1.5,12,13]);
values('pathControl',['exact','bad']);
values('meshMode',['fixed','unknown']);
values('meshTolerance',[NaN,0.004999,0.005,5,5.000001]);
check('fixed ignores tolerance',{meshMode:'fixed',meshTolerance:NaN});
values('reach',[NaN,0,15-2e-9,15-0.5e-9,15,2000,2001]);
for(const key of ['diameter','step','resolution','feed','plunge','rpm','safe','flute']){
 values(key,[-Infinity,-1,0,NaN,1e6,1000001,Infinity]);
}
values('diameter',[1.2499999999999998,1.25,1.2500000000000002]);
values('step',[5.2,5.200000000000001,Number.MIN_VALUE]);
for(const key of ['marginX','marginY','bottomMargin','top'])values(key,[-1,NaN,10000,10001],{safe:10002});
values('originPoint',[-1,0,4,8,9,1.5,NaN]);
values('originAxis',['x+','y+','x-','y-','z+']);
values('originRef',['stock','model','custom','bad']);
values('originZ',['model-top','stock-top','bottom','stock-bottom','custom','bad'],{top:2.005,bottomMargin:1,originZValue:0.0007});
for(const key of ['originX','originY','originZValue']){
 values(key,[-100001,-100000,100000,100001,NaN],{originRef:'custom',originZ:'custom'});
}
check('inactive custom coordinates',{originX:NaN,originY:Infinity,originZValue:NaN});
values('limitTopRef',['stock-top','model-top','model-bottom','custom','bad']);
values('limitBottomRef',['stock-top','model-top','model-bottom','custom','spoilboard','stock-bottom','bad']);
values('limitTopOffset',[NaN,-100001,-100000,-2e-9,-1e-9,0,100000,100001],{safe:100001});
values('limitBottomOffset',[NaN,-100001,-100000,-2e-9,-0.5e-9,0,100000,100001]);
check('bottom under STL',{limitBottomOffset:-1,bottomMargin:10});
check('bottom above stock',{limitBottomRef:'model-top',limitBottomOffset:2e-9});
check('round up safe equality',{safe:1.001,top:1.0001});
check('fractional origin',{originZ:'custom',originZValue:-0.0006,limitBottomOffset:1.5011});
values('safe',[0.00199,0.002,0.0020000000000000005,1,10]);
values('direction',['x','y','bad']);
values('faceMultiPass',[false,true,1,'invalid']);
for(const key of ['faceMarginX','faceMarginY'])values(key,[-1,0,10000,10001,Infinity,NaN]);
check('inactive extra controls',{faceExtraPasses:NaN,depth:NaN});
const multi={faceMultiPass:true};
values('faceExtraPasses',[0,1,2.5,14,15,100000,100001,NaN],multi);
values('depth',[0,0.00099999,0.001,14.53,14.531,15,15.000000002,1e6,1000001,NaN],multi);
check('87500 layers',{...multi,top:100,safe:101,faceExtraPasses:87499,depth:0.001});
check('87501 layers',{...multi,top:100,safe:101,faceExtraPasses:87500,depth:0.001});
check('fractional G54 multipass',{...multi,depth:1.2347,faceExtraPasses:5,originZ:'custom',originZValue:-0.0006,top:0.4});
for(const [name,patch] of Object.entries({
 extension_first:{faceExtension:-1,flutes:0,diameter:0},
 flutes_first:{flutes:0,pathControl:'bad',reach:0},
 motion_first:{pathControl:'bad',meshMode:'bad'},
 mesh_first:{meshTolerance:0,reach:0},
 reach_first:{reach:1,diameter:0},
 positive_first:{diameter:0,top:-1},
 margins_first:{marginX:-1,step:10},
 step_first:{step:10,originPoint:9},
 origin_first:{originPoint:9,limitTopRef:'bad'},
 spoilboard_first:{limitBottomRef:'spoilboard',limitTopRef:'bad'},
 lower_first:{limitBottomOffset:-1,limitTopOffset:-1},
 upper_first:{limitTopOffset:-1,limitBottomRef:'stock-top',limitBottomOffset:1},
 rounded_safe_first:{safe:1,top:1,faceMarginY:-1},
 face_boolean_first:{faceMultiPass:0,faceMarginX:-1},
 face_margin_first:{...multi,faceMarginX:-1,faceExtraPasses:0},
 count_first:{...multi,faceExtraPasses:0,depth:0},
 depth_first:{...multi,depth:0,safe:0.001},
 bottom_before_budget:{...multi,faceExtraPasses:100000},
 safe_first:{safe:0.002,direction:'invalid'},
}))check(name,patch,name==='extension_first'?'editor':'precedence');
// Scope refusals are independent of reference errors, not parity successes.
const unsupported=(name,fields=p,opts={})=>cases.push({name,kind:'scope',line:line(model,fields,opts),expected:'unsupported'});
unsupported('rotary mode',p,{mode:'rotary'});
unsupported('assembly or DXF',p,{mesh:false});
unsupported('fixture',p,{fixtures:1});
unsupported('invalid dimensions',p,{size:[72,72,0]});
for(const [k,v] of Object.entries({areaMode:'faces',tool:'face-mill',operation:'rough',areaFaces:'not-empty',
 allowance:1,faceZ:1,faceZRef:'custom',faceSelectionMode:'other',rotaryAngle:0,assemblyIds:[],diameter:'6.5'})){
 unsupported('outside '+k,{...p,[k]:v});
}
for(const k of Object.keys(p)){
 const rest={...p};
 delete rest[k];
 unsupported('replace '+k,{...rest,unknown:0});
}
const short={...p};
delete short.step;
unsupported('missing step',short);
unsupported('duplicate key',short,{duplicate:'diameter'});

const binary=path.join(folder,process.platform==='win32'?'validate.exe':'validate');
const wasm=path.join(folder,'validate.wasm');
const useWasm=process.argv.includes('--wasm');
const flags=['--edition=2021','-Dwarnings','-O','native/examples/face_validation.rs'];
const version=execFileSync('rustc',['--version'],cwd).trim();
execFileSync('rustc',[...flags,'-o',binary],cwd);
const output=execFileSync(binary,[],{...cwd,input:cases.map(c=>c.line+'\n').join(''),maxBuffer:8*1024*1024});
const lines=output.trimEnd().split(/\r?\n/);
assert.equal(lines.length,cases.length);
let module;
if(useWasm){
 execFileSync('rustc',[...flags,'--target=wasm32-unknown-unknown','--crate-type=cdylib','-o',wasm],cwd);
 const {instance}=await WebAssembly.instantiate(fs.readFileSync(wasm));
 module=instance.exports;
}
for(const [i,c] of cases.entries()){
 assert.equal(lines[i],c.expected,'native '+c.name);
 if(!module)continue;
 module.reset_case();
 for(const byte of Buffer.from(c.line))module.append_byte(byte);
 const length=module.compare_case();
 const actual=Buffer.from(module.memory.buffer,module.output_ptr(),length).toString('utf8');
 assert.equal(actual,c.expected,'wasm '+c.name);
}
const totals={all:cases.length,differential:cases.filter(c=>c.kind!=='scope').length,
 workers:cases.filter(c=>c.kind==='worker').length,accepted:cases.filter(c=>c.expected.startsWith('ok ')).length,
 errors:cases.filter(c=>c.expected.startsWith('error ')).length,
 precedence:cases.filter(c=>c.kind==='precedence'||c.name==='extension_first').length,
 unsupported:cases.filter(c=>c.kind==='scope').length};
const targets=useWasm?['native','wasm']:['native'];
fs.writeFileSync(path.join(folder,'report.json'),JSON.stringify({sha,version,node:process.version,
 targets,totals,cases:cases.map(({name,kind,line,expected})=>({name,kind,line,
  outcome:expected.startsWith('ok ')?'ok':expected,hash:hash(expected)}))},null,2)+'\n');
console.log('PASS',sha,version,targets,totals);
