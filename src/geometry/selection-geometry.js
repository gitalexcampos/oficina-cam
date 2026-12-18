import {createPlanarIndex} from './planar-kernel.js';
import {createCavityGeometry} from '../cam/3d/cavity.js';
// Boundary of the union of the selected projected STL triangles. Shared
// triangulation edges and edges covered by another projection are removed.
// Queries retain through holes and concavities without a raster approximation.
function selectionCross(ax,ay,bx,by){return ax*by-ay*bx;}
function selectionBounds(items){const b={minX:Infinity,minY:Infinity,maxX:-Infinity,maxY:-Infinity};for(const a of items){b.minX=Math.min(b.minX,a.minX);b.minY=Math.min(b.minY,a.minY);b.maxX=Math.max(b.maxX,a.maxX);b.maxY=Math.max(b.maxY,a.maxY);}return b;}
function selectionIndex(items){if(!items.length)return null;const node=selectionBounds(items);if(items.length<=8){node.items=items;return node;}const x=node.maxX-node.minX>=node.maxY-node.minY;items.sort((a,b)=>x?a.minX+a.maxX-b.minX-b.maxX:a.minY+a.maxY-b.minY-b.maxY);const m=items.length>>1;node.left=selectionIndex(items.slice(0,m));node.right=selectionIndex(items.slice(m));return node;}
function selectionBoxesMeet(a,b){return a.minX<=b.maxX+1e-10&&b.minX<=a.maxX+1e-10&&a.minY<=b.maxY+1e-10&&b.minY<=a.maxY+1e-10;}
function selectionBoxDistance(a,x,y){return Math.max(a.minX-x,0,x-a.maxX)**2+Math.max(a.minY-y,0,y-a.maxY)**2;}
function selectionBoxPair(a,b){return Math.max(a.minX-b.maxX,b.minX-a.maxX,0)**2+Math.max(a.minY-b.maxY,b.minY-a.maxY,0)**2;}
function selectionCandidates(root,bounds,visit){if(!root)return;const stack=[root];while(stack.length){const n=stack.pop();if(!selectionBoxesMeet(n,bounds))continue;if(n.items){for(const v of n.items)if(selectionBoxesMeet(v,bounds)&&visit(v)===false)return;}else stack.push(n.left,n.right);}}
function selectionPointInTriangle(t,x,y,strict=false){for(let i=0;i<3;i++){const a=t.points[i],b=t.points[(i+1)%3],dx=b[0]-a[0],dy=b[1]-a[1];if(selectionCross(dx,dy,x-a[0],y-a[1])<(strict?0:-1e-11*Math.max(1,Math.hypot(dx,dy))))return false;}return true;}
function selectionCoveredRight(a,b,t){
 const dx=b[0]-a[0],dy=b[1]-a[1];let lo=0,hi=1;
 for(let i=0;i<3;i++){
  const c=t.points[i],d=t.points[(i+1)%3],ux=d[0]-c[0],uy=d[1]-c[1],v=selectionCross(ux,uy,a[0]-c[0],a[1]-c[1]),s=selectionCross(ux,uy,dx,dy),eps=1e-11*Math.max(1,Math.hypot(ux,uy));
  if(Math.abs(s)<=eps){if(v< -eps)return null;}
  else if(s>0)lo=Math.max(lo,-v/s);else hi=Math.min(hi,-v/s);
  if(hi-lo<=1e-12)return null;
 }
 lo=Math.max(0,lo);hi=Math.min(1,hi);if(hi-lo<=1e-12)return null;
 const x=a[0]+dx*(lo+hi)/2,y=a[1]+dy*(lo+hi)/2;
 // Infinitesimal test on the right of this CCW edge. An edge shared with
 // a triangle on the opposite side is interior to the projected union.
 for(let i=0;i<3;i++){
  const c=t.points[i],d=t.points[(i+1)%3],ux=d[0]-c[0],uy=d[1]-c[1],v=selectionCross(ux,uy,x-c[0],y-c[1]),eps=1e-10*Math.max(1,Math.hypot(ux,uy));
  // Do not close even a sub-rounding slit merely because it is inside an
  // epsilon. A genuinely shared edge has both source endpoints on this line;
  // only that exact collinearity permits midpoint roundoff below zero.
  if(v<0&&(selectionCross(ux,uy,a[0]-c[0],a[1]-c[1])!==0||selectionCross(ux,uy,b[0]-c[0],b[1]-c[1])!==0))return null;
  if(Math.abs(v)<=eps&&selectionCross(ux,uy,dy,-dx)<=eps)return null;
 }
 return [lo,hi];
}
function selectionNearestSegment(s,x,y){const dx=s.b[0]-s.a[0],dy=s.b[1]-s.a[1],q=dx*dx+dy*dy,t=q?Math.max(0,Math.min(1,((x-s.a[0])*dx+(y-s.a[1])*dy)/q)):0,nearest=[s.a[0]+t*dx,s.a[1]+t*dy];return {squared:(x-nearest[0])**2+(y-nearest[1])**2,nearest};}
function selectionSegmentDistance(a,b,c,d){
 const ux=b[0]-a[0],uy=b[1]-a[1],vx=d[0]-c[0],vy=d[1]-c[1],qx=c[0]-a[0],qy=c[1]-a[1],cross=selectionCross(ux,uy,vx,vy);
 if(cross!==0){const t=selectionCross(qx,qy,vx,vy)/cross,u=selectionCross(qx,qy,ux,uy)/cross;if(t>=0&&t<=1&&u>=0&&u<=1)return 0;}
 return Math.min(selectionNearestSegment({a:c,b:d},...a).squared,selectionNearestSegment({a:c,b:d},...b).squared,selectionNearestSegment({a,b},...c).squared,selectionNearestSegment({a,b},...d).squared);
}
function selectionSegmentEntersCell(segment,bounds){
 // Intersect the parameter interval with the OPEN rectangle. Touching only
 // a cell edge/corner is allowed, but a tiny enclosed hole must reject it.
 let lo=0,hi=1;
 for(let axis=0;axis<2;axis++){
  const a=segment.a[axis],d=segment.b[axis]-a,min=axis===0?bounds.minX:bounds.minY,max=axis===0?bounds.maxX:bounds.maxY;
  if(d===0){if(a<=min||a>=max)return false;continue;}
  const first=(min-a)/d,last=(max-a)/d;lo=Math.max(lo,Math.min(first,last));hi=Math.min(hi,Math.max(first,last));if(lo>=hi)return false;
 }
 return lo<hi;
}
function selectionCellSegmentDistance(segment,bounds){
 let squared=Math.min(selectionBoxDistance(bounds,...segment.a),selectionBoxDistance(bounds,...segment.b));
 for(const x of [bounds.minX,bounds.maxX])for(const y of [bounds.minY,bounds.maxY])squared=Math.min(squared,selectionNearestSegment(segment,x,y).squared);
 return squared;
}
// OCCT returns non-overlapping inclusive triangle ranges in mesh order. The
// display triangle is only a hit target; its full B-rep face is selected.
export function cadFaceIdAt(model,index){
 if(!Number.isInteger(index)||index<0||index>=model.triangles.length)return null;
 const ranges=model.cadFaceRanges;
 if(!ranges?.length)return null;
 let lo=0,hi=ranges.length-1;
 while(lo<=hi){
  const mid=(lo+hi)>>>1,range=ranges[mid];
  if(index<range.first)hi=mid-1;
  else if(index>range.last)lo=mid+1;
  else return isCADFaceAvailable(model,range.id)?range.id:null;
 }
 return null;
}

