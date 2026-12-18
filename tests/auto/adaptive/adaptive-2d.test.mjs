import assert from 'node:assert/strict';
import {planAdaptive2D} from '../../../src/cam/adaptive/adaptive-2d.js';
import {generate} from '../../../src/cam/engine.js';
import {motionPlan} from '../../../src/simulation/simulation.js';

const outerBox=[0,0,25,20],islandBox=[12,7,17,13];
const rectangle=([x,y,X,Y])=>[[x,y],[X,y],[X,Y],[x,Y]];
const settings={tool:'flat',diameter:4,stepdown:1.3,radialEngagement:1,stockToLeave:.2,topZ:0,bottomZ:-2,safeZ:4,tolerance:.24,entry:{center:[7,8],radius:3.9,bottomZ:-2}};
const r=settings.diameter/2,guard=r+settings.stockToLeave+.003;
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const xy=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const sqDistance=(x,y,a,b)=>{
 const u=b[0]-a[0],v=b[1]-a[1],px=x-a[0],py=y-a[1],q=u*u+v*v;
 const t=q?clamp((px*u+py*v)/q,0,1):0;
 return (px-u*t)**2+(py-v*t)**2;
};

function baseline(islands){
 const slab=(box,z)=>{
  const [a,b,c,d]=rectangle(box);
  return [[...a,z,...b,z,...c,z],[...a,z,...c,z,...d,z]];
 };
 const floor=settings.bottomZ-settings.stockToLeave;
 const model={size:[25,20,-floor],triangles:[...slab(outerBox,floor),...islands.flatMap(box=>slab(box,0))]};
 const cavity={loops:[rectangle(outerBox),...islands.map(rectangle)],planeZ:floor,seed:settings.entry.center,bounds:{min:[0,0],max:[25,20]}};
 const plan=generate(model,{operation:'contours2d',tool:'flat',diameter:settings.diameter,flute:12,reach:25,
  step:settings.radialEngagement,resolution:.15,meshMode:'adaptive',meshTolerance:.04,feed:1200,plunge:300,rpm:15000,
  safe:settings.safeZ,depth:settings.stepdown,allowance:settings.stockToLeave,marginX:0,marginY:0,top:0,
  direction:'x',originRef:'stock',originPoint:0,originZ:'stock-top',limitTopRef:'stock-top',limitBottomRef:'model-bottom',
  areaMode:'cavity',areaCavities:[cavity],contourMultiLayer:true});
 assert.deepEqual(plan.contours.zs,[-1.3,-2]);
 const cycles=new Map(),byDepth=new Map(),distanceIntoPath=new Map(),cleanups=new Set(plan.contours.residualPathIndices);
 for(const move of motionPlan(plan).segments){
  const z=plan.paths[Math.min(move.pathIndex,plan.paths.length-1)][0][2];
  const cycle=cycles.get(z)??newCycle();cycles.set(z,cycle);
  if(move.kind==='rapid'&&xy(move.a,move.b))cycle.rapidXY+=xy(move.a,move.b);
  if(move.kind==='rapid'&&move.b[2]>move.a[2]){cycle.retracts++;cycle.retractMm+=move.b[2]-move.a[2];}
  if(move.kind==='plunge')cycle.descentMm+=Math.abs(move.b[2]-move.a[2]);
  cycle.seconds+=move.end-move.start;
  if(move.kind!=='cut'&&move.kind!=='plunge')continue;
  const depth=move.b[2],path=move.pathIndex;
  if(!byDepth.has(depth))byDepth.set(depth,[]);
  const before=distanceIntoPath.get(path)??0,run=move.kind==='cut'&&!move.link?xy(move.a,move.b):0;
  distanceIntoPath.set(path,before+run);
  const comparable=run>0&&plan.contours.passIndices[path]>0&&!cleanups.has(path)&&before>=2*r;
  byDepth.get(depth).push({...move,comparable});
 }
 return {paths:byDepth,cycles};
}

