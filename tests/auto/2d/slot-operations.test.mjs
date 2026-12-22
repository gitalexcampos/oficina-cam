import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import {readDXF,prepareDXFDrawing,dxfStockModel,dxfPaths} from '../../../src/importers/dxf.js';
import {postProcessors} from '../../../src/postprocessors/post-processors.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';
import {generate,gcode,gcodeLines,fromWork} from '../../../src/cam/engine.js';
import {createProgram,programGcodeLines} from '../../../src/postprocessors/program.js';
import {motionPlan} from '../../../src/simulation/simulation.js';
import {serializeProject,parseProject} from '../../../src/projects/project.js';
import {drawingContourLines} from '../../../src/cam/2d/profile-lines.js';

const line=(x,y,X,Y)=>[0,'LINE',10,x,20,y,11,X,21,Y];
const data=[0,'SECTION',2,'HEADER',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'ENTITIES',
 ...line(0,30,80,30),...line(12,0,68,0),...line(12,60,68,60),...line(20,12,45,12),
 ...line(20,48,45,48),...line(10,16,50,16),...line(0,42,48,42),0,'ENDSEC',0,'EOF',''].join('\n');
const model=dxfStockModel(prepareDXFDrawing(readDXF(data),{unit:'mm',thickness:18,name:'Encaixes.dxf'}));
const byY=y=>dxfPaths(model.dxf).find(l=>l.chains[0][0][1]===y).id;
const tee={id:'t-demo',name:'Canal T 12 mm',toolNumber:42,tool:'t-slot',diameter:12,neckDiameter:6,neckLength:8,
 flute:3,shankDiameter:8,reach:25,flutes:2,feed:600,plunge:150,rpm:12000,neckCutting:false,notes:''};
const key={...tee,id:'key-demo',name:'Keyhole 12 mm',tool:'keyhole',neckCutting:true,keyholePlunge:true};
const flat={id:'flat-demo',name:'Reta 4',tool:'flat',diameter:4,toolNumber:1,flutes:2,flute:15,reach:30,feed:1000,plunge:180,rpm:15000};
const setup={top:0,marginX:0,marginY:0,bottomMargin:0,originRef:'stock',originZ:'stock-top',originPoint:0};
const base={...setup,direction:'x',resolution:.2,safe:6,allowance:0,step:1,limitTopRef:'stock-top',limitBottomRef:'stock-bottom'};
const trace={...base,operation:'trace',areaMode:'dxf-profile',dxfProfileIds:[byY(30)],depth:6};
const female={...trace,...tee,slotMode:'side',jointType:'female',slotPrepared:true,slotWidth:6.4};
const hanger={...trace,...key,slotMode:'hanger',slotReverse:false,dxfProfileIds:[byY(12),byY(48)]};
const male={...trace,...tee,slotMode:'side',slotWidth:6.4,jointType:'male',jointClearance:.05,jointFinishNumber:42,
 jointRoughing:'full',jointRoughTool:flat,jointStepdown:2,jointStepover:1.2};
const contour={...base,...tee,operation:'profile2d',areaMode:'model-lines',slotMode:'side',slotWidth:6.4,slotPrepared:true,
 profileLines:[drawingContourLines(model.dxf)[0]],profileLineSide:'left',profileOffsetEnabled:true,profileOffset:1,
 profilePassMode:'single',limitBottomRef:'stock-top',limitBottomOffset:-6};

