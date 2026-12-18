import assert from 'node:assert/strict';
import fs from 'node:fs';
import {readDXF,prepareDXFDrawing,dxfPaths,dxfStockModel} from '../../../src/importers/dxf.js';
import {generate} from '../../../src/cam/engine.js';
import {requiresToolChange} from '../../../src/postprocessors/program.js';
import {cutterProfile} from '../../../src/tools/cutter.js';
import {createFixtureCollisionQuery} from '../../../src/safety/fixtures.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {createCylindricalProgram,limitRotaryTrace} from '../../../src/cam/rotary/rotary-trace-plan.js';
import {trimTrace} from '../../../src/cam/rotary/rotary-avoidance.js';
import {sweptRadius} from '../../../src/cam/rotary/rotary-geometry.js';
import * as guards from '../../../src/cam/rotary/rotary-guards.js';
import * as collisions from '../../../src/cam/rotary/rotary-collisions.js';

const engine={requiresToolChange,cutterProfile,createFixtureCollisionQuery};
const kit={...guards,...collisions,sweptRadius};
const axis={side:'x-',minAngle:-360,maxAngle:360,maxFeed:300,acceleration:60};
const machine={...defaultMachineProfile(),rotaryA:axis,toolChangeSeconds:18,
 axes:{x:{maxFeed:240,acceleration:90},z:{maxFeed:100,acceleration:60}}};
const cylinderTrace={diameter:40,length:60,offsetX:0,angle:0,reverse:false,clearance:3};
const p={operation:'trace',areaMode:'dxf-profile',tool:'vbit',vAngle:60,diameter:6,tipDiameter:0,flute:6,reach:12,
 shankDiameter:6,feed:800,plunge:140,rpm:12000,step:1,depth:.5,safe:6,top:1,resolution:.2,marginX:0,marginY:0,
 bottomMargin:0,originRef:'model',originZ:'stock-top',originPoint:0,allowance:0,direction:'x',
 limitTopRef:'stock-top',limitBottomRef:'stock-bottom',cylinderTrace};
const raw=fs.readFileSync(new URL('../../fixtures/trace.dxf',import.meta.url),'utf8');
const model=dxfStockModel(prepareDXFDrawing(readDXF(raw),{unit:'mm',thickness:3,name:'trace.dxf'}));
const ids=dxfPaths(model.dxf).map(a=>a.id);
const result=generate(model,{...p,dxfProfileIds:ids});
const primary={result,toolNumber:7,name:'raw(X)\nM30'};
const build=(entries=[primary],m=machine,k=kit)=>createCylindricalProgram(entries,m,k,engine);
const job=build();
assert.equal(job.cylindrical,true);
assert.equal(job.safeZ,25);
const raised=build([primary],{...machine,holderDiameter:8,holderLength:10,
 rotaryA:{...axis,chuck:{diameter:60,length:20},safetyMargin:6}});
assert.equal(raised.safeZ,36.002);
assert.ok([...raised.lines()].includes('G0 Z36.002'));
const fixture={...machine,holderDiameter:8,holderLength:10,rotaryA:{...axis,chuck:{diameter:60,length:20},
 jaws:{count:3,depth:3,width:6,height:6,phase:0,gripDiameter:40},tailstock:{diameter:28,length:20,tipLength:10,tipDiameter:12}}};
