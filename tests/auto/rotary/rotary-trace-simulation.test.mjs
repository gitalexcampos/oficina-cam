import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {cutterProfile} from '../../../src/tools/cutter.js';
import {createRotaryVolume} from '../../../src/cam/rotary/rotary-volume.js';
import {indexedFrame} from '../../../src/cam/rotary/rotary-simulation.js';
import {createCylindricalSimulation,createCylindricalPreview,cylindricalFrame} from '../../../src/cam/rotary/rotary-trace-simulation.js';
import {createCylindricalProgram} from '../../../src/cam/rotary/rotary-trace-plan.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {requiresToolChange} from '../../../src/postprocessors/program.js';
import * as guards from '../../../src/cam/rotary/rotary-guards.js';
import * as geometry from '../../../src/cam/rotary/rotary-geometry.js';
import * as collisions from '../../../src/cam/rotary/rotary-collisions.js';

const config={shape:'cylinder',width:20,height:20,length:40,reverse:false};
const kit={createRotaryVolume,indexedFrame};
const v={tool:'vbit',vAngle:90,diameter:6,tipDiameter:0,flute:9};
const flat={tool:'flat',diameter:2,flute:9};
function trace(paths,tools=[v]){
 const operations=tools.map((p,i)=>({id:i+1,toolNumber:i+1,name:'Trace',result:{p}}));
 const moves=[],safeZ=18;
 let a=[0,0,safeZ,0],duration=0;
 for(const [pathIndex,[x1,a1,x2,a2,op=0,depth=1]] of paths.entries()){
  function add(kind,b,seconds,rampSeconds=0){
   moves.push({a,b,kind,start:duration,end:duration+=seconds,rampSeconds,operationIndex:op,pathIndex});
   a=b;
  }
  add('dwell',a,1);
  add('rapid',[x1,0,safeZ,a[3]],1);
  add('index',[x1,0,safeZ,a1],3,.5);
  add('plunge',[x1,0,10-depth,a1],1);
  add('cut',[x2,0,10-depth,a2],6,1);
  add('rapid',[x2,0,safeZ,a2],1);
 }
 return {rotaryNC:{operations,moves,duration,safeZ,config}};
}
const simFor=(src,c=config,quality='finish')=>createCylindricalSimulation(src,c,{quality},kit,{cutterProfile});
function seek(sim,t=sim.plan.duration,budget=10000){
 let n=0;
 while(!sim.advance(t,budget,500))assert(++n<50000,'failed to converge');
 assert(Math.abs(sim.time-t)<1e-6);
}
const hash=sim=>createHash('sha256').update(sim.stock.cells).digest('hex');
function cell(sim,x,y,z){
 const {x0,y0,z0,dx,dy,dz,cells,nx,ny}=sim.stock;
 return cells[Math.floor((x-x0)/dx)+nx*(Math.floor((y-y0)/dy)+ny*Math.floor((z-z0)/dz))];
}
const radial=(sim,x,deg,r=9.625)=>cell(sim,x,r*Math.sin(deg*Math.PI/180),r*Math.cos(deg*Math.PI/180));
const helix=trace([[-12,-120,12,120]]);
const sim=simFor(helix);
assert(sim.indexed&&sim.cylindrical);
assert.equal(sim.position[2],18);
assert.equal(sim.groupTime(0),5);
seek(sim,4);
assert.equal(sim.kind,'index');
assert.equal(sim.stock.removed,0);
const cap=sim.playTarget(100),before=sim.angle;
seek(sim,cap);
assert(Math.abs(sim.angle-before+10)<1e-6);
seek(sim,6.5);
assert.equal(sim.kind,'cut');
assert.equal(sim.angle,-114); // normalized progress .5² / (2 * 1 * (6 - 1))
assert(Math.abs(sim.position[0]+11.4)<1e-6);
seek(sim,9);
assert.equal(sim.angle,0);
assert.equal(sim.position[0],0);
const midway=sim.stock.removed,h=hash(sim);
assert(midway>0);
assert.equal(radial(sim,-6,-60),0);
assert.equal(radial(sim,6,60),1);
seek(sim);
assert.equal(sim.kind,'done');
assert(sim.stock.removed>midway);
assert.equal(radial(sim,6,60),0);
assert.equal(radial(sim,-6,60),1);
assert.equal(radial(sim,6,60,8.8),1);
const final=hash(sim);
seek(sim,9,2);
assert.equal(hash(sim),h);
sim.reset();
assert.equal(sim.stock.removed,0);
assert.equal(sim.time,0);
for(let t=0;t<sim.plan.duration;t+=.047)seek(sim,t,3);
seek(sim);
assert.equal(hash(sim),final,'final volume must be independent of frame rate and seek history');
const reversed=simFor(helix,{...config,reverse:true});
seek(reversed);
assert.equal(radial(reversed,-6,60),0);
assert.equal(radial(reversed,-6,-60),1);
assert.equal(sim.rotation,-reversed.rotation);
assert(Math.abs(reversed.stock.removed-sim.stock.removed)<1e-6);

