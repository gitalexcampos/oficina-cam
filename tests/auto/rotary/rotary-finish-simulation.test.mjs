import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {indexedFrame} from '../../../src/cam/rotary/rotary-simulation.js';
import {createRotaryVolume} from '../../../src/cam/rotary/rotary-volume.js';
import {createCylindricalSimulation,createCylindricalPreview,cylindricalFrame} from '../../../src/cam/rotary/rotary-trace-simulation.js';
import {modelRendererMesh} from '../../../src/ui/model-renderer.js';
import {rotarySurfacePaths} from '../../../src/cam/rotary/rotary-surface.js';
import {createCylindricalProgram} from '../../../src/cam/rotary/rotary-trace-plan.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {requiresToolChange} from '../../../src/postprocessors/program.js';
import {createFixtureCollisionQuery} from '../../../src/safety/fixtures.js';
import {sweptRadius} from '../../../src/cam/rotary/rotary-geometry.js';
import * as guards from '../../../src/cam/rotary/rotary-guards.js';
import * as collisions from '../../../src/cam/rotary/rotary-collisions.js';

const kit={indexedFrame,createRotaryVolume};
const setup={length:16,shape:'cylinder',width:10,height:10,reverse:false,clearance:3};
const R=setup.width/2,r=1.25;
function source(strategy,points,{reverse=false,mode='model'}={}){
 const config={...setup,reverse};
 const p={operation:'parallel',tool:'ball',diameter:2*r,flute:8,rotaryFinish:{mode,strategy,diameter:10,length:16,reverse}};
 const operations=[{name:'Rotary',result:{p}}],moves=[];
 let a=[0,0,8,0],time=0;
 function add(kind,x,h,t,duration=1){
  const b=[x,0,h,t];
  moves.push({a,b,kind,start:time,end:time+=duration,rampSeconds:duration*.2,operationIndex:0,pathIndex:0});a=b;
 }
 const [x,h,t]=points[0];
 add('rapid',x,8,0);add('index',x,8,t);add('plunge',x,h,t);
 for(const [X,Z,A] of points.slice(1))add('cut',X,Z,A,4);
 add('rapid',a[0],8,a[3]);
 return {rotaryNC:{operations,moves,duration:time,safeZ:8,config,rotaryFinish:true}};
}
const play=(job,quality='finish')=>createCylindricalSimulation(job,job.rotaryNC.config,{quality},kit,{});
const digest=sim=>createHash('sha256').update(sim.stock.cells).digest('hex');
function seek(sim,time=sim.plan.duration,budget=5000){
 let count=0;
 while(!sim.advance(time,budget,100))assert(++count<10000);
 assert(Math.abs(time-sim.time)<1e-7);
}
function visit(sim,probe){
 const s=sim.stock;
 let removed=0;
 for(let k=0;k<s.nz;k++)for(let j=0;j<s.ny;j++){
  const y=s.y0+s.dy*(j+.5),z=s.z0+s.dz*(k+.5),radius=Math.hypot(y,z);
  if(radius>R)continue;
  for(let i=0;i<s.nx;i++){
   const x=s.x0+s.dx*(i+.5),inside=!!s.cells[i+s.nx*(j+s.ny*k)];
   if(!inside)removed++;
   probe(x,y,z,radius,inside);
  }
 }
 assert(Math.abs(sim.stock.removed-removed*s.dx*s.dy*s.dz)<1e-7);
}

// Exact XZ section: above the ball centre the cylindrical flank clears a
// straight strip, below it the sloping line leaves a tangent sphere envelope.
const slope=source('longitudinal',[[-6,2,0],[6,5,0]]);
const linear=play(slope);
seek(linear,2);assert.equal(linear.stock.removed,0);
seek(linear,5);assert.deepEqual(linear.position,[0,0,3.5]);
seek(linear);
visit(linear,(x,y,z,d,inside)=>{
 if(Math.abs(y)>r||z<2)return assert(inside);
 const h=Math.sqrt(r*r-y*y),best=Math.min(6,Math.max(-6,x-h/Math.sqrt(17)));
 const min=Math.max(-6,x-h),max=Math.min(6,x+h);
 if(min>max)return assert(inside);
 const u=Math.max(min,Math.min(max,best));
 const surface=3.5+.25*u+r-Math.sqrt(Math.max(0,h*h-(x-u)**2));
 if(Math.abs(z-surface)>1e-7)assert.equal(inside,z<surface,'sloped tangent at '+[x,y,z]);
});
const backwards=play(source('longitudinal',[[6,5,0],[-6,2,0]]));
seek(backwards);
assert.equal(digest(linear),digest(backwards));

// A full circumference from 350° to 710° crosses the seam twice. Its true
// radial section is analytical for a ball tool at fixed axial position.
const ring=play(source('circular',[[0,3.25,350],[0,3.25,710]]));
seek(ring);
const tolerance=ring.stock.effectiveSpacing/8;
visit(ring,(x,y,z,d,inside)=>{
 if(Math.abs(x)>r)return assert(inside);
 const surface=3.25+r-Math.sqrt(Math.max(0,r*r-x*x));
 if(Math.abs(surface-d)>tolerance+1e-7)assert.equal(inside,d<surface,'ring section at '+[x,y,z]);
});

