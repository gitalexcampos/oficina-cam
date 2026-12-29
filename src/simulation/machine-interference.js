// @ts-check
import {machineFrames,mountingSurface} from './machine-mount.js';
import {tableFootprint,placeOnTable} from './table-placement.js';
import {stockBottom} from '../geometry/stock.js';
import {simulationMotionSegments} from './simulation.js';
import {segmentMotionFraction} from '../machines/machine-motion.js';

const axes=[0,1,2];
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const envelope=points=>({
 min:axes.map(i=>Math.min(...points.map(p=>p[i]))),
 max:axes.map(i=>Math.max(...points.map(p=>p[i])))
});

// Slab intersection over a continuous motion interval. The boxes are in spindle-seat
// configuration space, so relative motion between two moving parts is included.
export function machineSweep(a,b,box,pad=0){
 let first=0,last=1;
 for(let j=0;j<3;j++){
  const d=b[j]-a[j],lo=box.min[j]-pad,hi=box.max[j]+pad;
  if(d===0){
   if(a[j]<lo||a[j]>hi)return Infinity;
  }else{
   const u=(lo-a[j])/d,v=(hi-a[j])/d;
   first=Math.max(first,Math.min(u,v));
   last=Math.min(last,Math.max(u,v));
   if(first>last)return Infinity;
  }
 }
 return first;
}
// Ignore only continuous contact inherited from the drawing. Once separated,
// a return into the same envelope is a new crossing and must be reported.
export function entryFraction(a,b,box,pad){
 const t=machineSweep(a,b,box,pad);
 return box.mate&&t===0?Infinity:t;
}
function forbidden(a,b){
 const min=[],max=[];
 for(let i=0;i<3;i++){
  const v=a.rate[i]-b.rate[i];
  const lo=b.min[i]-a.max[i],hi=b.max[i]-a.min[i];
  if(!v&&(lo>0||hi<0))return null;
  min.push(!v?-Infinity:v>0?lo:-hi);
  max.push(!v?Infinity:v>0?hi:-lo);
 }
 return {min,max,pair:[a.name,b.name],mate:false};
}
function hierarchy(boxes){
 if(!boxes.length)return null;
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 for(const b of boxes)for(const k of axes){
  min[k]=Math.min(min[k],b.min[k]);
  max[k]=Math.max(max[k],b.max[k]);
 }
 if(boxes.length<=10)return {min,max,boxes};
 // Split on a constrained dimension. Unbounded axes are normal for machine slides.
 const axis=axes.reduce((k,i)=>Number.isFinite(boxes[0].min[i])&&
  (!Number.isFinite(boxes[0].min[k])||max[i]-min[i]>max[k]-min[k])?i:k,0);
 boxes.sort((a,b)=>a.min[axis]-b.min[axis]);
 const h=boxes.length>>1;
 return {min,max,lo:hierarchy(boxes.slice(0,h)),hi:hierarchy(boxes.slice(h))};
}
function inspect(tree,a,b,pad,best){
 if(!tree||machineSweep(a,b,tree,pad)>=best.t)return;
 if(tree.boxes){
  for(const box of tree.boxes){
   const t=entryFraction(a,b,box,pad);
   if(t<best.t)Object.assign(best,{t,pair:box.pair});
  }
 }else{
  inspect(tree.lo,a,b,pad,best);
  inspect(tree.hi,a,b,pad,best);
 }
}
export function overTravel(a,b,reference,padding=0){
 const best={t:Infinity,pair:/** @type {string[]} */([])};
 if(!reference?.zero)return best;
 for(const i of axes){
  const start=a[i]+reference.zero[i],stop=b[i]+reference.zero[i];
  const lo=reference.low[i]+padding,hi=reference.high[i]-padding;
  const t=start<lo||start>hi?0:stop<lo?(lo-start)/(stop-start):stop>hi?(hi-start)/(stop-start):Infinity;
  if(t<best.t)Object.assign(best,{t,pair:['travel','XYZ'[i]]});
 }
 return best;
}

