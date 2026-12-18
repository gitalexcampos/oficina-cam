import assert from 'node:assert/strict';
import {generate,gcode,fromWork,heightGrid} from '../../../src/cam/engine.js';
import {demoContours2D,generateContours2D} from '../../../src/cam/2d/contours-2d.js';
import {detectCavity} from '../../../src/cam/3d/cavity.js';
import {motionPlan} from '../../../src/simulation/simulation.js';
import {ncDuration,ncMotionRecords} from '../../helpers/nc-test-parser.mjs';

const base={operation:'contours2d',tool:'flat',diameter:4,flute:20,step:.8,resolution:.15,feed:800,plunge:150,rpm:12000,safe:10,depth:1,allowance:0,marginX:3,marginY:3,top:1,direction:'x',areaMode:'silhouette',contourPasses:5,contourHeight:'surface',meshTolerance:.1,originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.4567,originAxis:'y+'};
function pointSegment(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],q=dx*dx+dy*dy,t=q?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/q)):0;return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy);}
function cross(a,b,c){return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);}
function segmentDistance(a,b,c,d){if(cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0)return 0;return Math.min(pointSegment(a,c,d),pointSegment(b,c,d),pointSegment(c,a,b),pointSegment(d,a,b));}
const polygon=(rx,ry,n=128)=>Array.from({length:n},(_,i)=>[32+rx*Math.cos(i*2*Math.PI/n),24+ry*Math.sin(i*2*Math.PI/n)]),outer=polygon(32,24),inner=polygon(14,10);
function annulusStroke(a,b,r){
 // Exact line/capsule distances to the independent analytic fixture polygons.
 // The decoder's <=0.001 mm arc sagitta is included in the protected radius.
 for(let i=0;i<outer.length;i++){const c=outer[i],d=outer[(i+1)%outer.length],length=Math.hypot(d[0]-c[0],d[1]-c[1]);assert.ok(Math.min(cross(c,d,a),cross(c,d,b))/length>=r-1e-8,'cutter and arc sagitta remain within outer polygon');}
 assert.ok(inner.some((c,i)=>cross(c,inner[(i+1)%inner.length],a)<0),'center is outside protected hole');
 for(let i=0;i<inner.length;i++)assert.ok(segmentDistance(a,b,inner[i],inner[(i+1)%inner.length])>=r-1e-8,'cutter and arc sagitta remain outside hole');
}
function checkNC(result,auditStroke){
 const text=gcode(result),raw=text.split('\n'),plan=motionPlan(result),nc=ncMotionRecords(raw);assert.ok(result.pathArcs.some(row=>row.length),'fixture emits arcs');assert.match(text,/G91\.1/);assert.ok(raw.some(line=>/^G[23] /.test(line)));
 assert.ok(Math.abs(ncDuration(raw)-plan.duration)<1e-7,'analytic NC duration agrees with simulation');assert.equal(nc.moves.length,plan.segments.length,'NC and simulation sample the same commanded arcs');
 let previous=fromWork(nc.start,result.origin),count=0;
 for(let i=0;i<nc.moves.length;i++){const [mode,x,y,z,feed]=nc.moves[i],point=fromWork([x,y,z],result.origin),segment=plan.segments[i];assert.ok(point.every((v,k)=>Math.abs(v-segment.b[k])<2e-9));assert.equal(feed,segment.feed);if(mode==='G1'&&Math.hypot(point[0]-previous[0],point[1]-previous[1])>1e-9){auditStroke(previous,point);count++;}previous=point;}
 assert.ok(count>20);return {arcs:result.pathArcs.reduce((n,row)=>n+row.length,0),segments:plan.segments.length};
}
const checks=[];
for(const meshMode of ['fixed','adaptive']){
 const result=generate(demoContours2D(),{...base,meshMode});
 assert.ok(result.paths.every((row,i)=>result.contours.residualPathIndices.includes(i)||row.length>2&&JSON.stringify(row[0])===JSON.stringify(row.at(-1))),'all offset loops stay closed; residual cleanup may be open');
 assert.ok(result.contours.optimization.rapidXYAfter<result.contours.optimization.rapidXYBefore*.8,'moving closed-loop seams reduces empty XY travel');
 checks.push({meshMode,...checkNC(result,(a,b)=>annulusStroke(a,b,base.diameter/2+.00101))});
 const context={area:result.area,grid:heightGrid(demoContours2D(),result.area.h),origin:result.origin,limits:result.limits},direct=generateContours2D(demoContours2D(),result.p,context),differentSeam=generateContours2D(demoContours2D(),result.p,{...context,startPosition:[1000,-1000]});
 const directedEdges=result=>result.paths.filter((_,i)=>!result.contours.residualPathIndices.includes(i)).flatMap(row=>row.slice(1).map((point,i)=>JSON.stringify([row[i],point]))).sort();
 assert.deepEqual(directedEdges(differentSeam),directedEdges(direct),'moving seams preserves every directed offset edge and cannot reverse the cutting side');
}

