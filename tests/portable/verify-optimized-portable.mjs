import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {generate,gcode,toWork,pathDirectLink} from '../../src/cam/engine.js';
import {simulationMotionSegments} from '../../src/simulation/simulation.js';
import {ncMotionRecords,ncDuration} from '../helpers/nc-test-parser.mjs';
import {demoContours2D} from '../../src/cam/2d/contours-2d.js';

// Exercise the actual standalone HTML and its embedded worker, rather than
// rebuilding either one inside this test. Accept a second exported HTML too.
const html=fs.readFileSync(process.argv[2]??new URL('../../portable-output/Oficina-CAM.html',import.meta.url),'utf8');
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
const fixtures=[{operation:'adaptive3d',paths:computed.paths.length,arcs:arcCount,localRetracts:computed.adaptive3d.links.localRetracts,segments:portablePlan.segments.length,duration:portablePlan.duration}];

// Independent capsule/polygon audit for demoContours2D's elliptical annulus.
// Certified direct links may replace every local rapid in this fixture. They
// still need the full cutter, not just the tip, to stay out of both walls.
function verifyAnnulusLink(a,b,radius){
 const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 const distance=(p,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],squared=dx*dx+dy*dy,t=squared?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/squared)):0;return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy);};
 const segmentDistance=(a,b,c,d)=>cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0?0:Math.min(distance(a,c,d),distance(b,c,d),distance(c,a,b),distance(d,a,b));
 const polygon=(rx,ry)=>Array.from({length:128},(_,i)=>[32+rx*Math.cos(i*Math.PI/64),24+ry*Math.sin(i*Math.PI/64)]),outer=polygon(32,24),inner=polygon(14,10);
 for(let i=0;i<outer.length;i++){const c=outer[i],d=outer[(i+1)%outer.length];assert.ok(Math.min(cross(c,d,a),cross(c,d,b))/Math.hypot(d[0]-c[0],d[1]-c[1])>=radius-1e-8,'direct link keeps the complete cutter inside the outer polygon');}
 assert.ok(inner.some((c,i)=>cross(c,inner[(i+1)%inner.length],a)<0),'direct link starts outside the protected inner hole');
 for(let i=0;i<inner.length;i++)assert.ok(segmentDistance(a,b,inner[i],inner[(i+1)%inner.length])>=radius-1e-8,'direct link keeps the complete cutter outside the protected inner hole');
}
function verifyFinishingFixture(name,model,p,plane){
 const expected=generate(model,p);computed=undefined;error=undefined;
 worker.onmessage({data:{model,p}});
 assert.equal(error,undefined,name+': embedded worker calculates');
 assert.deepEqual(computed,expected,name+': worker matches paths, plane/arc metadata and local stock links');
 const arcs=computed.pathArcs.flat();assert.ok(arcs.length>0,name+': actual fitted arcs');
 assert.ok(arcs.every(arc=>(arc.plane??'G17')===plane),name+': requested machine plane is preserved');
 const localRetracts=computed.pathRetractHeights.slice(1).filter(z=>z<p.safe-.001).length;
 assert.ok(localRetracts>0,name+': fixture exercises local retracts');
 assert.equal(computed.pathRetractHeights[0],p.safe,name+': initial clearance remains global');
 const nc=portable.gcode(computed);assert.equal(nc,gcode(expected),name+': byte-identical full NC');
 assert.ok(nc.split('\n').some(line=>/^G[23] /.test(line)),name+': exported circular interpolation');
 if(plane!=='G17')assert.ok(nc.includes('\n'+plane+'\n'),name+': explicit G18/G19 selection');
 const actual=collect(portable.simulationMotionSegments,computed),source=collect(simulationMotionSegments,expected);
 assert.deepEqual(actual,source,name+': every interpolated arc and rapid segment matches modular simulation');
 assert.ok(actual.segments.some(segment=>segment.arc),name+': simulation includes arcs');
 const localRapids=actual.segments.filter(segment=>segment.kind==='rapid'&&Math.hypot(segment.b[0]-segment.a[0],segment.b[1]-segment.a[1])>1e-8&&segment.b[2]<p.safe-.001),direct=actual.segments.filter(segment=>segment.link);
 assert.ok(localRapids.length||direct.length,name+': preview uses a certified local retract or direct cutting-feed link');
 for(const pathIndex of new Set(direct.map(segment=>segment.pathIndex))){
  assert.ok(pathDirectLink(computed,pathIndex),name+': every simulated direct connection has a current endpoint/tool certificate');
  const moves=direct.filter(segment=>segment.pathIndex===pathIndex),certificate=computed.pathDirectLinks[pathIndex];
  assert.ok(moves[0].a.every((value,i)=>Math.abs(value-certificate.from[i])<1e-8));
  assert.ok(moves.at(-1).b.every((value,i)=>Math.abs(value-certificate.to[i])<1e-8));
  for(const segment of moves){
   assert.equal(segment.kind,'cut');assert.equal(segment.feed,p.feed,'direct connections retain the cutting feed');
   if(name==='contours2d'){assert.ok(Math.abs(segment.a[2]-segment.b[2])<1e-9,'planar direct connection has no lift');verifyAnnulusLink(segment.a,segment.b,p.diameter/2+p.allowance);}
  }
 }
 if(direct.length){
  const index=direct[0].pathIndex,stale={...computed,pathDirectLinks:computed.pathDirectLinks.map((link,i)=>i===index?{...link,from:[link.from[0]+1,...link.from.slice(1)]}:link)};
  assert.equal(pathDirectLink(stale,index),false,'changed certificate endpoints cannot authorize a direct connection');
  const fallback=collect(portable.simulationMotionSegments,stale);
  assert.ok(!fallback.segments.some(segment=>segment.pathIndex===index&&segment.link),'portable preview retracts when a direct-link certificate is stale');
  assert.ok(fallback.segments.some(segment=>segment.pathIndex===index&&segment.kind==='rapid'),'stale direct link restores a rapid clearance move');
  assert.equal(portable.gcode(stale),gcode(stale),'stale-link fallback remains identical in the portable and modular post');
 }
 const raw=nc.split('\n'),decoded=ncMotionRecords(raw),safeWork=+toWork([0,0,p.safe],computed.origin)[2].toFixed(3);
 assert.equal(decoded.start[2],safeWork);assert.equal(decoded.moves.at(-1)[0],'G0');assert.equal(decoded.moves.at(-1)[3],safeWork);
 assert.ok(Math.abs(ncDuration(raw)-actual.duration)<1e-7,name+': independently decoded arc length agrees with duration');
 assert.equal(decoded.moves.length,actual.segments.length);
 for(let i=0;i<decoded.moves.length;i++){
  const [mode,x,y,z,feed]=decoded.moves[i],segment=actual.segments[i],work=toWork(segment.b,computed.origin);
  assert.equal(mode,segment.kind==='rapid'?'G0':'G1');assert.equal(feed,segment.feed);
  assert.ok(Math.hypot(work[0]-x,work[1]-y,work[2]-z)<1e-8,name+': independent NC and portable segment endpoints agree');
 }
 fixtures.push({operation:name,plane,paths:computed.paths.length,arcs:arcs.length,localRetracts,localRapidSegments:localRapids.length,directLinkSegments:direct.length,segments:actual.segments.length,duration:actual.duration});
}

