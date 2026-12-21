import {leadErrors,leadPositions} from './options.js';
import {leadTransition} from './lead-motion.js';
import {selectedCavities,createCavityGeometry} from '../3d/cavity.js';
import {sweptStock} from '../adaptive/adaptive-2d.js';
import {adaptiveLinkSweepIsClear} from '../adaptive/adaptive-2d-links.js';
import {adaptiveDepartureClear} from './adaptive-leads.js';

const active=s=>s.length||s.radius||s.vertical;
const xy=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const equal=(a,b)=>a.every((v,k)=>Math.abs(v-b[k])<1e-8);

// A click describes a pilot centre or a destination in swept stock, never a
// forced plunge. A merged opening or two competing picks must not pick a
// different cavity just because a cutter cannot fit at the requested point.
export function spatialLeadPreferences(model,p){
 const refs={};
 for(const role of ['entry','exit'])refs[role]=leadPositions(p.leads[role]).map(({x,y})=>({point:[x,y],role}));
 const regions=[];
 const cavity=p.areaMode==='cavity'?createCavityGeometry(model,p,{checkSeed:false}):null;
 if(cavity){
  if(cavity.visitRegions)cavity.visitRegions(region=>regions.push(region));
  else regions.push(cavity);
 }
 const regionAt=point=>{
  let index=-1;
  for(const [i,region] of regions.entries())if(region.query(point[0],point[1]).distance>0){
   if(index!==-1)return -1;
   index=i;
  }
  return index;
 };
 for(const group of Object.values(refs)){
  for(const ref of group)ref.region=regionAt(ref.point);
  for(const ref of group)ref.valid=ref.region>=0&&group.filter(other=>other.region===ref.region).length===1;
 }
 function seed(components,componentAt,clearance,minimum){
  if(!refs.entry.length)return;
  for(const c of components){
   if(c.external)continue;
   const candidates=refs.entry.filter(r=>r.valid&&componentAt(...r.point)===c.id);
   if(candidates.length===1&&clearance(...candidates[0].point)>=minimum)c.leadSeed=candidates[0].point;
  }
 }
 return {refs,regionAt,seed,cavity};
}

// One depth at a time, in FINAL pocket order. Ignore inclined chords, XY
// rapids, micro-lifts and the interiors of fitted arcs. At a step-up only
// previous sweeps at this depth or deeper constitute a witness. Dilation of
// a proven flat-core sweep also covers the higher, wider cross sections of
// bull and tapered cutters. Enlarge the stock box by that same difference.
function chronologicalStock(result,{rounded,bounds,outer,core}){
 const {paths,pathMicroLifts,pathArcs,pathExactStops,pathRampEnds,adaptive3d}=result;
 const min=bounds.min.map(x=>x-(outer-core)),max=bounds.max.map(x=>x+(outer-core));
 const box={min,max};
 const size=(max[0]-min[0]+3*core)*(max[1]-min[1]+3*core)*64/(core*core);
 let stock,depth,cursor=0;
 function credit(i){
  const row=paths[i];
  if(rounded(row.at(-1))[2]>depth+1e-8)return;
  const lifted=new Set(pathMicroLifts[i].map(l=>l.start));
  const arcs=new Map(pathArcs[i].map(arc=>[arc.start,arc.end]));
  const stops=pathExactStops&&!pathRampEnds[i]?new Set(pathExactStops[i]):null;
  const blended=j=>stops&&j>0&&j<row.length-1&&!stops.has(j);
  let a=rounded(row[0]);
  for(let j=1;j<row.length;j++){
   const start=j-1,arc=arcs.get(start);
   if(arc!==undefined)j=arc;
   const b=rounded(row[j]);
   if(!lifted.has(start)&&Math.max(a[2],b[2])<=depth+1e-8&&Math.abs(a[2]-b[2])<1e-8){
    if(arc!==undefined||blended(start)||blended(j)){
     if(arc===undefined)stock.acceptInset(a,b,adaptive3d.hybrid.deviation);
     if(!blended(start))stock.accept(a,a);
     if(!blended(j))stock.accept(b,b);
    }else stock.accept(a,b);
   }
   a=b;
  }
 }
 return (before,z,a,b)=>{
  // The index is optional. On a huge sheet with a very small cutting
  // core, decline the low transition instead of allocating a giant raster.
  if(size>4000000)return false;
  if(!stock||Math.abs(depth-z)>1e-8||cursor>before){
   stock=sweptStock(core,{stockBounds:box},box);
   depth=z;cursor=0;
  }
  while(cursor<before)credit(cursor++);
  return adaptiveLinkSweepIsClear(stock,a,b,core)||adaptiveDepartureClear(stock,a,b,core)||adaptiveDepartureClear(stock,b,a,core);
 };
}

