import test from 'node:test';
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {generate,gcode,normalize,fromWork} from '../../../src/cam/engine.js';
import {createRestStock} from '../../../src/cam/3d/rest-stock.js';
import {drawingContourLines} from '../../../src/cam/2d/profile-lines.js';
import {formLateralShift} from '../../../src/cam/2d/form-lateral.js';
import {readDXF,prepareDXFDrawing,dxfStockModel} from '../../../src/importers/dxf.js';
import {serializeProject,parseProject} from '../../../src/projects/project.js';
import {postProcessors} from '../../../src/postprocessors/post-processors.js';
import {motionPlan} from '../../../src/simulation/simulation.js';
import {minimumCutHeight,createProgram,programGcode,toolSignature} from '../../../src/postprocessors/program.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';

const line=(x,y,X,Y)=>[0,'LINE',10,x,20,y,11,X,21,Y];
const drawing=[0,'SECTION',2,'HEADER',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'ENTITIES',
 ...line(0,0,80,0),...line(0,15,80,15),...line(55,30,0,30),...line(25,45,65,45),
 ...line(20,60,60,60),0,'CIRCLE',10,40,20,50,40,2,0,'ENDSEC',0,'EOF',''].join('\n');
const model=dxfStockModel(prepareDXFDrawing(readDXF(drawing),{unit:'mm',thickness:18,name:'Perfil.dxf'}));
const points=[{r:5,z:0},{r:5,z:2},{r:2,z:2},{r:2,z:4},{r:4,z:6},{r:4,z:8}];
const profile={points,reference:'center',allowUndercut:true,neck:{diameter:4,height:3}};
const mounted=position=>({...profile,reference:'bearing',bearing:{position,diameter:6,height:3}});
const tool={id:'form-lateral',name:'Perfil lateral',toolNumber:34,tool:'form',diameter:10,flute:8,reach:25,
 flutes:2,feed:600,plunge:150,rpm:12000,notes:'',shankDiameter:6,formProfile:profile};
const setup={top:0,marginX:0,marginY:0,bottomMargin:0,originRef:'stock',originZ:'stock-top',originPoint:0};
const trace={...tool,...setup,operation:'trace',dxfProfileIds:[1,2],areaMode:'dxf-profile',direction:'x',
 resolution:.2,depth:6,safe:6,allowance:0,step:1,limitTopRef:'stock-top',limitBottomRef:'stock-bottom',pathControl:'continuous'};
const edges=drawingContourLines(model.dxf);
const contour={...trace,operation:'profile2d',areaMode:'model-lines',profilePassMode:'single',
 profileLines:[edges[0]],profileLineSide:'center',dxfProfileIds:undefined,profileTabs:false,profileWidth:0,
 limitBottomRef:'stock-top',limitBottomOffset:-10,formProfile:mounted('lower')};
const upper={...trace,formProfile:mounted('upper'),dxfProfileIds:[0],depth:10};

test('Lateral form · all depth changes outside the full envelope, full entry, blind feed return',()=>{
 const result=generate(model,trace);
 assert.deepEqual(result.paths,[[[-7,15,-6],[87,15,-6]],[[-7,30,-6],[55,30,-6],[-7,30,-6]]]);
 assert.equal(result.p.pathControl,'exact');
 assert.equal(trace.pathControl,'continuous');
 const wide=generate(model,{...trace,shankDiameter:14});
 assert.equal(wide.paths[0][0][0],-9);
 const holder=generate(model,{...trace,holderDiameter:40,holderLength:28});
 assert.equal(holder.paths[0][0][0],-22);
 assert.deepEqual(holder.paths[1].at(-1),[-22,30,-6]);
 // The same assembled bearing is allowed in an interior channel only
 // when its lowest plane is above the untouched blank, including rounding.
 assert.deepEqual(generate(model,{...trace,formProfile:mounted('upper')}).paths,result.paths);
 for(const formProfile of [mounted('upper'),mounted('lower'),profile]){
  assert.throws(()=>generate(model,{...trace,formProfile,depth:8}),/rolamento/);
 }
});