const newCycle=()=>({rapidXY:0,linkXY:0,retracts:0,retractMm:0,descentMm:0,seconds:0,entrySeconds:0,helixMm:0});
const length3=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
function diskSampledClear(stock,[x,y]){
 for(let rad=0;rad<=r;rad+=r/4)for(let j=0;j<72;j++){
  const t=j*Math.PI/36;if(!stock.cut(x+rad*Math.cos(t),y+rad*Math.sin(t)))return false;
 }
 return true;
}
function adaptive(plan,islands,helical=false){
 const layers=new Map(),cycles=new Map();let a=plan.start,previousZ=settings.topZ;
 for(const layer of plan.layers){
  const {z,firstMove,moveCount}=layer,cuts=[],cycle=newCycle(),floor=replayIndex(2.5,helical?null:settings.entry);
  const spring=[],entryCuts=[];let firstCut=true,approach;
  for(const move of plan.moves.slice(firstMove,firstMove+moveCount)){
   const b=move.to,d=length3(a,b),isEntry=['entry-approach','helix','helix-floor','entry-transit'].includes(move.kind);
   const rate=['rapid','retract'].includes(move.kind)?3000:['cut','link'].includes(move.kind)?1200:300;
   cycle.seconds+=d/rate*60;
   if(isEntry||firstCut&&move.kind==='rapid')cycle.entrySeconds+=d/rate*60;
   if(move.kind==='rapid'){assert.ok(a[2]===settings.safeZ&&b[2]===settings.safeZ);cycle.rapidXY+=xy(a,b);}
   if(move.kind==='retract'){assert.ok(!xy(a,b)&&b[2]===settings.safeZ&&b[2]>=a[2]);cycle.retracts++;cycle.retractMm+=d;}
   if(move.kind==='entry'||move.kind==='entry-approach'){
    assert.ok(!xy(a,b)&&a[2]===settings.safeZ);cycle.descentMm+=d;
    if(move.kind==='entry')assert.ok(cuts.some(c=>sqDistance(b[0],b[1],c.a,c.b)<1e-12)||diskSampledClear(floor,b),'descent is inside previously swept stock');
    else{assert.equal(b[2],previousZ);approach=b;}
   }
   if(move.kind==='helix'||move.kind==='helix-floor'){
    assert.ok(xy(a,b)>0&&a[2]>=b[2]&&b[2]>=z);
    assert.ok(Math.atan2(a[2]-b[2],xy(a,b))*180/Math.PI<=4+1e-7);
    entryCuts.push({a,b});cycle.helixMm+=d;
    if(move.kind==='helix-floor'){assert.equal(b[2],z);floor.add(a,b);spring.push({a,b});}
   }
   if(move.kind==='entry-transit'){
    assert.equal(b[2],z);assert.equal(spring.length,64);assert.deepEqual(spring.at(-1).b.slice(0,2),approach.slice(0,2));
    for(let i=0;i<=20;i++){const t=i/20;assert.ok(diskSampledClear(floor,a.map((v,j)=>v+t*(b[j]-v))));}
    for(let angle=0;angle<180;angle++)for(const f of [0,.25,.5,.75,1]){
     const u=angle*Math.PI/90;assert.ok(floor.cut(settings.entry.center[0]+f*settings.entry.radius*Math.cos(u),settings.entry.center[1]+f*settings.entry.radius*Math.sin(u)));
    }
    certifyWalls(entryCuts,islands);
   }
   if(move.kind==='link'){
    assert.equal(a[2],z);assert.equal(b[2],z);cycle.linkXY+=d;
    if(!floor.hasSweptLine(a,b)){
     const n=Math.ceil(d/.075);for(let i=0;i<=n;i++)assert.ok(diskSampledClear(floor,a.map((v,j)=>v+(b[j]-v)*i/n)),'at-depth link stays in clear stock');
    }
   }
   if(move.kind==='cut'){
    firstCut=false;assert.equal(a[2],z);assert.equal(b[2],z);assert.ok(xy(a,b)>0);
    cuts.push({a,b,kind:'cut',comparable:true,adjustment:move.adjustment});floor.add(a,b);
   }
   a=b;
  }
  layers.set(z,cuts);cycles.set(z,cycle);previousZ=z;
 }
 assert.equal(a[2],settings.safeZ);
 return {paths:layers,cycles};
}

