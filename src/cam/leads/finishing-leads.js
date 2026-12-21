import {leadErrors,leadPositions} from './options.js';
import {leadTransition} from './lead-motion.js';
import {fromWork,toWork,pathDirectLink,pathContinues} from '../engine.js';
import {validatedPathArcs,mach3ArcPlane} from '../arc-motion.js';
import {createSurfaceOracle} from '../3d/surface-resolution.js';
import {finishingAssembly} from '../3d/z-contour.js';
import {restrictArea} from '../2d/area.js';
import {createCavityGeometry,selectedCavities} from '../3d/cavity.js';
import {stockMargins} from '../../geometry/stock.js';
import {cutterProfile,getToolReach} from '../../tools/cutter.js';
import {applyLocalLinks} from '../local-links.js';

const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const same=(a,b)=>a.every((n,k)=>Math.abs(n-b[k])<1e-8);
const closed=row=>row.length>=4&&same(row[0],row.at(-1));
const end=(row,entry)=>entry?row[0]:row.at(-1);
const safeRound=(q,origin)=>fromWork(toWork(q,origin).map(v=>Number(v.toFixed(3))),origin);

// A group may already contain certified links and turnarounds. Its interior
// cannot become an approach, even if it is closer to a user's XY preference.
function groupsFor(model,result){
 const {paths,p}=result,parts=[];
 if(['cavity','faces'].includes(p.areaMode)&&selectedCavities(p).length){
  const selected=createCavityGeometry(model,p,{checkSeed:false});
  if(selected.visitRegions)selected.visitRegions(area=>parts.push(area));else parts.push(selected);
 }
 const regionAt=point=>{
  let index=-1;
  for(const [i,area] of parts.entries())if(area.query(point[0],point[1]).distance>=-1e-6){
   if(index!==-1)return -2;
   index=i;
  }
  return index;
 };
 const groups=[];
 let layer=0,boundary=result.parallelLayers?.[0]?.passes;
 for(let i=0;i<paths.length;i++){
  if(i===boundary){layer++;boundary+=result.parallelLayers[layer]?.passes??Infinity;}
  if(i&&(pathDirectLink(result,i)||pathContinues(result,i))){groups.at(-1).last=i;continue;}
  const a=paths[i][0],piece=regionAt(a);
  groups.push({first:i,last:i,piece,region:layer+'/'+piece,z:a[2],ring:!!(result.zContour||result.scallop)&&closed(paths[i])});
 }
 return {groups,regionAt:parts.length?regionAt:null};
}

function nearest(row,point,entry,ring){
 if(!ring)return {at:entry?0:row.length-1,d:distance(end(row,entry),point)};
 let at=0,d=Infinity;
 for(let i=0;i<row.length-1;i++){
  const gap=distance(row[i],point);
  if(gap<d){at=i;d=gap;}
 }
 return {at,d};
}

// Follow only an unambiguous neighbour at the next Z. Never propagate a
// seam across a missing level or from a closed ring onto an open wall.
function propagate(result,levels,seed,at){
 const {paths,p}=result;
 const start=levels.findIndex(level=>level.includes(seed));
 for(const sign of [-1,1]){
  let prior=seed,point=paths[seed.first][at];
  for(let i=start+sign;levels[i];i+=sign){
   const options=levels[i].filter(g=>g.ring&&g.region===seed.region&&Math.abs(prior.z-g.z)<=p.depth+.001)
    .map(g=>({g,...nearest(paths[g.first],point,true,true)})).sort((a,b)=>a.d-b.d);
   const hit=options[0];
   if(!hit||hit.d>Math.max(p.diameter,2*p.depth)||options[1]?.d-hit.d<=p.meshTolerance||hit.g.seam!==undefined)break;
   prior=hit.g;prior.seam=hit.at;point=paths[prior.first][hit.at];
  }
 }
}