function* motion(sim){
 if(sim.cylindrical){
  for(const m of sim.source.rotaryNC.moves){
   const op=sim.result.operations[m.operationIndex];
   yield {...m,a:m.a.slice(0,3),b:m.b.slice(0,3),op,time:t=>sim.machineClock(m,t)};
  }
  return;
 }
 const groups=sim.indexed?sim.plan.groups:[{program:sim.result,offset:0}];
 for(const g of groups){
  if(sim.indexed){
   const op=g.program.operations[0];
   yield {a:g.before,b:g.before,op,kind:'index',time:()=>g.turnStart};
   yield {a:g.before,b:g.at,op,kind:'rapid',time:t=>g.travelStart+t*(g.travelEnd-g.travelStart)};
  }
  for(const s of simulationMotionSegments(g.program,sim.indexed?sim.timingMachine:sim.timingProfile)){
   const op=g.program.operations?.[s.operationIndex??0]??{result:g.program};
   const time=t=>{
    let lo=s.start,hi=s.end;
    for(let i=0;i<32;i++){
     const mid=(lo+hi)/2;
     if(segmentMotionFraction(s,mid)<t)lo=mid;
     else hi=mid;
    }
    return g.offset+lo;
   };
   yield {...s,a:sim.indexed?sub(s.a,g.origin):s.a,b:sim.indexed?sub(s.b,g.origin):s.b,op,time};
  }
 }
}
function supportedBodies(sim,mapping,bed,placement,fixtures,toWork){
 const ref=mapping.reference;
 if(sim.indexed){
  if(!ref?.pivot)throw Error('noPivot');
  // Entire circumferences include intermediate jaw and stock angles, even at 180°/360°.
  const {length,width,height,shape}=sim.config;
  const solids=sim.machineAttachment();
  const axial=(x,y,z)=>add(ref.pivot,sim.machinePoint([x,y,z]));
  const radialBox=(name,x0,x1,r)=>({name,...envelope([axial(x0,-r,-r),axial(x1,r,r)])});
  const bodies=solids.map(s=>radialBox(s.part,s.x0,s.x1,
   s.part==='jaws'?Math.hypot(s.outer,s.halfWidth):Math.max(s.r0,s.r1)));
  bodies.push(radialBox('blank',-length/2,length/2,shape==='box'?Math.hypot(width,height)/2:width/2));
  return {bodies,at:p=>add(ref.pivot,sim.machinePoint(p))};
 }
 const {modelSize:size,p,origin}=sim.result;
 const foot=tableFootprint({size,p,origin,toWork,fixtures});
 const setup=placeOnTable(bed,foot,placement.machineId,placement.revision,placement.value);
 if(setup.issue||setup.overhang)throw Error(setup.issue||'overhang');
 const {x,y,board,support=0}=setup.value;
 const deck=board+support;
 const bottom=stockBottom(size,p);
 const centre=toWork([size[0]/2,size[1]/2,bottom],origin);
 const at=v=>add(sub(toWork(v,origin),centre),[x,y,deck]);
 const bodies=[{name:'blank',min:[x-foot.width/2,y-foot.depth/2,deck],max:[x+foot.width/2,y+foot.depth/2,p.top-bottom+deck]}];
 if(board>0)bodies.push({name:'plate',min:[-bed.width/2,-bed.depth/2,0],max:[bed.width/2,bed.depth/2,board]});
 for(const [j,f] of fixtures.entries()){
  const points=f.flatMap(t=>[0,3,6].map(i=>at(t.slice(i,i+3))));
  bodies.push({...envelope(points),name:'#'+(j+1)});
 }
 return {at,bodies};
}

