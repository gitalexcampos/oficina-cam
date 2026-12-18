import assert from 'node:assert/strict';
import {gcode,resolveOrigin} from '../../../src/cam/engine.js';
import {createProgram,programGcode} from '../../../src/postprocessors/program.js';
import {motionPlan,simulationTimingSummary,Simulation} from '../../../src/simulation/simulation.js';
import {operationTimeEstimate,machiningTimeSummary} from '../../../src/cam/time-estimate.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {trapezoidalMotion} from '../../../src/machines/machine-motion.js';
import {ncMotionRecords,ncDuration,expandModalNC} from '../../helpers/nc-test-parser.mjs';

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} ≈ ${b}`);
const p={operation:'adaptive3d',adaptiveEngagement:true,adaptiveHybrid:true,pathControl:'exact',
 tool:'flat',diameter:4,flute:20,feed:1200,plunge:120,rpm:12000,safe:10,depth:2,
 adaptiveLoad:.8,adaptiveFineStep:0,allowance:0,top:0,resolution:.25,marginX:0,marginY:0};
const modelSize=[30,20,4],origin=resolveOrigin(modelSize,p),machine=defaultMachineProfile();
const line=(x,n,y=6)=>Array.from({length:n+1},(_,i)=>[x+i,y,-2]);
const paths=[[[5,5,0],[6,5,-1],[6,6,-2],[5,6,-2]],line(5,7),line(12,3),line(5,2,9)];
const hybrid={
 modelSize,origin,p,paths,pathRampEnds:[2,0,0,0],pathFeeds:[120,1200,1200,1200],
 pathContinuations:[false,true,true,false],pathEntryHeights:[.5,-2,-2,-1.5],
 pathExactStops:[[],[3],[],[1]],
 adaptive3d:{strategy:'engagement',mainLayers:1,fineLayers:0,resolution:.25,residualPercent:0,engagementLimitDegrees:53.13}
};
const exact={...hybrid,p:{...p,adaptiveHybrid:false}};
delete exact.pathExactStops;
const lines=(result,id='mach3')=>gcode(result,{postProcessor:id}).split('\n');
const actual=lines(hybrid),baseline=lines(exact);
assert.deepEqual(ncMotionRecords(actual),ncMotionRecords(baseline));
near(ncDuration(actual),ncDuration(baseline));
assert.deepEqual(lines({...hybrid,p:exact.p}),baseline,'explicitly disabled hybrid ignores stale stops');
assert.deepEqual(lines({...hybrid,p:{...p,adaptiveEngagement:'yes'}}),baseline);
assert.deepEqual(lines({...hybrid,p:{...p,adaptiveHybrid:undefined}}),baseline,'an old operation cannot inherit G64 from a stale table');
assert.ok(actual.includes('G54 G61'));
assert.ok(actual.includes('G64'));
assert.ok(actual.some(line=>line.includes('CONFIGURACOES CV DO MACH3')));
assert.ok(!baseline.some(line=>line.includes('CONFIGURACOES CV DO MACH3')));
assert.equal(actual.filter(s=>s==='G64').length,3);
for(const post of ['mach4','fluidnc','ddcs31','ddcs41','ddcsexpert']){
 const blocks=lines(hybrid,post).filter(l=>!l.startsWith('('));
 assert.deepEqual(ncMotionRecords(blocks),ncMotionRecords(actual));
 if(post==='mach4'){
  assert.deepEqual(blocks.filter(l=>/G6[14]/.test(l)),actual.filter(l=>!l.startsWith('(')&&/G6[14]/.test(l)));
  continue;
 }
 assert(!blocks.some(l=>/G6[14]/.test(l)));
 const sync=post==='fluidnc'?'G4 P0':'G4 P1';
 let protectedArrival=true,i=0;
 for(const block of actual){
  if(block.startsWith('('))continue;
  if(/\bG6[14]\b/.test(block))protectedArrival=block.endsWith('G61');
  if(!/^(?:G[01] |[XYZ])/.test(block))continue;
  const at=blocks.indexOf(block,i);
  assert(at>=i,post+' must preserve the motion block '+block);
  assert.equal(blocks[at+1]===sync,protectedArrival||block.startsWith('G0 '));
  i=at+1;
 }
}

// Check the mode at each destination independently of the simulation helper.
let mode=null;
const cuts=[];
for(const raw of expandModalNC(actual)){
 const block=raw.replace(/\([^)]*\)/g,'').trim();
 if(/\bG6[14]\b/.test(block))mode=block.match(/\bG6[14]\b/)[0];
 if(/^G0 |^G1 Z|F120\.000$/.test(block))assert.equal(mode,'G61',block);
 if(/^G1 X/.test(block)&&/F1200\.000$/.test(block))cuts.push(mode);
}
assert.deepEqual(cuts,['G64','G64','G61','G64','G64','G64','G61','G64','G64','G61','G61','G61']);
assert.equal(mode,'G61');
for(const id of ['linuxcnc','grbl']){
 const other=lines(hybrid,id);
 assert.deepEqual(other,lines(exact,id));
 assert.equal(other.includes('G54 G61'),id==='linuxcnc');
 assert.ok(!other.some(line=>/^G6[14]$/.test(line)));
}
const plan=motionPlan(hybrid,machine);
near(plan.duration,simulationTimingSummary(hybrid,machine).duration);
near(plan.duration,operationTimeEstimate(hybrid,p.safe,machine).duration);
assert.ok(plan.duration<motionPlan(exact,machine).duration);
const lateral=plan.segments.filter(s=>s.kind==='cut'&&s.pathIndex>0);
assert.equal(lateral.length,cuts.length);
for(const [i,segment] of lateral.entries()){
 assert.equal(segment.motionGeometry.exactStop,cuts[i]==='G61');
 if(cuts[i]==='G61')near(segment.motion.exitSpeed,0);
 else assert.ok(segment.motion.exitSpeed>0,'no early stop before an exact destination');
 if(segment.pointIndex===1)near(segment.motion.entrySpeed,0);
}
// A protected vertex halves the span into two independently accelerated
// strokes. No extra stop is charged at the preceding vertex or at departure.
const first=lateral.filter(s=>s.pathIndex===1);
const stroke=d=>trapezoidalMotion(d,0,0,p.feed/60,machine.acceleration).duration;
near(first.at(-1).end-first[0].start,stroke(3)+stroke(4));
for(const segment of plan.segments){
 if(segment.kind==='dwell'||segment.kind==='cut'&&segment.pathIndex>0)continue;
 assert.equal(segment.motionGeometry.exactStop,true);
}
for(const invalid of [null,[],[[],null,[],[]],...[0,-1,7,1.5,'2',[3,3],[4,2]].map(value=>
 [[],Array.isArray(value)?value:[value],[],[]])]){
 const stale={...hybrid,pathExactStops:invalid};
 assert.deepEqual(lines(stale),baseline);
 near(motionPlan(stale,machine).duration,motionPlan(exact,machine).duration);
}
const withReport={...hybrid,hybridLinks:[[3,1],[3,2]],
 adaptive3d:{...hybrid.adaptive3d,hybrid:{exact:2,blended:7}}};
assert.deepEqual(lines(withReport),actual);
near(motionPlan(withReport,machine).duration,plan.duration);
for(const stale of [
 {...withReport,pathExactStops:[[],[],[],[1]]},
 {...withReport,adaptive3d:{...hybrid.adaptive3d,hybrid:{exact:2,blended:6}}},
 ...[null,[null],[[2]],[[1,3]],[[1,4]],[[4,1]],[[1,0]],[[2,4]]].map(hybridLinks=>({...withReport,hybridLinks}))
]){
 assert.deepEqual(lines(stale),baseline);
 near(motionPlan(stale,machine).duration,motionPlan(exact,machine).duration);
}
// If one endpoint collapses at the NC precision or moves vertically,
// retain exact motion throughout that row.
for(const point of [[7.0001,6,-2],[8,6,-1.5]]){
 const changed=structuredClone(hybrid);
 changed.paths[1][3]=point;
 const segments=motionPlan(changed,machine).segments.filter(s=>s.pathIndex===1);
 assert.ok(segments.length&&segments.every(s=>s.motionGeometry.exactStop));
}
const legacy={...exact,p:{...exact.p,pathControl:'continuous',adaptiveEngagement:false},adaptive3d:{...exact.adaptive3d,strategy:'contour'}};
const entries=[legacy,hybrid,legacy,hybrid].map((result,i)=>({id:i+1,toolNumber:1,result}));
const program=createProgram(entries);
const programLines=programGcode(program).split('\n');
assert.deepEqual(programLines.filter(s=>/^G54 G6/.test(s)),['G54 G64','G54 G61','G54 G64','G54 G61']);
assert.equal(programLines.filter(s=>s==='G64').length,6);
const timed=motionPlan(program,machine);
near(timed.duration,machiningTimeSummary(entries,{machine}).duration);
near(timed.duration,new Simulation(program,{machine}).plan.duration);
assert.equal(timed.segments.filter(s=>s.kind==='dwell').length,entries.length);
for(const id of ['linuxcnc','grbl']){
 const code=programGcode(program,{postProcessor:id}).split('\n');
 assert.ok(!code.some(s=>/^G6[14]$/.test(s)));
 assert.equal(code.filter(s=>s==='G54 G61').length,id==='linuxcnc'?2:0);
}
console.log('PASS: hybrid Mach3 blocks, exact endpoints, motion estimates, simulation, metadata fallback and multi-operation posts.');
