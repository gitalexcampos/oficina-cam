import assert from 'node:assert/strict';
import {generate,gcodeLines,toWork,fromWork,resolveOrigin} from '../../../src/cam/engine.js';
import {parallelFrame,parallelScanBounds,parallelScanInterval} from '../../../src/cam/3d/parallel-frame.js';
import {cutterProfile} from '../../../src/tools/cutter.js';
import {motionPlan} from '../../../src/simulation/simulation.js';
import {ncMotionRecords,ncDuration} from '../../helpers/nc-test-parser.mjs';

const rectangle=(x,y,w,h,z)=>[[x,y,z,x+w,y,z,x+w,y+h,z],[x,y,z,x+w,y+h,z,x,y+h,z]];
const floor={size:[24,18,8],triangles:rectangle(0,0,24,18,-8)};
const base={operation:'parallel',tool:'ball',diameter:2,flute:20,reach:40,taperAngle:4.18,step:.7,resolution:.5,feed:1800,plunge:300,rpm:18000,safe:8,depth:2,allowance:0,marginX:1.2,marginY:.8,top:0,direction:'x',areaMode:'stock',meshMode:'adaptive',meshTolerance:.03,originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.4567,originAxis:'x+'};
const rounded=(point,result)=>fromWork(toWork(point,result.origin).map(v=>+v.toFixed(3)),result.origin);
const before=structuredClone(floor);
let generated=0,checkedSweepSamples=0;
function assertRaster(result){
 const frame=parallelFrame(result.p,result.origin),bounds={minX:-result.p.marginX,maxX:result.modelSize[0]+result.p.marginX,minY:-result.p.marginY,maxY:result.modelSize[1]+result.p.marginY},crosses=[];
 for(const row of result.paths){
  crosses.push(frame.toScan(row[0])[1]);
  for(const point of row){assert(point[0]>=bounds.minX-.001&&point[0]<=bounds.maxX+.001&&point[1]>=bounds.minY-.001&&point[1]<=bounds.maxY+.001,'rotated bounding box must not become an enlarged machining domain');if(result.p.meshMode==='adaptive')assert(Math.hypot(...point.map((v,k)=>v-rounded(point,result)[k]))<1e-8);}
  for(let i=1;i<row.length;i++){const a=frame.toScan(row[i-1]),b=frame.toScan(row[i]);assert(Math.abs(a[1]-b[1])<.0015,'cut segments follow the requested scan angle after G54 rounding');}
 }
 const unique=crosses.sort((a,b)=>a-b).filter((v,i,a)=>!i||v-a[i-1]>.002);
 for(let i=1;i<unique.length;i++)assert(unique[i]-unique[i-1]<=result.p.step+.002,'row spacing stays within the requested stepover');
 if(frame.along[0]&&frame.along[1])assert((result.pathArcs??[]).every(arcs=>!arcs.length),'oblique vertical circles cannot be exported in cardinal G18/G19 planes');
}
function parity(result){
 const lines=[...gcodeLines(result)],nc=ncMotionRecords(lines),plan=motionPlan(result);
 assert.equal(nc.moves.length,plan.segments.length);assert(Math.abs(ncDuration(lines)-plan.duration)<1e-7);
 for(let i=0;i<nc.moves.length;i++){const motion=nc.moves[i],segment=plan.segments[i],point=toWork(segment.b,result.origin);assert(point.every((v,k)=>Math.abs(v-motion[k+1])<1e-8));assert.equal(segment.feed,motion[4]);}
}
for(const originAxis of ['x+','y+','x-','y-']){
 const origin=resolveOrigin(floor.size,{...base,originAxis});
 for(const angle of [0,90,180,270,37,123,-45,405]){
  const frame=parallelFrame({...base,parallelAngle:angle},origin),scan=frame.toScan([3.25,-2.1,-7]),point=frame.fromScan(scan);
  assert(point.every((v,k)=>Math.abs(v-[3.25,-2.1,-7][k])<1e-12));assert(Math.abs(frame.along[0]*frame.cross[0]+frame.along[1]*frame.cross[1])<1e-12);
  const workVector=origin.axes.slice(0,2).map(axis=>frame.along[0]*axis[0]+frame.along[1]*axis[1]);assert(Math.abs(workVector[0]-Math.cos(angle*Math.PI/180))<1e-12);assert(Math.abs(workVector[1]-Math.sin(angle*Math.PI/180))<1e-12);
  const result=generate(floor,{...base,originAxis,parallelAngle:angle});assertRaster(result);generated++;
  if(angle===37)parity(result);
 }
 for(const direction of ['x','y']){
  const old=generate(floor,{...base,originAxis,direction}),explicit=generate(floor,{...base,originAxis,direction,parallelAngle:direction==='x'?0:90});assert.deepEqual(explicit.paths,old.paths,'0/90 preserve legacy X/Y output with every setup orientation');
 }
 const fixed=generate(floor,{...base,originAxis,parallelAngle:37,meshMode:'fixed'});assertRaster(fixed);parity(fixed);
}
assert.deepEqual(floor,before,'choosing an angle never rotates or mutates the STL');
for(const value of [null,NaN,Infinity,100000001,'37'])assert.throws(()=>generate(floor,{...base,parallelAngle:value}),/Ângulo/);
assert.equal(parallelFrame({...base,parallelAngle:1e8},resolveOrigin(floor.size,base)).angle,280);

