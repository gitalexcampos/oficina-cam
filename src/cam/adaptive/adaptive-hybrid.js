import {sweptStock,certifyTransferEngagement} from './adaptive-2d.js';
import {adaptiveLinkSweepIsClear} from './adaptive-2d-links.js';

const degree=Math.PI/180;
const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const key=p=>p[0]+','+p[1];
const widths=Float64Array.from({length:181},(_,i)=>
 // Largest projection of a sector anywhere in this one-degree heading interval.
 Math.cos(Math.max(0,Math.abs(i-90)-1)*degree)*degree);

// The Wasm table belongs to this stock only. Reacquire the view after
// growth, retaining the browser's exact trig values and operation order.
const turnTables=new WeakMap();
function hybridTable(kernel,radius){
 const saved=turnTables.get(kernel.memory);
 if(saved&&saved.radius===radius)return {kernel,prepare:saved.prepare};
 const sines=181+2*360,angles=sines+8,ptr=kernel.hybrid_table_ptr();
 let table;
 const view=()=>table?.length?table:(table=new Float64Array(kernel.memory.buffer,ptr,angles+16*255*2));
 const data=view();
 for(let i=0;i<181;i++)data[i]=widths[i]*radius;
 // The annulus proof always starts at one of 16 wedges. A radial split
 // reuses the angle. An angular split uses the next pair of child nodes.
 function wedge(root,node,start,span,level){
  const t=start+span/2,i=angles+2*(root+node);
  data[i]=Math.cos(t);data[i+1]=Math.sin(t);
  if(level<7){
   wedge(root,node*2+1,start,span/2,level+1);
   wedge(root,node*2+2,t,span/2,level+1);
  }
 }
 for(let i=0;i<=7;i++)data[sines+i]=Math.sin((Math.PI/8/2**i)/4);
 for(let k=0;k<16;k++)wedge(k*255,0,k*Math.PI/8,Math.PI/8,0);
 let lastLow,filled=0;
 function prepare(low,span){
  const data=view();
  if(!Object.is(lastLow,low)){lastLow=low;filled=0;}
  for(;filled<180+span;filled++){
   const phi=low+(filled+.5)*degree,i=181+2*filled;
   data[i]=radius*Math.cos(phi);data[i+1]=radius*Math.sin(phi);
  }
 }
 turnTables.set(kernel.memory,{radius,prepare});
 return {kernel,prepare};
}

export function createHybridProofs(stock,radius){
 const kernel=stock.passageKernel?.(radius);
 const fast=kernel?.hybrid_turn?hybridTable(kernel,radius):null;
 return {
  turnClear:(at,heading,turn,trim,limit,load)=>turnClear(stock,at,heading,turn,trim,radius,limit,load,fast),
  preserved:(point,inner,outer,needed)=>fast&&!needed
   ?!!kernel.hybrid_preserved(point[0],point[1],inner,outer)
   :preserved(stock,point,inner,outer,needed)
 };
}

// Test the forward semicircle throughout a turn, not just at its two ends.
// At any heading in a 1 degree interval the front is covered by 181 world
// sectors. Each unresolved sector is charged its full angle and worst width.
function turnClear(stock,at,heading,turn,trim,radius,limit,load,fast,start=0,end=1){
 const lo=turn*start,hi=turn*end;
 const low=heading+Math.min(lo,hi)-Math.PI/2,span=Math.ceil(Math.abs(hi-lo)/degree);
 const sector=2*radius*Math.sin(degree/4)+1e-9;
 const margin=trim+sector;
 const curveRadius=trim/Math.tan(Math.abs(turn)/2),mid=heading+(lo+hi)/2;
 const signed=curveRadius*Math.sign(turn);
 const mx=signed*(Math.sin(mid)-Math.sin(heading))-trim*Math.cos(heading);
 const my=signed*(Math.cos(heading)-Math.cos(mid))-trim*Math.sin(heading);
 const half=2*curveRadius*Math.sin(Math.abs(hi-lo)/4);
 const slack=trim*Math.tan(Math.abs(turn)/4);
 const ax=-trim*Math.cos(heading),ay=-trim*Math.sin(heading);
 const bx=trim*Math.cos(heading+turn),by=trim*Math.sin(heading+turn);
 let clear;
 if(fast&&span<=180){
  fast.prepare(low,span);
  const midMargin=half<trim/2?sector+half+Math.hypot(mx,my)/2:-1;
  clear=fast.kernel.hybrid_turn(at[0],at[1],span,trim,sector,slack,ax,ay,bx,by,mx,my,midMargin,limit,load);
 }else{
  clear=clearSectors(stock,at,radius,limit,load,low,span,sector,margin,trim,slack,ax,ay,bx,by,mx,my,half);
 }
 if(clear)return true;
 if(end-start<=.25||span<2)return false;
 const middle=(start+end)/2;
 return turnClear(stock,at,heading,turn,trim,radius,limit,load,fast,start,middle)&&
  turnClear(stock,at,heading,turn,trim,radius,limit,load,fast,middle,end);
}

