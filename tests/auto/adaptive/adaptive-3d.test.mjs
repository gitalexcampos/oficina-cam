import assert from 'node:assert/strict';
import {expandModalNC} from '../../helpers/nc-test-parser.mjs';
import {generate,gcode,toWork,fromWork,pathSegmentFeed} from '../../../src/cam/engine.js';
import {validatedPathArcs} from '../../../src/cam/arc-motion.js';
import {motionPlan,createStock,removeSweep} from '../../../src/simulation/simulation.js';
import {createProgram,programGcode} from '../../../src/postprocessors/program.js';

// An exact piecewise-planar square mound, independent of the planner's grid.
// h(x,y) = -min(6, max(0, max(abs(x-16),abs(y-14))-2)).
function pyramid(){
 const triangles=[],rings=[[[14,12,0],[18,12,0],[18,16,0],[14,16,0]],[[8,6,-6],[24,6,-6],[24,22,-6],[8,22,-6]],[[0,0,-6],[32,0,-6],[32,28,-6],[0,28,-6]]];
 const quad=(a,b,c,d)=>triangles.push([...a,...b,...c],[...a,...c,...d]);
 quad(...rings[0]);for(let k=1;k<rings.length;k++)for(let i=0;i<4;i++){const j=(i+1)%4;quad(rings[k-1][i],rings[k][i],rings[k][j],rings[k-1][j]);}
 return {size:[32,28,6],triangles};
}
function highestMoundUnderDisk(x,y,r){
 const dx=Math.abs(x-16),dy=Math.abs(y-14),a=Math.max(dx,dy),b=Math.min(dx,dy);
 // Solve distance((x,y),[-q,q]^2)=r, either to one side or to a corner.
 const q=Math.max(0,a-b>=r?a-r:(a+b-Math.sqrt(2*r*r-(a-b)**2))/2);
 return -Math.min(6,Math.max(0,q-2));
}
const model=pyramid(),p={operation:'adaptive3d',tool:'flat',diameter:4,flute:20,step:1,resolution:.3,feed:800,plunge:120,rpm:12000,safe:10,depth:3,allowance:.2,marginX:2,marginY:3,top:1,direction:'x',areaMode:'stock',adaptiveLoad:.8,adaptiveFineStep:1,adaptiveHelixDiameter:2,adaptiveRampAngle:3,limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'model-bottom',limitBottomOffset:0,originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.4567,originAxis:'y+'};
const started=performance.now(),r=generate(model,p),generationMs=performance.now()-started,metadata=r.adaptive3d;
assert.ok(generationMs<30000,'small 3D fixture must calculate within a practical bound');
assert.ok(r.paths.length>0);assert.equal(r.paths.length,r.pathFeeds.length);assert.ok(r.paths.reduce((n,row)=>n+row.length,0)<=350000);
assert.ok(metadata.mainLayers>=2);assert.ok(metadata.fineLayers>=1);assert.ok(metadata.resolution>=.02);
assert.ok(metadata.residualPercent>=0&&metadata.residualPercent<35,'simple mound should remove most accessible stock, not only isolated seed helices');
assert.equal(metadata.strategy,'contour');
assert.equal('estimatedPeakDegrees' in metadata,false,'conventional contour roughing must not advertise engagement control');
assert.equal('engagementLimitDegrees' in metadata,false);
const levels=metadata.levels,round=point=>fromWork(toWork(point,r.origin).map(v=>+v.toFixed(3)),r.origin);
let previousMain=p.top,mainZ=null,previousFine=null,mainCount=0,fineCount=0;
for(const level of levels){
 assert.ok(Number.isInteger(level.pathStart)&&Number.isInteger(level.pathEnd));assert.ok(level.pathStart>=0&&level.pathEnd>=level.pathStart&&level.pathEnd<=r.paths.length);
 if(level.kind==='main'){assert.ok(level.z<previousMain);assert.ok(previousMain-level.z<=p.depth+.002);previousMain=mainZ=level.z;previousFine=null;if(level.pathEnd>level.pathStart){assert.ok(level.loops>0,'primary layers must clear stock beyond a seed helix');mainCount++;}}
 else {assert.equal(level.kind,'fine');assert.ok(level.z>mainZ);if(previousFine!==null)assert.ok(level.z>previousFine);previousFine=level.z;if(level.pathEnd>level.pathStart)fineCount++;}
}
assert.equal(mainCount,metadata.mainLayers);assert.equal(fineCount,metadata.fineLayers);
assert.ok(levels.at(-1).pathEnd===r.paths.length);
let helicalRows=0,horizontalRows=0;
for(let pathIndex=0;pathIndex<r.paths.length;pathIndex++){
 const row=r.paths[pathIndex],feed=r.pathFeeds[pathIndex];assert.ok(row.length>=2);
 const level=levels.find(level=>pathIndex>=level.pathStart&&pathIndex<level.pathEnd);assert.ok(level,'every contour belongs to its scheduled Z layer');
 const ramp=row.some(v=>Math.abs(v[2]-row[0][2])>1e-8);if(ramp){helicalRows++;assert.equal(feed,p.plunge);}else{horizontalRows++;assert.ok(feed===p.feed||feed===p.plunge);}
 assert.ok(Math.abs(row.at(-1)[2]-level.z)<1e-8,'each entry or contour must end at its scheduled machining height');
 if(!ramp)assert.ok(row.every(point=>Math.abs(point[2]-level.z)<1e-8),'2D offset contours must stay at their scheduled constant Z');
 for(let i=1;i<row.length;i++){
  const a=round(row[i-1]),b=round(row[i]);
  if(ramp){assert.ok(b[2]<=a[2]+.0011);const xy=Math.hypot(b[0]-a[0],b[1]-a[1]);assert.ok(a[2]-b[2]<=xy*Math.tan(p.adaptiveRampAngle*Math.PI/180)+.0021,'rounded helix must respect ramp angle');}
  for(const t of [0,.25,.5,.75,1]){const [x,y,z]=a.map((v,k)=>v+(b[k]-v)*t);assert.ok(z>=r.limits.bottom-1e-8&&z<=r.limits.top+1e-8,'cut lies in Z limits');assert.ok(z>=highestMoundUnderDisk(x,y,p.diameter/2)+p.allowance-1e-7,'rounded swept cutter must clear the entire analytic mound');}
 }
}
assert.ok(horizontalRows>0,'open stock must have horizontal clearing passes; closed-pocket fixtures separately require a helix');

