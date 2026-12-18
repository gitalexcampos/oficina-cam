import assert from 'node:assert/strict';
import {ncMotionRecords,ncDuration} from '../../helpers/nc-test-parser.mjs';
import {generate,gcodeLines,toWork,fromWork,validatedPathMicroLifts} from '../../../src/cam/engine.js';
import {validatedPathArcs} from '../../../src/cam/arc-motion.js';
import {motionPlan,createStock,removeSweep} from '../../../src/simulation/simulation.js';
import {snapshotOperationResult} from '../../../src/postprocessors/program.js';
import {refineAdaptiveContour} from '../../../src/cam/adaptive/adaptive-contour-refinement.js';
import {smoothAdaptiveFront} from '../../../src/cam/adaptive/adaptive-fronts.js';

// Shared helpers retain their default budgets for other strategies. The
// Contornos 3D opt-out must reach beyond an already-used projection budget.
const stats=()=>({projectedPoints:1000000,simplifiedPoints:0,unrefinedContours:0,refinedContours:0,subdivisions:0,testedChordError:0,minSegmentLength:Infinity,maxSegmentLength:0});
const straight={points:[[0,1],[1,1],[2,1]],closed:false},plane={query:(x,y)=>({distance:y,nearest:[x,0]}),segmentClearance:()=>1};
assert.throws(()=>refineAdaptiveContour(straight,plane,1,.1,1,stats()),/1 milhão/);
const unrestrictedStats=stats();
assert.deepEqual(refineAdaptiveContour(straight,plane,1,.1,1,unrestrictedStats,{maximumProjectedPoints:Infinity}),[[0,1],[2,1]]);
assert.ok(unrestrictedStats.projectedPoints>1000000);
const line=[[0,0],[10,0]];
assert.throws(()=>smoothAdaptiveFront(line,false,1,0,{maximumPoints:3}),/1,5 milhão/);
assert.deepEqual(smoothAdaptiveFront(line,false,1,0,{maximumPoints:Infinity}),smoothAdaptiveFront(line,false,1,0));
assert.equal(smoothAdaptiveFront(line,false,1,0,{maximumPoints:Infinity}).length,11);
assert.throws(()=>smoothAdaptiveFront([[0,0],[1500001,0]],false,1,0),/1,5 milhão/,'the default cap rejects before allocating a large smoothing array');

// A selected planar floor provides a small, closed machining boundary. Its
// height/XY geometry is analytic and independent of any planner mesh.
function pocket(depth=16){return {size:[12,12,depth],triangles:[[0,0,-depth,12,0,-depth,12,12,-depth],[0,0,-depth,12,12,-depth,0,12,-depth]]};}
const parameters={operation:'adaptive3d',tool:'flat',diameter:2,flute:20,step:.5,resolution:.5,feed:1000,plunge:333,rpm:12000,safe:5,depth:8,allowance:0,marginX:0,marginY:0,bottomMargin:0,top:0,direction:'x',areaMode:'faces',areaFaces:[0,1],adaptiveLoad:.8,adaptiveFineStep:0,adaptiveHelixDiameter:1,adaptiveRampAngle:3};
const countPoints=result=>result.paths.reduce((sum,row)=>sum+row.length,0);
const started=performance.now();
const small=generate(pocket(),parameters);
// Optimized linking and real arcs intentionally change the old NC snapshot.
// Replace its byte/point identity with independent analytic constraints and
// a decoded-NC material replay: full pocket coverage, no rapid removal, and
// no cutter center crossing the selected rectangular boundary or floor.
const decoded=ncMotionRecords(gcodeLines(small)),stock=createStock(small,{quality:'finish'});
let previous=fromWork(decoded.start,small.origin),rapidCount=0;
for(const [mode,x,y,z] of decoded.moves){const next=fromWork([x,y,z],small.origin),before=stock.removed;
 if(mode==='G1'){assert.ok(next[0]>=1-.001&&next[0]<=11+.001&&next[1]>=1-.001&&next[1]<=11+.001,'rounded full cutter stays inside the selected square');assert.ok(next[2]>=-15.998-.001,'no feed move crosses the floor');}
 removeSweep(stock,previous,next,small.p);if(mode==='G0'){rapidCount++;assert.ok(stock.removed-before<1e-7,'decoded rapid movement cannot remove material');}previous=next;
}
assert.ok(rapidCount>0);let interior=0;
for(let y=0;y<stock.ny;y++)for(let x=0;x<stock.nx;x++){const xx=stock.x0+(x+.5)*stock.dx,yy=stock.y0+(y+.5)*stock.dy;if(xx>=2&&xx<=10&&yy>=2&&yy<=10){interior++;assert.ok(stock.heights[y*stock.nx+x]<-15.9,'pocket interior must be fully cleared to its final target');}}
assert.ok(interior>100);const smallPlan=motionPlan(small);assert.ok(Math.abs(ncDuration(gcodeLines(small),toWork(smallPlan.start,small.origin))-smallPlan.duration)<1e-7,'analytic G2/G3 duration agrees with simulation');

