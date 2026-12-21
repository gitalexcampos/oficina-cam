import {leadErrors,leadPositions} from './options.js';
import {createCavityGeometry} from '../3d/cavity.js';
import {chooseLeadAccess,closedLeadSeam,leadMarkerPair} from './selection.js';
import {certifyLeadMotion,leadTransition} from './lead-motion.js';

const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const roles=['entry','exit'];

// The layer scheduler may deliver a single opening or several disconnected
// openings at once. Use the planner's padded mask only to partition strokes.
// Admissibility of a move is always decided by the full clearance oracle.
function pocketGroups({paths,area,nx,mask},previous){
 const labels=new Int32Array(mask.length),queue=new Int32Array(mask.length),groups=[];
 const {h,x0=0,y0=0}=area;
 function opening(k){
  const group={rows:[],binding:{},entry:[],exit:[]};
  // A layer batch can contain several independent openings. Carry ownership
  // through the stock grid, never through the order in which paths arrive.
  if(k!==undefined&&previous){
   const x=k%nx+(area.gridX??0)-previous.x,y=Math.floor(k/nx)+(area.gridY??0)-previous.y;
   if(x>=1&&x<previous.nx-1&&y>=1&&y<previous.ny-1)
    group.parent=previous.owners[previous.labels[y*previous.nx+x]-1];
  }
  groups.push(group);
 }
 function label(point){
  const x=Math.floor((point[0]-x0)/h)+1,y=Math.floor((point[1]-y0)/h)+1;
  if(x<1||x>area.nx||y<1||y>area.ny)return 0;
  const k=y*nx+x;
  if(labels[k]||!mask[k])return labels[k];
  const id=groups.length+1;
  let end=0;
  function visit(i){if(mask[i]&&!labels[i]){labels[i]=id;queue[end++]=i;}}
  visit(k);
  for(let j=0;j<end;j++){
   const i=queue[j];visit(i-1);visit(i+1);visit(i-nx);visit(i+nx);
  }
  opening(k);
  return id;
 }
 for(let i=0;i<paths.length;i++){
  const row=paths[i];
  let id=label(row[0]);
  // Refined contours can lie just outside the discovery mask. Never
  // assign a new cutting connection based on a cell across a gap.
  if(!id)for(const q of row)if((id=label(q)))break;
  if(!id){
   opening();groups.at(-1).rows.push(i);
   continue;
  }
  groups[id-1].rows.push(i);
 }
 return {groups,labels,nx,ny:mask.length/nx,x:area.gridX??0,y:area.gridY??0};
}

// Match in model coordinates. The stock selection can be a union (depth
// order) or a single clipped window (pocket order). Never use click order
// to associate an entry with an exit or to reorder the pockets themselves.
function locate(ref,groups,data,guard,edgeTolerance,step){
 const {area,boundary,paths}=data,point=[ref.x,ref.y];
 const edge=ref.kind==='edge'||ref.kind==='vertex',pad=area.h*2+edgeTolerance;
 const limit=edge?Math.SQRT2*(guard+pad):guard+step+pad;
 const x=ref.x-(area.x0??0),y=ref.y-(area.y0??0);
 if(x< -limit||x>area.nx*area.h+limit||y< -limit||y>area.ny*area.h+limit)return;
 const hit=boundary.query(...point),wall=hit.distance;
 if(edge?Math.abs(wall)>edgeTolerance:wall<guard)return;
 let best,second=Infinity;
 for(const group of groups){
  const found=nearestStroke(group,paths,point,limit+1e-7);
  if(!found)continue;
  // The same tolerance band can touch both sides of a thin divider.
  // A clipped job may see a neighbouring point through the union oracle.
  // Its compensation ray must enter this opening, not cross a wall or gap.
  // This is an ownership test only. The actual lead still needs the full
  // cutter, allowance, rounding and fixture checks.
  let start=point;
  if(edge){
   const anchor=ref.anchor??hit.nearest??point;
   start=anchor.map((v,i)=>v+(found.point[i]-v)*1e-5);
  }
  if(!(boundary.segmentClearance(start,found.point)>0))continue;
  if(!best||found.distance<best.distance){second=best?.distance??Infinity;best=found;}
  else second=Math.min(second,found.distance);
 }
 if(!best||best.distance>limit)return;
 return {...best,edge,ambiguous:second-best.distance<1e-7};
}

