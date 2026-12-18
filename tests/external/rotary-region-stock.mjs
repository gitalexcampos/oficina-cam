// node tests/external/rotary-region-stock.mjs path/to/rotary-project.ofcam
// Recalculate in tree order, replay the actual posted blocks on one grid,
// and inspect only the occupied -> empty transitions of each operation.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {parseProject} from '../../src/projects/project.js';
import {rotateModel} from '../../src/cam/engine.js';
import {rotarySurfacePaths} from '../../src/cam/rotary/rotary-surface.js';
import {applyRotaryRest} from '../../src/cam/rotary/rotary-rest.js';
import {createCylindricalProgram,rotaryAirLink} from '../../src/cam/rotary/rotary-trace-plan.js';
import {createCylindricalSimulation} from '../../src/cam/rotary/rotary-trace-simulation.js';
import {requiresToolChange} from '../../src/postprocessors/program.js';
import {createFixtureCollisionQuery} from '../../src/safety/fixtures.js';
import {sweptRadius} from '../../src/cam/rotary/rotary-geometry.js';
import {createRotaryVolume} from '../../src/cam/rotary/rotary-volume.js';
import * as guards from '../../src/cam/rotary/rotary-guards.js';
import * as collisions from '../../src/cam/rotary/rotary-collisions.js';
const kit={...guards,...collisions,sweptRadius,createRotaryVolume};
const engine={requiresToolChange,createFixtureCollisionQuery};

// Independent mesh scan conversion. Project the triangles onto XZ and
// toggle occupancy at the Y crossing of each ray through a voxel centre.
// Half-open intervals count a shared edge only once. An open mesh does not
// define a solid and a flat heightmap is not the wrapped target mesh.
function targetMask(model,f,s){
 if(f.mode!=='model')return null;
 const {nx,ny,nz,dx,dy,dz,x0,y0,z0}=s;
 const angle=f.angle*Math.PI/180,co=Math.cos(angle),sn=Math.sin(angle);
 const [L,W,H]=model.size,mask=new Uint8Array(s.cells.length),parity=new Uint8Array(nx*nz);
 for(const tri of model.triangles){
  const v=[];
  for(let n=0;n<9;n+=3){
   const y=tri[n+1]-W/2-f.offsetY,z=tri[n+2]+H/2-f.offsetZ;
   v.push([(tri[n]-L/2+f.offsetX-x0)/dx-.5,(co*y+sn*z-y0)/dy-.5,(co*z-sn*y-z0)/dz-.5]);
  }
  const low=Math.max(0,Math.ceil(Math.min(v[0][0],v[1][0],v[2][0])));
  const high=Math.min(nx,Math.ceil(Math.max(v[0][0],v[1][0],v[2][0])));
  for(let i=low;i<high;i++){
   const hits=[];
   for(let n=0;n<3;n++){
    const a=v[n],b=v[(n+1)%3];
    if((a[0]>i)===(b[0]>i))continue;
    const u=(i-a[0])/(b[0]-a[0]);
    hits.push([a[1]+u*(b[1]-a[1]),a[2]+u*(b[2]-a[2])]);
   }
   const [[ya,za],[yb,zb]]=hits;
   const start=Math.max(0,Math.ceil(Math.min(za,zb))),end=Math.min(nz,Math.ceil(Math.max(za,zb)));
   for(let k=start;k<end;k++){
    const j=Math.max(0,Math.ceil(ya+(k-za)*(yb-ya)/(zb-za)));
    if(j<ny)mask[i+nx*(j+ny*k)]^=1;
    parity[i+nx*k]^=1;
   }
  }
 }
 if(parity.some(Boolean))return null;
 for(let k=0;k<nz;k++){
  const start=k*nx*ny;
  for(let u=start+nx;u<start+nx*ny;u++)mask[u]^=mask[u-nx];
 }
 return mask;
}

