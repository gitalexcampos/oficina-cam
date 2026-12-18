import {roughingKernel} from './roughing-kernel.js';

// Keep the host's exact NC command identity (including string IDs), Math.hypot
// rounding and G54 directions. The planner owns only numerical motion data.
export function createTimingKernel(machine){
 const pageSize=16384;
 if(typeof process!=='undefined'&&process.env?.OFICINA_TIMING_JS==='1')return null;
 const k=roughingKernel();
 if(!k?.timing_init||!k.timing_round||!k.timing_push||!k.timing_plan||!k.timing_run||!k.timing_page||!k.timing_profile)return null;
 const axes=['x','y','z'].map(key=>machine.axes?.[key]);
 k.timing_init(machine.maxFeed,machine.rapidFeed,machine.acceleration,machine.junctionDeviation,
  ...axes.map(axis=>axis?.maxFeed??machine.maxFeed),...axes.map(axis=>axis?.acceleration??machine.acceleration));
 let command,fields,buffer;
 const pages=[];
 const table={pages,length:0,push,finish,profile,get,rounder};
 function rounder(origin,reference){
  const [x,y,z]=origin.position,[a,b,c]=origin.axes??[[1,0,0],[0,1,0],[0,0,1]];
  let rounded;
  return point=>{
   const ptr=k.timing_round(point[0],point[1],point[2],x,y,z,a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2]);
   if(!ptr)return reference(point);
   if(!rounded?.length)rounded=new Float64Array(k.memory.buffer,ptr,3);
   return [rounded[0],rounded[1],rounded[2]];
  };
 }
 function push(segment,newOperation){
  let status;
  if(segment.kind==='dwell'){
   command=undefined;
   const seconds=segment.pauseSeconds??segment.end-segment.start;
   if(!Number.isFinite(seconds))throw Error('Tempo de pausa inválido.');
   status=k.timing_push(2,seconds,0,0,0,0,0,0,0,0);
  }else{
   const g=segment.motionGeometry,previous=command;
   command=g?.commandId;
   let flags=(segment.kind==='rapid'?1:0)|(newOperation?4:0)|(previous!==undefined&&previous===command?8:0)|
    (g?.exactStop===true?16:0)|(g?.destinationOnly===true?32:0);
   if(g?.radius>0){
    for(const axis of g.arcAxes??[0,1,2])flags|=64<<axis;
   }
   let length=g?.length,start=g?.tangentStart;
   if(length==null||!start){
    const a=segment.a,b=segment.b,x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],norm=Math.hypot(x,y,z);
    length??=norm;
    if(!start){
     if(length===norm&&!g?.tangentEnd){
      flags|=512; // normalize this XYZ delta in Rust
      start=[x,y,z];
     }else start=norm?[x/norm,y/norm,z/norm]:[0,0,0];
    }
   }
   if(!Number.isFinite(length))throw Error('Movimento inválido para estimar o tempo de usinagem.');
   const end=g?.tangentEnd??start;
   status=k.timing_push(flags,length,segment.feed,g?.radius??0,start[0],start[1],start[2],end[0],end[1],end[2]);
  }
  if(status===1)throw Error('Movimento inválido para estimar o tempo de usinagem.');
  if(status===2)throw Error('Tempo de pausa inválido.');
  table.length++;
 }
 // Build views only after all appends. No storage allocation occurs during
 // playback, even when the simulation repeatedly seeks back to an earlier row.
 function refresh(){
  buffer=k.memory.buffer;
  for(let i=0;i*pageSize<table.length;i++){
   const n=Math.min(pageSize,table.length-i*pageSize);
   pages[i]=Array.from({length:6},(_,j)=>new Float64Array(buffer,k.timing_page(i,j),n));
  }
 }
 function get(index,field){
  if(!buffer?.byteLength)refresh();
  return pages[Math.floor(index/pageSize)][field][index%pageSize];
 }
 function finish(operations,durations){
  k.timing_plan();
  for(let i=0;i<operations.length;i++){
   const [first,operation]=operations[i],end=operations[i+1]?.[0]??table.length;
   durations[operation]=k.timing_run(first,end,durations[operation]??0);
  }
  refresh();
  return table.length?get(table.length-1,5):0;
 }
 function profile(index){
  const ptr=k.timing_profile(index);
  if(!fields?.length)fields=new Float64Array(k.memory.buffer,ptr,11);
  return {length:fields[0],entrySpeed:fields[1],exitSpeed:fields[2],peakSpeed:fields[3],acceleration:fields[4],
   duration:fields[5],accelerationTime:fields[6],cruiseTime:fields[7],decelerationTime:fields[8],
   accelerationDistance:fields[9],cruiseDistance:fields[10]};
 }
 return table;
}