// Reconstruct material independently using actual rounded motions. Fine steps
// must remove real material after the deeper pass, rather than replay air paths.
const plan=motionPlan(r),stock=createStock(r),arcsByEnd=r.paths.map((_,i)=>new Map(validatedPathArcs(r,i,r.origin).map(arc=>[arc.end,arc])));let fineRemoved=0,mainRemoved=0,fineWallCells=0,reducedCutSegments=0,nominalCutSegments=0;
for(const segment of plan.segments){
 if(segment.kind==='rapid'){
  if(Math.hypot(segment.b[0]-segment.a[0],segment.b[1]-segment.a[1])>1e-8)assert.ok(Math.abs(segment.a[2]-segment.b[2])<.0011,'XY transfer remains horizontal');
  const probe={...stock,heights:stock.heights.slice()};removeSweep(probe,segment.a,segment.b,p);assert.ok(probe.removed-stock.removed<1e-6,'lower rapid must not remove previously uncut material');continue;
 }
 const level=levels.find(l=>segment.pathIndex>=l.pathStart&&segment.pathIndex<l.pathEnd);assert.ok(level,'all cutting paths assigned to a level');
 const before=stock.removed,prior=level.kind==='fine'?stock.heights.slice():null;removeSweep(stock,segment.a,segment.b,p);
 if(level.kind==='fine'){
  fineRemoved+=stock.removed-before;
  // On this analytic slope, upward passes remove the newly exposed wall band,
  // rather than clearing another full XY layer. This bound is fixture-specific:
  // a flat terrace in another model may legitimately expose a much wider band.
  const halfWidth=2-level.z+p.allowance,band=p.diameter+p.adaptiveLoad+2*Math.SQRT2*p.resolution+Math.hypot(stock.dx,stock.dy);
  for(let i=0;i<prior.length;i++)if(prior[i]-stock.heights[i]>.001){
   const x=stock.x0+(i%stock.nx+.5)*stock.dx,y=stock.y0+(Math.floor(i/stock.nx)+.5)*stock.dy;
   const distance=Math.hypot(Math.max(0,Math.abs(x-16)-halfWidth),Math.max(0,Math.abs(y-14)-halfWidth));
   assert.ok(distance<=band,'fine passes on the analytic slope must stay near the newly exposed wall');fineWallCells++;
  }
 }else mainRemoved+=stock.removed-before;
 if(segment.kind==='cut'){
  const arc=segment.arc?arcsByEnd[segment.pathIndex].get(segment.pointIndex):null;
  if(segment.arc)assert.ok(arc,'every simulated arc maps to a certified NC arc');
  assert.equal(segment.feed,pathSegmentFeed(r,segment.pathIndex,arc?arc.start+1:segment.pointIndex,segment.pointIndex),'simulation uses the programmed destination feed, including the complete arc span');
  if(r.pathFeeds[segment.pathIndex]===p.feed){assert.ok(segment.feed>=p.feed*.6&&segment.feed<=p.feed,'corner slowdown stays inside the programmed feed range');if(segment.feed<p.feed)reducedCutSegments++;else nominalCutSegments++;}
 }
}
assert.ok(reducedCutSegments>0&&nominalCutSegments>0,'corner feeds slow locally and return to nominal on straight cuts');
assert.ok(mainRemoved>1&&fineRemoved>.01&&fineWallCells>0,'fine stepups must make additional cuts in remaining wall steps');
const noFine=generate(model,{...p,adaptiveFineStep:0}),noFineStock=createStock(noFine);
assert.equal(noFine.adaptive3d.fineLayers,0);assert.ok(noFine.adaptive3d.levels.every(l=>l.kind==='main'));
for(const segment of motionPlan(noFine).segments)if(segment.kind!=='rapid')removeSweep(noFineStock,segment.a,segment.b,noFine.p);
assert.ok(stock.removed>noFineStock.removed+.01,'fine passes must improve removed volume on sloping geometry');

