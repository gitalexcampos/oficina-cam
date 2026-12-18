function parallelTravel(paths){const travel={xy:0,z:0,distance:0};for(let i=1;i<paths.length;i++){const a=paths[i-1].at(-1),b=paths[i][0],dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];travel.xy+=Math.hypot(dx,dy);travel.z+=Math.abs(dz);travel.distance+=Math.hypot(dx,dy,dz);}return travel;}
function parallelDistanceSquared(a,b){return (a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2;}
function parallelBoxDistance(point,node){let distance=0;for(let axis=0;axis<3;axis++){const gap=Math.max(node.low[axis]-point[axis],point[axis]-node.high[axis],0);distance+=gap*gap;}return distance;}

// Finish nearby fragments of one region before crossing to another region on
// each raster row. This is only an ordering of complete finishing passes: no
// reversal, shortcut, joining move, or new cutter position is introduced.
export function orderParallelPaths(paths){
 const stats={method:'nearest-start-kdtree',reorderedPaths:0,originalTravel:{xy:0,z:0,distance:0},travel:{xy:0,z:0,distance:0},fallback:false,visitedNodes:0,testedCandidates:0};
 if(!Array.isArray(paths)||paths.length<2)return {paths,stats};
 if(paths.some(row=>!Array.isArray(row)||!row.length||![row[0],row.at(-1)].every(point=>Array.isArray(point)&&point.length>=3&&point.slice(0,3).every(Number.isFinite))))return {paths,stats:{...stats,fallback:true,reason:'invalid-endpoint'}};
 const originalTravel=parallelTravel(paths);stats.originalTravel=originalTravel;
 const nodes=new Array(paths.length);
 const build=(indices,parent=null)=>{
  if(!indices.length)return null;
  const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity];
  for(const index of indices)for(let axis=0;axis<3;axis++){const value=paths[index][0][axis];low[axis]=Math.min(low[axis],value);high[axis]=Math.max(high[axis],value);}
  let axis=0;for(let a=1;a<3;a++)if(high[a]-low[a]>high[axis]-low[axis])axis=a;
  indices.sort((a,b)=>paths[a][0][axis]-paths[b][0][axis]||a-b);
  const middle=indices.length>>1,index=indices[middle],node={index,point:paths[index][0],low,high,parent,left:null,right:null,active:indices.length,minIndex:index,used:false};nodes[index]=node;
  node.left=build(indices.slice(0,middle),node);node.right=build(indices.slice(middle+1),node);node.minIndex=Math.min(index,node.left?.minIndex??Infinity,node.right?.minIndex??Infinity);return node;
 };
 const tree=build(Array.from({length:paths.length},(_,i)=>i));
 const remove=index=>{let node=nodes[index];node.used=true;while(node){node.active--;node.minIndex=Math.min(node.used?Infinity:node.index,node.left?.minIndex??Infinity,node.right?.minIndex??Infinity);node=node.parent;}};
 const nearest=point=>{
  let bestIndex=Infinity,bestDistance=Infinity;
  const eligible=(node,distance)=>node?.active>0&&(distance<bestDistance||(distance===bestDistance&&node.minIndex<bestIndex));
  const visit=(node,distance)=>{
   if(!eligible(node,distance))return;stats.visitedNodes++;
   if(!node.used){stats.testedCandidates++;const candidate=parallelDistanceSquared(point,node.point);if(candidate<bestDistance||(candidate===bestDistance&&node.index<bestIndex)){bestDistance=candidate;bestIndex=node.index;}}
   let first=node.left,second=node.right,firstDistance=first?.active?parallelBoxDistance(point,first):Infinity,secondDistance=second?.active?parallelBoxDistance(point,second):Infinity;
   if(secondDistance<firstDistance||(secondDistance===firstDistance&&(second?.minIndex??Infinity)<(first?.minIndex??Infinity))){[first,second]=[second,first];[firstDistance,secondDistance]=[secondDistance,firstDistance];}
   if(first)visit(first,firstDistance);if(second)visit(second,secondDistance);
  };
  visit(tree,parallelBoxDistance(point,tree));return bestIndex;
 };
 const ordered=[paths[0]],indices=[0];remove(0);
 while(ordered.length<paths.length){const index=nearest(ordered.at(-1).at(-1));if(!Number.isInteger(index))return {paths,stats:{...stats,travel:originalTravel,fallback:true,reason:'unavailable-neighbor'}};ordered.push(paths[index]);indices.push(index);remove(index);}
 const candidateTravel=parallelTravel(ordered);
 // Greedy nearest-neighbor is not a global route solver. Retain the original
 // raster order whenever its complete transfer distance is shorter.
 if(candidateTravel.distance>originalTravel.distance+1e-9)return {paths,stats:{...stats,travel:originalTravel,candidateTravel,fallback:true,reason:'longer-route'}};
 stats.travel=candidateTravel;stats.reorderedPaths=indices.reduce((sum,index,position)=>sum+(index===position?0:1),0);
 return {paths:stats.reorderedPaths?ordered:paths,stats};
}
