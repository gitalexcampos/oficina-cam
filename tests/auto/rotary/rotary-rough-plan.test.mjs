import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {rotarySurfacePaths} from '../../../src/cam/rotary/rotary-surface.js';
import {applyRotaryRest} from '../../../src/cam/rotary/rotary-rest.js';
import {createCylindricalProgram,rotaryAirLink} from '../../../src/cam/rotary/rotary-trace-plan.js';
import {createCylindricalSimulation} from '../../../src/cam/rotary/rotary-trace-simulation.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {requiresToolChange} from '../../../src/postprocessors/program.js';
import {createFixtureCollisionQuery} from '../../../src/safety/fixtures.js';
import {sweptRadius} from '../../../src/cam/rotary/rotary-geometry.js';
import {createRotaryVolume} from '../../../src/cam/rotary/rotary-volume.js';
import * as guards from '../../../src/cam/rotary/rotary-guards.js';
import * as collisions from '../../../src/cam/rotary/rotary-collisions.js';

const kit={...guards,...collisions,sweptRadius,createRotaryVolume};
const engine={requiresToolChange,createFixtureCollisionQuery};
const machine={...defaultMachineProfile(),toolChangeSeconds:22,
 rotaryA:{side:'x-',maxFeed:900,acceleration:140,minAngle:-180,maxAngle:180,continuous:true}};
const setup={mode:'model',diameter:12,length:16,offsetX:0,offsetY:0,offsetZ:0,angle:0,
 clearance:3,reverse:true,scallop:.04,tolerance:.06,depth:2,prepared:false,restLimit:2.5};

