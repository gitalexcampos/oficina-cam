import assert from 'node:assert/strict';
import {verifyAdaptive2DMoves} from '../../../src/cam/adaptive/adaptive-2d.js';
import {adaptive2DPlanarFloor} from '../../../src/cam/adaptive/adaptive-2d-floor.js';
import {generate,gcode,fromWork} from '../../../src/cam/engine.js';
import {programGcode} from '../../../src/postprocessors/program.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {Simulation,motionPlan} from '../../../src/simulation/simulation.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';
import {dxfPaths,dxfStockModel,prepareDXFDrawing,readDXF} from '../../../src/importers/dxf.js';
import {fixture,fixedWithSharedEntry,outer,sweptIndex,xy} from '../../helpers/adaptive-2d-benchmark-fixtures.mjs';
const r=2;
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';

function measure(result,islands){
 const motion=motionPlan(result),levels=result.adaptive2d.layers,stocks=new Map(levels.map(z=>[z,sweptIndex()]));
 let peak=0;
 for(const m of motion.segments){
  if(Math.abs(m.a[2]-m.b[2])>1e-9||xy(m.a,m.b)<1e-9||!stocks.has(m.b[2]))continue;
  assert.notEqual(m.kind,'rapid');
  const stock=stocks.get(m.b[2]),a=m.a,b=m.b;
  if(m.feed!==result.p.plunge){
   const h=Math.atan2(b[1]-a[1],b[0]-a[0]),n=Math.ceil(xy(a,b)/.075);
   for(let i=0;i<n;i++){
    const t=(i+.5)/n,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t;let load=0;
    for(let j=0;j<90;j++){const angle=h+Math.PI*((j+.5)/90-.5);if(!stock.has(x+r*Math.cos(angle),y+r*Math.sin(angle)))load+=2;}
    peak=Math.max(peak,load);
   }
  }
  stock.add(a,b);
 }
 const guard=2.203,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 let missing=0;
 for(const stock of stocks.values())for(let y=.075;y<20;y+=.15)for(let x=.075;x<25;x+=.15){
  let qx=clamp(x,guard,25-guard),qy=clamp(y,guard,20-guard);
  if(islands.length){
   const dx=qx-clamp(qx,12,17),dy=qy-clamp(qy,7,13),d=Math.hypot(dx,dy);if(!d)continue;
   if(d<guard){qx+=dx*(guard/d-1);qy+=dy*(guard/d-1);}
  }
  if(Math.hypot(qx-x,qy-y)<=2+1e-8&&!stock.has(x,y,.24))missing++;
 }
 return {peak,time:motionPlan(result,defaultMachineProfile()).duration,nominalTime:motion.duration,missing};
}

assert.throws(()=>verifyAdaptive2DMoves({
 start:[7,8,0],engagementTargetDegrees:60,
 moves:[{kind:'entry-transit',to:[7,8,-1.3]},{kind:'link',to:[16,8,-1.3]}],
},{outer,islands:[]},{center:[7,8],radius:3.9},r),/ligação ou descida/);

// Collapse a straight, cleared run and preserve a one-micron change of direction.
{
 const start=[7,8,-1.3],straight=[7.3,8,-1.3],end=[7.6,8,-1.3],corner=[7.9,8.001,-1.3];
 const moves=[{kind:'entry-transit',to:start},...[straight,end,corner].map(to=>({kind:'link',to}))];
 const verified=verifyAdaptive2DMoves({start,moves,engagementTargetDegrees:60},{outer,islands:[]},{center:[7,8],radius:3.9},r,{certifyStraight:()=>true});
 assert.deepEqual(verified.map(move=>move.to),[start,end,corner]);
}

