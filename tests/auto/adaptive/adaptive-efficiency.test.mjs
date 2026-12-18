import assert from 'node:assert/strict';
import {expandModalNC,ncDuration} from '../../helpers/nc-test-parser.mjs';
import fs from 'node:fs';
import {generate,parseSTL,gcodeLines,toWork,fromWork} from '../../../src/cam/engine.js';
import {Simulation,sweptHeight,simulationMotionSegments} from '../../../src/simulation/simulation.js';

// A closed, round pocket whose wall/floor can be checked analytically without
// consulting the planner's material certificates or engagement estimates.
function roundPocket(){
 const center=[40,40],radius=30,n=128,triangles=[];
 // Reuse the seam vertex exactly: sin(2π) is not zero in floating point.
 // Otherwise this supposedly closed pocket has a real radial slit, which
 // exact selection containment correctly excludes rather than welding shut.
 const point=(radius,i,z)=>[center[0]+radius*Math.cos((i%n)*2*Math.PI/n),center[1]+radius*Math.sin((i%n)*2*Math.PI/n),z];
 const quad=(a,b,c,d)=>triangles.push([...a,...b,...c],[...a,...c,...d]);
 for(let i=0;i<n;i++)triangles.push([40,40,-20,...point(radius,i,-20),...point(radius,i+1,-20)]);
 for(let i=0;i<n;i++){
  quad(point(radius,i,0),point(40,i,0),point(40,i+1,0),point(radius,i+1,0));
  quad(point(radius,i,-20),point(radius,i,0),point(radius,i+1,0),point(radius,i+1,-20));
 }
 return {model:{size:[80,80,20],triangles},faces:Array.from({length:n},(_,i)=>i),radius:radius*Math.cos(Math.PI/n)};
}
const base={operation:'adaptive3d',tool:'flat',diameter:4,flute:60,step:1,resolution:.5,feed:1000,plunge:333,rpm:12000,safe:10,depth:10,allowance:.2,marginX:0,marginY:0,top:0,direction:'x',areaMode:'stock',adaptiveLoad:1.6,adaptiveFineStep:0,adaptiveHelixDiameter:3,adaptiveRampAngle:2};
const fixture=roundPocket(),p={...base,areaMode:'faces',areaFaces:fixture.faces},before=structuredClone(p),started=performance.now(),result=generate(fixture.model,p);
assert.deepEqual(p,before,'efficiency must not come from changing requested cutting settings');
assert.deepEqual(result.p,before);
assert.equal(result.adaptive3d.strategy,'contour');
assert.equal(result.adaptive3d.mainLayers,2);
assert.ok(result.adaptive3d.levels.some(level=>Math.abs(level.z+10)<1e-8));
assert.ok(result.adaptive3d.levels.some(level=>Math.abs(level.z+19.798)<1e-8));

