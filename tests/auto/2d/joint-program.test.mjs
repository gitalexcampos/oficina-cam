import assert from 'node:assert/strict';
import fs from 'node:fs';
import {readDXF,prepareDXFDrawing,dxfStockModel,dxfPaths} from '../../../src/importers/dxf.js';
import {postProcessors} from '../../../src/postprocessors/post-processors.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';
import {generate,fromWork,gcode} from '../../../src/cam/engine.js';
import {machiningTimeSummary} from '../../../src/cam/time-estimate.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {motionPlan} from '../../../src/simulation/simulation.js';
import {createProgram,programGcode,programGcodeLines} from '../../../src/postprocessors/program.js';
import {serializeProject,parseProject} from '../../../src/projects/project.js';
import {drawingContourLines} from '../../../src/cam/2d/profile-lines.js';
import {selectContourLine,profileLineSources} from '../../../src/ui/profile-line-ui.js';

const line=(x,y,X,Y)=>[0,'LINE',10,x,20,y,11,X,21,Y];
const drawing=[0,'SECTION',2,'HEADER',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'ENTITIES',
 ...line(0,30,80,30),...line(12,0,68,0),...line(12,60,68,60),0,'ENDSEC',0,'EOF',''].join('\n');
const model=dxfStockModel(prepareDXFDrawing(readDXF(drawing),{unit:'mm',thickness:18,name:'Eixo.dxf'}));
const tool={id:'dovetail-demo',name:'Rabo de andorinha 12 mm',toolNumber:42,tool:'dovetail',
 diameter:12,dovetailAngle:14,neckDiameter:6,neckLength:4,flute:8,shankDiameter:8,reach:25,
 flutes:2,feed:600,plunge:150,rpm:12000,notes:''};
const flat={id:'flat-demo',name:'Reta 4',tool:'flat',diameter:4,toolNumber:1,flutes:2,flute:15,reach:30,feed:1000,plunge:180,rpm:15000};
const setup={top:0,marginX:0,marginY:0,bottomMargin:0,originRef:'stock',originZ:'stock-top',originPoint:0};
const p={...setup,...tool,operation:'trace',dxfProfileIds:[dxfPaths(model.dxf).find(l=>l.chains[0][0][1]===30).id],areaMode:'dxf-profile',direction:'x',
 resolution:.2,depth:6,safe:6,allowance:0,step:1,limitTopRef:'stock-top',limitBottomRef:'stock-bottom',
 jointType:'male',jointClearance:.05,jointFinishNumber:42,jointRoughing:'full',jointRoughTool:flat,jointStepdown:2,jointStepover:1.2};
function reopen(params,name){
 const state={name,modelName:'Eixo.dxf',originalModel:model,rotation:[0,0,0],setup,
  draft:{parameters:params,toolNumber:42},operations:[{id:1,name,toolNumber:42,parameters:params}],tools:[tool,flat]};
 const saved=serializeProject(state),loaded=parseProject(saved);
 if(process.env.JOINT_DEMOS)fs.writeFileSync(process.env.JOINT_DEMOS+'/'+name+'.ofcam',saved);
 const before=generate(model,params),after=generate(loaded.originalModel,loaded.operations[0].parameters);
 assert.deepEqual(after.paths,before.paths);assert.equal(gcode(before),gcode(after));
 return after;
}
const female=reopen({...setup,...tool,operation:'trace',areaMode:'dxf-profile',dxfProfileIds:p.dxfProfileIds,jointType:'female',
 direction:'x',resolution:.2,depth:6,safe:6,allowance:0,step:1,limitTopRef:'stock-top',limitBottomRef:'stock-bottom'},'Femea');