{
 const start=[7,8,4],zLevels=[-1,-2,-3],pilot={center:[7,8],radius:3.9};
 const moves=[],layers=[];
 for(const z of zLevels){
  const firstMove=moves.length;
  moves.push({kind:'rapid',to:start},{kind:'entry-approach',to:[7,8,z+1]},
   {kind:'helix-floor',to:[7,8,z]},{kind:'entry-transit',to:[7,8,z]},
   {kind:'cut',to:[7.3,8,z],continuousEngagement:true},
   {kind:'cut',to:[7.6,8,z],continuousEngagement:true},
   {kind:'link',to:[7,8,z]},{kind:'retract',to:start});
  layers.push({z,firstMove,moveCount:moves.length-firstMove});
 }
 const plan={start,moves,layers,engagementTargetDegrees:60};
 let straightChecks=0;
 const options={certifyStraight:()=>{straightChecks++;return true;},compactCertifiedCuts:true};
 const verify=(plan,reusePlanarLayers)=>verifyAdaptive2DMoves(plan,{outer,islands:[]},pilot,r,{...options,reusePlanarLayers});
 const original=verify(plan,false),originalChecks=straightChecks;
 straightChecks=0;
 assert.deepEqual(verify(plan,true),original,'identical rounded planar proof produces the same complete motion');
 assert.ok(straightChecks>0&&straightChecks<originalChecks,'identical layers reuse the proved straight cuts');
 const changed=structuredClone(plan);
 changed.moves[layers[1].firstMove+5].to[0]=16;
 for(const reuse of [false,true])assert.throws(()=>verify(changed,reuse),/engajamento verificado/);
 const changedClearance=structuredClone(plan);
 changedClearance.moves[layers[1].firstMove+7].to=[7,8,5];
 assert.deepEqual(verify(changedClearance,true),verify(changedClearance,false),'a different retract height is never replaced by the repeated one');
}