function motionMetrics(result){
 const start=[result.paths[0][0][0],result.paths[0][0][1],result.p.safe],position=toWork(start,result.origin).map(n=>+n.toFixed(3));
 let feed=0,totalSeconds=0,moves=0,horizontalCutLength=0,rapidLength=0,descendingLength=0,verticalPlungeLength=0,ends=0;
 for(const line of expandModalNC(gcodeLines(result))){
  if(line==='M30')ends++;
  if(!/^G[01] /.test(line))continue;
  const next=position.slice();
  for(const [,axis,text] of line.matchAll(/\b([XYZF])(-?\d+(?:\.\d+)?)/g)){if(axis==='F')feed=+text;else next['XYZ'.indexOf(axis)]=+text;}
  const distance=Math.hypot(...next.map((v,i)=>v-position[i])),xy=Math.hypot(next[0]-position[0],next[1]-position[1]);
  if(distance>1e-9){
   const rapid=line.startsWith('G0 ');assert.ok(rapid||feed>0);totalSeconds+=distance/(rapid?3000:feed)*60;moves++;
   if(rapid)rapidLength+=distance;
   else if(Math.abs(next[2]-position[2])<1e-8&&feed===result.p.feed)horizontalCutLength+=distance;
   else if(next[2]<position[2]-1e-8){if(xy<1e-9)verticalPlungeLength+=distance;else descendingLength+=distance;}
  }
  position.splice(0,3,...next);
 }
 assert.equal(ends,1);
 totalSeconds=ncDuration(gcodeLines(result));
 const sim=new Simulation(result);assert.equal(sim.plan.segmentCount,moves);assert.ok(Math.abs(sim.plan.duration-totalSeconds)<1e-6,'displayed duration must match actual NC movements and feeds');
 return {minutes:totalSeconds/60,horizontalCutLength,rapidLength,descendingLength,verticalPlungeLength,moves};
}
function meshHeightsAtStockSamples(model,stock){
 const heights=new Float64Array(stock.heights.length).fill(-model.size[2]),{nx,ny,dx,dy,x0,y0}=stock;
 for(const triangle of model.triangles){
  const [ax,ay,az,bx,by,bz,cx,cy,cz]=triangle,det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(det)<1e-10)continue;
  const i0=Math.max(0,Math.ceil((Math.min(ax,bx,cx)-x0)/dx-.5)),i1=Math.min(nx-1,Math.floor((Math.max(ax,bx,cx)-x0)/dx-.5));
  const j0=Math.max(0,Math.ceil((Math.min(ay,by,cy)-y0)/dy-.5)),j1=Math.min(ny-1,Math.floor((Math.max(ay,by,cy)-y0)/dy-.5));
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
   const x=x0+(i+.5)*dx,y=y0+(j+.5)*dy,a=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/det,b=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/det,c=1-a-b;
   if(a>=-1e-10&&b>=-1e-10&&c>=-1e-10)heights[j*nx+i]=Math.max(heights[j*nx+i],a*az+b*bz+c*cz);
  }
 }
 return heights;
}
const rounded=point=>fromWork(toWork(point,result.origin).map(n=>+n.toFixed(3)),result.origin),toolRadius=p.diameter/2;
let minZ=Infinity,ramps=0;
// Independent 1 mm material samples in the pocket; replay swept disks rather
// than trusting a claimed cleared disk or a low planner residual statistic.
const samples=[],sampleGrid=Array(60*60),spacing=1;
for(let j=0;j<60;j++)for(let i=0;i<60;i++){const x=10.5+i*spacing,y=10.5+j*spacing;if(Math.hypot(x-40,y-40)<fixture.radius-.01){const sample={x,y,z:0};samples.push(sample);sampleGrid[j*60+i]=sample;}}
for(const segment of simulationMotionSegments(result)){
 if(segment.kind!=='cut')continue;
 const a=segment.a,b=segment.b;
 if(b[2]<a[2]-.001&&Math.hypot(b[0]-a[0],b[1]-a[1])>.001)ramps++;
  for(const point of [a,b]){
   minZ=Math.min(minZ,point[2]);
   assert.ok(Math.hypot(point[0]-40,point[1]-40)+toolRadius+p.allowance<=fixture.radius+.003,'rounded cutter must remain inside the analytic pocket wall');
   assert.ok(point[2]>=-20+p.allowance-.003&&point[2]<=p.top+.003,'cutter must preserve the pocket floor and top limit');
  }
  const x0=Math.min(a[0],b[0])-toolRadius,x1=Math.max(a[0],b[0])+toolRadius,y0=Math.min(a[1],b[1])-toolRadius,y1=Math.max(a[1],b[1])+toolRadius;
  for(let j=Math.max(0,Math.ceil(y0-10.5));j<=Math.min(59,Math.floor(y1-10.5));j++)for(let k=Math.max(0,Math.ceil(x0-10.5));k<=Math.min(59,Math.floor(x1-10.5));k++){const sample=sampleGrid[j*60+k];if(sample)sample.z=Math.min(sample.z,sweptHeight(sample.x,sample.y,a,b,toolRadius,false));}
}
assert.ok(ramps>=1,'a closed pocket must have a descending XY entry');
assert.ok(Math.abs(minZ+19.798)<.003,'the efficient path must reach the full requested depth');
const target=-19.798,removed=samples.reduce((sum,s)=>sum-s.z,0),possible=samples.length*(-target),coverage=removed/possible;
assert.ok(coverage>.90,'shortening the path must still remove over 90% of the closed pocket volume: '+coverage);
const center=samples.filter(s=>Math.hypot(s.x-40,s.y-40)<3);assert.ok(center.every(s=>s.z<=target+.003),'outward loops must not leave an uncut core');
const metrics=motionMetrics(result);
assert.ok(metrics.horizontalCutLength<12000,'round-pocket clearing must not repeat tiny full circles across the same material: '+JSON.stringify({...metrics,points:result.paths.reduce((sum,row)=>sum+row.length,0),loops:result.adaptive3d.loops,growthLoops:result.adaptive3d.growthLoops,residualPercent:result.adaptive3d.residualPercent,coverage}));
assert.ok(metrics.minutes<80,'round-pocket total NC duration must improve without changing feeds');
console.log('PASS: efficient closed-pocket clearing, analytic wall/floor safety, independently replayed stock, and NC/simulation timing. '+JSON.stringify({generationMs:performance.now()-started,coverage,...metrics}));

