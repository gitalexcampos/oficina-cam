import assert from 'node:assert/strict';
import {planHybridLevel} from './dist/adaptive-hybrid.js';
import {sweptStock} from './dist/adaptive-2d.js';
import {generate,gcode,validatedHybridStops} from './dist/engine.js';
import {defaultMachineProfile} from './dist/machine-profile.js';
import {motionPlan,createStock,removeSweep} from './dist/simulation.js';
import {demoAdaptive3D} from './dist/adaptive-3d.js';

const bounds={min:[0,0],max:[24,16]};
const stock=sweptStock(2,{stockBounds:bounds},bounds);
stock.acceptInset([2,2],[8,2],.02);
assert.ok(stock.certifies(5,3.97,.009));
assert.ok(!stock.clear(5,3.99)&&!stock.coversAxis([2,2],[8,2]));
assert.equal(stock.diskWitness(5,3.99,0),null);

const p={operation:'adaptive3d',adaptiveEngagement:true,adaptiveHybrid:true,tool:'flat',
 diameter:4,flute:18,step:1,meshMode:'adaptive',meshTolerance:.1,resolution:.3,
 feed:800,plunge:120,rpm:12000,safe:8,depth:2,allowance:.2,marginX:0,marginY:0,
 top:0,direction:'x',areaMode:'stock',adaptiveLoad:.8,adaptiveFineStep:1,
 adaptiveHelixDiameter:2,adaptiveRampAngle:3};
function turnCase({kind='main',deviation=.02,safeModel=()=>true,landing=false,link=false,inside=false}={}){
 const points=inside?[[4,5,-2],[9,5,-2],[12,6,-2]]:[[-15,2,-2],[-10,2,-2],[-6,3,-2]];
 const paths=[points],linkSegments=new WeakSet(),pathExactStops=[],hybridLinks=[];
 if(landing)paths.push([points[1].slice(),[-10,4,-2]]);
 if(link)linkSegments.add(points[2]);
 const stats={engagementLimitDegrees:Math.acos(.6)*180/Math.PI};
 planHybridLevel({paths,pathStart:0,pathRampEnds:paths.map(()=>0),pathExactStops,hybridLinks,
  engagement:{stats,linkSegments},level:{kind,z:-2},safeModel,p,bounds,deviation});
 return pathExactStops[0];
}
assert.deepEqual(turnCase(),[]);
for(const opts of [{kind:'fine'},{deviation:0},{deviation:.2},{safeModel:()=>false},{landing:true},{link:true},{inside:true}]){
 assert.deepEqual(turnCase(opts),[1]);
}
const model=demoAdaptive3D(),machine=defaultMachineProfile();
assert.throws(()=>generate(model,{...p,adaptiveEngagement:false}),/Adaptativo 3D/);
assert.throws(()=>generate(model,{...p,adaptiveHybrid:'true'}),/Adaptativo 3D/);
const result=generate(model,p);
assert.ok(validatedHybridStops(result));
assert.ok(result.adaptive3d.hybrid.blended>0);
assert.ok(result.adaptive3d.hybrid.exact>0);
const exact={...result,p:{...result.p,adaptiveHybrid:false}};
const plan=motionPlan(result,machine),baseline=motionPlan(exact,machine);
assert.ok(plan.duration<baseline.duration);
assert.deepEqual(plan.segments.map(s=>[s.kind,s.a,s.b,s.feed]),baseline.segments.map(s=>[s.kind,s.a,s.b,s.feed]));
const material=createStock(result);
for(const s of plan.segments){
 const before=material.removed;
 removeSweep(material,s.a,s.b,p);
 if(s.kind==='rapid'||s.kind==='plunge')assert.equal(material.removed,before);
 if(s.kind==='cut'&&(result.pathRampEnds[s.pathIndex]||result.pathExactStops[s.pathIndex].includes(s.pointIndex))){
  assert.ok(s.motion.exitSpeed<1e-8);
 }
}
assert.match(gcode(result),/^G64$/m);
assert.doesNotMatch(gcode(exact),/^G64$/m);
console.log('PASS: hybrid stock inset, clearance, re-entry locks, bounded path control and stock replay.');
