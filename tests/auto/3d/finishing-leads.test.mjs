import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import initializeOCCT from 'occt-import-js';
import {convertCADMesh} from '../../../src/importers/model-import.js';
import {generate,gcode,fromWork,pathDirectLink,pathContinues} from '../../../src/cam/engine.js';
import {leadErrors,leadGeometryKey} from '../../../src/cam/leads/options.js';
import {validatedParallelLoop} from '../../../src/cam/3d/parallel-loops.js';
import {detectCavity} from '../../../src/cam/3d/cavity.js';
import {motionPlan,Simulation,simulationMotionSegments,createStock,removeSweep} from '../../../src/simulation/simulation.js';
import {analyzeFixtureCollisions} from '../../../src/safety/fixtures.js';
import {defaultBarrelTools} from '../../../src/tools/tool-library.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';

const base={tool:'ball',diameter:2,flute:12,reach:26,shankDiameter:2,step:.5,depth:.5,feed:800,plunge:150,rpm:15000,
 safe:6,top:0,marginX:0,marginY:0,direction:'x',originRef:'model',originZ:'model-top',resolution:.25,
 meshTolerance:.05,meshMode:'adaptive',pathControl:'continuous',allowance:0,limitTopRef:'stock-top',
 limitTopOffset:0,limitBottomRef:'model-bottom',limitBottomOffset:0,areaMode:'stock'};
const leads={enabled:true,match:false,in:{length:.15,radius:.1,vertical:.15,angle:90},
 out:{length:.1,radius:.1,vertical:.12,angle:60}};
const plate={size:[32,18,5],triangles:[[0,0,-5,32,0,-5,32,18,-5],[0,0,-5,32,18,-5,0,18,-5]]};
const parallel={...base,operation:'parallel',safe:12,depth:2,meshTolerance:.03,resolution:.5};
const wall={...base,operation:'zContour',depth:1,zPrecleared:true,allowance:.1,
 zRegion:[[1,1],[59,59]],limitBottomRef:'stock-top',limitBottomOffset:-19.5};

function squarePocket(){
 const triangles=[];
 const quad=(a,b,c,d)=>triangles.push([...a,...b,...c],[...a,...c,...d]);
 const ring=(a,z)=>[[a,a,z],[60-a,a,z],[60-a,60-a,z],[a,60-a,z]];
 const join=(a,b)=>a.forEach((v,i)=>quad(v,a[(i+1)%4],b[(i+1)%4],b[i]));
 join(ring(0,-22),ring(0,0));join(ring(0,0),ring(5,0));join(ring(5,0),ring(5,-20));
 quad(...ring(5,-20));quad(...ring(0,-22).reverse());
 return {size:[60,60,22],triangles};
}
function curvedBoard(){
 const triangles=[];
 const point=(x,y)=>[x,y,.55*Math.cos((x-8)*Math.PI/8)-.65];
 for(let y=0;y<12;y++)for(let x=0;x<16;x++){
  const a=point(x,y),b=point(x+1,y),c=point(x+1,y+1),d=point(x,y+1);
  triangles.push([...a,...b,...c],[...a,...c,...d]);
 }
 triangles.push([20,14,0,21,14,0,20,14,-4]);
 return {size:[21,14,4],triangles};
}
const scallop={...base,operation:'scallop',top:.15,zPrecleared:true,zRegion:[[0,0],[16,12]],scallopHeight:.06,zSlopeMax:45};
const q=Math.SQRT1_2,bulge=Math.tan(Math.PI/16),width=3-q;
const custom={tool:'form',diameter:2*width,flute:22,reach:28,shankDiameter:4,
 formProfile:{reference:'tip',points:[{r:1,z:0,bulge},{r:1+q,z:1-q,bulge},{r:width,z:1+q},{r:width,z:22}]}};
const [barrel]=defaultBarrelTools();

async function conicalPocket(){
 const occt=await initializeOCCT(),input=readFileSync(new URL('../../fixtures/z-contour-cone.step',import.meta.url));
 const {model,translationMM}=convertCADMesh(occt.ReadStepFile(input,{linearUnit:'millimeter',
  linearDeflectionType:'absolute_value',linearDeflection:.05,angularDeflection:.25}),{cadTessellationToleranceMM:.05});
 const face=model.cadFaceRanges.find(({first,last})=>{
  const z=model.triangles.slice(first,last+1).flatMap(t=>[t[2],t[5],t[8]]);
  return Math.min(...z)===-8&&Math.max(...z)===0;
 });
 const p={...base,operation:'zContour',zPrecleared:true,areaMode:'faces',cadFaces:[face.id],meshTolerance:.15,
  allowance:.05,limitTopOffset:-.75,limitBottomRef:'stock-top',limitBottomOffset:-7.75};
 return {model,p,center:translationMM.slice(0,2)};
}

