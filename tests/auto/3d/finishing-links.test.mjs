import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import initializeOCCT from 'occt-import-js';
import {convertCADMesh} from '../../../src/importers/model-import.js';
import {exportBinarySTL} from '../../../src/importers/stl-export.js';
import {generate,gcode,fromWork,parseSTL,pathDirectLink} from '../../../src/cam/engine.js';
import {detectCavity} from '../../../src/cam/3d/cavity.js';
import {validatedParallelLoop} from '../../../src/cam/3d/parallel-loops.js';
import {motionPlan,simulationTimingSummary,createStock,removeSweep} from '../../../src/simulation/simulation.js';
import {analyzeFixtureCollisions} from '../../../src/safety/fixtures.js';
import {leadErrors,leadGeometryKey} from '../../../src/cam/leads/options.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';
import {plate} from '../../helpers/roughing-3d-lead-model.mjs';

const base={tool:'ball',diameter:2,flute:12,reach:26,shankDiameter:2,step:.5,depth:.5,feed:800,plunge:150,rpm:15000,
 safe:8,top:0,marginX:0,marginY:0,direction:'x',originRef:'model',originZ:'model-top',resolution:.25,
 meshTolerance:.05,meshMode:'adaptive',pathControl:'continuous',allowance:.05,limitTopRef:'stock-top',
 limitTopOffset:0,limitBottomRef:'model-bottom',limitBottomOffset:0,areaMode:'stock'};
const zLevel={...base,operation:'zContour',zPrecleared:true,meshTolerance:.15,
 limitTopOffset:-.75,limitBottomRef:'stock-top',limitBottomOffset:-7.75};
const parallel={...base,operation:'parallel'};
const scallop={...base,operation:'scallop',zPrecleared:true,scallopHeight:.06,zSlopeMax:45};
const machine=defaultMachineProfile();
const options={optimizeTransfers:true,reduceFragments:true};
const run=(model,p,leads={},context={})=>generate(model,{...p,leads:{enabled:true,...leads}},undefined,{machine,...context});
let occt;
async function step(name){
 occt??=await initializeOCCT();
 const data=readFileSync(new URL('../../fixtures/'+name,import.meta.url));
 return convertCADMesh(occt.ReadStepFile(data,{linearUnit:'millimeter',linearDeflectionType:'absolute_value',
  linearDeflection:.05,angularDeflection:.25}),{cadTessellationToleranceMM:.05});
}

async function cone(){
 const {model,translationMM}=await step('z-contour-cone.step');
 const face=model.cadFaceRanges.find(({first,last})=>{
  const heights=model.triangles.slice(first,last+1).flatMap(t=>[t[2],t[5],t[8]]);
  return Math.max(...heights)===0&&Math.min(...heights)===-8;
 });
 assert.ok(face);
 const stl=parseSTL(exportBinarySTL(model));
 return {model,stl,center:translationMM.slice(0,2),p:{...zLevel,areaMode:'faces',cadFaces:[face.id]},
  region:{...zLevel,zRegion:[[4,4],[30,30]]}};
}

function islandPocket(){
 const triangles=[];
 const quad=(a,b,c,d)=>triangles.push([...a,...b,...c],[...a,...c,...d]);
 const rect=(x,y,z)=>[[x,y,z],[30-x,y,z],[30-x,24-y,z],[x,24-y,z]];
 function sides(a,b){a.forEach((q,i)=>quad(q,a[(i+1)%4],b[(i+1)%4],b[i]));}
 sides(rect(0,0,0),rect(0,0,-6));sides(rect(0,0,0),rect(3,3,0));
 sides(rect(3,3,0),rect(3,3,-4));sides(rect(3,3,-4),rect(12,10,-4));
 sides(rect(12,10,-4),rect(12,10,0));quad(...rect(12,10,0));quad(...rect(0,0,-6).reverse());
 const model={size:[30,24,6],triangles},areaCavities=[detectCavity(model,{x:8,y:8})];
 assert.equal(areaCavities[0].loops.length,2);
 return {model,selection:{areaMode:'cavity',areaCavities}};
}

