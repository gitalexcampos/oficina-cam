import assert from 'node:assert/strict';
import {smoothAdaptiveCorners} from '../../../src/cam/adaptive/adaptive-corners.js';
import {resolveOrigin,toWork,fromWork} from '../../../src/cam/engine.js';

const p={operation:'adaptive3d',tool:'flat',diameter:4,adaptiveLoad:1.6,meshMode:'adaptive',meshTolerance:.1,feed:1800,originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.4567,originAxis:'x+'};
const origin=resolveOrigin([40,40,10],p),rounded=(point,o=origin)=>fromWork(toWork(point,o).map(value=>Number(value.toFixed(3))),o);
const distance=(point,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],q=dx*dx+dy*dy,t=q?Math.max(0,Math.min(1,((point[0]-a[0])*dx+(point[1]-a[1])*dy)/q)):0;return Math.hypot(point[0]-a[0]-t*dx,point[1]-a[1]-t*dy);};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} != ${b}`);
const consistent=(result,nominal=p.feed)=>{
 assert.equal(result.row.length,result.segmentFeeds.length);
 if(result.segmentFeeds.length)assert.equal(result.segmentFeeds[0],nominal);
 assert.ok(result.segmentFeeds.every(feed=>Number.isFinite(feed)&&feed>=nominal*.6-1e-9&&feed<=nominal));
 assert.ok(result.row.every(point=>point.length===3&&point.every(Number.isFinite)));
};

// Long straight paths keep their points and their programmed feed exactly.
{
 const row=[[0,0,-2],[10,0,-2],[60,0,-2]],snapshot=structuredClone(row);let calls=0;
 const result=smoothAdaptiveCorners(row,p,origin,()=>{calls++;return true;});
 assert.deepEqual(result.row,row);assert.deepEqual(row,snapshot);assert.deepEqual(result.segmentFeeds,[1800,1800,1800]);assert.equal(calls,0);consistent(result);
}

// Quantized guards see the actual G54 coordinates, not an unrounded preview.
// Both turn directions and four mounting orientations preserve the anchors.
for(const axis of ['x+','x-','y+','y-'])for(const turn of [-1,1]){
 const o=resolveOrigin([40,40,10],{...p,originAxis:axis}),row=[[-10,0,-2],[0,0,-2],[0,10*turn,-2]],snapshot=structuredClone(row),calls=[];
 const result=smoothAdaptiveCorners(row,p,o,(candidate,extra)=>{
  calls.push({candidate,extra});
  for(const point of candidate)for(const value of toWork(point,o))near(value,Math.round(value*1000)/1000);
  // Independent full-cutter clearance against a broad rectangular work area.
  return candidate.every(([x,y])=>x>=-20+p.diameter/2&&x<=20-p.diameter/2&&y>=-20+p.diameter/2&&y<=20-p.diameter/2);
 });
 assert.equal(result.stats.smoothedCorners,1);assert.ok(result.stats.maxDeviation<=p.meshTolerance/2+1e-12);assert.ok(calls.length>=2);
 assert.deepEqual(row,snapshot);assert.deepEqual(result.row[0],row[0]);assert.deepEqual(result.row.at(-1),row.at(-1));
 assert.ok(!result.row.some(point=>point[0]===0&&point[1]===0),'sharp vertex is replaced by a tangent fillet');
 assert.equal(result.segmentFeeds[1],p.feed,'straight approach retains full feed');assert.equal(result.segmentFeeds.at(-1),p.feed,'feed is restored after the corner');
 assert.ok(result.segmentFeeds.some(feed=>feed===p.feed*.6));consistent(result);
 const emitted=result.row.map(point=>rounded(point,o));
 for(let i=1;i<emitted.length;i++)for(let j=0;j<=20;j++){
  const q=emitted[i-1].map((v,k)=>v+(emitted[i][k]-v)*j/20);
  assert.ok(Math.min(distance(q,row[0],row[1]),distance(q,row[1],row[2]))<=p.meshTolerance/2,'rounded replacement stays in the deviation envelope');
 }
 assert.ok(Math.min(...emitted.slice(1).map((point,i)=>distance(row[1],emitted[i],point)))<=p.meshTolerance/2,'original corner remains within tolerance of emitted segments');
}

// Short tools, very small tolerances, acute turns and obtuse turns share the
// same deviation budget. Audit rounded line sweeps, not ideal fillet circles.
let boundedCases=0;
for(const diameter of [.5,4,12])for(const meshTolerance of [.005,.01,.1,.5])for(const degrees of [30,45,75,105,135,150]){
 const settings={...p,diameter,adaptiveLoad:diameter*.25,meshTolerance},angle=degrees*Math.PI/180,row=[[-10,0,-2],[0,0,-2],[10*Math.cos(angle),10*Math.sin(angle),-2]],result=smoothAdaptiveCorners(row,settings,origin,()=>true),emitted=result.row.map(point=>rounded(point)),budget=Math.min(.08,meshTolerance/2,diameter*.025,settings.adaptiveLoad*.1);
 consistent(result);assert.ok(result.stats.maxDeviation<=budget+1e-12);
 for(let i=1;i<emitted.length;i++)for(let k=0;k<=8;k++){
  const point=emitted[i-1].map((v,a)=>v+(emitted[i][a]-v)*k/8);
  assert.ok(Math.min(distance(point,row[0],row[1]),distance(point,row[1],row[2]))<=budget+.000001);
 }
 assert.ok(Math.min(...emitted.slice(1).map((point,i)=>distance(row[1],emitted[i],point)))<=budget+.000001);boundedCases++;
}

// No clearance certificate means no geometric shortcut, including newly
// inserted feed-boundary points. Reduced feeds can still protect the corner.
{
 const row=[[-10,0,-2],[0,0,-2],[0,10,-2]],result=smoothAdaptiveCorners(row,p,origin,()=>false);
 assert.deepEqual(result.row,row);assert.equal(result.stats.smoothedCorners,0);assert.ok(result.stats.blockedCorners>0);assert.ok(result.segmentFeeds.some(feed=>feed<p.feed));consistent(result);
}

// A closed seam is also a corner, but its location is an entry/continuation
// anchor. Preserve it while controlling feed on both sides of that seam.
{
 const row=[[-10,-10,-2],[10,-10,-2],[10,10,-2],[-10,10,-2],[-10,-10,-2]],result=smoothAdaptiveCorners(row,p,origin,()=>true);
 assert.deepEqual(result.row[0],row[0]);assert.deepEqual(result.row.at(-1),row[0]);assert.equal(result.stats.smoothedCorners,3);
 assert.ok(result.segmentFeeds[1]<p.feed);assert.ok(result.segmentFeeds.at(-1)<p.feed);assert.ok(result.segmentFeeds.includes(p.feed));consistent(result);
}

// Smooth tessellation alone does not hide a tight curve. All local turns are
// below the fillet threshold, so this specifically exercises the arc-length
// window, with a large-radius control to reject blanket feed reductions.
for(const radius of [1.5,20]){
 const row=Array.from({length:181},(_,i)=>[radius*Math.cos(i*2*Math.PI/180),radius*Math.sin(i*2*Math.PI/180),-2]);row[row.length-1]=row[0].slice();
 const result=smoothAdaptiveCorners(row,p,origin,()=>true);assert.equal(result.stats.smoothedCorners,0);consistent(result);
 if(radius===1.5)assert.ok(result.segmentFeeds.slice(1).every(feed=>feed<=p.feed*.7));
 else{assert.deepEqual(result.row,row);assert.ok(result.segmentFeeds.every(feed=>feed===p.feed));}
}

// Helical/ramp geometry is never conditioned, even if called accidentally.
{
 const row=[[0,0,0],[1,0,-1],[1,1,-2]],result=smoothAdaptiveCorners(row,p,origin,()=>{throw Error('Guard must not run on an entry');});
 assert.deepEqual(result.row,row);assert.equal(result.stats.nonPlanar,true);assert.ok(result.segmentFeeds.every(feed=>feed===p.feed));
}

// Zero-length moves, short reversals and small tolerances must remain finite,
// preserve the ends, and never create loops or a negative speed.
for(const row of [[],[[0,0,-2]],[[0,0,-2],[0,0,-2],[0,0,-2]],[[0,0,-2],[.0001,0,-2],[0,0,-2]],[[0,0,-2],[1,0,-2],[0,0,-2]],[[0,0,-2],[.01,0,-2],[.01,.01,-2],[.02,.01,-2]]]){
 const result=smoothAdaptiveCorners(row,{...p,meshTolerance:.005},origin,()=>true);consistent(result);
 if(row.length){assert.deepEqual(result.row[0],row[0]);assert.deepEqual(result.row.at(-1),row.at(-1));}
}
assert.throws(()=>smoothAdaptiveCorners([[0,0,NaN]],p,origin,()=>true),/inválido/);
// Fixed-grid projects have always ignored the tolerance field. Both an
// explicit fixed mode and its legacy omission use the arc fitter's 0.08 mm
// budget, irrespective of a dormant adaptive-tolerance value in the project.
{
 const row=[[-10,0,-2],[0,0,-2],[0,10,-2]],settings={...p,meshMode:'fixed',meshTolerance:.08},reference=smoothAdaptiveCorners(row,settings,origin,()=>true);
 for(const meshMode of ['fixed',undefined])for(const meshTolerance of [.005,.01,.1,5,undefined])assert.deepEqual(smoothAdaptiveCorners(row,{...settings,meshMode,meshTolerance},origin,()=>true),reference,'fixed/legacy mode cannot depend on dormant adaptive tolerance');
 assert.notDeepEqual(smoothAdaptiveCorners(row,{...settings,meshMode:'adaptive',meshTolerance:.005},origin,()=>true).row,reference.row,'explicit adaptive mode still applies the selected tolerance');
}
console.log('PASS: bounded tangent corner fillets with rounded full-cutter certificates, blocked fallback, local feed reduction/restoration, preserved closed anchors, accumulated tight-curve detection, large-radius control and degenerate/nonplanar handling.',{boundedCases});
