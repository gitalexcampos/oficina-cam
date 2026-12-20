import {dxfTracePaths} from '../../importers/dxf.js';
import {createSelectionGeometry} from '../../geometry/selection-geometry.js';
import {createCavityGeometry,createClosedContourGeometry,selectedCavities} from '../3d/cavity.js';
import {closedProfileSeed,resolveProfileGeometry,selectedCADProfiles} from './profile-2d.js';
import {drawingContourLines} from './profile-lines.js';

const invalid='Selecione arestas válidas para o Chanfro 2D.';
const rimError='Não foi possível confirmar a borda horizontal na altura superior. Confira a altura ou selecione outra aresta.';
const collision='Sem folga para chanfrar. Confira o lado, a ponta da fresa, o fundo e as bordas vizinhas.';
const staleLine='A linha selecionada mudou ou não está disponível. Selecione novamente no modelo.';
const pointOK=(q,size)=>Array.isArray(q)&&q.length===size&&q.every(Number.isFinite);
const xyDistance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);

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
 if(!model.dxf||!chosen.size||chosen.size!==ids.length)throw Error('Selecione um ou mais traços DXF distintos.');
 const {byId}=dxfTracePaths(model.dxf);
 return ids.map(id=>{
  const path=byId.get(id);
  if(!path||chosen.has(path.parentId)||path.kind==='branched'||path.chains.length!==1)
   throw Error('Selecione traços abertos ou fechados sem ramificações.');
  const circle=path.circle??path.drillCircle;
  return {points:path.chains[0].map(q=>q.slice()),closed:path.kind==='closed',...(circle?{circle}:{})};
 });
}

function modelLines(model,p,job){
 const lines=p.profileLines;
 if(!Array.isArray(lines)||!lines.length||lines.length>2000||new Set(lines.map(l=>l?.id)).size!==lines.length)throw Error(invalid);
 // The main thread recovers each line from the oriented source. Check identity
 // and both endpoints here too. Never substitute a nearby mesh edge for STEP.
 const source=model.dxf?drawingContourLines(model.dxf):job?.profileLineSources;
 const lookup=new Map(source?.map(line=>[line.id,line]));
 return lines.map(line=>{
  const current=lookup.get(line?.id);
  if(!current||!['a','b'].every(k=>pointOK(line[k],3)&&line[k].every((v,i)=>v===current[k][i]))||
     Math.abs(line.a[2]-line.b[2])>1e-7||xyDistance(line.a,line.b)<.001)throw Error(staleLine);
  return {points:[line.a.slice(0,2),line.b.slice(0,2)],closed:false,...(model.dxf?{}:{z:line.a[2]})};
 });
}

// The silhouette of an overhang or of a rounded cap is not a sharp top edge.
// Prove complete interval coverage by the exposed edges of horizontal faces.
// Using the union excludes triangulation seams, even on a partial selection.
function verifyRims(model,p,top,edges){
 const cad=p.areaMode==='cad-profile',areaFaces=[],sideEdges=[];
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
 const visit=spatialQuery(flat.concat(sideEdges));
 const eps=cad ? .0511 : .0001; // STEP import 0.05 mm + profile chord tolerance 0.001 mm.
 for(const {points} of edges)for(let i=1;i<points.length;i++){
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
   intervals.push(span>0?[s+lo*span,s+hi*span]:[s+hi*span,s+lo*span]);
  });
  let covered=0;
  for(const [lo,hi] of intervals.sort((u,v)=>u[0]-v[0])){
   if(lo>covered+eps)break;
   covered=Math.max(covered,hi);
  }
  if(covered<=0||covered<d-eps)throw Error(rimError);
 }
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
export function chamferEdges(model,p,context={}){
 const mode=p.areaMode,top=context.limits?.top??p.top??0;
 if(mode==='dxf-profile')return drawingEdges(model,p);
 if(mode==='model-lines')return modelLines(model,p,context.job??context);
 if(model.dxf||!['cad-profile','silhouette','faces','cavity'].includes(mode))throw Error(invalid);
 if(mode==='cad-profile'){
  const profiles=selectedCADProfiles(p);
  if(!Array.isArray(profiles)||!profiles.length||profiles.length>2000||profiles.some(profile=>
    !profile?.matchKey||!Number.isFinite(profile.z)||!Array.isArray(profile.points)||profile.points.length<3||
    profile.circle&&(!pointOK(profile.circle.center,2)||!Number.isFinite(profile.circle.radius)||profile.circle.radius<=0)||
    profile.points.some(q=>!pointOK(q,2)||q.some((v,i)=>v<-.06||v>model.size[i]+.06)||
     profile.circle&&Math.abs(xyDistance(q,profile.circle.center)-profile.circle.radius)>.001)))throw Error(invalid);
  const keys=profiles.map(q=>JSON.stringify([q.matchKey,q.z,q.circle?.radius]));
  if(new Set(keys).size!==keys.length)throw Error(invalid);
 }
 if(mode==='cavity'){
  const cavities=selectedCavities(p);
  if(cavities.some(c=>c?.clippedToModelBounds||Math.abs(c?.planeZ-top)>.001))throw Error(rimError);
  createCavityGeometry(model,p);
 }
 // Chamfer dimensions are the sole compensation. Stale values from a
 // previous 2D Contour operation must not offset the chosen reference.
 const {profiles}=resolveProfileGeometry(model,{...p,profileOffsetEnabled:false});
 const edges=profiles.map(({original,circle,z})=>({points:mode==='cad-profile'?original:meshRim(original),closed:true,...(circle?{circle}:{}),z:z??top}));
 if(!edges.length)throw Error(invalid);
 if(!model.triangles?.length)throw Error(rimError);
 verifyRims(model,p,top,edges);
 return edges;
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

function materialSide(edge,p){
 if(!edge.closed){
  const [a,b]=edge.points,sign=p.profileLineSide==='left'?-1:1;
  return q=>sign*((b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0]))/xyDistance(a,b);
 }
 const inside=p.silhouetteSide==='inside';
 if(edge.circle)return q=>(inside?1:-1)*(xyDistance(edge.circle.center,q)-edge.circle.radius);
 const loop=edge.points;
 const contour=createClosedContourGeometry(loop.slice(0,-1),closedProfileSeed(loop),inside);
 return q=>contour.query(q[0],q[1]).distance;
}