// Replay the posted coordinates with an independent modal reader. Exercise
// both XY dog-leg extremes for low rapids against material present *then*.
// Neither the planner's counters nor the final height map proves this alone.
function replay(result,quality='standard'){
 const nc=gcode(result,{postProcessor:'mach3'});
 assert.match(nc,/\bG64\b/);
 const {moves,start}=ncMotionRecords(nc.split('\n')),sim=motionPlan(result);
 assert.equal(moves.length,sim.segments.length);
 const stock=createStock(result,{quality}),segments=[],edges=new Map();
 const key=(a,b,f)=>[...a,...b,f].map(v=>v.toFixed(7)).join(',');
 let a=fromWork(start,result.origin),lifts=0;
 const rapid=(u,v)=>{
  const before=stock.removed;
  removeSweep(stock,u,v,result.p);
  assert.ok(stock.removed-before<1e-7,'a rapid sweeps uncleared stock: '+JSON.stringify({u,v}));
 };
 for(const [i,[mode,x,y,z,f]] of moves.entries()){
  const b=fromWork([x,y,z],result.origin),s=sim.segments[i];
  assert.equal(mode,s.kind==='rapid'?'G0':'G1');
  assert.ok(b.every((value,k)=>Math.abs(value-s.b[k])<=.000501),'NC endpoint '+i);
  if(mode==='G0'){
   if(b[2]>a[2]+1e-8)lifts++;
   rapid(a,b);
   if(Math.abs(a[0]-b[0])>1e-8&&Math.abs(a[1]-b[1])>1e-8&&a[2]<stock.maxInitialHeight){
    for(const elbow of [[a[0],b[1],a[2]],[b[0],a[1],a[2]]]){rapid(a,elbow);rapid(elbow,b);}
   }
  }else{
   assert.ok(Math.abs(f-s.feed)<.001);
   removeSweep(stock,a,b,result.p);
   if(s.kind==='cut'){
    const id=key(a,b,f);
    edges.set(id,1+(edges.get(id)??0));
   }
  }
  segments.push({...s,a,b});a=b;
 }
 return {segments,edges,stock,lifts};
}
function compare(before,after,profile=machine,quality='standard'){
 const a=replay(before,quality),b=replay(after,quality);
 const first=simulationTimingSummary(before,profile).duration,last=simulationTimingSummary(after,profile).duration;
 assert.ok(last<=first+1e-6,'no increase in total machine time');
 for(const [edge,count] of a.edges)assert.ok(b.edges.get(edge)>=count,'missing directed feed move '+edge);
 assert.equal(a.stock.heights.length,b.stock.heights.length);
 assert.ok(b.stock.heights.every((height,i)=>height<=a.stock.heights[i]+1e-7),'lost coverage');
 assert.ok(b.lifts<=a.lifts);
 const report=after.finishingLinks;
 assert.ok(report);
 assert.equal(report.avoidedRetracts,a.lifts-b.lifts);
 assert.ok(a.edges.size&&b.edges.size);
 assert.ok(Math.abs(first-last-report.savedSeconds)<.005,'savings reflect the complete cycle');
 if(after.scallop){
  assert.equal(after.scallop.covered,before.scallop.covered);
  for(const key of ['p95','max'])assert.ok(after.finishingLeads.scallopCheck[key]<=before.scallop[key]+1e-7);
 }
 return {a,b,first,last,report};
}

function coneClearance(segments,center,allowance){
 // At tip z, centre z+1, the sphere must clear an analytic 60° cone
 // of top radius 12 at z=0. Distance to its side is concave on
 // each G1 line and the minimum therefore occurs at an endpoint.
 for(const {a,b} of segments)for(const [x,y,z] of [a,b]){
  const gap=(12+(z+1)/Math.sqrt(3)-Math.hypot(x-center[0],y-center[1]))*Math.sin(Math.PI/3)-1;
  assert.ok(Math.min(gap,z+8)>=allowance-.001,'conical surface or floor gouged');
 }
}

const bridge={type:'box',name:'Bridge clamp',id:'bridge',x:36,y:15,z:0,height:4,width:3,depth:30,rotation:0,clearance:.5,diameter:3};
const clamped={machine:{...machine,holderDiameter:10,holderLength:10},fixtures:[bridge]};
function pockets(){
 const model=plate();
 return {model,selection:{areaMode:'cavity',areaCavities:[15,57].map(x=>detectCavity(model,{x,y:15}))}};
}
const explicit={match:false,in:{length:.3,radius:.25,vertical:.2,angle:90},out:{length:.2,radius:.17,vertical:.12,angle:60,side:'right'}};
function rejectEdit(result,edit){
 const edited=structuredClone(result);
 edit(edited);
 for(const consumer of [gcode,motionPlan])assert.throws(()=>consumer(edited),{message:leadErrors.changed});
}

