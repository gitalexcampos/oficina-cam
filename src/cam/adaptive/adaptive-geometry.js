import {roughingKernel} from '../roughing-kernel.js';

// Exact protected XY projection of the STL above each cutting plane. A BVH
// indexes convex clipped facets, including vertical segments and point facets.
// Local contour refinement queries this source geometry instead of allocating
// a globally finer height raster or interpolating coarse cell maxima.
export function validateAdaptiveGeometryOptions(p){
 const mode=p.meshMode??'fixed';
 if(!['fixed','adaptive'].includes(mode))throw Error('Modo de resolução geométrica inválido.');
 const tolerance=p.meshTolerance??.1;
 if(mode==='adaptive'&&(!Number.isFinite(tolerance)||tolerance<.005||tolerance>5))throw Error('Tolerância adaptativa: use um valor entre 0,005 e 5 mm.');
}

function clipAbove(triangle,cutoff){
 const input=[triangle.slice(0,3),triangle.slice(3,6),triangle.slice(6,9)],out=[];
 for(let i=0;i<3;i++){
  const a=input[i],b=input[(i+1)%3],inside=a[2]>=cutoff,nextInside=b[2]>=cutoff;
  if(inside)out.push(a);
  if(inside!==nextInside){const t=(cutoff-a[2])/(b[2]-a[2]);out.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),cutoff]);}
 }
 return out;
}

function primitive(points){
 const vertices=[];
 for(const point of points){const a=[point[0],point[1]],last=vertices.at(-1);if(!last||a[0]!==last[0]||a[1]!==last[1])vertices.push(a);}
 if(vertices.length>1&&vertices[0][0]===vertices.at(-1)[0]&&vertices[0][1]===vertices.at(-1)[1])vertices.pop();
 if(!vertices.length)return null;
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity,area2=0;
 for(const [x,y] of vertices){minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);}
 for(let i=1;i+1<vertices.length;i++){const a=vertices[0],b=vertices[i],c=vertices[i+1];area2+=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);}
 return {vertices,minX,minY,maxX,maxY,area2};
}

function boxDistanceSquared(box,x,y){const dx=Math.max(box.minX-x,0,x-box.maxX),dy=Math.max(box.minY-y,0,y-box.maxY);return dx*dx+dy*dy;}

function nearestPrimitive(shape,x,y){
 const vertices=shape.vertices;
 if(shape.area2!==0){
  const sign=Math.sign(shape.area2);let inside=true;
  for(let i=0;i<vertices.length;i++){const a=vertices[i],b=vertices[(i+1)%vertices.length];if(sign*((b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]))<0){inside=false;break;}}
  if(inside)return {squared:0,nearest:[x,y]};
 }
 let squared=Infinity,nearest=null;
 for(let i=0;i<vertices.length;i++){
  const a=vertices[i],b=vertices[(i+1)%vertices.length],dx=b[0]-a[0],dy=b[1]-a[1],q=dx*dx+dy*dy,t=q?Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/q)):0,px=a[0]+t*dx,py=a[1]+t*dy,value=(x-px)**2+(y-py)**2;
  if(value<squared){squared=value;nearest=[px,py];}
 }
 return {squared,nearest};
}

function geometryPointSegmentSquared(point,a,b){
 const dx=b[0]-a[0],dy=b[1]-a[1],length=dx*dx+dy*dy,t=length?Math.max(0,Math.min(1,((point[0]-a[0])*dx+(point[1]-a[1])*dy)/length)):0;
 return (point[0]-a[0]-t*dx)**2+(point[1]-a[1]-t*dy)**2;
}

function geometrySegmentSegmentSquared(a,b,c,d){
 const ux=b[0]-a[0],uy=b[1]-a[1],vx=d[0]-c[0],vy=d[1]-c[1],qx=c[0]-a[0],qy=c[1]-a[1],cross=ux*vy-uy*vx;
 if(cross!==0){const t=(qx*vy-qy*vx)/cross,u=(qx*uy-qy*ux)/cross;if(t>=0&&t<=1&&u>=0&&u<=1)return 0;}
 return Math.min(geometryPointSegmentSquared(a,c,d),geometryPointSegmentSquared(b,c,d),geometryPointSegmentSquared(c,a,b),geometryPointSegmentSquared(d,a,b));
}