test('Lateral form · real outside guide compensation and physical depth, opening must be reachable',()=>{
 for(const [p,z] of [[contour,-10],[upper,-10],[{...upper,depth:5},-5]]){
  const r=generate(model,p);
  assert.ok(r.paths[0].every(([x,y,h])=>y===-3.002&&h===z));
  assert.deepEqual(r.formLateral.shifts[0],formLateralShift([edges[0].a,edges[0].b],model.size,p));
  assert.deepEqual(r.paths[0].map(q=>q[0]),[-7,0,80,87]);
 }
 const adjusted=generate(model,{...contour,profileLineSide:'right',profileOffsetEnabled:true,profileOffset:.3,allowance:.2});
 assert.ok(adjusted.paths[0].every(q=>q[1]===-3.502));
 const fragment=generate(model,{...contour,profileLines:[edges[4]]});
 assert.deepEqual(fragment.paths[0].map(q=>q[1]),[67,63.002,63.002,67]);
 const mesh=normalize([0,-18].flatMap(z=>[[0,0,z,80,0,z,80,60,z],[0,0,z,80,60,z,0,60,z]]));
 const lines=[{id:'mesh-1',a:[0,60,0],b:[80,60,0]}];
 const edge=(profileLines)=>generate(mesh,{...contour,profileLines},null,{profileLineSources:lines});
 assert.ok(edge(lines).paths[0].every(q=>q[1]===63.002));
 assert.throws(()=>edge([{...lines[0],id:'missing'}]),/linha selecionada/);
 assert.throws(()=>generate(model,{...contour,profileLineSide:'left'}),/externo/);
 assert.throws(()=>generate(model,{...contour,marginY:1}),/rolamento/);
 assert.throws(()=>generate(model,{...contour,limitBottomOffset:-3}),/não alcança/);
 assert.throws(()=>generate(model,{...contour,limitBottomOffset:-18}),/base do bloco/);
 assert.throws(()=>generate(model,{...contour,limitBottomOffset:-16,reach:16}),/porta-ferramenta/);
 assert.throws(()=>generate(model,{...contour,limitBottomOffset:-15,shankDiameter:8}),/rolamento/);
 assert.throws(()=>generate(model,{...contour,profileLineSide:'right',profileOffsetEnabled:true,profileOffset:2}),/não alcança/);
 assert.throws(()=>generate(model,{...upper,formProfile:{...upper.formProfile,bearing:{position:'upper',diameter:16,height:2}}}),/não alcança/);
});

test('Lateral form · unproved slots, blind entries, altered links and unsafe fixture clearances fail closed',()=>{
 for(const patch of [{dxfProfileIds:[3]},{dxfProfileIds:[5]},{marginX:.2},{rotaryAngle:0},{jointType:'female'}])
  assert.throws(()=>generate(model,{...trace,...patch}));
 for(const patch of [{profilePassMode:'multiple'},{profileTabs:true},{profileWidth:1},{areaMode:'silhouette'}])
  assert.throws(()=>generate(model,{...contour,...patch}));
 const block={id:'clamp',name:'Clamp',type:'box',width:2,depth:2,height:10,x:-9,y:15,z:-6,clearance:0};
 for(const x of [-9,30,89])assert.throws(()=>generate(model,trace,null,{fixtures:[{...block,x}]}),/fixador/i);
 const result=generate(model,trace);
 for(const tamper of [r=>r.paths[1].pop(),r=>r.paths[0][1][2]++,r=>r.paths[1][2][0]=30,r=>r.pathDirectLinks=[false,true],
    r=>r.formLateral.channels[0][0][1]++,r=>r.formLateral.shifts[1][0]++,r=>r.p.marginX=5,r=>r.p.pathControl='continuous',
    r=>r.p.dxfProfileIds.reverse(),r=>r.p.safe=2,r=>r.p.formProfile.neck.height++,r=>r.limits.assumesClearedAbove=true,
    r=>r.origin.position[0]++,r=>r.p.tool='flat',r=>delete r.formLateral,r=>r.p.formProfile=mounted('lower')]){
  const bad=structuredClone(result);tamper(bad);
  assert.throws(()=>gcode(bad));
  assert.throws(()=>gcode(bad,{postProcessor:'estlcam'}));
  assert.throws(()=>motionPlan(bad));
  assert.throws(()=>programGcode(createProgram([{name:'Alterado',result:bad,toolNumber:34}])));
 }
});

