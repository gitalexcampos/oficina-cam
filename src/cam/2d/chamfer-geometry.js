import {dxfTracePaths} from '../../importers/dxf.js';
import {createSelectionGeometry} from '../../geometry/selection-geometry.js';
import {createCavityGeometry,createClosedContourGeometry,selectedCavities} from '../3d/cavity.js';
import {closedProfileSeed,resolveProfileGeometry,selectedCADProfiles} from './profile-2d.js';
import {drawingContourLines} from './profile-lines.js';
import {chainSelectedEdges} from './edge-chains.js';
import {leadFingerprint} from '../leads/options.js';

const ambiguous='Não foi possível identificar o lado livre da aresta. Escolha o lado de corte da aresta destacada.';
const invalid='Selecione arestas válidas para o Chanfro 2D.';
const rimError='Não foi possível confirmar a borda horizontal na altura superior. Confira a altura ou selecione outra aresta.';
const collision='Sem folga para chanfrar. Confira o lado, a ponta da fresa, o fundo e as bordas vizinhas.';
const staleLine='A linha selecionada mudou ou não está disponível. Selecione novamente no modelo.';
const sideError='Confira o lado de corte de cada aresta selecionada.';
const duplicate='Selecione arestas distintas, sem segmentos repetidos.';
const heightError='Escolha arestas horizontais válidas no mesmo nível do limite superior.';
const issue=(message,ids)=>Object.assign(Error(message),{chamferIds:[...new Set(ids.filter(id=>typeof id==='string'))]});
const pointOK=(q,size)=>Array.isArray(q)&&q.length===size&&q.every(Number.isFinite);
const xyDistance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const cadTolerance=.0511; // STEP import 0.05 mm + profile chord tolerance 0.001 mm.
// A verified planar boundary is valid only for this selection, mesh and height.
const rimQueries=new WeakMap();

export function chamferCADId(profile){
 return 'cad-'+JSON.stringify([profile.matchKey,profile.z,profile.circle?.radius]);
}

// A changed component order, seam or traversal must not move a side override
// to another rim. Use the same non-security geometry fingerprint as leads.
export function chamferRimId(points,z){
 const n=points.length-Number(xyDistance(points[0],points.at(-1))===0);
 const less=(a,b)=>a[0]<b[0]||a[0]===b[0]&&a[1]<b[1];
 let start=0;
 for(let i=1;i<n;i++)if(less(points[i],points[start]))start=i;
 const step=less(points[(start+1)%n],points[(start+n-1)%n])?1:-1;
 return 'rim-'+leadFingerprint([z,Array.from({length:n},(_,i)=>points[(start+n+i*step)%n])]);
}

// Index the high-resolution skin once, then test local segments only. The
// callback receives the exact candidate data, never the projected bounding box.
function spatialQuery(items){
 function build(list){
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
  for(const item of list)for(const [x,y] of item){
   x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);
  }
  if(list.length<=12)return {x0,y0,x1,y1,list};
  const k=x1-x0>=y1-y0?0:1,mid=list.length>>1;
  list.sort((a,b)=>a[0][k]-b[0][k]);
  return {x0,y0,x1,y1,left:build(list.slice(0,mid)),right:build(list.slice(mid))};
 }
 const tree=build(items.slice());
 let budget=25000000;
 return (a,b,pad,visit)=>{
  const minX=Math.min(a[0],b[0])-pad,minY=Math.min(a[1],b[1])-pad,maxX=Math.max(a[0],b[0])+pad,maxY=Math.max(a[1],b[1])+pad;
  const stack=[tree];
  while(stack.length){
   const node=stack.pop();
   if(node.x0>maxX||node.x1<minX||node.y0>maxY||node.y1<minY)continue;
   if(node.list){
    if((budget-=node.list.length)<0)throw Error('Consultas da seleção excedem o limite. Aumente a tolerância ou reduza a região.');
    for(const item of node.list)visit(item);
   }else stack.push(node.left,node.right);
  }
 };
}