function clearanceTest(result,ctx){
 const {p}=result,{geometry,fixtureObstacles,selection,profile,core,bounds,h,pad,rounded,top}=ctx;
 const swept=chronologicalStock(result,ctx);
 // An existing vertical arrival/departure at the original endpoint is
 // unchanged. For new XY motion prove the entire rounded capsule at the
 // lowest Z of the maneuver, not a handful of samples at the tool centre.
 return (row,before)=>{
  const points=row.map(rounded);
  let z=Infinity;
  for(const q of points){
   if(!q.every(Number.isFinite)||q[2]>p.safe+.00051)return false;
   for(let k=0;k<2;k++)if(q[k]<bounds.min[k]-pad-.001||q[k]>bounds.max[k]+pad+.001)return false;
   z=Math.min(z,q[2]);
  }
  const air=z>=top-1e-8;
  const r=profile?profile.radiusAtHeight(p.top-z+.004):core;
  const needed=r+p.allowance+.004;
  if(!air&&p.top-z>p.flute+1e-8&&(p.shankDiameter??p.diameter)>2*r+1e-8)return false;
  const level=z<=p.allowance+.002?geometry.level(z):null;
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i];
   if(fixtureObstacles&&!fixtureObstacles.segmentClear(a,b,.002))return false;
   if(equal(a,b))continue;
   if(level&&level.segmentClearance(a,b)<needed)return false;
   if(ctx.preferences.cavity){
    if(ctx.preferences.cavity.segmentClearance(a,b)<needed)return false;
   }else if(selection){
    const len=xy(a,b),n=Math.max(1,Math.ceil(len/Math.min(h/2,r/4)));
    if(n>50000)return false;
    for(let j=0;j<=n;j++)if(selection(a[0]+j/n*(b[0]-a[0]),a[1]+j/n*(b[1]-a[1]))<needed+len/(2*n))return false;
   }
   if(!air&&!swept(before,z,a,b))return false;
  }
  return true;
 };
}

function groupsOf(result,preferences){
 const {paths,pathContinuations,pathMicroLifts,pathRampEnds,p}=result;
 const groups=[];
 for(let i=0;i<paths.length;i++){
  const transfer=p.tool==='flat'&&pathMicroLifts[i].some(l=>l.start===-1);
  if(!i||!pathContinuations[i]&&!transfer)groups.push({start:i});
  groups.at(-1).end=i;
 }
 // Bind a preference once per cavity, to its actual pilot and final exit.
 // Do not repeatedly send the tool back to one point on every step-up.
 for(const role of ['entry','exit']){
  const refs=preferences.refs[role].filter(r=>r.valid);
  if(!refs.length)continue;
  for(const group of groups){
   if(role==='entry'&&!pathRampEnds[group.start])continue;
   const point=role==='entry'?paths[group.start][0]:paths[group.end].at(-1);
   const index=preferences.regionAt(point),ref=refs.find(r=>r.region===index);
   if(!ref||role==='entry'&&ref.group)continue;
   ref.group=group;
  }
  for(const ref of refs)if(ref.group)ref.group[role]=ref;
 }
 return groups;
}

