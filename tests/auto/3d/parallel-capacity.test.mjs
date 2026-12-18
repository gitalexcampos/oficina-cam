import assert from 'node:assert/strict';
import {createSurfaceOracle,generateToleranceSurface} from '../../../src/cam/3d/surface-resolution.js';

const p={operation:'parallel',tool:'tapered-ball',diameter:1,flute:20,taperAngle:4.18,step:.1,resolution:.5,feed:800,plunge:150,rpm:12000,safe:10,depth:1,allowance:0,marginX:0,marginY:0,top:0,direction:'x',areaMode:'stock',meshMode:'adaptive',meshTolerance:.01};
const origin={position:[0,0,0],axes:[[1,0,0],[0,1,0],[0,0,1]],axisX:'x+'};
const context={origin,limits:{enabled:false,stockTop:0,bottom:-2,top:0},grid:{h:.5},area:null,clipLimits:row=>[row]};

// Corrugated, extruded source geometry requires more than 350,000 real
// finishing vertices at the reported 0.01 mm tolerance / 0.1 mm stepover.
// No fixture, fake duplicate points, or coarsened parameters are involved.
const w=40,d=210,triangles=[],xs=Array.from({length:41},(_,i)=>i),zs=xs.map(x=>-1+Math.cos(x*Math.PI/4));
for(let i=1;i<xs.length;i++){
 const a=[xs[i-1],0,zs[i-1]],b=[xs[i],0,zs[i]],c=[xs[i],d,zs[i]],e=[xs[i-1],d,zs[i-1]];
 triangles.push([...a,...b,...c],[...a,...c,...e]);
}
const model={size:[w,d,2],triangles},before=structuredClone(p),started=performance.now();
const result=generateToleranceSurface(model,p,context),pointCount=result.paths.reduce((n,row)=>n+row.length,0);
assert.ok(pointCount>350000,'a complete, generated finishing path exceeds the former point limit');
assert.equal(result.paths.length,2101,'every requested raster row remains present');
assert.deepEqual(p,before);assert.deepEqual(result.p,before);assert.equal(result.mesh.tolerance,.01);
const crossCoordinates=result.paths.map(row=>row[0][1]).sort((a,b)=>a-b);
assert.equal(crossCoordinates[0],0);assert.equal(crossCoordinates.at(-1),d);
for(let i=1;i<crossCoordinates.length;i++)assert.ok(Math.abs(crossCoordinates[i]-crossCoordinates[i-1]-.1)<1e-9,'lateral step is unchanged');

// Independent analytic contact with the piecewise-linear X section. All
// slopes are below the sphere/cone tangent slope, so the maximizing point is
// on the spherical tip: clipped stationary point or a source-edge endpoint.
function sectionHeight(x){
 const radius=.5;let maximum=-2;
 for(let i=1;i<xs.length;i++){
  const lo=Math.max(xs[i-1],x-radius),hi=Math.min(xs[i],x+radius);if(lo>hi)continue;
  const slope=zs[i]-zs[i-1],q=Math.max(lo,Math.min(hi,x+radius*slope/Math.sqrt(1+slope*slope)));
  for(const u of [lo,q,hi])maximum=Math.max(maximum,zs[i-1]+slope*(u-xs[i-1])-radius+Math.sqrt(Math.max(0,radius*radius-(u-x)**2)));
 }
 return maximum;
}
let checked=0,maximumError=0;
for(let index=0;index<result.paths.length;index+=137){
 const row=result.paths[index];
 for(let i=1;i<row.length;i++)for(const t of [0,.25,.5,.75,1]){
  const a=row[i-1],b=row[i],x=a[0]+(b[0]-a[0])*t,z=a[2]+(b[2]-a[2])*t,required=sectionHeight(x);
  assert.ok(z>=required-1e-7,'large paths retain source-surface protection');
  const error=z-required-.004; // existing machining/NC-rounding guard
  assert.ok(error<=p.meshTolerance+.002,'large paths retain the requested geometric tolerance');
  maximumError=Math.max(maximumError,error);checked++;
 }
}
assert.ok(checked>10000);

// Exercise the removed early row estimate without allocating another full
// 350k-vertex fixture. Reaching clipping proves planning actually started.
const flat={size:[1,200,2],triangles:[[0,0,0,1,0,0,1,200,0],[0,0,0,1,200,0,0,200,0]]},reachedClip=new Error('first complete row');
assert.throws(()=>generateToleranceSurface(flat,{...p,step:.001},{...context,clipLimits(){throw reachedClip;}}),error=>error===reachedClip);
for(const step of [0,-.1,Number.MIN_VALUE,NaN])assert.throws(()=>generateToleranceSurface(flat,{...p,step},context),/intervalo numérico/,'unrepresentable row counts fail before iteration');
assert.throws(()=>generateToleranceSurface(flat,{...p,operation:'rough',step:.001},context),/350 mil pontos/,'other operations retain their existing limit');

// A previously consumed work counter must not abort mandatory finishing
// certificates. Optional arc work gets its own fresh budget, then falls back
// to the complete certified G1 path (covered by surface-arcs-budget.test).
const oracle=createSurfaceOracle(flat,p);oracle.stats.facetChecks=15000000;
assert.ok(oracle.height(.5,100)>0);assert.ok(oracle.stats.facetChecks>15000000);
oracle.beginArcOptimization();assert.ok(oracle.height(.5,100)>0,'arc budget starts after the mandatory work');
oracle.stats.facetChecks+=15000000;
assert.throws(()=>oracle.height(.5,100),error=>error.code==='SURFACE_GEOMETRY_LIMIT');
const roughOracle=createSurfaceOracle(flat,{...p,operation:'rough'});roughOracle.stats.facetChecks=15000000;
assert.throws(()=>roughOracle.height(.5,100),error=>error.code==='SURFACE_GEOMETRY_LIMIT');
console.log('PASS: unlimited certified Parallel 3D, exact requested step/tolerance, independent surface clearance, finite row counts, and optional-only finishing work budget. '+JSON.stringify({pointCount,rows:result.paths.length,checked,maximumError,ms:Math.round(performance.now()-started)}));
