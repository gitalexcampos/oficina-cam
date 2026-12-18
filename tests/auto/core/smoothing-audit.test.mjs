import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {applyPathSmoothing,simplifyCertifiedPath} from '../../../src/cam/path-smoothing.js';
import {generate,gcodeLines,resolveOrigin,fromWork,toWork} from '../../../src/cam/engine.js';
import {motionPlan} from '../../../src/simulation/simulation.js';
import {createRestStock} from '../../../src/cam/3d/rest-stock.js';
import {ncMotionRecords,ncDuration} from '../../helpers/nc-test-parser.mjs';

const rectangle=(x,y,w,h,z)=>[[x,y,z,x+w,y,z,x+w,y+h,z],[x,y,z,x+w,y+h,z,x,y+h,z]];
const plane={size:[12,10,5],triangles:rectangle(0,0,12,10,-5)};
const base={operation:'parallel',tool:'flat',diameter:2,flute:6,reach:40,taperAngle:4.18,step:.5,resolution:.25,feed:1800,plunge:300,rpm:18000,safe:5,depth:2,allowance:0,marginX:0,marginY:0,top:0,direction:'x',areaMode:'stock',meshMode:'adaptive',meshTolerance:.05,smoothPath:true,smoothingTolerance:.01,originRef:'custom',originX:0,originY:0,originZ:'custom',originZValue:0,originAxis:'x+'};
function fresh(model,row,changes={},extra={}){const p={...base,...changes};return {p,paths:[structuredClone(row)],origin:resolveOrigin(model.size,p),modelSize:model.size,limits:{enabled:false,top:0,bottom:-model.size[2],stockTop:0,assumesClearedAbove:false},...extra};}
function cutSegments(result){const lines=[...gcodeLines(result)],records=ncMotionRecords(lines);let position=fromWork(records.start,result.origin);const segments=[];for(const [mode,x,y,z,feed] of records.moves){const next=fromWork([x,y,z],result.origin);if(mode==='G1'&&feed===result.p.feed)segments.push({a:position,b:next});position=next;}return segments;}
function ncMetrics(result){const lines=[...gcodeLines(result)];return {moves:ncMotionRecords(lines).moves.length,bytes:Buffer.byteLength(lines.join('\n'))};}
function distanceToSegment(point,a,b){const v=b.map((n,i)=>n-a[i]),q=v.reduce((s,n)=>s+n*n,0),t=q?Math.max(0,Math.min(1,point.reduce((s,n,i)=>s+(n-a[i])*v[i],0)/q)):0;return Math.hypot(...point.map((n,i)=>n-a[i]-t*v[i]));}
function measuredDeviation(a,b){let max=0;for(const source of [a,b]){const target=source===a?b:a;for(const segment of source){const n=Math.max(1,Math.ceil(Math.hypot(...segment.b.map((v,i)=>v-segment.a[i]))/.01));for(let j=0;j<=n;j++){const p=segment.a.map((v,i)=>v+(segment.b[i]-v)*j/n);max=Math.max(max,Math.min(...target.map(other=>distanceToSegment(p,other.a,other.b))));}}}return max;}

// This constructed case measures the new certified simplifier directly, not
// an incremental claim over the engine's pre-existing exact collinear pass.
const dense=Array.from({length:1001},(_,i)=>[1+i*.01,5+.002*Math.sin(i*.43),-4.994+.002*Math.sin(i*.31)]),denseResult=fresh(plane,dense),denseBefore=structuredClone(denseResult),denseNCBefore=ncMetrics(denseBefore);
applyPathSmoothing(plane,denseResult);const denseNCAfter=ncMetrics(denseResult),denseDeviation=measuredDeviation(cutSegments(denseBefore),cutSegments(denseResult));
assert.ok(denseResult.paths[0].length<dense.length/10);assert.ok(denseNCAfter.moves<denseNCBefore.moves/10&&denseNCAfter.bytes<denseNCBefore.bytes/5);
assert.ok(denseDeviation<=.01+1e-8,'actual rounded NC remains within the requested path deviation');
assert.deepEqual(denseResult.paths[0].slice(0,2),dense.slice(0,2));assert.deepEqual(denseResult.paths[0].slice(-2),dense.slice(-2));