test('3D finishing · disabled switches preserve existing output and cannot affect other operations',()=>{
 const {model,selection}=pockets();
 for(const operation of [parallel,zLevel,scallop]){
  const p={...operation,...selection},before=run(model,p,explicit);
  const after=run(model,p,{...explicit,optimizeTransfers:false,reduceFragments:false});
  assert.deepEqual(after.paths,before.paths);
  assert.deepEqual(after.p.leads,before.p.leads);
  assert.deepEqual(after.leadMarkers,before.leadMarkers);
  assert.equal(after.finishingLinks,undefined);
  assert.equal(gcode(after),gcode(before));
  const plain=generate(model,p),disabled=run(model,p,{enabled:false,...options});
  assert.equal(gcode(disabled),gcode(plain));
  for(const key of Object.keys(options)){
   assert.throws(()=>run(model,p,{[key]:'false'}),{message:leadErrors.invalid});
   assert.throws(()=>run(model,{...base,operation:'face'},{[key]:true}),{message:leadErrors.unsupported});
  }
 }
});

test('STEP cone · lower transfers preserve the selected seam, explicit lead shapes and every finishing move',async()=>{
 const {model,p,center}=await cone();
 const row=run(model,p).paths[0],[x,y]=row[Math.floor(row.length/2)];
 const leads={...explicit,entry:{mode:'preferred',kind:'point',x,y,id:leadGeometryKey(p)}};
 const before=run(model,p,leads),after=run(model,p,{...leads,optimizeTransfers:true});
 const {a,b,report,first,last}=compare(before,after,machine,'detail');
 assert.ok(report.transfers>0&&first>last);
 assert.equal(report.joins,0);
 assert.equal(a.lifts,b.lifts);
 assert.deepEqual(after.paths,before.paths);
 assert.deepEqual(after.leadMarkers,before.leadMarkers);
 assert.ok(before.finishingLeads.seams>0&&before.finishingLeads.rows.length>0);
 coneClearance(b.segments,center,p.allowance);
 const changed=after.pathRetractHeights.findIndex((z,i)=>z<before.pathRetractHeights[i]-.001);
 assert.ok(changed>0);
 rejectEdit(after,r=>{r.pathRetractHeights[changed]-=1;});
 rejectEdit(after,r=>{delete r.p.leads.optimizeTransfers;});
 rejectEdit(after,r=>{r.finishingLinks.transfers++;});
});

test('STL cone · joining nearby same-level fragments preserves directed edges and full clearance',async()=>{
 const {stl,region,center}=await cone(),before=run(stl,region);
 for(const leads of [{reduceFragments:true},options]){
  const after=run(stl,region,leads);
  const {a,b,first,last,report}=compare(before,after,machine,'detail');
  assert.ok(report.joins>0&&a.lifts>b.lifts&&first>last);
  assert.equal(report.originalChains-report.finalChains,report.joins);
  if(!leads.optimizeTransfers)assert.equal(report.transfers,0);
  coneClearance(b.segments,center,region.allowance);
  for(const s of b.segments)if(s.kind==='cut')assert.equal(s.a[2],s.b[2]);
  rejectEdit(after,r=>{r.paths[0][1][0]+=.02;});
  rejectEdit(after,r=>{delete r.p.leads.reduceFragments;});
 }
});

test('Pocket with island · every posted move below the rim respects both sides and radial allowance',()=>{
 const {model,selection}=islandPocket(),p={...zLevel,...selection,limitBottomOffset:-3.8};
 const {b:posted}=compare(run(model,p),run(model,p,options));
 for(const {a,b} of posted.segments){
  if(Math.min(a[2],b[2])>=0)continue;
  const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.02)||1;
  for(let i=0;i<=n;i++){
   const [x,y,z]=a.map((v,k)=>v+(b[k]-v)*i/n);
   const island=Math.hypot(Math.max(12-x,x-18,0),Math.max(10-y,y-14,0));
   assert.ok(Math.min(x-3,27-x,y-3,21-y,island)>=1+p.allowance-.001);
   assert.ok(z>=-4+p.allowance-.001);
  }
 }
});