const sampleLines=[...build([primary],{...fixture,rotaryA:{...fixture.rotaryA,exampleHardware:true}}).lines()];
assert(sampleLines.some(line=>line.includes('EXAMPLE DIMENSIONS - ACTUAL SETUP NOT VERIFIED')));
assert(!sampleLines.some(line=>line.includes('ONLY REGISTERED WORKHOLDING CHECKED')));
assert(sampleLines.every(s=>s.length<=79&&/^[ -~]+$/.test(s)));
assert.deepEqual(sampleLines.filter(s=>!s.startsWith('(')),[...build([primary],fixture).lines()].filter(s=>!s.startsWith('(')));
assert.equal(job.config.width,40);
assert.equal(job.moves.filter(m=>m.kind==='plunge').length,4);
assert.equal(job.moves.filter(m=>m.kind==='cut').length,result.paths.reduce((n,path)=>n+path.length-1,0));
assert.equal(job.moves[0].start,0);
assert.equal(job.moves.at(-1).end,job.duration);
assert.equal(job.moves.at(-1).b[2],job.safeZ);
const lines=[...job.lines()];
assert.deepEqual(lines.slice(-3),['G94','M5','M30']);
assert.equal(lines.filter(s=>s==='M30').length,1);
assert(!lines.some(s=>/^G[23] /.test(s)));
assert(!lines.some(s=>s.includes('G64')));
assert(lines.every(s=>s.length<=79&&/^[ -~]+$/.test(s)));
const near=(x,y,tol=1e-7)=>assert(Math.abs(x-y)<=tol,x+' != '+y);
const first=job.moves.find(m=>m.kind==='cut');
assert.equal(first.a[0],-16.5);
assert.equal(first.b[0],3.5);
near(first.a[3]*Math.PI/180*20,-8.5,2e-6);
assert.equal(first.a[3],first.b[3]);
assert.equal(first.a[2],19.5);
assert(job.moves.some(m=>m.kind==='cut'&&m.a[0]!==m.b[0]&&m.a[3]!==m.b[3]));
// Independent NC interpreter, matching every move rather than the endpoints alone.
function compare(plan){
 let inverse=false,last=[0,0,plan.safeZ,0],i=0;
 const motions=plan.moves.filter(m=>m.kind!=='dwell');
 for(const line of plan.lines()){
  if(line==='G93')inverse=true;
  if(line==='G94')inverse=false;
  if(!/^G[01] /.test(line))continue;
  const words=Object.fromEntries(Array.from(line.matchAll(/([XYZAF])(-?[0-9.]+)/g),m=>[m[1],Number(m[2])]));
  const next=['X','Y','Z','A'].map((k,j)=>words[k]??last[j]);
  if(next.every((v,j)=>v===last[j]))continue;
  const m=motions[i++];
  assert.deepEqual(last,m.a);assert.deepEqual(next,m.b);
  assert.equal(m.kind==='cut',inverse);
  if(line.startsWith('G1 '))assert.equal(words.F,m.feed);
  const d=m.end-m.start,dx=Math.abs(next[0]-last[0]),da=Math.abs(next[3]-last[3]);
  if(inverse){
   assert.match(line,/^G1 X-?[\d.]+ A-?[\d.]+ F[\d.]+$/);
   near(d,60/words.F);
   const peak=60/(d-m.rampSeconds);
   assert(peak*dx<=machine.axes.x.maxFeed+1e-7);
   assert(peak*da<=axis.maxFeed+1e-7);
   assert(peak*Math.hypot(dx,da*plan.config.width*Math.PI/360)<=p.feed+1e-7);
  }else if(dx||da){
   assert(!(dx&&da));assert.equal(next[2],plan.safeZ);assert.equal(last[2],plan.safeZ);
  }
  last=next;
 }
 assert.equal(i,motions.length);
}
compare(job);
const entry=(points,extra={},tool={},number=4)=>({name:'Cylindrical',toolNumber:number,
 result:{...result,modelSize:[40,40,3],p:{...p,...tool,cylinderTrace:{...cylinderTrace,...extra}},
 paths:[points.map(([x,y])=>[20+x,20+y,.5])]}});