// State transitions and explicitly protected entry vertices are hard barriers.
// No accepted interval may contain feeds or motion states with different meaning.
const states=Array.from({length:41},(_,i)=>i<=10?'cut@1800':i<=20?'cut@900':i<=30?'ramp@300':'rapid'),stateRow=Array.from({length:41},(_,i)=>[i*.1,0,0]),protectedIndices=[0,1,2,3,4,5,25,35],stateResult=simplifyCertifiedPath(stateRow,{tolerance:.01,certify:()=>true,protectedIndices,segmentStates:states});
for(const index of protectedIndices)assert.ok(stateResult.indices.includes(index));
for(let i=1;i<stateResult.indices.length;i++){const from=stateResult.indices[i-1],to=stateResult.indices[i],interval=states.slice(from+1,to+1);assert.ok(interval.every(state=>state===interval[0]),'feed/ramp/rapid transition was swallowed by a shortcut');}
const ramp=fresh(plane,dense,{}, {pathRampEnds:[20]});applyPathSmoothing(plane,ramp);assert.equal(ramp.pathRampEnds[0],20);assert.deepEqual(ramp.paths[0].slice(0,21),dense.slice(0,21),'every entry/ramp vertex remains unchanged');
const verticalRow=[[1,5,-4],[2,5,-4],[3,5,-4],[3,5,-3.996],[4,5,-3.996],[5,5,-3.996],[5,5,-4],[6,5,-4],[7,5,-4]],vertical=fresh(plane,verticalRow,{meshTolerance:5});applyPathSmoothing(plane,vertical);for(const index of [2,3,5,6])assert.ok(vertical.paths[0].some(point=>point.every((value,k)=>value===verticalRow[index][k])),'vertical approach/clearance endpoints remain mandatory');
for(const key of ['pathDirectLinks','pathSmoothLinks','pathEntryHeights','pathRetractHeights','pathMicroLifts']){const late=fresh(plane,dense,{}, {[key]:[null]});assert.throws(()=>applyPathSmoothing(plane,late),/antes das entradas e ligações/,'previous stock/rapid certificates cannot survive a changed swept volume');assert.deepEqual(late.paths[0],dense);}
assert.throws(()=>applyPathSmoothing(plane,fresh(plane,dense,{operation:'adaptive3d'})),/Paralelo/,'this stage cannot invalidate the adaptive planner’s existing stock certificates');
const fractional=fresh(plane,dense,{originX:.1234,originY:-.2345,originZValue:.4567,originAxis:'y-'}),fractionalBefore=structuredClone(fractional);applyPathSmoothing(plane,fractional);const fractionalDeviation=measuredDeviation(cutSegments(fractionalBefore),cutSegments(fractional));assert.ok(fractionalDeviation<=.01+1e-8,'G54 rotation and fractional zero are checked on the final NC lattice');

// A ridge only 0.005 mm high fits within the requested simplification error.
// That does NOT permit cutting through it: the continuous cutter certificate
// must veto the tempting straight shortcut over the densely sampled plateau.
const ridge={size:[12,10,4],triangles:[...rectangle(0,0,12,10,-4),...rectangle(4.995,0,.01,10,-3.995)]};
const ridgeZ=x=>x<=4.8||x>=5.2?-3.996:x<4.85?-3.996+(x-4.8)*.12:x<=5.15?-3.990:-3.990-(x-5.15)*.12;
const ridgeRow=Array.from({length:1001},(_,i)=>[i*.01,5,ridgeZ(i*.01)]),ridgeResult=fresh(ridge,ridgeRow,{diameter:.2});applyPathSmoothing(ridge,ridgeResult);
let ridgeMinimum=Infinity;
for(const {a,b} of cutSegments(ridgeResult)){const dx=b[0]-a[0];let lo=0,hi=1;if(Math.abs(dx)<1e-12){if(a[0]<4.895||a[0]>5.105)continue;}else{lo=Math.max(0,Math.min((4.895-a[0])/dx,(5.105-a[0])/dx));hi=Math.min(1,Math.max((4.895-a[0])/dx,(5.105-a[0])/dx));if(lo>hi)continue;}ridgeMinimum=Math.min(ridgeMinimum,a[2]+(b[2]-a[2])*(b[2]>=a[2]?lo:hi));}
assert.ok(ridgeMinimum>=-3.995-1e-9,'tiny protected ridge was gouged by an otherwise in-tolerance shortcut');
assert.ok(ridgeResult.paths[0].some(p=>p[2]>-3.995));