function compare(p,name){
 const state={name,modelName:'Encaixes.dxf',originalModel:model,rotation:[0,0,0],setup,draft:{parameters:p,toolNumber:42},
  operations:[{id:1,name,toolNumber:42,parameters:p}],tools:[p.tool==='t-slot'?tee:key,flat]};
 const saved=serializeProject(state),loaded=parseProject(saved);
 const result=generate(model,p),after=generate(loaded.originalModel,loaded.operations[0].parameters);
 assert.deepEqual(result.paths,after.paths);
 assert.equal(gcode(result),gcode(after));
 if(process.env.SLOT_DEMOS)fs.writeFileSync(process.env.SLOT_DEMOS+'/'+name+'.ofcam',saved);
 const {segments}=motionPlan(after);
 for(const post of postProcessors){
  const options={postProcessor:post.id,language:'en'};
  if(result.jointProgram&&!post.supportsToolChanges){
   assert.throws(()=>gcode(after,options),/uma ferramenta por arquivo/);
   if(post.id==='estlcam')options.estlcamChange='v12';
   else if(post.manualPause)options.manualPause=true;
   else continue;
  }
  if(post.id==='masso'){assert.throws(()=>gcode(after,options),/MASSO G3.*parada exata/);continue;}
  if(post.id==='estlcam'&&p.slotMode==='hanger'){
   assert.throws(()=>gcodeLines(after,options).next(),/Estlcam: a Keyhole para pendurar/);
   const program=createProgram([{result:after,toolNumber:42}]);
   assert.throws(()=>programGcodeLines(program,{...options,estlcamChange:'v12'}).next(),/Estlcam: a Keyhole para pendurar/);
   continue;
  }
  const nc=gcode(after,options),{moves}=ncMotionRecords(nc.split('\n'));
  if(post.id==='estlcam'){
   const finish=after.jointProgram?after.operations[1].result:after;
   const blocks=nc.split('\n').filter(line=>!line.startsWith('('));
   const barriers=blocks.filter((line,i)=>line==='M00'&&blocks[i-1].startsWith('G1 X'));
   assert.equal(barriers.length,finish.paths.length);
   for(const [i,line] of blocks.entries())if(line.startsWith('G1 X')&&blocks[i+1]==='M00')
    assert.match(blocks[i+2],/^G0 Z/);
   assert.doesNotMatch(nc,/^G(?:4|61|64)\b/m);
  }
  assert.equal(moves.length,segments.length,post.id);
  for(const [i,[mode,x,y,z,feed]] of moves.entries()){
   const s=segments[i],point=fromWork([x,y,z],after.origin);
   assert.ok(point.every((v,k)=>Math.abs(v-s.b[k])<=.000501),post.id);
   if(after.operations?.[s.operationIndex]?.result.p.tool==='flat')continue;
   if(Math.abs(s.a[2]-point[2])>.000501){
    assert.deepEqual(point.slice(0,2),s.a.slice(0,2));
    if(p.slotMode==='hanger'){
     assert.equal(point[0],p.slotReverse?45:20);
     if(point[2]<0){assert.equal(mode,'G1');assert.equal(feed,p.plunge);}
    }else assert.ok(point[0]<-7.99||point[0]>87.99);
   }else if(point[2]<0){assert.equal(mode,'G1');assert.equal(feed,p.feed);}
  }
 }
 return after;
}

test('Female and blind lateral slots, both tools and compensated contour lines',()=>{
 assert.deepEqual(compare(female,'Femea-Canal-T').paths,[[[-8,30,-6],[88,30,-6]]]);
 assert.deepEqual(compare({...female,...key,dxfProfileIds:[byY(42)]},'Keyhole-lateral').paths,[[[-8,42,-6],[48,42,-6],[-8,42,-6]]]);
 for(const tool of [tee,key])assert.deepEqual(compare({...contour,...tool},'Contorno-'+tool.tool).paths,[[[-8,37,-6],[88,37,-6]]]);
});

test('T and Keyhole male, full and limited shoulders and prepared blanks',()=>{
 for(const tool of [tee,key]){
  const full=compare({...male,...tool},tool===tee?'Macho-Canal-T':'Macho-Keyhole');
  const finish=full.operations[1].result,section=finish.dovetailTrace.section;
  assert.equal(section.capHeight,3);assert.equal(section.topWidth,11.9);
  assert.ok(Math.abs(section.rootWidth-(tool===tee?6.3:5.9))<1e-7);
  const limited=compare({...male,...tool,jointRoughing:'limited',jointBand:13},'Limitado-'+tool.tool);
  const none=compare({...male,...tool,jointRoughTool:undefined,jointRoughing:'none',slotPrepared:true},'Preparado-'+tool.tool);
  assert.ok(full.paths.length>limited.paths.length);
  assert.deepEqual(finish.paths,none.paths);assert.deepEqual(limited.paths.slice(-2),none.paths);
  const tall=compare({...male,...tool,depth:8},'Alto-'+tool.tool);
  assert.deepEqual(tall.operations[1].result.paths.map(r=>r[0][2]),[-6,-6,-8,-8]);
 }
});