// Optional private collector STL: no user geometry is bundled in the source.
if(process.argv[2]){
 const b=fs.readFileSync(process.argv[2]),model=parseSTL(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)),params={...base,marginX:3,marginY:3,top:1,adaptiveFineStep:1},original=structuredClone(params),generationStarted=performance.now(),real=generate(model,params),generationMs=performance.now()-generationStarted,m=motionMetrics(real);
 assert.deepEqual(real.p,original);
 assert.equal(real.adaptive3d.strategy,'contour');
 assert.equal(real.adaptive3d.levels.length,46);assert.equal(real.adaptive3d.mainLayers,5);
 assert.ok(real.adaptive3d.residualPercent<=8,'efficiency must preserve the old collector residual (~6.54%), allowing conservative certificate variation');
 const round=point=>fromWork(toWork(point,real.origin).map(n=>+n.toFixed(3)),real.origin),witnesses=[{x:45,y:40,cut:Infinity},{x:115,y:40,cut:Infinity}];
 for(const row of real.paths)for(let i=1;i<row.length;i++){const a=round(row[i-1]),b=round(row[i]);for(const s of witnesses)s.cut=Math.min(s.cut,sweptHeight(s.x,s.y,a,b,params.diameter/2,false));}
 assert.ok(witnesses.every(s=>s.cut<=-44.798+.003),'both collector cavities must still reach the programmed bottom');
 const replay=new Simulation(real);while(!replay.advance(replay.plan.duration,1000000,Infinity)){}
 assert.ok(replay.stock.removed>=393011.7012410034*.97,'shorter collector trajectory must preserve independently replayed removal (v0.26:393011.70 mm³), not merely claim a low residual');
 const protectedHeights=meshHeightsAtStockSamples(model,replay.stock);
 for(let i=0;i<protectedHeights.length;i++)assert.ok(replay.stock.heights[i]>=protectedHeights[i]+params.allowance-.003,'actual stock sweep must preserve every sampled STL wall/floor');
 const summary={generationMs,baselineMinutes:432.1814789769551,previousIntermediateMinutes:102.20568408972865,baselineHorizontalCutLength:326468.58550917637,removedMm3:replay.stock.removed,residualPercent:real.adaptive3d.residualPercent,points:real.paths.reduce((sum,row)=>sum+row.length,0),paths:real.paths.length,...m};
 console.log('Collector metrics with independent stock/model checks passed: '+JSON.stringify(summary));
 if(process.env.CAM_EFFICIENCY_REPORT)fs.writeFileSync(process.env.CAM_EFFICIENCY_REPORT,JSON.stringify({summary,result:real}));
 assert.ok(m.horizontalCutLength<=326468.58550917637*.25,'collector needs at least 75% less horizontal cutting distance than v0.26 at identical feeds/settings: '+JSON.stringify({...m,removedMm3:replay.stock.removed,residualPercent:real.adaptive3d.residualPercent,points:real.paths.reduce((sum,row)=>sum+row.length,0),loops:real.adaptive3d.loops,growthLoops:real.adaptive3d.growthLoops}));
 assert.ok(m.minutes<=432.1814789769551*.25,'collector total exported NC duration must improve by at least 75%, including entries and retractions: '+JSON.stringify(m));
 assert.ok(m.minutes<102.20568408972865,'the simpler contour strategy must improve on the previous adaptive intermediate at the same feeds');
 assert.ok(generationMs<60000,'collector calculation must finish in bounded time');
 console.log('PASS: collector cutting distance reduced by at least 75%, faster than the adaptive intermediate, with full levels/cavities preserved.');
}