// Cross the seam in absolute degrees. Never take the 340° complement.
const seam=simFor(trace([[0,350,0,370]]));
seek(seam);
assert.equal(seam.angle,370);
assert.equal(radial(seam,0,0),0);
assert.equal(radial(seam,0,180),1);
assert.equal(radial(seam,0,90),1);
const paths=[[-16,0,-10,0],[10,0,16,0,1]];
const split=simFor(trace(paths,[v,flat]));
seek(split,split.groupTime(1));
assert.equal(radial(split,-13,0),0);
assert.equal(radial(split,0,0),1);
assert.equal(radial(split,13,0),1);
seek(split);
assert.equal(split.operationIndex,1);
assert.equal(split.currentParameters,flat);
assert.equal(radial(split,0,0),1);
assert.equal(radial(split,13,0),0);
assert.equal(cell(split,-13,.8,9.45),1);
assert.equal(cell(split,13,.8,9.45),0);

// A full circular cut with a flat end mill sweeps an annulus with axial
// thickness equal to the cutter diameter. A second revolution removes none.
const ring=simFor(trace([[0,0,0,360],[0,360,0,0]],[flat]));
seek(ring,13);
const volume=ring.stock.removed;
assert(Math.abs(volume-2*Math.PI*(10**2-9**2))<1.6);
seek(ring);
assert.equal(ring.stock.removed,volume);
for(const tool of [v,{...v,tipDiameter:.9},flat,{tool:'ball',diameter:3,flute:8},
 {tool:'tapered-ball',diameter:2,taperAngle:5,flute:8}]){
 const line=simFor(trace([[-10,0,10,0]],[tool]));
 seek(line);
 const profile=cutterProfile(tool),s=line.stock;
 for(let j=0;j<s.ny;j++)for(let k=0;k<s.nz;k++){
  const y=s.y0+(j+.5)*s.dy,z=s.z0+(k+.5)*s.dz;
  const removed=Math.abs(y)<=profile.radius&&z>=9+profile.offset(Math.abs(y));
  assert.equal(cell(line,0,y,z),+(y*y+z*z<=100&&!removed),tool.tool+' at '+y+','+z);
 }
}
const preview=createCylindricalPreview(helix,config,kit);
assert.equal(preview.stock,undefined);
assert.equal(preview.angle,-120);
const ctx=new Proxy({measureText:()=>({width:58})},{get:(o,k)=>o[k]??(()=>{})});
let lines=0,models=0;
ctx.lineTo=()=>lines++;
const host={ctx,W:800,H:520,frameOnly:false,showTool:false,showPaths:true,stock:false,
 zoom:1,panX:0,panY:0,yaw:0,pitch:0,roll:0,projectViewDirection:p=>p,
 drawModel(mesh){models++;assert.equal(mesh.size[1],20);assert(mesh.triangles.length>300);}};
const frame=cylindricalFrame(preview,null,host);
assert(frame.scale>0&&models===1&&lines>35);
const withPaths=lines;
lines=0;
cylindricalFrame(preview,null,{...host,showPaths:false});
assert(lines<withPaths);

// Exercise actual NC output, including the opposite A drive direction.
// Both machines must leave exactly the same stock for the same drawing.
const machine={...defaultMachineProfile(),rotaryA:{side:'x-',minAngle:-360,maxAngle:360,maxFeed:900,acceleration:65}};
const drawing=[[[1.3456,1.2321,-1],[18.76543,25.089,-1]],[[4.37,6.23,-1],[7.28,8.43,-1]]];
const outputs=[];
for(const reverse of [false,true]){
 const p={...v,operation:'trace',feed:500,plunge:100,rpm:10000,depth:1,safe:8,top:0,
  cylinderTrace:{diameter:20,length:40,offsetX:0,angle:0,clearance:5,reverse}};
 const entries=[{toolNumber:1,name:'Trace',result:{p,paths:drawing,modelSize:[20,30,2]}}];
 const nc=createCylindricalProgram(entries,machine,{...kit,...guards,...geometry,...collisions},{requiresToolChange,cutterProfile});
 const play=simFor({rotaryNC:nc},nc.config);
 const lines=[...nc.lines()].filter(line=>/^G1 X/.test(line));
 const cuts=nc.moves.filter(m=>m.kind==='cut');
 assert.equal(lines.length,cuts.length);
 assert.equal(lines.length,2);
 for(const [i,m] of cuts.entries()){
  seek(play,m.end);
  const [,x,a]=lines[i].match(/^G1 X([-\d.]+) A([-\d.]+)/);
  assert(Math.abs(play.position[0]-Number(x))<1e-8);
  assert(Math.abs(play.angle-Number(a))<1e-8);
  assert.equal(play.position[2],9);
 }
 seek(play);
 outputs.push(hash(play));
}
assert.equal(outputs[0],outputs[1]);
console.log('PASS: simultaneous X/A, angular ramps, seam, reverse, per-tool sections, uncut links, replay and cylindrical model preview.');
