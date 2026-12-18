import assert from 'node:assert/strict';
import {fitMach3Arcs,mach3ArcSamples,validatedPathArcs,mach3ArcPlane} from '../../../src/cam/arc-motion.js';
import {resolveOrigin,toWork,fromWork,gcode} from '../../../src/cam/engine.js';
import {motionPlan} from '../../../src/simulation/simulation.js';
import {createProgram,programGcode} from '../../../src/postprocessors/program.js';
import {expandModalNC,ncDuration,ncMotionRecords} from '../../helpers/nc-test-parser.mjs';

const p={operation:'parallel',tool:'ball',diameter:4,flute:30,resolution:.5,feed:1500,plunge:333,rpm:12000,safe:40,depth:4,allowance:0,marginX:0,marginY:0,top:0,direction:'x',originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.4567};
const bases={G17:[0,1,2],G18:[2,0,1],G19:[1,2,0]},examples=[];let totalArcs=0;
for(const plane of Object.keys(bases))for(const axis of ['x+','y+','x-','y-'])for(const clockwise of [false,true]){
 const params={...p,originAxis:axis},origin=resolveOrigin([60,60,30],params),[u,v,w]=bases[plane];
 // Construct in machine coordinates, then rotate into model coordinates. This
 // isolates the plane sign convention from the G54 cardinal orientation.
 const work=Array.from({length:181},(_,i)=>{const a=.2+(clockwise?-1:1)*Math.PI*1.3*i/180,q=[0,0,0];q[u]=12+10*Math.cos(a);q[v]=8+10*Math.sin(a);q[w]=3;return q;});
 work.push(work.at(-1).map((value,i)=>value+[1.1,1.2,1.3][i]));
 const row=work.map(q=>fromWork(q,origin)),before=structuredClone(row),arcs=fitMach3Arcs(row,origin,.1,()=>true,{planes:[plane]});
 assert.deepEqual(row,before,'fitting cannot modify the source curve');assert.ok(arcs.length>=2,plane+' fixture emits arcs');
 assert.ok(arcs.every(a=>(a.plane??'G17')===plane&&a.clockwise===clockwise&&a.sweep<=Math.PI+1e-8&&a.maxDeviation<=.02));
 for(const arc of arcs){
  const samples=[...mach3ArcSamples(arc,origin,.0001)];assert.deepEqual(samples[0],fromWork(arc.startPoint,origin));assert.deepEqual(samples.at(-1),fromWork(arc.endPoint,origin));
  for(const point of samples){const q=toWork(point,origin);assert.ok(Math.abs(q[w]-arc.startPoint[w])<1e-10,'normal axis stays constant');assert.ok(Math.abs(Math.hypot(q[u]-arc.center[0],q[v]-arc.center[1])-arc.radius)<.000002,'samples stay on the fitted machine circle');}
 }
 const result={p:params,origin,modelSize:[60,60,30],paths:[row],pathArcs:[arcs]},nc=gcode(result),plan=motionPlan(result),start=toWork(plan.start,origin);
 const duration=ncDuration(nc.split('\n'),start);assert.ok(Math.abs(duration-plan.duration)<1e-8,'analytic controller arc length matches simulation');
 const decoded=ncMotionRecords(nc.split('\n'));
 assert.equal(decoded.moves.length,plan.segments.length);for(let i=0;i<decoded.moves.length;i++){const move=decoded.moves[i],seg=plan.segments[i],end=toWork(seg.b,origin);assert.equal(move[0],seg.kind==='rapid'?'G0':'G1');assert.equal(move[4],seg.feed);assert.ok(Math.hypot(...end.map((n,k)=>n-move[k+1]))<1e-8,'independent NC interpolation matches 3D preview');}
 const lines=nc.split('\n'),arcLines=lines.filter(line=>/^G[23] /.test(line));assert.equal(arcLines.length,arcs.length);
 for(const line of arcLines){const letters=bases[plane].slice(0,2).map(index=>'IJK'[index]);for(const letter of letters)assert.match(line,new RegExp('\\b'+letter+'-?\\d+\\.\\d{6}(?: |$)'));for(const letter of 'IJK')if(!letters.includes(letter))assert.ok(!new RegExp('\\b'+letter+'-?\\d').test(line),'unselected center word is omitted');}
 assert.ok(lines.indexOf('G91.1')<lines.findIndex(line=>/^G[23] /.test(line)));
 if(plane!=='G17'){assert.ok(lines.indexOf(plane)>0);assert.ok(lines.lastIndexOf('G17')>lines.findLastIndex(line=>/^G[23] /.test(line)),'restore G17 after non-XY arcs');}
 assert.ok(lines[lines.findLastIndex(line=>/^G[23] /.test(line))+1].startsWith('G1 '),'restore linear motion after arcs');
 const wrong={...result,pathArcs:[arcs.map(a=>({...a,plane:'G99'}))]};assert.equal(validatedPathArcs(wrong,0,origin).length,0);assert.ok(!/^G[23] /m.test(gcode(wrong)));
 const moved={...result,origin:{...origin,position:origin.position.map(n=>n+.37)}};assert.equal(validatedPathArcs(moved,0,moved.origin).length,0,'stale G54 invalidates an old arc center');
 if(axis==='x+'&&!clockwise)examples.push(result);totalArcs+=arcs.length;
}

