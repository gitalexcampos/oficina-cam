import assert from 'node:assert/strict';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';
import {generate,gcode,resolveOrigin,toWork,fromWork} from '../../../src/cam/engine.js';
import {motionPlan,simulationMotionSegments,Simulation} from '../../../src/simulation/simulation.js';
import {createProgram,programGcode,snapshotOperationResult} from '../../../src/postprocessors/program.js';
import {PATH_COLORS,motionDisplayParts,toolpathDisplay} from '../../../src/ui/path-display.js';

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
const xyz=(a,b)=>a.forEach((v,i)=>close(v,b[i]));
const kinds=parts=>parts.map(part=>part.kind);
const segment=(a,b,kind='cut',extra={})=>({a,b,kind,pathIndex:0,pointIndex:1,feed:333,start:0,end:1,...extra});
const base={operation:'parallel',tool:'flat',diameter:2,flute:6,step:1,resolution:.5,feed:333,plunge:333,rpm:12000,safe:10,depth:2,allowance:0,marginX:0,marginY:0,top:0,direction:'x',areaMode:'stock'};
const simple={p:base,modelSize:[10,10,5],origin:resolveOrigin([10,10,5],base),paths:[[[2,2,0],[3,2,-1],[4,2,-1]]],pathRampEnds:[1]};
assert.deepEqual(PATH_COLORS,{entry:'#ff5656',cut:'#35d66f',travel:'#f5d64b'});

// Split original movements at the stock envelope, rather than recoloring a
// complete facing stripe just because both endpoints are outside the stock.
const crossing=segment([-4,5,-1],[14,5,-1]);
const crossingParts=motionDisplayParts(crossing,simple);
assert.deepEqual(kinds(crossingParts),['travel','entry','travel']);
xyz(crossingParts[0].b,[-1,5,-1]);xyz(crossingParts[1].b,[11,5,-1]);
const ordinary={...simple,pathRampEnds:[0]};
assert.deepEqual(kinds(motionDisplayParts(crossing,ordinary)),['travel','cut','travel']);
assert.deepEqual(kinds(motionDisplayParts(segment([5,5,2],[5,5,-2],'plunge'),ordinary)),['travel','entry']);
assert.deepEqual(kinds(motionDisplayParts(segment([-4,-4,-1],[-3,-3,-1]),ordinary)),['travel']);
assert.deepEqual(kinds(motionDisplayParts(segment([1,1,4],[8,8,4]),ordinary)),['travel']);
assert.deepEqual(kinds(motionDisplayParts(segment([1,1,-1],[8,8,-1],'rapid'),simple)),['travel']);
assert.deepEqual(kinds(motionDisplayParts(segment([2,2,0],[3,2,-1]),simple)),['entry'],'explicit straight ramp is red');
assert.deepEqual(kinds(motionDisplayParts(segment([2,2,0],[3,2,-1]),ordinary)),['cut'],'ordinary descending parallel finish stays green');
assert.deepEqual(kinds(motionDisplayParts(segment([3,2,-1],[4,2,-1],'cut',{pointIndex:2}),simple)),['cut'],'horizontal bottom after ramp stays green');