function geometrySegmentPrimitiveSquared(shape,a,b){
 let distance=Math.min(nearestPrimitive(shape,a[0],a[1]).squared,nearestPrimitive(shape,b[0],b[1]).squared);if(distance===0)return 0;
 const vertices=shape.vertices;
 for(let i=0;i<vertices.length;i++){distance=Math.min(distance,geometrySegmentSegmentSquared(a,b,vertices[i],vertices[(i+1)%vertices.length]));if(distance===0)return 0;}
 return distance;
}

function geometryBoxPairSquared(a,b){const dx=Math.max(a.minX-b.maxX,b.minX-a.maxX,0),dy=Math.max(a.minY-b.maxY,b.minY-a.maxY,0);return dx*dx+dy*dy;}

function buildIndex(shapes,stats){
 if(!shapes.length)return null;
 const node={minX:Infinity,minY:Infinity,maxX:-Infinity,maxY:-Infinity};
 for(const shape of shapes){node.minX=Math.min(node.minX,shape.minX);node.minY=Math.min(node.minY,shape.minY);node.maxX=Math.max(node.maxX,shape.maxX);node.maxY=Math.max(node.maxY,shape.maxY);}
 stats.indexNodes++;
 if(shapes.length<=8){node.shapes=shapes;stats.indexLeaves++;return node;}
 const xAxis=node.maxX-node.minX>=node.maxY-node.minY;
 shapes.sort((a,b)=>xAxis?(a.minX+a.maxX)-(b.minX+b.maxX):(a.minY+a.maxY)-(b.minY+b.maxY));
 const middle=Math.floor(shapes.length/2);node.left=buildIndex(shapes.slice(0,middle),stats);node.right=buildIndex(shapes.slice(middle),stats);return node;
}

const primitiveLimit=250000000;
const geometryBudgetError='Geometria adaptativa atingiu o limite de cálculo. Aumente a tolerância ou reduza a região.';
const faceLimitError='Geometria adaptativa excede 200 mil faces ativas. Reduza a complexidade do STL.';

function rustProjection(kernel,triangles,cutoff,stats){
 // Use a separate instance at each height. A fine pass can still consult
 // the previous plane, even after its successor has grown its own memory.
 const chunk=1024,ptr=kernel.geometry_start(cutoff);
 for(let start=0;start<triangles.length;start+=chunk){
  const count=Math.min(chunk,triangles.length-start);
  const input=new Float64Array(kernel.memory.buffer,ptr,count*9);
  for(let i=0;i<count;i++)input.set(triangles[start+i],9*i);
  if(!kernel.geometry_append(count))throw Error(faceLimitError);
 }
 // After construction the tree is immutable and queries allocate nothing.
 const resultPtr=kernel.geometry_finish();
 const output=new Float64Array(kernel.memory.buffer,resultPtr,4);
 const [primitiveCount,nodes,leaves]=output;
 stats.activePrimitives=primitiveCount;stats.indexNodes=nodes;stats.indexLeaves=leaves;stats.levelsBuilt++;
 function distance(){
  stats.primitiveChecks+=output[3];
  if(stats.primitiveChecks>primitiveLimit||Number.isNaN(output[0]))throw Error(geometryBudgetError);
  return output[0];
 }
 function point(x,y){
  if(!Number.isFinite(x)||!Number.isFinite(y))throw Error('Ponto de consulta geométrica inválido.');
  stats.queries++;
  kernel.geometry_point(x,y,primitiveLimit-stats.primitiveChecks);
  return distance();
 }
 function segment(a,b,stopBelow){
  if(!a||!b||!Number.isFinite(a[0])||!Number.isFinite(a[1])||!Number.isFinite(b[0])||!Number.isFinite(b[1]))
   throw Error('Segmento de consulta geométrica inválido.');
  stats.segmentQueries++;
  kernel.geometry_segment(a[0],a[1],b[0],b[1],primitiveLimit-stats.primitiveChecks,stopBelow);
  return distance();
 }
 const level={cutoff,primitiveCount,query(x,y){
  const distance=point(x,y);
  return {distance,nearest:distance===Infinity?null:[output[1],output[2]]};
 },segmentClearance:(a,b)=>segment(a,b,0)};
 Object.defineProperties(level,{
  kernel:{value:kernel},
  distanceAt:{value:point},
  collides:{value:(a,b,required)=>segment(a,b,required)<required}
 });
 return level;
}