function clearSectors(stock,at,radius,limit,load,low,span,sector,margin,trim,slack,ax,ay,bx,by,mx,my,half){
 const bins=new Uint8Array(180+span);
 // The cutter center on any tangent arc is within slack of the incoming or
 // outgoing ray. Bisect each ray rather than charging a whole trim disk.
 function clearRay(x,y,dx,dy,half,depth){
  const mx=x+dx/2,my=y+dy/2;
  if(stock.certifies(mx,my,half+sector+slack))return true;
  return depth>0&&clearRay(x,y,dx/2,dy/2,half/2,depth-1)&&clearRay(mx,my,dx/2,dy/2,half/2,depth-1);
 }
 for(let i=0;i<bins.length;i++){
  const phi=low+(i+.5)*degree,x=at[0]+radius*Math.cos(phi),y=at[1]+radius*Math.sin(phi);
  if(stock.certifies(x,y,margin))continue;
  if(!stock.certifies(x,y,sector)){bins[i]=1;continue;}
  // The range of centers for smaller trims scales toward the vertex.
  // Bound this interval by the chord distance to the mid-angle center.
  if(half<trim/2&&stock.certifies(x+mx/2,y+my/2,sector+half+Math.hypot(mx,my)/2))continue;
  if(!clearRay(x,y,ax,ay,trim/2,3)||!clearRay(x,y,bx,by,trim/2,3))bins[i]=1;
 }
 for(let k=0;k<span;k++){
  let count=0,width=0;
  for(let i=0;i<=180;i++)if(bins[k+i]){
   width+=widths[i]*radius;
   if(++count>limit||width>load){
    return false;
   }
  }
 }
 return true;
}

// Once a plane is finished, subsequent planes must still be able to rely on
// every disk of its original sweep. The changed part of a corner (nominal
// and rounded) lies inside this disk. Its interior is already guaranteed by
// the inset sweep. Cover the remaining annulus with bounded angular cells.
function preserved(stock,point,inner,outer,needed){
 function cover(start,span,lo,hi,depth){
  const t=start+span/2,r=(lo+hi)/2;
  const margin=Math.hypot((hi-lo)/2,2*Math.sqrt(hi*r)*Math.sin(span/4))+1e-9;
  const x=point[0]+r*Math.cos(t),y=point[1]+r*Math.sin(t);
  if(needed&&!needed(x,y,margin)||stock.certifies(x,y,margin))return true;
  if(!depth)return false;
  if(hi-lo>r*span)return cover(start,span,lo,r,depth-1)&&cover(start,span,r,hi,depth-1);
  return cover(start,span/2,lo,hi,depth-1)&&cover(t,span/2,lo,hi,depth-1);
 }
 for(let k=0;k<16;k++)if(!cover(k*Math.PI/8,Math.PI/8,inner,outer,7))return false;
 return true;
}

