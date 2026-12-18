import {expandModalNC} from '../../helpers/nc-test-parser.mjs';
import assert from 'node:assert/strict';
import {generate,gcode,resolveMachiningLimits} from '../../../src/cam/engine.js';
import {Simulation,motionPlan} from '../../../src/simulation/simulation.js';

const rect=(x0,y0,x1,y1,z)=>[[x0,y0,z,x1,y0,z,x1,y1,z],[x0,y0,z,x1,y1,z,x0,y1,z]];
const plane={size:[12,12,6],triangles:rect(0,0,12,12,-4)};
const island={size:[12,12,6],triangles:[...rect(0,0,12,12,-4),...rect(5,0,7,12,0)]};
const ramp={size:[12,12,6],triangles:[[0,0,-6,12,0,0,12,12,0],[0,0,-6,12,12,0,0,12,-6]]};
const base={operation:'parallel',diameter:1,step:.5,resolution:.2,feed:800,plunge:120,rpm:12000,safe:8,depth:1,flute:20,allowance:.15,margin:0,top:1.5,tool:'flat',direction:'x'};
const band={limitTopRef:'model-top',limitTopOffset:-1,limitBottomRef:'model-top',limitBottomOffset:-5};
const near=(a,b,label)=>assert(Math.abs(a-b)<1e-8,`${label}: ${a} != ${b}`);

// Parse actual emitted program endpoints independently of the motion planner.
function checkProgram(result){
 const {top,bottom,stockTop}=result.limits,oz=result.origin.position[2],code=gcode(result);
 assert(result.paths.length>0,'fixture must emit nonempty cutting paths');
 let segments=0;
 for(const row of result.paths){
  assert(row.length>=2,'never emit empty or one-point cutting paths');
  for(const point of row)assert(point[2]>=bottom-1e-8&&point[2]<=top+1e-8,'raw tip point outside height band');
 }
 for(const line of expandModalNC(code.split('\n')))if(/^G1 /.test(line)){
  const z=Number(line.match(/\bZ(-?[\d.]+)/)?.[1])+oz;
  assert(Number.isFinite(z)&&z>=bottom-1e-8&&z<=top+1e-8,'Mach3 rounded G1 endpoint outside height band');segments++;
 }
 assert(segments>0);
 assert(!/NaN|Infinity/.test(code));
 const plan=motionPlan(result);
 for(const s of plan.segments)if(s.kind==='cut')for(const point of [s.a,s.b])assert(point[2]>=bottom-1e-8&&point[2]<=top+1e-8,'simulated cut outside height band');
 assert(plan.segments.some(s=>s.kind==='rapid'&&s.b[2]>top),'retraction must remain above cutting band');
 const sim=new Simulation(result);near(sim.stock.top,stockTop,'prepared stock top');
 const initial=sim.stock.heights.slice();
 assert(initial.every(z=>z>=stockTop-1e-8),'prepared stock must preserve model peaks above upper limit');
 while(!sim.advance(sim.plan.duration,100000,Infinity)){}
 assert(sim.stock.heights.every(z=>z>=bottom-1e-8),'simulation must not remove below lower limit');
 if(result.p.operation==='face')near(sim.stock.removed,0,'face skim never removes material');else assert(sim.stock.removed>0,'fixture should remove material');
 sim.reset();assert.deepEqual(sim.stock.heights,initial,'reset must restore prepared stock including preserved peaks');
 return code;
}

const resolved=resolveMachiningLimits(plane.size,{...base,...band});
assert.equal(resolved.enabled,true);near(resolved.top,-1,'top reference');near(resolved.bottom,-5,'bottom reference');near(resolved.stockTop,-1,'prepared stock');assert.equal(resolved.assumesClearedAbove,true);
const auto=resolveMachiningLimits(plane.size,{...base,limitTopRef:'stock-top',limitBottomRef:'model-bottom'});
near(auto.top,base.top,'automatic stock top');near(auto.bottom,-6,'automatic base');assert.equal(auto.assumesClearedAbove,false);
const custom={...base,...band,originZ:'custom',originZValue:3.45678,originRef:'custom',originX:1.23456,originY:-2.34567,limitTopRef:'custom',limitTopOffset:-4.11111,limitBottomRef:'custom',limitBottomOffset:-7.65432};
const quantized=resolveMachiningLimits(plane.size,custom);
near(quantized.top,custom.originZValue+Math.floor(custom.limitTopOffset*1000)/1000,'upper rounds inward in G54');
near(quantized.bottom,custom.originZValue+Math.ceil(custom.limitBottomOffset*1000)/1000,'lower rounds inward in G54');
assert(quantized.top<=custom.originZValue+custom.limitTopOffset&&quantized.bottom>=custom.originZValue+custom.limitBottomOffset);

