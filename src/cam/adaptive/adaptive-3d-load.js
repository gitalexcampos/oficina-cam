import {trochoidalPasses} from './adaptive-trochoidal.js';
import {adaptive3DMotion,validateAdaptive3DMotion} from './adaptive-3d-motion.js';
import {sweptStock,coverageLedger,certifyTransferEngagement,sweepAlreadyClear,sameRoundedDirection} from './adaptive-2d.js';
import {traceAdaptive2DWave} from './adaptive-2d-wave.js';
import {adaptiveLinkSweepIsClear} from './adaptive-2d-links.js';
import {adaptiveEnvelopeSpiral} from './adaptive-3d-spiral.js';
import {createHybridLinks} from './adaptive-hybrid-links.js';

const budgetError='O Adaptativo 3D atingiu o limite de cálculo. Reduza a região ou aumente a carga radial ou a tolerância.';
const distance=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const equal=(a,b)=>a[0]===b[0]&&a[1]===b[1];
const tau=2*Math.PI;

export function validateEngagementRoughing(p){
 validateAdaptive3DMotion(p);
 if(p.adaptiveEngagement!==undefined&&typeof p.adaptiveEngagement!=='boolean')throw Error('Ativação do Adaptativo 3D inválida.');
 if(!p.adaptiveEngagement)return;
 if(p.restMachining)throw Error('O Adaptativo 3D experimental não aceita usinagem de resíduos.');
 if(!Number.isFinite(p.adaptiveLoad)||p.adaptiveLoad<p.diameter*.011||p.adaptiveLoad>p.diameter/2)
  throw Error('No Adaptativo 3D, use carga radial entre 1,1% e 50% do diâmetro da fresa.');
 if(p.shankDiameter>p.diameter)throw Error('O Adaptativo 3D exige haste de diâmetro igual ou menor que a fresa.');
 if(p.adaptiveFineStep>0&&p.adaptiveFineStep<.001)throw Error('O Adaptativo 3D exige passo intermediário de pelo menos 0,001 mm ou zero.');
}

// When there is no protected section, turn beyond the edge. This avoids an
// extra orbit around an artificial central island on the first stock layer.
function openStrips(bounds,radius,pitch,snap){
 const {min,max}=bounds;
 const along=max[0]-min[0]>=max[1]-min[1]?0:1,across=1-along;
 const width=max[across]-min[across],count=Math.ceil(width/pitch);
 if(count>20000)throw Error(budgetError);
 const points=[];
 for(let i=1;i<=count;i++){
  const offset=min[across]-radius+width*i/count+.003;
  for(let j=0;j<=1;j++){
   const end=(i+j)%2===0;
   const x=end?max[along]+radius+.05:min[along]-radius-.05;
   points.push((along?[offset,x]:[x,offset]).map(snap));
  }
 }
 return points;
}

// A complete, level orbit is required before its swept area can be counted.
// Round the polygon first, then bound the drop of the shortest actual chord.
function helix(center,orbit,upper,z,slope,tolerance,snap,safe){
 const sag=Math.min(orbit/8,tolerance*.5);
 const steps=Math.max(24,Math.ceil(Math.PI/Math.acos(1-sag/orbit))),ring=[];
 if(steps>20000)throw Error(budgetError);
 let minLength=Infinity;
 for(let i=0;i<steps;i++){
  const a=-tau*i/steps;
  ring.push([center[0]+orbit*Math.cos(a),center[1]+orbit*Math.sin(a)].map(snap));
 }
 for(let i=0;i<steps;i++){
  const a=ring[i],b=ring[(i+1)%steps];
  if(!safe(a,b))return null;
  minLength=Math.min(minLength,distance(a,b));
 }
 const maxDrop=Math.floor(minLength*slope*1000)/1000;
 if(maxDrop<.001)return null;
 const count=steps*Math.ceil((upper-z)/(steps*maxDrop));
 if(count>20000)throw Error(budgetError);
 const path=[];
 for(let i=0;i<=count+steps;i++){
  const height=i>=count?z:snap(upper+(z-upper)*i/count,2);
  path.push([...ring[i%steps],height]);
 }
 return {path,ring};
}

function seedHeading(a,b){
 const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
 return {point:a,heading:(Math.round(32*angle/tau)+32)%32};
}

