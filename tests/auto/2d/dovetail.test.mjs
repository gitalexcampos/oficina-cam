import assert from 'node:assert/strict';
import fs from 'node:fs';
import {readDXF,prepareDXFDrawing,dxfStockModel,dxfPaths} from '../../../src/importers/dxf.js';
import {generate,gcode,fromWork} from '../../../src/cam/engine.js';
import {motionPlan} from '../../../src/simulation/simulation.js';
import {postProcessors} from '../../../src/postprocessors/post-processors.js';
import {createProgram,programGcode,toolSignature} from '../../../src/postprocessors/program.js';
import {serializeProject,parseProject} from '../../../src/projects/project.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';

const line=(x,y,X,Y)=>[0,'LINE',10,x,20,y,11,X,21,Y];
const drawing=[0,'SECTION',2,'HEADER',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'ENTITIES',
 ...line(0,12,80,12),...line(55,32,0,32),...line(0,48,80,48),0,'ENDSEC',0,'EOF',''].join('\n');
const model=dxfStockModel(prepareDXFDrawing(readDXF(drawing),{unit:'mm',thickness:18,name:'Canais.dxf'}));
const tool={id:'dovetail-demo',name:'Rabo de andorinha 12 mm',toolNumber:42,tool:'dovetail',
 diameter:12,dovetailAngle:14,neckDiameter:6,neckLength:4,flute:8,shankDiameter:8,reach:25,
 flutes:2,feed:600,plunge:150,rpm:12000,notes:''};
const setup={top:0,marginX:0,marginY:12,bottomMargin:0,originRef:'stock',originZ:'stock-top',originPoint:0};
const p={...setup,...tool,operation:'trace',dxfProfileIds:[0,1],areaMode:'dxf-profile',direction:'x',
 resolution:.2,depth:6,safe:6,allowance:0,step:1,limitTopRef:'stock-top',limitBottomRef:'stock-bottom'};
const result=generate(model,p);
assert.deepEqual(model.size,[80,36,18]);
assert.deepEqual(result.paths,[[[-8,0,-6],[88,0,-6]],[[-8,20,-6],[55,20,-6],[-8,20,-6]]]);
assert.equal(result.p.pathControl,'exact');
assert.equal(p.pathControl,undefined);
const state={name:'Teste de canais',modelName:'Canais.dxf',originalModel:model,rotation:[0,0,0],setup,
 draft:{parameters:p,toolNumber:42},operations:[{id:1,name:'Trace',toolNumber:42,parameters:p}],tools:[tool]};
const saved=serializeProject(state),loaded=parseProject(saved);
const rerun=generate(loaded.originalModel,loaded.operations[0].parameters);
assert.deepEqual(rerun.paths,result.paths);
assert.equal(gcode(rerun),gcode(result));
assert.equal(loaded.tools[0].neckDiameter,6);
assert.notEqual(toolSignature(tool),toolSignature({...tool,neckLength:6}));
if(process.env.DOVETAIL_DEMO)fs.writeFileSync(process.env.DOVETAIL_DEMO,saved);

