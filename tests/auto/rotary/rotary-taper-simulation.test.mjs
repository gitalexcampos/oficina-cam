import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {defaultLibraryTools} from '../../../src/tools/tool-library.js';
import {cutterProfile} from '../../../src/tools/cutter.js';
import {createRotaryVolume} from '../../../src/cam/rotary/rotary-volume.js';
import {indexedFrame} from '../../../src/cam/rotary/rotary-simulation.js';
import {createCylindricalSimulation} from '../../../src/cam/rotary/rotary-trace-simulation.js';
import {rotarySurfacePaths} from '../../../src/cam/rotary/rotary-surface.js';
import {createCylindricalProgram} from '../../../src/cam/rotary/rotary-trace-plan.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {requiresToolChange} from '../../../src/postprocessors/program.js';
import {createFixtureCollisionQuery} from '../../../src/safety/fixtures.js';
import {sweptRadius} from '../../../src/cam/rotary/rotary-geometry.js';
import * as guards from '../../../src/cam/rotary/rotary-guards.js';
import * as collisions from '../../../src/cam/rotary/rotary-collisions.js';

const T3=defaultLibraryTools().find(t=>t.toolNumber===3);
assert.deepEqual([T3.tool,T3.diameter,T3.taperAngle,T3.flute],['tapered-ball',1,4.18,20]);
const setup={shape:'cylinder',width:24,height:24,length:14,clearance:3};
const R=setup.width/2,r=T3.diameter/2,rad=Math.PI/180;
const sn=Math.sin(T3.taperAngle*rad),cs=Math.cos(T3.taperAngle*rad);
// Independent meridian check: the normal to the cone is (cos a,-sin a).
// Project onto the tangent direction to choose the spherical or linear part.
const distance=(d,h)=>d*sn+(h-r)*cs<=0?Math.hypot(d,h-r)-r:d*cs-(h-r)*sn-r;
const digest=sim=>createHash('sha256').update(sim.stock.cells).digest('hex');

function simulate(strategy,path,mode='model',reverse=false,tool=T3){
 const config={...setup,reverse},p={...tool,operation:'parallel',rotaryFinish:{mode,strategy}};
 const operations=[{result:{p}}];
 const point=([x,z,a])=>[x,0,z,reverse?-a:a];
 const moves=[{kind:'cut',a:point(path[0]),b:point(path[1]),start:0,end:2,operationIndex:0}];
 const rotaryNC={operations,moves,config,duration:2,safeZ:15,rotaryFinish:true};
 return createCylindricalSimulation({rotaryNC},config,{quality:'finish'},{createRotaryVolume,indexedFrame},{cutterProfile});
}
function seek(sim,t=2){
 let attempts=0;
 while(!sim.advance(t,5000,100))assert(++attempts<500);
 assert.equal(sim.stock.removed,sim.removedByOperation[0]);
}

// Sweeping a full turn reproduces the tool profile along the axial direction,
// both on the spherical cap and outside the nominal tip diameter.
const ring=simulate('circular',[[0,2,0],[0,2,360]]);
seek(ring);
const grid=ring.stock;
let sides=0,cap=0;
for(let k=0;k<grid.nz;k++)for(let j=0;j<grid.ny;j++){
 const radius=Math.hypot(grid.y0+(j+.5)*grid.dy,grid.z0+(k+.5)*grid.dz);
 if(radius>R)continue;
 for(let i=0;i<grid.nx;i++){
  const x=Math.abs(grid.x0+(i+.5)*grid.dx);
  const stock=!!grid.cells[i+grid.nx*(j+grid.ny*k)];
  if(x>1.25){assert(stock);continue;}
  const gap=distance(x,radius-2);
  if(Math.abs(gap)<=grid.effectiveSpacing/8+1e-7)continue;
  assert.equal(stock,gap>0);
  if(!stock&&x>r)sides++;
  if(!stock&&radius<2+r*(1-sn))cap++;
 }
}
assert(sides>1000&&cap>100);

// A stationary cutter must also leave a tangent frustum in the lazy preview
// mesh. Check rays both along and across the rotation axis, including the cap.
const imprint=simulate('longitudinal',[[0,2,0],[0,2,0]]);
let onCone=0,onCap=0;
for(const tri of imprint.view.model.triangles)for(let i=0;i<9;i+=3){
 const x=tri[i],y=tri[i+1],z=tri[i+2];
 if(Math.hypot(y,z)<1e-9||Math.hypot(y,z)>=R-1e-8)continue;
 assert(Math.abs(distance(Math.hypot(x,y),z-2))<1e-7);
 if(z<2+r*(1-sn))onCap++;
 else if(Math.abs(x)>r)onCone++;
}
assert(onCone>0&&onCap>0);

// A cutter with a shortened flute must never erase stock above it.
const short=simulate('longitudinal',[[-4,2,0],[4,2,0]],'relief',false,{...T3,flute:2});
seek(short);
const g=short.stock;
let cut=0;
for(let k=0;k<g.nz;k++)for(let j=0;j<g.ny;j++){
 const y=g.y0+(j+.5)*g.dy,z=g.z0+(k+.5)*g.dz;
 if(Math.hypot(y,z)>R)continue;
 const stock=!!g.cells[g.nx/2+g.nx*(j+g.ny*k)];
 assert.equal(stock,z>4||distance(Math.abs(y),z-2)>0);
 if(!stock)cut++;
}
assert(cut>50);