test('Parallel, Z contour and Scallop · transfers between pockets must clear the web and clamp',()=>{
 const {model,selection}=pockets();
 for(const operation of [parallel,zLevel,scallop]){
  const p={...operation,...selection,reach:12};
  const before=run(model,p,{},clamped),after=run(model,p,options,clamped);
  const {b}=compare(before,after,clamped.machine);
  const crosses=b.segments.filter(({a,b})=>(a[0]<36)!==(b[0]<36));
  assert.ok(crosses.length);
  for(const {a,b,kind} of crosses){
   assert.equal(kind,'rapid');
   assert.ok(Math.min(a[2],b[2])>=bridge.height+bridge.clearance-.001);
  }
  const check=analyzeFixtureCollisions(after,clamped.fixtures,{segments:b.segments});
  assert.equal(check.collisions.length,0);
  assert.ok(check.checkedComponents[0].components.includes('holder'));
 }
});

test('3D finishing · fragment and transfer options never authorize inaccessible surfaces or incompatible tools',async()=>{
 const {model}=await step('z-contour-undercut.step');
 const tilted=model.cadFaceRanges.find(({first})=>{
  const t=model.triangles[first],zs=[t[2],t[5],t[8]];
  return Math.min(t[0],t[3],t[6])===6&&Math.max(...zs)===0&&Math.min(...zs)===-6;
 });
 assert.ok(tilted);
 const walls={...zLevel,areaMode:'faces',cadFaces:[tilted.id],limitBottomOffset:-5};
 assert.throws(()=>run(model,walls,options),/reentrantes inacessíveis/);
 const {model:part,selection}=islandPocket(),p={...zLevel,...selection,limitTopOffset:-2.8,limitBottomOffset:-3.8,flute:1};
 assert.throws(()=>run(part,{...p,shankDiameter:40},options),/Nenhum contorno/);
 const largeHolder={machine:{...machine,holderDiameter:40,holderLength:10}};
 assert.throws(()=>run(part,{...p,reach:1},options,largeHolder),/Nenhum contorno/);
 for(const [op,tool] of [[parallel,'drill'],[zLevel,'flat'],[scallop,'barrel']]){
  assert.throws(()=>run(part,{...op,tool},options),{message:leadErrors.unsupported});
 }
});

test('Parallel · optimized transfers keep certified raster arcs, clamp detours and independent layer starts',()=>{
 const model={size:[32,18,5],triangles:[[0,0,-5,32,0,-5,32,18,-5],[0,0,-5,32,18,-5,0,18,-5]]};
 const fixture={...bridge,x:16,y:9,z:-5,depth:3,height:10},ctx={...clamped,fixtures:[fixture]};
 const job={...parallel,allowance:0,safe:12,depth:2,meshTolerance:.03,resolution:.5,
  originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.4567,originAxis:'y-'};
 for(const p of [job,{...job,parallelMultiLayer:true}]){
  const before=run(model,p,explicit,ctx),after=run(model,p,{...explicit,...options},ctx);
  const {b}=compare(before,after,ctx.machine);
  assert.ok(before.fixtureAvoidance.splitPaths>0);
  for(const check of [pathDirectLink,validatedParallelLoop]){
   const count=r=>r.paths.filter((_,i)=>check(r,i)).length;
   assert.ok(count(before)>0);
   assert.equal(count(after),count(before));
  }
  assert.deepEqual(after.leadMarkers,before.leadMarkers);
  assert.equal(analyzeFixtureCollisions(after,ctx.fixtures,{segments:b.segments}).collisions.length,0);
  if(p.parallelMultiLayer){
   const passes=after.paths.filter((_,i)=>!after.finishingLeads.rows.includes(i));
   assert.equal(new Set(passes.map(row=>row.at(-1)[2])).size,3);
   const joinOnly=run(model,p,{...explicit,reduceFragments:true},ctx);
   assert.equal(joinOnly.finishingLinks.joins,0);
   assert.equal(gcode(joinOnly),gcode(before));
  }
  rejectEdit(after,r=>{r.pathSmoothLinks.find(Boolean).points[1][0]+=.3;});
 }
});

