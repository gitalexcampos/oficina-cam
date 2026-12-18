import {faceOutline,planarFace} from '../2d/area.js';

const outlineTolerance=.002;
const planeTolerance=1e-5;
const boundaryCheckBudget=30000000;

function topTriangleAt(model,[x,y]){
 let hit=null;
 for(const [index,t] of model.triangles.entries()){
  const ux=t[3]-t[0],uy=t[4]-t[1],vx=t[6]-t[0],vy=t[7]-t[1],det=ux*vy-uy*vx;
  if(!det)continue;
  const px=x-t[0],py=y-t[1],u=(px*vy-py*vx)/det,v=(ux*py-uy*px)/det;
  if(u< -1e-10||v< -1e-10||u+v>1+1e-10)continue;
  const z=t[2]+u*(t[5]-t[2])+v*(t[8]-t[2]);
  if(!hit||z>hit.z)hit={index,z};
 }
 return hit;
}

function boundaryIndex(edges){
 return [0,1].map(axis=>{
  let longest=0;
  const sorted=edges.map(([a,b])=>{
   const lo=Math.min(a[axis],b[axis]),hi=Math.max(a[axis],b[axis]);
   longest=Math.max(longest,hi-lo);
   return {a,b,lo,hi};
  }).sort((a,b)=>a.lo-b.lo);
  return {longest,sorted};
 });
}

// Either mesh outline can split a straight edge at different vertices.
// Compare the union of overlapping intervals in both directions.
function boundaryCovered(edges,index){
 let checks=0;
 for(const [a,b] of edges){
  const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
  if(length<=outlineTolerance)continue;
  const axis=Math.abs(dx)>=Math.abs(dy)?0:1;
  const {longest,sorted}=index[axis],lo=Math.min(a[axis],b[axis]),hi=Math.max(a[axis],b[axis]);
  let first=0,last=sorted.length;
  while(first<last){
   const mid=(first+last)>>1;
   if(sorted[mid].lo<lo-longest-outlineTolerance)first=mid+1;
   else last=mid;
  }
  const tx=dx/length,ty=dy/length,intervals=[];
  for(let i=first;i<sorted.length&&sorted[i].lo<=hi+outlineTolerance;i++){
   if(++checks>boundaryCheckBudget)return false;
   const {a:c,b:d,hi:otherHi}=sorted[i];
   if(otherHi<lo-outlineTolerance)continue;
   const cx=c[0]-a[0],cy=c[1]-a[1],ex=d[0]-a[0],ey=d[1]-a[1];
   if(Math.abs(tx*cy-ty*cx)>outlineTolerance||Math.abs(tx*ey-ty*ex)>outlineTolerance)continue;
   const start=tx*cx+ty*cy,end=tx*ex+ty*ey;
   intervals.push([Math.min(start,end),Math.max(start,end)]);
  }
  intervals.sort((a,b)=>a[0]-b[0]);
  let covered=0;
  for(const [start,end] of intervals){
   if(start>covered+outlineTolerance)break;
   covered=Math.max(covered,end);
   if(covered>=length-outlineTolerance)break;
  }
  if(covered<length-outlineTolerance)return false;
 }
 return true;
}

export function adaptive2DPlanarFloor(model,cavity,requestedBottom){
 const hit=topTriangleAt(model,cavity.seed);
 if(!hit||hit.z<=requestedBottom+planeTolerance||hit.z>=cavity.planeZ-planeTolerance)return null;
 const horizontal=t=>[2,5,8].every(i=>Math.abs(t[i]-hit.z)<=planeTolerance);
 if(!horizontal(model.triangles[hit.index]))return null;
 const faces=planarFace(model,hit.index);
 if(!faces.every(index=>horizontal(model.triangles[index])))return null;
 const {edges,bounds}=faceOutline(model,faces);
 if(!edges.length||['min','max'].some(key=>bounds[key].some((value,i)=>Math.abs(value-cavity.bounds[key][i])>outlineTolerance)))return null;
 const opening=cavity.loops.flatMap(loop=>loop.map((point,i)=>[point,loop[(i+1)%loop.length]]));
 if(!boundaryCovered(opening,boundaryIndex(edges))||!boundaryCovered(edges,boundaryIndex(opening)))return null;
 const [x,y]=cavity.seed;
 const loopArea=loop=>Math.abs(loop.reduce((sum,a,i)=>{
  const b=loop[(i+1)%loop.length];
  return sum+(a[0]-x)*(b[1]-y)-(a[1]-y)*(b[0]-x);
 },0))/2;
 const [outer,...holes]=cavity.loops;
 const openingArea=holes.reduce((area,loop)=>area-loopArea(loop),loopArea(outer));
 const floorArea=faces.reduce((sum,index)=>{
  const t=model.triangles[index];
  return sum+Math.abs((t[3]-t[0])*(t[7]-t[1])-(t[4]-t[1])*(t[6]-t[0]))/2;
 },0);
 const perimeter=opening.reduce((sum,[a,b])=>sum+Math.hypot(a[0]-b[0],a[1]-b[1]),0);
 if(Math.abs(floorArea-openingArea)>perimeter*outlineTolerance)return null;
 // Use the highest vertex in the matched patch before outward NC rounding.
 return faces.reduce((high,index)=>Math.max(high,model.triangles[index][2],model.triangles[index][5],model.triangles[index][8]),hit.z);
}
