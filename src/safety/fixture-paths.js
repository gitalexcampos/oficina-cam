// Fixture exclusion is applied to the actual cutting polylines after their
// geometric validation. It never reconnects opposite sides of an obstacle.
// Ramp chains remain indivisible: removing a part of a ramp would create an
// unsupported vertical plunge on the next retained point.
import {validatedPathArcs,mach3ArcSamples} from '../cam/arc-motion.js';
import {simulationMotionSegments} from '../simulation/simulation.js';
import {applyLocalLinks} from '../cam/local-links.js';

const fixturePointEqual=(a,b)=>a&&b&&a.every((v,i)=>Math.abs(v-b[i])<1e-10);
const fixtureDistance=(a,b)=>Math.hypot(...a.map((v,i)=>b[i]-v));
function fixtureRowLength(row){let length=0;for(let i=1;i<row.length;i++)length+=fixtureDistance(row[i-1],row[i]);return length;}
function fixtureRowClear(row,obstacles){
 if(!row.length)return false;
 if(!obstacles.segmentClear(row[0],row[0],0,{vertical:true}))return false;
 for(let i=1;i<row.length;i++)if(!obstacles.segmentClear(row[i-1],row[i],0,{vertical:true}))return false;
 return true;
}
function fixtureArcsClear(result,index,obstacles){
 for(const arc of validatedPathArcs(result,index,result.origin)){
  let previous=null;
  for(const point of mach3ArcSamples(arc,result.origin,.001)){
   if(previous&&!obstacles.segmentClear(previous,point,.0011,{vertical:true}))return false;
   previous=point;
  }
 }
 return true;
}
function fixtureClipRow(row,obstacles,stats){
 const pieces=[];let current=[];
 const flush=()=>{if(current.length>1)pieces.push(current);current=[];};
 // Continuous collision certificates, rather than endpoint-only tests,
 // detect even a small cylinder in the middle of a long source segment.
 const visit=(a,b,depth,leaves)=>{
  if(++stats.testedSegments>3000000)throw Error('A exclusão dos fixadores excedeu o limite de cálculo. Reduza a região ou a quantidade de fixadores.');
  if(obstacles.segmentClear(a,b,0,{vertical:true})){leaves.push([a,b]);return;}
  const length=fixtureDistance(a,b);
  if(length<=.01||depth>=24){leaves.push(null);return;}
  const midpoint=a.map((v,i)=>(v+b[i])/2),xy=Math.hypot(b[0]-a[0],b[1]-a[1]);
  // Signed distance is 1-Lipschitz in XY at this conservative minimum Z.
  // This only discards material; uncertain intervals are never accepted.
  if(obstacles.clearanceAt(midpoint[0],midpoint[1],Math.min(a[2],b[2]))+xy/2<=0){leaves.push(null);return;}
  visit(a,midpoint,depth+1,leaves);visit(midpoint,b,depth+1,leaves);
 };
 for(let i=1;i<row.length;i++){
  const leaves=[];visit(row[i-1],row[i],0,leaves);
  let interval=null;
  const commit=()=>{
   if(!interval)return;
   if(current.length&&!fixturePointEqual(current.at(-1),interval[0]))flush();
   if(!current.length)current.push(interval[0]);
   if(!fixturePointEqual(current.at(-1),interval[1]))current.push(interval[1]);
   interval=null;
  };
  // Merge adjacent certified dyadic intervals on the SAME source line.
  for(const leaf of leaves){
   if(!leaf){commit();flush();continue;}
   if(interval&&fixturePointEqual(interval[1],leaf[0]))interval[1]=leaf[1];else{commit();interval=leaf;}
  }
  commit();
 }
 flush();return pieces;
}