function stripedSurface(){
 const triangles=[],areaFaces=[];
 const pt=(col,y)=>{
  const x=col===7?7.35:col===8?7.65:col;
  return [x,y,.35*Math.cos((x-8)*Math.PI/8)-.8];
 };
 for(let j=0;j<12;j++)for(let i=0;i<16;i++){
  const a=pt(i,j),b=pt(i+1,j),c=pt(i+1,j+1),d=pt(i,j+1);
  if(i!==7)areaFaces.push(triangles.length,triangles.length+1);
  triangles.push([...a,...b,...c],[...a,...c,...d]);
 }
 triangles.push([20,14,0,21,14,0,20,14,-4]);
 return {model:{size:[21,14,4],triangles},selection:{areaMode:'faces',areaFaces}};
}

test('Parallel · join the raster on a tilted plane only with confirmed pre-clearing and a compatible tool',()=>{
 const slope={size:[16,12,5],triangles:[[0,0,-4,16,0,-2,16,12,-2],[0,0,-4,16,12,-2,0,12,-4]]};
 for(const tool of [{tool:'bull',cornerRadius:.2},{tool:'tapered-flat',taperAngle:4,shankDiameter:4},
  {tool:'barrel',cornerRadius:.5,barrelRadius:40,zPrecleared:true,tipDiameter:0}]){
  const p={...parallel,...tool},confirmed=tool.zPrecleared?{}:{precleared:true};
  if(!tool.zPrecleared){
   const unprepared=run(slope,p,{reduceFragments:true});
   assert.equal(unprepared.finishingLinks.joins,0);
   assert.equal(gcode(unprepared),gcode(run(slope,p)));
  }
  const before=run(slope,p,confirmed),after=run(slope,p,{...confirmed,...options});
  const {a,b,report}=compare(before,after);
  assert.equal(report.joins,24);
  assert.equal(a.lifts-b.lifts,24);
  assert.equal(report.finalChains,1);
  assert.deepEqual(before.leadMarkers,after.leadMarkers);
 }
});

test('Scallop and Parallel · a narrow strip excluded by face selection cannot become a cutting shortcut',()=>{
 const {model,selection}=stripedSurface();
 for(const operation of [scallop,parallel]){
  const p={...operation,...selection},leads=operation===parallel?{precleared:true}:{};
  const before=run(model,p,leads),after=run(model,p,{...leads,...options});
  const {b:posted,first,last,report}=compare(before,after);
  // On some faces all previously shortened transfers become certified cuts.
  assert.ok((report.transfers>0||report.joins>0)&&first>last);
  let crossings=0;
  for(const {a,b,kind} of posted.segments){
   if((a[0]<7.5)!==(b[0]<7.5))crossings++;
   if(kind!=='rapid')assert.ok(Math.max(a[0],b[0])<=7.35||Math.min(a[0],b[0])>=7.65);
  }
  assert.ok(crossings);
 }
});

test('Scallop · a short G1 join on a rippled surface is reaudited without crediting any missing coverage',()=>{
 const triangles=[];
 const pt=(x,y)=>[x,y,1.2*(Math.cos(x*Math.PI/1.5)*Math.cos(y*Math.PI/1.5)-1)-.25];
 for(let y=0;y<7;y+=.5)for(let x=0;x<9;x+=.5){
  const a=pt(x,y),b=pt(x+.5,y),c=pt(x+.5,y+.5),d=pt(x,y+.5);
  triangles.push([...a,...b,...c],[...a,...c,...d]);
 }
 const model={size:[9,7,5],triangles},p={...scallop,zRegion:[[0,0],[9,7]],meshTolerance:.01,zSlopeMax:80};
 const before=run(model,p),after=run(model,p,{reduceFragments:true});
 const {a,b,first,last,report}=compare(before,after);
 assert.ok(report.joins>0&&a.lifts>b.lifts&&last<first);
 assert.equal(report.transfers,0);
 assert.deepEqual(after.scallop,before.scallop);
 assert.ok(after.finishingLeads.scallopCheck.atTarget>=before.scallop.atTarget);
});