// A conical flank reaches this tiny wall while its spherical tip is far away.
// A 0.008 mm sideways detour is below the user tolerance, but removing it
// would gouge the wall because the cone amplifies the radial movement.
const angle=4.18*Math.PI/180,r=.5,join=r*Math.cos(angle),joinZ=r*(1-Math.sin(angle)),requiredDistance=join+(10-joinZ)*Math.tan(angle),nearX=10-requiredDistance+.002;
const coneModel={size:[12,10,12],triangles:[...rectangle(0,0,12,10,-12),...rectangle(10,4.99,1,.02,0)]},coneX=y=>y<=4.7||y>=5.3?nearX:y<4.8?nearX-.008*(y-4.7)/.1:y<=5.2?nearX-.008:nearX-.008*(5.3-y)/.1,coneRow=Array.from({length:801},(_,i)=>{const y=1+i*.01;return [coneX(y),y,-10];}),coneResult=fresh(coneModel,coneRow,{tool:'tapered-ball',diameter:1,flute:20,meshTolerance:5});
applyPathSmoothing(coneModel,coneResult);
const pointBoxDistance=p=>Math.hypot(Math.max(10-p[0],0,p[0]-11),Math.max(4.99-p[1],0,p[1]-5.01));
let coneGap=Infinity;
for(const {a,b} of cutSegments(coneResult)){const distance=Math.min(pointBoxDistance(a),pointBoxDistance(b),...[[10,4.99],[11,4.99],[11,5.01],[10,5.01]].map(c=>distanceToSegment([c[0],c[1],-10],a,b)));if(distance<r)coneGap=-Infinity;else coneGap=Math.min(coneGap,-10+joinZ+(distance-join)/Math.tan(angle));}
assert.ok(coneGap>=-1e-8,'full conical profile, not just the tip, must protect the wall');

// Existing non-XY arcs retain their exact plane/center/endpoints, while dense
// straight prefixes/suffixes may compact and require index remapping.
for(const planeName of ['G18','G19']){
 const axis=planeName==='G18'?0:1,point=(u,z)=>{const p=[6,6,z];p[axis]=u;return p;},prefix=Array.from({length:31},(_,i)=>point(1+i*.1,-4)),circle=Array.from({length:17},(_,i)=>{const a=-Math.PI/2+i*Math.PI/16;return point(6+2*Math.sin(a),-4+2*Math.cos(a));}),suffix=Array.from({length:30},(_,i)=>point(8+(i+1)*.1,-4)),row=[...prefix,...circle.slice(1),...suffix],arc={start:30,end:46,center:planeName==='G18'?[-4,6]:[6,-4],clockwise:planeName==='G19',plane:planeName,tolerance:.02},result=fresh(plane,row,{diameter:.2,meshTolerance:5},{pathArcs:[[arc]]}),before=[...gcodeLines(result)].filter(line=>/\bG[23](?:\s|$)/.test(line.replace(/\([^)]*\)/g,'')));
 assert.ok(before.length>0);applyPathSmoothing(plane,result);const after=[...gcodeLines(result)].filter(line=>/\bG[23](?:\s|$)/.test(line.replace(/\([^)]*\)/g,'')));assert.deepEqual(after,before,planeName+' arc interpolation survives exactly');
}
const arch=Array.from({length:201},(_,i)=>{const x=1+i*.05;return [x,5,-2+.5*Math.sin(Math.PI*i/200)];}),archResult=fresh(plane,arch,{meshTolerance:5});applyPathSmoothing(plane,archResult);assert.ok(archResult.paths[0].some(p=>p[2]>-1.51),'nonlinear Z cannot collapse to a straight XY interpretation');assert.ok(archResult.paths[0].length<arch.length/2);assert.equal([...gcodeLines(archResult)].filter(line=>/\bG[23](?:\s|$)/.test(line.replace(/\([^)]*\)/g,''))).length,0,'this stage does not invent an unsupported interpolation plane');

// The residual stock must follow the final, smoothed NC. Its cell envelope is
// checked against independent analytic flat-cutter sweeps of that final code.
function flatSweep(a,b,x,y,radius){const ux=b[0]-a[0],uy=b[1]-a[1],q=ux*ux+uy*uy;if(q<1e-18)return Math.hypot(x-a[0],y-a[1])<=radius?Math.min(a[2],b[2]):Infinity;const t=((x-a[0])*ux+(y-a[1])*uy)/q,perp=(x-a[0]-t*ux)**2+(y-a[1]-t*uy)**2;if(perp>radius*radius)return Infinity;const span=Math.sqrt(Math.max(0,radius*radius-perp)/q),lo=Math.max(0,t-span),hi=Math.min(1,t+span);return lo>hi?Infinity:a[2]+(b[2]-a[2])*(b[2]>=a[2]?lo:hi);}
const grid={x0:1,y0:4,h:.1,nx:100,ny:20},afterStock=createRestStock(plane,base,[{id:'final',result:denseResult}],grid),beforeStock=createRestStock(plane,base,[{id:'old',result:denseBefore}],grid),finalSegments=cutSegments(denseResult);let changedCells=0,restChecks=0;
for(let j=0;j<grid.ny;j++)for(let i=0;i<grid.nx;i++){const index=j*grid.nx+i;if(Math.abs(afterStock.heights[index]-beforeStock.heights[index])>1e-6)changedCells++;for(const dx of [0,.5,1])for(const dy of [0,.5,1]){const x=grid.x0+(i+dx)*grid.h,y=grid.y0+(j+dy)*grid.h,trueHeight=Math.min(0,...finalSegments.map(s=>flatSweep(s.a,s.b,x,y,1)));assert.ok(afterStock.heights[index]>=trueHeight-1e-8,'REST seed clears material not removed by final smoothed NC');restChecks++;}}
assert.ok(changedCells>0,'reconstructed stock follows changed final trajectories rather than stale pre-smoothing geometry');