function nearestStroke(group,paths,q,limit){
 if(!group.bounds){
  let left=Infinity,right=-Infinity,front=Infinity,back=-Infinity;
  for(const i of group.rows)for(const [x,y] of paths[i]){
   left=Math.min(left,x);right=Math.max(right,x);front=Math.min(front,y);back=Math.max(back,y);
  }
  group.bounds={left,right,front,back};
 }
 const {left,right,front,back}=group.bounds;
 if(q[0]<left-limit||q[0]>right+limit||q[1]<front-limit||q[1]>back+limit)return;
 let best=Infinity,point,segment,index;
 for(const i of group.rows){
  const row=paths[i];
  for(let k=0;k<row.length;k++){
   const a=row[k],b=row[k+1]??a,dx=b[0]-a[0],dy=b[1]-a[1],length=dx*dx+dy*dy;
   const t=length?Math.min(1,Math.max(0,((q[0]-a[0])*dx+(q[1]-a[1])*dy)/length)):0;
   const d=Math.hypot(q[0]-a[0]-t*dx,q[1]-a[1]-t*dy);
   if(d<best){best=d;index=i;segment=[a,b];point=[a[0]+dx*t,a[1]+dy*t,a[2]];}
  }
 }
 return {group,point,segment,index,distance:best};
}

// First try a direct, in-feed approach. If an island blocks the chord,
// consider a bounded set of existing cutter locations as waypoints. The
// distance ordering never substitutes for checking every rounded segment.
function connector(a,b,group,paths,clear){
 if(!clear(a,a))return null;
 if(distance(a,b)<1e-8)return [b];
 if(clear(a,b))return [a,b];
 const count=group.rows.reduce((n,i)=>n+paths[i].length,0),stride=Math.max(1,Math.ceil(count/48));
 const samples=[];
 let cursor=0;
 for(const i of group.rows){
  const row=paths[i];
  for(;cursor<row.length;cursor+=stride)samples.push(row[cursor]);
  cursor-=row.length;
 }
 samples.sort((u,v)=>distance(a,u)+distance(b,u)-distance(a,v)-distance(b,v));
 const starts=[],ends=[];
 for(const q of samples){
  const start=clear(a,q),end=clear(q,b);
  if(start&&end)return [a,q,b];
  if(start)starts.push(q);
  if(end)ends.push(q);
 }
 for(const u of starts)for(const v of ends)if(clear(u,v))return [a,u,v,b];
 return null;
}

function access(p,layer,group,role,clear){
 // An unverified preference must not suppress a later, feasible one.
 // A failed attempt has not modified a stroke, arc index or ramp yet.
 const candidates=group[role];
 for(const ref of candidates){
  if(!ref.valid)continue;
  const result=attempt(p,layer,group,role,clear,ref);
  if(result){group.binding[role]=ref;return result;}
 }
 if(candidates[0]?.mode==='required')throw Error(leadErrors.required);
 if(candidates.length)group.binding[role]=candidates[0];
 return attempt(p,layer,group,role,clear);
}

