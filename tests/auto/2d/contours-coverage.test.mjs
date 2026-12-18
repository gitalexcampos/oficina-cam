import assert from 'node:assert/strict';
import {generate,gcode,fromWork,pathDirectLink} from '../../../src/cam/engine.js';
import {motionPlan} from '../../../src/simulation/simulation.js';
import {ncMotionRecords,ncDuration} from '../../helpers/nc-test-parser.mjs';

const rectangle=(x,y,w,h,z=0)=>[[x,y,z,x+w,y,z,x+w,y+h,z],[x,y,z,x+w,y+h,z,x,y+h,z]];
const model={size:[40,30,5],triangles:rectangle(0,0,40,30)};
const base={operation:'contours2d',tool:'flat',diameter:4,flute:20,reach:40,step:3.2,resolution:.5,feed:1800,plunge:300,rpm:15000,safe:10,depth:1,allowance:0,marginX:8,marginY:8,top:1,direction:'x',areaMode:'silhouette',meshMode:'adaptive',meshTolerance:.03,originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.4567,originAxis:'y-'};
function distance(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],q=dx*dx+dy*dy,t=q?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/q)):0;return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy);}
function physicalCuts(result){
 const code=gcode(result).split('\n'),nc=ncMotionRecords(code),plan=motionPlan(result),cuts=[];let old=fromWork(nc.start,result.origin);
 assert.equal(nc.moves.length,plan.segments.length);assert(Math.abs(ncDuration(code)-plan.duration)<1e-7);
 for(let i=0;i<nc.moves.length;i++){
  const [mode,x,y,z,feed]=nc.moves[i],point=fromWork([x,y,z],result.origin),segment=plan.segments[i];
  assert(point.every((v,k)=>Math.abs(v-segment.b[k])<1e-8));assert.equal(feed,segment.feed);
  if(mode!=='G0'&&Math.abs(point[2]-old[2])<1e-9)cuts.push([old,point]);old=point;
 }
 return cuts;
}
function covered(cuts,x,y,r){assert(cuts.some(([a,b])=>distance([x,y],a,b)<=r-.002),`material at ${x},${y} is covered by the exported cutter sweep`);}
function cutsWithin(cuts,predicate,r){for(const [a,b] of cuts){const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.15));for(let k=0;k<=n;k++){const x=a[0]+(b[0]-a[0])*k/n,y=a[1]+(b[1]-a[1])*k/n;for(let t=0;t<24;t++)assert(predicate(x+r*Math.cos(t*Math.PI/12),y+r*Math.sin(t*Math.PI/12)),'NC cutter never crosses a selection gap or protected wall');}}}

const result=generate(model,base),cuts=physicalCuts(result);
assert(result.contours.automaticPasses);assert(result.contours.offsetPasses>1);assert(result.contours.coverage.residualPaths>0);assert.equal(result.contours.coverage.remainingCells,0);
assert.deepEqual(generate(model,{...base,contourPasses:1}).paths,result.paths,'obsolete one-pass setting cannot truncate an old project');
assert.deepEqual(generate(model,{...base,contourPasses:100}).paths,result.paths,'automatic coverage does not depend on manual count');
for(let x=2.1;x<38;x+=.45)for(let y=2.1;y<28;y+=.45)covered(cuts,x,y,2);
// Check the physically reachable boundary bands as well as the center-domain
// cells. Only the programmed tolerance/guard and inaccessible corners remain.
for(let x=2.5;x<=37.5;x+=.25){covered(cuts,x,.06,2);covered(cuts,x,29.94,2);}
for(let y=2.5;y<=27.5;y+=.25){covered(cuts,.06,y,2);covered(cuts,39.94,y,2);}
cutsWithin(cuts,(x,y)=>x>=0&&x<=40&&y>=0&&y<=30,2);
assert(result.pathDirectLinks.slice(1).every(Boolean),'rectangle finishing never needs an intermediate Z retract');
assert(result.pathDirectLinks.slice(1).every((_,i)=>pathDirectLink(result,i+1)));
const motion=motionPlan(result).segments;
assert.equal(motion.filter(s=>s.kind==='rapid'&&s.b[2]>s.a[2]+1e-8).length,1,'only the final safe retract remains');
const tampered=structuredClone(result);tampered.paths[1][0][0]+=.1;assert.equal(pathDirectLink(tampered,1),false,'stale endpoint certificate is rejected');