function assignEnds(model,result){
 const {p,paths}=result,{groups,regionAt}=groupsFor(model,result),levels=new Map(),byRegion=new Map();
 for(const g of groups){
  if(!byRegion.has(g.region))byRegion.set(g.region,[]);
  byRegion.get(g.region).push(g);
  if(result.zContour){
   if(!levels.has(g.z))levels.set(g.z,[]);
   levels.get(g.z).push(g);
  }
 }
 const plans={entry:new Map(),exit:new Map()},missed=[];
 const levelList=[...levels.values()],snap=Math.max(p.meshTolerance??0,.002);
 for(const role of ['entry','exit']){
  const entry=role==='entry',plan=plans[role],chosenRegions=new Set();
  for(const ref of leadPositions(p.leads[role])){
   const point=[ref.x,ref.y],piece=regionAt?.(point);
   let best;
   for(const g of groups){
    if(regionAt&&(piece<0||g.piece!==piece))continue;
    const index=entry?g.first:g.last,row=paths[index];
    const hit=nearest(row,point,entry,g.ring);
    if(!best||hit.d<best.d)best={g,index,...hit};
   }
   if(!best){
    missed.push({role,requested:point,actual:end(entry?paths[0]:paths.at(-1),entry),matched:false});
    continue;
   }
   const {g,index,at}=best;
   if(plan.has(index)){
    missed.push({role,requested:point,actual:end(paths[index],entry),matched:false});
    continue;
   }
   if(g.ring&&g.seam===undefined){
    g.seam=at;
    if(result.zContour)propagate(result,levelList,g,at);
   }
   plan.set(index,point);chosenRegions.add(g.region);
  }
  for(const [region,list] of byRegion){
   if(!chosenRegions.has(region))plan.set(entry?list[0].first:list.at(-1).last,null);
   if(result.zContour)for(const g of list)if(g.ring&&!plan.has(g.first))plan.set(g.first,null);
  }
 }
 // Z-level and scallop rows are linear. A cyclic permutation at an existing
 // vertex preserves every original directed edge and does not add overlap.
 let seams=0;
 for(const g of groups)if(g.seam){
  const row=paths[g.first];
  paths[g.first]=row.slice(g.seam,-1).concat(row.slice(0,g.seam+1));seams++;
 }
 const markers=[];
 for(const [role,plan] of Object.entries(plans))for(const [index,requested] of plan){
  const actual=end(paths[index],role==='entry');
  markers.push({role,requested,actual:actual.slice(),matched:!requested||distance(requested,actual)<=snap});
 }
 result.leadMarkers=markers.concat(missed);
 return {...plans,seams};
}

function inside(area,a,b){
 if(!area)return true;
 let current=a;
 for(const piece of restrictArea([[a,b]],area,true)){
  if(!same(piece[0],current))return false;
  current=piece.at(-1);
 }
 return same(b,current);
}

function parallelCheck(model,result,oracle,progress,proof){
 const {p}=result;
 const assembly=finishingAssembly(model,p,model.cadTessellationToleranceMM??0);
 const clear=(a,b,continuousBoundary=false)=>{
  if(continuousBoundary&&!result.area&&(p.areaMode??'stock')!=='stock')return false;
  if(continuousBoundary&&result.area){
   // The conservative grid rejects a whole cell even if only its far
   // corner is outside. Test the actual rounded chord plus the complete
   // cutter disk against the original selection, including its holes.
   const {geometry,radius}=proof.boundary??{};
   if(!geometry||geometry.stats.boundaryChecks>140000000||!(geometry.segmentClearance(a,b)>=radius))return false;
  }else if(!inside(result.area,a,b))return false;
  oracle??=createSurfaceOracle(model,p,progress);
  if(oracle.violation(a,b,true)>1e-8)return false;
  return assembly.every(({height,oracle})=>oracle.violation([a[0],a[1],a[2]+height],[b[0],b[1],b[2]+height],true)<=0);
 };
 let facetStart,probes=0;
 const work=()=>assembly.reduce((sum,part)=>sum+part.oracle.stats.facetChecks,oracle?.stats.facetChecks??0);
 if(proof.fragments)proof.bridge=(a,b,extra=false)=>{
  const tolerance=p.meshTolerance??.1;
  const count=Math.max(2,Math.ceil(distance(a,b)/Math.max(.05,tolerance)));
  if(extra){
   facetStart??=work();
   probes+=count;
   if(probes>100000||work()-facetStart>5000000)return false;
  }
  if(!clear(a,b,extra))return false;
  // The complete sweep above protects the part. Also decline a chord
  // over a deep discontinuity or an omitted band of the surface.
  for(let i=1;i<count;i++){
   if(extra&&work()-facetStart>5000000)return false;
   const [x,y,z]=a.map((v,k)=>v+(b[k]-v)*i/count);
   if(z-oracle.height(x,y)>tolerance+.001)return false;
  }
  return true;
 };
 return clear;
}