// Known unit quarter circles independently pin down G18's easily confused
// direction. From X+ toward Z+ is G2 when looking from +Y (the ZX normal).
for(const [plane,start,end,command,center] of [
 ['G17',[1,0,0],[0,1,0],'G3','I-1 J0'],
 ['G18',[1,0,0],[0,0,1],'G2','I-1 K0'],
 ['G19',[0,1,0],[0,0,1],'G3','J-1 K0'],
]){
 const lines=[`G90 G91.1 ${plane}`,`G0 X${start[0]} Y${start[1]} Z${start[2]}`,`${command} X${end[0]} Y${end[1]} Z${end[2]} ${center} F60`],expanded=[...expandModalNC(lines)],points=expanded.filter(line=>/^G1 /.test(line)).map(line=>[...line.matchAll(/[XYZ](-?[\d.]+)/g)].map(m=>+m[1]));
 assert.ok(points.length>5);for(const q of points){assert.ok(q.every(n=>n>=-1e-9&&n<=1+1e-9));assert.ok(Math.abs(Math.hypot(...q)-1)<1e-10);}assert.ok(Math.abs(ncDuration(lines)-Math.PI/2)<1e-10);
}
const origin=examples[0].origin,nonplanar=Array.from({length:50},(_,i)=>fromWork([10*Math.cos(i*.02),i*.01,10*Math.sin(i*.02)],origin));
assert.deepEqual(fitMach3Arcs(nonplanar,origin,.1,()=>true,{planes:['G17','G18','G19']}),[],'a helix is never fitted as a planar arc');
assert.equal(mach3ArcPlane('G18').normal,1);assert.equal(mach3ArcPlane('G99'),null);

// Multiple planes in a single operation and then a manual tool change must
// preserve modal plane, IJK mode, safe positioning and exact NC/sim duration.
const combined={...examples[0],paths:examples.map(r=>r.paths[0]),pathArcs:examples.map(r=>r.pathArcs[0])},program=createProgram([{name:'Três planos',toolNumber:1,result:combined},{name:'Outro plano',toolNumber:2,result:examples[1]}]),nc=programGcode(program),sim=motionPlan(program);
assert.deepEqual(nc.split('\n').filter(line=>/^T\d+ M6$/.test(line)),['T2 M6']);assert.ok(Math.abs(ncDuration(nc.split('\n'),toWork(sim.start,origin))-sim.duration)<1e-8);
assert.ok(nc.includes('\nG18\n')&&nc.includes('\nG19\n'));
console.log('PASS: G17/XY, G18/ZX and G19/YZ planar arc fitting, clockwise convention, IJK centers, four G54 orientations, stale metadata fallback, linear/plane restoration, independent NC/simulation agreement and mixed-plane tool changes.',{totalArcs});