// One operation, one radius, one initially solid XY blank per main level.
// Only reuse a stock query if the complete sequence of accepted capsules
// leading up to it is identical. Never replay a path, a Z/fixture clearance
// or a link decision. Step-ups and speculative stocks are independent.
const queryPageSize=2048;
function queryLog(){
 // Exact keys in bounded pages. Do not keep both endpoint arrays alive for
 // every sweep, rejected move and corner. Only queries need a result object.
 const pages=[];
 let size=0;
 return function repeatStockQueries(stock,readOnly){
  let cursor=0;
  function visit(kind,a,x,y,extra=0,save=true){
   if(cursor>=100000)return null;
   const id=cursor++,index=Math.floor(id/queryPageSize),i=id%queryPageSize,k=i*5;
   let page=pages[index];
   if(id<size){
    const v=page.keys;
    if(page.kinds[i]===kind&&Object.is(v[k],a[0])&&Object.is(v[k+1],a[1])&&
      Object.is(v[k+2],x)&&Object.is(v[k+3],y)&&v[k+4]===extra)return page.results[i];
    // A changed prefix invalidates every later cached stock answer.
    size=id;pages.length=index+1;page.results.length=i;
   }
   if(readOnly){
    // Last descending level: never build a new history after a miss.
    pages.length=0;size=0;cursor=100000;return null;
   }
   page??=pages[index]={keys:new Float64Array(5*queryPageSize),kinds:new Uint8Array(queryPageSize),results:[]};
   const v=page.keys;
   v[k]=a[0];v[k+1]=a[1];v[k+2]=x;v[k+3]=y;v[k+4]=extra;
   page.kinds[i]=kind;size++;
   return page.results[i]=save?{}:null;
  }
  const accept=stock.accept;
  stock.accept=(a,b)=>{
   visit(1,a,b[0],b[1],0,false);
   accept(a,b);
  };
  const inset=stock.acceptInset;
  stock.acceptInset=(a,b,amount)=>{
   visit(2,a,b[0],b[1],amount,false);
   inset(a,b,amount);
  };
  return {
   cut:(a,b)=>visit(3,a,b[0],b[1]),
   front:(a,heading,order)=>visit(4,a,heading,Number(order)),
   corner:(a,c,trim)=>visit(5,a,c[0],c[1],trim),
   turn:points=>visit(6,points[0],points.at(-1)[0],points.at(-1)[1])
  };
 };
}