// Work in model coordinates, but certify every chord *after* NC rounding.
// Only feed moves may enter a finishing allowance. Unconfirmed stock, a
// staged relief tool or a multilayer rough pass never grants lateral access.
function clearance(model,result,check,obstacles){
 const {p,origin,limits}=result,[mx,my]=stockMargins(p);
 const radius=cutterProfile(p).radius,reach=getToolReach(p);
 const top=Math.max(p.top,limits.stockTop,p.allowance??0);
 const manualParallel=p.operation==='parallel'&&!['form','barrel'].includes(p.tool);
 const prepared=(manualParallel?p.leads.precleared===true:p.zPrecleared===true)&&!p.formRoughTool&&!p.parallelMultiLayer;
 const maxTravel=Math.max(model.size[0]+2*mx,model.size[1]+2*my,2*radius);
 const safe=safeRound([0,0,p.safe],origin)[2];
 const inAir=(a,b,r,h=0)=>Math.min(a[2],b[2])+h>top+.001||
  Math.max(a[0],b[0])+r< -mx||Math.max(a[1],b[1])+r< -my||
  Math.min(a[0],b[0])-r>model.size[0]+mx||Math.min(a[1],b[1])-r>model.size[1]+my;
 function valid(points,raised,contact){
  const outer=points.at(-1);
  if(obstacles&&!obstacles.segmentClear(outer,[outer[0],outer[1],safe],.002,{vertical:false,kind:'cut'}))return false;
  for(let j=1;j<points.length;j++){
   const a=points[j-1],b=points[j];
   if(!b.every(Number.isFinite)||b[2]>safe+1e-7||b[2]<Math.max(limits.bottom,contact[2]-(p.meshTolerance??0))-.00051||
      distance(b,contact)>maxTravel||b[0]<Math.min(contact[0],-mx)-2*radius||b[1]<Math.min(contact[1],-my)-2*radius||
      b[0]>Math.max(contact[0],model.size[0]+mx)+2*radius||b[1]>Math.max(contact[1],model.size[1]+my)+2*radius)return false;
   if(obstacles&&!obstacles.segmentClear(a,b,.002,{vertical:false,kind:'cut'}))return false;
   // A raised shape is attached by the unmodified vertical approach of the
   // original pass. The rest must clear the entire blank, including islands.
   if(raised){
    if(j===1&&distance(a,b)<1e-8&&b[2]>=a[2])continue;
    if(Math.min(a[2],b[2])<=top+.001)return false;
    continue;
   }
   if(!prepared&&!inAir(a,b,radius))return false;
   if(!prepared&&(p.shankDiameter&&!inAir(a,b,p.shankDiameter/2,p.flute)||
     p.holderDiameter&&!inAir(a,b,p.holderDiameter/2,reach)))return false;
   if(!check(a,b))return false;
  }
  return true;
 }
 return {valid,top};
}

// Use the actual endpoint tangent of a fitted arc instead of its first chord.
// A vertical end has no XY tangent. Its lead can only be placed above stock.
function tangent(result,index,entry){
 const row=result.paths[index],a=end(row,entry),origin=result.origin;
 if(result.pathArcs?.[index]?.length){
  const arc=validatedPathArcs(result,index,origin).find(c=>entry?c.start===0:c.end===row.length-1);
  if(arc){
   const {axes:[u,v]}=mach3ArcPlane(arc),t=entry?arc.startPoint:arc.endPoint;
   const b=t.slice(),k=(arc.clockwise?-1:1)*(entry?1:-1);
   b[u]-=k*(t[v]-arc.center[1]);b[v]+=k*(t[u]-arc.center[0]);
   const next=fromWork(b,origin);
   if(distance(next,a)>1e-7)return next;
  }
 }
 return row[entry?1:row.length-2];
}

function transition(result,index,entry,guard,report){
 const {p,paths,origin}=result,options=p.leads;
 const shape=entry||options.match?options.in:options.out;
 if(!shape.length&&!shape.radius&&!shape.vertical)return null;
 const point=end(paths[index],entry),adjacent=tangent(result,index,entry),span=distance(point,adjacent);
 const contact=safeRound(point,origin);
 const dx=span>1e-7?(point[0]-adjacent[0])/span:1,dy=span>1e-7?(point[1]-adjacent[1])/span:0;
 const slope=span>1e-7&&options.followSurface?(point[2]-adjacent[2])/span:0;
 for(const raised of [false,true]){
  if(!raised&&span<=1e-7)continue;
  const z=raised?Math.max(guard.top+.25,point[2]+.002):point[2];
  const a=[point[0],point[1],z],b=[a[0]-dx,a[1]-dy,z];
  for(const side of shape.side==='auto'&&shape.radius?['left','right']:['left']){
   let path;
   try{path=leadTransition(p,entry?[a,b]:[b,a],entry,side,()=>true);}
   catch(error){if(error.message===leadErrors.unsafe)continue;throw error;}
   if(entry)path.reverse();
   const rounded=[contact];
   for(const q of path){
    // Transport the tangent plane along the horizontal arc. Preserve the
    // vertical blend; never project a lead down onto an unrelated surface.
    const lift=raised?0:slope*(dx*(q[0]-a[0])+dy*(q[1]-a[1]));
    const snapped=safeRound([q[0],q[1],q[2]+lift],origin);
    if(!same(snapped,rounded.at(-1)))rounded.push(snapped);
   }
   if(rounded.length<2||!guard.valid(rounded,raised,contact))continue;
   if(raised)report.raised++;
   rounded[0]=point;
   return entry?rounded.reverse():rounded;
  }
 }
 throw Error(leadErrors.unsafe);
}