function drawingEdges(model,p){
 const ids=p.dxfProfileIds,chosen=new Set(Array.isArray(ids)?ids:[]);
 if(!model.dxf||!chosen.size||chosen.size!==ids.length)throw issue('Selecione um ou mais traços DXF distintos.',[...chosen].map(id=>'dxf-'+id));
 const {byId}=dxfTracePaths(model.dxf);
 return ids.map(id=>{
  const path=byId.get(id);
  if(!path||chosen.has(path.parentId)||path.kind==='branched'||path.chains.length!==1)
   throw issue('Selecione traços abertos ou fechados sem ramificações.',['dxf-'+id,...(path&&chosen.has(path.parentId)?['dxf-'+path.parentId]:[])]);
  const circle=path.circle??path.drillCircle;
  const segment=path.parentId!==undefined?model.dxf.segments[Number(id.slice(1))]:null;
  return {id:'dxf-'+id,points:path.chains[0].map(q=>q.slice()),closed:path.kind==='closed',...(circle?{circle}:{}),
   ...(segment?.c?{arc:{center:segment.c,radius:segment.r,sweep:segment.s}}:{})};
 });
}

function modelLines(model,p,job){
 const lines=p.profileLines;
 if(!Array.isArray(lines)||!lines.length||lines.length>2000)throw Error(invalid);
 // The main thread recovers each line from the oriented source. Check identity
 // and both endpoints here too. Never substitute a nearby mesh edge for STEP.
 const source=model.dxf?drawingContourLines(model.dxf):job?.profileLineSources;
 const lookup=new Map(),seen=new Set();
 if(!Array.isArray(source))throw issue(staleLine,lines.map(line=>line?.id));
 for(const line of source){
  if(!line||lookup.has(line.id))throw issue(staleLine,[line?.id]);
  lookup.set(line.id,line);
 }
 return lines.map(line=>{
  const current=lookup.get(line?.id);
  if(!current||typeof line?.id!=='string'||seen.has(line.id)||p.areaMode==='cad-profile'&&!/^step-\d+$/.test(line.id)||
     !['a','b'].every(k=>pointOK(line[k],3)&&pointOK(current[k],3)&&line[k].every((v,i)=>v===current[k][i]))||
     Math.abs(line.a[2]-line.b[2])>1e-7||xyDistance(line.a,line.b)<.001)throw issue(staleLine,[line?.id]);
  seen.add(line.id);
  if(!!current.arc!==!!line.arc||!current.arc&&line.points!==undefined||current.arc&&(
     !Number.isFinite(current.arc.radius)||current.arc.radius<=0||!Number.isFinite(current.arc.sweep)||
     !current.arc.sweep||Math.abs(current.arc.sweep)>=2*Math.PI||
     current.arc.radius!==line.arc.radius||current.arc.sweep!==line.arc.sweep||
     !pointOK(line.arc.center,2)||!pointOK(current.arc.center,2)||xyDistance(line.arc.center,current.arc.center)>1e-7||
     !Array.isArray(current.points)||current.points.length<3||
     current.points.some(q=>!pointOK(q,3)||Math.abs(q[2]-line.a[2])>1e-7)||
     ![current.points[0],current.points.at(-1)].every((q,i)=>xyDistance(q,i?line.b:line.a)<1e-7)||
     line.points!==undefined&&(!Array.isArray(line.points)||line.points.length!==current.points.length||
      current.points.some((q,i)=>!pointOK(line.points[i],3)||q.some((v,k)=>v!==line.points[i][k])))))throw issue(staleLine,[line.id]);
  // Always take the sampled curve from the freshly resolved source, never
  // replace an arc by a chord joining the two saved endpoints.
  const points=(current.arc?current.points:[current.a,current.b]).map(q=>q.slice(0,2));
  return {id:line.id,points,closed:false,...(current.arc?{arc:current.arc}:{}),...(model.dxf?{}:{z:line.a[2]})};
 });
}

