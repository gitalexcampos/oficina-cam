import {planWallFinish} from './adaptive-wall-finish.js';
import {adaptiveSlotDomain,planAdaptiveSlotTurns} from './adaptive-slot-turns.js';
import {planarCoverageGrid} from './adaptive-2d.js';
import {checkAdaptiveCenter,planPickedHelix,checkAdaptiveHelixGeometry} from './adaptive-helix-picks.js';
import {addAdaptiveLeads,adaptiveApproachRefused} from '../leads/adaptive-leads.js';
import {fitAdaptive2DHelix,adaptive2DHelixOrbit,adaptive2DHelixSteps} from './adaptive-2d-entry.js';
import {createEngagementRoughing} from './adaptive-3d-load.js';
import {planHybridLevel} from './adaptive-hybrid.js';
import {simulationTimingSummary} from '../../simulation/simulation.js';
import {verifiedOpenEnds} from '../2d/open-ends.js';
import {openSlotEntry,slotBounds,slotRoom} from './adaptive-open-slot.js';
import {openEndsCovered} from './adaptive-open-coverage.js';

const noCoverage='O Desbaste 2D não conseguiu cobrir a região dentro da tolerância sem exceder a carga. Revise a entrada, a carga radial ou a ferramenta.';
const noEntry='A hélice selecionada não cabe na região. Reduza o diâmetro da hélice ou escolha outra fresa.';
const checking='Verificando o contato da fresa no Desbaste 2D…';
const layersMessage='Calculando as camadas do Desbaste 2D…';
const incomplete=c=>c.remainingBeyondTolerance>0&&(c.remainingArea>c.reachableArea*.0025||!c.edgeOnly);

// A rectangular opening is convex. Only extend its proven ends, bounding
// the cutter centre even in air. The stock index still uses the real blank.
function openDomain({model,p,region,bottom:z,hasFixtures,linkTiming,wallAllowance},clearance){
 if(p.leads||region.islands.length||p.areaMode==='cavity'&&!Number.isFinite(region.floorZ)||
    !['faces','cad-pocket','cavity'].includes(p.areaMode))return null;
 const {outer,boundary}=region;
 const boundarySegments=boundary.boundarySegments??outer.map((a,i)=>[a,outer[(i+1)%outer.length]]);
 const stockParams=wallAllowance===undefined?p:{...p,allowance:wallAllowance};
 const slot=verifiedOpenEnds({model,p:stockParams,boundary:{...boundary,boundarySegments},floor:region.floorZ,z,hasFixtures,machine:linkTiming.machine});
 if(!slot)return null;
 const distance=slotRoom(slot,slot.pad,clearance);
 return {slot,bounds:slotBounds(slot,slot.pad,clearance),boundary:{
  query:(x,y)=>({distance:distance(x,y)}),
  segmentClearance:(a,b)=>Math.min(distance(...a),distance(...b))
 }};
}

function multiply(stats,keys,count){
 for(const key of keys)if(Number.isFinite(stats?.[key]))stats[key]*=count;
}

// The same bottom projection guards every Z of a planar operation. Full
// passes remove identical XY material in the same order. A shorter last
// descent clips the ramp at the floor without increasing any rounded drop.
function repeatLevels(result,layers,top,continuous){
 const {paths,pathFeeds,pathContinuations,pathEntryHeights,pathRampEnds,pathSegmentFeeds,pathExactStops,hybridLinks,adaptive2d:stats}=result;
 const n=paths.length,m=hybridLinks?.length??0,count=layers.length;
 if(paths.reduce((sum,row)=>sum+row.length,0)*count>2000000)throw Error('Too many Adaptive 2D layers.');
 for(let i=1;i<count;i++){
  const upper=layers[i-1],z=layers[i],offset=paths.length;
  for(let j=0;j<n;j++){
   const ramp=pathRampEnds[j];
   paths.push(paths[j].map(([x,y,h])=>[x,y,ramp?Math.max(z,upper+Math.round((h-top)*1000)/1000):z]));
   pathFeeds.push(pathFeeds[j]);pathContinuations.push(j>0&&pathContinuations[j]);
   pathEntryHeights.push(Math.min(result.p.safe,(continuous?top:ramp?upper:z)+.5));
   pathRampEnds.push(ramp);pathSegmentFeeds.push(pathSegmentFeeds[j].slice());
   if(pathExactStops)pathExactStops.push(pathExactStops[j].slice());
  }
  for(let k=0;k<m;k++)hybridLinks.push([hybridLinks[k][0]+offset,hybridLinks[k][1]]);
 }
 multiply(stats,['cuts','verifiedLinks','verifiedLength','avoidedRetracts','linkSecondsSaved'],count);
 multiply(stats.trochoidal,['cycles','lanes','cutLength','returnLength','advance'],count);
 multiply(stats.hybrid,['blended','exact','restored','edgeStops','blockedTurns','linkChecks','landingChecks','strokeChecks'],count);
}