assert.deepEqual(female.paths,[[[-8,30,-6],[88,30,-6]]]);
const full=reopen(p,'Macho-completo'),limited=reopen({...p,jointRoughing:'limited',jointBand:13},'Macho-limitado');
const none=reopen({...p,jointRoughing:'none',jointRoughTool:undefined},'Macho-sem-desbaste');
assert.deepEqual(full.paths.slice(-2),none.paths);
assert.deepEqual(limited.paths.slice(-2),none.paths);assert.ok(full.paths.length>limited.paths.length);
assert.equal(full.toolChanges,1);
for(const result of [full,limited]){
 const a=createProgram([{id:1,result,toolNumber:42}]);
 assert.deepEqual(a.operations.map(e=>[e.toolNumber,e.result.p.tool]),[[1,'flat'],[42,'dovetail']]);
 const machine={...defaultMachineProfile(),toolChangeSeconds:20};
 const summary=machiningTimeSummary([{id:1,toolNumber:42,result}],{machine});
 assert.equal(summary.computed,1);
 assert.ok(Math.abs(summary.duration-motionPlan(a,machine).duration)<1e-7);
 const nc=programGcode(a);
 assert.match(nc,/T42 M0?6|M0?6 T42/);
 assert.match(nc,/S15000/);assert.match(nc,/S12000/);
 assert.ok(motionPlan(a).duration>motionPlan(none).duration);
 assert.throws(()=>createProgram([{result,toolNumber:1}]));
 for(const mutate of [r=>r.operations[0].result.paths[0][0][0]++,r=>r.operations[1].result.paths[0][1][2]++,r=>r.operations[0].result.p.diameter++,r=>r.operations[0].result.origin={...r.origin,position:[0,80,0]},r=>r.operations[1].result.dovetailTrace.section.topWidth++,r=>r.operations.pop(),r=>r.operations.shift()]){
  const invalid=structuredClone(result);mutate(invalid);assert.throws(()=>gcode(invalid));assert.throws(()=>motionPlan(invalid));
  assert.throws(()=>programGcodeLines(invalid).next());
 }
}
function compareMotion(result){
 const {segments}=motionPlan(result);
 for(const post of postProcessors){
  const options={postProcessor:post.id,language:'en'};
  if(result.jointProgram&&!post.supportsToolChanges){
   assert.throws(()=>gcode(result,options),/uma ferramenta por arquivo/);
   if(!post.manualPause)continue;
   options.manualPause=true;
  }
  if(post.id==='masso'){assert.throws(()=>gcode(result,options),/MASSO G3.*parada exata/);continue;}
  if(post.id==='estlcam'){
   const code=gcode(result,options);
   assert.equal(code.match(/^M00$/gm)?.length,result.paths.length);
   assert.doesNotMatch(code,/^G61/m);
  }
  const {moves}=ncMotionRecords(gcode(result,options).split('\n'));
  assert.equal(moves.length,segments.length,post.id);
  for(const [i,[mode,x,y,z,feed]] of moves.entries()){
   const segment=segments[i],point=fromWork([x,y,z],result.origin);
   assert.ok(point.every((v,k)=>Math.abs(v-segment.b[k])<1e-7),post.id);
   const cutter=result.operations?.[segment.operationIndex]?.result.p??result.p;
   if(cutter.tool!=='dovetail')continue;
   if(segment.a[2]!==point[2]){
    assert.ok(point[0]<-7.99||point[0]>87.99,'the entire head must be clear during any Z change');
    assert.deepEqual(point.slice(0,2),segment.a.slice(0,2));
   }else if(point[2]<0){assert.equal(mode,'G1');assert.equal(feed,cutter.feed);}
  }
 }
}
for(const r of [female,none,limited,full])compareMotion(r);
// With explicit Estlcam M6, only tool metadata changes between dialects.
// Every cut, including the two external shoulder exits, must match replay.
for(const job of [full,limited])for(const dialect of ['legacy','v12']){
 const opts={postProcessor:'estlcam',estlcamChange:dialect,estlcamRpmPause:true,estlcamOutput:'both',language:'en'};
 const nc=gcode(job,opts).split('\n');
 const blocks=nc.filter(s=>s&&!s.startsWith('('));
 const changes=blocks.filter(s=>s.startsWith('M6 '));
 assert.deepEqual(changes,dialect==='v12'?['M6 T1','M6 T42']:['M6 (T1)','M6 (T42)']);
 const change=blocks.indexOf(changes[1]);
 assert.ok(blocks.slice(0,change).findLast(s=>s.startsWith('G')).startsWith('G0 Z6.'));
 assert.deepEqual(blocks.slice(change+1,change+4),['M5','M00','G0 Z6.000']);
 assert.equal(nc.filter(s=>s.includes('HEAD CLEAR')).length,2);
 const finish=blocks.slice(change);
 const exits=finish.flatMap((s,i)=>s==='M00'&&finish[i-1].startsWith('G1 X')?[i]:[]);
 assert.equal(exits.length,2);
 for(const i of exits){
  assert.match(finish[i-1],/^G1 X(?:-8|88)\.000 Y.* Z-6\.000/);
  assert.equal(finish[i+1],'G0 Z6.000');
 }
 const actual=ncMotionRecords(nc).moves,expected=motionPlan(job).segments;
 assert.equal(actual.length,expected.length);
 for(const [i,[,x,y,z]] of actual.entries()){
  assert.ok(fromWork([x,y,z],job.origin).every((v,k)=>Math.abs(v-expected[i].b[k])<1e-7));
 }
 for(const mutate of [j=>j.operations.reverse(),j=>j.operations[1].result.paths[1].pop(),j=>j.operations[0].result.paths[0][1][0]=50]){
  const broken=structuredClone(job);mutate(broken);
  assert.throws(()=>programGcodeLines(broken,opts).next());
 }
}
const fixture={id:'clamp',name:'Fixador',type:'box',width:1,depth:1,height:10,x:36,y:1,z:-6,clearance:0};
assert.throws(()=>generate(model,p,null,{fixtures:[fixture]}),/fixador/i);
assert.throws(()=>generate(model,{...p,jointFinishNumber:1}));
const lines=drawingContourLines(model.dxf);
assert.deepEqual(selectContourLine(model,{},q=>q,40,30,[]),[lines[0]]);
assert.deepEqual(selectContourLine(model,{},q=>q,40,30,[lines[0]]),[]);
const q={...setup,...tool,operation:'profile2d',direction:'x',resolution:.2,safe:6,allowance:0,step:1,
 areaMode:'model-lines',profileLines:[lines[0]],profileLineSide:'left',profileOffsetEnabled:true,profileOffset:1,
 profilePassMode:'single',limitTopRef:'stock-top',limitBottomRef:'stock-top',limitBottomOffset:-6};
const single=reopen(q,'Contorno-linha');
assert.deepEqual(single.paths,[[[-8,37,-6],[88,37,-6]]]);
assert.deepEqual(generate(model,{...q,profileLineSide:'right'}).paths,[[[-8,23,-6],[88,23,-6]]]);
assert.ok(motionPlan(single).duration>0);compareMotion(single);
for(const extra of [{profileLines:[]},{profileOffset:2000},{marginX:1},{profileLineSide:'center'},{profileLines:[lines[1]]},{limitBottomOffset:-9},{profileTabs:true},{profileWidth:2},{profilePassMode:'multiple'}])
 assert.throws(()=>generate(model,{...q,...extra}));
assert.throws(()=>profileLineSources(model,{},[{...lines[0],a:[0,4,0]}]));
const flatPath=generate(model,{...q,...flat,depth:2,profilePassMode:'multiple',profileRampAngle:4});
assert.deepEqual(flatPath.profileLines.levels,[-2,-4,-6]);
assert.match(gcode(flatPath),/F180\.000/);
assert.ok(motionPlan(flatPath).duration>0);
console.log('PASS: matched joint, T1/T42, rougher collision, stage integrity, line picking, ramp, compensation, project and NC.');