function attempt(p,layer,group,role,clear,ref){
 const incoming=role==='entry',index=incoming?group.rows[0]:group.rows.at(-1);
 const row=layer.paths[index],seam=incoming?row[0]:row.at(-1);
 const settings=p.leads;
 const shape=incoming||settings.match?settings.in:settings.out;
 const binding=ref?{[role]:ref}:{};
 const choices=[],shaped=shape.length||shape.radius||shape.vertical;
 if(ref?.valid){
  // A wall contact may be accessible tangentially even when a straight
  // extension of the approach chord would put the lead inside the wall.
  if(shaped&&ref.segment&&distance(ref.contact,seam)>.001){
   const via=ref.segment[incoming?1:0];
   if(distance(via,ref.contact)>.001)choices.push({[role]:ref.point,contact:ref.contact,via});
  }
  choices.push({[role]:ref.point,contact:ref.contact});
 }
 if(!ref)choices.push({contact:seam});
 // A seam in a corner often leaves no room for the complete lead. Try
 // an interior contact on short spokes, only for the automatic fallback.
 if(shaped&&!ref){
  const span=Math.max(.05,Math.min(p.step/2,p.diameter/4));
  for(let k=0;k<8;k++){
   const a=Math.PI*k/4;
   choices.push({contact:[seam[0]+span*Math.cos(a),seam[1]+span*Math.sin(a),seam[2]]});
  }
 }
 function verify(candidate){
  if(candidate.via&&!clear(candidate.contact,candidate.via))return false;
  const route=!shaped&&!candidate[role]?[seam]:connector(candidate.via??candidate.contact,seam,group,layer.paths,clear);
  if(!route)return false;
  if(candidate.via)route.unshift(candidate.contact);
  if(!incoming)route.reverse();
  const tangent=route.length>1?route:row;
  for(const side of shape.side==='auto'?['left','right']:[shape.side]){
   try{
    const shapePath=leadTransition(p,tangent,incoming,side,clear);
    const extra=incoming?route.slice(0,-1):route.slice(1);
    if(shapePath){
     if(incoming)extra.unshift(...shapePath.slice(0,-1));
     else extra.push(...shapePath.slice(1));
    }
    candidate.extra=extra;
    candidate.ramp=incoming&&shapePath?shapePath.length-1:0;
    return true;
   }catch(error){if(error.message!==leadErrors.unsafe)throw error;}
  }
  return false;
 }
 let choice;
 try{choice=chooseLeadAccess(binding,choices,{verify});}
 catch(error){
  if(ref?.mode==='preferred'&&error.message===leadErrors.unsafe)return null;
  throw error;
 }
 const {extra,ramp,contact}=choice;
 if(extra.length){
  if(incoming){
   layer.paths[index]=extra.concat(row);
   layer.pathArcs[index]=layer.pathArcs[index].map(arc=>({...arc,start:arc.start+extra.length,end:arc.end+extra.length}));
  }else row.push(...extra);
 }
 return {index,contact,ramp,count:extra.length,matched:!!ref&&choice[role+'Matched']};
}