// Analytic piecewise-linear ridge extruded along Y. The complete circular or
// conical footprint reduces to a one-dimensional maximum, independent of the
// planner's facet, projection, BVH and sweep-certificate implementation.
const xs=[0,9.21,9.35,9.49,24],zs=[-8,-8,-1,-8,-8],triangles=[];
for(let i=1;i<xs.length;i++){const a=[xs[i-1],0,zs[i-1]],b=[xs[i],0,zs[i]],c=[xs[i],18,zs[i]],d=[xs[i-1],18,zs[i-1]];triangles.push([...a,...b,...c],[...a,...c,...d]);}
const ridge={size:[24,18,8],triangles};
function trueContact(x,p){
 const cutter=cutterProfile(p);let highest=-8;
 for(let i=1;i<xs.length;i++){
  let lo=Math.max(xs[i-1],x-cutter.radius),hi=Math.min(xs[i],x+cutter.radius);if(lo>hi)continue;
  const slope=(zs[i]-zs[i-1])/(xs[i]-xs[i-1]),at=q=>zs[i-1]+slope*(q-xs[i-1])-cutter.offset(Math.min(cutter.radius,Math.abs(q-x)));
  highest=Math.max(highest,at(lo),at(hi));for(let n=0;n<45;n++){const a=(2*lo+hi)/3,b=(lo+2*hi)/3;if(at(a)<at(b))lo=a;else hi=b;}highest=Math.max(highest,at((lo+hi)/2));
 }
 return highest+p.allowance;
}
for(const tool of ['flat','ball','tapered-ball']){
 const result=generate(ridge,{...base,tool,diameter:tool==='tapered-ball'?1:2,step:.5,parallelAngle:37,marginX:0,marginY:0,allowance:.1}),radius=cutterProfile(result.p).radius;let samples=0;
 assertRaster(result);
 for(const row of result.paths)for(let i=1;i<row.length;i++){
  const a=row[i-1],b=row[i],parts=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.17));
  for(let k=0;k<=parts;k++){const point=a.map((v,j)=>v+(b[j]-v)*k/parts);if(point[1]<radius||point[1]>18-radius)continue;const minimum=trueContact(point[0],result.p);assert(point[2]>=minimum-1e-6,'the full '+tool+' cutter must not gouge the narrow ridge between oblique samples');samples++;}
 }
 assert(samples>100);checkedSweepSamples+=samples;parity(result);
 assert(result.paths.reduce((sum,row)=>sum+row.length,0)<15000,'local refinement must not become a uniform NC-lattice raster');
}
const limited=generate(ridge,{...base,parallelAngle:123,limitTopRef:'model-top',limitBottomRef:'model-bottom',limitBottomOffset:4});
assert(limited.paths.length);for(const row of limited.paths)for(const point of row)assert(point[2]>=limited.limits.bottom-1e-9&&point[2]<=limited.limits.top+1e-9,'clipped oblique passes remain in the rounded Z band');parity(limited);

