import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {analyzeToolReach} from '../../../src/safety/tool-reach-analysis.js';
import {cutterProfile} from '../../../src/tools/cutter.js';

const cli=process.argv.slice(2);assert.ok(!cli.length||(cli.length===2&&cli[0]==='--artifacts'&&cli[1]),'usage: node tests/auto/safety/reach-audit.test.mjs [--artifacts <directory>]');
const artifactDirectory=cli.length?path.resolve(cli[1]):null,auditedCases=[];
const rectangle=(x0,y0,x1,y1,z)=>[[x0,y0,z,x1,y0,z,x1,y1,z],[x0,y0,z,x1,y1,z,x0,y1,z]];
const complete={tool:'flat',diameter:2,flute:6,reach:20,shankDiameter:2,holderDiameter:10,holderLength:12,taperAngle:4.18};
function pocket(width=3,depth=4,length=8){
 const left=3,right=3+width,bottom=2,top=2+length,w=right+3,d=top+2,triangles=rectangle(left,bottom,right,top,-depth),rim=[[left,bottom],[right,bottom],[right,top],[left,top]];
 triangles.push(...rectangle(0,0,w,bottom,0),...rectangle(0,top,w,d,0),...rectangle(0,bottom,left,top,0),...rectangle(right,bottom,w,top,0));
 for(let i=0;i<4;i++){const a=rim[i],b=rim[(i+1)%4];triangles.push([...a,-depth,...b,0,...b,-depth],[...a,-depth,...a,0,...b,0]);}
 return {model:{size:[w,d,depth],triangles},center:[(left+right)/2,(bottom+top)/2,-depth],floorIds:[0,1],left,right,bottom,top};
}
const options={resolution:.4,maxSamples:16000},counts=result=>result.statuses.reduce((out,status)=>(out[status]++,out),{reachable:0,unreachable:0,unknown:0});
function inspect(model,tool,settings=options){
 const snapshot=structuredClone(model),toolSnapshot=structuredClone(tool),result=analyzeToolReach(model,tool,settings);
 assert.deepEqual(model,snapshot,'inspection cannot modify STL coordinates or triangulation');assert.deepEqual(tool,toolSnapshot,'inspection cannot modify the registered tool');
 assert.ok(Array.isArray(result.triangles)&&result.triangles.length>0);assert.equal(result.triangles.length,result.statuses.length);assert.ok(result.statuses.every(status=>['reachable','unreachable','unknown'].includes(status)));
 assert.ok(result.triangles.every(t=>Array.isArray(t)&&t.length===9&&t.every(Number.isFinite)));
 assert.ok(Array.isArray(result.warnings));assert.ok(result.components&&result.stats);
 assert.equal(result.poses.length,result.triangles.length);assert.equal(result.sourceTriangleIndices.length,result.triangles.length);
 for(let i=0;i<result.statuses.length;i++)if(result.statuses[i]==='reachable')assert.ok(Array.isArray(result.poses[i])&&result.poses[i].length===3&&result.poses[i].every(Number.isFinite),'green regions expose their certified nominal contact pose');
 auditedCases.push({model:snapshot,tool:toolSnapshot,options:structuredClone(settings),counts:counts(result),stats:structuredClone(result.stats),warnings:[...result.warnings]});
 return result;
}
function floorPatches(result,z,center=null,window=Infinity){const patches=[];for(let i=0;i<result.triangles.length;i++){const t=result.triangles[i];if([2,5,8].some(k=>Math.abs(t[k]-z)>1e-8))continue;const p=[(t[0]+t[3]+t[6])/3,(t[1]+t[4]+t[7])/3,z];if(center&&Math.hypot(p[0]-center[0],p[1]-center[1])>window)continue;patches.push({index:i,triangle:t,point:p,status:result.statuses[i]});}return patches;}
function centerPatches(result,fixture){const patches=floorPatches(result,fixture.center[2],fixture.center,.45);assert.ok(patches.length>0,'the inspected floor includes patches near the analytic witness');return patches;}

