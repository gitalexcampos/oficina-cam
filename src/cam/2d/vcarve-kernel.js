import {roughingKernel} from '../roughing-kernel.js';

// Each operation owns its data. Share the scratch heap across disconnected
// regions, without putting Wasm objects in the drawing or saved project.
export function createVCarveKernel(){
 if(typeof process!=='undefined'&&process.env?.OFICINA_VCARVE_JS==='1')return null;
 const k=roughingKernel();
 if(!k?.vcarve_input||!k.vcarve_load||!k.vcarve_topology||!k.vcarve_near||!k.vcarve_sample||
    !k.vcarve_safe||!k.vcarve_begin_map||!k.vcarve_paint||!k.vcarve_spans||!k.vcarve_output)return null;
 function load(loops,rings,p,depth,arc,cap){
  const count=loops.reduce((n,sides)=>n+3+5*sides.length,0);
  const ptr=k.vcarve_input(count);
  if(!ptr)return false;
  const data=new Float64Array(k.memory.buffer,ptr,count);
  let j=0;
  for(let i=0;i<loops.length;i++){
   const edges=loops[i];
   data[j++]=edges.length;data[j++]=rings?.[i].area??0;data[j++]=rings?.[i].curved?1:0;
   for(const e of edges){
    data[j++]=e.a[0];data[j++]=e.a[1];data[j++]=e.b[0];data[j++]=e.b[1];data[j++]=e.len;
   }
  }
  const slope=p?Math.tan(p.vAngle*Math.PI/360):1;
  return !!k.vcarve_load(loops.length,p?p.tipDiameter/2:0,p?p.diameter/2:0,slope,p?.top??0,depth,arc,cap);
 }
 let point;
 return {
  topology(loops,rings,arc){
   if(!load(loops,rings,null,0,arc,0))return null;
   const ptr=k.vcarve_topology();
   return new Uint8Array(k.memory.buffer,ptr,rings.length*rings.length);
  },
  region(loops,p,depth,arc,cap){
   return load(loops,null,p,depth,arc,cap);
  },
  near:id=>k.vcarve_near(id),
  sample(x,y,nx,ny){
   const ptr=k.vcarve_sample(x,y,nx,ny);
   if(ptr<=1)return ptr;
   if(point?.buffer!==k.memory.buffer||point.byteOffset!==ptr)point=new Float64Array(k.memory.buffer,ptr,3);
   return [point[0],point[1],point[2]];
  },
  safe:(a,b,inside=false)=>!!k.vcarve_safe(a[0],a[1],a[2],b[0],b[1],b[2],inside),
  residual(rows,x,y,cell,nx,ny){
   if(!k.vcarve_begin_map(x,y,cell,nx,ny))return null;
   for(const row of rows)for(let i=1;i<row.length;i++){
    const a=row[i-1],b=row[i];
    if(!k.vcarve_paint(a[0],a[1],a[2],b[0],b[1],b[2]))return null;
   }
   const n=k.vcarve_spans(),ptr=k.vcarve_output(),spans=[];
   const data=new Float64Array(k.memory.buffer,ptr,4*n);
   for(let i=0;i<data.length;i+=4)spans.push([data[i],data[i+1],data[i+2],data[i+3]]);
   return {cell,spans};
  }
 };
}