// Independent continuous capsule queries over the chronological replay.
// Bucket construction and probing are independent of the planner's stock state.
function replayIndex(binSize,pilot=settings.entry){
 const width=Math.ceil(outerBox[2]/binSize)+8,bins=[];
 const key=(x,y)=>(x+3)+(y+3)*width;
 return {
  add(a,b){
   const pad=r+settings.tolerance;
   for(let j=Math.floor((Math.min(a[1],b[1])-pad)/binSize);j<=Math.floor((Math.max(a[1],b[1])+pad)/binSize);j++){
    for(let i=Math.floor((Math.min(a[0],b[0])-pad)/binSize);i<=Math.floor((Math.max(a[0],b[0])+pad)/binSize);i++){
     const k=key(i,j);(bins[k]??=[]).push([a,b]);
    }
   }
  },
  hasSweptLine(a,b){
   if(pilot&&[a,b].every(p=>xy(p,pilot.center)+r<=pilot.radius))return true;
   const sweeps=bins[key(Math.floor(a[0]/binSize),Math.floor(a[1]/binSize))]??[];
   return sweeps.some(segment=>[a,b].every(p=>sqDistance(p[0],p[1],...segment)<1e-14));
  },
  cut(x,y,extra=0){
   const R2=(r+extra)**2;
   const list=bins[key(Math.floor(x/binSize),Math.floor(y/binSize))]??[];
   for(let i=list.length-1;i>=0;i--)if(sqDistance(x,y,...list[i])<=R2+1e-9)return true;
   return !!pilot&&(x-pilot.center[0])**2+(y-pilot.center[1])**2<=(pilot.radius+extra)**2+1e-9;
  }
 };
}
function audit(moves,{spacing,angles,grid},islands){
 const database=replayIndex(2.5),arc=Array.from({length:angles},(_,i)=>Math.PI*((i+.5)/angles-.5));
 let peak=0,comparablePeak=0,cornerPeak=0,cutLength=0,scored=0,airCut=0,productive=0,smallStraight=0,straight=0;
 const corners=(islands.length?islands:[outerBox]).flatMap(rectangle);
 for(const {a,b,kind,comparable} of moves){
  const distance=xy(a,b);
  if(distance>1e-8){
   const heading=Math.atan2(b[1]-a[1],b[0]-a[0]);
   const points=arc.map(theta=>[r*Math.cos(theta+heading),r*Math.sin(theta+heading)]);
   const count=Math.max(1,Math.ceil(distance/spacing));
   for(let i=0;i<=count;i++){
    const t=i?i/count:Math.min(1e-4/distance,.01),x=(1-t)*a[0]+t*b[0],y=(1-t)*a[1]+t*b[1];
    const degrees=180*points.filter(([dx,dy])=>!database.cut(x+dx,y+dy)).length/angles;
    if(i){
     const ds=distance/count;
     if(!degrees)airCut+=ds;else productive+=ds;
     if(degrees&&distance>=1&&(a[0]===b[0]||a[1]===b[1])){straight+=ds;if(degrees<=30)smallStraight+=ds;}
    }
    peak=Math.max(peak,degrees);
    if(comparable){
     comparablePeak=Math.max(comparablePeak,degrees);scored++;
     if(corners.some(([X,Y])=>(X-x)**2+(Y-y)**2<=25))cornerPeak=Math.max(cornerPeak,degrees);
    }
   }
   cutLength+=distance;
  }
  if(kind==='cut'||kind==='plunge')database.add(a,b);
 }
 assert.ok(scored>10);
 let target=0,remaining=0,beyond=0;
 for(let y=grid*.5;y<20;y+=grid)for(let x=grid*.5;x<25;x+=grid){
  // Nearest legal center for these fixtures. The island and the outside wall
  // center-clearance regions are disjoint so the two projections cannot clash.
  let qx=clamp(x,guard,25-guard),qy=clamp(y,guard,20-guard);
  for(const [a,b,c,d] of islands){
   const ex=qx-clamp(qx,a,c),ey=qy-clamp(qy,b,d),distance=Math.hypot(ex,ey);
   if(!distance){qx=Infinity;break;}
   if(distance<guard){qx+=ex*(guard/distance-1);qy+=ey*(guard/distance-1);}
  }
  if(Math.hypot(qx-x,qy-y)>r+1e-8)continue;
  target++;
  if(!database.cut(x,y))remaining++;
  if(!database.cut(x,y,settings.tolerance))beyond++;
 }
 return {peak,comparablePeak,cornerPeak,scored,cutLength,airCut,productive,smallStraight,straight,targetArea:target*grid**2,remainingArea:remaining*grid**2,beyondTolerance:beyond*grid**2};
}

