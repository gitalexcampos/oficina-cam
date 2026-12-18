import assert from 'node:assert/strict';
import {generate,gcode,fromWork,toWork} from '../../../src/cam/engine.js';
import {demoAdaptive3D} from '../../../src/cam/adaptive/adaptive-3d.js';
import {createStock,removeSweep,motionPlan} from '../../../src/simulation/simulation.js';
import {ncMotionRecords,ncDuration} from '../../helpers/nc-test-parser.mjs';

const rectangle=(x,y,w,h,z)=>[[x,y,z,x+w,y,z,x+w,y+h,z],[x,y,z,x+w,y+h,z,x,y+h,z]];
const floor={size:[20,20,8],triangles:rectangle(0,0,20,20,-8)};
const base={operation:'adaptive3d',tool:'flat',diameter:4,flute:20,reach:40,step:1,resolution:.5,feed:1000,plunge:333,rpm:12000,safe:10,depth:4,allowance:.2,marginX:0,marginY:0,top:0,direction:'x',areaMode:'stock',adaptiveLoad:1.6,adaptiveFineStep:1,adaptiveHelixDiameter:3,adaptiveRampAngle:2,meshMode:'adaptive',meshTolerance:.1,originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.4567,originAxis:'y-'};
const rounded=(result,point)=>fromWork(toWork(point,result.origin).map(v=>+v.toFixed(3)),result.origin);
function inspect(result){
 let count=0,between=0;
 assert.equal(result.pathMicroLifts.length,result.paths.length);assert.equal(result.pathSegmentFeeds.length,result.paths.length);
 for(const [index,list] of result.pathMicroLifts.entries()){
  assert.equal(result.pathSegmentFeeds[index].length,result.paths[index].length);
  for(const lift of list){
   count++;const row=result.paths[index],a=lift.start===-1?result.paths[index-1].at(-1):row[lift.start],b=row[lift.end];
   assert.equal(lift.end,lift.start+1);assert.equal(lift.diameter,result.p.diameter);assert.equal(lift.allowance,result.p.allowance);
   assert.deepEqual(lift.from,rounded(result,a));assert.deepEqual(lift.to,rounded(result,b));assert(Math.abs(lift.from[2]-lift.to[2])<1e-9);
   assert(Math.abs(lift.z-lift.from[2]-.3)<1e-9);assert(lift.z<=rounded(result,[a[0],a[1],result.p.safe])[2]+1e-9);
   if(lift.start===-1)between++;else assert(lift.start>=(result.pathRampEnds[index]??0),'helical/ramp entry never becomes a micro-rapid');
   assert(!result.pathArcs[index].some(arc=>arc.start<lift.end&&arc.end>=lift.end),'an arc cannot absorb a micro-rapid');
  }
 }
 assert.equal(count,result.adaptive3d.links.microLifts);assert.equal(between,result.adaptive3d.links.microTransferLifts);return {count,between};
}
function auditActualNC(result){
 const lines=gcode(result).split('\n'),nc=ncMotionRecords(lines),plan=motionPlan(result),stock=createStock(result,{quality:'finish'});
 assert.equal(nc.moves.length,plan.segments.length,'NC and simulation contain the same commanded motions');
 assert(Math.abs(ncDuration(lines)-plan.duration)<1e-6,'micro-lifts are included in the estimated time');
 let position=fromWork(nc.start,result.origin),microUps=0,microRapids=0,peakRapidRemoval=0,raised=false;
 for(let i=0;i<nc.moves.length;i++){
  const [mode,x,y,z,feed]=nc.moves[i],next=fromWork([x,y,z],result.origin),segment=plan.segments[i];
  assert(next.every((value,k)=>Math.abs(value-segment.b[k])<1e-8));assert.equal(feed,segment.feed);
  const dz=next[2]-position[2],xy=Math.hypot(next[0]-position[0],next[1]-position[1]);
  if(mode==='G0'&&Math.abs(dz-.3)<1e-8&&xy<1e-8){microUps++;raised=true;}
  else if(raised&&mode==='G0'&&xy>0){assert(Math.abs(dz)<1e-8);microRapids++;}
  else if(raised&&mode==='G1'&&Math.abs(dz+.3)<1e-8&&xy<1e-8){assert.equal(feed,result.p.plunge,'return from micro-lift uses plunge feed');raised=false;}
  else if(Math.abs(dz)>1e-8)raised=false;
  const before=stock.removed;removeSweep(stock,position,next,result.p);
  if(mode==='G0'){
   const removed=stock.removed-before;peakRapidRemoval=Math.max(peakRapidRemoval,removed);
   assert(removed<1e-7,'an emitted rapid entered stock that earlier NC cuts had not removed: '+JSON.stringify({position,next,removed}));
  }
  position=next;
 }
 assert(microUps>0&&microRapids>=microUps,'fixture exercises real raised horizontal G0 moves');
 return {microUps,microRapids,peakRapidRemoval};
}

const plain=generate(floor,base);assert(inspect(plain).count>0);const plainAudit=auditActualNC(plain);
const relief=generate(demoAdaptive3D(),{...base,depth:2,marginX:3,marginY:3,top:1});assert(inspect(relief).between>0,'fixture covers a same-height inter-row micro-lift');const reliefAudit=auditActualNC(relief);
const selected=generate(floor,{...base,areaMode:'faces',areaFaces:[0,1]});inspect(selected);
for(const lift of selected.pathMicroLifts.flat())for(const t of [0,.25,.5,.75,1]){
 const x=lift.from[0]+(lift.to[0]-lift.from[0])*t,y=lift.from[1]+(lift.to[1]-lift.from[1])*t;
 assert(x>=2&&x<=18&&y>=2&&y<=18,'complete cutter remains in the selected face during every micro-lift');
}
const shallow={size:[20,20,.1],triangles:rectangle(0,0,20,20,-.1)},lowSafe=generate(shallow,{...base,safe:.01,depth:.05,allowance:0,adaptiveFineStep:0});
assert.equal(inspect(lowSafe).count,0,'insufficient space below the safe plane preserves the original conservative motion');
assert(lowSafe.paths.some(row=>row.length>3));
const island={...floor,triangles:[...floor.triangles,...rectangle(8,8,4,4,0)]},protectedIsland=generate(island,{...base,marginX:3,marginY:3});inspect(protectedIsland);auditActualNC(protectedIsland);
for(const lift of protectedIsland.pathMicroLifts.flat())for(let n=0;n<=20;n++){
 const x=lift.from[0]+(lift.to[0]-lift.from[0])*n/20,y=lift.from[1]+(lift.to[1]-lift.from[1])*n/20;
 assert(Math.hypot(Math.max(8-x,0,x-12),Math.max(8-y,0,y-12))>=2+base.allowance,'micro-lift never crosses a protected wall');
}
console.log('PASS: stock-before-motion micro-lift certificates, rounded fractional G54, internal and inter-row transfers, no ramp/arc conversion, safe-plane fallback, protected walls/selection and actual NC/simulation rapid replay. '+JSON.stringify({plainAudit,reliefAudit}));
