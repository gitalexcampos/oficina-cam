import assert from 'node:assert/strict';
import {expandModalNC,ncDuration} from '../../helpers/nc-test-parser.mjs';
import {generate,gcode,gcodeLines,toWork} from '../../../src/cam/engine.js';
import {Simulation,simulationMotionSegments} from '../../../src/simulation/simulation.js';
import {createProgram,programGcodeLines,snapshotOperationResult} from '../../../src/postprocessors/program.js';
import {toolpathDisplay} from '../../../src/ui/path-display.js';

// This actual 128 x 112 x 24 mm STL-shaped fixture failed at the old 350k
// ceiling. The contour planner may solve it with fewer points; preserve
// all its requested geometry/depths rather than demanding the old inefficiency.
function largePyramid(){
 const triangles=[],rings=[[[14,12,0],[18,12,0],[18,16,0],[14,16,0]],[[8,6,-6],[24,6,-6],[24,22,-6],[8,22,-6]],[[0,0,-6],[32,0,-6],[32,28,-6],[0,28,-6]]];
 const quad=(a,b,c,d)=>triangles.push([...a,...b,...c],[...a,...c,...d]);
 quad(...rings[0]);for(let k=1;k<rings.length;k++)for(let i=0;i<4;i++){const j=(i+1)%4;quad(rings[k-1][i],rings[k][i],rings[k][j],rings[k-1][j]);}
 return {size:[128,112,24],triangles:triangles.map(t=>t.map(v=>4*v))};
}
const p={operation:'adaptive3d',tool:'flat',diameter:16,flute:80,step:4,resolution:.001,feed:800,plunge:120,rpm:12000,safe:40,depth:12,allowance:.8,marginX:8,marginY:12,top:4,direction:'x',areaMode:'stock',adaptiveLoad:3.2,adaptiveFineStep:0,adaptiveHelixDiameter:8,adaptiveRampAngle:3};
const before=structuredClone(p),start=performance.now(),result=generate(largePyramid(),p),generationMs=performance.now()-start;
assert.ok(generationMs<60000,'capacity fixture must complete in bounded time');
const count=result.paths.reduce((sum,row)=>sum+row.length,0);let cutCommands=0;for(const move of simulationMotionSegments(result))if(move.kind==='cut')cutCommands++;
assert.ok(count>0,'the former failure fixture must finish with a complete trajectory');
assert.deepEqual(p,before,'generation must not silently alter requested machining settings');
assert.deepEqual(result.p,before);
assert.equal(result.pathFeeds.length,result.paths.length);
assert.equal(result.adaptive3d.mainLayers,3);assert.equal(result.adaptive3d.fineLayers,0);
assert.equal(result.adaptive3d.levels.length,3);
let end=0;
for(const [i,level] of result.adaptive3d.levels.entries()){
 assert.equal(level.kind,'main');assert.ok(Math.abs(level.z-[-8,-20,-23.198][i])<1e-8);
 assert.equal(level.pathStart,end);assert.ok(level.pathEnd>level.pathStart);end=level.pathEnd;
 assert.ok(level.loops>0,'every requested layer must contain real lateral clearing');
}
assert.equal(end,result.paths.length,'the final level must include all generated paths');
assert.equal(result.adaptive3d.strategy,'contour','this strategy makes no constant-engagement claim');
assert.ok(result.adaptive3d.residualPercent<35);
let minZ=Infinity;
for(const row of result.paths){assert.ok(row.length>=2);for(const point of row){assert.ok(point.length===3&&point.every(Number.isFinite));minZ=Math.min(minZ,point[2]);assert.ok(point[2]>=-24&&point[2]<=4);}}
assert.ok(Math.abs(minZ+23.198)<1e-8,'full target depth must survive the larger calculation');
const occurrences=(s,token)=>{let count=0,index=-1;while((index=s.indexOf(token,index+1))!==-1)count++;return count;};
// Read emitted Mach3 coordinates independently of the simulation's motion
// iterator. Retaining only the current XYZ also exercises bounded NC export.
function inspectNC(lines,r){
 const first=r.paths[0][0],position=toWork([first[0],first[1],r.p.safe],r.origin).map(v=>+v.toFixed(3));
 let moves=0,duration=0,cuts=0,ends=0,stops=0,operations=0,last='',lastCut='',feed=0;
 for(const line of expandModalNC(lines)){
  last=line;if(line==='M30')ends++;if(/^T\d+ M6$/.test(line))stops++;if(line.startsWith('(OPERACAO '))operations++;
  if(line.startsWith('G1 X')){cuts++;lastCut=line;}
  if(!/^G[01] /.test(line))continue;
  const next=position.slice();
  for(const [,axis,value] of line.matchAll(/\b([XYZF])(-?\d+(?:\.\d+)?)/g)){
   const number=Number(value);assert.ok(Number.isFinite(number));
   if(axis==='F')feed=number;else next['XYZ'.indexOf(axis)]=number;
  }
  const distance=Math.hypot(...next.map((v,i)=>v-position[i]));
  if(distance>1e-9){moves++;const speed=line.startsWith('G0 ')?3000:feed;assert.ok(speed>0);duration+=distance/speed*60;}
  position.splice(0,3,...next);
 }
 duration=ncDuration(r.operations?programGcodeLines(r):gcodeLines(r));
 return {moves,duration,cuts,ends,stops,operations,last,lastCut,position};
}
function checkSimulation(r,nc){
 const sim=new Simulation(r);
 assert.equal(sim.plan.segmentCount,nc.moves,'streaming simulation must retain every nonzero exported movement');
 assert.ok(Math.abs(sim.plan.duration-nc.duration)<Math.max(1e-5,nc.duration*1e-10),'simulation timing must cover the complete NC sequence');
 assert.ok(Number.isFinite(sim.plan.duration)&&sim.plan.duration>0);
 assert.equal(sim.plan.boundaries?.length??1,r.operations?.length??1);
 // Exercise stock removal only for a short prefix: the full sequence was
 // already traversed for its timing, without materializing a million motions.
 sim.advance(Math.min(35,sim.plan.duration),200,Infinity);
 assert.ok(sim.time>0);assert.ok(sim.position.every(Number.isFinite));
 assert.ok(sim.stock.heights.every(Number.isFinite));assert.ok(sim.stock.heights.every(v=>v>=-24));
 sim.reset();assert.equal(sim.time,0);assert.deepEqual(sim.position,sim.plan.start);
 assert.deepEqual(sim.stock.heights,sim.stock.initialHeights);
}
const singleNC=inspectNC(gcodeLines(result),result);
assert.equal(singleNC.cuts,cutCommands);assert.equal(singleNC.ends,1);assert.equal(singleNC.last,'M30');
assert.equal(singleNC.position[2],+(p.safe-result.origin.position[2]).toFixed(3));
{
 const code=[...expandModalNC(gcode(result).split('\n'))].join('\n');
 assert.equal(occurrences(code,'\nG1 X'),cutCommands,'single-operation decoded NC must include every line/arc cutting segment');
 assert.equal(occurrences(code,'\nM30'),1);assert.ok(code.endsWith('\nM5\nM30'));
 const end=result.paths.at(-1).at(-1),xyz=toWork(end,result.origin).map(v=>v.toFixed(3));
 assert.ok(code.includes('G1 X'+xyz[0]+' Y'+xyz[1]+' Z'+xyz[2]));
}
checkSimulation(result,singleNC);
{
 const snapshot=snapshotOperationResult(result);
 assert.notEqual(snapshot,result);assert.notEqual(snapshot.paths,result.paths);
 assert.equal(snapshot.paths[0],result.paths[0],'saving an operation must share immutable coordinate rows instead of duplicating the large geometry');
 assert.deepEqual(snapshot.p,result.p);snapshot.p.feed+=10;assert.equal(result.p.feed,before.feed);
 snapshot.adaptive3d.levels[0].z=999;assert.equal(result.adaptive3d.levels[0].z,-8);
 snapshot.paths.pop();assert.equal(result.paths.length,end,'snapshot path-list edits must not remove source paths');
}
// Exercise downstream large-file handling separately from planner efficiency.
// Repeating actual rows is an intentional synthetic capacity fixture, not a
// machining recommendation or a claim that the improved planner needs them.
const repeats=Math.ceil(400000/count),repeat=key=>result[key]?Array.from({length:repeats},()=>result[key]).flat():undefined;
const largeResult={...result,paths:repeat('paths'),pathFeeds:repeat('pathFeeds'),pathEntryHeights:repeat('pathEntryHeights'),pathRetractHeights:repeat('pathRetractHeights'),pathContinuations:repeat('pathContinuations'),pathRampEnds:repeat('pathRampEnds'),pathArcs:repeat('pathArcs'),pathMicroLifts:repeat('pathMicroLifts'),pathSegmentFeeds:repeat('pathSegmentFeeds')};
const largeCount=count*repeats,largeCuts=cutCommands*repeats;
assert.ok(largeCount>350000);
const largeNC=inspectNC(gcodeLines(largeResult),largeResult);assert.equal(largeNC.cuts,largeCuts);checkSimulation(largeResult,largeNC);
const copies=Math.floor(2000000/largeCount)+1,total=largeCount*copies;
assert.ok(copies>=2&&total>2000000);
const adaptiveProgram=createProgram(Array.from({length:copies},(_,i)=>({result:largeResult,toolNumber:i%2+1,name:'Adaptativo grande '+(i+1)})));
assert.equal(adaptiveProgram.paths.reduce((sum,row)=>sum+row.length,0),total);
// Reuse the same immutable coordinates to exercise the newly uncapped parallel
// program through NC and simulation, without doubling the million-move replay.
// Planner accuracy is covered separately; this fixture tests downstream capacity.
const largeParallel={...largeResult,p:{...largeResult.p,operation:'parallel',meshMode:'adaptive',meshTolerance:.01}};
const parallelReference={...result,p:{...largeParallel.p}},parallelNC=inspectNC(gcodeLines(parallelReference),parallelReference);
const program=createProgram(Array.from({length:copies},(_,i)=>({result:largeParallel,toolNumber:i%2+1,name:'Paralelo grande '+(i+1)})));
assert.equal(program.paths.reduce((sum,row)=>sum+row.length,0),total);
const combinedNC=inspectNC(programGcodeLines(program),program);
assert.equal(combinedNC.cuts,parallelNC.cuts*repeats*copies,'combined export must retain all operations in full; adaptive-only micro/feed certificates are ignored for parallel');
assert.equal(combinedNC.operations,copies);assert.equal(combinedNC.stops,copies-1);
assert.equal(combinedNC.ends,1);assert.equal(combinedNC.last,'M30');
assert.equal(combinedNC.lastCut,parallelNC.lastCut);assert.deepEqual(combinedNC.position,parallelNC.position);
checkSimulation(program,combinedNC);
const preview=toolpathDisplay(program,300);
assert.ok(preview.simplified&&preview.segments.length<=300,'large colored previews must retain a bounded display sample');
assert.ok(preview.count>=combinedNC.moves,'the preview must account for every decoded motion, including arcs replacing many original points');
for(const kind of ['cut','travel'])assert.ok(preview.segments.some(segment=>segment.kind===kind),'the bounded preview retains '+kind+' movements');
const ordinary={...largeResult,p:{...largeResult.p,operation:'rough'}};
assert.throws(()=>createProgram(Array.from({length:copies},()=>({result:ordinary,toolNumber:1}))),/2 milhões de pontos/,'the existing point budget still applies to other operations');
const mixed=createProgram([...adaptiveProgram.operations,...program.operations,{result:ordinary,toolNumber:1}]);
assert.equal(mixed.paths.reduce((sum,row)=>sum+row.length,0),2*total+largeCount,'adaptive and parallel points must not consume the remaining budget of a mixed program');
assert.throws(()=>createProgram([{result:result,toolNumber:1},{result:largeParallel,toolNumber:1},...Array.from({length:copies},()=>({result:ordinary,toolNumber:1}))]),/2 milhões de pontos/,'adaptive and parallel operations must not bypass the ordinary-operation budget');
assert.throws(()=>createProgram(Array.from({length:21},()=>({result,toolNumber:1}))),/20 operações/,'the independent operation-count limit remains in force');
console.log('PASS: former capacity failure model, preserved levels/parameters, synthetic >350k operation, >2m adaptive and parallel programs, complete parallel NC/streaming simulation, bounded colored preview and mixed-program limits. '+JSON.stringify({generationMs,elapsedMs:performance.now()-start,points:count,capacityPoints:largeCount,programPoints:total,residualPercent:result.adaptive3d.residualPercent}));
