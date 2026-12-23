import assert from 'node:assert/strict';
import {generate,gcode} from '../../../src/cam/engine.js';
import {createSelectionGeometry} from '../../../src/geometry/selection-geometry.js';
import {createCavityGeometry} from '../../../src/cam/3d/cavity.js';
import {buildArea} from '../../../src/cam/2d/area.js';
import {adaptive2DMeshDomains} from '../../../src/cam/adaptive/adaptive-2d-domains.js';
import {createPlanarWallClearance} from '../../../src/cam/2d/planar-wall-clearance.js';
import {splitPlanarBoundaries} from '../../../src/geometry/planar-kernel.js';

const Instance=WebAssembly.Instance,prior=process.env.OFICINA_PLANAR_JS,camCoreFlag=process.env.OFICINA_CAM_CORE_JS;
const counts={planar_validate:0,planar_inside:0,planar_exposed:0,planar_query:0,planar_select:0,
 planar_sample:0,planar_offsets:0,planar_split:0,planar_wall:0};
WebAssembly.Instance=new Proxy(Instance,{construct(target,args){
 const instance=Reflect.construct(target,args);
 if(!instance.exports.planar_query)return instance;
 const api={...instance.exports};
 for(const name in counts)api[name]=(...values)=>{
  // Refresh any cached views of the boundary witness and scratch space.
  if(++counts[name]===3)api.memory.grow(1);
  return instance.exports[name](...values);
 };
 return {exports:api};
}});

function compare(label,routes,run){
 const before={...counts};
 process.env.OFICINA_PLANAR_JS='1';
 const expected=run();
 assert.deepEqual(counts,before,label+' must use the JavaScript reference');
 delete process.env.OFICINA_PLANAR_JS;
 const actual=run();
 for(const route of routes)assert.ok(counts[route]>before[route],label+' must run '+route);
 assert.deepEqual(actual,expected,label);
 return actual;
}
function rect(x,y,u,v,z=0){
 return [[x,y,z,u,y,z,u,v,z],[x,y,z,u,v,z,x,v,z]];
}
const box=(x,y,u,v)=>[[x,y],[u,y],[u,v],[x,v]];
const model={size:[40,24,3],triangles:rect(0,0,40,24)};
const area={tool:'flat',diameter:2,allowance:0,resolution:.375};
const cavity={bounds:{min:[1,1],max:[23,22]},seed:[4,4],planeZ:0,
 loops:[box(1,1,23,22),box(7,5,10,12),box(14,4,20,8).reverse()]};
