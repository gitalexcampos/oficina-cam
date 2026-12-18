import assert from 'node:assert/strict';
import {fitMach3Arcs,mach3ArcSamples,validatedPathArcs} from '../../../src/cam/arc-motion.js';
import {resolveOrigin,toWork,gcode,pathRetractHeight} from '../../../src/cam/engine.js';
import {motionPlan} from '../../../src/simulation/simulation.js';
import {createProgram,programGcode} from '../../../src/postprocessors/program.js';
import {expandModalNC} from '../../helpers/nc-test-parser.mjs';

// Independent G17/G90/G91.1 decoder: compare exact circular length and modal
// transitions, not the simulator's interpolation or the test expansion helper.
function decode(text,start){
 let point=start.slice(),mode=null,feed=null,ijMode=null,total=0;const moves=[];
 for(const raw of text.split('\n')){
  const line=raw.replace(/\([^)]*\)/g,'');const words=[...line.matchAll(/([A-Z])([-+]?\d+(?:\.\d+)?)/g)],next=point.slice();let ij=[0,0],axes=false;
  for(const [,key,value] of words){const n=+value;if(key==='G'){if([0,1,2,3].includes(n))mode=n;if(n===91.1)ijMode='incremental';if(n===90.1)ijMode='absolute';}else if(key==='F')feed=n;else if('XYZ'.includes(key)){next['XYZ'.indexOf(key)]=n;axes=true;}else if('IJ'.includes(key))ij['IJ'.indexOf(key)]=n;}
  if(!axes)continue;let length=Math.hypot(...next.map((v,i)=>v-point[i]));
  if(mode===2||mode===3){assert.equal(ijMode,'incremental');const center=[point[0]+ij[0],point[1]+ij[1]],radius=Math.hypot(...ij),endRadius=Math.hypot(next[0]-center[0],next[1]-center[1]);assert.ok(Math.abs(radius-endRadius)<.000002);const a=Math.atan2(point[1]-center[1],point[0]-center[0]),b=Math.atan2(next[1]-center[1],next[0]-center[0]);let sweep=(mode===2?-1:1)*(b-a);while(sweep<=0)sweep+=2*Math.PI;assert.ok(sweep<=Math.PI+1e-8);assert.equal(next[2],point[2]);length=radius*sweep;}
  if(length>1e-9){const usedFeed=mode===0?3000:feed;assert.ok(usedFeed>0);total+=length/usedFeed*60;moves.push({from:point,to:next,mode,feed:usedFeed,length});}point=next;
 }
 return {moves,total,point};
}
function circle(center,r,start,end,count,z){return Array.from({length:count+1},(_,i)=>{const a=start+(end-start)*i/count;return [center[0]+r*Math.cos(a),center[1]+r*Math.sin(a),z];});}
function segmentDistance(p,a,b){const v=b.map((n,i)=>n-a[i]),q=v.reduce((s,n)=>s+n*n,0),t=q?Math.max(0,Math.min(1,v.reduce((s,n,i)=>s+n*(p[i]-a[i]),0)/q)):0;return Math.hypot(...p.map((n,i)=>n-a[i]-t*v[i]));}
const base={operation:'adaptive3d',tool:'flat',diameter:4,flute:20,resolution:.5,feed:1500,plunge:333,rpm:12000,safe:12,depth:4,allowance:0,marginX:0,marginY:0,top:0,direction:'x',originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.4567};
let testedArcs=0;
for(const axis of ['x+','y+','x-','y-'])for(const clockwise of [false,true]){
 const p={...base,originAxis:axis},origin=resolveOrigin([60,60,12],p),row=circle([25,24],12,.2,.2+(clockwise?-1:1)*Math.PI*1.5,240,-3);
 row.push([row.at(-1)[0]+3,row.at(-1)[1],-3]);const original=structuredClone(row),arcs=fitMach3Arcs(row,origin,.1,()=>true);
 assert.ok(arcs.length>=2);assert.deepEqual(row,original);assert.ok(arcs.every(a=>a.clockwise===clockwise&&a.maxDeviation<=.02&&a.sweep<=Math.PI+1e-8));
 const result={p,origin,modelSize:[60,60,12],paths:[row],pathArcs:[arcs],pathEntryHeights:[-2.5]},nc=gcode(result),plan=motionPlan(result),machineStart=toWork(plan.start,origin),decoded=decode(nc,machineStart);
 assert.match(nc,/\nG91\.1\n/);assert.ok(decoded.moves.some(m=>m.mode===2||m.mode===3));assert.ok(Math.abs(decoded.total-plan.duration)<1e-8,'simulation uses true circular length');
 const lastArc=decoded.moves.findLastIndex(m=>m.mode===2||m.mode===3);assert.equal(decoded.moves[lastArc+1].mode,1,'G1 must be restored after the final arc');assert.equal(decoded.moves[lastArc+1].feed,p.feed);
 const expanded=[...expandModalNC(nc.split('\n'))];assert.ok(expanded.some(line=>/^G1 X.*\.\d{12} Y/.test(line)),'independent test decoder includes curved intermediate points');
 for(const arc of arcs){const samples=[...mach3ArcSamples(arc,origin)];assert.ok(samples.length>2);const chords=row.slice(arc.start,arc.end+1).map(p=>toWork(p,origin).map(v=>Number(v.toFixed(3))));for(const point of samples.slice(1,-1)){const work=toWork(point,origin);assert.ok(Math.abs(Math.hypot(work[0]-arc.center[0],work[1]-arc.center[1])-arc.radius)<1e-9);let gap=Infinity;for(let i=1;i<chords.length;i++)gap=Math.min(gap,segmentDistance(work,chords[i-1],chords[i]));assert.ok(gap<=arc.tolerance+1e-9,'arc never drifts beyond allowed distance from original NC chords');}for(let i=1;i<chords.length;i++)for(const t of [0,.17,.5,.83,1]){const p=chords[i-1].map((n,k)=>n+t*(chords[i][k]-n));assert.ok(Math.abs(Math.hypot(p[0]-arc.center[0],p[1]-arc.center[1])-arc.radius)<=arc.tolerance+1e-9,'original chord stays within the arc error budget');}}
 const broken={...result,pathArcs:[arcs.map(a=>({...a,center:[a.center[0]+1,a.center[1]]}))]};assert.equal(validatedPathArcs(broken,0,origin).length,0);assert.ok(!/^G[23] /m.test(gcode(broken)),'stale/invalid arc certificates fall back to original G1');testedArcs+=arcs.length;
}
const origin=resolveOrigin([60,60,12],base),round=circle([20,20],10,0,Math.PI,90,-2);
assert.deepEqual(fitMach3Arcs(round,origin,.1,()=>false),[],'geometry callback may reject a fit');
assert.deepEqual(fitMach3Arcs(round.map((p,i)=>[p[0],p[1],p[2]-i*.01]),origin,.1,()=>true),[],'helices remain G1 until separately certified');
assert.deepEqual(fitMach3Arcs(Array.from({length:30},(_,i)=>[i,0,-2]),origin,.1,()=>true),[],'straight lines are not disguised as huge arcs');
const elbow=[[0,0,-2],[1,0,-2],[2,0,-2],[3,0,-2],[3,1,-2],[3,2,-2],[3,3,-2]];assert.deepEqual(fitMach3Arcs(elbow,origin,.1,()=>true),[],'sharp corners cannot be replaced by a tolerance-breaking fillet');
const reverse=[...round,...round.slice(0,-1).reverse()];for(const a of fitMach3Arcs(reverse,origin,.1,()=>true))assert.ok(!(a.start<90&&a.end>90),'a reversal splits arcs');
const paths=[[[5,5,-2],[6,5,-2]],[[9,5,-2],[10,5,-2]]],local={p:base,origin,modelSize:[60,60,12],paths,pathEntryHeights:[-1.5,-1.5],pathRetractHeights:[12,0]};
assert.equal(pathRetractHeight(local,1),0);assert.equal(pathRetractHeight({...local,pathRetractHeights:[12,-2]},1),12);assert.equal(pathRetractHeight({...local,pathRetractHeights:[12,Infinity]},1),12);
const localPlan=motionPlan(local),localDecoded=decode(gcode(local),toWork(localPlan.start,origin));assert.ok(Math.abs(localPlan.duration-localDecoded.total)<1e-9);assert.ok(localDecoded.moves.some(m=>m.mode===0&&Math.abs(m.to[2]+origin.position[2])<.001));
const circular={...local,paths:[round],pathArcs:[fitMach3Arcs(round,origin,.1,()=>true)],pathEntryHeights:[-1.5],pathRetractHeights:[12]},program=createProgram([{name:'Arcos',toolNumber:1,result:circular},{name:'Linhas',toolNumber:2,result:local}]),programPlan=motionPlan(program),programText=programGcode(program);
assert.deepEqual(programText.split('\n').filter(line=>/^T\d+ M6$/.test(line)),['T2 M6']);assert.ok(Math.abs(decode(programText,toWork(programPlan.start,origin)).total-programPlan.duration)<1e-8);
console.log('PASS: certified planar Mach3 arcs, bidirectional deviation bound, CW/CCW and four G54 orientations, I/J mode and precision, exact arc duration, geometric fallback, G1 restoration and local retract parity.',{testedArcs});