// The original layout wins before trying optional longer transfers. Recheck
// the hybrid stops with both ends locked, then time both complete programs.
// Only the first plane is built here: repeatLevels uses the same swept XY
// at every depth, and deeper retracts can only increase the original budget.
function compareTransfers(base,proposal,options){
 if(!proposal)return base;
 const {layers}=base.adaptive2d;
 const {p,links,n,linkSegments}=proposal;
 const {bounds,machine,safeModel}=options;
 const extra=links.size;
 const size=base.paths.reduce((sum,row)=>sum+row.length,0);
 if(size+extra*layers.length>2000000)return base;
 const candidate={...base,adaptive2d:{...base.adaptive2d,avoidedRetracts:base.adaptive2d.avoidedRetracts+extra*layers.length}};
 for(const name of ['paths','pathSegmentFeeds','pathContinuations'])candidate[name]=base[name].slice();
 const {paths,pathSegmentFeeds,pathContinuations}=candidate;
 const added=[];
 for(let i=1;i<n;i++){
  if(!links.has(paths[i]))continue;
  for(let k=i;k<paths.length;k+=n){
   const row=paths[k];
   paths[k]=[paths[k-1].at(-1).slice(),...row];
   pathSegmentFeeds[k]=[p.feed,p.feed,...pathSegmentFeeds[k].slice(1)];
   pathContinuations[k]=true;
   if(k===i)linkSegments.add(row[0]);
   added.push({path:k,point:1});
  }
 }
 if(base.pathExactStops){
  const level={kind:'main',z:layers[0]};
  const engagement={stats:{engagementLimitDegrees:base.adaptive2d.engagementLimitDegrees},linkSegments};
  const pathExactStops=[],hybridLinks=[];
  planHybridLevel({paths:paths.slice(0,n),pathStart:0,pathRampEnds:base.pathRampEnds,pathExactStops,hybridLinks,
   engagement,level,safeModel,p,bounds,deviation:machine.junctionDeviation});
  const report=engagement.stats.hybrid;
  multiply(report,['blended','exact','restored','edgeStops','blockedTurns','linkChecks','landingChecks','strokeChecks'],layers.length);
  candidate.adaptive2d.hybrid=report;
  candidate.pathExactStops=paths.map((_,i)=>pathExactStops[i%n].slice());
  candidate.hybridLinks=layers.flatMap((_,k)=>hybridLinks.map(([i,j])=>[i+n*k,j]));
 }else candidate.adaptive2d.clearedLinks=added;
 const duration=job=>simulationTimingSummary({...job},machine).duration;
 const savings=duration(base)-duration(candidate);
 if(!(savings>1e-6))return base;
 candidate.adaptive2d.linkSecondsSaved+=savings;
 return candidate;
}

function customAdaptiveShape(p){
 const {in:incoming,out:outgoing,match}=p.leads;
 return [incoming,match?incoming:outgoing].some(s=>s.length||s.radius||s.vertical);
}