test('Keyhole hanging slots return exactly to their plunge point including reverse',()=>{
 for(const slotReverse of [false,true]){
  const result=compare({...hanger,slotReverse},slotReverse?'Keyhole-invertido':'Keyhole-pendurar');
  assert.equal(result.paths.length,2);
  for(const [a,b,c] of result.paths){
   assert.deepEqual(a,c);assert.equal(a[2],-6);assert.equal(b[2],a[2]);assert.equal(Math.abs(a[0]-b[0]),25);
  }
  for(const change of [r=>r.paths[0].pop(),r=>r.paths[0][2][0]++,r=>r.paths[0][1][2]++,r=>r.p.keyholePlunge=false,r=>r.p.slotReverse=!slotReverse]){
   const bad=structuredClone(result);change(bad);
   assert.throws(()=>gcode(bad));assert.throws(()=>motionPlan(bad));
  }
 }
});

test('Estlcam · only reconstructed straight joint stages may use the flat roughing exception',()=>{
 const params={...male,depth:8,originRef:'custom',originAxis:'y-',originX:14.2346,originY:10.8765,originZ:'custom',originZValue:1.3333};
 const program=generate(model,params);
 const opts={postProcessor:'estlcam',estlcamChange:'legacy',language:'en'};
 const blocks=gcode(program,opts).split('\n').filter(b=>!b.startsWith('('));
 assert.equal(blocks.filter(b=>/^M6 /.test(b)).length,2);
 const finish=blocks.findIndex(b=>b==='M6 (T42)');
 assert.ok(finish>0);
 const exits=blocks.flatMap((b,i)=>b==='M00'&&blocks[i-1]?.startsWith('G1 X')?[i]:[]);
 assert.equal(exits.length,program.operations[1].result.paths.length);
 assert.ok(exits.every(i=>i>finish&&blocks[i+1].startsWith('G0 Z')));
 for(const damage of [p=>p.operations.pop(),p=>p.operations.reverse(),p=>p.operations[0].result.paths[0][1][0]=20,
   p=>p.operations[0].result.paths[0][1][2]++,p=>p.operations[0].result.pathDirectLinks=[true],
   p=>p.operations[1].result.paths[0][0][0]=30]){
  const bad=structuredClone(program);damage(bad);
  assert.throws(()=>gcodeLines(bad,opts).next());
 }
});

test('Hanging slots follow selected internal Contour lines at the exact tool center',()=>{
 const lines=drawingContourLines(model.dxf).filter(l=>[12,48].includes(l.a[1]));
 const params={...contour,...key,slotMode:'hanger',profileLineSide:'center',profileOffsetEnabled:false,slotPrepared:false,profileLines:lines};
 const r=compare(params,'Contorno-pendurar');
 assert.deepEqual(r.paths,generate(model,hanger).paths);
 for(const extra of [{profileLineSide:'right'},{allowance:.1},{profileOffsetEnabled:true}])
  assert.throws(()=>generate(model,{...params,...extra}));
});

test('Reject incompatible capabilities, insufficient clearance, crossed slots and unsafe preparation',()=>{
 for(const change of [{tool:'t-slot'},{neckCutting:false},{keyholePlunge:false},{depth:3},{depth:11},
   {jointType:'male'},{dxfProfileIds:[byY(12),byY(16)]},{dxfProfileIds:[byY(30)]},{slotMode:'other'}])
  assert.throws(()=>generate(model,{...hanger,...change}),JSON.stringify(change));
 for(const change of [{slotWidth:6},{slotWidth:12},{slotPrepared:false},{depth:2},{neckLength:3},{operation:'parallel'}])
  assert.throws(()=>generate(model,{...female,...change}),JSON.stringify(change));
 assert.throws(()=>generate(model,{...male,depth:5.5}));
 assert.throws(()=>generate(model,{...male,jointRoughing:'none',slotPrepared:false}));
 assert.throws(()=>generate(model,{...male,jointRoughing:'limited',jointBand:5}));
 assert.throws(()=>generate(model,{...contour,...key,slotMode:'hanger'}));
 const bad=generate(model,female);bad.paths[0][1][0]--;
 assert.throws(()=>gcode(bad));
 assert.throws(()=>gcodeLines(bad,{postProcessor:'estlcam'}).next());
 for(const mutate of [r=>r.paths[0].pop(),r=>r.p.slotPrepared=false,r=>r.p.slotWidth=6,r=>r.p.pathControl='continuous',r=>delete r.dovetailTrace]){
  const stale=generate(model,female);mutate(stale);
  assert.throws(()=>gcodeLines(stale,{postProcessor:'estlcam'}).next());
 }
});