const fixtures=[{id:'clamp',name:'Clamp',type:'box',x:16,y:9,z:-5,width:3,depth:3,height:10,diameter:3,rotation:0,clearance:.5}];
const rotated={...parallel,holderDiameter:10,holderLength:10,originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.4567,originAxis:'y-'};
const taper={tool:'tapered-ball',diameter:1,taperAngle:4.18,flute:20,reach:40,shankDiameter:4};

// Exercise the public generate → simulation → NC pipeline. Parse modal G0/G1
// and G2/G3 independently, including the rotated work zero in fixture tests.
function verifyPosted(result,posts=['mach3']){
 const sim=new Simulation(result),{segments,duration}=sim.plan;
 assert.ok(sim.advance(duration,1000000,Infinity)&&sim.stock.removed>0);
 for(const postProcessor of posts){
  const nc=gcode(result,{postProcessor}),{moves}=ncMotionRecords(nc.split('\n'));
  assert.equal(moves.length,segments.length,postProcessor);
  for(const [i,[mode,x,y,z,f]] of moves.entries()){
   const {kind,b,feed}=segments[i];
   assert.equal(mode,kind==='rapid'?'G0':'G1');
   assert.ok(fromWork([x,y,z],result.origin).every((v,k)=>Math.abs(v-b[k])<=.000501),postProcessor+' move '+i);
   if(mode==='G1')assert.ok(Math.abs(f-feed)<=.001,postProcessor+' feed '+i);
  }
 }
 return segments;
}
function cuts(result){
 const report=result.finishingLeads;
 assert.ok(report?.rows.length&&Number.isInteger(report.raised));
 const added=new Set(report.rows);
 assert.equal(added.size,report.rows.length);
 for(const i of added){
  const row=result.paths[i];
  assert.ok(row.length>1&&row.every(q=>q.every(Number.isFinite)&&q[2]<=result.p.safe+1e-8));
  const entering=pathContinues(result,i+1);
  assert.ok(entering||pathContinues(result,i),'lead and cut meet at the same exported point');
  assert.equal(result.pathFeeds[i],entering?result.p.plunge:result.p.feed);
 }
 for(const role of ['entry','exit'])assert.ok(result.leadMarkers.some(m=>m.role===role&&m.actual.every(Number.isFinite)));
 return result.paths.filter((row,i)=>!added.has(i));
}
function rejectEdit(result,edit){
 const copy=structuredClone(result);
 edit(copy);
 assert.throws(()=>gcode(copy),{message:leadErrors.changed});
 assert.throws(()=>motionPlan(copy),{message:leadErrors.changed});
}
const edges=row=>row.slice(1).map((v,i)=>JSON.stringify([row[i],v])).sort();
function checkRapidStock(result){
 const stock=createStock(result);
 for(const {a,b,kind} of verifyPosted(result)){
  const removed=stock.removed;
  removeSweep(stock,a,b,result.p);
  if(kind==='rapid')assert.ok(stock.removed-removed<1e-7,'rapid must not remove stock');
 }
}

test('3D finishing · disabled leads preserve legacy geometry, timing and NC',()=>{
 for(const [model,p] of [[plate,parallel],[squarePocket(),wall],[curvedBoard(),scallop]]){
  const original=generate(model,p),off=generate(model,{...p,leads:{...leads,enabled:false}});
  assert.deepEqual(off.paths,original.paths);
  assert.equal(off.finishingLeads,undefined);
  assert.equal(motionPlan(off).duration,motionPlan(original).duration);
  assert.equal(gcode(off),gcode(original));
 }
});

