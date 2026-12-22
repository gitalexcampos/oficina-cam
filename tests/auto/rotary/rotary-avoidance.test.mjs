import assert from 'node:assert/strict';
import {rotaryDemoModel,sweptRadius} from '../../../src/cam/rotary/rotary-geometry.js';
import {rotarySurfacePaths} from '../../../src/cam/rotary/rotary-surface.js';
import {createCylindricalProgram,limitRotaryTrace} from '../../../src/cam/rotary/rotary-trace-plan.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {cutterProfile} from '../../../src/tools/cutter.js';
import {requiresToolChange} from '../../../src/postprocessors/program.js';
import {createFixtureCollisionQuery} from '../../../src/safety/fixtures.js';
import {planRotaryExclusion,rotaryExclusionLabel,trimTrace} from '../../../src/cam/rotary/rotary-avoidance.js';
import * as guards from '../../../src/cam/rotary/rotary-guards.js';
import * as collisions from '../../../src/cam/rotary/rotary-collisions.js';
const kit={...guards,...collisions,sweptRadius};
const engine={createFixtureCollisionQuery,cutterProfile,requiresToolChange};
const axis={side:'x-',minAngle:-360,maxAngle:360,maxFeed:600,acceleration:90,continuous:true,
 chuck:{diameter:64,length:20},jaws:{count:4,gripDiameter:40,depth:10,width:10,height:8,phase:0},
 autoAvoid:true,safetyMargin:1};
const machine={...defaultMachineProfile(),rotaryA:axis,holderDiameter:14,holderLength:22};
const base={operation:'trace',tool:'flat',diameter:4,feed:800,plunge:180,rpm:12000,
 depth:.5,safe:5,top:0,flute:10,reach:26,shankDiameter:4};
const stock={diameter:40,length:100,clearance:4,reverse:false,offsetX:0,angle:0};
const hit={kind:'collision'};
const build=(result,m=machine)=>createCylindricalProgram([{name:'QA',result,toolNumber:1}],m,kit,engine);
const protect=(r,m=machine,h=hit)=>planRotaryExclusion(r,h,null,m,kit,engine,'en');
for(const right of [false,true])for(const reverse of [false,true]){
 const m={...machine,rotaryA:{...axis,side:right?'x+':'x-'}};
 const result={p:{...base,cylinderTrace:{...stock,reverse}},modelSize:[96,8,2],
  paths:[[[48,4,-.5],[right?96:0,4,-.5],[right?96:0,7,-.5],[48,7,-.5]]]};
 const initial=structuredClone(result);
 assert.throws(()=>build(result,m),e=>e.rotaryHit?.kind==='collision');
 const out=protect(result,m).result;
 assert.deepEqual(result,initial);
 assert.equal(out.paths.length,2);
 assert.ok(out.paths[0].at(-1)[1]!==out.paths[1][0][1]);
 const plan=build(out,m),nc=[...plan.lines()];
 assert.ok(nc.some(l=>l.includes('WORKHOLDING EXCLUSION')));
 assert.equal(plan.moves.filter(m=>m.kind==='plunge').length,2);
 for(const move of plan.moves){
  if(move.kind==='cut')for(const pt of [move.a,move.b])assert.ok(Math.abs(pt[0])<=36.995);
  if(move.kind==='index'||move.kind==='rapid'&&move.a[0]!==move.b[0])assert.ok(Math.min(move.a[2],move.b[2])>=plan.safeZ);
 }
 for(const lang of ['pt','en','es','de','fr','it','ru','tr'])assert.match(rotaryExclusionLabel(out,lang),/X .*mm/);
 assert.equal(protect(result,{...m,rotaryA:{...axis,autoAvoid:false}}),null);
 for(const kind of ['invalid','unknown','unsafe'])assert.equal(protect(result,m,{kind}),null);
 assert.throws(()=>protect(result,{...m,holderDiameter:null}),/holder/i);
 assert.throws(()=>protect({...result,paths:[[[right?95:0,4,-.5],[right?96:1,4,-.5]]]},m),/No safe path/);
}
// A right-hand override must not disable automatic protection of the
// left chuck. The final NC is independently checked against both limits.
{
 const source={p:{...base,cylinderTrace:stock,rotarySides:{left:0,right:26.0002}},modelSize:[96,8,2],
  paths:[[[0,2,-.5],[96,4,-.5],[0,6,-.5]]]};
 const requested=limitRotaryTrace(source,engine,'en',{trimTrace});
 assert.equal(requested.paths.length,2);
 assert(!requested.rotaryExclusion);
 assert.throws(()=>build(requested),e=>e.rotaryHit?.kind==='collision');
 const r=protect(requested).result;
 assert.equal(r.paths.length,2);
 const seq=build(r);
 assert.equal(seq.moves.filter(m=>m.kind==='plunge').length,2);
 for(const m of seq.moves)if(m.kind==='cut'){
  for(const [x] of [m.a,m.b])assert(x>=-36.994&&x<=21.999);
 }
}
// The holder alone determines the limiting X when it reaches the plate.
// The shank does not acquire the holder's full radius when the latter is high.
const radial={p:{...base,tool:'ball',operation:'parallel',rotaryFinish:{...stock,
 mode:'model',prepared:true,offsetY:0,offsetZ:0,tolerance:.06,step:1,scallop:.05,depth:1}},
 paths:[[[-40,0,14],[40,0,14]]]};
const tall={...machine,holderDiameter:30,rotaryA:{...axis,chuck:{diameter:96,length:22}}};
const {retry}=protect(radial,tall);
assert.equal(retry.lo,-33.994);assert.equal(protect(radial).retry.lo,-36.994);
for(const strategy of ['longitudinal','circular','spiral']){
 const p={...radial.p,rotaryFinish:{...radial.p.rotaryFinish,strategy}};
 const model=rotaryDemoModel();
 const output=rotarySurfacePaths(model,p,()=>{},'en',retry);
 const r={p,paths:output.paths,surfaceStats:output.stats,modelSize:model.size,rotaryExclusion:{bands:retry.bands}};
 const plan=build(r,tall);
 assert.ok(plan.moves.some(m=>m.kind==='cut'));
 for(const row of r.paths)for(const pt of row)assert.ok(pt[0]>=retry.lo-1e-8);
 assert.throws(()=>rotarySurfacePaths(model,p,()=>{},'en',{...retry,lo:40}),/No safe/);
}
// Omit an entire peck cycle, preserve the other cycle and its full retract.
const drill={p:{...base,operation:'drill',tool:'drill',drillAngle:118,rotaryAngle:0},
 paths:[0,1,2,3].map(i=>[[i<2?2:20,0,4],[i<2?2:20,0,-(i%2+1)]]),
 drilling:{holes:2,plunges:4},pathEntryHeights:[4,4,4,4],pathRetractHeights:[45,4,45,4]};
const limited=planRotaryExclusion(drill,hit,stock,machine,kit,engine,'en',r=>{
 if(r.paths.at(-1)[1][0]===2)throw Object.assign(Error('collision'),{rotaryHit:hit});
}).result;
assert.equal(limited.drilling.holes,1);assert.equal(limited.drilling.plunges,2);
assert.deepEqual(limited.pathRetractHeights,[45,4]);assert.deepEqual(limited.paths,drill.paths.slice(2));
console.log('PASS: protected Trace, drill cycles, three rotary layouts, holder reach and independent NC preflight.');