// The silhouette of an overhang or of a rounded cap is not a sharp top edge.
// Prove complete interval coverage by the exposed edges of horizontal faces.
// Using the union excludes triangulation seams, even on a partial selection.
function resolveMeshRims(model,p,top,edges,report){
 if(model.dxf)throw Error(rimError);
 if(!model.triangles?.length)throw Error(rimError);
 const cad=p.areaMode==='cad-profile'||p.areaMode==='model-lines'&&edges.some(e=>e.id?.startsWith('step-')),areaFaces=[],sideEdges=[];
 for(const [i,t] of model.triangles.entries()){
  const level=[0,3,6].filter(k=>Math.abs(t[k+2]-top)<.0001);
  if(level.length===3)areaFaces.push(i);
  // CAD can have a rim between two non-horizontal faces. Verify its plane
  // against the tessellation without deriving the cutting path from it.
  else if(cad&&level.length===2)sideEdges.push(level.map(k=>[t[k],t[k+1]]));
 }
 if(!areaFaces.length&&!sideEdges.length)throw Error(rimError);
 if(p.areaMode==='faces'){
  const flat=new Set(areaFaces);
  if(!p.areaFaces?.every(i=>flat.has(i)))throw Error(rimError);
 }
 const flat=areaFaces.length?createSelectionGeometry(model,{areaMode:'faces',areaFaces}).boundarySegments:[];
 // The planar union exposes boundaries oriented with material on the left.
 // Edges of other facets have no reliable orientation in XY.
 const planar=spatialQuery(flat);
 const all=sideEdges.length&&edges.some(edge=>!p.chamferAutoSide||edge.side)?spatialQuery(flat.concat(sideEdges)):planar;
 const eps=cad?cadTolerance:.0001;
 for(const edge of edges){
  // Only an error recorded by this preview may skip a rim. Never trust inherited flags.
  if(Object.hasOwn(edge,'error')&&edge.error)continue;
  try{resolveRimSide(edge);}catch(error){report(error,[edge.id]);}
 }
 return planar;
 function resolveRimSide(edge){
  const automatic=p.chamferAutoSide&&!edge.side,visit=automatic?planar:all;
  const {points}=edge;
  let sign=0;
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],d=xyDistance(a,b);
   if(d<1e-8)continue;
   const dx=(b[0]-a[0])/d,dy=(b[1]-a[1])/d,intervals=[];
   const along=q=>(q[0]-a[0])*dx+(q[1]-a[1])*dy;
   const normal=q=>(q[0]-a[0])*dy-(q[1]-a[1])*dx;
   visit(a,b,eps,([u,v])=>{
    // Clip to the strip about AB before projection. A CAD arc is sampled
    // more finely than the display mesh, so one mesh chord may cover many
    // consecutive CAD chords while its distant ends leave the strip.
    const start=normal(u),delta=normal(v)-start;
    let lo=0,hi=1;
    if(Math.abs(delta)<1e-14){
     if(Math.abs(start)>eps)return;
    }else{
     const l=(-eps-start)/delta,h=(eps-start)/delta;
     lo=Math.max(0,Math.min(l,h));hi=Math.min(1,Math.max(l,h));
     if(lo>hi)return;
    }
    const s=along(u),span=along(v)-s;
    const [first,last]=span>0?[s+lo*span,s+hi*span]:[s+hi*span,s+lo*span];
    if(automatic){
     // Require support along the segment. A crossing, shared endpoint or
     // nearby perpendicular wall cannot decide the side at a corner.
     if(Math.abs(span)<.9*xyDistance(u,v)||Math.min(d,last)-Math.max(0,first)<=1e-9)return;
     if(sign&&sign!==Math.sign(span))throw Error(ambiguous);
     sign=Math.sign(span);
    }
    intervals.push([first,last]);
   });
   let covered=0;
   for(const [lo,hi] of intervals.sort((u,v)=>u[0]-v[0])){
    if(lo>covered+eps)break;
    covered=Math.max(covered,hi);
   }
   if(covered<=0||covered<d-eps)throw Error(automatic?ambiguous:rimError);
  }
  if(automatic){
   if(!sign)throw Error(ambiguous);
   edge.side=contourSide(edge,sign<0);
  }
 }
}

// "Left" is relative to the oriented source chain, before the milling
// direction is applied. Closed profiles use winding-independent sides.
function contourSide(edge,left){
 if(!edge.closed)return left?'left':'right';
 let area=0;
 const row=edge.points;
 for(let i=1;i<row.length;i++)area+=(row[i-1][0]-row[0][0])*(row[i][1]-row[0][1])-(row[i-1][1]-row[0][1])*(row[i][0]-row[0][0]);
 if(Math.abs(area)<1e-8)throw Error(invalid);
 return left===(area>0)?'inside':'outside';
}