export function applyFixtureAvoidance(model,result,obstacles,progress=()=>{},finishing=null){
 if(!obstacles||!result.paths?.length||result.p.operation==='adaptive3d')return result;
 const original=result.paths,originalEntries=result.pathEntryHeights,profile=result.p.operation==='profile2d',rough=result.p.operation==='rough';
 const stats={enabled:true,method:'certified-fixture-exclusion',inputPaths:original.length,outputPaths:0,splitPaths:0,skippedPaths:0,skippedGroups:0,omittedLength:0,testedSegments:0,raisedSafeZ:Math.max(0,obstacles.requiredSafeZ-result.p.safe),safeZ:obstacles.requiredSafeZ,fullRetracts:0,limitations:[]};
 const rows=[],sources=[],changed=[];
 const keep=(row,index,modified=false)=>{rows.push(row);sources.push(index);changed.push(modified);};
 if(profile){
  for(let begin=0;begin<original.length;){
   let end=begin+1;while(end<original.length&&result.pathContinuations?.[end]===true)end++;
   let clear=true;for(let i=begin;i<end;i++)if(!fixtureRowClear(original[i],obstacles)||!fixtureArcsClear(result,i,obstacles)){clear=false;break;}
   if(clear)for(let i=begin;i<end;i++)keep(original[i],i);
   else{stats.skippedGroups++;stats.skippedPaths+=end-begin;for(let i=begin;i<end;i++)stats.omittedLength+=fixtureRowLength(original[i]);}
   begin=end;
  }
  if(stats.skippedGroups)stats.limitations.push('Cadeias completas de contorno com rampa foram omitidas onde há fixadores; o corte da peça pode ficar incompleto.');
 }else for(let index=0;index<original.length;index++){
  if(index%100===0)progress({message:'Afastando o percurso dos fixadores: '+(index+1)+'/'+original.length+'…'});
  const row=original[index],clear=fixtureRowClear(row,obstacles),arcsClear=clear&&fixtureArcsClear(result,index,obstacles);
  if(clear){keep(row,index,!arcsClear);continue;}
  if(rough){stats.skippedPaths++;stats.omittedLength+=fixtureRowLength(row);continue;}
  const pieces=fixtureClipRow(row,obstacles,stats);stats.omittedLength+=Math.max(0,fixtureRowLength(row)-pieces.reduce((sum,piece)=>sum+fixtureRowLength(piece),0));
  if(pieces.length)stats.splitPaths++;else stats.skippedPaths++;
  for(const piece of pieces)keep(piece,index,true);
 }
 // Layered raster rows can become shorter at lower Z. Omitting an upper row
 // would leave stock above a later shorter row, invalidating its axial entry.
 // Until that stock dependency is replanned, reject instead of inventing a
 // deep plunge. Adaptive 3D has fixture-aware stock planning for this case.
 if(rough&&stats.skippedPaths)throw Error('Os fixadores interceptam o Desbaste em camadas. Use o Desbaste 3D ou reposicione a fixação; omitir passadas pode deixar material acima das entradas seguintes.');
 if(!rows.length)throw Error(profile?'Os fixadores impedem todas as cadeias de Contorno 2D. Reposicione a fixação; as rampas não podem ser interrompidas com uma descida vertical.':'Os fixadores impedem todos os passes desta operação. Reposicione a fixação, escolha outra ferramenta ou ajuste a região.');
 const unchangedCuts=rows.length===original.length&&sources.every((source,i)=>source===i)&&changed.every(value=>!value);
 result.p={...result.p,safe:obstacles.requiredSafeZ};
 if(unchangedCuts){
  // A distant clamp must not discard all previously certified local links.
  // Retain those certificates only when no stock-removal pass changed AND
  // the complete final rounded motions (including arcs/G0 envelopes) pass.
  let clear=true;
  for(const segment of simulationMotionSegments(result))if(!obstacles.segmentClear(segment.a,segment.b,segment.arc?.0011:0,{vertical:false,kind:segment.kind})){clear=false;break;}
  if(clear){stats.outputPaths=rows.length;stats.fullRetracts=result.links?.fullRetracts??rows.length;stats.retainedLinks=true;result.fixtureAvoidance=stats;return result;}
 }
 result.paths=rows;result.p={...result.p,safe:obstacles.requiredSafeZ};
 for(const key of ['pathFeeds','pathRampEnds','pathSegmentFeeds'])if(Array.isArray(result[key]))result[key]=sources.map((source,i)=>changed[i]&&key!=='pathFeeds'?(key==='pathRampEnds'?0:[]):result[key][source]);
 if(result.pathArcs)result.pathArcs=sources.map((source,i)=>changed[i]?[]:result.pathArcs[source]??[]);
 const continuations=result.pathContinuations;
 result.pathContinuations=sources.map((source,i)=>profile&&i>0&&source===sources[i-1]+1&&continuations?.[source]===true);
 // Stock-dependent local approach certificates were made before exclusion.
 // Never reuse them after removing material-removal passes. A full Z-only
 // retract and an XY travel above the fixture tops are explicit in the NC.
 result.pathDirectLinks=rows.map(()=>null);result.pathSmoothLinks=rows.map(()=>null);result.pathMicroLifts=rows.map(()=>[]);
 result.pathRetractHeights=rows.map(()=>result.p.safe);
 result.pathEntryHeights=rows.map((row,i)=>profile&&!result.pathContinuations[i]&&Number.isFinite(originalEntries?.[sources[i]])?Math.max(row[0][2],originalEntries[sources[i]]):result.p.safe);
 stats.outputPaths=rows.length;stats.fullRetracts=result.pathContinuations.filter(value=>!value).length;
 if(result.links)result.links={...result.links,localRetracts:0,localEntries:0,savedVerticalDistance:0,directLinks:0,directDistance:0,smoothLoops:0,loopArcs:0,fullRetracts:stats.fullRetracts,fixtureExclusion:true};
 if(result.p.operation==='parallel'){
  // Rebuild certificates from the *retained* rows. Reusing the old local
  // links would incorrectly treat material omitted near a clamp as removed;
  // discarding every link would lift on every unobstructed raster reversal.
  const boundaries=new Set();
  if(finishing&&result.parallelLayers){
   // A clamp can split or remove a row. Preserve its original depth group
   // instead of indexing the retained rows using the pre-clip counts.
   let cursor=0,limit=0;
   result.parallelLayers=result.parallelLayers.map(layer=>{
    const start=cursor;
    limit+=layer.passes;
    while(cursor<sources.length&&sources[cursor]<limit)cursor++;
    if(start&&cursor>start)boundaries.add(start);
    return {...layer,passes:cursor-start};
   }).filter(layer=>layer.passes);
  }
  applyLocalLinks(model,result,progress,finishing?.oracle,obstacles,boundaries);
  stats.fullRetracts=result.links.fullRetracts;stats.localRetracts=result.links.localRetracts;stats.directLinks=result.links.directLinks;stats.smoothLoops=result.links.smoothLoops;stats.fixtureRetracts=result.links.fixtureRetracts;stats.replannedLinks=true;
 }
 if(result.contours){
  const indices=result.contours.passIndices,residual=new Set(result.contours.residualPathIndices??[]);
  result.contours={...result.contours,loops:rows.length,passIndices:sources.map(source=>indices?.[source]),residualPathIndices:sources.flatMap((source,i)=>residual.has(source)?[i]:[]),fixtureRestricted:true};
 }
 if(result.face)result.face={...result.face,fixtureRestricted:true};
 result.fixtureAvoidance=stats;return result;
}
