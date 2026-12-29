import {applyLocalLinks} from '../local-links.js';
import {parallelFrame} from '../3d/parallel-frame.js';
import {pathContinues,pathDirectLink,pathEntryHeight,pathRetractHeight,fromWork,toWork} from '../engine.js';

const independent=(r,i)=>i>0&&!pathContinues(r,i)&&!pathDirectLink(r,i);
const rounded=(q,origin)=>fromWork(toWork(q,origin).map(x=>Number(x.toFixed(3))),origin);
const gap=(a,b)=>Math.hypot(...a.map((v,k)=>v-b[k]));

function updateCounts(result){
 let localRetracts=0,localEntries=0,fullRetracts=0,savedVerticalDistance=0,retracts=0;
 const {p,paths}=result;
 for(let i=1;i<paths.length;i++){
  if(!independent(result,i))continue;
  const z=pathRetractHeight(result,i);
  if(z>paths[i-1].at(-1)[2]+.0005)retracts++;
  if(z<p.safe-.0005){localRetracts++;savedVerticalDistance+=2*(p.safe-z);}
  else fullRetracts++;
  if(pathEntryHeight(result,i)<p.safe-.0005)localEntries++;
 }
 return {localRetracts,localEntries,fullRetracts:fullRetracts+1,savedVerticalDistance,retracts};
}

// Replay only the finished, rounded rows. Keep the original plunge, direct
// turns and smooth links intact. Compare complete height pairs, never splice
// the descent of one route onto a differently certified horizontal transfer.
function shortenTransfers(model,source,obstacles,progress){
 const replay=applyLocalLinks(model,{...source},progress,null,obstacles,null,true);
 const entries=source.pathEntryHeights.slice(),retracts=source.pathRetractHeights.slice();
 let transfers=0;
 for(let i=1;i<source.paths.length;i++){
  if(!independent(source,i))continue;
  const oldZ=pathRetractHeight(source,i),oldEntry=pathEntryHeight(source,i);
  const z=pathRetractHeight(replay,i),entry=pathEntryHeight(replay,i);
  if(z>oldZ+1e-8||entry>oldEntry+1e-8||z>=oldZ-.0005&&entry>=oldEntry-.0005)continue;
  entries[i]=entry;retracts[i]=z;transfers++;
 }
 const trial={...source,pathRetractHeights:retracts,pathEntryHeights:entries};
 return {trial,transfers};
}

// A join is a finishing cut, never a rapid. Limit proposals to adjacent
// open fragments in the original direction. Keep all the old cutting edges,
// including those adjacent to a lead, at their original coordinates.
function shortBridge(result,proof,obstacles,start,end,frame){
 const {p,limits,origin,zContour,scallop}=result;
 const a=rounded(start,origin),b=rounded(end,origin),span=gap(a,b);
 const budget=zContour?p.meshTolerance-zContour.safety-.002:0;
 const limit=zContour?2*budget:scallop?2*Math.sqrt(scallop.target*(p.diameter-scallop.target)):1.5*p.step;
 if(frame){
  // Stay on neighboring scan lines even with a rotated work origin.
  // Never bridge a skipped pass or span a large step in surface height.
  const across=Math.abs(frame.toScan(a)[1]-frame.toScan(b)[1]);
  if(across<.0005||across>p.step+.002||span>Math.min(2.5*p.step+.002,p.diameter)||Math.abs(b[2]-a[2])>p.step)return null;
 }else if(span>Math.min(limit,p.diameter/2)||zContour&&(!proof.adjacent(start,end)||a[2]!==b[2]))return null;
 const safe=frame?(a,b)=>proof.bridge(a,b,true):proof.bridge??proof.check;
 const valid=(u,v)=>[u,v].every(q=>q.every(Number.isFinite)&&
   (!limits?.enabled||q[2]>=limits.bottom-1e-8&&q[2]<=limits.top+1e-8))&&
  (!obstacles||obstacles.segmentClear(u,v,.002,{vertical:false,kind:'cut'}))&&safe(u,v);
 if(valid(a,b))return [a,b];
 if(span<.001)return null;
 const m=a.map((x,k)=>(x+b[k])/2);
 // At a convex seam a straight chord may gouge the wall. Bound both
 // halves by the unused tolerance of their respective certified endpoints.
 if(zContour){
  const room=Math.sqrt(Math.max(0,budget**2-span**2/4));
  for(const factor of [.25,-.25,.6,-.6,.98,-.98]){
   const t=factor*room/span;
   const q=rounded([m[0]-(b[1]-a[1])*t,m[1]+(b[0]-a[0])*t,m[2]],origin);
   if(Math.max(gap(q,a),gap(q,b))<=budget&&valid(a,q)&&valid(q,b))return [a,q,b];
  }
 }else if(scallop){
  const contact=proof.surfaceTip(m);
  if(contact){
   // Follow the local surface without diving below both finished ends.
   contact[2]=Math.max(contact[2],Math.min(a[2],b[2]));
   if(Math.abs(contact[2]-m[2])<=p.meshTolerance+.001&&valid(a,contact)&&valid(contact,b))return [a,contact,b];
  }
  for(const rise of [.125,.25,.5,.75]){
   const q=rounded([m[0],m[1],m[2]+rise*p.meshTolerance],origin);
   if(valid(a,q)&&valid(q,b))return [a,q,b];
  }
 }
 return null;
}