// One planner per operation, never shared across projects or workers.
// No changes to pass order, residual coverage, cavity order or Z scheduling.
export function createPocketLeadPlan(p,model,planning=p){
 const markers=[],ramps=new WeakMap(),previous=new Map();
 const entries=leadPositions(p.leads.entry),exits=leadPositions(p.leads.exit);
 const references={entry:entries,exit:exits};
 const hits=new Map([...entries,...exits].map(ref=>[ref,{used:new Set(),owners:new Set(),considered:false}]));
 const edgeTolerance=.02+Math.min(.1,p.meshTolerance??.1);
 // Resolve a picked analytic edge against the original union once, before
 // disjoint windows are clipped. CAD/DXF chords may differ from the pick.
 if(planning.areaMode==='cavity'&&planning.areaCavities?.length>1){
  let source;
  for(const ref of hits.keys())if(ref.kind==='edge'||ref.kind==='vertex'){
   source??=createCavityGeometry(model,planning);
   const hit=source.query(ref.x,ref.y);
   if(Math.abs(hit.distance)<=edgeTolerance)ref.anchor=hit.nearest;
  }
 }
 let added=0,lastLayerStart=0;
 // Split a closed stroke only before fitting arcs and replaying coverage.
 // At most one seam per opening moves. The rest of the path is unchanged.
 function prepare(data){
  if(!data.paths.length||!entries.some(ref=>['edge','vertex'].includes(ref.kind)))return;
  const {paths,boundary,round,cutRadius}=data,guard=cutRadius+p.allowance+.002;
  const {groups}=pocketGroups(data),seen=new Set();
  for(const ref of entries){
   const best=locate(ref,groups,data,guard,edgeTolerance,p.step);
   if(!best||best.ambiguous||seen.has(best.group))continue;
   seen.add(best.group);
   if(!best.edge||best.index!==best.group.rows[0])continue;
   const row=paths[best.index];
   if(row.length<4||distance(row[0],row.at(-1))>1e-7)continue;
   const moved=closedLeadSeam(row,{entry:{valid:true,point:[ref.x,ref.y]}},false);
   const valid=q=>boundary.segmentClearance(moved[0],q)>=guard&&boundary.segmentClearance(round(moved[0]),round(q))>=guard;
   if(valid(moved[1])&&valid(moved.at(-2)))paths[best.index]=moved;
  }
 }
 function layer(data){
  const {paths,cutRadius,boundary,round,z,pocketId}=data;
  const {groups,...grid}=pocketGroups(data,previous.get(pocketId)),guard=cutRadius+p.allowance+.002;
  const clear=(a,b)=>boundary.segmentClearance(a,b)>=guard&&boundary.segmentClearance(round(a),round(b))>=guard;
  lastLayerStart=markers.length;
  // A shallower neighbour can be finished while the deeper one continues.
  // Track each connected component across depths. After a split the two
  // children are independent; neither inherits obligations of its sibling.
  const children=new Map();
  for(const {parent} of groups)if(parent)children.set(parent,(children.get(parent)??0)+1);
  for(const group of groups){
   group.owner=children.get(group.parent)===1?group.parent:[];
   group.owner.push(z);
  }
  if(hits.size)previous.set(pocketId,{...grid,owners:groups.map(g=>g.owner)});
  for(const role of roles)for(const ref of references[role]){
   const best=locate(ref,groups,data,guard,edgeTolerance,p.step);
   if(!best)continue;
   const point=[ref.x,ref.y],contact=best.edge?best.point:[...point,z];
   const valid=!best.ambiguous&&clear(contact,contact);
   const candidates=best.group[role];
   if(candidates.length&&ref.mode==='required')throw Error('Escolha apenas uma posição obrigatória de cada tipo por cavidade.');
   candidates.push({...ref,source:ref,point,contact,valid,segment:best.edge?best.segment:null});
   const hit=hits.get(ref);
   hit.considered=true;
   hit.owners.add(best.group.owner);
  }
  for(const group of groups){
   const start=access(p,data,group,'entry',clear),end=access(p,data,group,'exit',clear);
   if(start.ramp)ramps.set(paths[start.index],start.ramp);
   added+=start.count+end.count;
   if(added>1500000)throw Error(leadErrors.invalid);
   const pair=leadMarkerPair(group.binding,start.contact,end.contact,start.matched,end.matched);
   for(const marker of pair){
    if(marker.requested&&marker.matched){
     const hit=hits.get(group.binding[marker.role].source);
     if(hit.used.has(z))throw Error(leadErrors.required);
     hit.used.add(z);
    }
    markers.push(marker);
   }
  }
 }
 function annotate(result,leadMarkers){
  result.leadMarkers=leadMarkers;
  const ends=result.paths.map(row=>ramps.get(row)??0);
  if(ends.some(Boolean)){
   result.pathRampEnds=ends;
   result.pathSegmentFeeds=ends.map(n=>n?[null,...new Array(n).fill(p.plunge)]:null);
  }
 }
 // The wall guard replays previous layers before the entire operation
 // exists. Certify those immutable snapshots individually, including feeds.
 function history(result){
  annotate(result,markers.slice(lastLayerStart));
  certifyLeadMotion(result);
  return result;
 }
 function finish(result){
  for(const role of roles)for(const ref of references[role]){
   const {used,owners,considered}=hits.get(ref);
   // A required point must be usable throughout its own opening, even
   // when the support mask of an adjacent opening reaches greater depth.
   const missing=[...owners].some(levels=>levels.some(z=>!used.has(z)));
   if(ref.mode==='required'){
    if(!used.size||missing)throw Error(leadErrors.required);
   }else if(!considered||used.size&&missing){
    // An unused alternative in a group with another safe preference is
    // not a failure. A point outside all openings still needs a warning.
    markers.push({role,requested:[ref.x,ref.y],actual:null,matched:false});
   }
  }
  annotate(result,markers);
 }
 return {reverse:p.leads.reverse,prepare,layer,history,finish};
}
