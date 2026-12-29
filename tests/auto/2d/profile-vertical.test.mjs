import assert from 'node:assert/strict';
import test from 'node:test';
import {generate,gcode,gcodeLines,fromWork} from '../../../src/cam/engine.js';
import {validatedPathArcs} from '../../../src/cam/arc-motion.js';
import {motionPlan,sweptHeight} from '../../../src/simulation/simulation.js';
import {createProgram,programGcode,programGcodeLines} from '../../../src/postprocessors/program.js';
import {parseProject,serializeProject,validateOperationParameters} from '../../../src/projects/project.js';
import {readDXF,prepareDXFDrawing,dxfStockModel,dxfPaths} from '../../../src/importers/dxf.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';

const model={size:[40,30,5],triangles:[[0,0,0,40,0,0,40,30,0],[0,0,0,40,30,0,0,30,0],
 [0,0,-5,40,0,-5,40,30,-5],[0,0,-5,40,30,-5,0,30,-5]]};
const base={operation:'profile2d',profilePassMode:'vertical',tool:'flat',diameter:4,flute:12,reach:20,
 feed:950,plunge:135,rpm:12000,direction:'x',step:1,depth:2,allowance:.2,resolution:.4,meshMode:'adaptive',meshTolerance:.04,
 areaMode:'silhouette',silhouetteSide:'inside',margin:8,top:0,safe:6,limitTopRef:'stock-top',limitBottomRef:'model-bottom',
 originRef:'custom',originX:1.1234,originY:-2.3567,originAxis:'y+',originZ:'stock-top',profileWidth:0};
const plan=(patch={},m=model,context={})=>generate(m,{...base,...patch},undefined,{verticalProfileAuthorized:true,...context});
const points=[[4,4],[36,4],[36,26],[4,26]];
const cad={areaMode:'cad-profile',cadProfile:{matchKey:'window',z:0,points}};
const drawing=readDXF([0,'SECTION',2,'HEADER',9,'$INSUNITS',70,4,0,'ENDSEC',
 0,'SECTION',2,'ENTITIES',...[ [[0,0],[40,0],[40,30],[0,30]],points ].flatMap(loop=>
  [0,'LWPOLYLINE',90,4,70,1,...loop.flatMap(([x,y])=>[10,x,20,y])]),0,'ENDSEC',0,'EOF',''].join('\n'));
const dxf=dxfStockModel(prepareDXFDrawing(drawing,{name:'windows.dxf',unit:'mm',thickness:5}));
const windowDXF={areaMode:'dxf-profile',dxfProfileIds:[dxfPaths(dxf.dxf)[1].id]};
const near=(a,b,eps=1e-7)=>assert.ok(Math.abs(a-b)<eps,a+' vs '+b);
const xy=s=>Math.hypot(s.a[0]-s.b[0],s.a[1]-s.b[1]);
function checkLaps(result,expected){
 const {segments}=motionPlan(result);
 const cutting=segments.filter(s=>s.kind!=='rapid'&&s.kind!=='dwell');
 const [approach,...axial]=cutting.filter(s=>xy(s)<1e-8&&s.b[2]<s.a[2]);
 const oz=result.origin.position[2];
 const above=gap=>oz+Math.ceil((result.p.top+gap-oz)*1000-1e-8)/1000;
 assert.equal(approach,cutting[0]);
 assert.equal(approach.kind,'plunge');
 assert.equal(approach.feed,base.plunge);
 near(approach.a[2],above(2));
 near(approach.b[2],above(.002));
 assert.deepEqual(approach.b,axial[0].a);
 assert.equal(axial.length,expected.length);
 assert.equal(result.profile2d.cutLoops,expected.length);
 assert.ok(result.pathRampEnds.every(i=>i===0));
 for(const [i,move] of axial.entries()){
  near(move.b[2],expected[i]);
  assert.equal(move.feed,base.plunge);
  const lap=cutting.slice(cutting.indexOf(move)+1,axial[i+1]?cutting.indexOf(axial[i+1]):undefined);
  let angle=0;
  for(const s of lap){
   const x=s.a[0]-20,y=s.a[1]-15,u=s.b[0]-20,v=s.b[1]-15;
   angle+=Math.atan2(x*v-y*u,x*u+y*v);
   assert.equal(s.feed,base.feed);
   near(s.a[2],expected[i]);
   near(s.b[2],expected[i]);
  }
  near(Math.abs(angle),2*Math.PI);
  assert.deepEqual(lap.at(-1).b,move.b);
 }
 return segments;
}