// Closed 24-sided frustum. The stock is cylindrical and larger on all sides.
const N=24,L=8,R=setup.diameter/2,base=5.1,tip=3.7;
const model={size:[L,2*base,2*base],triangles:[]};
function vertex(i,x,r){
 const a=i*2*Math.PI/N;
 return [x,base+r*Math.sin(a),r*Math.cos(a)-base];
}
for(let i=0;i<N;i++){
 const a=vertex(i,0,base),b=vertex(i+1,0,base),c=vertex(i,L,tip),d=vertex(i+1,L,tip);
 model.triangles.push([...a,...c,...b],[...b,...c,...d],[0,base,-base,...a,...b],[L,base,-base,...d,...c]);
}
const entries=[];
function calculate(strategy,diameter,step,stepDown,allowance){
 const i=entries.length,roughing=stepDown>0,useRest=i>0;
 const p={operation:'parallel',tool:roughing?'flat':'ball',diameter,flute:6,reach:10,shankDiameter:diameter,
  feed:840,plunge:120,rpm:12000,safe:8+i,top:4,
  rotaryFinish:{...setup,strategy,roughing,useRest,stepDown,allowance,step}};
 const raw=rotarySurfacePaths(model,p);
 const previous=entries.map(e=>e.result);
 const {stats,paths}=applyRotaryRest({...raw,p},previous);
 const result={p,paths,modelSize:model.size,surfaceStats:stats,rotaryId:'pass-'+(i+1),
  rotarySources:useRest?previous.map(r=>r.rotaryId):[]};
 const entry={name:strategy,toolNumber:i+1,parameters:p,result};
 entries.push(entry);
 return entry;
}
const rough=calculate('longitudinal',3,1.2,.6,.3);
const rest=calculate('circular',1.5,.55,.4,.1);
const finish=calculate('spiral',1.5,.35,0,0);
const post=(rows,m=machine,locale='en')=>createCylindricalProgram(rows,m,kit,engine,locale);
const plan=post(entries);
function play(nc){
 const sim=createCylindricalSimulation({rotaryNC:nc},nc.config,{quality:'finish'},kit,engine);
 let n=0;
 while(!sim.advance(nc.duration,10000,200))assert(++n<1000);
 return sim;
}
const sim=play(plan);
// Three independent tools use the same physical reservations. Recalculate
// in sequence, then prove that the NC and the voxel simulation preserve
// both ends, not just the paths' unrounded centre coordinates.
{
 const left=4.2013,right=5.9027,rows=[];
 for(const e of entries){
  const p={...e.parameters,rotarySides:{left,right}};
  const previous=rows.map(q=>q.result);
  const calculated=rotarySurfacePaths(model,p);
  const {stats,paths}=applyRotaryRest({...calculated,p},previous);
  rows.push({...e,parameters:p,result:{...e.result,p,paths,surfaceStats:stats,rotaryId:e.result.rotaryId+'-limited',
   rotarySources:previous.map(r=>r.rotaryId)}});
 }
 const nc=post(rows);
 assert.equal([...nc.lines()].filter(line=>line.includes('X STOCK RESERVES MM')).length,3);
 for(const m of nc.moves)if(m.kind==='cut'||m.kind==='plunge'){
  const r=rows[m.operationIndex].parameters.diameter/2;
  for(const [x] of [m.a,m.b]){
   assert(x-r>=left-setup.length/2-1e-8);
   assert(x+r<=setup.length/2-right+1e-8);
  }
 }
 const played=play(nc),s=played.stock,bulk=createRotaryVolume(nc.config,'finish');
 assert.equal(played.kind,'done');
 assert(s.removed>0);
 for(let i=0;i<s.nx;i++){
  const x=(i+.5)*s.dx;
  if(x>=left&&x<=setup.length-right)continue;
  for(let j=i;j<s.cells.length;j+=s.nx)assert.equal(s.cells[j],bulk.cells[j]);
 }
 const bad=structuredClone(rows);
 bad.at(-1).result.paths[0][0][0]=-3.8;
 assert.throws(()=>post(bad),/left and right/);
 const stale=structuredClone(rows);
 stale[0].parameters={...stale[0].parameters,rotarySides:{left,right:0}};
 assert.throws(()=>post(stale),/left and right/);
 const wrong=structuredClone(rows);
 wrong.at(-1).result.rotarySources[0]='different paths';
 assert.throws(()=>post(wrong));
}
// Prepasses and the final pass travel through the normal post / simulator.
// The extra cuts are raised copies and cannot remove any new target cells.
{
 const clone=structuredClone(entries),last=clone.at(-1),p=last.result.p;
 Object.assign(p.rotaryFinish,{prepasses:true,restLimit:.055});
 const prior=clone.slice(0,-1).map(e=>e.result);
 const out=applyRotaryRest({...rotarySurfacePaths(model,p),p},prior);
 assert(out.stats.prepasses>0);
 last.result.paths=out.paths;last.result.surfaceStats=out.stats;
 const seq=post(clone);
 assert([...seq.lines()].some(line=>line.includes('STOCK PREP')));
 assert.equal(seq.moves.filter(m=>m.operationIndex===2&&m.kind==='plunge').length,out.paths.length);
 const replay=play(seq);
 assert.deepEqual(replay.stock.cells,sim.stock.cells);
 last.parameters={...p,rotaryFinish:{...p.rotaryFinish,prepasses:false}};
 assert.throws(()=>post(clone));
}
// A small void costs less to traverse than a retract and a fresh plunge.
// A full turn in air can instead be skipped at safe Z on this drive.
const worth=rotaryAirLink(rest.result.p,machine,plan.safeZ);
assert.equal(worth([[0,0,4],[1,0,4]],0,1),false);
assert.equal(worth(Array.from({length:361},(_,a)=>[0,a,4]),0,360),true);
assert.equal(plan.toolChanges,2);
assert.equal(plan.safeZ,12);
assert.equal(rough.result.surfaceStats.layers,3);
assert(rest.result.surfaceStats.restRemovedSegments>0);
assert(finish.result.surfaceStats.restMaxMM<=setup.restLimit);
assert(sim.removedByOperation.every(v=>v>0));
assert.equal(sim.kind,'done');

