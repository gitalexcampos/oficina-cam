const bearings=32;
const bearingStep=2*Math.PI/bearings;
const turnOrder=[0,1,-1,2,-2,3,-3,4,-4,5,-5,6,-6,8,-8,10,-10,12,-12,16];
const unit=Array.from({length:bearings},(_,i)=>[Math.cos(i*bearingStep),Math.sin(i*bearingStep)]);
const xyLength=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const maximumCutChecks=1200000;

// Only connect points with a full tool sweep that has already been cleared.
// Reversing one of these edges changes neither the swept volume nor the load.
function clearedWaveRoutes(timing,maxDistance){
 const nodes=new Map(),key=point=>point.join(',');
 const node=point=>{
  const id=key(point);
  if(!nodes.has(id))nodes.set(id,{point,edges:new Map()});
  return nodes.get(id);
 };
 return {
  add(a,b){
   const start=node(a),end=node(b);
   if(start===end||start.edges.has(end))return;
   const seconds=timing.cut(a,b);
   start.edges.set(end,seconds);end.edges.set(start,seconds);
  },
  find(a,b,z){
   if(xyLength(a,b)>maxDistance)return null;
   const start=nodes.get(key(a)),goal=nodes.get(key(b));
   if(!start||!goal)return null;
   const budget=timing.retract(a,b,z);
   const remaining=point=>timing.lowerBound(xyLength(point,b));
   const history=new Map([[start,{cost:0,parent:null}]]),queue=[{node:start,cost:0,priority:remaining(a)}];
   for(let visits=0;queue.length&&visits<180;visits++){
    queue.sort((a,b)=>b.priority-a.priority);
    const {node,cost}=queue.pop();
    if(cost!==history.get(node).cost)continue;
    if(node===goal){
     const reversed=[];
     for(let current=goal;current!==start;current=history.get(current).parent)reversed.push(current.point);
     return reversed.reverse();
    }
    for(const [next,seconds] of node.edges){
     const nextCost=cost+seconds,priority=nextCost+remaining(next.point);
     if(priority>=budget-1e-8||nextCost>=(history.get(next)?.cost??Infinity))continue;
     history.set(next,{cost:nextCost,parent:node});queue.push({node:next,cost:nextCost,priority});
    }
   }
   return null;
  }
 };
}

// Try a single bend around a corner or a residual cusp. A waypoint is only
// a proposal: each complete swept capsule must already be clear. In
// particular neither leg may rely on stock cut by the upcoming front.
function planarDetour(a,b,route,budget,timing,radius,snap,clear){
 if(route){
  let cost=0,from=a;
  for(const to of route){cost+=timing.cut(from,to);from=to;}
  budget=Math.min(budget,cost);
 }
 const options=[];
 const propose=point=>{
  if(xyLength(a,point)<1e-9||xyLength(b,point)<1e-9)return;
  const seconds=timing.cut(a,point)+timing.cut(point,b);
  if(seconds<budget-1e-8)options.push({point,seconds});
 };
 if(route?.length>2)propose(route[Math.floor((route.length-1)/2)]);
 propose([a[0],b[1]]);
 propose([b[0],a[1]]);
 const x=(a[0]+b[0])/2,y=(a[1]+b[1])/2,d=xyLength(a,b);
 for(const scale of [-.125,.125,-.5,.5]){
  const f=scale*radius/d;
  propose([snap(x-f*(b[1]-a[1]),0),snap(y+f*(b[0]-a[0]),1)]);
 }
 options.sort((a,b)=>a.seconds-b.seconds);
 for(const {point} of options)if(clear(a,point)&&clear(point,b))return [point,b];
 return route;
}

