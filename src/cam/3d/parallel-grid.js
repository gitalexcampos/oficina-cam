import {roughingKernel} from '../roughing-kernel.js';

// One separate instance per surface grid. The exact surface oracle uses
// another instance; neither owns any data in an exported stock envelope.
export function createParallelGrid(model,p,h,limits,profile){
 const reference=p.operation==='parallel'?'OFICINA_PARALLEL_JS':p.operation==='contours2d'?'OFICINA_POCKET_JS':
  p.operation==='rough'||p.operation==='adaptive3d'&&!p.adaptiveEngagement?'OFICINA_CONVENTIONAL_JS':null;
 if(!reference||(typeof process!=='undefined'&&process.env?.[reference]==='1'))return null;
 // The raster itself is tool-independent, but native contact supports
 // only these three profiles. Never reinterpret a new cutter as a ball.
 const kind=['flat','ball','tapered-ball'].indexOf(p.tool);
 if(profile&&kind<0)return null;
 const k=roughingKernel();
 if(!k?.parallel_grid_init)return null;
 const [w,d,z]=model.size,nx=Math.ceil(w/h),ny=Math.ceil(d/h);
 if(nx*ny>180000)throw Error('Malha muito grande. Aumente a resolução (mm).');
 // The tolerance planner uses only h unless an envelope must be returned.
 // The triangle work guard still applies in either case.
 const envelope=limits.assumesClearedAbove||p.operation==='adaptive3d'||p.operation==='contours2d',chunk=1024;
 const ptr=k.parallel_grid_init(nx,ny,h,z,!!profile||!!envelope);
 if(!ptr)return null;
 const input=new Float64Array(k.memory.buffer,ptr,chunk*9);
 for(let first=0;first<model.triangles.length;first+=chunk){
  const n=Math.min(chunk,model.triangles.length-first);
  for(let i=0;i<n;i++){
   const triangle=model.triangles[first+i];
   for(let j=0;j<9;j++)input[i*9+j]=triangle[j];
  }
  if(!k.parallel_grid_append(n))throw Error('STL muito complexo para esta resolução.');
 }
 // Copy only a published envelope. Its buffer must survive the worker
 // transfer, and retaining the Wasm heap here would expose unrelated bytes.
 const grid=envelope?{cells:new Float64Array(k.memory.buffer,k.parallel_grid_cells(),nx*ny).slice(),nx,ny,h,z}:{h};
 if(!profile)return {grid};
 k.parallel_grid_tool(kind,profile.radius,p.diameter/2,profile.tangentRadius??0,profile.tangentZ??0,
  kind===2?Math.tan(p.taperAngle*Math.PI/180):0,Math.min(h,p.step),p.allowance);
 return {grid,height(x,y){
  const result=k.parallel_grid_height(x,y);
  if(Number.isNaN(result))throw Error('Cálculo muito grande. Aumente resolução/passo ou reduza modelo.');
  return result;
 }};
}