for(const island of [false,true]){
 const {model,p,islands}=fixture(island),result=generate(model,p,undefined,{adaptive2dStrategy:'transfers'}),simulation=motionPlan(result);
 assert.deepEqual(result.adaptive2d.layers,[-1.3,-2]);
 assert.deepEqual(result.adaptive2d.entryCenter,p.areaCavities[0].seed,'an already safe click keeps its helix');
 assert.equal(result.adaptive2d.relocatedEntry,false);
 assert.equal(result.adaptive2d.circularCuts,0,'the transfer baseline keeps its original pattern');
 assert.ok(result.adaptive2d.cuttingTransfers>0,'fixture must exercise stock-aware cutting transfers');
 const xyRapids=motion=>motion.segments.filter(move=>move.kind==='rapid'&&xy(move.a,move.b)>1e-7).length;
 const previous=generate(model,p,undefined,{adaptive2dStrategy:'shortened'});
 assert.ok(xyRapids(simulation)<xyRapids(motionPlan(previous)),'stock-aware cutting transfers reduce XY rapids');
 assert.equal(result.pathRampEnds.filter(Boolean).length,2);
 const playback=new Simulation(result);
 while(!playback.advance(playback.plan.duration,100000,Infinity)){ /* Finish stock replay. */ }
 const {stock}=playback,stockHeight=(x,y)=>stock.heights[Math.floor(y/stock.dy)*stock.nx+Math.floor(x/stock.dx)];
 assert.ok(stock.removed>0);
 assert.equal(stockHeight(7,8),-2);
 if(island)assert.equal(stockHeight(14,10),0);
 assert.ok(simulation.segments.some(m=>m.kind==='cut'&&m.feed===p.feed&&m.a[2]===m.b[2]&&xy(m.a,m.b)>0));
 assert.ok(simulation.segments.some(m=>m.kind==='ramp'&&m.b[2]<m.a[2])||simulation.segments.some(m=>m.feed===p.plunge&&xy(m.a,m.b)>0&&m.b[2]<m.a[2]));
 const links=result.adaptive2d.clearedLinks;
 assert.ok(links.length>0,'fixture must exercise a verified cleared link');
 const linkedSegments=links.map(({path,point})=>simulation.segments.find(m=>m.pathIndex===path&&m.pointIndex===point));
 assert.ok(linkedSegments.every(m=>m?.kind==='cut'&&m.a[2]===m.b[2]&&m.feed===p.feed&&xy(m.a,m.b)>0));
 for(const postProcessor of ['mach3','grbl','linuxcnc']){
  const lines=gcode(result,{postProcessor}).split('\n'),nc=ncMotionRecords(lines);
  assert.equal(lines.includes('G54 G61'),postProcessor!=='grbl');
  const program={operations:[{result,toolNumber:1,name:'Experimental Adaptive 2D'}],toolChanges:0};
  assert.deepEqual(ncMotionRecords(programGcode(program,{postProcessor}).split('\n')).moves,nc.moves);
  assert.equal(nc.moves.length,simulation.segments.length,postProcessor);
  for(const [i,[kind,...move]] of nc.moves.entries()){
   const m=simulation.segments[i],point=fromWork(move.slice(0,3),result.origin);
   assert.ok(point.every((v,j)=>Math.abs(v-m.b[j])<1e-7));
   assert.equal(kind==='G0',m.kind==='rapid');
   if(kind==='G0'&&xy(m.a,m.b)>1e-7)assert.equal(m.b[2],4,'only safe-plane XY rapids');
   if(kind!=='G0')assert.equal(move[3],m.feed);
  }
 }
 const fixed=fixedWithSharedEntry(model,p,result,islands),a=measure(result,islands),f=measure(fixed,islands);
 console.log(JSON.stringify({island,adaptive:a,fixed:f}));
 assert.ok(a.peak<=60);assert.equal(a.missing,0);assert.equal(f.missing,0);
 if(!island){
  const project={name:'Experimental',modelName:'Pocket',originalModel:model,rotation:[0,0,0],setup:{},draft:{parameters:p,toolNumber:1},operations:[{id:1,name:'Experimental',toolNumber:1,parameters:p}],tools:[]};
  const opened=parseProject(serializeProject(project));
  assert.equal(opened.operations[0].parameters.operation,'adaptive2d');
  assert.equal(gcode(generate(opened.originalModel,opened.operations[0].parameters,undefined,{adaptive2dStrategy:'transfers'})),gcode(result));
  assert.throws(()=>generate({...model,triangles:[...model.triangles,[6,7,0,8,7,0,7,9,0]]},p),/intercepta/);
  const fixture={id:'clamp',name:'Clamp',type:'box',x:9,y:8,z:0,width:1,depth:1,height:2,clearance:.25};
  assert.throws(()=>generate(model,p,undefined,{fixtures:[fixture]}),/fixador|Clamp/i);
 }
}
{
 const {model,p}=fixture(false),cavity=p.areaCavities[0];
 const compactPocket=(side,seed)=>{
  const scale=(value,axis)=>axis<2?value*side/model.size[axis]:value;
  const compact={...model,size:[side,side,model.size[2]],triangles:model.triangles.map(triangle=>triangle.map((v,i)=>scale(v,i%3)))};
  const parameters={...p,step:1.6,depth:2,adaptive2dCircular:true,areaCavities:[{...cavity,
   loops:cavity.loops.map(loop=>loop.map(point=>point.map(scale))),bounds:{min:[0,0],max:[side,side]},seed}]};
  return {compact,parameters};
 };
 const {compact,parameters}=compactPocket(14,[2.5,7]);
 const smaller=compactPocket(7.5,[3.75,3.75]);
 const smallerResult=generate(smaller.compact,{...smaller.parameters,depth:1});
 assert.equal(smallerResult.adaptive2d.smallerEntry,true);
 assert.ok(smallerResult.adaptive2d.entryOrbitDiameter>0&&smallerResult.adaptive2d.entryOrbitDiameter<3.8);
 assert.deepEqual(smallerResult.adaptive2d.layers,[-1,-2]);
 const narrow=compactPocket(4.2,[2.1,2.1]);
 assert.throws(()=>generate(narrow.compact,narrow.parameters),/Não foi encontrado espaço para uma entrada em hélice na cavidade selecionada/);
 const operation={id:1,name:'Circular Adaptive 2D',toolNumber:1,parameters};
 const project={name:'Circular adaptive',modelName:'Pocket',originalModel:compact,rotation:[0,0,0],setup:{},draft:{parameters,toolNumber:1},operations:[operation],tools:[]};
 const reopened=parseProject(serializeProject(project));
 assert.equal(reopened.operations[0].parameters.adaptive2dCircular,true);
 const before=generate(compact,parameters),after=generate(reopened.originalModel,reopened.operations[0].parameters);
 assert.ok(before.adaptive2d.flowCuts>0&&before.adaptive2d.flowLength>0,'default planner follows the remaining stock with the requested optimal load');
 assert.ok(Math.abs(before.adaptive2d.engagementTargetDegrees-78.46304096718453)<1e-8);
 assert.equal(before.adaptive2d.relocatedEntry,true);
 assert.ok(before.adaptive2d.entryCenter.every(value=>Math.abs(value-7)<.04));
 assert.deepEqual(before.p.areaCavities[0].seed,[2.5,7],'automatic entry keeps the saved selection');
 assert.deepEqual(before.adaptive2d.entryCenter,after.adaptive2d.entryCenter);
 assert.equal(gcode(before),gcode(after));
}
{
 const {model,p}=fixture(false),cavity=p.areaCavities[0];
 const rect=(x0,x1,z)=>[[x0,0,z,x1,0,z,x1,20,z],[x0,0,z,x1,20,z,x0,20,z]];
 const blind={...model,size:[25,20,4],triangles:[...model.triangles,...rect(0,25,-4)]};
 const bounded=generate(blind,{...p,step:1.6,depth:2});
 assert.equal(bounded.adaptive2d.floorZ,-2.2);
 assert.equal(bounded.adaptive2d.effectiveBottom,-2);
 assert.equal(bounded.limits.bottom,-2.2);
 assert.equal(bounded.p.limitBottomRef,'model-bottom','the programmed reference is preserved');
 assert.ok(bounded.paths.flat().every(point=>point[2]>=-2-1e-9));
 const manual=generate(blind,{...p,step:1.6,depth:2,limitBottomRef:'model-top',limitBottomOffset:-1.2});
 assert.equal(manual.adaptive2d.floorZ,null);
 assert.equal(manual.adaptive2d.effectiveBottom,-1);
 const stepped={...blind,triangles:[...rect(0,12,-2.2),...rect(12,25,-3.2),...rect(0,25,-4)]};
 assert.equal(adaptive2DPlanarFloor(stepped,cavity,-4),null,'a local ledge must not be identified as the whole floor');
 assert.throws(()=>generate(stepped,{...p,step:1.6,depth:2}),/STL bloqueia a entrada em hélice na profundidade pedida/);
}
console.log('PASS: experimental adaptive save/reopen, stock-following default, blocked entry, same-entry comparison and three-post simulation parity.');