// Walk the actual remaining stock edge. The leading semicircle predicts how
// much material an outward or tangential move would take. Every proposed
// chord is then verified against the continuous swept stock and the pocket.
export function traceAdaptive2DWave({geometry,stock,coverage,p,root,z,append,certifyEngagement,clearedSweep,verifiedSeeds,memo}){
 const {radius,clearance,engagementDegrees,radialEngagement,tolerance,snap,waveLayout}=p;
 const clockwise=waveLayout==='clockwise';
 const hand=clockwise?-1:1;
 const sectorCount=20,sectorAngle=180/sectorCount;
 const samples=unit.map((_,heading)=>Array.from({length:sectorCount},(_,i)=>{
  const angle=heading*bearingStep+Math.PI*((i+.5)/sectorCount-.5);
  return [radius*Math.cos(angle),radius*Math.sin(angle)];
 }));
 const pitch=Math.min(radius*.55,Math.max(tolerance*2,radialEngagement*.62))*(clockwise ? .77 : 1);
 const lengths=[pitch,pitch*.55,Math.min(pitch*.30,tolerance*.70)];
 const extended=radialEngagement*.9375;
 if(waveLayout==='long-straight'&&extended>pitch)lengths.unshift(extended);
 const anchorSpacing=Math.max(tolerance*.60,Math.min(pitch*.36,radius*.26));
 const anchors=new Map(),pending=[];
 let indexed=null;
 const routes=p.linkTiming?clearedWaveRoutes(p.linkTiming,radius*10):null;
 const hash=(point)=>point.map(value=>Math.floor(value/anchorSpacing)).join(',');
 const keyFor=(point,heading)=>hash(point)+','+Math.floor(heading/8);
 const record=(point,heading)=>{
  const key=keyFor(point,heading);
  if(anchors.has(key))return;
  const anchor={point,heading};anchors.set(key,anchor);pending.push(anchor);
  if(indexed)indexed.anchors_push(point[0],point[1]);
 };
 const safe=(a,b)=>geometry.segment(a,b)>=clearance-1e-9;
 // Preserve the original trigonometric samples, including rounding at ties.
 const kernel=stock.kernel;
 if(kernel)new Float64Array(kernel.memory.buffer,kernel.samples_ptr(),bearings*sectorCount*2).set(samples.flat(2));
 const estimate=(a,b,heading)=>{
  if(kernel){
   const bite=kernel.wave_estimate(a[0],a[1],b[0],b[1],heading,engagementDegrees);
   return bite<0?null:bite;
  }
  let middle=0,end=0;
  const x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;
  const offsets=samples[heading];
  for(let i=0;i<sectorCount;i++){
   const dx=offsets[i][0],dy=offsets[i][1];
   if(!stock.clear(x+dx,y+dy))middle++;
   if(!stock.clear(b[0]+dx,b[1]+dy))end++;
   if(middle*sectorAngle>engagementDegrees+sectorAngle||end*sectorAngle>engagementDegrees+sectorAngle)return null;
  }
  return (middle+end)*sectorAngle/2;
 };
 const snapPoint=point=>point.map((value,axis)=>snap(value,axis));
 let tested=0,cuts=0,cutLength=0,retracts=0,links=0,position=root;
 let bestFirst=false;
 // Leave the opening and legacy 2D/G61 order untouched. Prefer a nearby
 // recent seed: distance alone can keep jumping back to old split fronts.
 // Scale the age penalty with the square of the proposed travel step so
 // changing the unit scale does not change the ordering.
 const local=verifiedSeeds&&p.localFronts===true;
 const planarTiming=verifiedSeeds&&p.planarFlow===true?p.linkTiming:null;
 const nextAnchor=()=>{
  if(!local||!cuts)return pending.pop();
  const penalty=.02*extended**2;
  // The opening may reorder the stack once. Only then assign stable IDs
  // so the kernel can remove a candidate without splicing JS references.
  if(kernel){
   if(!indexed){
    indexed=kernel;
    indexed.anchors_reset();
    for(const {point} of pending)indexed.anchors_push(point[0],point[1]);
   }
   return pending[indexed.anchors_pop(position[0],position[1],penalty,planarTiming?radius*radius*.25:Infinity)];
  }
  const last=pending.length-1;
  if(last<1)return pending.pop();
  let selected=last,best=Infinity;
  for(let i=last;i>=0&&last-i<4096;i--){
   // Do not let the time spent following one bank of a long channel
   // outweigh a much shorter return to an older front on the other bank.
   const age=planarTiming?Math.min((last-i)*penalty,radius*radius*.25):(last-i)*penalty;
   if(age>=best)break;
   const {point}=pending[i];
   const score=(point[0]-position[0])**2+(point[1]-position[1])**2+age;
   if(score<best){best=score;selected=i;}
  }
  return selected===last?pending.pop():pending.splice(selected,1)[0];
 };
 const destination=(a,length,bearing)=>{
  const [x,y]=unit[bearing];
  return [snap(a[0]+length*x,0),snap(a[1]+length*y,1)];
 };
 // Keep the caller's rounding (including a translated 0.001 mm lattice).
 // A batch is one length, so the other lengths need no probes if it succeeds.
 const ordered=new Uint8Array(turnOrder.length);
 const rankPtr=kernel?.wave_rank&&kernel.wave_rank_ptr();
 let batch;
 const rankBuffer=()=>batch?.length?batch:(batch=new Float64Array(kernel.memory.buffer,rankPtr,turnOrder.length*4));
 const rank=(a,heading,length)=>{
  if(kernel?.wave_rank){
   const input=rankBuffer(),long=length>pitch;
   let count=0;
   for(const turn of turnOrder){
    if(long&&Math.abs(turn)>1)continue;
    const bearing=(heading+hand*turn+bearings)%bearings,u=unit[bearing];
    const x=snap(a[0]+length*u[0],0),y=snap(a[1]+length*u[1],1);
    const dx=x-a[0],dy=y-a[1];
    if(Math.abs(dx)<1e-9&&Math.abs(dy)<1e-9&&Math.hypot(dx,dy)<1e-9)continue;
    const i=count++*4;
    input[i]=x;input[i+1]=y;input[i+2]=bearing;input[i+3]=Math.abs(turn);
   }
   const n=kernel.wave_rank(a[0],a[1],engagementDegrees,long,bestFirst,count);
   // A stock probe can grow Wasm memory. Copy the few resulting indices
   // before the path and collision checks can invalidate the view again.
   const output=rankBuffer();
   for(let i=0;i<n;i++)ordered[i]=output[i];
   return n;
  }
  const candidates=[];
  for(const turn of turnOrder){
   if(length>pitch&&Math.abs(turn)>1)continue;
   const bearing=(heading+hand*turn+bearings)%bearings,b=destination(a,length,bearing);
   if(xyLength(a,b)<1e-9)continue;
   const bite=estimate(a,b,bearing);
   if(!bite||length>pitch&&bite<engagementDegrees*.6)continue;
   // Prefer advancing with the current tangent and reduce the bite only
   // when a change of direction or a nearby wall calls for it.
   const score=Math.min(bite,engagementDegrees*.91)-Math.abs(turn)*(bestFirst?1.1:3.6);
   candidates.push({bearing,score});
  }
  candidates.sort((a,b)=>b.score-a.score);
  for(let i=0;i<candidates.length;i++)ordered[i]=candidates[i].bearing;
  return candidates.length;
 };
 const choose=(a,heading)=>{
  // In the 3D planner snap rounds each coordinate to 0.001 mm. The
  // enclosing disk includes both sets of probes for every candidate.
  if(verifiedSeeds&&stock.clearDisk?.(a[0],a[1],radius+lengths[0]+.001))return null;
  const entry=memo?.front(a,heading,bestFirst);
  // A memoized front stores one count followed by 0..20 bearing bytes for
  // each attempted length. An empty ranking is distinct from an untried one.
  const saved=entry?.ranks??'';
  let cursor=0;
  for(let i=0;i<lengths.length;i++){
   const length=lengths[i];
   let count;
   if(cursor<saved.length){
    count=saved.charCodeAt(cursor++);
    for(let j=0;j<count;j++)ordered[j]=saved.charCodeAt(cursor++);
   }else{
    count=rank(a,heading,length);
    if(entry)entry.ranks=(entry.ranks??'')+String.fromCharCode(count,...ordered.subarray(0,count));
   }
   for(let j=0;j<count;j++){
    const bearing=ordered[j];
    if(verifiedSeeds&&tested>=maximumCutChecks)return null;
    if(++tested>maximumCutChecks)throw Error('O Adaptativo 2D atingiu o limite de verificaÃ§Ãµes. Reduza a regiÃ£o ou confira a carga Ã³tima e a tolerÃ¢ncia.');
    const b=destination(a,length,bearing);
    if(safe(a,b)&&certifyEngagement(stock,a,b,radius,engagementDegrees))return {b,bearing};
   }
  }
  return null;
 };
 const connect=point=>{
  const length=xyLength(position,point);
  if(length<1e-9)return;
  const budget=planarTiming?planarTiming.retract(position,point,z):Infinity;
  const economical=!planarTiming||planarTiming.lowerBound(length)<budget-1e-8;
  const short=economical&&length<=radius*8&&
   (!planarTiming||planarTiming.cut(position,point)<budget-1e-8)&&safe(position,point);
  const direct=short&&clearedSweep(stock,position,point,radius);
  // A 3D front can also make a short feed transfer through a residual
  // sliver. Check the same load limit as a cut and account for the sweep.
  if(verifiedSeeds&&short&&!direct&&length<=radius*3&&certifyEngagement(stock,position,point,radius,engagementDegrees)){
   append('cut',[...point,z],{continuousEngagement:true});
   stock.accept(position,point);coverage.accept(position,point);
   routes?.add(position,point);
   position=point;return;
  }
  let route=direct?[point]:economical&&routes?.find(position,point,z);
  if(planarTiming&&!direct&&economical&&length<=radius*8){
   route=planarDetour(position,point,route,budget,planarTiming,radius,snap,
    (a,b)=>safe(a,b)&&clearedSweep(stock,a,b,radius));
  }
  if(route){
   for(const destination of route){append('link',[...destination,z]);links++;}
  }else{
   append('retract',[...position,p.safeZ]);append('rapid',[...point,p.safeZ]);append('entry',[...point,z]);retracts++;
  }
  position=point;
 };
 const extend=anchor=>{
  let {point,heading}=anchor;
  while(!coverage.complete()){
   const candidate=choose(point,heading);
   if(!candidate)return;
   connect(point);
   append('cut',[...candidate.b,z],{continuousEngagement:true,stockFront:true});
   stock.accept(point,candidate.b);coverage.accept(point,candidate.b);
   routes?.add(point,candidate.b);
   position=candidate.b;heading=candidate.bearing;
   cuts++;cutLength+=xyLength(point,position);
   point=position;record(point,heading);
  }
 };
 // Seed tangents of the verified helical opening. All of these endpoints
 // are inside the disk left by the full-level turn of the helix.
 const {center}=p.entry,pilot=p.entry.radius-radius-.006;
 const inwardX=(geometry.min[0]+geometry.max[0])/2-center[0];
 const inwardY=(geometry.min[1]+geometry.max[1])/2-center[1];
 const inwardLength=Math.hypot(inwardX,inwardY);
 const promoteNextFront=()=>{
  if(inwardLength<1e-9||pending.length<2)return;
  // At the first split, favor the chosen tangent to the outside ray from the
  // pocket midpoint to the helix. Resume normal local growth after this pick.
  let index=-1,best=-Infinity;
  for(let i=0;i<pending.length;i++){
   const {point}=pending[i];
   const tangent=(inwardY*(point[0]-center[0])-inwardX*(point[1]-center[1]))/inwardLength;
   const priority=hand*tangent-.5*xyLength(point,position);
   if(priority>best){index=i;best=priority;}
  }
  if(index!==pending.length-1)pending.push(pending.splice(index,1)[0]);
 };
 // 3D sections may start on a previously swept rim or at the stock edge.
 if(verifiedSeeds){
  for(const seed of verifiedSeeds)record(seed.point,seed.heading);
 }else for(let i=0;i<bearings;i++){
  const [x,y]=unit[i],point=snapPoint([center[0]+pilot*x,center[1]+pilot*y]);
  if(safe(point,point)&&stock.coversAxis(point,point)){
   record(point,(i+hand*bearings/4+bearings)%bearings);
   if(routes&&safe(point,root)&&stock.coversAxis(point,root))routes.add(point,root);
  }
 }
 record(root,(hand*bearings/4+bearings)%bearings);
 for(let pass=0;pass<4&&!coverage.complete();pass++){
  const prior=cuts;
  while((indexed?indexed.anchors_len():pending.length)&&!coverage.complete()){
   const opening=cuts===0;
   extend(nextAnchor());
   if(opening&&cutLength>2*Math.PI*radius&&!coverage.complete())promoteNextFront();
  }
  if(cuts===prior)break;
  bestFirst=true;indexed=null;pending.length=0;
  for(const anchor of anchors.values())pending.push(anchor);
 }
 append('retract',[...position,p.safeZ]);
 return {tested,frontCuts:cuts,frontLength:cutLength,links,retracts};
}