export async function inspectMachine({sim,model,mapping,placement,fixtures,toWork,active=()=>true}){
 const {groups,origins,home,xy,tableY}=machineFrames(model,mapping);
 const bed=mountingSurface(model,mapping.table);
 const {bodies,at}=supportedBodies(sim,mapping,bed,placement,fixtures,toWork);
 const ref=mapping.reference;
 const stationary=[0,0,0],Y=tableY?0:1,X=xy?0:1;
 const rates={base:stationary,tableX:[-1,0,0],tableY:[xy?-1:0,-1,0],gantry:[0,1,0],carriage:[1,Y,0],head:[X,Y,1]};
 const support=tableY?rates.tableY:stationary;
 const parts=model.ranges.map(r=>{
  const id=groups.get(r.id),base=origins[id];
  return {name:r.name||String(r.id),rate:rates[id],min:sub(r.min,base),max:sub(r.max,base)};
 });
 const mounted=bodies.map(b=>({...b,rate:support}));
 const fixed=[],tools=new Map();
 let contacts=0,count=0,missing=false,checked=0;
 const pause=async()=>{
  await new Promise(resolve=>setTimeout(resolve,0));
  if(!active())throw Error('conflict');
 };
 function record(a,b){
  if(a.rate===b.rate)return;
  const box=forbidden(a,b);
  if(!box)return;
  // Mating surfaces in the design pose are not known clearances. Count explicitly as unresolved.
  if(machineSweep(home,home,box)===0){contacts++;box.mate=true;}
  if(fixed.length>=150000)throw Error('limit');
  fixed.push(box);
 }
 for(let i=0;i<parts.length;i++){
  if(i%64===0)await pause();
  for(let j=0;j<i;j++)record(parts[i],parts[j]);
  for(const obstacle of mounted){
   const part=parts[i];
   if(part.rate===support&&part.max[2]<=0.00001&&obstacle.min[2]>=0)continue;
   const block=forbidden(part,obstacle);
   if(block)fixed.push(block);
   if(fixed.length>150000)throw Error('limit');
  }
 }
 const structural=hierarchy(fixed);
 for(const move of motion(sim)){
  if(++checked%1024===0)await pause();
  const p=move.op.result.p;
  if(!tools.has(p)){
   const {components,missing:unknown,mounted:tool}=sim.safety.tool(p);
   missing||=!!unknown?.length;
   if(!(Number.isFinite(tool.reach)&&tool.reach>0))throw Error('reach');
   if(!(Number.isFinite(tool.holderLength)&&tool.holderLength>0))throw Error('holder');
   if(!(Number.isFinite(tool.holderDiameter)&&tool.holderDiameter>0))throw Error('diameter');
   const height=tool.reach+tool.holderLength;
   if(!(height>0&&Number.isFinite(height)))throw Error('reach');
   const boxes=[];
   for(const c of components){
    const r=c.radius;
    const shape={name:c.name,rate:rates.head,min:[-r,-r,c.low-height],max:[r,r,c.high-height]};
    for(const part of parts){
     if(part.rate===rates.head&&part.min[2]>=-1e-5)continue;
     const box=forbidden(shape,part);
     if(box)boxes.push(box);
    }
    for(const b of mounted){
     // Material removal and fixture contact have dedicated stock/fixture monitors.
     if(b.name==='blank'||b.name.startsWith('#'))continue;
     const box=forbidden(shape,b);
     if(box)boxes.push(box);
    }
   }
   tools.set(p,{height,tree:hierarchy(boxes)});
  }
  const {height,tree}=tools.get(p);
  const seat=q=>add(at(q),[0,0,height]);
  const a=seat(move.a),b=seat(move.b);
  if(!a.concat(b).every(Number.isFinite))throw Error('invalid');
  const pad=move.arc ? .0011 : 0;
  const best=overTravel(a,b,ref,pad);
  inspect(structural,a,b,pad,best);
  inspect(tree,a,b,pad,best);
  count++;
  if(best.t<=1){
   const q=mix(a,b,best.t);
   return {count,contacts,missing,travel:!!ref?.zero,hit:{pair:best.pair,at:ref?.zero?add(q,ref.zero):q,
    seconds:move.time(best.t),kind:move.kind,operation:move.op.name??p.operation}};
  }
 }
 if(!count)throw Error('invalid');
 return {count,contacts,missing,travel:!!ref?.zero,hit:null};
}
