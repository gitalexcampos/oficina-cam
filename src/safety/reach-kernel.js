import {roughingKernel} from '../cam/roughing-kernel.js';
import {orderSurfaceIds} from '../cam/3d/parallel-kernel.js';
import {cutterProfile} from '../tools/cutter.js';

// Preserve the exact JS profile constants when the collision test expands
// or erodes the tool. Shank and holder are queried as flat cylinders.
export function createReachKernel(facets,tool){
 if(typeof process!=='undefined'&&process.env?.OFICINA_REACH_JS==='1')return null;
 const k=roughingKernel();
 if(!k?.reach_init)return null;
 const n=facets.length,kind=['flat','ball','tapered-ball'].indexOf(tool.tool);
 if(kind<0)return null;
 const slope=kind===2?Math.tan(tool.taperAngle*Math.PI/180):0,profile=cutterProfile(tool);
 const input=k.reach_init(n,kind,profile.radius,tool.diameter/2,profile.tangentRadius??0,profile.tangentZ??0,slope,tool.flute);
 if(!input)return null;
 const extents=new Float64Array(n*4),order=new Uint32Array(n);
 let maxZ=-Infinity;
 for(let i=0;i<n;i++){
  const f=facets[i],j=i*4;
  extents[j]=f.minX;extents[j+1]=f.maxX;extents[j+2]=f.minY;extents[j+3]=f.maxY;
  maxZ=Math.max(maxZ,f.maxZ);
 }
 orderSurfaceIds(extents,order,12);
 for(let start=0;start<n;start+=1024){
  const count=Math.min(1024,n-start),buffer=new Float64Array(k.memory.buffer,input,count*12);
  for(let j=0;j<count;j++){
   const f=facets[order[start+j]];
   buffer.set(f.triangle,j*12);
   if(f.normal)buffer.set(f.normal,j*12+9);
   else buffer.fill(0,j*12+9,j*12+12);
  }
  k.reach_append(count);
 }
 const address=k.reach_build();
 let patchData;
 return {maxZ,query(shape,pose,plane,patch,stats){
  if(plane){
   // Recreate the view after any growth of the candidate workspace.
   if(!patchData?.length)patchData=new Float64Array(k.memory.buffer,address,18);
   patchData.set(plane.point);patchData.set(plane.normal,3);
   if(patch){
    patchData.set(patch.offset,6);
    for(let i=0;i<3;i++)patchData.set(patch.vertices[i],9+i*3);
   }
  }
  const active=shape.tool==='flat'?0:kind;
  const p=active===2?cutterProfile(shape):null;
  const base=-Math.max(1,-pose[2]+shape.flute+shape.diameter+1);
  let result=k.reach_prepare(pose[0],pose[1],pose[2],base,active,p?.radius??shape.diameter/2,shape.diameter/2,
   p?.tangentRadius??0,p?.tangentZ??0,active===2?slope:0,!!plane,!!patch);
  if(result<0){
   // Sorting is needed only when the local tree has more than one leaf.
   // Keep the runtime's exact comparator so the facet budget is unchanged.
   const count=-result;
   orderSurfaceIds(new Float64Array(k.memory.buffer,k.reach_extents(),count*4),
    new Uint32Array(k.memory.buffer,k.reach_order(),count));
   result=k.reach_resolve();
  }
  stats.facetChecks+=result>>>1;
  return (result&1)===1;
 }};
}
