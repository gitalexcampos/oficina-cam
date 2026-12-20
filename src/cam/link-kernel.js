import {isSpecialMill} from '../tools/cutter.js';
import {roughingKernel} from './roughing-kernel.js';
import {cutterKernelParameters} from '../simulation/simulation-kernel.js';

function disabled(){return typeof process!=='undefined'&&process.env?.OFICINA_LINK_JS==='1';}

// Local replay belongs to one operation. It deliberately does not borrow
// the simulation height field, whose center samples cannot certify a rapid.
export function createLinkKernel(p,profile,frame,limits,{nx,ny,x0,y0,h,initialTop,maxWork,roundGuard,clearance,oz,shank,holder,reach}){
 if(disabled()||isSpecialMill(p))return null;
 const k=roughingKernel();
 if(!k?.link_init||!k.link_cut||!k.link_plan||!k.link_stats)return null;
 const ptr=k.link_init(nx,ny,x0,y0,h,initialTop,maxWork,roundGuard,clearance,p.safe,oz,
  p.operation==='scallop',shank,holder,p.flute,reach,...cutterKernelParameters(p,profile));
 if(!ptr)return null;
 const minimum=limits?.enabled?limits.bottom??-Infinity:-Infinity,maximum=limits?.enabled?limits.top??Infinity:Infinity;
 const dot=(a,v)=>a[0]*v[0]+a[1]*v[1];
 return {
  cut:(a,b)=>!!k.link_cut(a[0],a[1],a[2],b[0],b[1],b[2]),
  plan(a,b,startZ,endZ,entries,retracts,index){
   const along=frame?Math.abs(dot(b,frame.along)-dot(a,frame.along)):0;
   const across=frame?Math.abs(dot(b,frame.cross)-dot(a,frame.cross)):0;
   const candidate=k.link_plan(a[0],a[1],a[2],b[0],b[1],b[2],startZ,endZ,p.step,along,across,minimum,maximum);
   const heights=new Float64Array(k.memory.buffer,ptr,2);
   entries[index]=heights[0];retracts[index]=heights[1];
   return !!candidate;
  },
  tested:()=>k.link_stats()
 };
}

// Controlled roughing has its own fronts and engagement checks. Only the
// whole-cell coverage and upper stock envelope are shared with conventional
// roughing. Never ask this private instance to discover contours or levels.
export function createTransferGrid(nx,ny,h,x0,y0){
 if(disabled())return null;
 const k=roughingKernel();
 if(!k?.link_grid_init||!k.link_grid_init(nx,ny,h,x0,y0))return null;
 const view=(id,Type=Float64Array)=>new Type(k.memory.buffer,k.conventional_buffer(id),nx*ny);
 return {
  seed(initial,stock){view(0).set(initial);view(2,Uint8Array).set(stock);},
  cut:(a,b,r,z)=>k.conventional_cut(a[0],a[1],b[0],b[1],r,z,false),
  highest:(a,b,r)=>k.conventional_probe(a[0],a[1],b[0],b[1],r,0,0),
  cleared:()=>view(9)
 };
}

// A stopped move is evaluated in work coordinates. Preserve the host's
// three-term Math.hypot rounding at exact route-cost ties.
export function createLinkMotion(origin,machine){
 if(disabled()||!origin?.position||!machine)return null;
 const axes=origin.axes??[[1,0,0],[0,1,0],[0,0,1]];
 if(axes.length!==3||!axes.every(row=>row.length===3&&row.every(x=>x===0||Math.abs(x)===1)&&row.filter(Boolean).length===1))return null;
 const [x,y,z]=axes.map(row=>row.findIndex(Boolean));
 if(new Set([x,y,z]).size!==3)return null;
 const feeds=[],accels=[];
 for(const axis of ['x','y','z']){
  feeds.push(machine.axes?.[axis]?.maxFeed??machine.maxFeed);
  accels.push(machine.axes?.[axis]?.acceleration??machine.acceleration);
 }
 const params=[machine.maxFeed,machine.rapidFeed,machine.acceleration,...feeds,...accels];
 if(!params.every(v=>Number.isFinite(v)&&v>0))return null;
 const k=roughingKernel();
 if(!k?.link_motion||!k.link_duration)return null;
 k.link_motion(...params);
 const o=origin.position;
 // Reflections disappear under magnitude. Subtract the origin separately
 // from each endpoint, exactly as toWork does, before taking the difference.
 function delta(a,b,i){return ((b[i]??0)-o[i])-((a[i]??0)-o[i]);}
 return (a,b,kind,feed)=>{
  const dx=delta(a,b,x),dy=delta(a,b,y),dz=delta(a,b,z),length=Math.hypot(dx,dy,dz),rapid=kind==='rapid';
  if(!Number.isFinite(length)||!rapid&&(!Number.isFinite(feed)||!(feed>0)))throw Error('Movimento inválido para estimar o tempo de usinagem.');
  return k.link_duration(dx,dy,dz,length,feed,rapid);
 };
}