const other={bounds:{min:[28,3],max:[38,20]},seed:[30,8],planeZ:-1,loops:[box(28,3,38,20)]};
try{
 delete process.env.OFICINA_CAM_CORE_JS;
 compare('shank and holder vs stock cells at multiple levels',['planar_wall','planar_select'],()=>{
  const walls=createPlanarWallClearance(model,{...area,marginX:.5,marginY:.75,top:0,flute:1,reach:2,
   shankDiameter:2.5,holderDiameter:7,holderLength:12});
  const a=walls.level(-1.5),b=walls.level(-3);
  const results=[];
  for(let i=0;i<151;i++){
   const guard=i%2?a:b,x=(i*23%93)/2-3,y=(i*59%127)/4-4;
   results.push(guard.query(x,y),guard.allowsMask(x,y),guard.segmentClearance([x,y],[x-3,y+1.25]));
  }
  return {results,summary:walls.summary()};
 });
 const frame=[...rect(0,0,20,5),...rect(0,15,20,20),...rect(0,4,5,16,-1),
  ...rect(15,4,20,16,-2),...rect(1,2,7,4,-3)];
 const projection={size:[20,20,3],triangles:[...frame,...rect(5,5,15,15)]};
 const faces={...area,areaMode:'faces',areaFaces:frame.map((_,i)=>i)};
 const selected=compare('overlapping facets and omitted hole',['planar_exposed','planar_query','planar_sample'],()=>{
  const g=createSelectionGeometry(projection,faces);
  const hits=[[0,0],[5,5],[10,10],[2.5,2.5],[-.01,7],[4.125,5.25]];
  for(let i=0;i<137;i++)hits.push([(i*37%151)/7,(i*63%149)/7]);
  return {segments:g.boundarySegments,points:hits.map(p=>g.query(...p)),
   cells:[[0,0,20,5],[0,0,20,5+1e-12],[1,1,4,4],[0,0,20,20]].map(r=>g.cellClearance(...r)),
   links:[g.segmentClearance([2,10],[18,10]),g.segmentClearance([2,2],[18,2]),
    g.segmentClearance([2,8],[8,2]),g.segmentClearance([-1,3],[2,3])],
   stats:{...g.stats},masks:buildArea(projection,faces)};
 });
 assert.equal(selected.points[2].distance,-5);
 assert.deepEqual(selected.cells,[0,-1,1,-1]);
 assert.deepEqual(selected.links,[0,2,0,-1]);

 for(const list of [[cavity],[cavity,other]]){
  const params={...area,areaMode:'cavity',areaCavities:list};
  const routes=['planar_validate','planar_query','planar_inside',list.length===1?'planar_sample':'planar_select'];
  const result=compare('cavities with islands x'+list.length,routes,()=>{
   const g=createCavityGeometry(model,params);
   return {segments:g.boundarySegments,points:[[4,4],[30,8],[9,8],[17,6],[10,8],[4,4]].map(p=>g.query(...p)),
    links:[g.segmentClearance([4,9],[12,9]),g.segmentClearance([5,15],[33,15]),g.segmentClearance([4,15],[18,15])],
    stats:{...g.stats},masks:buildArea(model,params)};
  });
  assert.ok(result.points[2].distance<0&&result.points[3].distance<0);
  assert.equal(result.points[1].distance>0,list.length===2);
  assert.ok(result.links[0]<=0&&result.links[1]<=0&&result.links[2]>0);
 }
 // An asymmetric crossing has nonzero signed area. Validation must inspect
 // non-adjacent edges rather than just fail the zero-area check.
 compare('self-intersection',['planar_validate'],()=>{
  const crossed={...cavity,loops:[[[1,1],[23,22],[1,22],[21,1]]]};
  assert.throws(()=>createCavityGeometry(model,{areaCavity:crossed}),/se cruzam ou se tocam/);
 });

 // Both collinear stock edges and through cuts exercise the original JS
 // splitter and the Wasm implementation through the same domain builder.
 const domains=compare('subtraction across and along the stock',['planar_split'],()=>{
  const obstacles=[...rect(4,0,8,24),...rect(14,-1,18,25),...rect(23,3,27,9),...rect(32,8,35,14)];
  return adaptive2DMeshDomains(model,{areaMode:'stock'},{obstacleTriangles:obstacles})
   .map(({outer,islands,bounds,seed,boundary})=>({outer,islands,bounds,seed,
    clearance:boundary.segmentClearance([1,12],[39,12]),point:boundary.query(24,5)}));
 });
 assert.equal(domains.length,3);
 assert.ok(domains.every(d=>d.clearance<=0&&d.point.distance<0));
 // Inspect both edge-local parameter lists before clamping or sorting.
 const line=(a,b)=>({a,b,min:a.map((v,i)=>Math.min(v,b[i])),max:a.map((v,i)=>Math.max(v,b[i])),cuts:[0,1]});
 const one=line([0,0],[8,0]),reverse=line([6,0],[2,0]),cross=line([4,-2],[4,2]);
 assert.equal(splitPlanarBoundaries([one],[reverse,cross],1e-7),true);
 assert.deepEqual(one.cuts,[0,1,.75,.25,.5]);
 assert.deepEqual(reverse.cuts,[0,1,1.5,-.5]);
 assert.deepEqual(cross.cuts,[0,1,.5]);

 const profile={...area,operation:'profile2d',flute:12,reach:26,step:.5,depth:1.5,meshMode:'adaptive',
  meshTolerance:.05,feed:800,plunge:150,rpm:15000,safe:5,top:0,marginX:6,marginY:6,direction:'x',
  originRef:'custom',originX:.1234,originY:-.2345,originZ:'model-top',originAxis:'y+',
  profilePassMode:'multiple',profileRampAngle:2,profileWidth:0,profileTabs:false,profileOffsetEnabled:true,
  profileOffset:.625,areaMode:'cavity',areaCavities:[cavity,other],limitTopRef:'stock-top',
  limitTopOffset:0,limitBottomRef:'model-bottom',limitBottomOffset:0};
 for(const silhouetteSide of ['inside','outside']){
  const generated=compare(silhouetteSide+' profile offsets',['planar_offsets','planar_sample','planar_query'],()=>{
   const progress=[],result=generate(model,{...profile,silhouetteSide},event=>progress.push(event));
   return {result,progress,nc:gcode(result,{postProcessor:'mach3'})};
  });
  assert.ok(generated.result.paths.length>1&&generated.nc.includes('M30'));
 }
 compare('external offset colliding with a neighbor',['planar_offsets','planar_query'],()=>{
  assert.throws(()=>generate(model,{...profile,silhouetteSide:'outside',profileOffset:1.625}),/invade outro contorno/);
 });
 console.log('PASS: planar selection, islands, cells, tangencies, splits, profile offsets, toolpaths and Mach3.',counts);
}finally{
 WebAssembly.Instance=Instance;
 if(prior===undefined)delete process.env.OFICINA_PLANAR_JS;else process.env.OFICINA_PLANAR_JS=prior;
 if(camCoreFlag!==undefined)process.env.OFICINA_CAM_CORE_JS=camCoreFlag;
}