// Preserve the raw picks for UI arrows. A manual side controls only its own
// source direction. The chain kernel reconciles it with every other member.
function prepareChains(model,p,top,raw,preview){
 if(!Array.isArray(raw)||!raw.length)throw Error(invalid);
 const items=raw.map(({side,error,...edge})=>edge),byId=new Map(),chosen=new Set();
 let failure,planar;
 function report(error,ids){
  const affected=error.chamferIds??ids??items.map(e=>e.id);
  error.chamferIds=affected;
  if(!preview)throw error;
  failure??=error;
  for(const id of affected){
   const edge=byId.get(id);
   if(edge)edge.error??=error;
  }
 }
 for(const edge of items){
  if(typeof edge.id!=='string'||byId.has(edge.id))throw issue(duplicate,[edge.id]);
  byId.set(edge.id,edge);
  if(edge.z!==undefined&&(!Number.isFinite(edge.z)||Math.abs(edge.z-top)>.001001))report(Error(heightError),[edge.id]);
 }
 const sides=p.chamferSides===undefined?[]:p.chamferSides;
 if(!Array.isArray(sides)||sides.length>40000)throw issue(sideError,[]);
 for(const pick of sides){
  const edge=byId.get(pick?.id);
  if(!edge||chosen.has(pick.id)||Object.keys(pick).some(k=>k!=='id'&&k!=='side')||
     !(edge.closed?['inside','outside']:['left','right']).includes(pick.side)){
   report(issue(sideError,[pick?.id]));continue;
  }
  chosen.add(pick.id);
  edge.side=pick.side;
 }
 if(p.areaMode==='cad-profile'&&p.profileLines?.length)checkMixedPicks(items,report);
 if(model.dxf){
  const missing=items.filter(e=>!e.side).map(e=>e.id);
  if(p.chamferAutoSide&&missing.length)report(Error(ambiguous),missing);
 }else if(p.areaMode!=='model-lines'||p.chamferAutoSide||chosen.size||items.some(e=>e.id.startsWith('step-'))){
  try{planar=resolveMeshRims(model,p,top,items,report);}catch(error){report(error);}
 }
 let edges=items,defaults;
 if(p.chamferAutoChain){
  try{
   // The global left/right setting refers to traversal of the whole chain.
   // Freeze that default on untouched members before applying any overrides.
   if(!p.chamferAutoSide&&chosen.size)defaults=chainSelectedEdges(raw);
   for(const chain of defaults??[]){
    if(chain.members.length<2||!chain.members.some(m=>chosen.has(m.id)))continue;
    for(const {id,reversed} of chain.members)if(!chosen.has(id)){
     if(!['left','right'].includes(p.profileLineSide))throw issue(sideError,[id]);
     byId.get(id).side=(p.profileLineSide==='left')!==reversed?'left':'right';
    }
   }
   edges=chainSelectedEdges(items);
  }catch(error){
   report(error);
   if(defaults)edges=defaults; // Keep the original references for other preview arrows.
  }
 }
 for(const edge of edges){
  if(planar&&!edge.circle&&(edge.id.startsWith('step-')||edge.id.startsWith('cad-')))
   rimQueries.set(edge,{triangles:model.triangles,top,planar});
  // A loop assembled from open picks inherits the global line side only if
  // no individual choice was made. Never replace a resolved or explicit side.
  if(!p.chamferAutoSide&&!edge.side&&edge.closed&&edge.members?.length>1){
   const ids=edge.members.map(m=>m.id);
   if(!['left','right'].includes(p.profileLineSide))report(Error(invalid),ids);
   else try{edge.side=contourSide(edge,p.profileLineSide==='left');}catch(error){report(error,ids);}
  }
 }
 if(!preview)return {edges};
 const picks=items.map(edge=>({...edge})),display=new Map(picks.map(e=>[e.id,e]));
 if(!p.chamferAutoSide)for(const edge of edges){
  const side=edge.side??(edge.closed?p.silhouetteSide:p.profileLineSide);
  if(!edge.members?.length){display.get(edge.id).side??=side;continue;}
  const left=edge.closed?contourSide(edge,true)===side:side==='left';
  for(const {id,reversed} of edge.members){
   const pick=display.get(id);
   pick.side??=pick.closed?side:left!==reversed?'left':'right';
  }
 }
 return {edges,picks,failure};
}

// A preview is valid only for the same model, selection and settings. This
// cache is never used by the normal three-argument CAM or worker entry point.
const previews=new WeakMap();
const previewKey=(p,top)=>JSON.stringify([top,p.areaMode,p.areaFaces,p.chamferAutoSide,p.chamferAutoChain,p.profileLineSide,p.silhouetteSide,{sides:p.chamferSides}]);

export function chamferResolvedSelections(model,p,context={},raw=chamferSelections(model,p,context)){
 const top=context.limits?.top??p.top??0;
 const {edges,picks,failure}=prepareChains(model,p,top,raw,true);
 previews.set(picks,{model,raw,key:previewKey(p,top),edges,failure});
 return picks;
}