// Independent analytic replay against the four upright walls: the largest
// radius reached below the rim must fit at every vertex of a green floor patch.
// This deliberately does not call the production cutter/oracle implementations.
let analyticPoseChecks=0;
function radiusAtHeight(tool,height){
 const r=tool.diameter/2,h=Math.min(tool.flute,Math.max(0,height));if(tool.tool==='flat')return r;
 if(tool.tool==='ball')return h>=r?r:Math.sqrt(Math.max(0,2*r*h-h*h));
 const a=tool.taperAngle*Math.PI/180,tangentZ=r*(1-Math.sin(a));
 return h<=tangentZ?Math.sqrt(Math.max(0,2*r*h-h*h)):r*Math.cos(a)+(h-tangentZ)*Math.tan(a);
}
// Audit the production support primitive without exposing a new public API.
// The independent reference samples physical cross sections along tool height,
// rather than duplicating its stationary-radius formula.
const reachSource=await readFile(new URL('../../../src/safety/tool-reach-analysis.js',import.meta.url),'utf8'),supportSource=reachSource.match(/function reachCuttingSupport\(tool,direction\)\{[\s\S]*?\n\}/)?.[0];
assert.ok(supportSource,'the exact support used for separating planes is available for audit');
const support=Function('cutterProfile',supportSource+'\nreturn reachCuttingSupport;')(cutterProfile);
let supportSamples=0;
for(const tool of [complete,{...complete,tool:'ball'},{...complete,tool:'ball',flute:1},{...complete,tool:'tapered-ball',diameter:.5,flute:20},{...complete,tool:'tapered-ball',taperAngle:45,flute:2},{...complete,tool:'tapered-ball',taperAngle:1,flute:1}]){
 for(let directionIndex=0;directionIndex<=64;directionIndex++){
  const theta=Math.PI*directionIndex/64,radial=Math.sin(theta),z=Math.cos(theta),direction=[.6*radial,.8*radial,z],bound=support(tool,direction);let sampled=-Infinity;
  for(let k=0;k<=1024;k++){const height=tool.flute*k/1024,value=radial*radiusAtHeight(tool,height)+z*height;assert.ok(bound>=value-1e-9,'support must enclose every physical cutter cross section');sampled=Math.max(sampled,value);supportSamples++;}
  assert.ok(bound-sampled<.002*Math.max(1,tool.diameter,tool.flute),'support is the physical convex body, not an unbounded or inflated substitute');
 }
}
function auditGreenFloor(result,fixture,tool){
 for(const patch of floorPatches(result,fixture.center[2]).filter(p=>p.status==='reachable')){
  const nominal=result.poses[patch.index],points=[patch.point,...[0,3,6].map(i=>patch.triangle.slice(i,i+3))];
  for(const point of points){
   const pose=nominal.map((v,i)=>v+point[i]-patch.point[i]),depth=-pose[2];
   let radius=radiusAtHeight(tool,depth);
   if(depth>tool.flute+1e-8){assert.ok(Number.isFinite(tool.shankDiameter));radius=Math.max(radius,tool.shankDiameter/2);}
   if(depth>tool.reach+1e-8){assert.ok(Number.isFinite(tool.holderDiameter));radius=Math.max(radius,tool.holderDiameter/2);}
   assert.ok(pose[0]-radius>=fixture.left-1e-7&&pose[0]+radius<=fixture.right+1e-7&&pose[1]-radius>=fixture.bottom-1e-7&&pose[1]+radius<=fixture.top+1e-7,'a green floor contact family intersects an analytic pocket wall');analyticPoseChecks++;
  }
 }
}

// A finite open plane is accessible; it does not become unknown merely because
// a disk extends beyond the part boundary into free space.
const open={size:[6,6,1],triangles:rectangle(0,0,6,6,0)},openResult=inspect(open,complete,{resolution:1,maxSamples:2000});
assert.ok(openResult.statuses.every(status=>status==='reachable'),'open horizontal top is reachable by the complete tool assembly');

const narrow=pocket(),narrowSmall=inspect(narrow.model,complete),narrowLarge=inspect(narrow.model,{...complete,diameter:6,flute:10,shankDiameter:6});
assert.ok(centerPatches(narrowSmall,narrow).some(p=>p.status==='reachable'),'Ø2 fits the 3 mm channel');
assert.ok(centerPatches(narrowLarge,narrow).some(p=>p.status==='unreachable'),'the full Ø6 contact locus cannot fit between the walls');
assert.ok(centerPatches(narrowLarge,narrow).every(p=>p.status!=='reachable'),'no false green inside the undersized channel');

// A 1 mm ball tip fits, but the same tip followed by a 4.18° cone widens to
// over 3.6 mm at the 18 mm deep opening. The cone must not inherit tip clearance.
const deep=pocket(3,18,6),ball={...complete,tool:'ball',diameter:1,flute:20,reach:40,shankDiameter:1,holderDiameter:16,holderLength:20},deepBall=inspect(deep.model,ball,{resolution:.4,maxSamples:24000}),deepCone=inspect(deep.model,{...ball,tool:'tapered-ball',shankDiameter:4},{resolution:.4,maxSamples:24000});
assert.ok(centerPatches(deepBall,deep).some(p=>p.status==='reachable'));
assert.ok(centerPatches(deepCone,deep).every(p=>p.status!=='reachable'),'the wide conical cutting section blocks the deep floor');
assert.ok(centerPatches(deepCone,deep).some(p=>p.status==='unreachable'),'conical collision is proved, not just a missed sampled axis');