test('internal DXF and STEP windows have one compensated lap per vertical plunge, including the final release',()=>{
 for(const [m,selection] of [[dxf,windowDXF],[model,cad]]){
  const result=plan(selection,m),segments=checkLaps(result,[-2,-4,-5]);
  for(const {b,kind} of segments)if(kind!=='rapid'){
   assert.ok(Math.min(b[0]-4,36-b[0],b[1]-4,26-b[1])>=2.2,'allowance and radius survive rotated, rounded G54');
  }
  assert.ok(segments.filter(s=>s.kind==='rapid').every(s=>s.b[2]>0));
  if(m!==dxf)continue;
  for(const postProcessor of ['mach3','mach4','grbl','linuxcnc','estlcam','masso']){
   const nc=gcode(result,{postProcessor});
   assert.doesNotMatch(nc,/SEMPRE EM RAMPA|RAMP ENTRY ONLY/);
   if(postProcessor==='mach3')assert.match(nc,/DESCIDA VERTICAL/);
   const {moves}=ncMotionRecords(nc.split('\n'));
   assert.equal(moves.length,segments.length,postProcessor);
   for(const [i,[mode,x,y,z,feed]] of moves.entries()){
    const s=segments[i];
    assert.equal(mode==='G0',s.kind==='rapid');
    assert.equal(feed,s.feed);
    fromWork([x,y,z],result.origin).forEach((v,j)=>near(v,s.b[j]));
   }
  }
 }
});

test('fractional stock top, G54 and step never repeat a layer or round below the authorized floor',()=>{
 const result=plan({top:.3001,originZ:'custom',originZValue:.4567,depth:2.0006,limitBottomRef:'spoilboard',limitBottomOffset:.2009});
 checkLaps(result,[-1.6993,-3.6993,-5.2003]);
 assert.ok(result.limits.bottom>=-5.2009);
 assert.equal(plan({depth:6}).profile2d.layers,1);
 assert.equal(plan({profileRampAngle:0}).profile2d.cutLoops,3);
 for(const profilePassMode of ['single','multiple','continuous']){
  const ramp=generate(model,{...base,profilePassMode,profileRampAngle:2});
  assert.ok(ramp.pathRampEnds.some(i=>i>0));
  assert.match(gcode(ramp),/SEMPRE EM RAMPA/);
 }
 assert.throws(()=>generate(model,{...base,profilePassMode:'multiple',profileRampAngle:0}));
});

test('rectangular and triangular tabs stay above the stock floor and a blocked seam cannot plunge',()=>{
 for(const profileTabShape of ['rectangular','triangular']){
  const result=plan({profileTabs:true,profileTabPosition:'manual',profileTabPoints:[[20,0]],profileTabShape,
   profileTabWidth:6,profileTabHeight:1,limitBottomRef:'spoilboard',limitBottomOffset:.2});
  const segments=motionPlan(result).segments.filter(s=>s.kind!=='rapid');
  const height=x=>Math.min(0,...segments.map(s=>sweptHeight(x,2.3,s.a,s.b,2,false)));
  assert.ok(height(20)>=-4);
  assert.ok(height(12)<-5.19);
  assert.ok(segments.filter(s=>s.feed===base.plunge).every(s=>xy(s)<1e-8));
 }
 assert.throws(()=>plan({profileTabs:true,profileTabPosition:'count',profileTabCount:5,profileTabWidth:140}),/espaço livre/);
});

test('round STEP windows use only horizontal arcs, with no link between separate profiles',()=>{
 const circle=x=>({points,matchKey:'circle-'+x,z:0,circle:{center:[x,15],radius:7}});
 const fixture={id:'post',name:'Post',type:'box',x:10,y:15,z:0,width:1,depth:1,height:2};
 const result=plan({areaMode:'cad-profile',cadProfiles:[circle(10),circle(30)]},model,{fixtures:[fixture]});
 assert.ok(result.fixtureReport.checkedSegments>0&&result.fixtureReport.linearCheckedSegments>0);
 assert.equal(result.profile2d.cutLoops,6);
 for(const [i,row] of result.paths.entries()){
  const arcs=validatedPathArcs(result,i,result.origin);
  if(i%2)assert.ok(arcs.length>0&&row.every(q=>q[2]===row[0][2]));
  else assert.equal(arcs.length,0);
 }
 assert.equal(result.pathContinuations.filter(v=>!v).length,2);
 assert.match(gcode(result),/\bG[23]\b/);
 const jumps=motionPlan(result).segments.filter(s=>s.kind==='rapid'&&xy(s)>0);
 assert.ok(jumps.length&&jumps.every(s=>s.a[2]===6&&s.b[2]===6));
});