function roundPocket(){
 const center=[40,40],radius=30,n=128,triangles=[];
 const point=(radius,i,z)=>[center[0]+radius*Math.cos(i*2*Math.PI/n),center[1]+radius*Math.sin(i*2*Math.PI/n),z];
 const quad=(a,b,c,d)=>triangles.push([...a,...b,...c],[...a,...c,...d]);
 for(let i=0;i<n;i++)triangles.push([40,40,-20,...point(radius,i,-20),...point(radius,i+1,-20)]);
 for(let i=0;i<n;i++){quad(point(radius,i,0),point(40,i,0),point(40,i+1,0),point(radius,i+1,0));quad(point(radius,i,-20),point(radius,i,0),point(radius,i+1,0),point(radius,i+1,-20));}
 return {model:{size:[80,80,20],triangles},faces:Array.from({length:n},(_,i)=>i)};
}
const fixture=roundPocket(),p={operation:'adaptive3d',tool:'flat',diameter:4,flute:60,step:1,resolution:.5,feed:333,plunge:333,rpm:12000,safe:10,depth:10,allowance:.2,marginX:0,marginY:0,top:0,direction:'x',areaMode:'faces',areaFaces:fixture.faces,adaptiveLoad:1.6,adaptiveFineStep:0,adaptiveHelixDiameter:3,adaptiveRampAngle:2};
const result=generate(fixture.model,p),sourceBefore=structuredClone(result),nc=gcode(result),plan=motionPlan(result);
// Decode the current NC independently: new arc/link planning intentionally
// changes the old path snapshot, but colors must still follow that exact NC.
// Equal feed/plunge ensures the classification cannot infer entries from F.
const decoded=ncMotionRecords(nc.split('\n'));
assert.equal(decoded.moves.length,plan.segments.length);
for(let i=0;i<decoded.moves.length;i++){
 const [mode,x,y,z,feed]=decoded.moves[i],segment=plan.segments[i];
 xyz([x,y,z],toWork(segment.b,result.origin));
 assert.equal(mode,segment.kind==='rapid'?'G0':'G1');assert.equal(feed,segment.feed);
}
assert.equal(result.adaptive3d.mainLayers,2);assert.ok(plan.duration>0);
assert.equal(result.pathRampEnds.length,result.paths.length);
assert.ok(result.pathRampEnds.some(last=>last>0));
assert.ok(result.pathRampEnds.every((last,i)=>last>=0&&last<result.paths[i].length));
let entrySegments=0,bottomSegments=0;
for(const move of plan.segments){
 const parts=motionDisplayParts(move,result);
 if(move.kind==='rapid'){assert.ok(parts.every(part=>part.kind==='travel'));continue;}
 if(move.kind!=='cut')continue;
 if(move.pointIndex<=result.pathRampEnds[move.pathIndex]){assert.ok(parts.some(part=>part.kind==='entry'));entrySegments++;}
 else {assert.ok(parts.some(part=>part.kind==='cut'));assert.ok(parts.every(part=>part.kind!=='entry'));bottomSegments++;}
}
assert.ok(entrySegments>50&&bottomSegments>50);
const noMetadata={...result};delete noMetadata.pathRampEnds;
assert.equal(gcode(noMetadata),nc);assert.deepEqual(motionPlan(noMetadata),plan,'visual metadata does not change motion generation');
const simulation=new Simulation(result),legacySimulation=new Simulation(noMetadata);
while(!simulation.advance(simulation.plan.duration,100000,Infinity)){}
while(!legacySimulation.advance(legacySimulation.plan.duration,100000,Infinity)){}
assert.deepEqual(simulation.stock.heights,legacySimulation.stock.heights);close(simulation.stock.removed,legacySimulation.stock.removed);
const snapshot=snapshotOperationResult(result);assert.deepEqual(snapshot.pathRampEnds,result.pathRampEnds);snapshot.pathRampEnds[0]=0;assert.notDeepEqual(snapshot.pathRampEnds,result.pathRampEnds);

const g54p={...base,originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.4567,originAxis:'y+'},g54={...simple,p:g54p,origin:resolveOrigin(simple.modelSize,g54p),paths:[[[2,2,0],[3,2,-1],[4,2,-1]],[[4,2,-1],[7,2,-2]]],pathRampEnds:[1,0],pathContinuations:[false,true]};
const g54plan=motionPlan(g54),continued=g54plan.segments.filter(move=>move.pathIndex===1&&move.kind!=='rapid');
assert.equal(continued.length,1);assert.equal(continued[0].kind,'cut');
assert.ok(!g54plan.segments.some(move=>move.pathIndex===1&&move.kind==='plunge'));
for(const move of g54plan.segments)for(const point of [move.a,move.b])xyz(point,fromWork(toWork(point,g54.origin).map(v=>+v.toFixed(3)),g54.origin));
const program=createProgram([{result:g54,toolNumber:1,name:'Entrada'},{result:{...g54,pathRampEnds:[0,0]},toolNumber:1,name:'Acabamento'}]),programBefore=programGcode(program),programMoves=[...simulationMotionSegments(program)];
assert.ok(programMoves.some(move=>move.operationIndex===1));
assert.ok(programMoves.filter(move=>move.operationIndex===0&&move.kind==='cut'&&move.localPathIndex===0&&move.pointIndex===1).every(move=>motionDisplayParts(move,program).some(part=>part.kind==='entry')));
assert.ok(programMoves.filter(move=>move.operationIndex===1&&move.kind==='cut').every(move=>motionDisplayParts(move,program).every(part=>part.kind!=='entry')),'second operation must use its own entry metadata');

const allMoves=[...simulationMotionSegments(result)],allParts=allMoves.flatMap(move=>motionDisplayParts(move,result)),full=toolpathDisplay(result,1000000);
assert.equal(full.simplified,false);assert.equal(full.count,allParts.length);assert.deepEqual(full.segments,allParts,'static and simulation use exactly the same classified moves');
const sampled=toolpathDisplay(result,120),key=part=>JSON.stringify([part.a,part.b,part.kind]),sourceParts=new Set(allParts.map(key));
assert.equal(sampled.simplified,true);assert.ok(sampled.segments.length<=120);assert.equal(sampled.count,allParts.length);
assert.ok(sampled.segments.every(part=>sourceParts.has(key(part))),'sampling cannot invent chords across omitted curves');
for(const kind of ['entry','cut','travel'])assert.ok(sampled.segments.some(part=>part.kind===kind),'sampling should preserve '+kind);
const programParts=toolpathDisplay(program,10000);assert.ok(programParts.segments.length);assert.equal(programGcode(program),programBefore);
assert.deepEqual(result,sourceBefore,'classification and sampling cannot mutate the machining result');
console.log('PASS: red explicit helix/ramp entries, green cutting and descending finish, yellow rapid/exterior moves, stock-boundary splitting, combined/G54 consistency, unchanged NC/time/removal and bounded sampling without invented chords. '+JSON.stringify({entrySegments,bottomSegments,parts:full.count,sampled:sampled.segments.length}));