// Restoration needs only the latest witness. Keep point identity (including
// repeated starts) exactly as in sweptStock, without a second coverage grid.
function nominalIndex(stock,radius,bounds){
 const k=stock.kernel;
 if(!k?.nominal_init)return sweptStock(radius,{stockBounds:bounds},bounds);
 k.nominal_init();
 const starts=[null];
 return {
  accept(a,b){k.nominal_add(a[0],a[1],b[0],b[1]);starts.push(a);},
  diskWitness:(x,y,m)=>starts[k.nominal_witness(x,y,m)]
 };
}

export function planHybridLevel({paths,pathStart,pathRampEnds,pathExactStops,hybridLinks,engagement,level,safeModel,p,bounds,deviation,onProgress}){
 const {stats,linkSegments}=engagement;
 const radius=p.diameter/2,load=p.adaptiveLoad,limit=stats.engagementLimitDegrees;
 const report=stats.hybrid??={deviation,blended:0,exact:0,restored:0,edgeStops:0,blockedTurns:0,
  linkChecks:0,landingChecks:0,strokeChecks:0};
 const locked=new Set(),candidates=[],rowStops=[];
 let segments=0,checked=0;
 const link=b=>linkSegments.has(b);
 // All landings, both ends of an air link, and all entry moves are fixed.
 for(let i=pathStart;i<paths.length;i++){
  const row=paths[i];
  segments+=row.length-1;
  pathExactStops[i]=[];
  locked.add(key(row[0]));locked.add(key(row.at(-1)));
  for(let j=1;j<row.length;j++)if(link(row[j])){
   locked.add(key(row[j-1]));locked.add(key(row[j]));
   hybridLinks.push([i,j]);
  }
 }
 // An upward step may start on a sweep from a lower plane. Do not infer any
 // stock for such a step. Keep the exact-stop fallback for unsupported cases.
 const enabled=level.kind==='main'&&deviation>0&&deviation<=Math.min(p.meshTolerance??.1,radius/12);
 const stock=enabled?sweptStock(radius,{stockBounds:bounds},bounds):null;
 const proofs=enabled?createHybridProofs(stock,radius):null;
 const memo=enabled?engagement.hybridMemo?.(stock):null;
 const nominal=enabled?nominalIndex(stock,radius,bounds):null;
 const axis=new WeakMap();
 function restore(segment){
  if(!segment||segment.restored)return;
  segment.restored=true;
  for(const turn of [segment.start,segment.end])if(turn)turn.locked=true;
  stock.accept(segment.a,segment.b);report.restored++;
 }
 // Only promote a nominal stock witness to full size after protecting BOTH
 // junctions of the responsible move. Later changes can only add protection.
 const fallback={certifies(x,y,margin){
  if(stock.certifies(x,y,margin))return true;
  const witness=nominal.diskWitness(x,y,margin);
  if(!witness)return false;
  restore(axis.get(witness));
  return stock.certifies(x,y,margin);
 }};
 function protectNear(a,b,why){
  report[why]++;
  const dx=b[0]-a[0],dy=b[1]-a[1],den=dx*dx+dy*dy;
  const overlaps=(x,y,extra)=>{
   x-=a[0];y-=a[1];
   const u=den?Math.max(0,Math.min(1,(x*dx+y*dy)/den)):0;
   return (x-u*dx)**2+(y-u*dy)**2<=(radius+extra+1e-7)**2;
  };
  for(const c of candidates){
   if(c.locked||c.interior||!overlaps(c.point[0],c.point[1],c.outer))continue;
   if(proofs.preserved(c.point,radius-deviation,c.outer))c.interior=true;
   else if(!proofs.preserved(c.point,radius-deviation,c.outer,overlaps)){
    c.locked=true;
    stock.accept(c.point,c.point);
   }
  }
 }
 function candidate(row,j){
  const a=row[j-1],b=row[j],c=row[j+1];
  if(!c||link(b)||link(c)||locked.has(key(b)))return null;
  const dx=b[0]-a[0],dy=b[1]-a[1],ex=c[0]-b[0],ey=c[1]-b[1];
  const turn=Math.atan2(dx*ey-dy*ex,dx*ex+dy*ey);
  if(Math.abs(turn)>Math.PI*.95||Math.abs(turn)<1e-8)return null;
  // Tangent circular blend family, 0..deviation, with non-overlapping trims.
  const trim=Math.min(.49*length(a,b),.49*length(b,c),deviation/Math.tan(Math.abs(turn)/4));
  const before=[b[0]-dx*trim/length(a,b),b[1]-dy*trim/length(a,b),b[2]];
  const after=[b[0]+ex*trim/length(b,c),b[1]+ey*trim/length(b,c),b[2]];
  if(!(trim>0)||!safeModel([before,b,after],deviation)){
   report.blockedTurns++;return null;
  }
  const saved=memo?.corner(a,c,trim);
  const clear=saved?.vertex&&Object.is(saved.vertex[0],b[0])&&Object.is(saved.vertex[1],b[1])
   ?saved.clear:proofs.turnClear(b,Math.atan2(dy,dx),turn,trim,limit,load);
  if(saved){saved.vertex=b;saved.clear=clear;}
  if(!clear){
   report.blockedTurns++;return null;
  }
  // The fillet is inside the triangle of the vertex and its two tangent
  // points. Outside the two guaranteed endpoint disks, its expanded hull
  // is bounded by the offset edges. The chord is the only edge whose
  // supporting line does not go through the vertex.
  const outer=Math.hypot(radius,trim)+trim*Math.sin(Math.abs(turn)/2);
  const item={point:b,trim,outer,locked:false};
  candidates.push(item);return item;
 }
 for(let i=pathStart;i<paths.length;i++){
  const row=paths[i],ramp=pathRampEnds[i]>0,turns=[];
  if(!ramp)rowStops.push({i,turns});
  if(!enabled)continue;
  if(!ramp&&!stock.coversAxis(row[0],row[0]))protectNear(row[0],row[0],'landingChecks');
  for(let j=1;j<row.length;j++){
   if(onProgress&&++checked%32===0)onProgress(checked/segments);
   const from=row[j-1],to=row[j];
   if(from[2]!==level.z||to[2]!==level.z)continue;
   const a=from.slice(0,2),b=to.slice(0,2);
   if(link(to)){
    // The original full-capsule check still applies if all prior turns
    // capable of changing the link's material are locked.
    if(!adaptiveLinkSweepIsClear(stock,a,b,radius))protectNear(a,b,'linkChecks');
    continue;
   }
   // Recheck the entire original lateral row (including its connecting
   // strokes) as feed motion. Only the new transfers require zero stock.
   if(!ramp){
    // The fallback restores full capsules and locks turns. Always run it
    // against the live stock when the first, read-only proof fails.
    const saved=memo?.cut(a,b);
    const ok=saved?.ok??certifyTransferEngagement(stock,a,b,radius,limit,load);
    if(saved)saved.ok=ok;
    if(!ok&&!certifyTransferEngagement(fallback,a,b,radius,limit,load))protectNear(a,b,'strokeChecks');
   }
   // The turn is tested BEFORE accepting its incoming stroke. No part of a
   // future or only partially executed stroke is credited to that test.
   const start=turns[j-1],end=ramp?null:candidate(row,j);
   turns[j]=end;
   nominal.accept(a,b);
   if(start&&!start.locked||end){
    axis.set(a,{a,b,start,end});stock.acceptInset(a,b,deviation);
    const delta=length(a,b),fromTrim=start&&!start.locked?start.trim:0,toTrim=end?.trim??0;
    const point=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
    stock.accept(fromTrim?point(fromTrim/delta):a,toTrim?point(1-toTrim/delta):b);
   }else stock.accept(a,b);
  }
 }
 for(const c of candidates)if(!c.locked&&!c.interior&&!proofs.preserved(c.point,radius-deviation,c.outer)){
  c.locked=true;stock.accept(c.point,c.point);report.edgeStops++;
 }
 for(const {i,turns} of rowStops)for(let j=1;j<paths[i].length-1;j++){
  if(turns[j]&&!turns[j].locked)report.blended++;
  else {pathExactStops[i].push(j);report.exact++;}
 }
}