function joinFragments(result,proof,obstacles,frame){
 const {p,paths,finishingLeads}=result;
 const parallel=p.operation==='parallel'&&!['form','barrel'].includes(p.tool);
 if(!(parallel?p.leads.precleared:p.zPrecleared)||p.parallelMultiLayer||p.formRoughTool)return null;
 const leads=new Set(finishingLeads.rows),bridges=[],kept=[],rows=[],added=[];
 const arcs=frame&&result.pathArcs?[]:null;
 const eligible=i=>!leads.has(i)&&!result.pathRampEnds[i]&&gap(paths[i][0],paths[i].at(-1))>1e-8&&
  (frame||!result.pathArcs?.[i]?.length)&&!['pathMicroLifts','pathSegmentFeeds','pathExactStops'].some(key=>result[key]?.[i]?.length);
 let points=0;
 for(const [i,path] of paths.entries()){
  const prev=paths[i-1];
  points+=path.length;
  if(i&&independent(result,i)&&eligible(i)&&eligible(i-1)&&result.pathFeeds[i]===result.pathFeeds[i-1]&&
     !proof.protectedStarts.has(path)&&!proof.protectedEnds.has(prev)){
   const bridge=shortBridge(result,proof,obstacles,prev.at(-1),path[0],frame);
   if(bridge){
    bridges.push(bridge);
    const j=rows.length-1;
    if(rows[j]===prev){
     rows[j]=prev.slice();
     if(arcs)arcs[j]=arcs[j].slice();
    }
    for(const q of bridge.slice(1,-1)){rows[j].push(q);points++;}
    // The bridge itself stays a G1. Preserve every point and the exact
    // start/end indices of the existing arcs in the concatenated row.
    const first=gap(prev.at(-1),path[0])===0?1:0,offset=rows[j].length-first;
    if(arcs)for(const arc of result.pathArcs[i])arcs[j].push({...arc,start:arc.start+offset,end:arc.end+offset});
    for(let k=first;k<path.length;k++)rows[j].push(path[k]);
    continue;
   }
  }
  if(leads.has(i))added.push(rows.length);
  kept.push(i);rows.push(path);arcs?.push(result.pathArcs[i]);
 }
 if(!bridges.length||points>1500000)return null;
 const report={...finishingLeads,rows:added};
 if(proof.audit){
  const extra=added.map(i=>rows[i]).concat(bridges);
  const next=proof.audit(extra,extra.map((_,i)=>i)),prior=report.scallopCheck;
  if(next.covered!==prior.covered||next.atTarget<prior.atTarget||next.p95>prior.p95||next.max>prior.max)return null;
  report.scallopCheck=next;
 }
 // Keep per-row information aligned without writing arbitrary input keys onto the result.
 const metadata=Object.entries(result).filter(([key,items])=>
  key.startsWith('path')&&key!=='paths'&&Array.isArray(items)&&items.length===paths.length);
 const selected=Object.fromEntries(metadata.map(([key,items])=>[key,kept.map(i=>items[i])]));
 const trial={...result,...selected,paths:rows,finishingLeads:report};
 if(arcs)trial.pathArcs=arcs;
 return {trial,kept};
}

export function optimizeFinishingLinks(model,result,proof,obstacles,progress,duration){
 const {p,paths,finishingLeads}=result;
 const originalChains=paths.length-finishingLeads.rows.length;
 const report={originalChains,finalChains:originalChains,transfers:0,joins:0,avoidedRetracts:0,savedSeconds:0};
 const initial=duration({...result}),before=updateCounts(result);
 let seconds=initial,best=result;
 if(p.leads.optimizeTransfers&&paths.length>1){
  const {trial,transfers}=shortenTransfers(model,result,obstacles,progress);
  if(transfers){
   const cost=duration(trial);
   if(cost<seconds-.001){best=trial;seconds=cost;report.transfers=transfers;}
  }
 }
 if(p.leads.reduceFragments&&paths.length>1){
  // Evaluate both alternatives from the *same* protected endpoints.
  // A wider search must beat the already optimized complete cycle.
  const source=best,transfers=report.transfers,frames=[null];
  if(p.operation==='parallel'&&p.leads.precleared&&!['form','barrel'].includes(p.tool)&&!p.parallelMultiLayer)
   frames.push(parallelFrame(p,result.origin));
  for(const frame of frames){
   let joined;
   try{joined=joinFragments(source,proof,obstacles,frame);}
   catch(error){
    // Extra seam checks must not invalidate a path already proved safe.
    // Propagate cancellation and unrelated planner failures.
    if(error?.code!=='SURFACE_GEOMETRY_LIMIT')throw error;
   }
   if(!joined)continue;
   const {trial,kept}=joined;
   const cost=duration(trial);
   if(cost<seconds-.001){
    best=trial;seconds=cost;
    report.joins=paths.length-best.paths.length;
    report.finalChains=originalChains-report.joins;
    if(transfers)report.transfers=kept.filter((prior,i)=>independent(best,i)&&
     (pathRetractHeight(best,i)<pathRetractHeight(result,prior)-.0005||
      pathEntryHeight(best,i)<pathEntryHeight(result,prior)-.0005)).length;
   }
  }
 }
 const after=updateCounts(best);
 report.avoidedRetracts=Math.max(0,before.retracts-after.retracts);
 report.savedSeconds=initial-seconds;
 if(best!==result){
  const savedDirect=Math.max(0,(result.links?.savedVerticalDistance??0)-before.savedVerticalDistance);
  best.links={method:'conservative-remaining-stock',clearance:.5,...best.links,...after,
   savedVerticalDistance:after.savedVerticalDistance+savedDirect};
  if(best.fixtureAvoidance)best.fixtureAvoidance={...best.fixtureAvoidance,localRetracts:after.localRetracts,fullRetracts:after.fullRetracts};
 }
 return {...best,finishingLinks:report};
}