function verifySchedule(result){
 const {p,adaptive3d:{levels}}=result;
 let upper=result.limits.stockTop,mainZ=null,previousFine=null,pathEnd=0,mainCount=0,fineCount=0;
 for(const level of levels){
  assert.equal(level.pathStart,pathEnd);assert.ok(level.pathEnd>=pathEnd&&level.pathEnd<=result.paths.length);pathEnd=level.pathEnd;
  if(level.kind==='main'){
   assert.ok(level.z<upper&&upper-level.z<=p.depth+.0011,'primary layers descend by at most the requested step');
   upper=mainZ=level.z;previousFine=null;if(level.pathCount)mainCount++;
  }else{
   assert.equal(level.kind,'fine');assert.ok(level.z>mainZ,'intermediate contours rise after their primary layer');
   if(previousFine!==null)assert.ok(level.z>previousFine&&level.z-previousFine<=p.adaptiveFineStep+.0011);
   previousFine=level.z;if(level.pathCount)fineCount++;
  }
  for(let i=level.pathStart;i<level.pathEnd;i++)assert.ok(Math.abs(result.paths[i].at(-1)[2]-level.z)<1e-8,'every complete row ends at its scheduled depth');
 }
 assert.equal(pathEnd,result.paths.length);assert.equal(mainCount,result.adaptive3d.mainLayers);assert.equal(fineCount,result.adaptive3d.fineLayers);
 assert.equal(result.pathFeeds.length,result.paths.length);assert.equal(result.pathEntryHeights.length,result.paths.length);assert.equal(result.pathContinuations.length,result.paths.length);assert.equal(result.pathRampEnds.length,result.paths.length);
 return levels;
}

const mainParameters={...parameters,depth:.1},unchangedMain=structuredClone(mainParameters),progress=[];
const manyMain=generate(pocket(),mainParameters,event=>progress.push(event.message)),mainLevels=verifySchedule(manyMain);
assert.deepEqual(mainParameters,unchangedMain);assert.deepEqual(manyMain.p,unchangedMain);
assert.equal(mainLevels.length,160);assert.equal(manyMain.adaptive3d.mainLayers,160);
assert.equal(mainLevels.at(-1).z,-15.998,'removing the cap must not truncate the final target depth');
assert.ok(progress.some(message=>message.includes('160/160')),'progress must include the final requested height');
for(const row of manyMain.paths)for(const [x,y,z] of row){assert.ok([x,y,z].every(Number.isFinite));assert.ok(x>=1&&x<=11&&y>=1&&y<=11,'the full cutter stays inside the selected floor');assert.ok(z>=-15.998&&z<=0);}

// Fine contours on a real slope must also survive beyond 150 scheduled
// heights. Several of them make real cuts; unchanged slices may be skipped.
function pyramid(){
 const triangles=[],rings=[[[14,12,0],[18,12,0],[18,16,0],[14,16,0]],[[8,6,-6],[24,6,-6],[24,22,-6],[8,22,-6]],[[0,0,-6],[32,0,-6],[32,28,-6],[0,28,-6]]];
 const quad=(a,b,c,d)=>triangles.push([...a,...b,...c],[...a,...c,...d]);
 quad(...rings[0]);for(let k=1;k<rings.length;k++)for(let i=0;i<4;i++){const j=(i+1)%4;quad(rings[k-1][i],rings[k][i],rings[k][j],rings[k-1][j]);}
 return {size:[32,28,6],triangles};
}
const fineParameters={...parameters,diameter:4,depth:2,adaptiveFineStep:.03,adaptiveHelixDiameter:2,areaMode:'stock',areaFaces:[],marginX:2,marginY:2,meshMode:'adaptive',meshTolerance:.1};
const manyFine=generate(pyramid(),fineParameters),fineLevels=verifySchedule(manyFine);
assert.equal(fineLevels.length,201);assert.equal(manyFine.adaptive3d.mainLayers,3);assert.ok(manyFine.adaptive3d.fineLayers>0,'fine levels on the slope must retain real wall cuts');
assert.equal(fineLevels.filter(level=>level.kind==='main').at(-1).z,-5.998);
assert.ok(fineLevels.slice(150).some(level=>level.pathCount>0),'real cutting paths continue beyond the former height limit');
assert.deepEqual(manyFine.p,fineParameters);
assert.throws(()=>generate(pocket(),{...parameters,adaptiveFineStep:1e-20}),/representada numericamente/,'unrepresentable counters must fail before an endless level-counting loop');
const precise=generate(pocket(.02),{...parameters,depth:.01,adaptiveFineStep:.0001});
assert.ok(precise.adaptive3d.levels.length>150,'representable sub-micron intermediate requests are not replaced by a new arbitrary minimum');
assert.equal(precise.p.adaptiveFineStep,.0001);

