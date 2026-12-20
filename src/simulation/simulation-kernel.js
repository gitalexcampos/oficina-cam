import {hasSpecialDrillProfile} from '../tools/drill-profile.js';
import {roughingKernel} from '../cam/roughing-kernel.js';

// One private instance per live stock. Nothing is serialized into the project
// or sent to the renderer except the usual Float64Array and stock metadata.
const simulations=new WeakMap();
const tools=['flat','ball','tapered-ball','drill','vbit'];

export function bindSimulationStock(stock){
 if(typeof process==='undefined'||process.env?.OFICINA_SIMULATION_JS!=='1'){
  const k=roughingKernel();
  if(k?.simulation_init&&k.simulation_sweep){
   try{
    const ptr=k.simulation_init(stock.nx,stock.ny,stock.dx,stock.dy,stock.x0,stock.y0,stock.bottom);
    if(ptr){
     const heights=new Float64Array(k.memory.buffer,ptr,stock.initialHeights.length);
     heights.set(stock.initialHeights);
     simulations.set(stock,{k,heights});
     stock.heights=heights;
     return stock;
    }
   }catch{
    // Only initialization may fall back. Never repeat a partially applied cut.
   }
  }
 }
 stock.heights=stock.initialHeights.slice();
 return stock;
}

export function cutterKernelParameters(p,profile){
 const kind=hasSpecialDrillProfile(p)?-1:tools.indexOf(p.tool);
 const tip=kind===4?p.tipDiameter/2:p.diameter/2;
 const slope=kind===4?Math.tan(p.vAngle*Math.PI/360):kind===2?Math.tan(p.taperAngle*Math.PI/180):0;
 return [kind,profile.radius,tip,profile.tangentRadius??0,profile.tangentZ??0,slope,kind===3?profile.offset(profile.radius):0];
}

export function simulationSweep(stock,a,b,p,profile,bounds){
 const state=simulations.get(stock);
 if(!state||state.heights!==stock.heights)return false;
 // Pass the same host trigonometry and flute-limited profile to both kernels.
 const [kind,radius,tip,tangent,join,slope,length]=cutterKernelParameters(p,profile);
 if(kind<0)return false;
 const removed=state.k.simulation_sweep(a[0],a[1],a[2],b[0],b[1],b[2],stock.removed,bounds,
  kind,radius,tip,tangent,join,slope,length);
 if(removed>=0){
  stock.removed=removed;
  stock.revision=(stock.revision??0)+1;
 }
 return true;
}
