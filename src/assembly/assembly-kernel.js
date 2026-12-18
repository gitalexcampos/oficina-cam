import {roughingKernel} from '../cam/roughing-kernel.js';

// Keep the immutable model buffers in a runtime-only cache. No model, pose
// or Wasm pointer from these indexes goes into a project or worker message.
const disabled=()=>typeof process!=='undefined'&&process.env?.OFICINA_ASSEMBLY_JS==='1';
let kernel,footprints=new WeakMap(),slots=0,triangles=0;
const meshPool=[],meshBindings=new WeakMap();
function runtime(){
 if(disabled())return null;
 if(kernel===undefined){
  const k=roughingKernel();
  kernel=k?.assembly_alloc&&k.assembly_conflict&&k.assembly_sweep?k:null;
 }
 return kernel;
}

// A single Wasm heap can be shared by all translations of each oriented
// silhouette. Keep the footprint budget bounded even across project tabs.
function indexed(k,a,b){
 const count=xy=>footprints.has(xy)?0:xy.length/6;
 const extra=count(a)+(b&&b!==a?count(b):0);
 if(extra&&(slots>=127||triangles+extra>500000)){
  k.assembly_clear();
  slots=triangles=0;footprints=new WeakMap();
 }
 function put(xy){
  let slot=footprints.get(xy);
  if(slot!==undefined)return slot;
  const n=xy.length/6;
  if(!Number.isInteger(n)||n<1||n>250000)return null;
  slot=slots;
  const ptr=k.assembly_alloc(slot,n);
  if(!ptr)return null;
  new Float64Array(k.memory.buffer,ptr,xy.length).set(xy);
  if(!k.assembly_build(slot))return null;
  footprints.set(xy,slot);slots++;triangles+=n;
  return slot;
 }
 const i=put(a),j=b?put(b):0;
 return i===null||j===null?null:[i,j];
}

export function assemblyKernelConflict(a,positionA,b,positionB,gap){
 const k=runtime();
 if(!k)return null;
 const ids=indexed(k,a.xy,b.xy);
 if(!ids)return null;
 return !!k.assembly_conflict(ids[0],ids[1],positionB[0]-positionA[0],positionB[1]-positionA[1],gap);
}

export function assemblyKernelSweep(shape,x,y,u,v,gap,rapid){
 const k=runtime();
 if(!k)return null;
 const ids=indexed(k,shape.xy);
 return ids?!!k.assembly_sweep(ids[0],x,y,u,v,gap,rapid):null;
}

// For a tiny mesh, the JS loop costs less than the initial buffer transfer.
// The four most recently used source buffers cover copies and rotations,
// without reserving a Wasm heap for every part of a large assembly.
function sourceKernel(rows){
 if(rows.length<128||rows.length>250000||disabled())return null;
 const binding=meshBindings.get(rows);
 const found=binding?.count===rows.length?meshPool.indexOf(binding):-1;
 if(found>=0){
  const [slot]=meshPool.splice(found,1);meshPool.push(slot);return slot.k;
 }
 const k=meshPool.length===4?meshPool.shift().k:roughingKernel();
 if(!k?.assembly_mesh||!k.assembly_bounds||!k.assembly_hit)return null;
 const ptr=k.assembly_mesh(rows.length);
 if(!ptr)return null;
 const points=new Float64Array(k.memory.buffer,ptr,9*rows.length);
 let at=0;
 for(const row of rows)for(let i=0;i<9;i++)points[at++]=row[i];
 // Do not retain a closed project's JS triangles just to reuse a Wasm heap.
 const slot={count:rows.length,k};
 meshBindings.set(rows,slot);meshPool.push(slot);
 return k;
}
export function assemblyKernelBounds(rows,matrix){
 const k=sourceKernel(rows);
 if(!k)return null;
 const ptr=k.assembly_bounds(...matrix);
 const xyz=new Float64Array(k.memory.buffer,ptr,6);
 return {lo:[xyz[0],xyz[1],xyz[2]],hi:[xyz[3],xyz[4],xyz[5]]};
}

export function assemblyKernelPick(item,scale,x,y){
 const k=sourceKernel(item.model.triangles);
 return k?k.assembly_hit(...item.basis,...item.origin,scale,x,y):null;
}
