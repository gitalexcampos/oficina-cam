import assert from 'node:assert/strict';
import {generate,gcodeLines,toWork,pathDirectLink} from '../../../src/cam/engine.js';
import {motionPlan,simulationMotionSegments,createStock,removeSweep} from '../../../src/simulation/simulation.js';
import {analyzeFixtureCollisions,validateFixtures} from '../../../src/safety/fixtures.js';
import {ncMotionRecords,ncDuration} from '../../helpers/nc-test-parser.mjs';

const model={size:[32,18,5],triangles:[[0,0,-5,32,0,-5,32,18,-5],[0,0,-5,32,18,-5,0,18,-5]]};
const base={operation:'parallel',tool:'ball',diameter:2,flute:10,reach:25,shankDiameter:2,holderDiameter:10,holderLength:10,step:.5,resolution:.5,feed:1800,plunge:300,rpm:15000,safe:12,depth:2,allowance:0,marginX:0,marginY:0,top:0,direction:'x',areaMode:'stock',meshMode:'adaptive',meshTolerance:.03,originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.4567,originAxis:'x+'};
const box={id:'clamp',name:'Clamp',type:'box',x:16,y:9,z:-5,width:3,depth:3,height:10,diameter:3,rotation:0,clearance:.5};
const metrics=[];
for(const type of ['box','cylinder']){
 const fixtures=validateFixtures([{...box,type}]),result=generate(model,base,undefined,{fixtures}),plan=motionPlan(result);
 assert.ok(result.fixtureAvoidance.splitPaths>0,'fixture really clips the cutting rows');
 assert.ok(result.fixtureAvoidance.replannedLinks,'post-exclusion stock is replayed');
 assert.ok(result.links.directLinks>20,'unaffected adjacent raster rows retain low connections');
 assert.ok(result.links.smoothLoops>10,'safe smooth reversals survive exclusion');
 assert.ok(result.links.fixtureRetracts>0,'crossing the fixture still requires a high transfer');
 assert.ok(result.links.fullRetracts<result.paths.length/2,'fixture does not force a lift on every pass');
 assert.equal(analyzeFixtureCollisions(result,fixtures,{segments:simulationMotionSegments(result)}).collisions.length,0);
 // Away from the clamp, adjacent full-length rows must have a cutting link,
 // even though another part of this same operation was split by the fixture.
 let farLinks=0;
 for(let i=1;i<result.paths.length;i++){
  const a=result.paths[i-1].at(-1),b=result.paths[i][0];
  if(Math.abs(a[1]-b[1])>.51||Math.abs(a[1]-b[1])<.49||Math.abs(a[0]-b[0])>.01)continue;
  if(Math.min(a[1],b[1])>13||Math.max(a[1],b[1])<5){assert.ok(pathDirectLink(result,i),'far end of an adjacent pass does not lift');farLinks++;}
 }
 assert.ok(farLinks>10);
 const stock=createStock(result);let rapidRemoval=0;
 for(const segment of plan.segments){const before=stock.removed;removeSweep(stock,segment.a,segment.b,result.p);if(segment.kind==='rapid')rapidRemoval=Math.max(rapidRemoval,stock.removed-before);}
 assert.ok(rapidRemoval<1e-7,'low rapid certificates use retained cuts, never material omitted beside the fixture');
 const old={...result,pathDirectLinks:result.paths.map(()=>null),pathSmoothLinks:result.paths.map(()=>null),pathEntryHeights:result.paths.map(()=>result.p.safe),pathRetractHeights:result.paths.map(()=>result.p.safe)},oldPlan=motionPlan(old);
 const vertical=plan=>plan.segments.reduce((sum,s)=>sum+(s.kind==='cut'?0:Math.abs(s.b[2]-s.a[2])),0);
 assert.ok(vertical(plan)<vertical(oldPlan)*.4,'most needless vertical travel is removed');assert.ok(plan.duration<oldPlan.duration);
 const nc=[...gcodeLines(result)],records=ncMotionRecords(nc);
 assert.equal(records.moves.length,plan.segments.length,'simulation follows final exported G1/G2/G3');
 assert.ok(Math.abs(ncDuration(nc,toWork(plan.start,result.origin))-plan.duration)<1e-7);
 metrics.push({type,paths:result.paths.length,fullRetractsBefore:result.paths.length,fullRetractsAfter:result.links.fullRetracts,directLinks:result.links.directLinks,smoothLoops:result.links.smoothLoops,verticalBefore:+vertical(oldPlan).toFixed(3),verticalAfter:+vertical(plan).toFixed(3),secondsBefore:+oldPlan.duration.toFixed(3),secondsAfter:+plan.duration.toFixed(3),rapidRemoval});
}

// A small clamp can obstruct only the outward semicircle, while the short
// straight reversal remains clear. Do not turn that into an unnecessary lift.
{
 const pin=validateFixtures([{...box,id:'turn-pin',type:'cylinder',x:33.2,y:3.25,z:-5,height:5,diameter:.2,clearance:0}]);
 const original=generate(model,base),result=generate(model,base,undefined,{fixtures:pin});
 assert.equal(result.fixtureAvoidance.splitPaths,0);
 assert.equal(result.links.directLinks,original.links.directLinks);
 assert.equal(result.links.fullRetracts,1,'arc-only conflict falls back to the independently certified straight cutting link');
 assert.ok(result.links.smoothLoops<original.links.smoothLoops);
 assert.equal(analyzeFixtureCollisions(result,pin,{segments:simulationMotionSegments(result)}).collisions.length,0);
}

// Rotated passes/G54 and the wider cone use the same full-assembly clearance.
for(const parallelAngle of [45,90]){
 const fixtures=validateFixtures([{...box,rotation:27}]),p={...base,tool:'tapered-ball',diameter:1,taperAngle:4.18,flute:20,reach:40,shankDiameter:4,parallelAngle,originAxis:'y-'};
 const result=generate(model,p,undefined,{fixtures});
 assert.ok(result.links.directLinks>0);assert.equal(analyzeFixtureCollisions(result,fixtures,{segments:simulationMotionSegments(result)}).collisions.length,0);
}
console.log('PASS: fixture-aware local parallel links, retained smooth turns, independent stock replay, all-motion collision check, rotated cone passes and NC/simulation parity. '+JSON.stringify(metrics));