export function createEngagementRoughing({model,p,top,origin,bounds,grid,append,addSweep,linkTiming,retractHeight,mainCount,planar}){
 const radius=p.diameter/2,clearance=radius+p.allowance+.004;
 const radialEngagement=p.adaptiveLoad,engagementLimitDegrees=Math.acos(1-radialEngagement/radius)*180/Math.PI;
 const {h,x0,y0,nx,ny,stockCell}=grid;
 const tolerance=Math.min(p.meshMode==='adaptive'?p.meshTolerance??.1:h,radialEngagement/2,radius/4);
 const snap=(value,i)=>origin.position[i]+Math.round((value-origin.position[i])*1000)/1000;
 const heightAbove=value=>origin.position[2]+Math.ceil((value-origin.position[2])*1000-1e-8)/1000;
 const stats={strategy:'engagement',experimental:true,engagementLimitDegrees,spirals:0,cuts:0,verifiedLinks:0,rejected:0,verifiedLength:0};
 if(p.adaptiveStrategy)stats.trochoidal={cycles:0,lanes:0,cutLength:0,returnLength:0,advance:0,bounded:false};
 const linkSegments=new WeakSet();
 // G64 and hybrid use the same nominal ordering and stock-checked links.
 // Only hybrid adds protected stops for controller rounding afterwards.
 const optimizeLinks=!!planar||adaptive3DMotion(p)!=='exact';
 if(optimizeLinks){
  stats.avoidedRetracts=0;
  stats.linkSecondsSaved=0;
 }
 const newStock=()=>sweptStock(radius,{stockBounds:bounds},bounds);
 const tiles=bounds.max.map((v,i)=>Math.ceil((v-bounds.min[i])*8/radius)+20);
 if(tiles[0]*tiles[1]>6000000||radialEngagement<.002)throw Error(budgetError);
 const mainLog=queryLog(),hybridLog=queryLog();
 // Only a step-up needs to rebuild an earlier stock. A single planar level
 // and descending-only jobs keep the count, without holding all XY pairs.
 const keepHistory=!planar&&p.adaptiveFineStep>0;
 let mainStock,upperStock,stock,mainZ,upperZ,history=[];
 let mainIndex=0,segmentCount=0,rejectedAtStart=0;
 const buildStock=()=>{
  const copy=newStock();
  for(const [a,b] of history)copy.accept(a,b);
  return copy;
 };
 function planLevel({level,components,reach,clearance:room,safeModel,levelGeometry,onCoverage}){
  const {z,kind}=level;
  // A descending layer starts with a solid blank at this Z. The preceding
  // main plane is an independent axial-depth guard. Step-ups inherit every
  // deeper cut in this cycle but cannot extend that guard for the next cycle.
  if(kind==='main'){
   upperStock=mainStock;upperZ=mainZ??heightAbove(top);
   mainZ=z;stock=mainStock=newStock();history=[];segmentCount=0;mainIndex++;
   // Each fresh blank starts its own bounded cycle, including its step-ups.
   // Keep the lifetime count in the report, never spend a later layer's
   // rejection budget on an earlier plane.
   rejectedAtStart=stats.rejected;
  }else if(stock===mainStock)stock=buildStock();
  const memo=kind==='main'&&mainCount>1?mainLog(stock,mainIndex===mainCount):null;
  const target=[];
  if(!planar)for(let id=0;id<reach.length;id++)if(stockCell[id]&&reach[id]*h*h<=radius*radius)target.push(id);
  const coverage=planar?coverageLedger(grid,{stockBounds:bounds},radius,tolerance-h*.4):coverageLedger({hx:h,hy:h,nx,ny,x0:x0+h/2,y0:y0+h/2,target},{stockBounds:bounds},radius,tolerance);
  for(const [a,b] of history)coverage.accept(a,b);
  const initialArea=coverage.areas().remainingArea;
  let removedVolume=0,loops=0,entries=0;
  const summary=()=>({removedVolume,loops,entries,unresolved:coverage.complete()?0:1,...coverage.areas()});
  if(coverage.complete())return summary();
  const connect=optimizeLinks&&linkTiming?.machine&&retractHeight
   ?createHybridLinks({bounds,radius,z,p,origin,snap,safeModel,linkTiming,retractHeight,linkSegments,stats}):null;
  const certifiedAir=(index,a,b)=>index.coversAxis(a,b)||sweepAlreadyClear(index,a,b,radius);
  const safe=(a,b)=>safeModel([[...a,z],[...b,z]])&&(!upperStock||certifiedAir(upperStock,a,b));
  const check=(index,a,b)=>{
   const entry=index===stock&&memo?memo.cut(a,b):null;
   const ok=entry?.ok??certifyTransferEngagement(index,a,b,radius,engagementLimitDegrees,radialEngagement);
   if(entry)entry.ok=ok;
   if(ok)return true;
   if(++stats.rejected-rejectedAtStart>250000)throw Error(budgetError);
   return false;
  };
  function remember(a,b){
   if(segmentCount>=250000)throw Error(budgetError);
   segmentCount++;
   if(keepHistory)history.push([a,b]);
   if(onCoverage&&initialArea&&segmentCount%16===0)onCoverage(1-coverage.areas().remainingArea/initialArea);
  }
  // The retract and approach are decided from the material present BEFORE
  // this row. Only then may its sweep lower the grid used for later rapids.
  function output(row,feed,entryHeight,rampEnd=0){
   if(!rampEnd){
    // Removing an intermediate stop on an identical quantized ray changes
    // neither the swept material nor the verified order of that material.
    const straight=[];
    for(const point of row){
     if(straight.length>1&&sameRoundedDirection(straight.at(-2),straight.at(-1),point))straight.pop();
     straight.push(point);
    }
    row=straight;
   }
   append(connect?connect(row,entryHeight,rampEnd):row,feed,entryHeight,rampEnd);
   for(let i=1;i<row.length;i++){
    if(row[i-1][2]===z&&row[i][2]===z)removedVolume+=addSweep(row[i-1],row[i],z);
   }
  }
  const seeds=[];
  const startingSegments=segmentCount;
  function commit(points){
   if(points.length<2)return;
   for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i];
    stock.accept(a,b);coverage.accept(a,b);remember(a,b);
    stats.cuts++;stats.verifiedLength+=distance(a,b);
   }
   output(points.map(point=>[...point,z]),p.feed,z+.5);
   loops++;
  }
  // Try the fastest envelope first. Never retain stock or motions from a
  // failed attempt. Step-ups start on a proved clear disk near the new band.
  function tryEnvelope(){
   const empty=levelGeometry.primitiveCount===0;
   for(const advanceFactor of (empty?[.94,.8]:[.96,.94,.90,.8,.68])){
    let points=empty?openStrips(bounds,radius,radialEngagement*advanceFactor,snap):
     adaptiveEnvelopeSpiral({model,cutoff:levelGeometry.cutoff,bounds,radius,clearance,radialEngagement,tolerance,snap,advanceFactor});
    if(!points?.length)return;
    if(kind==='fine'){
     let first=0;
     while(first+1<points.length&&certifiedAir(stock,points[first],points[first+1]))first++;
     points=points.slice(first);
    }
    if(points.length<2||!certifiedAir(stock,points[0],points[0]))continue;
    const trial=buildStock();
    let verified=true;
    for(let i=1;i<points.length;i++){
     const a=points[i-1],b=points[i];
     if(!safe(a,b)||!check(trial,a,b)){verified=false;break;}
     trial.accept(a,b);
    }
    if(!verified)continue;
    commit(points);stats.spirals++;
    let last=points.length-1,first=last-1;
    while(first>0&&!equal(points[first],points[last]))first--;
    for(let i=first;i<last;i++){
     const a=points[i],b=points[i+1],count=Math.max(1,Math.ceil(distance(a,b)/radialEngagement));
     for(let j=0;j<count;j++){
      const point=a.map((v,k)=>snap(v+(b[k]-v)*j/count,k));
      if(!j||stock.coversAxis(point,point))seeds.push(seedHeading(point,b));
     }
    }
    return;
   }
  }
  const external=components.some(c=>c.external);
  const automatic=p.adaptiveStrategy==='auto';
  const useCycles=!!p.adaptiveStrategy&&kind==='main';
  function runCycles(center,orbit,ring,anchors){
   const prior=stats.trochoidal.cycles;
   trochoidalPasses({automatic,center,ring,stock,radius,orbit,radialEngagement,clearance,
    room,safe,check,snap,certifiedAir,stats:stats.trochoidal,complete:coverage.complete,memo,
    accept(a,b,j,n,cycle){
     stock.accept(a,b);coverage.accept(a,b);remember(a,b);
     stats.cuts++;stats.verifiedLength+=distance(a,b);
     if(j===n||cycle%3===0&&j%3===0)anchors.push(seedHeading(a,b));
    },
    finish(path){
     output(path.map(point=>[...point,z]),p.feed,z+.5);loops++;
     anchors.push(seedHeading(path.at(-1),path.at(-2)));
    }
   });
   return prior!==stats.trochoidal.cycles;
  }
  if(external&&useCycles){
   // A stock-edge start needs no helix: keep the entire initial orbit
   // outside the blank. Its chords are checked but never credited as cuts.
   const orbit=p.adaptiveHelixDiameter/2,pad=radius+orbit+Math.max(.05,radius*.05);
   const middle=bounds.min.map((v,k)=>(v+bounds.max[k])/2);
   for(const axis of [0,1]){
    const center=middle.slice();center[axis]=bounds.min[axis]-pad;
    const originXY=center.map(snap);
    const opening=helix(originXY,orbit,z,z,Math.tan(Math.PI*p.adaptiveRampAngle/180),tolerance,snap,safe);
    if(opening&&runCycles(originXY,orbit,opening.ring,seeds))break;
   }
  }
  if(external&&!seeds.length)tryEnvelope();
  if(coverage.complete())return summary();
  if(external&&!seeds.length){
   // A fixture or concavity can invalidate the global spiral. Local fronts
   // can still start on any side with a genuinely external approach.
   const pad=radius+.01;
   for(let i=0;i<4;i++){
    const a=[i===0||i===3?bounds.min[0]-pad:bounds.max[0]+pad,i<2?bounds.min[1]-pad:bounds.max[1]+pad];
    const axis=i%2,span=bounds.max[axis]-bounds.min[axis]+2*pad;
    const count=Math.ceil(span/radialEngagement);
    for(let j=1;j<count;j++){
     const point=a.slice();point[axis]+=(i<2?1:-1)*span*j/count;
     const rounded=point.map(snap);
     if(safe(rounded,rounded))seeds.push({point:rounded,heading:i*8});
    }
   }
  }
  // An upward section can resume from an exact endpoint cut lower down.
  if(kind==='fine'&&segmentCount===startingSegments){
   for(const [a,b] of history)if(safe(a,a))seeds.push(seedHeading(a,b));
  }
  function followFront(anchors){
   if(!anchors.length||coverage.complete())return;
   const root=anchors.at(-1).point,params={radius,radialEngagement,engagementDegrees:engagementLimitDegrees,
    clearance,tolerance,snap,safeZ:p.safe,entry:{center:root,radius},waveLayout:planar?.layout??'long-straight',linkTiming,
    localFronts:optimizeLinks,planarFlow:!!planar};
   let row=[[...root,z]];
   function emit(kind,to){
    if(kind==='entry')row=[to];
    if(kind==='retract'){
     if(row.length>1){output(row,p.feed,z+.5);loops++;}
     row=[];return;
    }
    if(kind==='cut'||kind==='link'){
     if(kind==='cut'){
      const a=row.at(-1);
      remember(keepHistory?a.slice(0,2):a,keepHistory?to.slice(0,2):to);
      stats.cuts++;stats.verifiedLength+=distance(a,to);
     }
     else stats.verifiedLinks++;
     row.push(to);
    }
   }
   traceAdaptive2DWave({geometry:{...bounds,segment:(a,b)=>safe(a,b)?Infinity:0},stock,coverage,p:params,
    root,z,append:emit,verifiedSeeds:anchors,certifyEngagement:check,clearedSweep:adaptiveLinkSweepIsClear,memo});
  }
  followFront(seeds);
  // Grow the opening with a continuous outward spiral. The wall can clip
  // an individual angular step. Stop after one unproductive revolution;
  // local fronts handle pockets that split or extend around islands.
  function growPocket(center,orbit,start,anchors){
   let position=start,angle=0,rho=orbit,turn=0,turnStart=orbit;
   const points=[position];
   const chordError=Math.min(tolerance*.55,radialEngagement*.09);
   for(let i=0;i<20000&&!coverage.complete();i++){
    const delta=Math.min(.32,2*Math.acos(1-chordError/(rho+radialEngagement)));
    angle+=delta;
    const x=Math.cos(angle),y=-Math.sin(angle);
    const advance=radialEngagement*delta/tau;
    let chosen=null;
    for(const factor of [1.05,.90,.75,.56,.4,.2,0,-.5,-1]){
     const next=rho+advance*factor;
     if(next<orbit-.001)continue;
     const candidate=[snap(center[0]+x*next,0),snap(center[1]+y*next,1)];
     if(!safe(position,candidate)||!check(stock,position,candidate))continue;
     chosen=candidate;rho=next;break;
    }
    if(!chosen)break;
    stock.accept(position,chosen);coverage.accept(position,chosen);
    remember(position,chosen);stats.cuts++;stats.verifiedLength+=distance(position,chosen);
    anchors.push(seedHeading(position,chosen));
    points.push(chosen);position=chosen;
    if(angle-turn>=tau){
     if(rho-turnStart<radialEngagement*.12)break;
     turnStart=rho;turn=angle;
    }
   }
   if(points.length>1){
    output(points.map(point=>[...point,z]),p.feed,z+.5);loops++;
    anchors.push(seedHeading(points.at(-1),points.at(-2)));
   }
  }
  for(const component of components){
   if(component.external||coverage.complete())continue;
   let center=component.seed.slice(0,2).map(snap);
   const orbit=p.adaptiveHelixDiameter/2;
   if(kind==='fine'&&certifiedAir(stock,center,center))continue;
   if(room(...center)<clearance+orbit+.002)continue;
   const pilot=point=>helix(point,orbit,upperZ,z,Math.tan(Math.PI*p.adaptiveRampAngle/180),tolerance,snap,safe);
   let entry;
   if(component.leadSeed){
    const candidate=component.leadSeed.map(snap);
    if(room(...candidate)>=clearance+orbit+.002&&!(kind==='fine'&&certifiedAir(stock,candidate,candidate))){
     entry=pilot(candidate);
     if(entry)center=candidate;
    }
   }
   entry??=pilot(center);
   if(!entry)continue;
   const {path,ring}=entry,anchors=[];
   for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length];
    stock.accept(a,b);coverage.accept(a,b);remember(a,b);anchors.push(seedHeading(a,b));
   }
   output(path,p.plunge,upperZ+.5,path.length-1);entries++;
   if(!useCycles||automatic)growPocket(center,orbit,ring[0],anchors);
   if(useCycles&&!coverage.complete()&&!runCycles(center,orbit,ring,anchors)&&!automatic){
    growPocket(center,orbit,ring[0],anchors);
   }
   followFront(anchors);
  }
  if(planar&&!coverage.complete()){
   const fringe=coverage.stranded(20000);
   const edgeOnly=fringe.length>0&&fringe.every(id=>room(...grid.point(id))<=clearance);
   return {...summary(),edgeOnly};
  }
  return summary();
 }
 return {stats,planLevel,linkSegments,
  hybridMemo:index=>mainCount>1?hybridLog(index,mainIndex===mainCount):null};
}
