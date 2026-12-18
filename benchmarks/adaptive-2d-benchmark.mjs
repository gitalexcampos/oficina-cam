import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {generate, gcode, fromWork, parseSTL} from '../src/cam/engine.js';
import {motionPlan, Simulation} from '../src/simulation/simulation.js';
import {defaultMachineProfile} from '../src/machines/machine-profile.js';
import {createCavityGeometry,detectCavity} from '../src/cam/3d/cavity.js';
import {fixture, fixedWithSharedEntry, sweptIndex, xy} from '../tests/helpers/adaptive-2d-benchmark-fixtures.mjs';
import {ncMotionRecords} from '../tests/helpers/nc-test-parser.mjs';

const machine = defaultMachineProfile();
const args=process.argv.slice(2),compareFronts=args.includes('--compare-fronts'),compareFlow=args.includes('--compare-flow'),fusionLoad=args.includes('--fusion-load');
const loadMm=fusionLoad?1.6:1;
const spacing = .027, radius = 2, target = Math.acos(1-loadMm/radius)*180/Math.PI;
const angles = Array.from({length:180}, (_, i) => Math.PI*((i+.5)/180-.5));
const timeAt = ({motion}, fraction) => {
 const d = fraction*motion.length;
 const {acceleration: a, entrySpeed, peakSpeed, exitSpeed, accelerationTime, cruiseTime} = motion;
 if (d <= motion.accelerationDistance) return 2*d/(entrySpeed+Math.sqrt(entrySpeed**2+2*a*d)||1);
 const afterAcceleration = d-motion.accelerationDistance;
 if (afterAcceleration <= motion.cruiseDistance) return accelerationTime+afterAcceleration/peakSpeed;
 const remaining = motion.length-d;
 return motion.duration-2*remaining/(exitSpeed+Math.sqrt(exitSpeed**2+2*a*remaining)||1);
};
const interpolate = (a,b,t) => a.map((v,i)=>v+t*(b[i]-v));
function percentile(histogram, fraction){
 const total=histogram.reduce((a,b)=>a+b,0);
 let cumulative=0;
 return histogram.findIndex(weight=>(cumulative+=weight)>=total*fraction);
}
function coverage(stocks,islands){
 const guard=2.203, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 let missing=0, reachable=0;
 const remainingByLayer=[];
 for(const [z,stock] of stocks){
  let remaining=0;
  for(let y=.075;y<20;y+=.15)for(let x=.075;x<25;x+=.15){
   let qx=clamp(x,guard,25-guard),qy=clamp(y,guard,20-guard);
   if(islands.length){
    const dx=qx-clamp(qx,12,17),dy=qy-clamp(qy,7,13),d=Math.hypot(dx,dy);
    if(!d)continue;
    if(d<guard){qx+=dx*(guard/d-1);qy+=dy*(guard/d-1);}
   }
   if(Math.hypot(qx-x,qy-y)>radius+1e-8)continue;
   reachable++;
   if(!stock.has(x,y,.24))missing++;
   if(!stock.has(x,y))remaining++;
  }
  remainingByLayer.push({z,areaMm2:remaining*.15*.15});
 }
 return {missing,reachable,remainingByLayer};
}

