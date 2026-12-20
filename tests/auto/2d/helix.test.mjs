import assert from 'node:assert/strict';
import {appendHelix} from '../../../src/cam/helix.js';
import {mach3ArcSamples,validatedPathArcs} from '../../../src/cam/arc-motion.js';

const origin={position:[1.202,4.201,3],axes:[[0,1,0],[-1,0,0],[0,0,1]]};
const base={center:[10,20],radius:4,startAngle:.17,sweep:16*Math.PI,
 clockwise:true,zStart:4,zEnd:-6,tolerance:.01,origin};
function make(fields={}){
 const spec={...base,...fields},row=[],arcs=[];
 appendHelix(row,arcs,spec);
 return {spec,row,arcs,result:{p:{operation:'thread'},paths:[row],pathArcs:[arcs]}};
}
function expected(spec,t){
 const angle=spec.startAngle+(spec.clockwise?-1:1)*t*spec.sweep;
 return [spec.center[0]+spec.radius*Math.cos(angle),spec.center[1]+spec.radius*Math.sin(angle),spec.zStart+t*(spec.zEnd-spec.zStart)];
}
function error(a,b){return Math.hypot(...a.map((v,k)=>v-b[k]));}
for(const clockwise of [false,true]){
 for(const [zStart,zEnd] of [[4,-6],[-6,4],[4,4]]){
  const {spec,result,row,arcs}=make({clockwise,zStart,zEnd});
  const commands=validatedPathArcs(result,0,origin);
  assert.equal(commands.length,16);
  assert.equal(arcs.length,commands.length);
  for(const [index,arc] of commands.entries()){
   assert.equal(arc.plane,'G17');
   assert.equal(arc.clockwise,clockwise);
   assert.ok(Math.abs(arc.sweep-Math.PI)<1e-10);
   assert.equal(arc.endPoint[2],zStart+(index+1)*(zEnd-zStart)/16-origin.position[2]);
   const sampled=[...mach3ArcSamples(arc,origin)];
   for(const [j,pt] of sampled.entries()){
    const time=(index+j/(sampled.length-1))/16;
    assert.ok(error(pt,expected(spec,time))<=arc.maxDeviation+1e-9);
    assert.ok(Math.abs(pt[2]-expected(spec,time)[2])<1e-9);
   }
  }
  assert.ok(error(row.at(-1),expected(spec,1))<1e-9);
 }
}
// Check linear fallback across rounded chords, including the short final
// fraction of a turn at an arbitrary starting phase and the tightest budget.
for(const tolerance of [.001,.01]){
 const {row,arcs,spec,result}=make({sweep:3.881*Math.PI,tolerance,startAngle:2*Math.PI/3,center:[10.30347,20.78955]});
 const quantized=row.map(point=>point.map(n=>Number(n.toFixed(3))));
 const commands=validatedPathArcs(result,0,origin);
 assert.equal(arcs.length,4);
 let previousSweep=0;
 for(const block of arcs){
  const n=block.end-block.start;
  for(let i=0;i<n;i++){
   const a=quantized[block.start+i],b=quantized[block.start+i+1];
   for(const u of [0,.5,1]){
    const target=expected(spec,(previousSweep+block.sweep*(i+u)/n)/spec.sweep);
    assert.ok(error(target,a.map((x,k)=>x+(b[k]-x)*u))<=Math.min(.003,tolerance));
   }
  }
  const command=commands.find(a=>a.start===block.start);
  if(command){
   const points=[...mach3ArcSamples(command,origin)];
   for(const [i,point] of points.entries()){
    const t=(previousSweep+block.sweep*i/(points.length-1))/spec.sweep;
    assert.ok(error(point,expected(spec,t))<=command.maxDeviation+1e-9);
   }
  }
  previousSweep+=block.sweep;
 }
}
for(const fields of [{radius:0},{radius:NaN},{sweep:0},{sweep:1e10},{zEnd:Infinity},{clockwise:1},{center:[1]},{tolerance:.0009}]){
 assert.throws(()=>make(fields),/Hélice inválida/);
}
assert.throws(()=>appendHelix([[0,0,0]],[],base),/Hélice inválida/);
assert.throws(()=>validatedPathArcs(make().result,0,{...origin,axes:[[0,1,0],[1,0,0],[0,0,1]]}),/helicoidal alterado/);
for(const mutate of [
 ({row})=>row[1][2]+=.05,
 ({arcs})=>arcs[0].center[0]++,
 ({arcs})=>arcs[0].end++,
 ({arcs})=>arcs[0].clockwise=false,
 ({arcs})=>arcs.length=0
]){
 const fixture=make();
 mutate(fixture);
 assert.throws(()=>validatedPathArcs(fixture.result,0,origin),/helicoidal alterado/);
}
const mixed=make();
mixed.result.pathSegmentFeeds=[mixed.row.map((_,i)=>i===3?500:600)];
const reduced=validatedPathArcs(mixed.result,0,origin);
assert.equal(reduced.length,15);
assert.equal(reduced[0].start,mixed.arcs[1].start);
