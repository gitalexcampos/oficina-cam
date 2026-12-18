// Replay the saved real handle project, with and without the rest filter.
// Usage: node tests/external/rotary-handle-stock.mjs path/to/Cabo-Completo.ofcam
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {rotarySurfacePaths} from '../../src/cam/rotary/rotary-surface.js';
import {applyRotaryRest} from '../../src/cam/rotary/rotary-rest.js';
import {createCylindricalProgram,rotaryAirLink} from '../../src/cam/rotary/rotary-trace-plan.js';
import {createCylindricalSimulation} from '../../src/cam/rotary/rotary-trace-simulation.js';
import {parseProject} from '../../src/projects/project.js';
import {requiresToolChange} from '../../src/postprocessors/program.js';
import {createFixtureCollisionQuery} from '../../src/safety/fixtures.js';
import {sweptRadius} from '../../src/cam/rotary/rotary-geometry.js';
import {createRotaryVolume} from '../../src/cam/rotary/rotary-volume.js';
import * as guards from '../../src/cam/rotary/rotary-guards.js';
import * as collisions from '../../src/cam/rotary/rotary-collisions.js';

const kit={...guards,...collisions,sweptRadius,createRotaryVolume},engine={requiresToolChange,createFixtureCollisionQuery};
const {originalModel:model,operations,machine}=parseProject(readFileSync(process.argv[2],'utf8'));
// Independent scan conversion of the triangulated handle. Slice at every
// stock X centre and cast horizontal rays in Y, using half-open intervals
// so a shared triangle vertex only contributes once. Exclude both tabs.
function measure(stock,radius){
 const {x0,y0,z0,dx,dy,dz,nx,ny,nz,cells}=stock;
 const [length,width,height]=model.size;
 let target=0,inside=0,surplus=0,probes=0;
 for(let i=0;i<nx;i++){
  const x=x0+(i+.5)*dx+length/2;
  if(x<=0||x>=length)continue;
  const hits=Array.from({length:nz},()=>[]);
  for(const tri of model.triangles){
   const span=[];
   for(let u=0;u<9;u+=3){
    const v=(u+3)%9;
    if((tri[u]>x)===(tri[v]>x))continue;
    const t=(x-tri[u])/(tri[v]-tri[u]);
    span.push([tri[u+1]+t*(tri[v+1]-tri[u+1])-width/2,tri[u+2]+t*(tri[v+2]-tri[u+2])+height/2]);
   }
   if(!span.length)continue;
   const [[ya,za],[yb,zb]]=span;
   for(let k=0;k<nz;k++){
    const z=z0+(k+.5)*dz;
    if((za>z)!==(zb>z))hits[k].push(ya+(yb-ya)*(z-za)/(zb-za));
   }
  }
  for(let k=0;k<nz;k++){
   const row=hits[k].sort((a,b)=>a-b),z=z0+(k+.5)*dz;
   assert.equal(row.length%2,0);
   let n=0;
   for(let j=0;j<ny;j++){
    const y=y0+(j+.5)*dy;
    while(n<row.length&&row[n]<=y)n++;
    if(y*y+z*z>radius*radius)continue;
    const present=cells[i+nx*(j+ny*k)];
    if(n%2){target++;if(!present)inside++;}
    else if(present)surplus++;
    probes++;
   }
  }
 }
 return {probes,targetCells:target,removedInside:inside,remainingOutsideMM3:surplus*dx*dy*dz};
}
const play=entries=>{
 const nc=createCylindricalProgram(entries,machine,kit,engine);
 const sim=createCylindricalSimulation({rotaryNC:nc},nc.config,{quality:'finish'},kit,engine);
 while(!sim.advance(nc.duration,10000,200)){}
 const index=entries.length-1,moves=nc.moves.filter(m=>m.operationIndex===index);
 return {seconds:moves.at(-1).end-moves[0].start,blocks:moves.filter(m=>m.kind==='cut').length,
  plunges:moves.filter(m=>m.kind==='plunge').length,removed:sim.removedByOperation,
  dimensions:[sim.stock.dx,sim.stock.dy,sim.stock.dz],voxels:sim.stock.cells.length,
  inspection:measure(sim.stock,nc.config.width/2),
  hash:createHash('sha256').update(sim.stock.cells).digest('hex')};
};
assert.deepEqual(operations.map(e=>e.parameters.diameter),[10,6,4]);
const raw=operations.map(({parameters:p})=>rotarySurfacePaths(model,p));
function compute(filter){
 const rows=[],previous=[],reports=[];
 for(const [i,e] of operations.entries()){
  const p=structuredClone(e.parameters);
  if(i===1)p.rotaryFinish.useRest=filter;
  const split=i===1?rotaryAirLink(p,machine,createCylindricalProgram(rows,machine,kit,engine).safeZ):null;
  const {paths,stats}=applyRotaryRest({...raw[i],p},previous,undefined,'en',split);
  const result={p,paths,modelSize:model.size,surfaceStats:stats,rotaryId:'stage-'+i,
   rotarySources:p.rotaryFinish.useRest?previous.map(r=>r.rotaryId):[]};
  rows.push({...e,parameters:p,result});previous.push(result);
  if(i)reports.push(play(rows));
 }
 return reports;
}
const full=compute(false),trimmed=compute(true);
console.log(JSON.stringify({full,trimmed},null,2));
assert(trimmed[0].blocks<full[0].blocks);
assert(trimmed[0].seconds<full[0].seconds);
for(let i=0;i<2;i++){
 assert.equal(trimmed[i].hash,full[i].hash,'Different simulated stock after operation '+(i+2));
 assert.deepEqual(trimmed[i].removed,full[i].removed);
 assert(trimmed[i].inspection.targetCells>1000000);
 assert.equal(trimmed[i].inspection.removedInside,0);
}