export function chamferEdges(model,p,context={},raw=chamferSelections(model,p,context),resolved){
 const top=context.limits?.top??p.top??0,cached=previews.get(resolved);
 if(cached&&cached.model===model&&cached.raw===raw&&cached.key===previewKey(p,top)){
  if(cached.failure)throw cached.failure;
  return cached.edges;
 }
 return prepareChains(model,p,top,raw,false).edges;
}

// Sectioning just below a lip also cuts the diagonal of each wall triangle.
// These redundant points can sit microns from a corner and make a perfectly
// valid inward offset fold back. Remove only straight-through subdivisions.
function meshRim(points){
 const loop=points.slice(0,-1);
 const rim=loop.filter((q,i)=>{
  const a=loop[(i+loop.length-1)%loop.length],b=loop[(i+1)%loop.length];
  const dx=q[0]-a[0],dy=q[1]-a[1],ux=b[0]-q[0],uy=b[1]-q[1];
  return dx*ux+dy*uy<=0||Math.abs(dx*uy-dy*ux)>1e-9*Math.hypot(dx,dy)*Math.hypot(ux,uy);
 });
 if(rim.length<3)throw Error(rimError);
 return [...rim,rim[0].slice()];
}

// Model/setup XY, not G54. Z of a drawing is deliberately unspecified:
// its top is defined by the user. A CAD rim keeps its original plane.
export function chamferSelections(model,p,context={}){
 const mode=p.areaMode,top=context.limits?.top??p.top??0;
 if(mode==='dxf-profile')return drawingEdges(model,p);
 if(mode==='model-lines')return modelLines(model,p,context.job??context);
 if(model.dxf||!['cad-profile','silhouette','faces','cavity'].includes(mode))throw Error(invalid);
 let keys;
 if(mode==='cad-profile'){
  const profiles=selectedCADProfiles(p);
  if(!Array.isArray(profiles)||!profiles.length||profiles.length>2000)throw Error(invalid);
  for(const profile of profiles){
   if(!profile?.matchKey||!Number.isFinite(profile.z)||!Array.isArray(profile.points)||profile.points.length<3||
      profile.circle&&(!pointOK(profile.circle.center,2)||!Number.isFinite(profile.circle.radius)||profile.circle.radius<=0)||
      profile.points.some(q=>!pointOK(q,2)||q.some((v,i)=>v<-.06||v>model.size[i]+.06)||
       profile.circle&&Math.abs(xyDistance(q,profile.circle.center)-profile.circle.radius)>.001))
    throw issue(invalid,profile?.matchKey?[chamferCADId(profile)]:[]);
  }
  keys=profiles.map(chamferCADId);
  if(new Set(keys).size!==keys.length)throw issue(duplicate,keys.filter((id,i)=>keys.indexOf(id)!==i));
 }
 if(mode==='cavity'){
  const cavities=selectedCavities(p);
  if(cavities.some(c=>c?.clippedToModelBounds||Math.abs(c?.planeZ-top)>.001))throw Error(rimError);
  createCavityGeometry(model,p);
 }
 // Chamfer dimensions are the sole compensation. Stale values from a
 // previous 2D Contour operation must not offset the chosen reference.
 const {profiles}=resolveProfileGeometry(model,{...p,profileOffsetEnabled:false});
 const edges=profiles.map(({original,circle,z=top},index)=>{
  const points=mode==='cad-profile'?original:meshRim(original);
  return {id:keys?.[index]??chamferRimId(points,z),points,closed:true,...(circle?{circle}:{}),z};
 });
 if(!edges.length)throw Error(invalid);
 if(!model.triangles?.length)throw Error(rimError);
 if(mode==='cad-profile'&&p.profileLines!==undefined){
  if(!Array.isArray(p.profileLines)||edges.length+p.profileLines.length>2000)throw Error(invalid);
  if(p.profileLines.length)edges.push(...modelLines(model,p,context.job??context));
 }
 return edges;
}

// An original STEP wire and its separately picked edge cannot both be
// machined. Check shared STEP vertices even when arc sampling differs.
function checkMixedPicks(items,report){
 const vertices=new Map(),circles=new Map();
 for(const edge of items)if(edge.closed){
  for(const q of edge.points)vertices.set(String(q),edge.id);
  if(edge.circle)circles.set(edge.circle.center+'|'+edge.circle.radius,edge.id);
 }
 for(const line of items)if(!line.closed){
  const id=vertices.get(String(line.points[0]))??vertices.get(String(line.points.at(-1)))??
   (line.arc&&circles.get(line.arc.center+'|'+line.arc.radius));
  if(id)report(Error(duplicate),[id,line.id]);
 }
}