function hasCADTriangleAreaXY(t){
 const ax=t[3]-t[0],ay=t[4]-t[1],az=t[5]-t[2],bx=t[6]-t[0],by=t[7]-t[1],bz=t[8]-t[2];
 const normalZ=selectionCross(ax,ay,bx,by);
 // Quarter turns can leave tiny roundoff in an edge-on CAD surface.
 return Math.abs(normalZ)>Math.hypot(ay*bz-az*by,az*bx-ax*bz,normalZ)*1e-10;
}

const cadFaceSelectionCache=new WeakMap();
function cadFaceState(model){
 let state=cadFaceSelectionCache.get(model);
 if(!state){
  const ranges=new Map();
  for(const range of model.cadFaceRanges??[])ranges.set(range.id,ranges.has(range.id)?null:range);
  state={ranges,projected:new Map()};
  cadFaceSelectionCache.set(model,state);
 }
 return state;
}

export function isCADFaceAvailable(model,id){return !!cadFaceState(model).ranges.get(id);}

export function cadFaceSelection(model,ids){
 if(!Array.isArray(ids)||ids.some(id=>typeof id!=='string'))throw Error('Seleção de faces CAD inválida.');
 const unique=[...new Set(ids)],key=JSON.stringify(unique),state=cadFaceState(model);
 if(state.key===key)return state.selection;
 const indices=[],projectedIndices=[],projectedIds=[],zeroAreaIds=[];
 for(const id of unique){
  const range=state.ranges.get(id);
  if(!range||!Number.isInteger(range.first)||!Number.isInteger(range.last)||range.first<0||range.last<range.first||range.last>=model.triangles.length)
   throw Error('Uma face CAD selecionada não está disponível neste modelo. Selecione novamente.');
  let projected=state.projected.get(id);
  if(!projected){
   projected=[];
   for(let index=range.first;index<=range.last;index++)if(hasCADTriangleAreaXY(model.triangles[index]))projected.push(index);
   state.projected.set(id,projected);
  }
  for(let index=range.first;index<=range.last;index++)indices.push(index);
  for(const index of projected)projectedIndices.push(index);
  (projected.length?projectedIds:zeroAreaIds).push(id);
 }
 // Only the latest combined selection is retained. Each face projection is
 // memoized for this setup, which lets repeated viewport draws reuse it.
 const selection={indices,projectedIndices,projectedIds,zeroAreaIds};
 state.key=key;state.selection=selection;
 return selection;
}

