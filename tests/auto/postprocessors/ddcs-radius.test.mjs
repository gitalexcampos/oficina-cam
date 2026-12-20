import assert from 'node:assert/strict';
import {test} from 'node:test';
import {gcodeLines,resolveOrigin,fromWork} from '../../../src/cam/engine.js';
import {stepCircleArcs,fitMach3Arcs} from '../../../src/cam/arc-motion.js';
import {createRotaryProgram} from '../../../src/cam/rotary/rotary-nc.js';
import {createProgram,programGcodeLines,requiresToolChange,validateControllerProgram} from '../../../src/postprocessors/program.js';
import {getPostProcessor,postOutputLine,postRotaryLines} from '../../../src/postprocessors/post-processors.js';

const engine={getPostProcessor,postRotaryLines,createProgram,requiresToolChange,gcodeLines,validateControllerProgram};
const modelSize=[60,40,20],p={operation:'profile2d',areaMode:'cad-profile',tool:'flat',diameter:4,flute:15,
 feed:1100,plunge:230,rpm:14500,safe:7,depth:3,top:0,resolution:.25,originRef:'custom',
 originX:30,originY:20,originZ:'custom',originZValue:-10,originAxis:'x+'};
const origin=resolveOrigin(modelSize,p);
const circle=(sign,sweep=2*Math.PI,vertical=false)=>Array.from({length:257},(_,i)=>{
 const a=sign*sweep*i/256;
 return fromWork([1+3*Math.cos(a),vertical?2:2+3*Math.sin(a),vertical?6+3*Math.sin(a):6],origin);
});
const center=fromWork([1,2,6],origin).slice(0,2),paths=[circle(1),circle(-1)];
const pathArcs=paths.map(row=>stepCircleArcs(row,origin,center));
const result={origin,modelSize,p,paths,pathArcs,profile2d:{layers:1,radialPasses:1,rampAngle:3,tabs:0,targetCircles:[{center}]}};
const entry={id:1,name:'Two circles',toolNumber:1,result};
const arcs=lines=>[...lines].filter(line=>/^G[23] /.test(line));
function verify(lines){
 const blocks=arcs(lines);
 assert.equal(blocks.length,8);
 let x=4,y=2;
 for(const [i,line] of blocks.entries()){
  assert.match(line,/^G[23] X-?\d+\.\d{3} Y-?\d+\.\d{3} Z6\.000 R3\.000000(?: F1100\.000)?$/);
  assert.equal(line.slice(0,2),i<4?'G3':'G2');
  const [,u,v]=line.split(' ').map(w=>Number(w.slice(1)));
  const sign=i<4?1:-1;
  assert.equal(u,1-sign*(y-2));assert.equal(v,2+sign*(x-1));
  x=u;y=v;
 }
 assert.ok(!lines.some(l=>!l.startsWith('(')&&/G91\.1|G1[89]\b|[IJK]/.test(l)));
}
for(const postProcessor of ['ddcs41','ddcsexpert']){
 const options={postProcessor,language:'en',ddcsArcs:true};
 test(postProcessor+' opts in to verified positive-R arcs, independently of toolpath fitting',()=>{
  const original=[...gcodeLines(result,{postProcessor,language:'en'})];
  assert.deepEqual(original,[...gcodeLines(result,{...options,ddcsArcs:false})]);
  assert.equal(arcs(original).length,0);
  const lines=[...gcodeLines(result,options)];
  verify(lines);assert.ok(lines.length<original.length);
  assert.ok(lines.some(l=>l.includes('POSITIVE R')));
  verify([...programGcodeLines(createProgram([entry]),options)]);
  const indexed={...entry,angle:90,result:{...result,p:{...p,rotaryAngle:90,rotarySides:{left:5,right:5}}}};
  const plan=createRotaryProgram([indexed],{postProcessor,shape:'box',length:60,width:40,height:20,
   clearance:5,sweepRadius:23,degreesPerMinute:180},engine);
  const code=[...plan.lines(options)];
  verify(code);
  assert.ok(code.includes('G1 A90.000 F180.000'));
  assert.equal(arcs(plan.lines()).length,0);
 });
 test(postProcessor+' samples semicircles and vertical arcs and rejects malformed R words',()=>{
  for(const [vertical,plane] of [[false,'G17'],[true,'G18']]){
   const row=circle(1,Math.PI,vertical),fitted=fitMach3Arcs(row,origin,.1,()=>true,{planes:[plane]});
   assert.ok(fitted.length);
   const curve={...result,paths:[row],pathArcs:[fitted]};
   assert.ok(arcs(gcodeLines(curve)).length);
   const linear=[...gcodeLines(curve,options)].filter(l=>!l.startsWith('('));
   assert.equal(arcs(linear).length,0);
   assert.deepEqual(linear,[...gcodeLines(curve,{postProcessor})].filter(l=>!l.startsWith('(')));
  }
  const post=getPostProcessor(postProcessor),good='G2 X0.000 Y0.000 Z1.000 R2.000000';
  assert.throws(()=>postOutputLine(good,post));
  for(const line of [good+' I1',good+' R2.000000',good.replace('R2','R0'),good.replace('R2','R-2'),good.replace('G2','G0')]){
   assert.throws(()=>postOutputLine(line,post,false,true));
  }
 });
}
test('DDCS radius option cannot leak to other posts',()=>{
 for(const postProcessor of ['ddcs31','mach3','mach4','grbl','linuxcnc','estlcam','fluidnc']){
  assert.deepEqual([...gcodeLines(result,{postProcessor,ddcsArcs:true})],[...gcodeLines(result,{postProcessor})]);
 }
});