export function addFinishingLeads(model,result,proof,oracle,obstacles,progress){
 const {paths,p}=result;
 const {entry,exit,seams}=assignEnds(model,result);
 // A Scallop seam moves the endpoints of two existing transfers. Replay
 // the original stock proof before using either of the old local heights.
 if(seams&&result.scallop&&result.links)applyLocalLinks(model,result,progress,null,obstacles);
 const check=proof.clear??parallelCheck(model,result,oracle,progress,proof);
 if(proof.fragments){
  proof.check=check;
  proof.protectedStarts=new Set([...entry.keys()].map(i=>paths[i]));
  proof.protectedEnds=new Set([...exit.keys()].map(i=>paths[i]));
 }
 const guard=clearance(model,result,check,obstacles);
 const report={rows:[],raised:0,seams,safeZ:p.safe,entries:0,exits:0};
 const keys=['paths','pathRampEnds','pathFeeds','pathContinuations','pathEntryHeights','pathRetractHeights',
  ...['pathArcs','pathDirectLinks','pathSmoothLinks','pathMicroLifts','pathSegmentFeeds','pathExactStops'].filter(k=>result[k])];
 const next=Object.fromEntries(keys.map(k=>[k,[]]));
 let count=0,afterExit=false;
 function append(row,values,index){
  count+=row.length;
  if(count>1500000)throw Error(leadErrors.invalid);
  for(const k of keys){
   const prior=index===undefined?undefined:result[k]?.[index];
   const empty=['pathArcs','pathMicroLifts','pathSegmentFeeds','pathExactStops'].includes(k)?[]:null;
   next[k].push(k==='paths'?row:values[k]??prior??empty);
  }
 }
 let lostRetracts=0,lostEntries=0,lostDistance=0;
 for(const [i,row] of paths.entries()){
  const approach=entry.has(i)&&transition(result,i,true,guard,report);
  const withdraw=exit.has(i)&&transition(result,i,false,guard,report);
  const reset=afterExit||!!approach;
  if(reset&&i&&result.pathRetractHeights?.[i]<p.safe-.0005){
   lostRetracts++;
   lostDistance+=2*(p.safe-result.pathRetractHeights[i]);
  }
  if(approach){
   if(i&&result.pathEntryHeights?.[i]<p.safe-.0005)lostEntries++;
   report.rows.push(next.paths.length);report.entries++;
   append(approach,{pathRampEnds:approach.length-1,pathFeeds:p.plunge,pathContinuations:false,
    pathEntryHeights:p.safe,pathRetractHeights:p.safe});
  }
  append(row,{pathContinuations:!!approach||!!result.pathContinuations?.[i],pathFeeds:result.pathFeeds?.[i]??p.feed,
   pathEntryHeights:approach?p.safe:result.pathEntryHeights?.[i]??p.safe,
   pathRetractHeights:reset?p.safe:result.pathRetractHeights?.[i]??p.safe,pathRampEnds:result.pathRampEnds?.[i]??0},i);
  if(withdraw){
   report.rows.push(next.paths.length);report.exits++;
   append(withdraw,{pathRampEnds:0,pathFeeds:p.feed,pathContinuations:true,pathEntryHeights:p.safe,pathRetractHeights:p.safe});
  }
  afterExit=!!withdraw;
 }
 Object.assign(result,next,{finishingLeads:report});
 if(proof.audit)report.scallopCheck=proof.audit(result.paths,report.rows);
 if(result.links&&(lostRetracts||lostEntries)){
  result.links.localRetracts-=lostRetracts;
  result.links.fullRetracts+=lostRetracts;
  result.links.localEntries-=lostEntries;
  result.links.savedVerticalDistance=Math.max(0,result.links.savedVerticalDistance-lostDistance);
 }
}