test('Lateral form · G54 rounding, exact stops or synchronization, no Z change or rapid inside stock on every post',()=>{
 for(const originAxis of ['x+','x-','y+','y-'])for(const p of [trace,contour,upper]){
  const result=generate(model,{...p,originAxis,originRef:'custom',originX:7.1234,originY:3.4321,originZ:'custom',originZValue:-3.6789});
  const plan=motionPlan(result),program=createProgram([{name:'Lateral',result,toolNumber:34}]);
  for(const {id:postProcessor} of postProcessors){
   const opts={postProcessor,language:'en'};
   if(postProcessor==='masso'){
    assert.throws(()=>gcode(result,opts),/MASSO G3.*parada exata/);
    assert.throws(()=>programGcode(program,opts),/MASSO G3.*parada exata/);
    continue;
   }
   const code=gcode(result,opts),lines=code.split('\n');
   if(postProcessor==='estlcam')for(const nc of [code,programGcode(program,opts)]){
    const blocks=nc.split('\n').filter(line=>!line.startsWith('('));
    assert.equal(blocks.filter(b=>b==='M00').length,result.paths.length);
    assert.doesNotMatch(nc,/^G(?:4|61|64)\b/m);
    for(const [i,b] of blocks.entries())if(b==='M00'){
     assert.match(blocks[i-1],/^G1 X.* Y.* Z/);
     assert.match(blocks[i+1],/^G0 Z/);
    }
   }
   if(['mach3','mach4','linuxcnc'].includes(postProcessor))assert.match(code,/G54 G61/);
   if(postProcessor==='grbl')for(const [i,line] of lines.entries())if(/^(?:G[01]\s*)?[XYZ]/.test(line))assert.equal(lines[i+1],'G4 P0.01');
   const {start,moves}=ncMotionRecords(lines);
   assert.deepEqual(ncMotionRecords(programGcode(program,opts).split('\n')).moves,moves);
   assert.equal(moves.length,plan.segments.length);
   let a=fromWork(start,result.origin),rises=0;
   for(const [i,[mode,x,y,z,feed]] of moves.entries()){
    const b=fromWork([x,y,z],result.origin);
    assert.ok(b.every((n,k)=>Math.abs(n-plan.segments[i].b[k])<1e-7));
    if(a[2]!==b[2]){
     assert.ok(a[0]<-6.99||a[0]>86.99);
     assert.deepEqual(a.slice(0,2),b.slice(0,2));
     if(b[2]>a[2])rises++;
    }else if(b[2]<0){
     assert.equal(mode,'G1');assert.equal(feed,p.feed);
     if(p!==trace)assert.ok(Math.max(a[1],b[1])<-3.001);
    }else assert.ok(b[2]>=p.safe-.001);
    a=b;
   }
   assert.equal(rises,result.paths.length);
  }
 }
});

test('Lateral form · neighboring continuous operations cannot enable blending while a head is trapped',()=>{
 const straight=generate(model,{...trace,tool:'flat',formProfile:undefined,safe:12,toolNumber:13});
 const formed=generate(model,trace);
 const passes=[straight,formed,straight].map((result,i)=>({name:'Pass '+i,result,toolNumber:result.p.toolNumber}));
 const program=createProgram(passes);
 for(const postProcessor of ['mach3','mach4']){
  const code=programGcode(program,{postProcessor,language:'en'});
  const modes=code.split('\n').filter(l=>/^(G54 )?G6[14]\b/.test(l));
  assert.deepEqual(modes,['G54 G64','G54 G61','G54 G64']);
  const lateral=code.slice(code.indexOf('G54 G61'),code.lastIndexOf('G54 G64'));
  assert.match(lateral,/G0 Z12\.000\s+M5/);
  assert.equal(lateral.includes('G64'),false);
 }
});