export function planPlanarRoughing(options){
 const {p}=options,clearance=p.diameter/2+p.allowance+.004;
 if(p.adaptive2dFinish){
  // A rejected preference may fall back to the existing automatic opening.
  // Prove that corridor separately, but still plan with the original binding
  // and require an actual stock-edge approach before using an open wall.
  const automatic=p.leads&&!customAdaptiveShape(p)&&(options.region.helixPick===null||options.region.helixPick?.preferred);
  const proof=automatic?{...options,p:{...p,leads:undefined}}:options;
  return planWallFinish(options,openDomain(proof,clearance),rough=>
   planPlanarRoughing({...options,p:rough,wallAllowance:p.allowance}),[noEntry,noCoverage]);
 }
 // A point in one pocket must not disable an automatic stock-edge entry in
 // another. Explicit dimensions still require the original approach/exit proof.
 if(options.region.helixPick===null){
  if(!customAdaptiveShape(p)){
   const automatic={...p};
   delete automatic.leads;
   const region={...options.region};
   delete region.helixPick;
   const result=planPlanarRoughing({...options,p:automatic,region});
   result.p.leads=p.leads;
   result.leadMarkers=[];
   return result;
  }
 }
 const open=openDomain(options,clearance);
 // A rejected opening must not change the original target, entry, stock
 // or candidate selection. Rebuild everything for the closed region.
 if(open){
  const result=planRegion(options,clearance,open);
  if(result)return result;
 }
 if(!options.region.helixPick)return planRegion(options,clearance,null);
 const retryable=error=>[noEntry,noCoverage].includes(error.message)||adaptiveApproachRefused(p.adaptive2dStrategy,error);
 return planPickedHelix({...options,retryable},(region,fallback)=>{
  // If a preference fails and there are no link shapes, let the original
  // planner use a verified open edge, as it would in an unmarked pocket.
  if(fallback&&!customAdaptiveShape(p)){
   const job=planPlanarRoughing({...options,region:{...region,helixPick:null}});
   if(job.adaptive2d.entryMode!=='stock-edge')checkAdaptiveHelixGeometry(job,options.top);
   if(!job.leadMarkers.length)job.leadMarkers.push({role:'entry'});
   return job;
  }
  return planRegion({...options,region},clearance,null);
 });
}