const raised={size:[32,24,8],triangles:[...rectangle(0,0,32,24,-6),...rectangle(12,8,8,8,0)]};
const island=generate(raised,{...base,areaMode:'faces',areaFaces:[0,1],contourHeight:'surface'}),islandCuts=physicalCuts(island);
cutsWithin(islandCuts,(x,y)=>x>=0&&x<=32&&y>=0&&y<=24&&!(x>12&&x<20&&y>8&&y<16),2);
for(let x=2.1;x<30;x+=.65)for(let y=2.1;y<22;y+=.65)if(Math.hypot(Math.max(12-x,0,x-20),Math.max(8-y,0,y-16))>=2.1)covered(islandCuts,x,y,2);
for(let y=10.5;y<=13.5;y+=.25){covered(islandCuts,11.94,y,2);covered(islandCuts,20.06,y,2);}
assert(island.pathDirectLinks.some(Boolean),'safe connections around a protected island are retained');

const separate={size:[80,30,5],triangles:[...rectangle(0,0,30,30),...rectangle(50,0,30,30)]},separated=generate(separate,base);
const regions=separated.paths.map(row=>row[0][0]<40?0:1),runs=regions.filter((region,i)=>i===0||regions[i-1]!==region);
assert.deepEqual(runs,[0,1],'residual cleanup stays with its disconnected region');
for(let i=1;i<regions.length;i++)if(regions[i]!==regions[i-1])assert.equal(separated.pathDirectLinks[i],null);
physicalCuts(separated);

const concave={size:[30,24,5],triangles:[...rectangle(0,0,30,6),...rectangle(0,6,6,18),...rectangle(24,6,6,18)]};
const u=generate(concave,{...base,diameter:2,step:1.6,resolution:.4}),uCuts=physicalCuts(u);
cutsWithin(uCuts,(x,y)=>x>=0&&x<=30&&y>=0&&y<=24&&(y<=6||x<=6||x>=24),1);
for(let y=3;y<=21;y+=.5){covered(uCuts,3,y,1);covered(uCuts,27,y,1);}
for(let x=3;x<=27;x+=.5)covered(uCuts,x,3,1);

const exterior=generate(model,{...base,silhouetteSide:'outside',contourHeight:'lower'}),outsideCuts=physicalCuts(exterior);
cutsWithin(outsideCuts,(x,y)=>x>=-8&&x<=48&&y>=-8&&y<=38&&!(x>0&&x<40&&y>0&&y<30),2);
for(let y=2;y<=28;y+=.6){covered(outsideCuts,-4,y,2);covered(outsideCuts,44,y,2);}
for(let x=2;x<=38;x+=.6){covered(outsideCuts,x,-4,2);covered(outsideCuts,x,34,2);}

const floor={size:[40,30,10],triangles:rectangle(0,0,40,30,-10)},previous=generate(floor,{...base,contourPreviousZ:-4,contourPreviousName:'Desbaste anterior'});
assert.equal(previous.contours.heightSource.mode,'previous');assert.equal(previous.contours.heightSource.previousName,'Desbaste anterior');assert(Math.abs(previous.contours.z+4)<.0011);
assert.equal(generate(floor,{...base,areaMode:'faces',areaFaces:[0,1]}).contours.heightSource.mode,'surface-fallback');
const clamped=generate(floor,{...base,contourPreviousZ:-100});assert(clamped.contours.z>=clamped.limits.bottom&&clamped.contours.z<clamped.limits.bottom+.0011);
const pocket=(x,z)=>({planeZ:z,seed:[x+6,10],bounds:{min:[x,2],max:[x+12,18]},loops:[[[x,2],[x+12,2],[x+12,18],[x,18]]]}),pocketModel={size:[48,20,6],triangles:rectangle(0,0,48,20,-6)};
const pockets=generate(pocketModel,{...base,areaMode:'cavity',areaCavities:[pocket(2,0),pocket(30,-2)]});
assert.equal(pockets.contours.heightSource.mode,'surface-fallback');assert.equal(pockets.contours.zs.length,2);assert.equal(pockets.contours.coverage.remainingCells,0);
for(let i=1;i<pockets.paths.length;i++)if(pockets.paths[i][0][2]!==pockets.paths[i-1].at(-1)[2])assert.equal(pockets.pathDirectLinks[i],null,'different pocket heights retain a retract');
physicalCuts(pockets);
console.log('PASS: automatic full planar coverage including collapsed centers and reachable boundary bands, actual rounded/arc NC sweep, same-Z links, protected islands, disconnected cleanup, outside stock, previous-height fallback/clamping and NC/simulation parity.');
