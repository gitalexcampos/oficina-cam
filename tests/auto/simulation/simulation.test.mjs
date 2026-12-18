import assert from 'node:assert/strict';
import {motionPlan,sweptHeight,createStock,removeSweep,Simulation} from '../../../src/simulation/simulation.js';
import {generate,demo} from '../../../src/cam/engine.js';
const p={operation:'parallel',diameter:4,step:1,resolution:.5,feed:800,plunge:120,rpm:12000,safe:10,depth:1,flute:25,allowance:.2,margin:1,top:1,tool:'ball',direction:'x'};
assert.equal(sweptHeight(2,0,[0,0,0],[4,0,0],2,true),0);
assert.equal(sweptHeight(2,2,[0,0,0],[4,0,0],2,true),2);
assert.equal(sweptHeight(2,3,[0,0,0],[4,0,0],2,true),Infinity);
assert.equal(sweptHeight(0,0,[0,0,3],[0,0,-2],2,true),-2);
assert.equal(sweptHeight(2,1,[0,0,-1],[4,0,-3],2,false),-1-(2+Math.sqrt(3))/2);
// Independent dense sampling of a sloped ball-tool sweep.
for(const [x,y] of [[2,.3],[1,1.3],[4,0],[0,-.5]]){let sampled=Infinity;const a=[0,0,2],b=[4,0,-2];for(let i=0;i<=20000;i++){let t=i/20000,d2=(x-4*t)**2+y*y;if(d2<=4)sampled=Math.min(sampled,2-4*t+2-Math.sqrt(4-d2));}const exact=sweptHeight(x,y,a,b,2,true);assert(exact<=sampled+1e-8);assert(Math.abs(exact-sampled)<.002);}
const result={modelSize:[8,4,4],p,paths:[[[0,0,-1],[8,0,-1]],[[8,2,-2],[0,2,-2]]]};
const plan=motionPlan(result);assert.equal(plan.segments[0].kind,'plunge');assert.equal(plan.segments.at(-1).kind,'rapid');assert.equal(plan.segments.at(-1).b[2],p.safe);
assert.deepEqual(plan.segments.map(s=>s.kind),['plunge','cut','rapid','rapid','plunge','cut','rapid']);
assert.equal(plan.segments[0].end,11/120*60);
const rounded=motionPlan({...result,paths:[[[.123456,0,-1],[1.555555,0,-1]]]});assert.equal(rounded.start[0],.123);assert.equal(rounded.segments[1].b[0],1.556);
const whole=new Simulation(result);while(!whole.advance(whole.plan.duration,100000,Infinity)){};assert(whole.stock.removed>0);assert.equal(whole.kind,'done');
const chunks=new Simulation(result);for(let t=.13;t<chunks.plan.duration;t+=.13)chunks.advance(t,100000,Infinity);chunks.advance(chunks.plan.duration,100000,Infinity);
for(let i=0;i<whole.stock.heights.length;i++)assert(Math.abs(whole.stock.heights[i]-chunks.stock.heights[i])<1e-9,'partial sweeps must match complete sweep');
assert(Math.abs(whole.stock.removed-chunks.stock.removed)<1e-6);
chunks.advance(chunks.plan.duration*.2,100000,Infinity);assert(chunks.time<chunks.plan.duration);chunks.advance(chunks.plan.duration,100000,Infinity);assert.deepEqual(chunks.stock.heights,whole.stock.heights);
chunks.reset();assert(chunks.stock.heights.every(h=>h===p.top));assert.equal(chunks.stock.removed,0);
const stock=createStock(result);removeSweep(stock,[0,0,10],[8,0,10],p);assert.equal(stock.removed,0);
removeSweep(stock,[0,0,-100],[8,0,-100],p);assert(stock.heights.every(h=>h>=stock.bottom));
const demoResult=generate(demo(),p),demoSim=new Simulation(demoResult);let count=0;while(!demoSim.advance(demoSim.plan.duration,1000,Infinity)){if(++count>1000)throw Error('Simulation did not finish');}assert(demoSim.stock.removed>0);
console.log('PASS: analytic ball/flat sweeps, rounded export coordinates, rapid/plunge/cut order, movement duration, rewind/reset, frame-independent removal, stock floor and complete demo simulation.');