export function createAdaptiveGeometry(model,p){
 validateAdaptiveGeometryOptions(p);
 const useRust=p.operation==='adaptive3d'&&!(typeof process!=='undefined'&&process.env?.OFICINA_GEOMETRY_JS==='1');
 let records;
 const stats={kind:'triangle-projection-bvh',sourceTriangles:model.triangles.length,levelsBuilt:0,levelCacheHits:0,queries:0,segmentQueries:0,primitiveChecks:0,indexNodes:0,indexLeaves:0,activePrimitives:0};
 let active=null;
 const level=cutZ=>{
  if(!Number.isFinite(cutZ))throw Error('Altura de consulta geométrica inválida.');
  const cutoff=cutZ-p.allowance-.002;
  if(active&&active.cutoff===cutoff){stats.levelCacheHits++;return active;}
  const kernel=useRust&&roughingKernel();
  if(kernel?.geometry_start)return active=rustProjection(kernel,model.triangles,cutoff,stats);
  records??=model.triangles.map(triangle=>({triangle,maxZ:Math.max(triangle[2],triangle[5],triangle[8])}));
  const shapes=[];
  for(const {triangle,maxZ} of records){
   // Equal-height floors are allowed, matching the planner's inward-rounded
   // height limit. This epsilon is far below its 0.004 mm motion safety margin.
   if(maxZ<=cutoff+1e-9)continue;
   const shape=primitive(clipAbove(triangle,cutoff));if(shape)shapes.push(shape);
  }
  if(shapes.length>200000)throw Error(faceLimitError);
  stats.indexNodes=0;stats.indexLeaves=0;stats.activePrimitives=shapes.length;stats.levelsBuilt++;
  const root=buildIndex(shapes,stats);
  active={cutoff,primitiveCount:shapes.length,query(x,y){
   if(!Number.isFinite(x)||!Number.isFinite(y))throw Error('Ponto de consulta geométrica inválido.');
   stats.queries++;if(!root)return {distance:Infinity,nearest:null};
   let best=Infinity,nearest=null;const stack=[root];
   while(stack.length){
    const node=stack.pop();if(boxDistanceSquared(node,x,y)>=best)continue;
    if(node.shapes){for(const shape of node.shapes){
     if(boxDistanceSquared(shape,x,y)>=best)continue;
     if(++stats.primitiveChecks>primitiveLimit)throw Error(geometryBudgetError);
     const candidate=nearestPrimitive(shape,x,y);if(candidate.squared<best){best=candidate.squared;nearest=candidate.nearest;if(best===0)return {distance:0,nearest};}
    }}else{
     const a=boxDistanceSquared(node.left,x,y),b=boxDistanceSquared(node.right,x,y);
     if(a<b){if(b<best)stack.push(node.right);if(a<best)stack.push(node.left);}else{if(a<best)stack.push(node.left);if(b<best)stack.push(node.right);}
    }
   }
   return {distance:Math.sqrt(best),nearest};
  },segmentClearance(a,b){
   if(!a||!b||![a[0],a[1],b[0],b[1]].every(Number.isFinite))throw Error('Segmento de consulta geométrica inválido.');
   stats.segmentQueries++;if(!root)return Infinity;
   const bounds={minX:Math.min(a[0],b[0]),minY:Math.min(a[1],b[1]),maxX:Math.max(a[0],b[0]),maxY:Math.max(a[1],b[1])};
   let best=Infinity;const stack=[root];
   while(stack.length){
    const node=stack.pop();if(geometryBoxPairSquared(bounds,node)>=best)continue;
    if(node.shapes){for(const shape of node.shapes){
     if(geometryBoxPairSquared(bounds,shape)>=best)continue;
     if(++stats.primitiveChecks>primitiveLimit)throw Error(geometryBudgetError);
     best=Math.min(best,geometrySegmentPrimitiveSquared(shape,a,b));if(best===0)return 0;
    }}else{
     const a=geometryBoxPairSquared(bounds,node.left),b=geometryBoxPairSquared(bounds,node.right);
     if(a<b){if(b<best)stack.push(node.right);if(a<best)stack.push(node.left);}else{if(a<best)stack.push(node.left);if(b<best)stack.push(node.right);}
    }
   }
   return Math.sqrt(best);
  }};
  return active;
 };
 return {level,stats};
}