// Reconstruct every emitted NC tip position, not just the planner's bounds.
// A is repositioned only in the safe plane. Inside each path its unwrapped
// increments must match the original physical XZA coordinates, sign included.
function replay(nc){
 const lines=[...nc.lines()],motion=nc.moves.filter(m=>m.kind!=='dwell');
 const close=(a,b)=>assert(Math.abs(a-b)<1e-6,a+' != '+b);
 let mode=94,xyzA=[0,0,nc.safeZ,0],spindle=false,i=0,m6=0,plunges=0,retracts=0,indexes=0,vertex=0;
 const sign=nc.config.reverse?-1:1;
 assert(lines.some(l=>l.includes('RADIAL STEP')));
 assert(lines.some(l=>l.includes('VERIFIED STOCK')));
 assert(!lines.some(l=>l.includes('PRE-ROUGHED')));
 assert.deepEqual(lines.slice(-3),['G94','M5','M30']);
 for(const line of lines){
  if(line==='M5')spindle=false;
  if(/^S\d+ M3$/.test(line))spindle=true;
  if(/^T\d+ M6$/.test(line)){
   assert.equal(xyzA[2],nc.safeZ);assert.equal(mode,94);assert(!spindle);
   assert.equal(line,'T'+nc.operations[++m6].toolNumber+' M6');
  }
  if(/^G9[34]$/.test(line))mode=Number(line.slice(1));
  if(!/^G[01] /.test(line))continue;
  const fields=Object.fromEntries([...line.matchAll(/([XYZAF])(-?[\d.]+)/g)].map(([,axis,v])=>[axis,+v]));
  const next=['X','Y','Z','A'].map((key,j)=>fields[key]??xyzA[j]);
  if(next.every((v,j)=>v===xyzA[j]))continue;
  const move=motion[i++],{a,b,kind,operationIndex,pathIndex}=move;
  assert.deepEqual(a,xyzA);assert.deepEqual(b,next);
  assert.equal(mode,kind==='cut'?93:94);
  assert.equal(next[1],0);
  if(kind==='plunge'||kind==='cut'){
   assert(spindle);assert.equal(operationIndex,m6);
   const {paths,p}=nc.operations[operationIndex].result;
   const path=paths[pathIndex];
   if(kind==='plunge'){
    assert.equal(xyzA[2],nc.safeZ);assert.equal(a[3],b[3]);assert.equal(a[0],b[0]);
    vertex=0;plunges++;
   }else{
    vertex++;
    close(b[3]-a[3],sign*(path[vertex][1]-path[vertex-1][1]));
    close(move.end-move.start,60/fields.F);
   }
   const [x,angle,z]=path[vertex];
   close(b[0],x);close(b[2],z);
   const turns=(b[3]-sign*angle)/360;
   close(turns,Math.round(turns));
   assert(R-b[2]<=p.flute+1e-8);
  }else if(kind==='index'){
   assert.equal(a[2],nc.safeZ);assert.equal(b[2],nc.safeZ);
   assert.equal(a[0],b[0]);assert(Math.abs(a[3]-b[3])<=180.00001);
   indexes++;
  }else{
   assert.equal(kind,'rapid');assert.equal(b[2],nc.safeZ);assert.equal(a[3],b[3]);
   if(b[0]!==a[0])assert.equal(a[2],nc.safeZ);
   else{
    assert.equal(vertex+1,nc.operations[operationIndex].result.paths[pathIndex].length);
    retracts++;
   }
  }
  xyzA=next;
 }
 assert.equal(i,motion.length);
 assert.equal(m6,2);
 assert.equal(xyzA[2],nc.safeZ);
 const count=nc.operations.reduce((n,e)=>n+e.result.paths.length,0);
 assert.equal(plunges,count);assert.equal(retracts,count);assert(indexes>0);
 assert.equal(nc.moves.filter(m=>m.kind==='dwell'&&Math.abs(m.end-m.start-machine.toolChangeSeconds)<1e-6).length,2);
 const helix=motion.filter(m=>m.kind==='cut'&&m.operationIndex===2);
 assert(helix.every(m=>(m.b[3]-m.a[3])*sign>0));
 close(helix.at(-1).b[3]-helix[0].a[3],sign*360*finish.result.surfaceStats.turns);
}
replay(plan);
function clone(change){
 const copy=structuredClone(entries);
 change(copy);
 return copy;
}
const inverse=post(clone(rows=>{for(const e of rows)e.result.p.rotaryFinish.reverse=false;}));
replay(inverse);

// Compare the trimmed second operation with its untrimmed counterpart.
// Neither run uses a precomputed stock or the first run's occupancy.
const rawP=structuredClone(rest.result.p);
rawP.rotaryFinish.useRest=false;
const raw=rotarySurfacePaths(model,rawP);
const rawRest={...rest,parameters:rawP,result:{p:rawP,paths:raw.paths,modelSize:model.size,surfaceStats:raw.stats,rotaryId:'pass-2b',rotarySources:[]}};
const full=play(post([rough,rawRest])),trimmed=play(post([rough,rest]));
const digest=s=>createHash('sha256').update(s.stock.cells).digest('hex');

assert.equal(digest(full),digest(trimmed));
assert.deepEqual(full.removedByOperation,trimmed.removedByOperation);
assert.equal(digest(play(inverse)),digest(sim));
const frames=createCylindricalSimulation({rotaryNC:plan},plan.config,{quality:'finish'},kit,engine);
for(let t=0;t<plan.duration;){
 t=Math.min(t+1.375,plan.duration);
 let attempts=0;
 while(!frames.advance(t,3,10))assert(++attempts<1000);
}
assert.equal(digest(frames),digest(sim));
assert.deepEqual(frames.removedByOperation,sim.removedByOperation);

