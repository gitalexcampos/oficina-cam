import {camKernel} from '../cam/cam-kernel.js';

// Only a synchronous private staging pass owns a slot. Tokens are never
// read from project or post options. A callback returning a Promise closes
// its slot immediately, before any continuation can borrow the instance.
const idleNcKernels=new WeakMap();
export function withNcBatch(run){
 const token={};
 idleNcKernels.set(token,null);
 try{return run(token);}
 finally{idleNcKernels.delete(token);}
}

// Keep queues local to an iterator. An export can pause while another
// operation is previewed, preflighted or streamed to a different file.
export function createNcKernel(post,origin,safe,batch){
 if(typeof process!=='undefined'&&process.env?.OFICINA_NC_JS==='1')return null;
 // Take before nc_init: an interrupted or reentrant iterator can never
 // overwrite an active writer. nc_init replaces the entire Rust Writer.
 let k=idleNcKernels.get(batch)??camKernel();
 if(batch&&idleNcKernels.has(batch))idleNcKernels.set(batch,null);
 if(!k?.nc_init||typeof TextDecoder==='undefined')return null;
 const axes=origin.axes??[[1,0,0],[0,1,0],[0,0,1]];
 const ptr=k.nc_init(post.id==='grbl'?1:post.id==='linuxcnc'?2:0,safe-origin.position[2]);
 if(!ptr)throw Error(post.name+': percurso contém um comando ou valor inválido. Recalcule a operação antes de exportar.');
 const frame=new Float64Array(k.memory.buffer,ptr,12);
 frame.set(origin.position);
 for(let i=0;i<3;i++)frame.set(axes[i],3+i*3);
 const base=k.nc_events(),decoder=new TextDecoder();
 let count=0,events;
 function append(kind,x,y,z,feed=0){
  if(events?.buffer!==k.memory.buffer)events=new Float64Array(k.memory.buffer,base,1024*9);
  const offset=9*count++;
  events[offset]=kind;events[offset+1]=x;events[offset+2]=y;events[offset+3]=z;events[offset+4]=feed;
  return offset;
 }
 return {
  recycle(){
   if(k&&idleNcKernels.has(batch))idleNcKernels.set(batch,k);
   k=events=null;
  },
  rapidZ:z=>append(0,0,0,z),
  rapidXY:pt=>append(1,pt[0],pt[1],pt[2]),
  plunge:(z,feed)=>append(2,0,0,z,feed),
  line:(pt,feed,drill)=>append(drill?4:3,pt[0],pt[1],pt[2],feed),
  arc(arc,plane,feed){
   const [x,y,z]=arc.endPoint;
   const n=append((plane.code==='G17'?5:plane.code==='G18'?7:9)+(arc.clockwise?0:1),x,y,z,feed);
   events[n+5]=arc.center[0];events[n+6]=arc.center[1];
   events[n+7]=arc.startPoint[plane.axes[0]];events[n+8]=arc.startPoint[plane.axes[1]];
  },
  exact:enabled=>append(enabled?11:12,0,0,0),
  finish:()=>append(13,0,0,safe),
  // Reserve room for all events in one approach, including changes of mode.
  ready:()=>count>=1000,
  flush(){
   if(!count)return [];
   const length=k.nc_write(count);
   count=0;
   if(length===-2)throw Error('GRBL: um movimento excede o limite de 79 caracteres. Revise as coordenadas e os avanços da operação.');
   if(length<0)throw Error(post.name+': percurso contém um comando ou valor inválido. Recalcule a operação antes de exportar.');
   // All NC records are ASCII, one LF per emitted command. ncTextChunks
   // remains responsible for separators between records in the public API.
   return length?decoder.decode(new Uint8Array(k.memory.buffer,k.nc_output(),length-1)).split('\n'):[];
  }
 };
}