function gapToBox(a,b,box){
 let lo=0,hi=1;
 for(let axis=0;axis<2;axis++){
  const dx=b[axis]-a[axis];
  if(dx){
   const t0=(box[axis]-a[axis])/dx,t1=(box[axis+2]-a[axis])/dx;
   lo=Math.max(lo,Math.min(t0,t1));hi=Math.min(hi,Math.max(t0,t1));
  }else if(a[axis]<box[axis]||a[axis]>box[axis+2])lo=Infinity;
 }
 if(lo<=hi)return 0;
 const endpointGap=([x,y])=>Math.hypot(x-clamp(x,box[0],box[2]),y-clamp(y,box[1],box[3]));
 return Math.min(endpointGap(a),endpointGap(b),...rectangle(box).map(([x,y])=>Math.sqrt(sqDistance(x,y,a,b))));
}

function certifyWalls(moves,islands){
 for(const {a,b} of moves){
  for(const [x,y] of [a,b])assert.ok(x>=guard-.001&&x<=25-guard+.001&&y>=guard-.001&&y<=20-guard+.001,'cutter respects walls and radial allowance');
  for(const island of islands)assert.ok(gapToBox(a,b,island)>=guard-.001,'the full segment preserves island and radial allowance');
 }
}

for(const [name,islands] of [['rectangle',[]],['island',[islandBox]]]){
 const pocket={outer:rectangle(outerBox),islands:islands.map(rectangle)},fixed=baseline(islands);
 const plan=planAdaptive2D(pocket,settings);
 assert.equal(plan.complete,true,JSON.stringify(plan.layers));
 assert.deepEqual(plan.layers.map(layer=>layer.z),[-1.3,-2]);
 assert.ok(plan.layers.every(layer=>layer.rejectedForEngagement&&layer.shortenedCuts&&layer.redirectedCuts));
 const before=adaptive(plan,islands),variable=before.paths;
 const reduced=planAdaptive2D(pocket,{...settings,strategy:'shortened'}),after=adaptive(reduced,islands);
 assert.ok(reduced.layers.every(layer=>layer.omittedAirSweeps>0&&layer.airTrimmed>0));
 assert.equal(reduced.complete,true);
 for(const cuts of variable.values())certifyWalls(cuts,islands);
 for(const cuts of fixed.paths.values())certifyWalls(cuts,islands);
 for(const cuts of after.paths.values())certifyWalls(cuts,islands);
 const layer=-1.3;
 const xyPath=(plan,depth)=>plan.paths.get(depth).map(({a,b})=>[a.slice(0,2),b.slice(0,2)]);
 assert.deepEqual(xyPath(after,layer),xyPath(after,-2));
 if(islands.length)assert.ok(variable.get(layer).some(move=>move.adjustment?.redirected&&rectangle(islandBox).some(vertex=>xy(vertex,move.b)<=5)),
  'a stock-limited candidate is rerouted near an island corner');
 const xyMoves=depth=>variable.get(depth).map(({a,b})=>[a.slice(0,2),b.slice(0,2)]);
 assert.deepEqual(xyMoves(-2),xyMoves(layer),'deeper cutting never reaches an area skipped by the preceding layer');
 for(const [quality,sampling] of [['normal',{spacing:.10,angles:90,grid:.15}],['fine',{spacing:.027,angles:180,grid:.075}]]){
  const a=audit(fixed.paths.get(layer),sampling,islands),b=audit(variable.get(layer),sampling,islands);
  const improved=audit(after.paths.get(layer),sampling,islands);
  const finalFixed=audit(fixed.paths.get(-2),sampling,islands);
  console.log(JSON.stringify({name,quality,fixed:a,before:b,after:improved,fixedCycle:fixed.cycles.get(layer),beforeCycle:before.cycles.get(layer),afterCycle:after.cycles.get(layer)}));
  assert.ok(improved.peak<=plan.engagementTargetDegrees+1e-8);
  assert.equal(improved.beyondTolerance,0);
  assert.ok(improved.cutLength<b.cutLength&&improved.airCut<b.airCut);
  assert.ok(after.cycles.get(layer).retracts<before.cycles.get(layer).retracts);
  assert.equal(improved.remainingArea,b.remainingArea);
  assert.ok(after.cycles.get(layer).seconds<before.cycles.get(layer).seconds);
  assert.ok(b.peak<=plan.engagementTargetDegrees+1e-8,'fine replay stays at/below the engagement target');
  assert.ok(b.comparablePeak<Math.min(a.comparablePeak,finalFixed.comparablePeak)-3,'peak improves on steady fixed-offset cuts at both depths');
  if(islands.length)assert.ok(b.cornerPeak<a.cornerPeak,'engagement spikes near the island corners improve');
  assert.equal(a.beyondTolerance,0);
  assert.equal(b.beyondTolerance,0,'both paths cover the same reachable area within tolerance');
  assert.equal(finalFixed.beyondTolerance,0);
 }
 for(const strategy of ['baseline','shortened']){
  const helical=planAdaptive2D(pocket,{...settings,strategy,entry:{center:settings.entry.center,radius:settings.entry.radius,mode:'helix',rampAngle:4}});
  assert.equal(helical.complete,true);
  const replay=adaptive(helical,islands,true),withPilot=strategy==='baseline'?before:after;
  assert.deepEqual([...replay.paths],[...withPilot.paths],'the common entry certifies the same clearing path in both layers');
  console.log(JSON.stringify({name,strategy,helicalEntry:[...replay.cycles].map(([z,cycle])=>({z,seconds:cycle.entrySeconds,helixMm:cycle.helixMm}))}));
 }
}
assert.throws(()=>planAdaptive2D({outer:rectangle(outerBox)}, {...settings,tool:'ball'}),/flat-end/);
assert.throws(()=>planAdaptive2D({outer:rectangle(outerBox)}, {...settings,entry:{...settings.entry,bottomZ:-1}}),/pilot/);
assert.throws(()=>planAdaptive2D({outer:rectangle(outerBox),islands:[rectangle([22,18,28,23])]},settings),/fora|contorno/i);
assert.throws(()=>planAdaptive2D({outer:rectangle(outerBox)},{...settings,entry:{center:[2.5,3],radius:3.9,mode:'helix',rampAngle:4}}),/No valid helical entry/);
const neck=[[0,0],[9,0],[9,5.2],[15,5.2],[15,0],[24,0],[24,12],[15,12],[15,7],[9,7],[9,12],[0,12],[0,0]];
const incomplete=planAdaptive2D({outer:neck},{...settings,entry:{center:[4.5,6],radius:3.7,bottomZ:-2}});
assert.equal(incomplete.complete,false);
assert.ok(incomplete.layers[0].remainingBeyondTolerance>10);
assert.equal(incomplete.layers.length,1,'an unreachable region never triggers a deeper pass');
assert.ok(incomplete.moves.every(move=>move.kind!=='cut'||move.to[0]<10),'cannot cross a passage narrower than the flat-end mill');
// This preset requires over 200k samples even though the verified pilot
// already covers the pocket. It isolates grid admission from cut ordering.
{
 const sides=128,pilotRadius=1.95,outerRadius=2.0535/Math.cos(Math.PI/sides);
 const outer=Array.from({length:sides},(_,i)=>{
  const angle=i*2*Math.PI/sides;
  return [outerRadius*Math.cos(angle),outerRadius*Math.sin(angle)];
 });
 const options={tool:'flat',diameter:2,radialEngagement:.5,stepdown:.5,stockToLeave:.1,topZ:0,bottomZ:-.5,safeZ:3,
  tolerance:.012,strategy:'transfers',entry:{bottomZ:-.5,center:[0,0],radius:pilotRadius},lattice:[0,0,0]};
 let reportedCells;
 const plan=planAdaptive2D({outer},options,({gridCells})=>{reportedCells=gridCells;});
 assert.ok(reportedCells>200000);
 assert.equal(plan.coverageResolution,.009,'large coverage grid keeps the requested resolution');
 assert.equal(plan.complete,true);
 assert.equal(plan.layers[0].remainingBeyondTolerance,0);
 const tooLarge=[[-50,-50],[50,-50],[50,50],[-50,50]];
 assert.throws(()=>planAdaptive2D({outer:tooLarge},options),/grade do Adaptativo 2D excede o limite/);
}
console.log('PASS: standalone Adaptive 2D, fixed-offset comparisons, finer independent replay, safe links, islands, depth and invalid inputs.');
