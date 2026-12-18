import {roughingKernel} from '../roughing-kernel.js';

// G54 is a permutation of signed model axes. This lets a whole row share
// the same rounded Y while retaining JS toFixed(3) at machining ties.
function independentAxes(origin){
 const axes=origin.axes;
 return !axes||axes.length===3&&axes.every(row=>row.length===3&&row.every(v=>v===0||Math.abs(v)===1)&&row.filter(Boolean).length===1)
  &&new Set(axes.map(row=>row.findIndex(Boolean))).size===3;
}

function coverage(k,area,nx,ny,x0,y0,h,z,origin,round){
 const input=k.pocket_cover_init(nx,ny,x0,y0,h);
 if(!input)return null;
 new Uint8Array(k.memory.buffer,input,area.rawMask.length).set(area.rawMask);
 const ptr=k.pocket_covered(),cells=new Uint8Array(k.memory.buffer,ptr,nx*ny);
 // Nothing in pocket_paint allocates. This live view is used only until
 // the coverage audit finishes, before allocating the segment table.
 let point=(x,y)=>round([x0+(x+.5)*h,y0+(y+.5)*h,z],origin);
 if(independentAxes(origin)){
  const xs=Float64Array.from({length:nx},(_,x)=>round([x0+(x+.5)*h,y0,z],origin)[0]);
  const ys=Float64Array.from({length:ny},(_,y)=>round([x0,y0+(y+.5)*h,z],origin)[1]);
  const height=round([x0,y0,z],origin)[2];
  point=(x,y)=>[xs[x],ys[y],height];
 }
 return {cells,point,paint(a,b,r){k.pocket_paint(a[0],a[1],b[0],b[1],r);}};
}

function segmentSearch(k,groups,origin){
 if(!independentAxes(origin))return null;
 let count=0;
 for(const group of groups)for(const {row} of group.records)count+=row.length-1;
 const input=k.pocket_segments(count);
 if(!input)return null;
 const table=new Float64Array(k.memory.buffer,input,count*4),owners=new Uint32Array(count);
 let n=0;
 for(const [g,group] of groups.entries())for(const {row} of group.records)for(let i=1;i<row.length;i++){
  const a=row[i-1],b=row[i];
  table[4*n]=a[0];table[4*n+1]=a[1];table[4*n+2]=b[0];table[4*n+3]=b[1];owners[n++]=g;
 }
 // Each group belongs to this single, constant-Z layer. Keep the unrounded
 // Z of its source segment until the final JS coordinate conversion.
 return ([x,y],test)=>{
  let start=0,best=Infinity;
  for(;;){
   const i=k.pocket_candidate(x,y,start,best);
   if(i<0)break;
   const group=groups[owners[i]];
   best=test(group,table[4*i],table[4*i+1],table[4*i+2],table[4*i+3],group.records[0].row[0][2]);
   start=i+1;
  }
 };
}

// Only conventional 2D roughing uses this adapter. Profile machining and
// scallop finishing still call the standalone JS contourIsolines function.
export function createPocketKernel(mask,nx,ny,h){
 if(typeof process!=='undefined'&&process.env?.OFICINA_POCKET_JS==='1')return null;
 const k=roughingKernel();
 if(!k?.pocket_init)return null;
 const input=k.pocket_init(nx,ny,h);
 if(!input)return null;
 new Uint8Array(k.memory.buffer,input,mask.length).set(mask);
 const maximum=k.pocket_field();
 return {
  maximum,
  level(value,x0=0,y0=0){
   const length=k.pocket_level(value);
   if(length<0)throw Error('Contorno aberto na aproximação XY. Ajuste a resolução ou selecione outra face.');
   const data=new Float64Array(k.memory.buffer,k.pocket_points(),length),loops=[];
   for(let i=0;i<length;){
    const n=data[i++],loop=[];
    for(let j=0;j<n;j++)loop.push([data[i++]+x0,data[i++]+y0]);
    loops.push(loop);
   }
   return loops;
  },
  coverage:(...args)=>coverage(k,...args),
  segmentSearch:(groups,origin)=>segmentSearch(k,groups,origin)
 };
}