// Intersect the surface with the cutter's axial interval. A face that reaches
// below the tip may still contain material beside the cone.
function clipZ(poly,z,above){
 const output=[];
 let a=poly.at(-1);
 for(const b of poly){
  if((a[2]<z)!==(b[2]<z)){
   const t=(z-a[2])/(b[2]-a[2]);
   output.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,z]);
  }
  if(above?b[2]>=z:b[2]<=z)output.push(b);
  a=b;
 }
 return output;
}

// The cone grows linearly with Z. A clipped triangle expanded by its local
// radius is exactly the convex hull of its vertex disks. A separating axis
// proves clearance for the entire move, including sloping and vertical faces.
// Failing to find a separating axis is always a rejection.
function separated(a,b,poly,radii){
 function axis(x,y){
  const length=Math.hypot(x,y);
  if(length<1e-12)return false;
  const bound=Math.max(a[0]*x+a[1]*y,b[0]*x+b[1]*y);
  return poly.every(([u,v],i)=>u*x+v*y-bound>=radii[i]*length);
 }
 const dx=b[0]-a[0],dy=b[1]-a[1];
 if(axis(-dy,dx)||axis(dy,-dx))return true;
 for(let i=0;i<poly.length;i++){
  const q=poly[i],j=i?i-1:poly.length-1,h=poly[j];
  if(axis(q[0]-a[0],q[1]-a[1])||axis(q[0]-b[0],q[1]-b[1]))return true;
  const u=q[0]-h[0],v=q[1]-h[1],dr=radii[i]-radii[j],l2=u*u+v*v;
  if(l2<=dr*dr)continue;
  const k=Math.sqrt(l2-dr*dr);
  if(axis(dr*u-v*k,dr*v+u*k)||axis(dr*u+v*k,dr*v-u*k))return true;
 }
 return false;
}

// At an open STEP pick the cone also touches the tangent continuation of
// the rim. Use its exposed mesh spans only to classify local material. They
// never enter the toolpath or change the clearance required at the tip.
function tangentSupport(edge,sign,radius){
 const points=edge.points,visit=rimQueries.get(edge)?.planar;
 if(!visit)return points;
 function extend(a,b,direction){
  const extra=[],dx=b[0]-a[0],dy=b[1]-a[1];
  let length=0;
  while(length<radius){
   let next,count=0;
   visit(b,b,1e-7,segment=>{
    const [u,v]=sign===direction?segment:[segment[1],segment[0]];
    if(xyDistance(b,u)>1e-7)return;
    count++;
    if((v[0]-u[0])*dx+(v[1]-u[1])*dy>.97*xyDistance(u,v)*Math.hypot(dx,dy))next=v;
   });
   if(count!==1||!next||xyDistance(b,next)<.001)break;
   length+=xyDistance(b,next);
   extra.push(next);b=next;
  }
  return extra;
 }
 return [...extend(points[1],points[0],-1).reverse(),...points,...extend(points.at(-2),points.at(-1),1)];
}

function materialSide(edge,p,radius){
 if(!edge.closed){
  const sign=(edge.side??p.profileLineSide)==='left'?-1:1;
  const points=tangentSupport(edge,sign,radius);
  if(points.length===2){
   const [a,b]=points;
   return q=>sign*((b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0]))/xyDistance(a,b);
  }
  // For a bent, open chain the first edge's half-plane is not the
  // material side of the remaining segments. Use the nearest local span.
  const cache=new WeakMap();
  let budget=20000000;
  return q=>{
   if(cache.has(q))return cache.get(q);
   if((budget-=points.length)<0)throw Error('Consultas da seleção excedem o limite. Aumente a tolerância ou reduza a região.');
   let closest=Infinity,signed=0;
   for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],x=q[0]-a[0],y=q[1]-a[1],dx=b[0]-a[0],dy=b[1]-a[1];
    const len2=dx*dx+dy*dy,t=Math.max(0,Math.min(1,(x*dx+y*dy)/len2));
    const dist=(x-t*dx)**2+(y-t*dy)**2;
    if(dist>closest+1e-12)continue;
    const value=sign*(dx*y-dy*x)/Math.sqrt(len2);
    signed=dist<closest-1e-12?value:Math.min(signed,value);
    closest=Math.min(closest,dist);
   }
   cache.set(q,signed);
   return signed;
  };
 }
 const inside=(edge.side??p.silhouetteSide)==='inside';
 if(edge.circle)return q=>(inside?1:-1)*(xyDistance(edge.circle.center,q)-edge.circle.radius);
 // The seed finder assumes CCW. Leave the selected direction intact for offsets.
 const loop=contourSide(edge,true)==='inside'?edge.points:edge.points.slice().reverse();
 const contour=createClosedContourGeometry(loop.slice(0,-1),closedProfileSeed(loop),inside);
 return q=>contour.query(q[0],q[1]).distance;
}