{
 const {model,p}=fixture(true),machine={...defaultMachineProfile(),
  axes:{x:{maxFeed:1300,acceleration:90},y:{maxFeed:1900},z:{acceleration:110}}};
 const parameters={...p,originAxis:'y+',safe:12,step:1.6,depth:2};
 const before=generate(model,parameters,undefined,{machine,adaptive2dStrategy:'flow'});
 const linked=generate(model,parameters,undefined,{machine});
 assert.equal(linked.adaptive2d.flowCuts,before.adaptive2d.flowCuts);
 assert.equal(linked.adaptive2d.flowLength,before.adaptive2d.flowLength);
 assert.ok(linked.paths.length<before.paths.length);
 assert.ok(motionPlan(linked,machine).duration<motionPlan(before,machine).duration);
 const replay=measure(linked,fixture(true).islands);
 assert.equal(replay.missing,0);
 assert.ok(replay.peak<=linked.adaptive2d.engagementTargetDegrees);
 const motion=motionPlan(linked,machine).segments.filter(move=>move.kind!=='dwell');
 for(const postProcessor of ['mach3','grbl','linuxcnc']){
  const {start,moves}=ncMotionRecords(gcode(linked,{postProcessor}).split('\n'));
  assert.deepEqual(fromWork(start,linked.origin),motion[0].a);
  assert.equal(moves.length,motion.length);
  moves.forEach(([code,x,y,z],i)=>{
   assert.equal(code,motion[i].kind==='rapid'?'G0':'G1');
   assert.deepEqual(fromWork([x,y,z],linked.origin),motion[i].b);
  });
 }
 const xyScale=2.5,wide={size:[model.size[0]*xyScale,model.size[1]*xyScale,model.size[2]],
  triangles:model.triangles.map(triangle=>triangle.map((v,i)=>i%3===2?v:v*xyScale))};
 const scale=xy=>xy.map(v=>v*xyScale),[cavity]=parameters.areaCavities;
 const wideParameters={...parameters,meshTolerance:.33,areaCavities:[{...cavity,seed:scale(cavity.seed),
  loops:cavity.loops.map(loop=>loop.map(scale)),bounds:{min:scale(cavity.bounds.min),max:scale(cavity.bounds.max)}}]};
 const best=generate(wide,wideParameters,undefined,{machine});
 assert.ok(best.adaptive2d.layoutsCompared>=2,'the wide pocket independently verifies multiple layouts');
 assert.deepEqual(best.p.areaCavities[0].seed,wideParameters.areaCavities[0].seed,'comparison preserves the selected geometry');
 assert.equal(best.adaptive2d.engagementTargetDegrees,linked.adaptive2d.engagementTargetDegrees);
}
console.log('PASS: faster stock-cleared links with asymmetric machine axes, all-post parity and validated alternative entries in a wide pocket.');