verifyFinishingFixture('contours2d',demoContours2D(),{...p,operation:'contours2d',tool:'flat',diameter:4,step:.8,resolution:.25,allowance:0,top:1,areaMode:'silhouette',contourPasses:3,contourHeight:'surface'},'G17');
// A cylindrical crest, extruded in Y, supplies a curved finishing profile.
// Rotating G54 by 90 degrees makes the same physical curve use G19 instead
// of G18, covering both the worker's model geometry and exported coordinates.
const curvedTriangles=[],slices=96,crest=x=>-12+Math.sqrt(Math.max(0,144-(x-12)**2));
for(let i=0;i<slices;i++){
 const x=24*i/slices,next=24*(i+1)/slices;
 curvedTriangles.push([x,0,crest(x),next,0,crest(next),next,8,crest(next)],[x,0,crest(x),next,8,crest(next),x,8,crest(x)]);
}
const curved={size:[24,8,12],triangles:curvedTriangles};
for(const [axis,direction,plane] of [['x+','x','G18'],['y+','y','G19']])verifyFinishingFixture('parallel-'+plane,curved,{...p,operation:'parallel',tool:'ball',diameter:4,step:1,allowance:0,marginX:0,marginY:0,originAxis:axis,direction},plane);
console.log('PASS: adaptive roughing, oval contours and curved G18/G19 finishing portable workers, full NC, streamed simulation, independent duration and local retracts match modular sources; first/final safe Z retained. '+JSON.stringify(fixtures));
