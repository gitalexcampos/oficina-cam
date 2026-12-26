import {stepHolesForModel} from '../importers/step-profiles.js';
import {assemblyCAD} from '../assembly/assembly-cad.js';
import {verifiedMeshBores} from '../cam/2d/future-drill-caps.js';

// Solve for the circle in coordinates relative to the sample centroid. This
// is only a candidate. The bore proof checks every chord, wall and lower rim.
function fittedCircle(points){
 if(points.length<16)return;
 const n=points.length,mx=points.reduce((s,p)=>s+p[0],0)/n,my=points.reduce((s,p)=>s+p[1],0)/n;
 let xx=0,yy=0,xy=0,xr=0,yr=0;
 for(const [px,py] of points){
  const x=px-mx,y=py-my,r2=x*x+y*y;
  xx+=x*x;yy+=y*y;xy+=x*y;xr+=x*r2;yr+=y*r2;
 }
 const det=xx*yy-xy*xy;
 if(!(det>1e-4*(xx+yy)**2))return;
 const x=mx+(yy*xr-xy*yr)/(2*det),y=my+(xx*yr-xy*xr)/(2*det);
 const radius=([u,v])=>Math.hypot(u-x,v-y);
 const r=points.reduce((sum,p)=>sum+radius(p),0)/n;
 if(!(r>0)||points.some(p=>Math.abs(radius(p)-r)>Math.min(1e-5,r*1e-4)))return;
 return {xy:[x,y],r,faces:[]};
}

function meshHoles(model,plane=0){
 // Use exact shared vertices. Never bridge a gap by snapping nearby ends.
 const nodes=new Map(),selected=new Set(),holes=[];
 function vertex(t,i){
  const x=t[i],y=t[i+1],key=x+','+y;
  if(!nodes.has(key))nodes.set(key,{point:[x,y],links:[]});
  return nodes.get(key);
 }
 for(const [i,t] of model.triangles.entries()){
  const count=Number(t[2]===plane)+Number(t[5]===plane)+Number(t[8]===plane);
  if(count===3)selected.add(i);
  if(count!==2)continue;
  const low=t[2]!==plane?0:t[5]!==plane?3:6;
  const a=vertex(t,(low+3)%9),b=vertex(t,(low+6)%9);
  a.links.push(b);b.links.push(a);
  if(nodes.size>100000)return [];
 }
 for(const node of nodes.values()){
  if(node.seen)continue;
  const points=[],stack=[node];
  let closed=true;
  while(stack.length){
   const current=stack.pop();
   if(current.seen)continue;
   current.seen=true;points.push(current.point);
   if(current.links.length!==2)closed=false;
   for(const adjacent of current.links)if(!adjacent.seen)stack.push(adjacent);
  }
  const hole=closed&&fittedCircle(points);
  if(hole)holes.push(hole);
 }
 return verifiedMeshBores(model,selected,plane,holes).map(({xy,r})=>({center:xy,radius:r,z:plane}));
}

// Work in the same oriented millimetre frame as resolveOrigin. STEP evidence
// takes precedence: unsupported CAD never becomes a guessed mesh circle.
export function originHoles(source,original,model,layout){
 if(model.dxf||model.assemblyLimited||model.assemblyIssues?.overlaps.length||model.assemblyIssues?.outside.length)return [];
 const topRims=(profiles,top)=>profiles.filter(p=>Math.abs(p.z-top)<1e-5).map(({circle,z})=>({...circle,z}));
 if(!model.assemblyParts&&source?.format!=='step'&&!source?.step)return meshHoles(model);
 try{
  if(!model.assemblyParts)return topRims(stepHolesForModel(source,original,model),0);
  const cad=assemblyCAD(layout,model);
  return model.assemblyParts.flatMap(({id,step,max,start,count})=>step
   ?topRims(cad.profiles([id],true),max[2])
   :meshHoles({triangles:model.triangles.slice(start,start+count)},max[2]));
 }catch{
  // Unsupported placements must leave the stock picker and manual XY usable.
  return [];
 }
}

// Project the actual opening, independent of the operator's chosen Z datum.
// Keep the same screen segments for painting and picking, including roll.
export function projectedOriginRims(holes,project,scale,pitch){
 if(Math.sin(pitch)<.12)return [];
 return holes.map(hole=>{
  const {center:[x,y],radius:r,z}=hole,center=project([x,y,z]),radius=r*scale;
  const n=Math.min(512,Math.max(24,Math.ceil(Math.PI*Math.sqrt(radius/.4))));
  const points=Array.from({length:n},(_,i)=>{
   const a=i*2*Math.PI/n;
   return project([x+r*Math.cos(a),y+r*Math.sin(a),z]);
  });
  points.push(points[0]);
  return {hole,center,radius,points};
 });
}