export function createCADFaceGeometry(model,ids){
 const selection=cadFaceSelection(model,ids);
 if(!selection.projectedIds.length)throw Error('As faces CAD selecionadas não têm área na projeção XY. Inclua uma face que cubra uma área vista de cima.');
 return createSelectionGeometry(model,{areaMode:'faces',areaFaces:selection.projectedIndices});
}

// Reuse the same projected boundary for drawing and machining. Only the
// display height changes. The winding union preserves true holes and gaps.
const cadFaceOutlineCache=new WeakMap();
export function cadFaceOutline(model,ids,top){
 const key=JSON.stringify([...new Set(ids)].sort()),cached=cadFaceOutlineCache.get(model);
 let boundary;
 if(cached?.key===key)boundary=cached.boundary;
 else{
  const {projectedIndices,zeroAreaIds}=cadFaceSelection(model,ids);
  let segments=[],error;
  try{if(projectedIndices.length)segments=createSelectionGeometry(model,{areaMode:'faces',areaFaces:projectedIndices}).boundarySegments;}
  catch(failure){error=failure.message;}
  const min=[Infinity,Infinity],max=[-Infinity,-Infinity];
  for(const segment of segments)for(const point of segment)for(let axis=0;axis<2;axis++){
   min[axis]=Math.min(min[axis],point[axis]);max[axis]=Math.max(max[axis],point[axis]);
  }
  boundary={segments,bounds:segments.length?{min,max}:null,zeroAreaIds,error};
  cadFaceOutlineCache.set(model,{key,boundary});
 }
 return {edges:boundary.segments.map(segment=>segment.map(([x,y])=>[x,y,top])),bounds:boundary.bounds,zeroAreaIds:boundary.zeroAreaIds,...(boundary.error?{error:boundary.error}:{})};
}

