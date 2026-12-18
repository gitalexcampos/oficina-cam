import assert from 'node:assert/strict';
import {generate,gcodeLines,toWork,fromWork,pathDirectLink} from '../../../src/cam/engine.js';
import {motionPlan,simulationMotionSegments} from '../../../src/simulation/simulation.js';
import {validatedParallelLoop} from '../../../src/cam/3d/parallel-loops.js';
import {parallelFrame} from '../../../src/cam/3d/parallel-frame.js';
import {snapshotOperationResult,createProgram,programGcodeLines} from '../../../src/postprocessors/program.js';
import {toolpathDisplay} from '../../../src/ui/path-display.js';
import {ncMotionRecords,ncDuration} from '../../helpers/nc-test-parser.mjs';

const model={size:[20,12,5],triangles:[[0,0,-5,20,0,-5,20,12,-5],[0,0,-5,20,12,-5,0,12,-5]]};
const base={operation:'parallel',tool:'ball',diameter:4,flute:20,reach:40,taperAngle:4.18,step:.4,resolution:.5,feed:1800.1234,plunge:300.1234,rpm:15000,safe:8,depth:2,allowance:0,marginX:0,marginY:0,top:0,direction:'x',areaMode:'stock',meshMode:'adaptive',meshTolerance:.02,originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.4567,originAxis:'x+'};
function parity(result){
 const lines=[...gcodeLines(result)],records=ncMotionRecords(lines),plan=motionPlan(result),snapshot=JSON.stringify(result.paths);
 assert.equal(records.moves.length,plan.segments.length,'NC and simulation use the same line and arc intervals');
 for(let i=0;i<records.moves.length;i++){
  const move=records.moves[i],segment=plan.segments[i],end=toWork(segment.b,result.origin);
  assert.ok(Math.hypot(...end.map((v,k)=>v-move[k+1]))<2e-8,'exported endpoints match simulation');
  assert.equal(move[4],segment.feed,'quantized modal feed matches simulation');
  assert.equal(move[0]==='G0',segment.kind==='rapid');
 }
 assert.ok(Math.abs(ncDuration(lines,toWork(plan.start,result.origin))-plan.duration)<1e-7,'actual arc length is used in elapsed time');
 assert.equal(JSON.stringify(result.paths),snapshot,'export/playback preserve the complete finishing passes');
 return {lines,plan};
}
let loops=0,arcLoops=0;
for(const angle of [0,37,45,90,-22.5,450])for(const originAxis of ['x+','x-','y+','y-']){
 const result=generate(model,{...base,parallelAngle:angle,originAxis}),frame=parallelFrame(result.p,result.origin),{lines,plan}=parity(result);
 for(const row of result.paths){const cross=frame.toScan(row[0])[1];for(const point of row)assert.ok(Math.abs(frame.toScan(point)[1]-cross)<.002,'every pass retains its chosen XY scan angle');}
 const valid=[];
 for(let index=1;index<result.paths.length;index++){
  const loop=validatedParallelLoop(result,index,result.origin);if(!loop)continue;
  assert.ok(pathDirectLink(result,index));valid.push(index);loops++;
  if(loop.arcs.length)arcLoops++;
  assert.ok(loop.points.every(point=>point[2]>=-5-1e-9),'flat surface remains protected');
 }
 if(angle===0||angle===90||angle===450){assert.ok(valid.length>0,'flat cardinal fixture must exercise smooth turns');assert.ok(lines.some(line=>/^G[23] /.test(line)),'flat XY loops emit actual G2/G3');assert.ok(lines.includes('G91.1'));}
 assert.equal(plan.segments.filter(segment=>segment.kind==='plunge').length,result.paths.length-result.links.directLinks,'smooth linking does not add approaches to the certified direct connections');
 if(valid.length){
  const index=valid[0],copy=snapshotOperationResult(result);
  assert.deepEqual(copy.pathSmoothLinks,result.pathSmoothLinks);assert.notEqual(copy.pathSmoothLinks,result.pathSmoothLinks);
  const before=JSON.stringify(result.pathSmoothLinks),display=toolpathDisplay(result,1000000);
  assert.ok(display.segments.length>0);assert.equal(JSON.stringify(result.pathSmoothLinks),before);
  const altered=structuredClone(result);altered.paths[index][0][0]+=.05;
  assert.equal(validatedParallelLoop(altered,index,altered.origin),null,'changed endpoints invalidate curve');
  const changedTool=structuredClone(result);changedTool.p.diameter+=.1;
  assert.equal(validatedParallelLoop(changedTool,index,changedTool.origin),null,'changed cutter invalidates curve');
 }
}
assert.ok(loops>0&&arcLoops>0);

// Combined programs retain internal loop geometry and approach each operation
// from their shared safe Z. Independent NC parsing checks plane/modal changes.
const first=generate(model,{...base,parallelAngle:0}),second=generate(model,{...base,parallelAngle:45,safe:12}),program=createProgram([{id:1,name:'Zero',toolNumber:2,result:first},{id:2,name:'Diagonal',toolNumber:2,result:second}]);
const programLines=[...programGcodeLines(program)],programPlan=motionPlan(program),records=ncMotionRecords(programLines);
assert.equal(records.moves.length,programPlan.segments.length);
assert.ok(Math.abs(ncDuration(programLines,toWork(programPlan.start,program.origin))-programPlan.duration)<1e-7);
assert.ok(programPlan.segments.some(s=>s.smoothLoop));
assert.ok([...simulationMotionSegments(program)].length===programPlan.segments.length);
for(const index of [0,1])assert.ok(programPlan.segments.find(s=>s.operationIndex===index).a[2]>11.999);

for(const value of [null,NaN,Infinity,'45',1e9])assert.throws(()=>generate(model,{...base,parallelAngle:value}),/Ângulo/);
console.log('PASS: arbitrary scan angles, G54 orientations, complete original passes, real XY arcs, modal NC/streamed simulation/duration parity, stale loop certificates, shared-safe programs and invalid angles. '+JSON.stringify({loops,arcLoops}));