// A slope requires a laterally displaced contact pose. The tool axis directly
// above the point would collide with the uphill part of this infinite plane.
const slope={size:[8,8,4],triangles:[[0,0,-4,8,0,0,8,8,0],[0,0,-4,8,8,0,0,8,-4]]},slopeBall=inspect(slope,{...complete,tool:'ball',diameter:2},{resolution:.8,maxSamples:4000}),slopeFlat=inspect(slope,complete,{resolution:.8,maxSamples:4000});
for(const result of [slopeBall,slopeFlat]){
 const interior=result.triangles.map((t,i)=>({point:[(t[0]+t[3]+t[6])/3,(t[1]+t[4]+t[7])/3],status:result.statuses[i]})).filter(p=>p.point[0]>2&&p.point[0]<6&&p.point[1]>2&&p.point[1]<6);
 assert.ok(interior.length>0&&interior.some(p=>p.status==='reachable'),'valid side/edge contact on an incline cannot be rejected by an axis-only test');
 for(let i=0;i<result.statuses.length;i++)if(result.statuses[i]==='reachable'){
  const t=result.triangles[i],center=[(t[0]+t[3]+t[6])/3,(t[1]+t[4]+t[7])/3,(t[2]+t[5]+t[8])/3],pose=result.poses[i],normal=[-1/Math.sqrt(5),0,2/Math.sqrt(5)],isBall=result===slopeBall;
  assert.ok(Math.abs(pose[0]-center[0])>.4,'inclined contact must actually displace the tool axis');
  for(const contact of [center,...[0,3,6].map(k=>t.slice(k,k+3))]){
   const translated=pose.map((v,k)=>v+contact[k]-center[k]),sphereCenter=isBall?[translated[0],translated[1],translated[2]+1]:translated;
   const supportDistance=normal.reduce((sum,n,k)=>sum+n*(sphereCenter[k]-contact[k]),0),expected=isBall?1:Math.hypot(normal[0],normal[1]);
   assert.ok(Math.abs(supportDistance-expected)<1e-8,'translated green pose must remain tangent to the entire source plane');analyticPoseChecks++;
  }
 }
}

const shaftPocket=pocket(5,10,8),slender={...complete,flute:2,reach:20},shaftClear=inspect(shaftPocket.model,slender,{resolution:.6,maxSamples:16000}),shaftBlocked=inspect(shaftPocket.model,{...slender,shankDiameter:6},{resolution:.6,maxSamples:16000});
assert.ok(centerPatches(shaftClear,shaftPocket).some(p=>p.status==='reachable'));
assert.ok(centerPatches(shaftBlocked,shaftPocket).every(p=>p.status!=='reachable'),'a wide shank below the rim prevents a false green');
assert.ok(centerPatches(shaftBlocked,shaftPocket).some(p=>p.status==='unreachable'));

const holderPocket=pocket(8,12,10),holderTool={...complete,flute:4,reach:8,holderDiameter:4,holderLength:6},holderClear=inspect(holderPocket.model,holderTool,{resolution:.6,maxSamples:16000}),holderBlocked=inspect(holderPocket.model,{...holderTool,holderDiameter:10},{resolution:.6,maxSamples:16000});
assert.ok(centerPatches(holderClear,holderPocket).some(p=>p.status==='reachable'));
assert.ok(centerPatches(holderBlocked,holderPocket).every(p=>p.status!=='reachable'),'the holder cylinder cannot pass the narrow rim');
assert.ok(centerPatches(holderBlocked,holderPocket).some(p=>p.status==='unreachable'));
const missingHolder=inspect(holderPocket.model,{...holderTool,holderDiameter:undefined},{resolution:.6,maxSamples:16000});
assert.ok(centerPatches(missingHolder,holderPocket).every(p=>p.status==='unknown'),'missing geometry that can intersect the part cannot produce green');
const missingShank=inspect(shaftPocket.model,{...slender,shankDiameter:undefined},{resolution:.6,maxSamples:16000});
assert.ok(centerPatches(missingShank,shaftPocket).every(p=>p.status==='unknown'));
const safelyAbove=inspect(open,{...complete,shankDiameter:undefined,holderDiameter:undefined,holderLength:undefined},{resolution:1,maxSamples:2000});
assert.ok(safelyAbove.statuses.some(status=>status==='reachable'),'unknown dimensions are irrelevant when their entire span stays above every source facet');