for(const operation of ['parallel','rough'])for(const direction of ['x','y'])for(const tool of ['flat','ball']){
 const result=generate(ramp,{...custom,operation,direction,tool});checkProgram(result);
 // Analytic ramp underneath every emitted segment: clipping must not push
 // a high envelope down to the upper boundary and gouge the model.
 for(const path of result.paths)for(let i=1;i<path.length;i++)for(const t of [0,.25,.5,.75,1]){
  const a=path[i-1],b=path[i],x=a[0]+t*(b[0]-a[0]),z=a[2]+t*(b[2]-a[2]);
  const r=base.diameter/2;
  for(const dx of [-r,-r/2,0,r/2,r])if(x+dx>=0&&x+dx<=12){
   const cutterOffset=tool==='ball'?r-Math.sqrt(Math.max(0,r*r-dx*dx)):0;
   assert(z+cutterOffset>=-6+.5*(x+dx)+base.allowance-.001,'clipped segment penetrates analytic ramp');
  }
 }
}

const valley={size:[12,12,6],triangles:[...rect(0,0,12,12,-6),...rect(0,0,4,12,-2),...rect(8,0,12,12,-2)]};
const valleyResult=generate(valley,{...base,...band,limitBottomOffset:-4});checkProgram(valleyResult);
assert(valleyResult.paths.some(path=>path.every(v=>v[0]<6))&&valleyResult.paths.some(path=>path.every(v=>v[0]>6)));
for(const row of valleyResult.paths)assert(row.every(v=>v[0]<6)||row.every(v=>v[0]>6),'parallel must not bridge across an excluded low valley');

// A taller island must split each raster line. Never join the retained
// intervals with a chord through the omitted high surface.
for(const operation of ['parallel','rough']){
 const result=generate(island,{...base,...band,operation});checkProgram(result);
 assert(result.paths.some(path=>path.every(v=>v[0]<5))&&result.paths.some(path=>path.every(v=>v[0]>7)),'both sides of island must be represented');
 for(const row of result.paths)assert(row.every(v=>v[0]<5)||row.every(v=>v[0]>7),'clipped path bridges across excluded island');
 const sim=new Simulation(result),{nx,dx,dy,x0,y0}=sim.stock;
 const peak=Math.floor((6-y0)/dy)*nx+Math.floor((6-x0)/dx),peakBefore=sim.stock.heights[peak];
 assert(peakBefore>=0,'initial prepared stock must preserve the tall island');
 while(!sim.advance(sim.plan.duration,100000,Infinity)){}
 near(sim.stock.heights[peak],peakBefore,'excluded high island remains after simulation');
}

const face=generate(plane,{...custom,operation:'face',limitTopRef:'stock-top',limitTopOffset:0,faceZ:-5-custom.top,faceExtension:1,facePattern:'zigzag',step:.5});
checkProgram(face);assert(face.face.target>=custom.top&&face.face.target<custom.top+.001,'face stays at the rounded block top');
assert.equal(face.limits.assumesClearedAbove,false);assert(face.paths.every(row=>row[0][2]>=face.limits.stockTop),'face never enters the block');
const positiveFace=generate(plane,{...base,operation:'face',faceZ:-base.top,faceExtension:1,facePattern:'oneway',limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'model-top',limitBottomOffset:.5});
checkProgram(positiveFace);near(positiveFace.face.target,base.top,'lower boundary cannot lower face below stock top');

for(const invalid of [
 {limitTopRef:'invalid'}, {limitBottomRef:'invalid'}, {limitTopOffset:NaN}, {limitBottomOffset:Infinity},
 {limitTopOffset:-5,limitBottomOffset:-1}, {limitTopOffset:-1,limitBottomOffset:-1},
 {limitBottomOffset:-6.1}, {limitTopOffset:8}, {limitTopOffset:-1.0001,limitBottomOffset:-1.0002}
])assert.throws(()=>generate(plane,{...base,...band,...invalid}),'invalid/empty/reversed/unsafe height range must fail');
for(const operation of ['parallel','rough'])assert.throws(()=>generate(plane,{...base,...band,operation,limitTopOffset:-4.5,limitBottomOffset:-5}),'region entirely above top must not be flattened into a gouge');
assert.throws(()=>generate(plane,{...base,...band,limitBottomOffset:-3}),'parallel surface entirely below bottom must be omitted');
assert.throws(()=>generate(plane,{...base,...band,operation:'face',faceZ:0,faceExtension:1,facePattern:'zigzag'}),'face target above upper limit must fail');
console.log('PASS: upper/lower Z bounds, inward G54 rounding, all three operations, split protected intervals, prepared-stock simulation/reset and invalid ranges.');
