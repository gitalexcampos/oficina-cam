import assert from 'node:assert/strict';
import {generate,gcode} from '../../../src/cam/engine.js';
import {contourIsolines,demoContours2D} from '../../../src/cam/2d/contours-2d.js';
import {createPocketKernel} from '../../../src/cam/2d/pocket-kernel.js';
import {readDXF,prepareDXFDrawing,dxfStockModel,dxfPaths} from '../../../src/importers/dxf.js';
import {motionPlan} from '../../../src/simulation/simulation.js';

const model=demoContours2D(),base={operation:'contours2d',tool:'flat',diameter:4,flute:20,reach:40,step:3.2,resolution:.5,
 feed:1800,plunge:300,rpm:15000,safe:10,depth:1.5,allowance:0,marginX:8,marginY:8,top:1,direction:'x',
 areaMode:'silhouette',meshMode:'adaptive',meshTolerance:.03,originRef:'custom',originX:.1234,originY:-.2345,
 originZ:'custom',originZValue:.4567,originAxis:'y-'};
const rectangle={size:[40,30,5],triangles:[[0,0,0,40,0,0,40,30,0],[0,0,0,40,30,0,0,30,0]]};
const raw=[0,'SECTION',2,'ENTITIES',0,'CIRCLE',10,15,20,15,40,10,0,'CIRCLE',10,42,20,15,40,8,0,'ENDSEC',0,'EOF',''].join('\n');
const drawing=dxfStockModel(prepareDXFDrawing(readDXF(raw),{unit:'mm',thickness:6,name:'pockets.dxf'}));
const jobs=[
 [rectangle,base],
 [model,{...base,meshMode:'fixed',originAxis:'x-',contourHeight:'surface',step:2.4}],
 [model,{...base,silhouetteSide:'outside',originAxis:'y+',contourHeight:'lower',allowance:.1}],
 [drawing,{...base,areaMode:'dxf-profile',dxfProfileIds:[dxfPaths(drawing.dxf)[0].id],contourMultiLayer:true,
           contourDepthMode:'fixed',contourDepth:3.4,diameter:3,step:1.3,marginX:0,marginY:0,top:0,originAxis:'x+'}]
];

// Independent brute-force oracle for the Euclidean transform, including
// thin grids, tied saddle decisions and levels equal to the node values.
function checkFields(){
 let seed=177;
 for(let round=0;round<20;round++){
  const nx=3+round%9,ny=3+(round*7)%13,h=.13+round*.02;
  const mask=new Uint8Array(nx*ny),excluded=[];
  for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
   seed=(Math.imul(1664525,seed)+1013904223)>>>0;
   if(x&&y&&x<nx-1&&y<ny-1&&seed%5!==0)mask[y*nx+x]=1;
   else excluded.push([x,y]);
  }
  const field=Float64Array.from(mask,(_,i)=>{
   const x=i%nx,y=Math.floor(i/nx);
   return Math.sqrt(Math.min(...excluded.map(([a,b])=>(x-a)**2+(y-b)**2)))*h;
  });
  const pocket=createPocketKernel(mask,nx,ny,h);
  assert.ok(pocket,'missing conventional 2D Wasm module');
  assert.equal(pocket.maximum,Math.max(...field));
  for(const level of [.5*h,h,Math.SQRT2*h,1.6*h,3*h]){
   const expected=contourIsolines(field,nx,ny,h,level).map(loop=>loop.map(([x,y])=>[x-1.5,y+2]));
   assert.deepEqual(pocket.level(level,-1.5,2),expected);
  }
 }
}

const saved=process.env.OFICINA_POCKET_JS,all=process.env.OFICINA_CAM_CORE_JS;
const NativeInstance=WebAssembly.Instance,called=new Set();
try{
 delete process.env.OFICINA_CAM_CORE_JS;
 delete process.env.OFICINA_POCKET_JS;
 checkFields();
 // Ensure each stage is reached through generate(), not just through the
 // direct kernel test, and that the opt-out actually exercises the fallback.
 WebAssembly.Instance=class extends NativeInstance{
  get exports(){
   const api={...super.exports};
   for(const [name,fn] of Object.entries(api))if(name.startsWith('pocket_')){
    api[name]=(...args)=>{called.add(name);return fn(...args);};
   }
   return api;
  }
 };
 let residuals=0;
 for(const [part,p] of jobs){
  called.clear();
  process.env.OFICINA_POCKET_JS='1';
  const ref=generate(part,p);
  assert.equal(called.size,0);
  delete process.env.OFICINA_POCKET_JS;
  const result=generate(part,p);
  for(const name of ['pocket_field','pocket_level','pocket_covered','pocket_paint'])assert(called.has(name),name);
  assert.deepEqual(result,ref);
  assert.equal(gcode(result),gcode(ref));
  assert.equal(motionPlan(result).duration,motionPlan(ref).duration);
  assert.equal(result.contours.coverage.remainingCells,0);
  if(result.contours.coverage.residualPaths){
   assert(called.has('pocket_candidate'));
   residuals+=result.contours.coverage.residualPaths;
  }
 }
 assert.ok(residuals>0);
 console.log('PASS: 100 planar isoline levels and exact conventional pocket, cleanup, layer, link and Mach3 parity.');
}finally{
 WebAssembly.Instance=NativeInstance;
 if(saved===undefined)delete process.env.OFICINA_POCKET_JS;else process.env.OFICINA_POCKET_JS=saved;
 if(all!==undefined)process.env.OFICINA_CAM_CORE_JS=all;
}