test('Lateral form · guide on a partial margin edge exits laterally before moving Z, even when G54 is rotated',()=>{
 const p={...contour,originAxis:'y-',marginX:4,holderDiameter:24,holderLength:20};
 const r=generate(model,p),row=r.paths[0];
 assert.deepEqual(row.map(pt=>pt[1]),[-14,-3.002,-3.002,-14]);
 assert.ok(row.every(q=>q[2]===-10));
 const {start,moves}=ncMotionRecords(gcode(r).split('\n'));
 const exported=gcode(r,{postProcessor:'estlcam'}).split('\n');
 assert.deepEqual(ncMotionRecords(exported).moves,moves);
 assert.equal(exported.filter(b=>b==='M00').length,1);
 let a=fromWork(start,r.origin);
 for(const [mode,x,y,z] of moves){
  const b=fromWork([x,y,z],r.origin);
  if(a[2]!==b[2])assert.ok(a[1]<=-13.99&&b[1]<=-13.99);
  else if(a[2]<0)assert.ok(mode==='G1'&&Math.max(a[1],b[1])<=-3.001);
  a=b;
 }
 const clamp={id:'guide',name:'Clamp',type:'box',width:1,depth:1,height:2,x:80,y:-13,z:-9,clearance:0};
 assert.throws(()=>generate(model,p,null,{fixtures:[clamp]}),/fixador/i);
});

test('Lateral form · downstream remaining stock keeps the roof over a hidden recess and excludes the lower guide',()=>{
 const at=(parameters,x,y)=>{
  const grid={x0:x-.01,y0:y-.01,h:.02,nx:1,ny:1};
  return createRestStock(model,parameters,[{result:generate(model,parameters)}],grid).heights[0];
 };
 // At h=3 above the bottom face just the r=2 core is exposed. The
 // lower r=5 lobe must not make the overlying lip disappear.
 assert.ok(Math.abs(at({...trace,depth:3},40,15)+3)<1e-6);
 assert.equal(at({...trace,depth:3},40,18),0);
 // A 3 mm bearing is mounted below an 8 mm cutter. The lowest possible
 // cutting plane lies at Z-7, even when the tip reaches Z-10.
 assert.equal(minimumCutHeight(generate(model,contour)),-7);
 assert.equal(minimumCutHeight(generate(model,upper)),-10);
 const removed=at(contour,40,.2);
 assert.ok(removed<0&&removed>=-7);
});

test('Lateral form · project reopens with same geometry, mounting, verification and NC',()=>{
 for(const [name,parameters] of [['Reentrancia',trace],['Rolamento-superior',upper],['Rolamento-inferior',contour]]){
  const {toolNumber,formProfile}=parameters;
  const original=generate(model,parameters),saved=serializeProject({name,modelName:'Perfil.dxf',originalModel:model,
   rotation:[0,0,0],setup,draft:{parameters,toolNumber},operations:[{id:1,name,toolNumber,parameters}],tools:[{...tool,formProfile}]});
  const restored=parseProject(saved),rerun=generate(restored.originalModel,restored.operations[0].parameters);
  assert.deepEqual(rerun.p.formProfile,formProfile);
  assert.equal(toolSignature(rerun.p),toolSignature(parameters));
  assert.deepEqual(rerun.paths,original.paths);
  assert.equal(gcode(rerun),gcode(original));
  if(process.env.FORM_LATERAL_DEMOS)writeFileSync(process.env.FORM_LATERAL_DEMOS+'/Perfil-'+name+'.ofcam',saved);
 }
});