function transitions(result,ctx){
 const {p,paths}=result,{rounded,core}=ctx;
 const clear=clearanceTest(result,ctx);
 const slope=Math.tan(p.adaptiveRampAngle*Math.PI/180);
 const gap=Math.min(.5,(p.safe-p.top)/2);
 function maneuver(index,entering,preferred){
  const cut=paths[index],contact=entering?cut[0]:cut.at(-1),tip=rounded(contact);
  const before=entering?index:index+1;
  const s=entering||p.leads.match?p.leads.in:p.leads.out;
  const sides=s.side==='auto'?['right','left']:[s.side];
  const shape=active(s);
  if(!shape&&!preferred)return {};
  function tryBase(base,raised=false){
   for(const side of sides){
    let transition;
    try{
     transition=leadTransition(p,base,entering,side,()=>true);
    }catch(error){
     if(error.message!==leadErrors.unsafe)throw error;
     continue;
    }
    if(!transition)continue;
    const row=transition.map(rounded).filter((q,i,points)=>!i||!equal(q,points[i-1]));
    if(row.length<2)continue;
    if(entering&&!raised&&result.pathRampEnds[index]){
     let rise=0;
     for(let i=row.length-2;i>=0;i--){
      if(Math.abs(row[i][2]-tip[2])<1e-8)rise=Math.min(.2,rise+Math.floor(xy(row[i],row[i+1])*slope*1000)/1000);
      row[i][2]+=rise;
     }
    }
    if(!clear(row,before))continue;
    return row;
   }
   return null;
  }
  // The exit click is a destination, never permission to cut a shortcut.
  // Carry a short tangent into the withdrawal only after proving the link.
  if(preferred){
   const q=rounded([...preferred.point,tip[2]]);
   if(equal(q,tip))preferred.matched=true;
   else if(clear([tip,q],before)){
    const tail=shape?tryBase([tip,q]):[q];
    if(tail)return {row:[contact,...tail],actual:q,matched:true};
   }
  }
  if(!shape)return {matched:!!preferred?.matched};
  const reference=cut.find(q=>xy(q,contact)>.00001);
  const tangent=reference?cut:entering?[tip,[tip[0]+1,tip[1],tip[2]]]:[[tip[0]-1,tip[1],tip[2]],tip];
  let row=tryBase(tangent);
  if(row){
   row[entering?row.length-1:0]=contact;
   return {row,matched:!!preferred?.matched};
  }
  if(!entering){
   const span=Math.min(core/2,p.adaptiveLoad/2);
   for(let i=0;i<16;i++){
    const angle=i*Math.PI/8;
    const q=rounded([tip[0]+span*Math.cos(angle),tip[1]+span*Math.sin(angle),tip[2]]);
    if(equal(tip,q)||!clear([tip,q],before))continue;
    row=tryBase([tip,q]);
    if(row)return {row:[contact,...row],matched:!!preferred?.matched};
   }
  }
  // No verified free tangent at depth. Preserve the original vertical
  // column and perform the requested shape above the stock. The UI reports
  // these elevated maneuvers separately. Never shorten a user dimension.
  const z=Math.max(tip[2],p.top+gap);
  if(z<=tip[2]+.0005)throw Error(leadErrors.unsafe);
  const ref=entering?tangent.find(q=>xy(q,contact)>.00001):tangent.findLast(q=>xy(q,contact)>.00001);
  const lifted=[tip[0],tip[1],z],other=[ref[0],ref[1],z];
  row=tryBase(entering?[lifted,other]:[other,lifted],true);
  // A wall can block the extension of the cutting tangent even after
  // retracting. The vertical column has no prescribed XY direction.
  // At clearance, point the tangent into the selected opening instead.
  for(let i=0;i<16&&!row;i++){
   const angle=i*Math.PI/8;
   const toward=[tip[0]+Math.cos(angle),tip[1]+Math.sin(angle),z];
   row=tryBase(entering?[lifted,toward]:[toward,lifted],true);
  }
  if(!row||ctx.fixtureObstacles&&!ctx.fixtureObstacles.segmentClear(tip,lifted,.002))throw Error(leadErrors.unsafe);
  if(entering)row.push(contact);else row.unshift(contact);
  return {row,raised:true,matched:!!preferred?.matched};
 }
 return maneuver;
}