{
 const {model,p}=fixture(true),cavity=p.areaCavities[0];
 const shifted=point=>[point[0]+32,point[1]];
 const shiftedCavity={...cavity,loops:cavity.loops.map(loop=>loop.map(shifted)),seed:shifted(cavity.seed),
  bounds:{min:shifted(cavity.bounds.min),max:shifted(cavity.bounds.max)}};
 const twoPockets={size:[57,20,2.2],triangles:[...model.triangles,...model.triangles.map(t=>t.map((v,i)=>i%3===0?v+32:v))]};
 const parameters={...p,step:1.6,depth:2,areaCavities:[cavity,shiftedCavity]};
 const result=generate(twoPockets,parameters);
 assert.equal(result.adaptive2d.regionCount,2);
 assert.equal(result.pathRampEnds.filter(Boolean).length,2);
 assert.ok(result.adaptive2d.clearedLinks.some(link=>result.paths[link.path][0][0]>32));
 const transition=motionPlan(result).segments.find(move=>move.a[0]<25&&move.b[0]>32);
 assert.equal(transition?.kind,'rapid');
 assert.equal(transition.a[2],p.safe);
 assert.equal(transition.b[2],p.safe);
 const single=generate(model,{...parameters,areaCavities:[cavity]});
 assert.deepEqual(result.paths.slice(0,single.paths.length),single.paths,'the first mesh cavity retains the existing path');

 const blind={...model,size:[25,20,4]};
 for(const [areaMode,extra] of [['faces',{areaFaces:[1,2]}],['silhouette',{silhouetteSide:'inside'}],['stock',{}]]){
  const part=areaMode==='faces'?blind:model;
  const path=generate(part,{...parameters,areaMode,areaCavities:[],...extra});
  assert.equal(path.adaptive2d.geometrySource,areaMode);
  assert.equal(path.adaptive2d.effectiveBottom,-2);
  assert.ok(path.paths.flat().every(([x,y])=>Math.hypot(x-Math.max(12,Math.min(17,x)),y-Math.max(7,Math.min(13,y)))>=2.202-1e-9));
 }
 const island={size:[12,12,2.2],triangles:[[0,0,0,12,0,0,12,12,0],[0,0,0,12,12,0,0,12,0]]};
 const outerPath=generate(island,{...parameters,areaMode:'silhouette',silhouetteSide:'outside',marginX:10,marginY:10,areaCavities:[]});
 assert.equal(outerPath.adaptive2d.geometrySource,'silhouette-outside');
 assert.ok(outerPath.paths.flat().every(([x,y])=>Math.hypot(x-Math.max(0,Math.min(12,x)),y-Math.max(0,Math.min(12,y)))>=2.202-1e-9));
}

{
 const {p}=fixture(false);
 const document=[0,'SECTION',2,'ENTITIES',0,'CIRCLE',10,10,20,10,40,10,0,'ENDSEC',0,'EOF'].join('\n');
 const model=dxfStockModel(prepareDXFDrawing(readDXF(document),{unit:'mm',thickness:4,name:'circle.dxf'}));
 const [profile]=dxfPaths(model.dxf);
 const parameters={...p,step:1.6,depth:2,areaMode:'dxf-profile',areaCavities:[],dxfProfileIds:[profile.id],contourDepthMode:'fixed',contourDepth:1.4};
 const cut=generate(model,parameters);
 assert.equal(cut.adaptive2d.geometrySource,'dxf');
 assert.deepEqual(cut.adaptive2d.layers,[-1.4]);
 assert.ok(cut.paths.flat().every(([x,y])=>Math.hypot(x-10,y-10)<=7.8));
 assert.equal(generate(model,{...parameters,contourDepthMode:'model'}).adaptive2d.effectiveBottom,-4);
 assert.throws(()=>generate(model,{...parameters,contourDepth:4.5}),/excede o limite inferior/);
}
console.log('PASS: adaptive geometry modes, original mesh cavity path, separate pocket entries and safe travel, projected island clearance and vector depths.');
