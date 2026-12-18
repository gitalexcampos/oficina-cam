import {roughingKernel} from '../roughing-kernel.js';
import {cutterKernelParameters} from '../../simulation/simulation-kernel.js';

// The conservative stock spans the complete operation history. Only the
// tool changes between predecessors, never the grid or its accumulated volume.
export function createRestKernel({nx,ny,x0,y0,h},bounds,bottom,top){
 if(typeof process!=='undefined'&&process.env?.OFICINA_REST_JS==='1')return null;
 if(nx*ny>750000)return null;
 const k=roughingKernel();
 if(!k?.rest_init||!k.rest_tool||!k.rest_sweep||!k.rest_stats)return null;
 let ptr;
 try{
  ptr=k.rest_init(nx,ny,x0,y0,h,bounds.minX,bounds.maxX,bounds.minY,bounds.maxY,bottom,top);
 }catch{
  // A stock which cannot be allocated may use the original JS algorithm.
  // Once a sweep starts, any failure must abort the calculation.
  return null;
 }
 if(!ptr)return null;
 return {
  tool(p,profile){k.rest_tool(...cutterKernelParameters(p,profile),p.flute);},
  sweep(a,b,arc){k.rest_sweep(a[0],a[1],a[2],b[0],b[1],b[2],arc?1:0);},
  finish(stats){
   const counts=new Float64Array(k.memory.buffer,k.rest_stats(),3);
   [stats.testedCells,stats.loweredCells,stats.removedVolume]=counts;
   // The worker transfers this stock with the completed toolpaths. Hand
   // it a compact owned buffer, never the module's entire linear memory.
   return new Float64Array(k.memory.buffer,ptr,nx*ny).slice();
  }
 };
}
