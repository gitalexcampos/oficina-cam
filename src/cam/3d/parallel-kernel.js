import {camKernel} from '../cam-kernel.js';

// Use the runtime's stable Array.sort with the exact original expression.
// Reassociating the two subtractions can change the witness on a shared edge.
// Only IDs and four XY extents per facet are needed during construction.
export function orderSurfaceIds(extents,order,leafSize=8){
 function partition(ids,start){
  if(ids.length<=leafSize){order.set(ids,start);return;}
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
  for(const id of ids){
   const i=4*id;
   x0=Math.min(x0,extents[i]);x1=Math.max(x1,extents[i+1]);
   y0=Math.min(y0,extents[i+2]);y1=Math.max(y1,extents[i+3]);
  }
  const offset=x1-x0>=y1-y0?0:2;
  ids.sort((a,b)=>{
   const i=4*a+offset,j=4*b+offset;
   return extents[i]+extents[i+1]-extents[j]-extents[j+1];
  });
  const mid=Math.floor(ids.length/2);
  partition(ids.slice(0,mid),start);
  partition(ids.slice(mid),start+mid);
 }
 partition(Array.from({length:order.length},(_,i)=>i),0);
}

// One slot in the editor's sole warm worker. The same 8 MiB budget
// therefore bounds both the active project and the application. Heap views
// are transient: keep private copies of the sort inputs and output only.
export function createSurfaceOrderCache(limit=8*1024*1024){
 let entry=null,hits=0,misses=0,evictions=0;
 function clear(){
  if(entry)evictions++;
  entry=null;
 }
 function sort(key,extents,order){
  const bytes=extents.byteLength+order.byteLength+2*key.length;
  // Compare every input of the stable sort, including signed zero, order
  // and the supplemental CAD facets. Leaf size is fixed at eight here.
  if(entry?.key===key&&entry.order.length===order.length&&entry.extents.length===extents.length&&
   extents.every((v,i)=>Object.is(v,entry.extents[i]))){
   order.set(entry.order);hits++;return;
  }
  misses++;clear();
  orderSurfaceIds(extents,order);
  if(bytes>limit||!extents.every(Number.isFinite))return;
  try{entry={key,bytes,extents:extents.slice(),order:order.slice()};}
  catch{/* The original sort has already filled the private instance. */}
 }
 return {sort,clear,stats:()=>({hits,misses,evictions,bytes:entry?.bytes??0})};
}

export function createParallelSurface(model,p,profile,cad,organize,sort=orderSurfaceIds){
 const reference=p.operation==='parallel'?'OFICINA_PARALLEL_JS':p.operation==='zContour'?'OFICINA_Z_CONTOUR_JS':
  p.operation==='rough'?'OFICINA_CONVENTIONAL_JS':null;
 if(!reference||(typeof process!=='undefined'&&process.env?.[reference]==='1'))return null;
 const kind=['flat','ball','tapered-ball'].indexOf(p.tool);
 const facets=cad?.planarFacets??[],n=model.triangles.length+facets.length;
 if(kind<0||!n)return null;
 const k=camKernel();
 if(!k?.parallel_start)return null;
 const input=k.parallel_start(n,kind,profile.radius,p.diameter/2,profile.tangentRadius??0,
  profile.tangentZ??0,kind===2?Math.tan(p.taperAngle*Math.PI/180):0,-model.size[2],p.allowance+.004);
 if(!input)return null;
 const extents=new Float64Array(4*n);
 let order;
 for(let start=0;start<n;start+=1024){
  const count=Math.min(1024,n-start),chunk=new Float64Array(k.memory.buffer,input,9*count);
  for(let j=0;j<count;j++){
   const id=start+j,t=id<model.triangles.length?model.triangles[id]:facets[id-model.triangles.length];
   chunk.set(t,9*j);
   const i=id*4;
   extents[i]=Math.min(t[0],t[3],t[6]);extents[i+1]=Math.max(t[0],t[3],t[6]);
   extents[i+2]=Math.min(t[1],t[4],t[7]);extents[i+3]=Math.max(t[1],t[4],t[7]);
  }
  order=k.parallel_append(count);
 }
 organize();
 sort(extents,new Uint32Array(k.memory.buffer,order,n));
 return surfaceQueries(k,k.parallel_finish());
}

// A row may grow the instance's linear memory. No caller retains a view
// into it, including when later layers revisit an earlier certificate.
function surfaceQueries(k,ptr){
 let view;
 const result=()=>view?.length?view:(view=new Float64Array(k.memory.buffer,ptr,6));
 return {
  query(x,y,z,u,v,w,mode,budget){
   k.parallel_query(x,y,z,u,v,w,mode,budget);
   return result();
  },
  rowCertificates(frame,cross,stats){
   const cardinal=typeof frame==='boolean';
   const [ux,uy]=cardinal?(frame?[1,0]:[0,1]):frame.along;
   const [vx,vy]=cardinal?[uy,ux]:frame.cross;
   const address=k.parallel_row(ux,uy,vx,vy,cross,cardinal);
   const [count,checks]=result();
   stats.rowFacetChecks+=checks;
   const items=new Float64Array(k.memory.buffer,address,count*4),out=new Array(count);
   for(let j=0,i=0;j<count;j++,i+=4)out[j]={lo:items[i],hi:items[i+1],slope:items[i+2],intercept:items[i+3]};
   return out;
  }
 };
}