// Independent signed radial section of the exact regular polygon, excluding
// the bands within one tool radius of the end faces.
const s=sim.stock;
let excess=0,gouge=0,checked=0;
for(let k=0;k<s.nz;k++)for(let j=0;j<s.ny;j++){
 const y=s.y0+(j+.5)*s.dy,z=s.z0+(k+.5)*s.dz,d=Math.hypot(y,z);
 if(d>R)continue;
 const sector=2*Math.PI/N,angle=Math.atan2(y,z);
 const delta=angle-sector*(Math.floor(angle/sector)+.5);
 const factor=Math.cos(sector/2)/Math.cos(delta);
 for(let i=0;i<s.nx;i++){
  const x=s.x0+(i+.5)*s.dx;
  if(Math.abs(x)>L/2-.8)continue;
  const target=(base+(tip-base)*(x/L+.5))*factor;
  const inside=!!s.cells[i+s.nx*(j+s.ny*k)];
  if(inside)excess=Math.max(excess,d-target);
  else gouge=Math.max(gouge,target-d);
  checked++;
 }
}
assert(checked>500000&&gouge<1e-6);
assert(excess<setup.tolerance+setup.scallop);

// The saved rest results must be inseparable from their inputs in the
// original order. Stale metadata, setup and tools must stop the post.
assert.throws(()=>post([rest,rough,finish]));
assert.throws(()=>post([rough,finish]));
assert.throws(()=>post([finish]));
assert.throws(()=>post([rough,finish,rest],machine,'pt'),/ordem original/);
assert.throws(()=>post(entries,{...machine,rotaryA:{...machine.rotaryA,continuous:false}}),/continuous/);
const invalid={
 swappedSources:rows=>rows[2].result.rotarySources.reverse(),
 missingSource:rows=>rows[1].result.rotarySources=[],
 recalculated:rows=>rows[0].result.rotaryId='recomputed',
 emptyId:rows=>rows[2].result.rotaryId='   ',
 nonStringId:rows=>rows[2].result.rotaryId=123,
 duplicate:rows=>{rows[1].result.rotaryId='pass-1';rows[2].result.rotarySources[1]='pass-1';},
 afterFinish:rows=>rows.push({...rows[0],result:{...rows[0].result,rotaryId:'pass-4'}}),
 flag:rows=>rows[1].result.p.rotaryFinish.roughing='yes',
 disabledRest:rows=>rows[2].result.surfaceStats.restApplied=false,
 staleCount:rows=>rows[2].result.surfaceStats.restOperations=1,
 excessStock:rows=>rows[2].result.p.rotaryFinish.restLimit=.001,
 negativeStock:rows=>rows[2].result.surfaceStats.restMaxMM=-.01,
 invalidDepth:rows=>rows[0].result.p.rotaryFinish.stepDown=0,
 invalidAllowance:rows=>rows[1].result.p.rotaryFinish.allowance=-.1,
 mixedSetup:rows=>rows[1].result.p.rotaryFinish.offsetX=.1,
 unconfirmedStock:rows=>rows[0].result.p.rotaryFinish.prepared=true,
 wrongEndMill:rows=>rows[2].result.p.tool='flat',
 tooShort:rows=>rows[0].result.p.flute=1,
 shank:rows=>rows[0].result.p.reach=4,
 staleDiameter:rows=>rows[0].parameters={...rows[0].parameters,diameter:7},
 staleProfile:rows=>rows[0].parameters={...rows[0].parameters,tool:'ball'},
 staleFlute:rows=>rows[0].parameters={...rows[0].parameters,flute:2},
 outsideAxially:rows=>rows[0].result.paths[0][1][0]=setup.length,
 centre:rows=>rows[0].result.paths[0][1][2]=0,
 aboveStock:rows=>rows[1].result.paths[0][1][2]=R+.06
};
for(const [key,change] of Object.entries(invalid))assert.throws(()=>post(clone(change)),key);
const st=rest.result.surfaceStats;
console.log('PASS: real rotary rough/rest/finish Mach3, '+plan.moves.length+' moves, M6 and safe links, '+
 st.restRemovedSegments+'/'+st.restOriginalSegments+' blocks removed with identical stock, '+checked+
 ' voxel centres, max excess '+excess.toFixed(5)+' mm, max intrusion '+gouge.toFixed(5)+' mm, '+
 sim.removedByOperation.map(v=>v.toFixed(3)).join(', ')+' mm³ per operation.');