// Estimate the reachable XY area of the actual outline on an independent
// sample grid. Only add a radius disk around a center whose full tool and
// allowance fit; this does not use the planner's visited/coverage arrays.
function outlineCoverage(stocks,geometry,cavity,allowance,tolerance){
 const step=.15,[left,bottom]=cavity.bounds.min,[right,top]=cavity.bounds.max;
 const nx=Math.ceil((right-left)/step),ny=Math.ceil((top-bottom)/step),stride=nx+1;
 const counters=new Int32Array(stride*ny),reach=Math.floor(radius/step);
 const widths=Array.from({length:2*reach+1},(_,i)=>Math.floor(Math.sqrt(radius**2-((i-reach)*step)**2)/step));
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  if(geometry.query(left+(i+.5)*step,bottom+(j+.5)*step).distance<radius+allowance+.003)continue;
  for(let v=Math.max(0,j-reach);v<=Math.min(ny-1,j+reach);v++){
   const width=widths[v-j+reach],row=v*stride;
   counters[row+Math.max(0,i-width)]++;counters[row+Math.min(nx,i+width+1)]--;
  }
 }
 let missing=0,reachable=0;
 const remainingByLayer=[];
 for(const [z,stock] of stocks){
  let remaining=0;
  for(let j=0;j<ny;j++){
   let count=0;
   for(let i=0;i<nx;i++){
    count+=counters[j*stride+i];if(!count)continue;
    const x=left+(i+.5)*step,y=bottom+(j+.5)*step;
    reachable++;
    if(!stock.has(x,y))remaining++;
    if(!stock.has(x,y,tolerance))missing++;
   }
  }
  remainingByLayer.push({z,areaMm2:remaining*step**2});
 }
 return {missing,reachable,remainingByLayer,stepMm:step};
}
// Replay the cutter disk in the actual bottom sweep before each depth link.
// A link contributes no clearing to the independent stock index.
function verifyLink(stock,a,b){
 const n=Math.max(1,Math.ceil(xy(a,b)/spacing));
 for(let i=0;i<=n;i++){
  const [x,y]=interpolate(a,b,i/n);
  assert.ok(stock.has(x,y),'link center must be cleared');
  for(const r of [radius/2,radius])for(let j=0;j<24;j++){
   const theta=j*Math.PI/12;
   assert.ok(stock.has(x+r*Math.cos(theta),y+r*Math.sin(theta),1e-8),'linked cutter disk must be cleared');
  }
 }
}
function audit(result, model, islands, {exportCheck=false,linkCheck=false,cavity=null}={}){
 const plan=motionPlan(result,machine), geometry=createCavityGeometry(model,result.p);
 const stocks=new Map(result.adaptive2d.layers.map(z=>[z,sweptIndex()]));
 const links=new Set((result.fixedConnectors?[]:result.adaptive2d.clearedLinks).map(({path,point})=>path+':'+point));
 const bins=new Float64Array(181), peakIntervals=[];
 const times={cut:0,link:0,z:0,rapidXY:0,entry:0,dwell:0};
 const acceleration={...times};
 const distances={...times};
 let collinearLinks=0, coalescibleCuts=0, shortSlowdown=0, allInfeed=0, clearedDescents=0, previous;
 const short={cut:{count:0,seconds:0},link:{count:0,seconds:0}};
 const lowRuns=[],shortZones=new Map();
 let lowRun=null;
 for(const [i,m] of plan.segments.entries()){
  const {a,b,pathIndex,pointIndex}=m, distance=xy(a,b), level=stocks.get(b[2]), duration=m.end-m.start;
  const link=links.has(pathIndex+':'+pointIndex);
  const rampEnd=result.pathRampEnds[pathIndex]??0;
  const inEntry=rampEnd>0&&pointIndex>0&&pointIndex<=rampEnd+1&&m.kind!=='rapid';
  const kind=m.kind==='dwell'?'dwell':m.kind==='rapid'?(distance>1e-8?'rapidXY':'z'):inEntry?'entry':link?'link':'cut';
  const nominal=m.motion.length/(Math.min(m.feed,machine.maxFeed)/60)||0;
  times[kind]+=duration;acceleration[kind]+=duration-nominal;distances[kind]+=m.motion.length;
  if(m.motion.length<1&&kind!=='dwell'){
   shortSlowdown+=duration-nominal;
   if(short[kind]){
    short[kind].count++;short[kind].seconds+=duration;
    const midpoint=interpolate(a,b,.5),zone=midpoint.slice(0,2).map(v=>Math.floor(v/5)*5);
    const key=zone.join(',');
    const bucket=shortZones.get(key)??{zone,seconds:0};
    bucket.seconds+=duration;shortZones.set(key,bucket);
   }
  }
  if((kind==='cut'||kind==='link')&&previous?.kind===kind&&previous.m.pathIndex===pathIndex){
   const u=previous.m.a,v=a,w=b,cross=(v[0]-u[0])*(w[1]-v[1])-(v[1]-u[1])*(w[0]-v[0]);
   const dot=(v[0]-u[0])*(w[0]-v[0])+(v[1]-u[1])*(w[1]-v[1]);
   if(Math.abs(cross)<1e-9&&dot>0){if(kind==='link')collinearLinks++;else coalescibleCuts++;}
  }
  previous={m,kind};
  if(m.kind==='rapid'&&distance>1e-8)assert.equal(b[2],result.p.safe);
  if(!result.fixedConnectors&&linkCheck&&level&&distance<1e-9&&b[2]<a[2]-1e-8&&(m.kind==='rapid'||m.kind==='plunge')){
   verifyLink(level,b,b);clearedDescents++;
  }
  if(m.kind!=='rapid'&&m.kind!=='dwell'&&distance>1e-8)assert.ok(geometry.segmentClearance(a,b)>=radius+result.p.allowance-1e-8);
  if(!level||distance<1e-9||Math.abs(a[2]-b[2])>1e-9)continue;
  assert.notEqual(m.kind,'rapid');
  if(kind!=='entry'){
   const heading=Math.atan2(b[1]-a[1],b[0]-a[0]),n=Math.ceil(distance/spacing);
   const offsets=angles.map(angle=>[radius*Math.cos(heading+angle),radius*Math.sin(heading+angle)]);
   const connector=result.fixedConnectors?.[pathIndex]?.has(pointIndex);
   let interval=null;
   if(lowRun&&(lowRun.path!==pathIndex||Math.abs(lowRun.heading-heading)>1e-9||Math.abs(lowRun.end-m.start)>1e-7))lowRun=null;
   for(let j=0;j<n;j++){
    const [x,y]=interpolate(a,b,(j+.5)/n);
    let load=0;
    for(const [dx,dy] of offsets)if(!level.has(x+dx,y+dy))load++;
    const start=m.start+timeAt(m,j/n),end=m.start+timeAt(m,(j+1)/n);
    bins[load]+=end-start;
    if(!result.fixedConnectors&&kind==='cut'&&load>0&&load<=30){
     if(!lowRun){
      lowRun={path:pathIndex,heading,start,end,a:interpolate(a,b,j/n),b};
      lowRuns.push(lowRun);
     }
     lowRun.end=end;lowRun.b=interpolate(a,b,(j+1)/n);
    }else lowRun=null;
    if(load===180){
     if(!interval){interval={layer:b[2],motion:i,source:connector?'transition':'offset pass',start,end,a:interpolate(a,b,j/n),b};peakIntervals.push(interval);}
     interval.b=interpolate(a,b,(j+1)/n);interval.end=end;
    }else interval=null;
   }
   allInfeed+=duration;
  }
  if(link&&linkCheck)verifyLink(level,a,b);
  else level.add(a,b);
 }
 if(exportCheck){
  const playback=new Simulation(result);
  const {stock}=playback;
  const witnesses=cavity?cavity.loops.slice(1).map(loop=>loop.reduce(([x,y],[u,v])=>[x+u/loop.length,y+v/loop.length],[0,0])):islands.length?[[14,10]]:[];
  const initialWitnesses=witnesses.filter(([x,y])=>geometry.query(x,y).distance< -stock.dx-stock.dy).map(([x,y])=>{
   const i=Math.floor((y-stock.y0)/stock.dy)*stock.nx+Math.floor((x-stock.x0)/stock.dx);
   return [i,stock.heights[i]];
  });
  while(!playback.advance(playback.plan.duration,100000,Infinity)){ /* Complete stock replay. */ }
  assert.ok(playback.stock.removed>0);
  for(const [i,initial] of initialWitnesses)assert.equal(playback.stock.heights[i],initial);
  const nominal=motionPlan(result);
  for(const postProcessor of ['mach3','grbl','linuxcnc']){
   const {moves}=ncMotionRecords(gcode(result,{postProcessor}).split('\n'));
   assert.equal(moves.length,nominal.segments.length);
   for(let i=0;i<moves.length;i++){
    const [mode,...record]=moves[i],m=nominal.segments[i],point=fromWork(record.slice(0,3),result.origin);
    assert.ok(point.every((v,j)=>Math.abs(v-m.b[j])<1e-7));
    assert.equal(mode==='G0',m.kind==='rapid');
    if(mode!=='G0')assert.equal(record[3],m.feed);
   }
  }
 }
 const timeAbove60=bins.slice(61).reduce((a,b)=>a+b,0);
 const timeAboveTarget=bins.slice(Math.floor(target+1e-8)+1).reduce((a,b)=>a+b,0);
 assert.ok(Math.abs(bins.reduce((a,b)=>a+b,0)-allInfeed)<1e-5);
 const positive=bins.slice();positive[0]=0;
 const {cuttingTransfers=0,circularCuts=0,circularLength=0,frontCuts=0,frontLength=0,flowCuts=0,flowLength=0}=result.fixedConnectors?{}:result.adaptive2d;
 const comparedCoverage=cavity?outlineCoverage(stocks,geometry,cavity,result.p.allowance,result.p.meshTolerance):coverage(stocks,islands);
 return {seconds:plan.duration,cuttingTransfers,circularCuts,circularLength,frontCuts,frontLength,flowCuts,flowLength,clearance:comparedCoverage,moveCount:plan.segments.length,
  engagement:{p50:percentile(positive,.5),p90:percentile(positive,.9),p95:percentile(positive,.95),p99:percentile(positive,.99),
   peak:bins.findLastIndex(v=>v>0),target,timeAboveTarget,timeAbove60,scoredSeconds:allInfeed,airSeconds:bins[0],timeAt180:bins[180],peakIntervals},
  times,distances,acceleration,shortSlowdown,short,collinearLinks,coalescibleCuts,clearedDescents,
  shortZones:[...shortZones.values()].sort((a,b)=>b.seconds-a.seconds).slice(0,6),
  lowRuns:lowRuns.sort((a,b)=>xy(b.a,b.b)-xy(a.a,a.b)).slice(0,8)};
}
const compareCircular=args.includes('--compare-circular');
const adaptiveOnly=args.includes('--adaptive-only')||compareCircular||compareFronts||compareFlow,compareAdaptive=args.includes('--compare-adaptive');
const output=args.find(arg=>!arg.startsWith('--'))??(compareFlow?'artifacts/adaptive-2d-flow':compareFronts?'artifacts/adaptive-2d-fronts':compareCircular?'artifacts/adaptive-2d-circular':'artifacts/adaptive-2d-diagnostics');
const entries=result=>result.paths.flatMap((points,i)=>result.pathRampEnds[i]>0?[points.slice(0,result.pathRampEnds[i]+2)]:[]);
function evaluate(model,p,strategy,islands,cavity){
 const start=performance.now(),result=generate(model,p,undefined,{adaptive2dStrategy:strategy});
 const calculationSeconds=(performance.now()-start)/1000;
 return {result,measure:{calculationSeconds,...audit(result,model,islands,{exportCheck:true,linkCheck:true,cavity})}};
}
fs.mkdirSync(output,{recursive:true});
const stlFile=args.find(arg=>arg.startsWith('--stl='))?.slice('--stl='.length);
if(stlFile){
 const bytes=fs.readFileSync(stlFile);
 const model=parseSTL(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
 const cavity=detectCavity(model,{x:162,y:98});
 const {p}=fixture(false);
 const fullDepth=args.includes('--full-depth');
 Object.assign(p,{step:loadMm,reach:50,flute:42,depth:fullDepth?10:1,feed:1000,plunge:333,rpm:13000,
  limitTopRef:'model-top',limitTopOffset:-20,limitBottomRef:'model-top',limitBottomOffset:fullDepth?-40:-21,areaCavities:[cavity]});
 const name=fullDepth?'left-cavity-stl-full':'left-cavity-stl';
 const {measure}=evaluate(model,p,'flow',[],cavity),record={name,loadMm,flow:measure};
 fs.writeFileSync(path.join(output,name+'.json'),JSON.stringify(record));
 console.log(JSON.stringify(record));
 assert.ok(measure.flowCuts>0&&measure.flowLength>0);
 assert.equal(measure.clearance.missing,0);
 assert.equal(measure.engagement.timeAboveTarget,0);
 process.exit(0);
}
for(const withIsland of [false,true]){
 const name=withIsland?'island':'rectangle',{model,p,islands}=fixture(withIsland);
 if(fusionLoad)Object.assign(p,{step:loadMm,feed:1000,plunge:333,rpm:13000});
 if(compareFronts||compareFlow){
  const strategies=compareFlow?['flow','fronts']:['fronts','transfers',...(compareCircular?['circular']:[])];
  const measurements=strategies.map(strategy=>evaluate(model,p,strategy,islands));
  const sameEntry=measurements[0].result;
  for(const {result,measure} of measurements){
   assert.deepEqual(result.adaptive2d.layers,sameEntry.adaptive2d.layers);
   assert.deepEqual(entries(result),entries(sameEntry),'each strategy starts with the same verified helical entries');
   assert.equal(measure.clearance.missing,0);
   assert.equal(measure.engagement.timeAboveTarget,0);
  }
  const {frontCuts,frontLength,flowCuts,flowLength}=measurements[0].measure;
  if(compareFlow)assert.ok(flowCuts>0&&flowLength>0,'the flow strategy must include verified flow cutting');
  else assert.ok(frontCuts>0&&frontLength>0,'the front strategy must include verified front cutting');
  const record={name,loadMm,...Object.fromEntries(strategies.map((strategy,i)=>[strategy,measurements[i].measure]))};
  fs.writeFileSync(path.join(output,name+'.json'),JSON.stringify(record));
  console.log(JSON.stringify(record));continue;
 }
 const adaptive=generate(model,p,undefined,{adaptive2dStrategy:compareCircular?'circular':'transfers'});
 const record={name,adaptive:audit(adaptive,model,islands,{exportCheck:true,linkCheck:true})};
 if(compareCircular){
  const previous=generate(model,p,undefined,{adaptive2dStrategy:'transfers'});
  assert.deepEqual(adaptive.adaptive2d.layers,previous.adaptive2d.layers);
  assert.deepEqual(entries(adaptive),entries(previous),'both strategies start with the same helical entries');
  record.transfers=audit(previous,model,islands,{exportCheck:true,linkCheck:true});
  for(const result of [record.adaptive,record.transfers]){
   assert.equal(result.clearance.missing,0);
   assert.equal(result.engagement.timeAboveTarget,0);
  }
  assert.ok(record.adaptive.circularCuts>0&&record.adaptive.circularLength>0,'the fixture exercises stock-aware circular cutting');
  assert.equal(record.transfers.circularCuts,0);
 }
 if(compareAdaptive){
  const baseline=generate(model,p,undefined,{adaptive2dStrategy:'shortened'});
  record.baseline=audit(baseline,model,islands,{exportCheck:true,linkCheck:true});
  assert.equal(record.adaptive.clearance.missing,0);
  assert.equal(record.adaptive.engagement.timeAboveTarget,0);
  assert.ok(adaptive.adaptive2d.cuttingTransfers>0);
  assert.ok(record.adaptive.seconds<record.baseline.seconds);
 }
 for(const step of (adaptiveOnly?[]:[1,.5,.25])){
  try{
   const fixed=fixedWithSharedEntry(model,p,adaptive,islands,step);
   record['fixed'+step]=audit(fixed,model,islands,{exportCheck:true});
   if(step===1)record.fixedPaths=fixed.paths;
  }catch(error){
   if(step===1)throw error;
   record['fixed'+step]={error:error.message};
  }
 }
 fs.writeFileSync(path.join(output,name+'.json'),JSON.stringify(record));
 console.log(JSON.stringify({...record,fixedPaths:undefined},(key,value)=>key==='peakIntervals'?value.slice(0,4):value));
}