// A different cutting height must genuinely alter the XY clearance around the
// pyramid. Compare nearest cutter centers on horizontal cuts at primary levels.
const radii=levels.filter(l=>l.kind==='main').map(l=>{let radius=Infinity;for(let i=l.pathStart;i<l.pathEnd;i++){const row=r.paths[i];if(!row.every(v=>Math.abs(v[2]-l.z)<1e-8))continue;for(const [x,y] of row)radius=Math.min(radius,Math.max(Math.abs(x-16),Math.abs(y-14)));}return {z:l.z,radius};}).filter(v=>Number.isFinite(v.radius));
assert.ok(radii.length>=2&&Math.max(...radii.map(v=>v.radius))-Math.min(...radii.map(v=>v.radius))>.5,'3D slices must follow the changing model section');

const text=gcode(r);assert.ok(text.includes('DESBASTE ADAPTATIVO 3D'));assert.ok(text.includes('G54 G64'));
const program=createProgram([{name:'Desbaste por contornos',toolNumber:1,result:r},{name:'Outra ferramenta',toolNumber:2,result:noFine}]),code=programGcode(program),commands=[...expandModalNC(code.split('\n'))].filter(l=>!l.startsWith('(')),pause=commands.indexOf('T2 M6');
assert.equal(commands.filter(l=>l==='M30').length,1);assert.deepEqual(commands.filter(l=>/^T\d+ M6$/.test(l)),['T2 M6']);assert.equal(commands[pause-1],'M5');assert.ok(commands[pause-2].startsWith('G0 Z'));
const combined=motionPlan(program);assert.equal(combined.boundaries.length,2);assert.equal(combined.boundaries[1].toolChange,true);
// Compare every rounded exported coordinate and feed against simulation.
let position=toWork(combined.start,program.origin),feed=0,index=0;
for(const line of commands){const match=line.match(/^(G0|G1)\s/);if(!match)continue;const to=position.slice();for(const m of line.matchAll(/([XYZF])(-?\d+(?:\.\d+)?)/g)){if(m[1]==='F')feed=+m[2];else to['XYZ'.indexOf(m[1])]=+m[2];}if(Math.hypot(...to.map((v,i)=>v-position[i]))>1e-8){const segment=combined.segments[index++];assert.ok(segment);assert.equal(segment.kind==='rapid',match[1]==='G0');assert.equal(segment.feed,match[1]==='G0'?3000:feed);fromWork(to,program.origin).forEach((v,k)=>assert.ok(Math.abs(v-segment.b[k])<1e-8));}position=to;}
assert.equal(index,combined.segments.length);
assert.throws(()=>createProgram([{result:r,toolNumber:1},{result:{...noFine,origin:{...noFine.origin,axes:[[1,0,0],[0,1,0],[0,0,1]]}},toolNumber:1}]),/sentidos/);

const restricted=generate(model,{...p,adaptiveFineStep:0,areaMode:'faces',areaFaces:Array.from({length:8},(_,i)=>10+i)});
assert.equal(restricted.area.mode,'faces');
for(const row of restricted.paths)for(let i=1;i<row.length;i++){
 const a=round(row[i-1]),b=round(row[i]);for(const t of [0,.5,1]){const x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t;assert.ok(x>=p.diameter/2&&x<=32-p.diameter/2&&y>=p.diameter/2&&y<=28-p.diameter/2,'cutter stays within selected outer rectangle');assert.ok(Math.hypot(Math.max(8-x,0,x-24),Math.max(6-y,0,y-22))>=p.diameter/2,'cutter stays outside unselected inner faces');}
}

for(const invalid of [{tool:'ball'},{tool:'tapered-ball',taperAngle:5},{adaptiveLoad:0},{adaptiveLoad:3.21},{adaptiveFineStep:-1},{adaptiveFineStep:4},{adaptiveHelixDiameter:0},{adaptiveHelixDiameter:4},{adaptiveRampAngle:0},{adaptiveRampAngle:11},{flute:1}])assert.throws(()=>generate(model,{...p,...invalid}));
console.log('PASS: 3D contour roughing, rounded cutter clearance, changing 3D sections, primary/fine order and independently replayed wall-step removal, selected face boundaries, helix feeds/angle, Z limits, Mach3 retract/tool-change order, NC/simulation agreement and invalid settings.');
console.log(JSON.stringify({generationMs:Math.round(generationMs),points:r.paths.reduce((n,row)=>n+row.length,0),mainLayers:metadata.mainLayers,fineLayers:metadata.fineLayers,residualPercent:metadata.residualPercent,fineWallCells,fineRemovedMm3:fineRemoved,removedWithFineMm3:stock.removed,removedWithoutFineMm3:noFineStock.removed}));
