// Reproducible public synthetic examples, never a physical machine validation.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {generate,gcodeLines,resolveOrigin} from '../src/cam/engine.js';
import {motionPlan,simulationTimingSummary} from '../src/simulation/simulation.js';
import {defaultMachineProfile} from '../src/machines/machine-profile.js';

const machine=defaultMachineProfile();
const p={operation:'parallel',tool:'ball',diameter:2,flute:12,reach:40,taperAngle:4.18,step:.25,resolution:.3,feed:1800,plunge:300,rpm:18000,safe:3,depth:2,allowance:0,marginX:0,marginY:0,top:0,bottomMargin:0,direction:'x',parallelAngle:0,areaMode:'stock',meshMode:'adaptive',meshTolerance:.02,originRef:'custom',originX:0,originY:0,originZ:'custom',originZValue:0,originAxis:'x+'};
const makeResult=(row,changes={})=>{const params={...p,...changes};return {p:params,paths:[row],modelSize:[100,10,3],origin:resolveOrigin([100,10,3],params)};};
const straight=makeResult([[0,0,0],[100,0,0]],{feed:3000,safe:0});
const dense=makeResult(Array.from({length:10001},(_,i)=>[i*.01,0,0]),{feed:3000,safe:0});
const reversals=makeResult(Array.from({length:201},(_,i)=>[i%2,0,0]),{feed:3000,safe:0});
const model={size:[12,8,3],triangles:[]},point=(i,j)=>[i*.5,j*.5,-2.5+.9*Math.exp(-((i*.5-6)**2+(j*.5-4)**2)/8)+.2*Math.sin(i*.8)*Math.sin(j*.7)];
for(let j=0;j<16;j++)for(let i=0;i<24;i++){const a=point(i,j),b=point(i+1,j),c=point(i+1,j+1),d=point(i,j+1);model.triangles.push([...a,...b,...c],[...a,...c,...d]);}
const relief=generate(model,p);
function measure(result){
 const nc=[...gcodeLines(result)].join('\n'),before=motionPlan(result),planned=motionPlan(result,machine),after=[...gcodeLines(result)].join('\n');
 assert.equal(after,nc,'Timing must not change exported code');
 const geometry=plan=>plan.segments.filter(s=>s.kind!=='dwell').map(s=>[s.a,s.b,s.kind,s.feed]);
 assert.deepEqual(geometry(planned),geometry(before),'Timing must not change the swept motion geometry');
 const cutting=plan=>plan.segments.filter(s=>s.kind==='cut').reduce((sum,s)=>sum+s.end-s.start,0);
 const summary={moves:before.segments.length,ncBytes:Buffer.byteLength(nc),constantSpeedSeconds:before.duration,machineSeconds:planned.duration,cutConstantSeconds:cutting(before),cutMachineSeconds:cutting(planned),pauseSeconds:planned.segments.filter(s=>s.kind==='dwell').reduce((sum,s)=>sum+s.end-s.start,0)};
 assert.ok(summary.machineSeconds>=summary.constantSpeedSeconds+summary.pauseSeconds-1e-8);
 return summary;
}
const cases={straight100mm:measure(straight),sameStraight10000Segments:measure(dense),reversing1mm200Times:measure(reversals),syntheticParallelRelief:measure(relief)};
assert.ok(Math.abs(cases.straight100mm.cutMachineSeconds-(100/50+50/150))<1e-9,'Independent trapezoid formula');
assert.ok(Math.abs(cases.straight100mm.machineSeconds-cases.sameStraight10000Segments.machineSeconds)<1e-8,'Collinear subdivision must not add braking');
assert.ok(Math.abs(cases.reversing1mm200Times.cutMachineSeconds-200*2*Math.sqrt(1/150))<1e-8,'Independent triangular reversals');
const fast=simulationTimingSummary(relief,machine),slow=simulationTimingSummary(relief,{...machine,acceleration:50}),limitedZ=simulationTimingSummary(relief,{...machine,axes:{z:{maxFeed:400,acceleration:30}}});
assert.ok(slow.duration>fast.duration&&limitedZ.duration>fast.duration);
const report={validation:'Synthetic software simulation; no physical CNC test.',machine,cases,reliefMachineComparisons:{defaultSeconds:fast.duration,acceleration50Seconds:slow.duration,z400mmMin30mmS2Seconds:limitedZ.duration},unchangedGeometry:true,unchangedGcode:true};
const arg=process.argv.indexOf('--artifacts');if(arg>=0){const directory=path.resolve(process.argv[arg+1]);fs.mkdirSync(directory,{recursive:true});fs.writeFileSync(path.join(directory,'timing-metrics.json'),JSON.stringify(report,null,2));fs.writeFileSync(path.join(directory,'parallel-relief.tap'),[...gcodeLines(relief)].join('\n'));}
console.log(JSON.stringify(report,null,2));