function planRegion({model,p,origin,limits,region,protect,bounds,top,bottom,safe,stepdown,tolerance,linkTiming,progress,hasFixtures=false,
 compareLinks},clearance,open){
 const radius=p.diameter/2,machine=linkTiming.machine;
 const {boundary}=open??region;
 const motion=p.adaptive2dMotion??'hybrid',hybrid=motion==='hybrid',continuous=motion==='continuous';
 const count=Math.ceil((top-bottom)/stepdown-1e-10),oz=origin.position[2];
 if(count<1||count>1000)throw Error('Too many Adaptive 2D layers.');
 const layers=Array.from({length:count},(_,i)=>oz+Math.round((Math.max(bottom,top-(i+1)*stepdown)-oz)*1000)/1000);
 const room=(x,y)=>Math.min(boundary.query(x,y).distance,protect.query(x,y).distance);
 const safeModel=(row,extra=0)=>{
  for(let i=1;i<row.length;i++){
   const a=row[i-1],b=row[i];
   if(!(boundary.segmentClearance(a,b)>=clearance+extra-1e-9&&protect.segmentClearance(a,b)>=clearance+extra-1e-9))return false;
  }
  return true;
 };
 const rampAngle=p.adaptive2dRampAngle??4,orbit=(p.adaptive2dHelixDiameter??radius)/2;
 const requested={center:region.seed,radius:radius+orbit*Math.cos(Math.PI/adaptive2DHelixSteps)-.002,rampAngle};
 const entry=open?{...requested,stockBounds:bounds}:fitAdaptive2DHelix(requested,radius,p.allowance+.005,origin.position,region.bounds,
  point=>room(...point),{tolerance,layerDepth:Math.min(stepdown,top-bottom)});
 checkAdaptiveCenter(region,entry,requested);
 if(!entry||p.adaptive2dHelixDiameter!==undefined&&entry.radius<requested.radius-1e-9)throw Error(noEntry);
 const diameter=entry.radius===requested.radius?orbit*2:2*adaptive2DHelixOrbit(entry,radius,origin.position);
 const center=entry.center.map((v,i)=>origin.position[i]+Math.round((v-origin.position[i])*1000)/1000);
 progress({message:checking,fraction:0});
 const grid=planarCoverageGrid((open??region).bounds,room,entry,radius,clearance,tolerance,origin.position);
 if(open&&!grid)return null;
 // A straight, constant-Z transfer is certifiable with the swept flute
 // only if all non-cutting components stay above the original blank.
 const proposals=new WeakMap();
 const enabled=!continuous&&!open&&!p.leads&&!hasFixtures&&compareLinks&&p.rotaryAngle===undefined&&
  !limits.assumesClearedAbove&&p.tool==='flat'&&p.flute>=top-bottom+tolerance&&p.reach>=p.flute&&
  (p.shankDiameter??p.diameter)<=p.diameter&&!p.holderDiameter&&!p.holderLength&&!machine.holderDiameter&&!machine.holderLength;
 const candidate=(strategy,layout,report,repair)=>{
  const longLinks=enabled?new Set():null;
  const params={...p,safe,adaptiveMotion:motion,adaptiveStrategy:strategy==='engagement'?undefined:strategy,
   adaptiveHelixDiameter:diameter,adaptiveRampAngle:rampAngle,adaptiveLoad:p.step,meshMode:'adaptive',meshTolerance:tolerance};
  const paths=[],pathFeeds=[],pathEntryHeights=[],pathContinuations=[],pathRampEnds=[],pathSegmentFeeds=[],pathExactStops=[],hybridLinks=[];
  const append=(row,feed,entryHeight,rampEnd)=>{
   const previous=paths.at(-1)?.at(-1);
   paths.push(row);pathFeeds.push(feed);pathRampEnds.push(rampEnd);
   pathContinuations.push(!!previous&&previous.every((v,i)=>Math.abs(v-row[0][i])<1e-8));
   pathEntryHeights.push(Math.min(safe,continuous?top+.5:entryHeight));
   pathSegmentFeeds.push(new Array(row.length).fill(feed));
  };
  const engagement=createEngagementRoughing({model,p:params,top,origin,bounds,grid,append,addSweep:()=>0,linkTiming,
   retractHeight:()=>safe,mainCount:1,planar:{layout,longLinks,openSlot:open?.slot,
    repairBounds:coverage=>!open&&repair&&incomplete(coverage)&&region.bounds,
    open:open&&openSlotEntry(open.slot,{radius,orbit,clearance,radialEngagement:p.step}),
    slot:layout==='slot-turns'?args=>planAdaptiveSlotTurns({...args,region}):null}});
  const level={z:layers[0],kind:'main'},share=hybrid ? .65 : .96;
  const coverage=engagement.planLevel({level,components:open?[]:[{seed:center,external:false}],clearance:room,safeModel,
   onCoverage:part=>report(checking,part*share)});
  // Require zero grid residual beyond tolerance and check the full
  // mouth on the emitted rows. The same XY sweeps repeat at each depth.
  if(open&&(!coverage.entries||coverage.remainingBeyondTolerance||
    !openEndsCovered(open.slot,paths,radius,p.allowance,tolerance,level.z)))throw Error(noCoverage);
  if(!coverage.entries)throw Error(noEntry);
  // Never force a slot into a tight corner. Allow a small, signalled
  // fringe only in the existing 0.25% area budget. Reject interior gaps.
  if(incomplete(coverage))throw Error(noCoverage);
  if(hybrid)planHybridLevel({paths,pathStart:0,pathRampEnds,pathExactStops,hybridLinks,engagement,level,safeModel,p:params,bounds,
   deviation:machine.junctionDeviation,onProgress:part=>report('Verificando as junções do percurso híbrido…',share+.31*part)});
  report(layersMessage,.97);
  const stats=engagement.stats;
  const result={paths,pathFeeds,pathEntryHeights,pathContinuations,pathRampEnds,pathSegmentFeeds,...(hybrid?{pathExactStops,hybridLinks}:{}),
   modelSize:model.size,origin,limits,p:{...p,safe,pathControl:continuous?'continuous':'exact'},
   adaptive2d:{...stats,selectedStrategy:stats.trochoidal?.cycles?strategy:'engagement',layout,layers,clearedLinks:[],cuttingTransfers:0,
    engagementTargetDegrees:stats.engagementLimitDegrees,entryCenter:open?paths[0][0].slice(0,2):center,relocatedEntry:entry.center!==region.seed,
    smallerEntry:entry.radius<requested.radius,entryOrbitDiameter:open?0:diameter,...(open?{entryMode:'stock-edge'}:{}),
    floorZ:region.floorZ,effectiveBottom:bottom,
    geometrySource:region.source,reachableArea:coverage.reachableArea,remainingArea:coverage.remainingArea,remainingBeyondTolerance:coverage.remainingBeyondTolerance}};
  if(longLinks?.size)proposals.set(result,{p:params,links:longLinks,n:paths.length,linkSegments:engagement.linkSegments});
  repeatLevels(result,layers,top,continuous);
  return result;
 };
 // Compare the complete program (including all plunges, stops and rapid
 // moves) on broad pockets. An automatic probe with no usable lane is
 // already the pure adaptive result, so do not solve it a second time.
 const large=Math.min(...region.bounds.max.map((v,i)=>v-region.bounds.min[i]))>=p.diameter*6;
 const strategy=p.adaptive2dStrategy,automatic=strategy==='auto';
 const choices=[[strategy,'long-straight']];
 // Only compete on a closed channel with an unobstructed assembly and
 // automatic entry. No stock or rejected turn carries over between layouts.
 const slot=!open&&strategy==='engagement'&&(hybrid||continuous)&&!large&&!hasFixtures&&!p.leads&&!model.assemblyParts&&!p.assemblyIds&&
  !limits.assumesClearedAbove&&p.flute>=top-bottom+tolerance&&p.reach>=p.flute&&
  (p.shankDiameter??p.diameter)<=p.diameter&&['step','mesh-cavity'].includes(region.source)&&
  adaptiveSlotDomain(region,center,radius,clearance);
 if(slot)choices.push([strategy,'slot-turns']);
 if(automatic)choices.push(['engagement','long-straight']);
 if(large)choices.push([automatic?'engagement':strategy,'clockwise']);
 let best,seconds=Infinity,failure,last=-1,compared=0;
 for(let i=0;i<choices.length;i++){
  const report=(message,part)=>{
   const fraction=(i+part)/choices.length;
   if(fraction-last<.004)return;
   last=fraction;progress({message,fraction});
  };
  if(i&&slot&&!best)break;
  // A slot comparison requires an existing winner. Otherwise the last
  // layout is the only one allowed to recover an incomplete operation.
  const repair=!best&&(slot||i===choices.length-1);
  try{
   const result=candidate(...choices[i],report,repair),a=result.adaptive2d;
   if(i&&slot&&(!a.slotTurns||a.remainingBeyondTolerance||a.remainingArea>best.adaptive2d.remainingArea+1e-9))continue;
   if(automatic&&i===0&&!a.trochoidal?.cycles)choices.splice(1,1);
   // A winning region can later be joined with other regions. Cache
   // machine timing only on a temporary wrapper, never on that result.
   // Layout selection precedes the optional leads. Compare the same certified
   // adaptive cuts as with the option off, never an unbuilt lead sequence.
   const base={...result,p:{...result.p}};
   delete base.p.leads;
   const duration=choices.length===1?0:simulationTimingSummary(base,machine).duration;
   compared++;
   if(i&&slot&&!(duration<seconds-1e-8))continue;
   // Never exchange complete coverage for speed or drop requested
   // trochoidal cycles in favour of a plain adaptive fallback.
   const priority=info=>Number(info.remainingBeyondTolerance===0)+
    (strategy==='trochoidal'&&info.trochoidal?.cycles?2:0);
   if(!best||priority(a)>priority(best.adaptive2d)||priority(a)===priority(best.adaptive2d)&&duration<seconds){
    best=result;seconds=duration;
   }
  }catch(error){failure??=error;}
 }
 if(!best&&open)return null;
 if(!best)throw failure??Error(noCoverage);
 best=compareTransfers(best,proposals.get(best),{bounds,machine,safeModel});
 if(region.helixPick)checkAdaptiveHelixGeometry(best,top);
 if(p.leads)addAdaptiveLeads(best,bounds,safeModel);
 best.adaptive2d.layoutsCompared=compared;
 progress({message:layersMessage,fraction:1});
 return best;
}