export function addSpatialLeads(result,ctx){
 const {p,paths,adaptive3d:stats}=result,{preferences}=ctx;
 // A higher XY transition cannot make a wide shank fit the original
 // column. Verify actual cutting levels, including short final layers.
 if(p.shankDiameter>p.diameter&&stats.levels.some(l=>l.pathCount&&p.top-l.z>p.flute+1e-8))
  throw Error('A profundidade exige mais comprimento de corte para este perfil de fresa.');
 const groups=groupsOf(result,preferences),maneuver=transitions(result,ctx);
 const fields=['paths','pathFeeds','pathSegmentFeeds','pathContinuations','pathEntryHeights','pathRetractHeights','pathRampEnds','pathArcs','pathMicroLifts'];
 if(result.pathExactStops)fields.push('pathExactStops');
 const out=Object.fromEntries(fields.map(k=>[k,[]]));
 const indices=new Uint32Array(paths.length),offset=new Uint32Array(paths.length+1);
 const report={rows:[],raised:0,groups:groups.length,approaches:0,withdrawals:0};
 const markers=[];
 let added=0;
 function append({row,raised},entering){
  if(!row)return;
  if((added+=row.length)>2000000)throw Error(leadErrors.invalid);
  report.rows.push(out.paths.length);
  if(raised)report.raised++;
  report[entering?'approaches':'withdrawals']++;
  const feed=entering?p.plunge:p.feed;
  out.paths.push(row);
  out.pathFeeds.push(feed);
  out.pathSegmentFeeds.push(new Array(row.length).fill(feed));
  out.pathContinuations.push(!entering);
  out.pathEntryHeights.push(entering?Math.min(p.safe,Math.max(p.top,p.allowance,row[0][2])+.5):p.safe);
  out.pathRetractHeights.push(p.safe);
  out.pathRampEnds.push(entering?row.length-1:0);
  out.pathArcs.push([]);
  out.pathMicroLifts.push([]);
  if(out.pathExactStops){
   const stops=entering?[]:Array.from({length:row.length-2},(_,i)=>i+1);
   out.pathExactStops.push(stops);
   stats.hybrid.exact+=stops.length;
  }
 }
 let previousExit=false;
 for(const {start,end,entry,exit} of groups){
  const incoming=maneuver(start,true),outgoing=maneuver(end,false,exit);
  const initial=paths[start][0],last=paths[end].at(-1);
  const center=entry?[initial[0]-p.adaptiveHelixDiameter/2,initial[1],initial[2]]:initial;
  markers.push({role:'entry',requested:entry?.point??null,actual:center.slice(),matched:!entry||xy(entry.point,center)<.002},
   {role:'exit',requested:exit?.point??null,actual:(outgoing.actual??last).slice(),matched:!exit||!!outgoing.matched});
  for(let i=start;i<=end;i++){
   offset[i]=out.paths.length;
   if(i===start)append(incoming,true);
   const j=indices[i]=out.paths.length;
   for(const k of fields)out[k].push(result[k][i]);
   if(i===start){
    if(incoming.row)out.pathContinuations[j]=true;
    else if(previousExit)out.pathRetractHeights[j]=p.safe;
   }
  }
  append(outgoing,false);
  previousExit=!!outgoing.row;
 }
 for(const ref of [...preferences.refs.entry,...preferences.refs.exit])if(!ref.group)
  markers.push({role:ref.role,requested:ref.point,actual:(ref.role==='entry'?paths[0][0]:paths.at(-1).at(-1)).slice(),matched:false});
 offset[paths.length]=out.paths.length;
 for(const level of stats.levels){
  level.pathStart=offset[level.pathStart];level.pathEnd=offset[level.pathEnd];
  level.pathCount=level.pathEnd-level.pathStart;
 }
 for(const pair of result.hybridLinks??[])pair[0]=indices[pair[0]];
 if(added){
  stats.links.localRetracts=stats.links.fullRetracts=stats.links.savedVerticalDistance=0;
  for(let i=1;i<out.paths.length;i++){
   if(out.pathContinuations[i]||out.pathMicroLifts[i].some(l=>l.start===-1))continue;
   const dz=p.safe-out.pathRetractHeights[i];
   if(dz>.001){stats.links.localRetracts++;stats.links.savedVerticalDistance+=2*dz;}
   else stats.links.fullRetracts++;
  }
 }
 Object.assign(result,out,{leadMarkers:markers,spatialLeads:report});
}