// OCCT tessellates circular holes with inscribed chords. Only the selected
// CAD circle can override those chords, and only where its own vertices and
// the complete facet agree with the nominal wall within the import tolerance.
// This correction never widens the clearance for islands, floors or STL.
function onOriginalCADRim(a,b,poly,source,edge,p,d,top){
 if(!edge.circle||p.areaMode!=='cad-profile'||p.silhouetteSide!=='inside')return false;
 const {center,radius}=edge.circle,axis=radius-d.offset;
 if(axis<=0||Math.max(xyDistance(a,center),xyDistance(b,center))>axis+.001)return false;
 const existing=p.chamferMode==='existing';
 const boundary=q=>existing?radius+(q[2]-top)*d.slope:radius;
 const gaps=source.map(q=>xyDistance(q,center)-boundary(q));
 if(gaps.some(v=>v<-.001)||gaps.filter(v=>Math.abs(v)<=.001).length<2)return false;
 return separated(center,center,poly,poly.map(q=>Math.max(.001,boundary(q)-.05)));
}

export function chamferStockCheck(model,p,top,edges,d){
 if(!model.triangles?.length)return null; // Vector drawings have no material surface.
 if(d.offset<.003)throw Error(collision);
 const bottom=d.levels.at(-1)-.001,skin=[];
 const source=p.areaMode==='cad-profile'&&p.silhouetteSide==='inside'&&edges.some(edge=>edge.circle)?new WeakMap():null;
 for(const t of model.triangles){
  if(Math.max(t[2],t[5],t[8])<bottom||Math.min(t[2],t[5],t[8])>top+.001)continue;
  const facet=[t.slice(0,3),t.slice(3,6),t.slice(6,9)];
  const poly=clipZ(clipZ(facet,bottom,true),top+.001,false);
  if(poly.length){skin.push(poly);source?.set(poly,facet);}
 }
 const query=spatialQuery(skin),sides=new Map();
 return (a,b,r,tipZ,edge)=>{
  if(!Number.isFinite(tipZ)||tipZ<bottom)throw Error(collision);
  if(!sides.has(edge))sides.set(edge,materialSide(edge,p));
  const signed=sides.get(edge);
  query(a,b,r+.003,poly=>{
   const radii=poly.map(q=>Math.max(d.tipRadius,r+(q[2]-top)*d.slope));
   if(separated(a,b,poly,radii.map(value=>value+.001)))return;
   // Only the selected side is sacrificial. A neighboring island, the other
   // side of a slot, or a floor crossing the axis must clear the whole tool.
   if(source&&onOriginalCADRim(a,b,poly,source.get(poly),edge,p,d,top))return;
   const intended=p.chamferMode==='existing'||poly.every(q=>signed(q)>=-.00101);
   if(!intended)throw Error(collision);
   // A sharp rim allows the specified radial cut, never an incursion at
   // the tip or behind the intended wall. On an existing bevel, check
   // the actual cone instead. Account for NC rounding and chord accuracy.
   const required=p.chamferMode==='existing'?radii:poly.map(()=>d.offset);
   if(separated(a,b,poly,required.map(v=>Math.max(0,v-.002))))return;
   throw Error(collision);
  });
 };
}