test('3D finishing · multiple cavity references bind to their own passes regardless of click order',()=>{
 const triangles=[0,24].flatMap(offset=>squarePocket().triangles.map(t=>t.map((v,k)=>v/3+(k%3===0?offset:0))));
 const model={size:[44,20,22/3],triangles};
 const areaCavities=[10,34].map(x=>detectCavity(model,{x,y:10}));
 for(const operation of [parallel,{...wall,limitBottomOffset:-6},scallop]){
  const p={...operation,zRegion:undefined,areaMode:'cavity',areaCavities};
  const original=generate(model,p),auto=generate(model,{...p,leads});
  const preference=role=>{
   const points=auto.leadMarkers.filter(m=>m.role===role).map(({actual:[x,y]})=>({x,y,kind:'point',id:leadGeometryKey(p)}));
   assert.deepEqual(new Set(points.map(pt=>pt.x<22)),new Set([true,false]));
   const [first,...additional]=points.reverse();
   return {mode:'preferred',...first,additional};
  };
  const prefs={...leads,entry:preference('entry'),exit:preference('exit')};
  const result=generate(model,{...p,leads:prefs});
  assert.deepEqual(cuts(result),original.paths);
  assert.ok(result.leadMarkers.every(m=>m.requested&&m.matched));
  for(const {a,b,kind} of verifyPosted(result)){
   if((a[0]<22)!==(b[0]<22)){
    assert.equal(kind,'rapid');
    assert.ok(Math.min(a[2],b[2])>0,'transfer between cavities clears the uncut bridge');
   }
  }
 }
});

test('Parallel · fixture clipping preserves certified internal links, smooth loops and work coordinates',()=>{
 for(const p of [rotated,{...rotated,...taper,parallelAngle:45}]){
  const original=generate(plate,p,undefined,{fixtures});
  const result=generate(plate,{...p,leads},undefined,{fixtures});
  assert.ok(result.fixtureAvoidance.splitPaths>0);
  assert.deepEqual(cuts(result),original.paths);
  const direct=r=>r.paths.filter((_,i)=>pathDirectLink(r,i)).length;
  const smooth=r=>r.paths.filter((_,i)=>validatedParallelLoop(r,i)).length;
  assert.ok(smooth(original)>0);
  assert.equal(direct(result),direct(original));
  assert.equal(smooth(result),smooth(original));
  assert.equal(analyzeFixtureCollisions(result,fixtures,{segments:simulationMotionSegments(result)}).collisions.length,0);
  checkRapidStock(result);
  rejectEdit(result,r=>{r.pathSmoothLinks.find(Boolean).points[1][0]+=.3;});
  rejectEdit(result,r=>{r.origin.axisX='x+';});
 }
});

test('Parallel · a clamp splitting raster rows retains the real layer boundaries',()=>{
 const p={...parallel,parallelMultiLayer:true},original=generate(plate,p,undefined,{fixtures});
 const result=generate(plate,{...p,leads},undefined,{fixtures});
 assert.ok(result.fixtureAvoidance.splitPaths>0);
 const rows=cuts(result);
 assert.deepEqual(rows,original.paths);
 const levels=Array.from(new Set(rows.map(row=>row[0][2])));
 assert.equal(levels.length,3);
 for(const role of ['entry','exit']){
  const expected=levels.map(z=>{
   const layer=rows.filter(row=>row[0][2]===z);
   return role==='entry'?layer[0][0]:layer.at(-1).at(-1);
  });
  assert.deepEqual(result.leadMarkers.filter(m=>m.role===role).map(m=>m.actual),expected);
 }
 assert.equal(analyzeFixtureCollisions(result,fixtures,{segments:simulationMotionSegments(result)}).collisions.length,0);
 checkRapidStock(result);
});

test('Parallel · a clamp blocking only the new tangent cannot be bypassed by the original path certificate',()=>{
 const pin={...fixtures[0],type:'cylinder',x:-1.8,y:0,height:8,diameter:.5,clearance:0};
 const ctx={fixtures:[pin]},extension={enabled:true,in:{length:2}};
 const original=generate(plate,parallel,undefined,ctx);
 assert.equal(original.fixtureAvoidance.splitPaths,0);
 const free=generate(plate,{...parallel,leads:extension});
 assert.ok(analyzeFixtureCollisions(free,[pin],{segments:simulationMotionSegments(free)}).collisions.length>0);
 assert.throws(()=>generate(plate,{...parallel,leads:extension},undefined,ctx),{message:leadErrors.unsafe});
});

test('Parallel · multilayer depths, tool shapes and independent lead settings',()=>{
 for(const tool of [{tool:'flat',parallelMultiLayer:true},{tool:'bull',cornerRadius:.25},
  {tool:'tapered-flat',taperAngle:6},barrel,custom]){
  const p={...parallel,...tool,zPrecleared:true},original=generate(plate,p);
  const result=generate(plate,{...p,leads});
  assert.deepEqual(cuts(result),original.paths);
  if(tool.parallelMultiLayer){
   assert.deepEqual(result.parallelLayers.map(l=>l.z),[-2,-4,-5]);
   assert.ok(new Set(cuts(result).map(row=>row[0][2])).size===3);
  }
  verifyPosted(result);
 }
 const first=generate(plate,{...parallel,leads}),second=generate(plate,{...parallel,
  leads:{...leads,in:{...leads.in,angle:45}}});
 assert.deepEqual(cuts(first),cuts(second));
 assert.notDeepEqual(first.paths[0],second.paths[0]);
 assert.deepEqual(first.paths.at(-1),second.paths.at(-1));
 rejectEdit(first,r=>{r.paths[r.finishingLeads.rows[0]][0][0]+=.3;});
});