// A single large source triangle is partly clear and partly within one ball
// radius of the adjacent wall. Never assign its entire area one center color.
const mixed={size:[14,14,4],triangles:[[0,0,-4,12,0,-4,0,12,-4],...rectangle(12,0,14,14,0),[12,0,-4,12,14,-4,12,14,0],[12,0,-4,12,14,0,12,0,0]]},mixedResult=inspect(mixed,{...complete,tool:'ball',diameter:2},{resolution:.4,maxSamples:16000}),mixedFloor=floorPatches(mixedResult,-4);
assert.ok(mixedFloor.length>20,'large triangles are spatially subdivided');
assert.ok(mixedFloor.some(p=>p.point[0]<9&&p.status==='reachable'));assert.ok(mixedFloor.some(p=>p.point[0]>11&&p.status!=='reachable'));
for(const patch of mixedFloor.filter(p=>p.status==='reachable'))assert.ok(Math.max(patch.triangle[0],patch.triangle[3],patch.triangle[6])<=11+1e-7,'green patch includes points whose ball would intersect the adjacent wall');
const limited=inspect(mixed,{...complete,tool:'ball',diameter:2},{resolution:.05,maxSamples:2});assert.ok(limited.statuses.some(status=>status==='unknown'),'unvisited work remains explicitly unknown after exhausting the sample budget');assert.ok(limited.warnings.length>0,'the incomplete analysis is visible to the user');

// Neither the three vertices nor the centroid of this large inclined patch
// touches the small raised obstacle. Its interior does: a separator must
// protect the whole translated tool family, not only the four nominal poses.
const interiorObstacle={size:[6,6,4],triangles:[[0,0,-4,6,0,-1,0,6,-4],[1,1,-3.3,1.2,1,-3.2,1.2,1.2,-3.2],[1,1,-3.3,1.2,1.2,-3.2,1,1.2,-3.3]]},interiorResults=[];
for(const type of ['flat','ball','tapered-ball']){
 const result=inspect(interiorObstacle,{...complete,tool:type,diameter:.5},{resolution:10,maxSamples:100});interiorResults.push(result);
 const sourcePatches=result.sourceTriangleIndices.map((source,index)=>({source,index})).filter(p=>p.source===0);assert.equal(sourcePatches.length,1,'the coarse patch intentionally contains the entire interior obstacle');
 assert.ok(sourcePatches.every(p=>result.statuses[p.index]!=='reachable'),'an obstacle inside the patch must prevent a false-green continuous sweep');
}

// An underside behind a solid roof cannot be colored green from a final pose
// alone: a vertical 3-axis approach must not pass through the roof.
const covered={size:[6,6,2],triangles:[...rectangle(0,0,6,6,0),[0,0,-2,6,6,-2,6,0,-2],[0,0,-2,0,6,-2,6,6,-2]]},coveredResult=inspect(covered,{...complete,tool:'ball'},{resolution:.5,maxSamples:6000});
const undersides=floorPatches(coveredResult,-2,[3,3,-2],1);assert.ok(undersides.length>0);assert.ok(undersides.every(p=>p.status!=='reachable'),'covered undersides are not reachable from above');

for(const [result,fixture,tool] of [[narrowSmall,narrow,complete],[narrowLarge,narrow,{...complete,diameter:6,flute:10,shankDiameter:6}],[deepBall,deep,ball],[deepCone,deep,{...ball,tool:'tapered-ball',shankDiameter:4}],[shaftClear,shaftPocket,slender],[shaftBlocked,shaftPocket,{...slender,shankDiameter:6}],[holderClear,holderPocket,holderTool],[holderBlocked,holderPocket,{...holderTool,holderDiameter:10}]])auditGreenFloor(result,fixture,tool);
const metrics={analyticPoseChecks,supportSamples,open:counts(openResult),channelSmall:counts(narrowSmall),channelLarge:counts(narrowLarge),deepBall:counts(deepBall),deepCone:counts(deepCone),slopeBall:counts(slopeBall),slopeFlat:counts(slopeFlat),shankBlocked:counts(shaftBlocked),holderBlocked:counts(holderBlocked),mixed:counts(mixedResult),limited:counts(limited),interiorObstacle:interiorResults.map(counts)};
if(artifactDirectory){
 await mkdir(artifactDirectory,{recursive:true});
 const fixturesPath=path.join(artifactDirectory,'reach-audit-fixtures.json'),metricsPath=path.join(artifactDirectory,'reach-metrics.json');
 await writeFile(fixturesPath,JSON.stringify({description:'Public synthetic fixtures. Replay each case with analyzeToolReach(model,tool,options). No user STL is included.',cases:auditedCases},null,2)+'\n');
 await writeFile(metricsPath,JSON.stringify({...metrics,artifacts:{fixtures:fixturesPath,metrics:metricsPath}},null,2)+'\n');
 console.log('Reach audit artifacts:',{fixturesPath,metricsPath});
}
console.log('PASS: independent reach audit — open surface, Ø2/Ø6 channel, deep tapered-tool collision, displaced slope contacts, shank and holder cylinders, relevant missing data, partial large triangles, budget unknown and covered underside.',metrics);
