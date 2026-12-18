import assert from 'node:assert/strict';
import {planHybridLevel} from '../../../src/cam/adaptive/adaptive-hybrid.js';
import {certifyTransferEngagement,coverageLedger,sweptStock} from '../../../src/cam/adaptive/adaptive-2d.js';
import {traceAdaptive2DWave} from '../../../src/cam/adaptive/adaptive-2d-wave.js';
import {adaptiveLinkSweepIsClear} from '../../../src/cam/adaptive/adaptive-2d-links.js';
import {generate,gcode,validatedHybridStops} from '../../../src/cam/engine.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {motionPlan,createStock,removeSweep} from '../../../src/simulation/simulation.js';
import {demoAdaptive3D} from '../../../src/cam/adaptive/adaptive-3d.js';

const bounds={min:[0,0],max:[24,16]};
const stock=sweptStock(2,{stockBounds:bounds},bounds);
stock.acceptInset([2,2],[8,2],.02);
assert.ok(stock.certifies(5,3.97,.009));
assert.ok(!stock.clear(5,3.99)&&!stock.coversAxis([2,2],[8,2]));
assert.equal(stock.diskWitness(5,3.99,0),null);

// Three separate tool-center windows at the stock edge. The opening is
// fixed at X2, but stack order would cross the middle window twice.
function splitFronts(localFronts){
 const bounds={min:[0,0],max:[32,10]},entry={stockBounds:bounds};
 const radius=2,radialEngagement=.8,tolerance=.1,z=-1;
 const engagementDegrees=Math.acos(1-radialEngagement/radius)*180/Math.PI;
 const stock=sweptStock(radius,entry,bounds);
 const coverage=coverageLedger({hx:.25,hy:.05,nx:100,ny:1,x0:2.25,y0:.075,target:[0,32,96]},entry,radius,tolerance);
 const seeds=[10,26,2].map(x=>({point:[x,-2.01],heading:0})),root=seeds.at(-1).point;
 const geometry={...bounds,segment:(a,b)=>seeds.some(({point:[x]})=>
  [a,b].every(([u,v])=>u>=x&&u<=x+.5&&v>=-2.01&&v<=-1.81))?Infinity:0};
 const p={radius,radialEngagement,tolerance,engagementDegrees,clearance:radius,waveLayout:'long-straight',
  entry:{center:root,radius},snap:n=>Math.round(n*1000)/1000,safeZ:5,localFronts};
 const cuts=[],visits=[root[0]];
 let position=root,travel=0;
 const certify=(s,a,b)=>certifyTransferEngagement(s,a,b,radius,engagementDegrees,radialEngagement);
 traceAdaptive2DWave({geometry,stock,coverage,p,root,z,verifiedSeeds:seeds,
  clearedSweep:adaptiveLinkSweepIsClear,certifyEngagement:certify,
  append(kind,to){
   const point=to.slice(0,2);
   // Append runs before the current move is accepted into the swept stock.
   if(kind==='cut'){
    assert.ok(geometry.segment(position,point)>=radius&&certify(stock,position,point));
    cuts.push([position,point]);
   }
   if(kind==='link')assert.ok(adaptiveLinkSweepIsClear(stock,position,point,radius));
   if(kind==='rapid'||kind==='link')travel+=Math.hypot(point[0]-position[0],point[1]-position[1]);
   if(kind==='entry')visits.push(point[0]);
   position=point;
  }});
 assert.equal(coverage.areas().remainingArea,0);
 return {visits,cuts,travel};
}
const legacyFronts=splitFronts(false),localFronts=splitFronts(true);
assert.deepEqual(splitFronts(),legacyFronts);
assert.deepEqual(legacyFronts.visits,[2,26,10]);
assert.deepEqual(localFronts.visits,[2,10,26]);
assert.deepEqual(localFronts.cuts.toSorted(),legacyFronts.cuts.toSorted());
assert.ok(localFronts.travel<legacyFronts.travel*.7);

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