// OCCT tessellates circular holes with inscribed chords. Only the selected
// CAD circle can override those chords, and only where its own vertices and
// the complete facet agree with the nominal wall within the import tolerance.
// This correction never widens the clearance for islands, floors or STL.
function onOriginalCADRim(a,b,poly,source,edge,p,d,top){
 if(!edge.circle||p.areaMode!=='cad-profile'||(edge.side??p.silhouetteSide)!=='inside')return false;
 const {center,radius}=edge.circle,axis=radius-d.offset;
 if(axis<=0||Math.max(xyDistance(a,center),xyDistance(b,center))>axis+.001)return false;
 const existing=p.chamferMode==='existing';
 const boundary=q=>existing?radius+(q[2]-top)*d.slope:radius;
 const gaps=source.map(q=>xyDistance(q,center)-boundary(q));
 if(gaps.some(v=>v<-.001)||gaps.filter(v=>Math.abs(v)<=.001).length<2)return false;
 return separated(center,center,poly,poly.map(q=>Math.max(.001,boundary(q)-.05)));
}

// The STEP wire samples an inside corner more finely than the display mesh.
// A mesh chord may project into the opening, but only the selected CAD spans
// between its two actual endpoints can replace it for the clearance check.
function cadCornerCheck(edge,p,top,d){
 const {points,closed}=edge,side=edge.side??(closed?p.silhouetteSide:p.profileLineSide);
 const left=closed?contourSide(edge,true)===side:side==='left';
 const visit=rimQueries.get(edge).planar;
 const spans=spatialQuery(points.slice(1).map((b,i)=>left?[b,points[i]]:[points[i],b]));
 const cache=new WeakMap();
 function match(u,v,w){
  const length=xyDistance(u,v);
  if(length<.001)return;
  const dx=(v[0]-u[0])/length,dy=(v[1]-u[1])/length;
  const along=q=>(q[0]-u[0])*dx+(q[1]-u[1])*dy;
  const gap=q=>(q[1]-u[1])*dx-(q[0]-u[0])*dy;
  // Only the top face behind this chord, or a strictly vertical wall.
  if(gap(w)<-1e-8)return;
  let exposed=false;
  const previousVertices=[],nextVertices=[];
  visit(u,u,1e-7,([a,b])=>{
   if(xyDistance(a,u)<1e-7&&xyDistance(b,v)<1e-7)exposed=true;
   if(xyDistance(b,u)<1e-7)previousVertices.push(a);
  });
  if(!exposed)return;
  visit(v,v,1e-7,([a,b])=>{
   if(xyDistance(a,v)<1e-7)nextVertices.push(b);
  });
  if(previousVertices.length!==1||nextVertices.length!==1)return;
  const intervals=[];
  spans(u,v,cadTolerance,([a,b])=>{
   const start=along(a),end=along(b);
   if(end<=0||start>=length||end-start<.98*xyDistance(a,b))return;
   const slope=(gap(b)-gap(a))/(end-start);
   const lo=Math.max(0,start),hi=Math.min(length,end);
   const first=gap(a)+(lo-start)*slope,last=gap(a)+(hi-start)*slope;
   if(Math.min(first,last)<-.00101||Math.max(first,last)>cadTolerance)return;
   intervals.push({lo,hi,first,last,a,b});
  });
  let covered=0,previous;
  for(const {lo,hi,first,a,b} of intervals.sort((a,b)=>a.lo-b.lo)){
   if(Math.abs(lo-covered)>1e-7||(previous?xyDistance(previous,a)>1e-7:Math.abs(first)>.00101))return;
   covered=hi;previous=b;
  }
  if(Math.abs(length-covered)>1e-7||Math.abs(intervals.at(-1).last)>.00101)return;
  // A displaced vertex on a straight CAD wall can also cover the entire
  // projection. Require independent evidence of curvature from an adjacent
  // exposed mesh chord. Its third vertex fixes the circumcenter in the local
  // frame of UV. All selected samples must lie on that same circular arc.
  function circular(w){
   const x=along(w),y=gap(w);
   if(y>=-.0001||x>=0&&x<=length)return false;
   const h=(x*(x-length)+y*y)/(2*y),radius=Math.hypot(length/2,h);
   if(radius+h>cadTolerance||radius+h<.001)return false;
   const radial=q=>Math.hypot(along(q)-length/2,gap(q)-h);
   return intervals.every(({a,b})=>Math.abs(radial(a)-radius)<.0001&&Math.abs(radial(b)-radius)<.0001&&
    radius-radial([(a[0]+b[0])/2,(a[1]+b[1])/2])<=.00101);
  }
  if(!circular(previousVertices[0])&&!circular(nextVertices[0]))return;
  return (a,b)=>gap(a)<0&&gap(b)<0&&intervals.every(({a:u,b:v})=>separated(a,b,[u,v],[d.offset-.002,d.offset-.002]));
 }
 function facetCheck(facet){
  const cap=facet.every(q=>Math.abs(q[2]-top)<.0001);
  if(!cap&&!facet.some(q=>Math.abs(q[2]-top)<.0001))return;
  for(let i=0;i<3;i++){
   const u=facet[i],v=facet[(i+1)%3],w=facet[(i+2)%3];
   if(!cap&&xyDistance(u,w)>1e-8&&xyDistance(v,w)>1e-8)continue;
   const check=match(u,v,w)??match(v,u,w);
   if(check)return check;
  }
 }
 return (a,b,facet)=>{
  if(!cache.has(facet))cache.set(facet,facetCheck(facet));
  return cache.get(facet)?.(a,b);
 };
}