// Three distant copies require the old offset-by-offset ordering to cross
// between islands repeatedly. The dependency order finishes each branch first.
const shiftedRing=(cx)=>{const source=demoContours2D();return source.triangles.map(t=>t.map((v,k)=>k%3===0?(v-32)*.36+cx:k%3===1?(v-24)*.36+12:v));};
const separated={size:[110,24,4],triangles:[14,54,94].flatMap(shiftedRing)},separatedResult=generate(separated,{...base,diameter:1.5,step:.5,contourPasses:3,meshMode:'adaptive'});
const region=row=>[14,54,94].reduce((best,cx,i)=>Math.abs(row[0][0]-cx)<Math.abs(row[0][0]-[14,54,94][best])?i:best,0),sequence=separatedResult.paths.map(region),runs=sequence.filter((v,i)=>i===0||v!==sequence[i-1]);
assert.equal(runs.length,3,'each disconnected region is finished before leaving it');assert.deepEqual([...new Set(runs)].sort(),[0,1,2]);
for(const index of [0,1,2]){const passes=separatedResult.contours.passIndices.filter((_,i)=>sequence[i]===index&&!separatedResult.contours.residualPathIndices.includes(i));let deepest=-1;for(const pass of passes){assert.ok(pass<=deepest+1,'an offset branch cannot skip its preceding level');deepest=Math.max(deepest,pass);}assert.deepEqual([...new Set(passes)].sort((a,b)=>a-b),Array.from({length:Math.max(...passes)+1},(_,i)=>i),'offsets continue automatically until each region is exhausted');}
assert.ok(separatedResult.contours.optimization.rapidXYAfter<separatedResult.contours.optimization.rapidXYBefore*.55,'branch ordering substantially shortens inter-region transfers');

// Three independent pockets: the middle opening is lower. Generate the entire
// first Z group before the lower group and retain every child's arc metadata.
function pockets(){const triangles=[],n=64,quad=(a,b,c,d)=>triangles.push([...a,...b,...c],[...a,...c,...d]),point=(cx,r,i,z)=>[cx+r*Math.cos((i%n)*2*Math.PI/n),15+r*Math.sin((i%n)*2*Math.PI/n),z];
 for(const [cx,top] of [[15,0],[55,-3],[95,0]])for(let i=0;i<n;i++){const a=point(cx,12,i,top),b=point(cx,12,i+1,top),c=point(cx,8,i+1,top),d=point(cx,8,i,top),f=top-6;quad(a,b,c,d);quad(d,c,point(cx,8,i+1,f),point(cx,8,i,f));quad(a,point(cx,12,i,-10),point(cx,12,i+1,-10),b);triangles.push([cx,15,f,...point(cx,8,i,f),...point(cx,8,i+1,f)],[cx,15,-10,...point(cx,12,i+1,-10),...point(cx,12,i,-10)]);}
 return {size:[110,30,10],triangles};}
const pocketModel=pockets(),cavities=[15,55,95].map(x=>detectCavity(pocketModel,{x,y:15}));
for(const meshMode of ['fixed','adaptive']){
 const result=generate(pocketModel,{...base,diameter:2,step:.6,contourPasses:3,meshMode,areaMode:'cavity',areaCavities:cavities,originAxis:'x-'});
 assert.deepEqual(result.contours.cavities.map(c=>c.index),[1,3,2],'same-height cavities are grouped without losing their selection identities');assert.equal(result.pathArcs.length,result.paths.length);assert.equal(result.contours.passIndices.length,result.paths.length);
 assert.equal(result.contours.optimization.arcs,result.pathArcs.reduce((n,row)=>n+row.length,0));assert.ok(result.contours.cavities.every(cavity=>cavity.loops>0));assert.ok(result.pathArcs.some(row=>row.length>0),'cavity children retain their fitted arcs alongside linear residual strokes');
 checkNC(result,(a,b)=>{const cx=[15,55,95].reduce((best,c)=>Math.abs(a[0]-c)<Math.abs(a[0]-best)?c:best,15),top=cx===55?-3:0;assert.ok(Math.abs(a[2]-top)<.0011&&Math.abs(b[2]-top)<.0011,'child arc stays on its own opening height');assert.ok(Math.max(Math.hypot(a[0]-cx,a[1]-15),Math.hypot(b[0]-cx,b[1]-15))+1.00101<=8*Math.cos(Math.PI/64)+1e-8,'rounded full cutter remains inside circular pocket polygon');});
}
console.log('PASS: XY arcs preserve complete cutter/annulus clearance, independent NC/simulation and analytic timing, nearby offset branch completion, unchanged cut direction/closed seams, and multi-height cavity arc metadata. '+JSON.stringify({checks,separated:separatedResult.contours.optimization}));