// A manual reserve is measured from the blank, before A reversals. A
// disconnected return must not be joined along the new X boundary.
for(const reverse of [false,true])for(const shape of [{},{tipDiameter:.4},{tool:'ball'},{tool:'flat'},{tool:'tapered-ball',taperAngle:3}]){
 const source=entry([[-20,-9],[12,-3],[12,1],[-20,9]],{offsetX:1.6,reverse},
  {...shape,rotarySides:{left:18.2013,right:23.6027}});
 const saved=structuredClone(source),tool=source.result.p;
 const radius=tool.tool==='flat'?3:tool.tool==='ball'?Math.sqrt(2.75):cutterProfile(tool).radiusAtHeight(.5);
 const clipped=limitRotaryTrace(source.result,engine,'en',{trimTrace});
 assert.deepEqual(source,saved);
 assert.equal(clipped.paths.length,2);
 assert(!clipped.rotaryExclusion);
 const request={...source,parameters:tool,result:clipped};
 const sim=build([request]);
 compare(sim);
 assert.equal(sim.moves.filter(m=>m.kind==='plunge').length,2);
 assert([...sim.lines()].some(l=>l.includes('X STOCK RESERVES MM')));
 for(const m of sim.moves)if(m.kind==='cut'){
  for(const [x] of [m.a,m.b]){
   assert(x-radius>=-11.7987-1e-9&&x+radius<=6.3973+1e-9);
   assert(Math.min(x-radius+11.7987,6.3973-x-radius)<.001001);
  }
 }
 assert.throws(()=>build([source]),/left and right/);
 assert.throws(()=>build([{...request,parameters:{...tool,rotarySides:{left:0,right:1}}}]),/left and right/);
}
{
 const original=entry([[-20,0],[20,2]],{},{tool:'flat',rotarySides:{left:22,right:0}});
 const clip=r=>limitRotaryTrace(r,engine,'en',{trimTrace});
 const row=clip(original.result),seq=build([{...original,result:row}]);
 assert.equal(seq.moves.find(m=>m.kind==='cut').a[0],-5);
 assert.equal(seq.moves.find(m=>m.kind==='cut').b[0],20);
 for(const sides of [null,{},[1,2],{left:-1,right:0},{left:31,right:29},{left:29,right:29},
  {left:NaN,right:3},{left:1,right:Infinity},{left:0,right:58}]){
  const invalid=structuredClone(original);
  invalid.result.p.rotarySides=sides;
  assert.throws(()=>clip(invalid.result),/left and right/);
  assert.throws(()=>build([invalid]),/left and right/);
 }
 const zero=structuredClone(original);
 zero.result.p.rotarySides={left:0,right:0};
 assert.equal(clip(zero.result),zero.result);
 const ordinary=structuredClone(zero);
 delete ordinary.result.p.rotarySides;
 assert.deepEqual([...build([zero]).lines()],[...build([ordinary]).lines()]);
}
const spiral=entry([[-7,-20*Math.PI],[8,20*Math.PI]]);
const wrap=build([spiral]);
const turn=wrap.moves.find(m=>m.kind==='cut');
assert.deepEqual(turn.a,[-7,0,19.5,-180]);
assert.deepEqual(turn.b,[8,0,19.5,180]);
near(turn.end-turn.start,72+5/60,.0001);
compare(wrap);
const backwards=build([entry([[-7,-20*Math.PI],[8,20*Math.PI]],{reverse:true})]);
const back=backwards.moves.find(m=>m.kind==='cut');
assert.equal(back.a[3],180);assert.equal(back.b[3],-180);
compare(backwards);
const vertical=entry([[0,0],[0,10*Math.PI]],{angle:65,offsetX:3});
const double=build([spiral,entry([[0,0],[0,10*Math.PI]],{angle:65,offsetX:3},{},9)]);
compare(double);
assert.deepEqual(double.moves.filter(m=>m.kind==='cut').at(-1).b,[3,0,19.5,155]);
assert.equal(double.toolChanges,1);
assert(double.moves.some(m=>m.kind==='dwell'&&m.end-m.start===18));
assert([...double.lines()].includes('T9 M6'));
assert.throws(()=>build([spiral,entry([[0,0],[0,10]],{length:61})]),/setup/);
assert.throws(()=>build([spiral,{...vertical,parameters:{...p,cylinderTrace}}]),/setup/);
assert.throws(()=>build([spiral],defaultMachineProfile()),/machine/);
assert.throws(()=>build([spiral],{...machine,rotaryA:{...axis,minAngle:-179}}),/travel/);
assert.throws(()=>build([entry([[0,0],[0,41*Math.PI]])]),/turn/);
assert.throws(()=>build([entry([[0,0],[0,.0000001]])]),/precision/);
assert.throws(()=>build([entry([[0,0],[0,2],[0,.0000001]])]),/precision/);
assert.throws(()=>build([entry([[0,0],[0,2]],{diameter:1})]),/depth/i);
assert.throws(()=>build([entry([[0,0],[0,2]],{},{vAngle:165})]),/depth/i);
assert.throws(()=>build([entry([[0,0],[0,2]],{},{operation:'parallel'})]),/setup/);
// 0.5 mm deep sharp V fits here; a flat V tip and ball do not.
const edge=[[0,0],[29.6,0]];
build([entry(edge)]);
for(const shape of [{tipDiameter:.4},{tool:'ball'},{tool:'flat'},{tool:'tapered-ball',taperAngle:3}])
 assert.throws(()=>build([entry(edge,{},shape)]),/cylinder end/);
// At A90 the turn crosses the top jaw, even though its two ends miss the jaws.
const hardware={...machine,holderLength:22,holderDiameter:10,rotaryA:{...axis,chuck:{diameter:80,length:20},
 jaws:{count:4,gripDiameter:40,width:6,height:8,phase:0,depth:8}}};
const safe=build([spiral],hardware);
assert.equal(safe.safeZ,43);
assert.throws(()=>build([entry([[-24,-5*Math.PI],[-24,5*Math.PI]],{angle:90})],hardware),
 err=>err.rotaryHit?.part==='jaws'&&err.rotaryHit?.motion==='cut');
assert.throws(()=>build([spiral],{...hardware,holderLength:null}),/holder/);
assert.throws(()=>build([spiral],machine,{...kit,checkCylindricalCollisions:()=>({kind:'invalid'})}),/blocked/);
const loose={...hardware,rotaryA:{...hardware.rotaryA,jaws:{...hardware.rotaryA.jaws,gripDiameter:44}}};
assert.throws(()=>build([spiral],loose),/jaws.*stock/);
assert.throws(()=>{job.moves.at(-1).b[0]=42;},TypeError);
assert.deepEqual([...job.lines()],lines);
console.log('PASS: cylindrical Trace DXF, open/closed, inverse time XA and feed limits, reversal, G54, tool changes, rounded travel, workholding preflight and exact NC replay.');
