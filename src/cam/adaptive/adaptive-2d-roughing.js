import {planarCoverageGrid} from './adaptive-2d.js';
import {addAdaptiveLeads} from '../leads/adaptive-leads.js';
import {fitAdaptive2DHelix,adaptive2DHelixOrbit,adaptive2DHelixSteps} from './adaptive-2d-entry.js';
import {createEngagementRoughing} from './adaptive-3d-load.js';
import {planHybridLevel} from './adaptive-hybrid.js';
import {simulationTimingSummary} from '../../simulation/simulation.js';

const noCoverage='O Desbaste 2D não conseguiu cobrir a região dentro da tolerância sem exceder a carga. Revise a entrada, a carga radial ou a ferramenta.';
const noEntry='A hélice selecionada não cabe na região. Reduza o diâmetro da hélice ou escolha outra fresa.';
const checking='Verificando o contato da fresa no Desbaste 2D…';
const layersMessage='Calculando as camadas do Desbaste 2D…';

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

export function planPlanarRoughing({model,p,origin,limits,region,protect,bounds,top,bottom,safe,stepdown,tolerance,linkTiming,progress}){
 const {boundary}=region,radius=p.diameter/2,clearance=radius+p.allowance+.004;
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
 const entry=fitAdaptive2DHelix(requested,radius,p.allowance+.005,origin.position,region.bounds,
  point=>room(...point),{tolerance,layerDepth:Math.min(stepdown,top-bottom)});
 if(!entry||p.adaptive2dHelixDiameter!==undefined&&entry.radius<requested.radius-1e-9)throw Error(noEntry);
 const diameter=entry.radius===requested.radius?orbit*2:2*adaptive2DHelixOrbit(entry,radius,origin.position);
 const center=entry.center.map((v,i)=>origin.position[i]+Math.round((v-origin.position[i])*1000)/1000);
 progress({message:checking,fraction:0});
 const grid=planarCoverageGrid(region.bounds,room,entry,radius,clearance,tolerance,origin.position);
 const machine=linkTiming.machine;
 const candidate=(strategy,layout,report)=>{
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
   retractHeight:()=>safe,mainCount:1,planar:{layout}});
  const level={z:layers[0],kind:'main'},share=hybrid ? .65 : .96;
  const coverage=engagement.planLevel({level,components:[{seed:center,external:false}],clearance:room,safeModel,
   onCoverage:part=>report(checking,part*share)});
  if(!coverage.entries)throw Error(noEntry);
  // Never force a slot into a tight corner. Allow a small, signalled
  // fringe only in the existing 0.25% area budget. Reject interior gaps.
  if(coverage.remainingBeyondTolerance>0&&(coverage.remainingArea>coverage.reachableArea*.0025||!coverage.edgeOnly))
   throw Error(noCoverage);
  if(hybrid)planHybridLevel({paths,pathStart:0,pathRampEnds,pathExactStops,hybridLinks,engagement,level,safeModel,p:params,bounds,
   deviation:machine.junctionDeviation,onProgress:part=>report('Verificando as junções do percurso híbrido…',share+.31*part)});
  report(layersMessage,.97);
  const stats=engagement.stats;
  const result={paths,pathFeeds,pathEntryHeights,pathContinuations,pathRampEnds,pathSegmentFeeds,...(hybrid?{pathExactStops,hybridLinks}:{}),
   modelSize:model.size,origin,limits,p:{...p,safe,pathControl:continuous?'continuous':'exact'},
   adaptive2d:{...stats,selectedStrategy:stats.trochoidal?.cycles?strategy:'engagement',layout,layers,clearedLinks:[],cuttingTransfers:0,
    engagementTargetDegrees:stats.engagementLimitDegrees,entryCenter:center,relocatedEntry:entry.center!==region.seed,
    smallerEntry:entry.radius<requested.radius,entryOrbitDiameter:diameter,floorZ:region.floorZ,effectiveBottom:bottom,
    geometrySource:region.source,reachableArea:coverage.reachableArea,remainingArea:coverage.remainingArea,remainingBeyondTolerance:coverage.remainingBeyondTolerance}};
  repeatLevels(result,layers,top,continuous);
  return result;
 };
 // Compare the complete program (including all plunges, stops and rapid
 // moves) on broad pockets. An automatic probe with no usable lane is
 // already the pure adaptive result, so do not solve it a second time.
 const large=Math.min(...region.bounds.max.map((v,i)=>v-region.bounds.min[i]))>=p.diameter*6;
 const strategy=p.adaptive2dStrategy,automatic=strategy==='auto';
 const choices=[[strategy,'long-straight']];
 if(automatic)choices.push(['engagement','long-straight']);
 if(large)choices.push([automatic?'engagement':strategy,'clockwise']);
 let best,seconds=Infinity,failure,last=-1,compared=0;
 for(let i=0;i<choices.length;i++){
  const report=(message,part)=>{
   const fraction=(i+part)/choices.length;
   if(fraction-last<.004)return;
   last=fraction;progress({message,fraction});
  };
  try{
   const result=candidate(...choices[i],report),a=result.adaptive2d;
   if(automatic&&i===0&&!a.trochoidal?.cycles)choices.splice(1,1);
   // A winning region can later be joined with other regions. Cache
   // machine timing only on a temporary wrapper, never on that result.
   // Layout selection precedes the optional leads. Compare the same certified
   // adaptive cuts as with the option off, never an unbuilt lead sequence.
   const base={...result,p:{...result.p}};
   delete base.p.leads;
   const duration=choices.length===1?0:simulationTimingSummary(base,machine).duration;
   compared++;
   // Never exchange complete coverage for speed or drop requested
   // trochoidal cycles in favour of a plain adaptive fallback.
   const priority=info=>Number(info.remainingBeyondTolerance===0)+
    (strategy==='trochoidal'&&info.trochoidal?.cycles?2:0);
   if(!best||priority(a)>priority(best.adaptive2d)||priority(a)===priority(best.adaptive2d)&&duration<seconds){
    best=result;seconds=duration;
   }
  }catch(error){failure??=error;}
 }
 if(!best)throw failure??Error(noCoverage);
 if(p.leads)addAdaptiveLeads(best,bounds,safeModel);
 best.adaptive2d.layoutsCompared=compared;
 progress({message:layersMessage,fraction:1});
 return best;
}