export function chamferStockCheck(model,p,top,edges,d){
 if(!model.triangles?.length)return null; // Vector drawings have no material surface.
 if(d.offset<.003)throw Error(collision);
 const bottom=d.levels.at(-1)-.001,skin=[];
 const corners=new Map();
 for(const edge of edges){
  const rim=rimQueries.get(edge);
  if(!rim)continue;
  if(rim.triangles!==model.triangles||rim.top!==top)throw issue(rimError,[edge.id]);
  if(p.chamferMode==='sharp'&&edge.points.length>2)corners.set(edge,cadCornerCheck(edge,p,top,d));
 }
 const source=corners.size||p.areaMode==='cad-profile'&&edges.some(edge=>edge.circle&&(edge.side??p.silhouetteSide)==='inside')?new WeakMap():null;
 for(const t of model.triangles){
  if(Math.max(t[2],t[5],t[8])<bottom||Math.min(t[2],t[5],t[8])>top+.001)continue;
  const facet=[t.slice(0,3),t.slice(3,6),t.slice(6,9)];
  const poly=clipZ(clipZ(facet,bottom,true),top+.001,false);
  if(poly.length){skin.push(poly);source?.set(poly,facet);}
 }
 const query=spatialQuery(skin),sides=new Map();
 return (a,b,r,tipZ,edge)=>{
  const blocked=()=>issue(collision,edge.members?.map(m=>m.id)??[edge.id]);
  if(!Number.isFinite(tipZ)||tipZ<bottom)throw blocked();
  if(!sides.has(edge))sides.set(edge,materialSide(edge,p,r));
  const signed=sides.get(edge),corner=corners.get(edge);
  if(typeof signed!=='function'||(corner!=null&&typeof corner!=='function'))throw blocked();
  query(a,b,r+.003,poly=>{
   const radii=poly.map(q=>Math.max(d.tipRadius,r+(q[2]-top)*d.slope));
   if(separated(a,b,poly,radii.map(value=>value+.001)))return;
   // Only the selected side is sacrificial. A neighboring island, the other
   // side of a slot, or a floor crossing the axis must clear the whole tool.
   if(source&&onOriginalCADRim(a,b,poly,source.get(poly),edge,p,d,top))return;
   const intended=p.chamferMode==='existing'||poly.every(q=>signed(q)>=-.00101);
   // A sharp rim allows the specified radial cut, never an incursion at
   // the tip or behind the intended wall. On an existing bevel, check
   // the actual cone instead. Account for NC rounding and chord accuracy.
   const required=p.chamferMode==='existing'?radii:poly.map(()=>d.offset);
   if(intended&&separated(a,b,poly,required.map(v=>Math.max(0,v-.002))))return;
   if(typeof corner==='function'&&corner(a,b,source.get(poly)))return;
   throw blocked();
  });
 };
}