test('Z contour · STEP cone moves the seam without cutting across the pocket or losing allowance',async()=>{
 const {model,p,center}=await conicalPocket();
 const original=generate(model,p),first=original.paths[0];
 const [x,y]=first[Math.floor(first.length/2)];
 const entry={mode:'preferred',kind:'point',x,y,id:leadGeometryKey(p)};
 const result=generate(model,{...p,leads:{...leads,entry}}),rings=cuts(result);
 assert.equal(rings.length,original.paths.length);
 assert.deepEqual(result.zContour.layers,original.zContour.layers);
 const start=rings[0][0];
 assert.ok(Math.hypot(x-start[0],y-start[1])<.002);
 assert.ok(Math.hypot(x-first[0][0],y-first[0][1])>10);
 for(const [i,ring] of rings.entries()){
  assert.deepEqual(ring[0],ring.at(-1));
  assert.deepEqual(edges(ring),edges(original.paths[i]));
 }
 // The cone opens upward. Radius is convex along a line, so the endpoints
 // bound each G1 chord, including tangents with simultaneous changes in Z.
 for(const {b:[u,v,z]} of verifyPosted(result,['mach3','grbl','linuxcnc'])){
  const gap=(12+(z+1)/Math.sqrt(3)-Math.hypot(u-center[0],v-center[1]))*Math.sin(Math.PI/3)-1;
  assert.ok(Math.min(gap,z+8)>=p.allowance-.004);
 }
 rejectEdit(result,r=>{r.p.cadFaces=['other'];});
});

test('Z contour · open walls remain separate and the cutter stays inside the machined cavity',()=>{
 const model=squarePocket();
 for(const tool of [{},barrel,custom]){
  const p={...wall,...tool},original=generate(model,p),result=generate(model,{...p,leads});
  assert.ok(original.paths.every(row=>Math.hypot(...row[0].map((v,k)=>v-row.at(-1)[k]))>1));
  assert.deepEqual(cuts(result),original.paths);
  for(const {b:[x,y,z]} of verifyPosted(result)){
   if(z<0)assert.ok(Math.min(x-5,55-x,y-5,55-y)>=result.p.diameter/2+p.allowance-.004);
  }
  assert.throws(()=>generate(model,{...p,zPrecleared:false,leads}));
 }
});

test('Scallop · preserve residual samples and local lifts on a curved board',()=>{
 const model=curvedBoard(),original=generate(model,scallop),result=generate(model,{...scallop,leads});
 assert.ok(original.scallop.above>0&&original.scallop.covered>0);
 assert.deepEqual(cuts(result),original.paths);
 assert.deepEqual(result.scallop,original.scallop);
 assert.ok(original.links.localRetracts>0);
 assert.equal(result.links.localRetracts,original.links.localRetracts);
 verifyPosted(result);
 rejectEdit(result,r=>{r.p.scallopHeight/=2;});
});

test('Scallop · moving an interior seam rechecks local heights and preserves the original directed edges',()=>{
 const model=curvedBoard(),original=generate(model,scallop);
 const index=original.paths.findIndex((row,i)=>i>0&&i<original.paths.length-1&&row[0].every((v,k)=>v===row.at(-1)[k]));
 assert.ok(index>0);
 const row=original.paths[index],[x,y]=row[Math.floor(row.length/2)];
 const entry={mode:'preferred',kind:'point',x,y,id:leadGeometryKey(scallop)};
 for(const options of [leads,{enabled:true}]){
  const result=generate(model,{...scallop,leads:{...options,entry}});
  const rings=options.in?cuts(result):result.paths;
  assert.equal(result.finishingLeads.seams,1);
  assert.deepEqual(rings[index][0].slice(0,2),[x,y]);
  assert.deepEqual(rings.map(edges),original.paths.map(edges));
  const audit=result.finishingLeads.scallopCheck;
  assert.equal(audit.covered,original.scallop.covered);
  assert.ok(audit.p95<=original.scallop.p95&&audit.max<=original.scallop.max);
  checkRapidStock(result);
 }
});