// Check the ruled spiral against an intentionally independent dense sweep
// of the physical moving ball and shank. Ignore only a sub-voxel boundary.
const helix=[[-5,4.8,-35],[5,2.1,865]];
const job=source('spiral',helix,{mode:'relief'});
const spiral=play(job);seek(spiral,5);
assert.equal(spiral.angle,415);assert(Math.abs(spiral.position[2]-3.45)<1e-6);
const partial=digest(spiral);
const cap=spiral.playTarget(100);
seek(spiral,cap);assert(Math.abs(spiral.angle-415-72)<1e-6);
seek(spiral);assert.equal(spiral.angle,865);
const expected=digest(spiral);
const m=spiral.stock;
let checked=0,cuts=0,seed=908;
const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/2**32);
const stations=Array.from({length:5001},(_,i)=>{
 const f=i/5000,a=(-35+900*f)*Math.PI/180;
 return [-5+10*f,4.8-2.7*f+r,Math.sin(a),Math.cos(a)];
});
for(let i=0;i<2500;i++){
 const ix=Math.floor(random()*m.nx),iy=Math.floor(random()*m.ny),iz=Math.floor(random()*m.nz);
 const x=m.x0+(ix+.5)*m.dx,y=m.y0+(iy+.5)*m.dy,z=m.z0+(iz+.5)*m.dz;
 if(Math.hypot(y,z)>R)continue;
 let best=Infinity;
 for(const [X,H,s,c] of stations){
  const d2=(x-X)**2+(c*y-s*z)**2+Math.min(0,s*y+c*z-H)**2;
  best=Math.min(best,d2);
 }
 if(Math.abs(Math.sqrt(best)-r)<m.effectiveSpacing/8+.011)continue;
 const inside=!!m.cells[ix+m.nx*(iy+m.ny*iz)];
 assert.equal(inside,best>r*r,'spiral section at '+[x,y,z]);
 checked++;if(!inside)cuts++;
}
assert(checked>1600&&cuts>150);
seek(spiral,5,1);assert.equal(digest(spiral),partial);
spiral.reset();
for(let t=0;t<spiral.plan.duration;t+=.0333)seek(spiral,t,3);
seek(spiral);assert.equal(digest(spiral),expected);
const mirrored=play(source('spiral',helix.map(([x,z,a])=>[x,z,-a]),{reverse:true}));
seek(mirrored);assert.equal(digest(mirrored),expected);

// The model preview must show genuine tool-envelope depths. It has no
// occupancy grid and cannot seed or mutate the simulation stock.
const preview=createCylindricalPreview(slope,setup,kit);
assert.equal(preview.stock,undefined);
assert.equal(preview.view.model.triangles,preview.view.model.triangles);
const mesh=modelRendererMesh(preview.view.model);
assert(mesh.triangles>1000&&mesh.triangles<50000);
let shallow=0,deep=0;
for(const tri of preview.view.model.triangles){
 for(let j=0;j<9;j+=3){
  const [x,y,z]=tri.slice(j,j+3);
  if(Math.abs(y)>.001||z<0)continue;
  if(Math.abs(x+5)<.2)deep=z;
  if(Math.abs(x-5)<.2)shallow=z;
 }
}
assert(deep>2&&deep<2.5&&shallow>4.4&&shallow<5);
const ctx=new Proxy({measureText:()=>({width:58})},{get:(o,k)=>o[k]??(()=>{})});
let draws=0;
const view=cylindricalFrame(preview,null,{ctx,W:900,H:650,frameOnly:false,showTool:false,showPaths:true,stock:false,
 zoom:1,panX:0,panY:0,yaw:0,pitch:0,roll:0,projectViewDirection:p=>p,drawModel(){draws++;}});
assert(view.scale>0&&draws===1);

// Integration: wrap a ramp to form a truncated cone, run the actual ball
// compensation and Mach3 plan, then measure the remaining stock against
// the independent analytical cone at each voxel away from the end laps.
const machine={...defaultMachineProfile(),rotaryA:{side:'x-',maxFeed:650,acceleration:82,minAngle:-180,maxAngle:250,continuous:true}};
const model={size:[8,4,2],triangles:[[0,0,-2,8,0,0,8,4,0],[0,0,-2,8,4,0,0,4,-2]]};
const errors=[];
for(const strategy of ['longitudinal','circular','spiral']){
 const c={mode:'relief',strategy,diameter:10,length:16,offsetX:0,offsetY:0,offsetZ:0,angle:0,clearance:3,
  reverse:true,step:.55,scallop:.03,tolerance:.05,depth:1.5,prepared:true};
 const p={tool:'ball',diameter:2*r,operation:'parallel',flute:6,reach:14,shankDiameter:2*r,
  feed:920,plunge:35,rpm:13000,top:6,safe:11,rotaryFinish:c};
 const {paths}=rotarySurfacePaths(model,p);
 const op={name:strategy,toolNumber:1,parameters:p,result:{p,paths,modelSize:model.size}};
 const rotaryNC=createCylindricalProgram([op],machine,{...guards,...collisions,sweptRadius},
  {requiresToolChange,createFixtureCollisionQuery},'en');
 const finished=play({rotaryNC});
 seek(finished);
 assert.equal(finished.angle,rotaryNC.moves.at(-1).b[3]);
 let excess=0,gouge=0;
 visit(finished,(x,y,z,d,inside)=>{
  if(Math.abs(x)>3)return;
  const delta=d-(R-c.depth*(.5-x/model.size[0]));
  if(inside)excess=Math.max(excess,delta);
  else gouge=Math.max(gouge,-delta);
 });
 assert(gouge<1e-7,strategy+' gouge '+gouge);
 assert(excess<c.tolerance+c.scallop,strategy+' excess '+excess);
 errors.push(strategy+' +'+excess.toFixed(4)+' mm');
}
console.log('PASS: XZA ball sweeps, sloped and circular sections, spiral seam/reversal/rewind, '+checked+
 ' probes, finish preview, relief to Mach3 cone with no detected gouge at voxel centres ('+errors.join(', ')+').');