test('vertical intent survives OFCAM without consent or stale motion',()=>{
 const p={...base,...windowDXF,verticalProfileAuthorized:true,flatDrillAuthorized:true};
 const project={name:'Window',modelName:'windows.dxf',originalModel:dxf,rotation:[0,0,0],setup:{},draft:{parameters:p,toolNumber:1},
  operations:[{id:1,name:'Window',toolNumber:1,parameters:p}],tools:[]};
 const text=serializeProject(project),opened=parseProject(text),saved=opened.operations[0].parameters;
 assert.doesNotMatch(text,/verticalProfileAuthorized|flatDrillAuthorized|verticalProfileProof/);
 assert.equal(saved.profilePassMode,'vertical');
 assert.equal(saved.profileRampAngle,undefined);
 assert.throws(()=>generate(dxf,p),/Para descer na vertical, escolha/);
 assert.throws(()=>generate(dxf,saved,undefined,{flatDrillAuthorized:true}),/Para descer na vertical, escolha/);
 const result=plan(p,dxf);
 assert.equal(Object.hasOwn(result.p,'verticalProfileAuthorized'),false);
 assert.equal(Object.hasOwn(result.p,'flatDrillAuthorized'),false);
 checkLaps(plan(saved,opened.originalModel),[-2,-4,-5]);
 for(const patch of [{tool:'ball'},{plunge:null},{profileWidth:1},{profileRampStep:.5}])
  assert.throws(()=>validateOperationParameters({...saved,...patch},4));
});

test('unsafe tool, setup, reach, entry, clearance or fixture fails closed',()=>{
 for(const patch of [{tool:'ball'},{tool:'bull',cornerRadius:.5},{tool:'tapered-flat',taperAngle:4},{profileWidth:1},
  {profileRampStep:1},{profileFinishTurns:1},{areaMode:'model-lines'},{leads:{enabled:true}},{rotaryAngle:0},{assemblyIds:['A']},
  {limitBottomRef:undefined},{limitTopOffset:-.0001},{limitBottomOffset:-.01},{limitBottomRef:'spoilboard',limitBottomOffset:0},
  {feed:0},{plunge:undefined},{depth:0},{depth:.0001},{flute:3},{reach:5},{flute:5,shankDiameter:7},{flute:5,reach:5,holderDiameter:12},
  {...cad,cadProfile:{...cad.cadProfile,circle:{center:[20,15],radius:2}}}
 ])assert.throws(()=>plan(patch),undefined,JSON.stringify(patch));
 assert.throws(()=>plan({}, {...model,assemblyParts:[]}));
 const clamp={id:'clamp',name:'Clamp',type:'box',x:2.3,y:15,z:0,width:3,depth:3,height:7};
 assert.throws(()=>plan({},model,{fixtures:[clamp]}),/fixador|colis/i);
 const clear=plan({},model,{fixtures:[{...clamp,x:20}]});
 assert.ok(clear.p.safe>7);
 assert.doesNotThrow(()=>gcode(clear));
});

test('preflight rejects altered paths, parameters, arcs and shortcuts before the first NC line',()=>{
 const result=plan(),other=plan({safe:8}),program=r=>createProgram([{result:other,toolNumber:1},{result:r,toolNumber:1}]);
 assert.doesNotThrow(()=>programGcode(program(result)));
 for(const change of [r=>r.paths[0][1][0]++,r=>r.paths[1].pop(),r=>r.pathFeeds[0]=950,r=>r.p.plunge=950,
  r=>r.pathContinuations[2]=false,r=>r.pathArcs[1].push({}),r=>r.pathEntryHeights[0]=-1,r=>r.pathMicroLifts=[],
  r=>r.p.profilePassMode='multiple',r=>r.limits.bottom--,r=>delete r.verticalProfileProof]){
  const r=structuredClone(result);
  change(r);
  assert.throws(()=>gcodeLines(r).next(),/alterado/);
  assert.throws(()=>programGcodeLines(program(r)).next(),/alterado/);
 }
});

test('DXF partial ramps round-trip without granting a vertical choice',()=>{
 const p={...base,...windowDXF,profilePassMode:'multiple',profileRampAngle:25};
 const project={name:'Window',modelName:'windows.dxf',originalModel:dxf,rotation:[0,0,0],setup:{},draft:{parameters:p,toolNumber:1},
  operations:[{id:1,name:'Window',toolNumber:1,parameters:p}],tools:[]};
 const opened=parseProject(serializeProject(project)),saved=opened.operations[0].parameters;
 assert.equal(saved.profileRampAngle,25);
 assert.equal(gcode(generate(dxf,p)),gcode(generate(opened.originalModel,saved)));
 assert.throws(()=>generate(dxf,{...p,profileRampAngle:90},null,{verticalProfileAuthorized:true}));
});