// Deliberately artificial stress settings: a very small ramp angle creates
// >1.5 million genuine planner vertices in one tiny pocket. This isolates
// point-cap handling cheaply; it is not a suggested machining setup.
const stressParameters={...parameters,depth:.2,adaptiveRampAngle:.00007};
const large=generate(pocket(.2),stressParameters),largePoints=countPoints(large);
assert.ok(largePoints>1500000,'the real planner must exceed both former 350k and 1.5m ceilings');
verifySchedule(large);assert.equal(large.adaptive3d.levels.length,1);assert.equal(large.adaptive3d.levels[0].z,-.198);
assert.deepEqual(large.p,stressParameters);assert.ok(large.pathRampEnds[0]>1500000);
const snapshot=snapshotOperationResult(large);
assert.equal(snapshot.paths[0],large.paths[0],'saving a large operation shares immutable coordinate rows');
assert.notEqual(snapshot.paths,large.paths);assert.notEqual(snapshot.pathRampEnds,large.pathRampEnds);assert.deepEqual(snapshot.pathRampEnds,large.pathRampEnds);
// An original horizontal segment can now be a certified raised rapid. Count
// every such replacement explicitly and match its rounded start AND endpoint
// in the streamed NC, rather than mistaking safe transfers for missing
// helix points. The million-point ramp must still remain ordinary feed moves.
const workRounded=point=>toWork(point,large.origin).map(v=>+v.toFixed(3)),rapidKey=(a,b)=>a.join(',')+'>'+b.join(','),expectedRapidMoves=new Map();
let expectedCuts=0,expectedArcs=0,expectedMicroMoves=0;
for(let pathIndex=0;pathIndex<large.paths.length;pathIndex++){
 const row=large.paths[pathIndex],fitted=validatedPathArcs(large,pathIndex,large.origin),byStart=new Map(fitted.map(a=>[a.start,a])),micro=validatedPathMicroLifts(large,pathIndex),microStarts=new Set(micro.map(link=>link.start));
 for(const link of micro){assert.ok(link.start<0||link.start>=(large.pathRampEnds[pathIndex]??0),'the enormous helix is never replaced by rapid moves');const a=workRounded([link.from[0],link.from[1],link.z]),b=workRounded([link.to[0],link.to[1],link.z]),key=rapidKey(a,b);expectedRapidMoves.set(key,(expectedRapidMoves.get(key)??0)+1);expectedMicroMoves++;}
 for(let index=0;index<row.length-1;){const arc=byStart.get(index);if(arc){for(let i=index;i<arc.end;i++)assert.ok(!microStarts.has(i),'an arc cannot hide a certified rapid');expectedCuts++;expectedArcs++;index=arc.end;}else{const microMove=microStarts.has(index),a=workRounded(row[index]),b=workRounded(row[++index]);if(!microMove&&a.some((v,k)=>v!==b[k]))expectedCuts++;}}
}
let cuts=0,ends=0,last='',lastFeedPoint=null,mode=null,arcs=0,actualMicroMoves=0,position=[null,null,null];
for(const line of gcodeLines(large)){
 last=line;const clean=line.replace(/\([^)]*\)/g,''),command=clean.match(/^G([0123])\s/);if(command)mode=+command[1];const next=position.slice(),words=[...clean.matchAll(/\b([XYZ])(-?\d+(?:\.\d+)?)/g)];for(const [,axis,value] of words)next['XYZ'.indexOf(axis)]=+value;
 if(mode>=1&&/\bX[-\d.]+.*\bY[-\d.]+/.test(clean)){cuts++;if(mode===2||mode===3)arcs++;}
 if(mode>=1&&words.length&&next.every(Number.isFinite))lastFeedPoint=next.slice();
 if(mode===0&&words.some(([,axis])=>axis==='X'||axis==='Y')&&position.every(Number.isFinite)){
  const key=rapidKey(position,next),remaining=expectedRapidMoves.get(key)??0;if(remaining){actualMicroMoves++;expectedRapidMoves.set(key,remaining-1);}
 }
 position=next;if(line==='M30')ends++;
}
assert.equal(cuts,expectedCuts,'streamed NC covers every original nonzero segment as a cut, a bounded arc or an explicitly certified micro-lift');assert.equal(arcs,expectedArcs);
assert.ok(expectedMicroMoves>0,'stress fixture also exercises certified transfers');assert.equal(actualMicroMoves,expectedMicroMoves,'every certified transfer is present at its exact raised start and endpoint');assert.ok([...expectedRapidMoves.values()].every(count=>count===0));
assert.ok(cuts>1500000,'the million-point helix is neither truncated nor collapsed into unsupported helical arcs');
assert.equal(ends,1);assert.equal(last,'M30');
assert.deepEqual(lastFeedPoint,workRounded(large.paths.at(-1).at(-1)),'last feed endpoint, including a micro-lift return, remains the programmed endpoint');
console.log('PASS: analytically checked small-pocket coverage and rapid safety, 160 actual primary layers, 201 primary/fine levels on a slope, and a real >1.5m-point contour with complete streamed export. '+JSON.stringify({mainPoints:countPoints(manyMain),finePoints:countPoints(manyFine),fineCuts:manyFine.adaptive3d.fineLayers,largePoints,elapsedMs:performance.now()-started}));
