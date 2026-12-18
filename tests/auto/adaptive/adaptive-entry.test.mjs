import assert from 'node:assert/strict';
import {expandModalNC} from '../../helpers/nc-test-parser.mjs';
import {gcodeLines,pathEntryHeight,pathContinues,resolveOrigin,toWork} from '../../../src/cam/engine.js';
import {motionPlan,Simulation} from '../../../src/simulation/simulation.js';
import {createProgram,programGcodeLines} from '../../../src/postprocessors/program.js';

const p={operation:'adaptive3d',tool:'flat',diameter:4,flute:20,resolution:.5,feed:1000,plunge:333,rpm:12000,safe:10,depth:5,allowance:0,marginX:0,marginY:0,top:0,direction:'x',originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.4567,originAxis:'y+'};
const result={p,modelSize:[20,20,10],origin:resolveOrigin([20,20,10],p),paths:[[[2,2,0],[2,2,-4]],[[2,2,-4],[6,2,-4]],[[6,5,-4],[10,5,-4]]],pathFeeds:[333,1000,1000],pathEntryHeights:[.5,-3.5,-3.5],pathContinuations:[false,true,false]};
assert.equal(pathEntryHeight(result,0),.5);assert.equal(pathContinues(result,1),true);assert.equal(pathContinues(result,2),false);
function agreement(r){
 const plan=motionPlan(r),segments=plan.segments,position=toWork(plan.start,r.origin).map(n=>+n.toFixed(3)),commands=[];
 let feed=0;
 for(const line of expandModalNC(r.operations?programGcodeLines(r):gcodeLines(r))){
  if(!/^G[01] /.test(line))continue;
  const next=position.slice();for(const [,axis,value] of line.matchAll(/\b([XYZF])(-?\d+(?:\.\d+)?)/g)){if(axis==='F')feed=+value;else next['XYZ'.indexOf(axis)]=+value;}
  if(Math.hypot(...next.map((v,i)=>v-position[i]))>1e-9)commands.push({point:next,kind:line.startsWith('G0 ')?'rapid':'cut',feed:line.startsWith('G0 ')?3000:feed});
  position.splice(0,3,...next);
 }
 assert.equal(commands.length,segments.length);
 commands.forEach((command,i)=>{const s=segments[i],q=toWork(s.b,r.origin);q.forEach((v,k)=>assert.ok(Math.abs(v-command.point[k])<1e-8));assert.equal(s.kind==='rapid'?'rapid':'cut',command.kind);assert.equal(s.feed,command.feed);});
 return plan;
}
const plan=agreement(result),nextCut=plan.segments.find(s=>s.pathIndex===1);
assert.equal(nextCut.kind,'cut');assert.equal(nextCut.feed,1000);assert.equal(nextCut.a[2],plan.segments.findLast(s=>s.pathIndex===0).b[2]);
const approaches=plan.segments.filter(s=>s.kind==='rapid'&&s.b[2]<s.a[2]);
assert.equal(approaches.length,2);assert.ok(Math.abs(approaches[1].b[2]+3.5)<.001);
const fallback={...result,pathEntryHeights:[-1,Infinity,11],pathContinuations:[true,false,true]};
assert.equal(pathEntryHeight(fallback,0),p.safe);assert.equal(pathEntryHeight(fallback,1),p.safe);assert.equal(pathEntryHeight(fallback,2),p.safe);
assert.equal(pathContinues(fallback,0),false);assert.equal(pathContinues(fallback,2),false,'different endpoints cannot omit a retract even with a stale flag');
const oldPlan=agreement(fallback);assert.ok(oldPlan.duration>plan.duration);
const zero={...p,originX:0,originY:0,originZValue:0,originAxis:'x+'},roundingEdge={...result,p:zero,origin:resolveOrigin(result.modelSize,zero),paths:[[[0,0,0],[1.000499999,2,-4]],[[1.000500001,2,-4],[3,2,-4]]],pathContinuations:[false,true],pathEntryHeights:[.5,-3.5]};
assert.equal(pathContinues(roundingEdge,1),false,'near-equal source coordinates may straddle a G54 rounding boundary');
assert.equal(pathEntryHeight(roundingEdge,1),p.safe,'a rejected continuation must not retain its unproven short approach');agreement(roundingEdge);
const program=createProgram([{result,toolNumber:1},{result:{...result,p:{...p,safe:12}},toolNumber:2}]);agreement(program);
const sim=new Simulation(program);while(!sim.advance(sim.plan.duration,10000,Infinity)){}
const final=sim.stock.heights.slice();sim.reset();while(!sim.advance(sim.plan.duration,3,Infinity)){}
assert.deepEqual(sim.stock.heights,final);assert.equal(sim.operationIndex,1);
console.log('PASS: certified rapid Z approaches, exact endpoint continuations, feed changes, G54, conservative fallback, combined NC/simulation and rewind agreement.');