test('Scallop and Parallel · tangent slope, safe raised fallback and one-sided settings on a known plane',()=>{
 // The finite surface z = -4 + x/8 ends at x = 16. A Parallel loop may
 // overhang it, so project the ball centre to the rectangle, not an infinite plane.
 const slope={size:[16,12,5],triangles:[[0,0,-4,16,0,-2,16,12,-2],[0,0,-4,16,12,-2,0,12,-4]]};
 const ramp={...scallop,zRegion:[[2,2],[14,10]],top:0,allowance:.1};
 for(const p of [ramp,{...parallel,allowance:.05}]){
  const options={enabled:true,in:{length:.1},...(p.operation==='parallel'?{precleared:true}:{})};
  const follow=generate(slope,{...p,leads:options});
  const level=generate(slope,{...p,leads:{...options,followSurface:false}});
  assert.equal(follow.p.leads.followSurface,true);
  assert.deepEqual(cuts(follow),cuts(level));
  const [a,b]=follow.paths.at(-1),[u,v]=level.paths.at(-1);
  assert.ok(Math.abs(b[2]-a[2])>.005);
  assert.equal(v[2],u[2]);
  for(const result of [follow,level])for(const {b:[x,y,z]} of verifyPosted(result)){
   const X=Math.min(16,Math.max(0,(x+(z+5)/8)/(1+1/64))),Y=Math.min(12,Math.max(0,y));
   assert.ok(Math.hypot(x-X,y-Y,z+5-X/8)>=1+p.allowance-.001);
  }
 }
 const original=generate(slope,parallel);
 for(const role of ['in','out']){
  const result=generate(slope,{...parallel,leads:{enabled:true,match:false,[role]:{length:.1}}});
  assert.deepEqual(cuts(result),original.paths);
  assert.equal(result.finishingLeads.raised,result.finishingLeads.rows.length);
  assert.equal(result.finishingLeads[role==='in'?'exits':'entries'],0);
  assert.deepEqual(result.paths.at(role==='in'?-1:0),original.paths.at(role==='in'?-1:0));
 }
});

test('Custom profile · automatic relief excludes finishing leads and remains coupled to the finish',()=>{
 const relief={...custom,zPrecleared:false,formFinishNumber:33,formRoughAllowance:.2,formRoughStepdown:2,
  formRoughTool:{tool:'flat',toolNumber:1,diameter:3,flute:22,reach:26,shankDiameter:3,feed:960,plunge:120,rpm:15000}};
 for(const [model,p] of [[plate,parallel],[squarePocket(),wall]]){
  const original=generate(model,{...p,...relief}),result=generate(model,{...p,...relief,leads});
  const [rough,finish]=result.operations.map(op=>op.result);
  assert.equal(rough.p.leads,undefined);
  assert.deepEqual(rough.paths,original.operations[0].result.paths);
  assert.deepEqual(cuts(finish),original.operations[1].result.paths);
  assert.equal(finish.finishingLeads.raised,finish.finishingLeads.rows.length);
  assert.equal(finish.p.zPrecleared,false);
  assert.throws(()=>gcode(finish),/sequência/);
  verifyPosted(result);
  const broken=structuredClone(result);
  broken.operations[0].result.paths[0][0][2]-=.5;
  assert.throws(()=>gcode(broken),/sequência/);
 }
});

test('3D finishing · invalid radii, impossible vertical clearance and stale references fail closed',()=>{
 for(const [model,p] of [[plate,parallel],[squarePocket(),wall],[curvedBoard(),scallop]]){
  assert.throws(()=>generate(model,{...p,leads:{...leads,in:{radius:-1}}}),{message:leadErrors.invalid});
  assert.throws(()=>generate(model,{...p,leads:{...leads,in:{vertical:100}}}),{message:leadErrors.unsafe});
  assert.throws(()=>generate(model,{...p,leads:{...leads,entry:{mode:'preferred',kind:'point',x:8,y:8,id:'old'}}}),{message:leadErrors.stale});
  for(const override of [{reverse:true},{entry:{mode:'required',x:8,y:8}}])
   assert.throws(()=>generate(model,{...p,leads:{...leads,...override}}),{message:leadErrors.unsupported});
 }
 for(const p of [{...parallel,parallelMultiLayer:true},{...parallel,...barrel,zPrecleared:true},wall,scallop])
  assert.throws(()=>generate(plate,{...p,leads:{...leads,precleared:true}}),{message:leadErrors.unsupported});
 for(const [p,tool] of [[parallel,'drill'],[wall,'flat'],[scallop,'barrel']])
  assert.throws(()=>generate(plate,{...p,tool,leads}),{message:leadErrors.unsupported});
});
