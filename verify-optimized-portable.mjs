import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {generate,gcode,toWork} from './dist/engine.js';
import {simulationMotionSegments} from './dist/simulation.js';
import {ncMotionRecords,ncDuration} from './nc-test-parser.mjs';

// Exercise the actual standalone HTML and its embedded worker, rather than
// rebuilding either one inside this test. Accept a second exported HTML too.
const html=fs.readFileSync(process.argv[2]??'site/index.html','utf8');
const script=html.match(/<script>([\s\S]*)<\/script>/)?.[1];
assert.ok(script,'portable app script exists');
new vm.Script(script,{filename:'portable-optimized-app.js'});
const marker='const workerURL=URL.createObjectURL(new Blob([';
const start=script.indexOf(marker),workerStart=start+marker.length;
const workerEnd=script.indexOf('],{type:"text/javascript"}));',workerStart);
assert.ok(start>0&&workerEnd>workerStart,'embedded calculation worker exists');
const portable=new Function(script.slice(0,start)+'return {gcode,simulationMotionSegments};')();
let computed,error;
const worker={postMessage(message){if(message.error)error=message.error;if(message.result)computed=message.result;}};
new Function('self',JSON.parse(script.slice(workerStart,workerEnd)))(worker);

// The raised island produces rounded contours and an obstructed XY corridor:
// local transfers are possible, but they must clear the island's untouched top.
const model={size:[20,20,8],triangles:[
 [0,0,-8,20,0,-8,20,20,-8],[0,0,-8,20,20,-8,0,20,-8],
 [8,8,0,12,8,0,12,12,0],[8,8,0,12,12,0,8,12,0],
 [8,8,-8,8,8,0,12,8,0],[8,8,-8,12,8,0,12,8,-8],
 [12,8,-8,12,8,0,12,12,0],[12,8,-8,12,12,0,12,12,-8],
 [12,12,-8,12,12,0,8,12,0],[12,12,-8,8,12,0,8,12,-8],
 [8,12,-8,8,12,0,8,8,0],[8,12,-8,8,8,0,8,8,-8],
]};
const p={operation:'adaptive3d',tool:'flat',diameter:4,flute:20,step:1,resolution:.5,
 feed:1000,plunge:333,rpm:12000,safe:10,depth:4,allowance:.2,marginX:3,marginY:3,
 top:0,direction:'x',areaMode:'stock',adaptiveLoad:1.6,adaptiveFineStep:1,
 adaptiveHelixDiameter:3,adaptiveRampAngle:2,meshMode:'adaptive',meshTolerance:.1,
 originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.4567,originAxis:'y-'};
const expected=generate(model,p);
worker.onmessage({data:{model,p}});
assert.equal(error,undefined,'portable worker calculates the optimized operation');
assert.ok(computed,'portable worker returns a result');
assert.deepEqual(computed,expected,'embedded worker retains every path, arc, entry and certified retract');
const arcCount=computed.pathArcs.reduce((n,row)=>n+row.length,0);
assert.ok(arcCount>0,'fixture must exercise actual fitted G2/G3 arcs');
assert.ok(computed.adaptive3d.links.localRetracts>0,'fixture must exercise local retract metadata');
assert.equal(computed.pathRetractHeights[0],p.safe,'first approach retains setup clearance');
assert.ok(computed.pathRetractHeights.slice(1).some(z=>z>=p.top+.5&&z<p.safe),
 'island permits shortened transfers above the original stock top');

const sourceNC=gcode(expected),portableNC=portable.gcode(computed);
assert.equal(portableNC,sourceNC,'portable post exports byte-identical modular NC');
assert.match(portableNC,/\bG[23]\s[^\n]*\bI[-\d.]+\s+J[-\d.]+/,'NC contains explicit circular interpolation');
function collect(factory,result){
 const cursor=factory(result),segments=[];let item=cursor.next();
 while(!item.done){segments.push(item.value);item=cursor.next();}
 return {...item.value,segments};
}
const sourcePlan=collect(simulationMotionSegments,expected);
const portablePlan=collect(portable.simulationMotionSegments,computed);
assert.deepEqual(portablePlan,sourcePlan,'streamed portable simulation matches modular segments and analytic duration');
assert.ok(portablePlan.segments.some(s=>s.arc),'simulation follows fitted arcs');
assert.ok(portablePlan.segments.some(s=>s.kind==='rapid'&&Math.hypot(s.b[0]-s.a[0],s.b[1]-s.a[1])>1e-6&&s.b[2]<p.safe-.001),
 'simulation uses lower clearance for actual XY transfers');
const ncLines=portableNC.split('\n'),decoded=ncMotionRecords(ncLines);
const safeWork=+toWork([0,0,p.safe],computed.origin)[2].toFixed(3);
assert.equal(decoded.start[2],safeWork,'NC starts at the configured safe Z');
assert.equal(decoded.moves.at(-1)[0],'G0','NC ends with a rapid retract');
assert.equal(decoded.moves.at(-1)[3],safeWork,'NC ends at the configured safe Z');
assert.equal(+toWork(portablePlan.start,computed.origin)[2].toFixed(3),safeWork,'simulation starts at safe Z');
const finalSegment=portablePlan.segments.at(-1);
assert.equal(finalSegment.kind,'rapid');
assert.equal(+toWork(finalSegment.b,computed.origin)[2].toFixed(3),safeWork,'simulation ends at safe Z');
assert.ok(Math.abs(ncDuration(ncLines)-portablePlan.duration)<1e-7,
 'independent NC arc-length timing equals portable simulation duration');
console.log('PASS: optimized portable worker, full NC, arc simulation and duration match modular sources; first/final safe Z retained. '+
 JSON.stringify({paths:computed.paths.length,arcs:arcCount,localRetracts:computed.adaptive3d.links.localRetracts,segments:portablePlan.segments.length,duration:portablePlan.duration}));