// Compare simultaneous X/Z/A motion across the angular seam with a dense
// independent sweep. Exclude only chord error plus half a station interval.
const path=[[-4,3,350],[4,6,620]],spiral=simulate('spiral',path,'relief');
seek(spiral);
const hash=digest(spiral),s=spiral.stock,n=3600;
const samples=Array.from({length:n+1},(_,i)=>{
 const t=i/n,a=(350+270*t)*rad;
 return [-4+8*t,3+3*t,Math.cos(a),Math.sin(a)];
});
const tol=s.effectiveSpacing/8+(Math.hypot(8,3)+270*rad*R)/(2*n);
let seed=451,probes=0,removed=0;
const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/2**32);
for(let k=0;k<2000;k++){
 const t=random(),a=(350+270*t)*rad,d=2+9*random();
 const ix=Math.floor((-4+8*t+4*random()-2-s.x0)/s.dx);
 const iy=Math.floor((Math.sin(a)*d-s.y0)/s.dy),iz=Math.floor((Math.cos(a)*d-s.z0)/s.dz);
 const x=s.x0+(ix+.5)*s.dx,y=s.y0+(iy+.5)*s.dy,z=s.z0+(iz+.5)*s.dz;
 let gap=Infinity;
 for(const [X,Z,c,b] of samples)gap=Math.min(gap,distance(Math.hypot(x-X,c*y-b*z),b*y+c*z-Z));
 if(Math.abs(gap)<=tol)continue;
 const stock=!!s.cells[ix+s.nx*(iy+s.ny*iz)];
 assert.equal(stock,gap>0,'helix at '+[x,y,z]);
 probes++;if(!stock)removed++;
}
assert(probes>1800&&removed>250);
spiral.reset();
for(let i=1;i<=137;i++)seek(spiral,2*i/137);
assert.equal(digest(spiral),hash);
const mirrored=simulate('spiral',path,'relief',true);
seek(mirrored);assert.equal(digest(mirrored),hash);
console.log('PASS: T3 rotary cap and taper, preview mesh, flute stop, replay, reverse and '+probes+' independent XZA probes.');

// Build equivalent, mirrored frusta from a closed mesh and a wrapped ramp.
// Simulate real Mach3 blocks against a Ø10 blank, excluding only the end laps.
const models={
 relief:{size:[8,4,2],triangles:[[0,0,-2,8,0,0,8,4,0],[0,0,-2,8,4,0,0,4,-2]]},
 model:{size:[8,10,10],triangles:[]}
};
function ringPoint(i,x,radius){
 const a=i*Math.PI/64;
 return [x,5+radius*Math.sin(a),radius*Math.cos(a)-5];
}
for(let i=0;i<128;i++){
 const a=ringPoint(i,0,5),b=ringPoint(i+1,0,5),c=ringPoint(i,8,3.5),d=ringPoint(i+1,8,3.5);
 models.model.triangles.push([...a,...b,...c],[...c,...b,...d],[0,5,-5,...a,...b],[8,5,-5,...c,...d]);
}
const machine={...defaultMachineProfile(),rotaryA:{side:'x-',maxFeed:650,acceleration:82,minAngle:-180,maxAngle:250,continuous:true}};
const engine={requiresToolChange,createFixtureCollisionQuery,cutterProfile};
for(const [mode,model] of Object.entries(models)){
 const errors=[];
 for(const strategy of ['longitudinal','circular','spiral']){
  const f={mode,strategy,diameter:10,length:16,offsetX:0,offsetY:0,offsetZ:0,angle:0,clearance:3,
   reverse:true,step:.55,scallop:.03,tolerance:.05,depth:1.5,prepared:true};
  const p={...T3,operation:'parallel',shankDiameter:6,top:6,safe:11,rotaryFinish:f};
  const {paths}=rotarySurfacePaths(model,p);
  const op={name:strategy,toolNumber:T3.toolNumber,parameters:p,result:{p,paths,modelSize:model.size}};
  const rotaryNC=createCylindricalProgram([op],machine,{...guards,...collisions,sweptRadius},engine,'en');
  const sim=createCylindricalSimulation({rotaryNC},rotaryNC.config,{quality:'finish'},{createRotaryVolume,indexedFrame},engine);
  seek(sim,rotaryNC.duration);
  const stock=sim.stock;
  let excess=0,gouge=0;
  for(let k=0;k<stock.nz;k++)for(let j=0;j<stock.ny;j++){
   const d=Math.hypot(stock.y0+(j+.5)*stock.dy,stock.z0+(k+.5)*stock.dz);
   if(d>5)continue;
   for(let i=0;i<stock.nx;i++){
    const x=stock.x0+(i+.5)*stock.dx;
    if(Math.abs(x)>3)continue;
    const delta=d-(5-f.depth*(.5+(mode==='model'?x:-x)/8));
    if(stock.cells[i+stock.nx*(j+stock.ny*k)])excess=Math.max(excess,delta);
    else gouge=Math.max(gouge,-delta);
   }
  }
  assert(gouge<1e-7&&excess<f.tolerance+f.scallop,JSON.stringify({mode,strategy,gouge,excess}));
  errors.push(strategy+' +'+excess.toFixed(4)+' mm');
 }
 console.log('PASS: T3 '+mode+' Mach3 replay without gouge at tested voxel centres ('+errors.join(', ')+').');
}