// Inspect every actual NC move, including a reversed drawing direction,
// blind return, work rotation, sub-micron work origin and machine rounding.
for(const originAxis of ['x+','x-','y+','y-']){
 const r=generate(model,{...p,originAxis,originRef:'custom',originX:7.1234,originY:3.4321,originZ:'custom',originZValue:-3.6789});
 const plan=motionPlan(r);
 const program=createProgram([{result:r,toolNumber:42,name:'Trace'}]);
 for(const {id:postProcessor} of postProcessors){
  const opts={postProcessor,language:'en'};
  if(postProcessor==='masso'){
   assert.throws(()=>gcode(r,opts),/MASSO G3.*parada exata/);
   assert.throws(()=>programGcode(program,opts),/MASSO G3.*parada exata/);
   continue;
  }
  if(postProcessor==='estlcam'){
   const inch={...opts,outputUnit:'in',estlcamInchConfirmed:true};
   for(const text of [gcode(r,opts),programGcode(program,opts),gcode(r,inch),programGcode(program,inch)]){
    const blocks=text.split('\n').filter(s=>!s.startsWith('('));
    assert.equal(blocks.filter(b=>b==='M00').length,r.paths.length);
    assert.doesNotMatch(text,/^G(?:4|61|64)\b/m);
    for(const [i,b] of blocks.entries())if(b==='M00'){
     assert.match(blocks[i-1],/^G1 X.* Y.* Z/);
     assert.match(blocks[i+1],/^G0 Z/);
    }
   }
   for(const change of [row=>row.pop(),row=>row.at(-1)[0]=0,row=>row[1][2]+=.01]){
    const damaged=structuredClone(r);
    change(damaged.paths[1]);
    assert.throws(()=>gcode(damaged,opts));
    assert.throws(()=>gcode(damaged,inch));
   }
  }
  const code=gcode(r,opts);
  assert.match(code,/DOVETAIL/);
  if(['mach3','mach4','linuxcnc'].includes(postProcessor))assert.match(code,/G54 G61/);
  if(postProcessor==='grbl'){
   const lines=code.split('\n');
   for(const [i,line] of lines.entries())if(/^(?:G[01]\s*)?[XYZ]/.test(line))assert.equal(lines[i+1],'G4 P0.01');
  }
  const {start,moves}=ncMotionRecords(code.split('\n'));
  assert.deepEqual(ncMotionRecords(programGcode(program,opts).split('\n')).moves,moves);
  assert.equal(moves.length,plan.segments.length);
  let a=fromWork(start,r.origin),rises=0;
  for(const [i,[mode,x,y,z,feed]] of moves.entries()){
   const b=fromWork([x,y,z],r.origin);
   assert.ok(b.every((n,k)=>Math.abs(n-plan.segments[i].b[k])<1e-7));
   if(a[2]!==b[2]){
    assert.ok(a[0]<-7.99||a[0]>87.99);
    assert.deepEqual(a.slice(0,2),b.slice(0,2));
    if(b[2]>a[2])rises++;
   }else if(b[2]<0){
    assert.equal(mode,'G1');assert.equal(feed,p.feed);
   }else assert.ok(b[2]>=p.safe-.001);
   a=b;
  }
  assert.equal(rises,2);
 }
}

function withLine(...entities){
 return dxfStockModel(prepareDXFDrawing(readDXF(drawing.replace('0\nENDSEC\n0\nEOF',entities.join('\n')+'\n0\nENDSEC\n0\nEOF')),{unit:'mm',thickness:18,name:'Extra.dxf'}));
}
const extra=(...entities)=>generate(withLine(...entities),{...p,dxfProfileIds:[3]});
assert.deepEqual(extra(...line(0,24,25,24),...line(25,24,80,24)).paths,[[[-8,12,-6],[88,12,-6]]]);
assert.deepEqual(extra(...line(80,24,35,24)).paths,[[[88,12,-6],[35,12,-6],[88,12,-6]]]);
const diagonal=extra(...line(0,24,80,30));
assert.ok(diagonal.paths[0][0][0]<-7.99&&diagonal.paths[0][1][0]>87.99);
assert.throws(()=>extra(...line(0,15,4,45)),/tangente/);
assert.throws(()=>extra(...line(10,23,60,23)),/borda real/);
assert.throws(()=>extra(...line(0,23,78,23)),/ponta cega/);
assert.throws(()=>extra(...line(0,23,30,23),...line(30,23,40,27)),/canal reto/);
assert.throws(()=>extra(0,'CIRCLE',10,28,20,21,40,5),/canal reto/);
assert.throws(()=>extra(0,'ARC',10,4,20,23,40,4,50,0,51,180),/canal reto/);
for(const changes of [{marginX:.1},{depth:8.001},{depth:8,neckLength:0,shankDiameter:12},
 {neckDiameter:11},{reach:10},{operation:'profile2d'},{operation:'parallel'},{rotaryAngle:0},{cylinderTrace:true}])
 assert.throws(()=>generate(model,{...p,...changes}));
for(const mutate of [
 r=>r.paths[1].pop(),r=>r.paths[0][1][0]=82,r=>r.paths[1][1][2]+=1,
 r=>r.pathRetractHeights=[0,0],r=>r.pathArcs=[{}],r=>r.pathMicroLifts=[{}],
 r=>r.origin.position[0]++,r=>r.p.pathControl='continuous',r=>r.p.marginX=2,r=>r.p.tool='flat',r=>delete r.dovetailTrace
]){
 const r=structuredClone(result);mutate(r);
 assert.throws(()=>gcode(r));
}
const fixture={id:'clamp',name:'Fixador',type:'box',width:2,depth:2,height:10,x:-9,y:0,z:-6,clearance:0};
for(const x of [-9,30,89])assert.throws(()=>generate(model,p,null,{fixtures:[{...fixture,x}]}),/fixador/i);
assert.deepEqual(generate(model,p,null,{fixtures:[{...fixture,y:60}]}).paths,result.paths);
assert.equal(dxfPaths(model.dxf).length,3);
console.log('PASS: lateral entry, full exit before Z, blind return, stock margins, fixtures, NC preflight, project and motion parity.');