export function createSelectionGeometry(model,p){
 const mode=p.areaMode??'stock';if(mode==='stock')return null;if(mode==='cavity')return createCavityGeometry(model,p);if(!['faces','silhouette'].includes(mode))throw Error('Área de usinagem inválida.');
 if(mode==='faces'&&p.cadFaces!==undefined)return createCADFaceGeometry(model,p.cadFaces);
 let indices=mode==='silhouette'?model.triangles.map((_,i)=>i):p.areaFaces;
 if(!Array.isArray(indices)||!indices.length||indices.some(i=>!Number.isInteger(i)||!model.triangles[i]))throw Error('Selecione uma face ou a silhueta da peça.');
 indices=[...new Set(indices)];const records=[],seenTriangles=new Set(),vertices=new Map(),projectedEdges=new Map();
 const vertexId=point=>{const key=point.join(',');let id=vertices.get(key);if(id===undefined){id=vertices.size;vertices.set(key,id);}return id;};
 for(const i of indices){const t=model.triangles[i],points=[[t[0],t[1]],[t[3],t[4]],[t[6],t[7]]],cross=selectionCross(points[1][0]-points[0][0],points[1][1]-points[0][1],points[2][0]-points[0][0],points[2][1]-points[0][1]);if(cross===0)continue;if(cross<0)[points[1],points[2]]=[points[2],points[1]];const ids=points.map(vertexId),key=ids.slice().sort((a,b)=>a-b).join(',');if(seenTriangles.has(key))continue;seenTriangles.add(key);const record={id:records.length,points,minX:Math.min(...points.map(v=>v[0])),minY:Math.min(...points.map(v=>v[1])),maxX:Math.max(...points.map(v=>v[0])),maxY:Math.max(...points.map(v=>v[1]))};records.push(record);
  for(let edge=0;edge<3;edge++){const a=ids[edge],b=ids[(edge+1)%3],key=a<b?a+','+b:b+','+a,direction=a<b?1:2,previous=projectedEdges.get(key);if(previous)previous.directions|=direction;else projectedEdges.set(key,{record,edge,directions:direction});}
 }
 if(!records.length)throw Error('A seleção não tem área na projeção XY.');
 // Two CCW projected triangles sharing the exact same edge in opposite
 // directions cover both sides of that edge. It cannot belong to the union
 // boundary, even with additional overlapping or non-manifold facets. This
 // removes internal triangulation before doing any geometric overlap work.
 // Exact vertex IDs keep separate contours and sub-cell slits separate.
 const candidates=[...projectedEdges.values()].filter(edge=>edge.directions!==3);
 const stats={kind:'projected-triangle-union',sourceTriangles:indices.length,projectedTriangles:records.length,projectedEdges:projectedEdges.size,internalEdges:projectedEdges.size-candidates.length,candidateEdges:candidates.length,edgeCoverageChecks:0,boundarySegments:0,queries:0,segmentQueries:0,cellQueries:0,boundaryChecks:0},native=createPlanarIndex(records,true),segments=[],seenSegments=new Set();
 let triangles=native?null:selectionIndex(records.slice());
 vertices.clear();seenTriangles.clear();projectedEdges.clear();
 for(const {record:t,edge} of candidates){
  const a=t.points[edge],b=t.points[(edge+1)%3],bounds={minX:Math.min(a[0],b[0]),minY:Math.min(a[1],b[1]),maxX:Math.max(a[0],b[0]),maxY:Math.max(a[1],b[1])},covered=[];
  let exposed;
  if(native)exposed=native.exposed(t.id,edge,stats);
  else{
   selectionCandidates(triangles,bounds,other=>{if(other.id===t.id)return;if(++stats.edgeCoverageChecks>25000000)throw Error('União da seleção atingiu o limite de cálculo. Reduza a região ou simplifique o STL.');const interval=selectionCoveredRight(a,b,other);if(interval)covered.push(interval);});
   covered.sort((a,b)=>a[0]-b[0]);exposed=[];let cursor=0;for(const [lo,hi] of covered){if(lo>cursor+1e-11)exposed.push([cursor,lo]);cursor=Math.max(cursor,hi);if(cursor>=1-1e-11)break;}if(cursor<1-1e-11)exposed.push([cursor,1]);
  }
  for(const [lo,hi] of exposed){const aa=a.map((v,i)=>v+(b[i]-v)*lo),bb=a.map((v,i)=>v+(b[i]-v)*hi);if(Math.hypot(bb[0]-aa[0],bb[1]-aa[1])<1e-10)continue;const key=[aa.join(','),bb.join(',')].sort().join('|');if(seenSegments.has(key))continue;seenSegments.add(key);segments.push({a:aa,b:bb,minX:Math.min(aa[0],bb[0]),minY:Math.min(aa[1],bb[1]),maxX:Math.max(aa[0],bb[0]),maxY:Math.max(aa[1],bb[1])});if(segments.length>160000)throw Error('Fronteira da seleção muito complexa. Reduza a região.');}
 }
 if(!segments.length)throw Error('Não foi possível obter o contorno da seleção.');
 stats.boundarySegments=segments.length;
 if(native?.boundary(segments))return native.attach({mode,boundarySegments:segments.map(s=>[s.a,s.b]),stats});
 triangles??=selectionIndex(records.slice());
 const boundary=selectionIndex(segments.slice());
 const inside=(x,y,strict=false)=>{let found=false;selectionCandidates(triangles,{minX:x,minY:y,maxX:x,maxY:y},t=>{if(selectionPointInTriangle(t,x,y,strict)){found=true;return false;}});return found;};
 const query=(x,y)=>{
  if(!Number.isFinite(x)||!Number.isFinite(y))throw Error('Ponto da seleção inválido.');stats.queries++;let squared=Infinity,nearest=null;const stack=[boundary];
  while(stack.length){const n=stack.pop();if(selectionBoxDistance(n,x,y)>=squared)continue;if(n.items){for(const s of n.items){if(selectionBoxDistance(s,x,y)>=squared)continue;if(++stats.boundaryChecks>150000000)throw Error('Consultas da seleção excedem o limite. Aumente a tolerância ou reduza a região.');const h=selectionNearestSegment(s,x,y);if(h.squared<squared){squared=h.squared;nearest=h.nearest;}}}else{const a=selectionBoxDistance(n.left,x,y),b=selectionBoxDistance(n.right,x,y);if(a<b){if(b<squared)stack.push(n.right);if(a<squared)stack.push(n.left);}else{if(a<squared)stack.push(n.left);if(b<squared)stack.push(n.right);}}}
  return {distance:Math.sqrt(squared)*(inside(x,y)?1:-1),nearest};
 };
 const segmentClearance=(a,b)=>{
  if(!a||!b||![a[0],a[1],b[0],b[1]].every(Number.isFinite))throw Error('Segmento da seleção inválido.');stats.segmentQueries++;if(!inside(a[0],a[1])||!inside(b[0],b[1]))return -1;
  const bounds={minX:Math.min(a[0],b[0]),minY:Math.min(a[1],b[1]),maxX:Math.max(a[0],b[0]),maxY:Math.max(a[1],b[1])};let squared=Infinity;const stack=[boundary];
  while(stack.length){const n=stack.pop();if(selectionBoxPair(bounds,n)>=squared)continue;if(n.items){for(const s of n.items){if(selectionBoxPair(bounds,s)>=squared)continue;if(++stats.boundaryChecks>150000000)throw Error('Consultas da seleção excedem o limite. Aumente a tolerância ou reduza a região.');squared=Math.min(squared,selectionSegmentDistance(a,b,s.a,s.b));if(squared===0)return 0;}}else{const x=selectionBoxPair(bounds,n.left),y=selectionBoxPair(bounds,n.right);if(x<y){if(y<squared)stack.push(n.right);if(x<squared)stack.push(n.left);}else{if(x<squared)stack.push(n.left);if(y<squared)stack.push(n.right);}}}
  return Math.sqrt(squared);
 };
 const cellClearance=(minX,minY,maxX,maxY)=>{
  if(![minX,minY,maxX,maxY].every(Number.isFinite)||minX>=maxX||minY>=maxY)throw Error('Célula da seleção inválida.');stats.cellQueries++;
  if(!inside((minX+maxX)/2,(minY+maxY)/2,true))return -1;
  const bounds={minX,minY,maxX,maxY};let squared=Infinity;const stack=[boundary];
  while(stack.length){const n=stack.pop();
   // Keep visiting zero-distance nodes after a boundary touch: another
   // segment may enter the interior or enclose a tiny unselected island.
   if(selectionBoxPair(bounds,n)>squared)continue;
   if(n.items){for(const segment of n.items){if(selectionBoxPair(bounds,segment)>squared)continue;if(++stats.boundaryChecks>150000000)throw Error('Consultas da seleção excedem o limite. Aumente a tolerância ou reduza a região.');if(selectionSegmentEntersCell(segment,bounds))return -1;squared=Math.min(squared,selectionCellSegmentDistance(segment,bounds));}}
   else{const a=selectionBoxPair(bounds,n.left),b=selectionBoxPair(bounds,n.right);if(a<b){if(b<=squared)stack.push(n.right);if(a<=squared)stack.push(n.left);}else{if(a<=squared)stack.push(n.left);if(b<=squared)stack.push(n.right);}}
  }
  return Math.sqrt(squared);
 };
 return {mode,boundarySegments:segments.map(s=>[s.a,s.b]),query,segmentClearance,cellClearance,stats};
}
