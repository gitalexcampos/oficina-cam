import assert from 'node:assert/strict';
import {certifyTransferEngagement,coverageLedger,sweptStock} from '../../../src/cam/adaptive/adaptive-2d.js';
import {traceAdaptive2DWave} from '../../../src/cam/adaptive/adaptive-2d-wave.js';
import {adaptiveLinkSweepIsClear} from '../../../src/cam/adaptive/adaptive-2d-links.js';

const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const radius=2,radialEngagement=.8,tolerance=.1,z=-1,clearance=2;
const engagementDegrees=Math.acos(1-radialEngagement/radius)*180/Math.PI;
const bounds={min:[0,0],max:[20,10]},entry={stockBounds:bounds};
const snap=v=>Math.round(v*1000)/1000;
// A channel is already open up to the last small window at the goal.
// The timing model distinguishes the direct block time from its lower bound.
const goal=[2,-2.01],corner=[12,-2.01],far=[12,5],lip=[6,-1.97];
function trial({opening=[corner,goal],planarFlow,budget=2,layout='long-straight',veto=false,rejectTransfer=false}={}){
 const stock=sweptStock(radius,entry,bounds),root=opening[0];
 for(let i=1;i<opening.length;i++)stock.accept(opening[i-1],opening[i]);
 stock.accept(goal,goal);
 const coverage=coverageLedger({hx:.25,hy:.05,nx:1,ny:1,x0:2.25,y0:.075,target:[0]},entry,radius,tolerance);
 const timing={cut:(a,b)=>distance(a,b)/10+.03,lowerBound:d=>d/10,retract:()=>budget};
 const geometry={...bounds,segment(a,b){
  const anchor=q=>[root,goal,corner].some(v=>distance(q,v)<1e-8);
  const window=q=>q[0]>=2&&q[0]<=2.5&&q[1]>=-2.01&&q[1]<=-1.81;
  if(veto&&distance(b,corner)<1e-8)return 0;
  return anchor(a)&&anchor(b)||window(a)&&window(b)?Infinity:0;
 }};
 const p={radius,radialEngagement,tolerance,engagementDegrees,clearance,snap,
  entry:{center:root,radius},safeZ:5,localFronts:true,planarFlow,waveLayout:layout,linkTiming:timing};
 const events=[];
 let pos=root;
 const check=(s,a,b)=>!(rejectTransfer&&distance(b,goal)<1e-8)&&
  certifyTransferEngagement(s,a,b,radius,engagementDegrees,radialEngagement);
 traceAdaptive2DWave({geometry,stock,coverage,p,root,z,verifiedSeeds:[{point:goal,heading:0}],
  certifyEngagement:check,clearedSweep:adaptiveLinkSweepIsClear,
  append(kind,to){
   const point=to.slice(0,2);
   if(kind==='cut'||kind==='link')assert.ok(geometry.segment(pos,point)>=clearance);
   if(kind==='link')assert.ok(adaptiveLinkSweepIsClear(stock,pos,point,radius));
   if(kind==='cut')assert.ok(check(stock,pos,point));
   events.push([kind,...to]);pos=point;
  }});
 assert.ok(coverage.complete());
 return events;
}
for(const layout of ['long-straight','clockwise']){
 const run=options=>trial({layout,planarFlow:true,...options});
 const legacy=trial({layout,budget:1.02});
 assert.deepEqual(legacy,run({planarFlow:false,budget:1.02}));
 assert.equal(legacy[0][0],'link');
 assert.equal(run({})[0][0],'link');
 // Even the straight link costs 1.03 s, more than the 1.02 s retract.
 assert.equal(run({budget:1.02})[0][0],'retract');
 const opening=[far,corner,goal];
 assert.deepEqual(run({opening}).slice(0,2),[['link',...corner,z],['link',...goal,z]]);
 for(const options of [{opening,veto:true},{opening,budget:1.6},{opening:[far,far]}]){
  assert.deepEqual(run(options).slice(0,3).map(move=>move[0]),['retract','rapid','entry']);
 }
 // The chip left between these two pilots needs a load-checked feed cut.
 assert.deepEqual(run({opening:[lip,lip]})[0],['cut',...goal,z]);
 assert.equal(run({opening:[lip,lip],rejectTransfer:true})[0][0],'retract');
}

// A long swept bank leaves many spent seeds between two live fronts.
// Returning to the closer one should win even though it was discovered first.
function order(planarFlow){
 const bounds={min:[0,0],max:[340,10]},entry={stockBounds:bounds};
 const stock=sweptStock(radius,entry,bounds);
 const coverage=coverageLedger({hx:1,hy:.05,nx:14,ny:1,x0:2.25,y0:.075,target:[0,7,13]},entry,radius,tolerance);
 const root=[9,-2.01],seeds=[15,...Array.from({length:600},(_,i)=>30+i*.5),2,9].map(x=>({point:[x,-2.01],heading:0}));
 const geometry={...bounds,segment:(a,b)=>[2,9,15].some(x=>[a,b].every(([u,v])=>u>=x&&u<=x+.5&&v>=-2.01&&v<=-1.81))?Infinity:0};
 const linkTiming={cut:(a,b)=>distance(a,b)/10+.03,lowerBound:d=>d/10,retract:()=>2};
 const p={radius,radialEngagement:1.8,tolerance,engagementDegrees:Math.acos(.1)*180/Math.PI,clearance,snap,
  entry:{center:root,radius},safeZ:5,localFronts:true,planarFlow,waveLayout:'long-straight',linkTiming};
 const visits=[9];
 let travel=0,pos=root;
 traceAdaptive2DWave({geometry,stock,coverage,p,root,z,verifiedSeeds:seeds,
  certifyEngagement:(s,a,b,r,limit)=>certifyTransferEngagement(s,a,b,r,limit,1.8),clearedSweep:adaptiveLinkSweepIsClear,
  append(kind,to){
   if(kind==='entry')visits.push(to[0]);
   if(kind==='rapid'||kind==='link')travel+=distance(pos,to);
   pos=to;
  }});
 assert.ok(coverage.complete());
 return {visits,travel};
}
const legacy=order(false),planar=order(true);
assert.deepEqual(legacy.visits,[9,2,15]);
assert.deepEqual(planar.visits,[9,15,2]);
assert.ok(planar.travel<legacy.travel);
console.log('PASS: planar front ordering, timed transfers, cleared detours, obstacles and charged strokes.');