// This second comparison runs the whole engine on the SAME faceted relief,
// changing only the option. Oblique scans have no pre-existing G18/G19 fits.
const relief={size:[12,8,3],triangles:[]},nx=48,ny=24,point=(i,j)=>{const x=12*i/nx,y=8*j/ny;return [x,y,-2+.15*Math.sin(x*.7)+.09*Math.cos(y*.5)];};
for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=point(i,j),b=point(i+1,j),c=point(i+1,j+1),d=point(i,j+1);relief.triangles.push([...a,...b,...c],[...a,...c,...d]);}
const realP={...base,tool:'ball',diameter:1,flute:12,parallelAngle:37,step:.4,meshTolerance:.01},realBefore=generate(relief,{...realP,smoothPath:false}),realAfter=generate(relief,realP),realNCBefore=ncMetrics(realBefore),realNCAfter=ncMetrics(realAfter);
assert.ok(realNCAfter.moves<realNCBefore.moves&&realNCAfter.bytes<realNCBefore.bytes,'the optional stage must show incremental reduction beyond existing compaction on a generated relief');
const realPlan=motionPlan(realAfter),realLines=[...gcodeLines(realAfter)],realRecords=ncMotionRecords(realLines);assert.equal(realRecords.moves.length,realPlan.segments.length);for(let i=0;i<realRecords.moves.length;i++)assert.ok(toWork(realPlan.segments[i].b,realAfter.origin).every((v,k)=>Math.abs(v-realRecords.moves[i][k+1])<1e-8));assert.ok(Math.abs(ncDuration(realLines,toWork(realPlan.start,realAfter.origin))-realPlan.duration)<1e-7);
const metrics={constructed:{description:'Public synthetic near-straight path; direct simplifier test, not a claim against pre-existing exact engine compaction.',before:denseNCBefore,after:denseNCAfter,denseDeviation,fractionalDeviation},realGenerated:{description:'Public synthetic faceted sinusoidal relief, 12 × 8 × 3 mm, 37° passes; whole engine with only smoothPath changed.',before:realNCBefore,after:realNCAfter,stats:realAfter.pathSmoothing},ridgeMinimum,coneGap,changedCells,restChecks};
// Explicit opt-in only. The ordinary test suite never writes artifacts and
// these four NC files contain synthetic fixtures, never a private user model.
const artifactIndex=process.argv.indexOf('--artifacts');
if(artifactIndex!==-1){
 const requestedDirectory=process.argv[artifactIndex+1];assert.ok(requestedDirectory&&!requestedDirectory.startsWith('--'),'--artifacts requires an output directory');const directory=path.resolve(requestedDirectory);await mkdir(directory,{recursive:true});
 const files={constructedBefore:path.join(directory,'smoothing-constructed-before.tap'),constructedAfter:path.join(directory,'smoothing-constructed-after.tap'),realBefore:path.join(directory,'smoothing-relief-before.tap'),realAfter:path.join(directory,'smoothing-relief-after.tap')},results={constructedBefore:denseBefore,constructedAfter:denseResult,realBefore,realAfter};
 for(const [key,file] of Object.entries(files))await writeFile(file,[...gcodeLines(results[key])].join('\n'),'utf8');
 metrics.artifacts={directory,files,metricsFile:path.join(directory,'metrics.json')};await writeFile(metrics.artifacts.metricsFile,JSON.stringify(metrics,null,2)+'\n','utf8');
}
console.log('PASS: independent smoothing audit — constructed dense-path reduction, NC deviation, motion-state/entry barriers, tiny ridge and conical-wall protection, unchanged G18/G19, nonlinear-Z fallback, final-path REST envelopes, and incremental whole-engine relief reduction.',metrics);