// A dense triangulation of a smooth plane must still query projected local
// strips rather than visiting every source triangle for every oblique row.
const denseTriangles=[],nx=48,ny=36,gx=.07,gy=.11,vertex=(i,j)=>[24*i/nx,18*j/ny,-8+gx*24*i/nx+gy*18*j/ny];
for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=vertex(i,j),b=vertex(i+1,j),c=vertex(i+1,j+1),d=vertex(i,j+1);denseTriangles.push([...a,...b,...c],[...a,...c,...d]);}
const dense=generate({size:[24,18,8],triangles:denseTriangles},{...base,parallelAngle:57,marginX:0,marginY:0});let planeSamples=0;
for(const row of dense.paths)for(let i=1;i<row.length;i++)for(const t of [.25,.5,.75]){const point=row[i-1].map((v,k)=>v+(row[i][k]-v)*t);if(point[0]<2||point[0]>22||point[1]<2||point[1]>16)continue;const expected=-8+gx*point[0]+gy*point[1]+base.diameter/2*(Math.sqrt(1+gx*gx+gy*gy)-1);assert(point[2]>=expected-1e-7&&point[2]-expected<=base.meshTolerance+.006,'oblique planar contact preserves the analytic surface and tolerance');planeSamples++;}
assert(planeSamples>20);assert(dense.mesh.geometry.rowFacetChecks<denseTriangles.length*dense.paths.length*.45,'projected BVH strips retain spatial pruning');assert(dense.paths.reduce((sum,row)=>sum+row.length,0)<1000);

// Disjoint selected faces cannot be joined through the unselected gap by a
// rotated bounding rectangle. Check intermediate cutter disks, not just ends.
const islands={size:[24,18,8],triangles:[...rectangle(1,1,9,16,-8),...rectangle(14,1,9,16,-8)]};
const selected=generate(islands,{...base,parallelAngle:31,marginX:0,marginY:0,areaMode:'faces',areaFaces:[0,1,2,3]});
assert(selected.paths.some(row=>row[0][0]<12)&&selected.paths.some(row=>row[0][0]>12));
for(const row of selected.paths)for(let i=1;i<row.length;i++)for(let k=0;k<=10;k++){
 const x=row[i-1][0]+(row[i][0]-row[i-1][0])*k/10,y=row[i-1][1]+(row[i][1]-row[i-1][1])*k/10;
 assert(y>=2-.001&&y<=16+.001&&((x>=2-.001&&x<=9+.001)||(x>=15-.001&&x<=22+.001)),'the complete cutter stays in one selected island');
}
const frame=parallelFrame({...base,parallelAngle:37},resolveOrigin(floor.size,base)),bounds={minX:-2,maxX:24,minY:-1,maxY:18},scan=parallelScanBounds(frame,bounds);
assert.equal(parallelScanInterval(frame,scan.minV-1,bounds),null);assert.equal(parallelScanInterval(frame,scan.maxV+1,bounds),null);
for(let i=1;i<20;i++){const v=scan.minV+(scan.maxV-scan.minV)*i/20,interval=parallelScanInterval(frame,v,bounds);assert(interval);for(const u of interval){const [x,y]=frame.fromScan([u,v]);assert(x>=bounds.minX-1e-9&&x<=bounds.maxX+1e-9&&y>=bounds.minY-1e-9&&y<=bounds.maxY+1e-9);assert(Math.min(Math.abs(x-bounds.minX),Math.abs(x-bounds.maxX),Math.abs(y-bounds.minY),Math.abs(y-bounds.maxY))<1e-8);}}
console.log('PASS: arbitrary G54-relative angles, exact quadrants and legacy X/Y, clipped stock domain, unchanged STL, independent flat/ball/cone swept-ridge protection, disconnected selections and actual NC/simulation parity. '+JSON.stringify({generated,checkedSweepSamples}));