function inspectStep(sim,index,before,target){
 const e=sim.result.operations[index],p=e.result.p,f=p.rotaryFinish,stats=e.result.surfaceStats;
 const s=sim.stock,{nx,ny,nz,cells,dx,dy,dz,x0,y0,z0}=s,unit=dx*dy*dz;
 const windows=f.regions??[{x0:-f.length/2,x1:f.length/2,a0:0,span:360}];
 const regions=windows.map(w=>({...w,removedCells:0}));
 let total=0,outside=0,gouges=0;
 for(let k=0;k<nz;k++)for(let j=0;j<ny;j++){
  // Material coordinates are physical even when the drive is reversed.
  const a=Math.atan2(y0+(j+.5)*dy,z0+(k+.5)*dz)*180/Math.PI;
  const row=nx*(j+ny*k);
  for(let i=0;i<nx;i++){
   const u=row+i;
   if(before[u]===cells[u])continue;
   assert(before[u]&&!cells[u],'An earlier cut was lost during a stock transition.');
   total++;
   if(target?.[u])gouges++;
   const x=x0+(i+.5)*dx;
   let found=false;
   for(const w of regions){
    if(x<w.x0-1e-8||x>w.x1+1e-8)continue;
    const da=((a-w.a0)%360+360)%360;
    if(da>w.span+1e-8&&da<360-1e-8)continue;
    w.removedCells++;found=true;break;
   }
   if(!found)outside++;
  }
 }
 const group=sim.plan.groups[index];
 assert(Math.abs(total*unit-sim.removedByOperation[index])<1e-7,'Reported stock removal differs from independent count.');
 assert.equal(outside,0,'Operation '+(index+1)+' removed material outside its regions.');
 assert.equal(gouges,0,'Operation '+(index+1)+' removed material inside the target.');
 return {operation:index+1,strategy:f.strategy,diameter:p.diameter,seconds:group.end-group.start,
  stockBoundMM:stats.restMaxMM,omittedAirMM:stats.restRemovedMM,
  regions:regions.map(w=>({...w,removedMM3:w.removedCells*unit})),
  removedCells:total,removedMM3:total*unit,outside,insideTarget:target?gouges:null};
}

export function inspectRegionalStock(project){
 const {operations,originalModel,rotation,machine}=project;
 assert(operations.some(e=>e.parameters.rotaryFinish?.regions),'Select at least one rotary region.');
 const model=rotateModel(originalModel,rotation),rows=[];
 const post=()=>createCylindricalProgram(rows,machine,kit,engine);
 for(const [i,e] of operations.entries()){
  const p=e.parameters,f=p.rotaryFinish,prior=rows.map(r=>r.result);
  const cost=f.roughing&&f.useRest?rotaryAirLink(p,machine,post().safeZ):null;
  const raw=rotarySurfacePaths(model,p);
  const {paths,stats}=applyRotaryRest({...raw,p},prior,undefined,'en',cost);
  rows.push({...e,result:{p,paths,modelSize:model.size,surfaceStats:stats,rotaryId:'step-'+i,
   rotarySources:f.useRest?prior.map(r=>r.rotaryId):[]}});
 }
 const nc=post(),sim=createCylindricalSimulation({rotaryNC:nc},nc.config,{quality:'finish'},kit,engine);
 const s=sim.stock,before=s.cells.slice(),target=targetMask(model,operations[0].parameters.rotaryFinish,s);
 const stages=sim.plan.groups.map((group,i)=>{
  while(!sim.advance(group.end,10000,200)){}
  const report=inspectStep(sim,i,before,target);
  before.set(s.cells);
  return report;
 });
 const sum=key=>stages.reduce((n,item)=>n+item[key],0);
 assert(Math.abs(sim.stock.removed-sum('removedMM3'))<1e-7);
 return {seconds:nc.duration,moves:nc.moves.length,toolChanges:nc.toolChanges,safeZ:nc.safeZ,stages,
  grid:[s.nx,s.ny,s.nz],spacingMM:[s.dx,s.dy,s.dz],targetCells:target?.reduce((x,y)=>x+y,0)??null,
  removedCells:sum('removedCells'),removedMM3:s.removed,outside:sum('outside'),insideTarget:target?sum('insideTarget'):null};
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const project=parseProject(readFileSync(process.argv[2],'utf8'));
 console.log(JSON.stringify(inspectRegionalStock(project),null,2));
}
