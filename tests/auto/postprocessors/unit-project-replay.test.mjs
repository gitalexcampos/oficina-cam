import test from 'node:test';
import assert from 'node:assert/strict';
import {pairs,referenceFile,recalculateReference} from '../../helpers/unit-reference.mjs';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';
import {programGcodeLines,toolFilePrograms} from '../../../src/postprocessors/program.js';
import {postProcessors} from '../../../src/postprocessors/post-processors.js';
import {Simulation,motionPlan} from '../../../src/simulation/simulation.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';
import {resolveOutputUnit,setProjectUnit} from '../../../src/ui/units.js';
import {toWork} from '../../../src/cam/engine.js';

const matrix=pairs.map(([display,output])=>{
 const raw=referenceFile(display,output);
 try{
  setProjectUnit(display);
  const {project,program}=recalculateReference(serializeProject(parseProject(raw)));
  assert.deepEqual(project.units,{display,output});
  return {display,output,project,program};
 }finally{setProjectUnit('mm');}
});

test('3-axis reference · 4 projects preserve time, coordinates, tool changes and every simulated stock cell',t=>{
 let baseline;
 for(const {project,program} of matrix){
  assert.deepEqual(project.originalModel.size,[76.2,50.8,12.7]);
  assert.deepEqual(program.origin.position,[0,0,1.27]);
  assert.deepEqual(program.operations.map(op=>[op.toolNumber,op.result.p.diameter]),[[25,6.35],[2,3.175]]);
  assert.equal(program.toolChanges,1);
  const sim=new Simulation(program,{machine:project.machine});
  assert.ok(sim.advance(sim.plan.duration,Infinity,Infinity));
  assert.equal(sim.kind,'done');
  assert.ok(sim.stock.removed>76.2*50.8*1.27);
  assert.ok(sim.plan.duration>0);
  if(!baseline){
   baseline=sim;
   t.diagnostic(JSON.stringify({seconds:sim.plan.duration,removedMM3:sim.stock.removed,cells:sim.stock.heights.length}));
  }else{
   assert.deepEqual(program.paths,baseline.result.paths);
   assert.equal(sim.plan.duration,baseline.plan.duration);
   assert.equal(sim.stock.removed,baseline.stock.removed);
   assert.deepEqual(sim.stock.heights,baseline.stock.heights);
  }
 }
});

// This fixture is deliberately linear. Compare the decoded *physical* block
// endpoints and modal F against the motion simulator, including a multi-tool
// safe traverse or independent approach to the first point of each file.
function replay(lines,post,output,file,machine,stats){
 const inch=output==='in',factor=inch?25.4:1;
 const words=lines.join('\n').replace(/\([^)]*\)/g,'');
 if(post.id==='estlcam'){
  assert.doesNotMatch(words,/\bG2[01]\b/); // controlled by Estlcam's external input settings
  if(inch)assert.match(lines.join('\n'),/IN \/ IN\/MIN/);
 }else{
  assert.match(words,inch?/\bG20\b/:/\bG21\b/);
  assert.doesNotMatch(words,inch?/\bG21\b/:/\bG20\b/);
  assert.ok(words.search(/\bG2[01]\b/)<words.search(/\b[XYZ][-+.\d]/));
 }
 assert.doesNotMatch(words,/\bG(?:0?[23]|9[135])\b(?!\.)/);
 const {start,moves}=ncMotionRecords(lines);
 const path=motionPlan(file,machine).segments.filter(s=>s.kind!=='dwell');
 const distance=(pos,expected)=>Math.hypot(...pos.map((v,i)=>v*factor-expected[i]));
 assert.equal(moves.length,path.length);
 assert.ok(distance(start,toWork(path[0].a,file.origin))<3e-7);
 assert.equal(start[2]*factor,6.35);
 let holes=0;
 for(const [i,[mode,x,y,z,f]] of moves.entries()){
  const segment=path[i],target=toWork(segment.b,file.origin);
  const error=distance([x,y,z],target);
  assert.ok(error<3.2e-7,post.id+' #'+i+' '+[x,y,z]+' '+target+' Δ '+error);
  stats.maxError=Math.max(stats.maxError,error);
  assert.equal(mode,segment.kind==='rapid'?'G0':'G1');
  if(mode==='G1'){
   const feed=f*(post.id==='ddcs31'?1:factor);
   assert.ok(Math.abs(feed-segment.feed)<3e-7,post.id+' F'+feed);
   if(Math.abs(z*factor+6.35)<1e-7)holes++;
  }else assert.ok(z*factor>=target[2]-1e-9,'a rapid must never round down');
 }
 assert.equal(holes,file.operations.some(o=>o.result.drilling)?3:0);
 stats.blocks+=moves.length;stats.files++;
}

for(const post of postProcessors)test('3-axis mm/in project × output · '+post.name,t=>{
 const byOutput=new Map(),stats={files:0,blocks:0,maxError:0};
 for(const {display,output,project,program} of matrix){
  const options={language:'en',postProcessor:post.id,outputUnit:resolveOutputUnit(project.units),
   ...(post.id==='estlcam'&&output==='in'?{estlcamInchConfirmed:true}:{})};
  const files=toolFilePrograms(program,post,options)??[program];
  assert.deepEqual(files.map(file=>file.operations.map(e=>e.toolNumber)),
   ['mach3','mach4'].includes(post.id)?[[25,2]]:[[25],[2]]);
  if(output==='in'&&['ddcs41','ddcsexpert'].includes(post.id)){
   for(const file of files)assert.throws(()=>programGcodeLines(file,options).next(),/millimeters/);
   continue;
  }
  const nc=files.map(file=>{
   const lines=[...programGcodeLines(file,options)];
   replay(lines,post,output,file,project.machine,stats);
   return lines.join('\n');
  });
  if(display==='mm')byOutput.set(output,nc);
  else assert.deepEqual(nc,byOutput.get(output));
 }
 t.diagnostic(JSON.stringify(stats));
});
test('repeated .ofcam switches keep the exact metric model and independent output selection',()=>{
 const source=parseProject(referenceFile('mm','in'));
 source.operations[0].parameters.meshTolerance=.023456789012345;
 const baseline=serializeProject(source);
 let state=source;
 for(let i=0;i<100;i++){
  state=parseProject(serializeProject({...state,units:{...state.units,display:i%2?'mm':'in'}}));
  assert.equal(resolveOutputUnit(state.units),'in');
 }
 assert.equal(serializeProject(state),baseline);
});
