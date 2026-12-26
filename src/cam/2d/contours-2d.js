import {cutterProfile,planarCutRadius} from '../../tools/cutter.js';
import {squaredBoundaryDistance} from '../boundary-distance.js';
import {createPocketKernel} from './pocket-kernel.js';
import {createSelectionGeometry} from '../../geometry/selection-geometry.js';
import {createAdaptiveGeometry,validateAdaptiveGeometryOptions} from '../adaptive/adaptive-geometry.js';
import {refineAdaptiveContour} from '../adaptive/adaptive-contour-refinement.js';
import {selectedCavities,createCavityGeometry,cavityOpeningGroups} from '../3d/cavity.js';
import {profileSilhouetteLoops,resolveProfileGeometry,closedProfileSeed} from './profile-2d.js';
import {stockMargins} from '../../geometry/stock.js';
import {buildArea} from './area.js';
import {checkRoughingSteps,visitAdaptiveFronts} from '../adaptive/adaptive-order.js';
import {fitMach3Arcs,validatedPathArcs,mach3ArcSamples} from '../arc-motion.js';
import {createPlanarWallClearance} from './planar-wall-clearance.js';
import {createFaceSideEntry} from '../face-side-entry.js';
function contourRounded(point,origin){const axes=origin.axes??[[1,0,0],[0,1,0],[0,0,1]],delta=point.map((v,i)=>v-origin.position[i]),work=axes.map(axis=>Number(axis.reduce((sum,v,i)=>sum+v*delta[i],0).toFixed(3)));return origin.position.map((v,i)=>v+work.reduce((sum,n,j)=>sum+n*axes[j][i],0));}
function contourLinks(paths,p,origin,boundaryAt){
 const links=new Array(paths.length).fill(null);let count=0,distance=0;
 for(let i=1;i<paths.length;i++){
  const from=contourRounded(paths[i-1].at(-1),origin),to=contourRounded(paths[i][0],origin);
  if(Math.abs(from[2]-to[2])>1e-9)continue;
  if(boundaryAt(from[2]).segmentClearance(from,to)<planarCutRadius(p,from[2])+p.allowance+.002)continue;
  links[i]={kind:'planar-contour',from,to,diameter:p.diameter,allowance:p.allowance};count++;distance+=Math.hypot(to[0]-from[0],to[1]-from[1]);
 }
 return {links,count,distance};
}
// Finish only residual cells not already covered by the physical cutter.
// A cell is marked covered only when its whole square fits in a swept disk;
// the certificate includes G54 rounding and the sagitta of exported arcs.
// This closes the central strips/cores left when an offset branch collapses.
function contourResidual(paths,pathArcs,area,p,origin,z,boundary,pocket){
 // Only the flat footprint clears the floor, even when the shoulder is wider.
 const radius=planarCutRadius(p,z),foot=p.tool==='bull'?cutterProfile(p).flatRadius:p.diameter/2;
 const h=Math.min(area.h,foot/3),x0=area.x0??0,y0=area.y0??0,nx=Math.ceil(area.nx*area.h/h),ny=Math.ceil(area.ny*area.h/h),diagonal=h*Math.SQRT2/2;
 if(nx*ny>1500000)throw Error('A verificação de cobertura excede 1,5 milhão de células. Reduza a região ou use uma fresa maior.');
 const coverage=pocket?.coverage(area,nx,ny,x0,y0,h,z,origin,contourRounded);
 const selected=(x,y)=>area.rawMask[Math.min(area.ny-1,Math.floor((y+.5)*h/area.h))*area.nx+Math.min(area.nx-1,Math.floor((x+.5)*h/area.h))];
 const pointAt=coverage?.point??((x,y)=>contourRounded([x0+(x+.5)*h,y0+(y+.5)*h,z],origin));
 const covered=coverage?.cells??new Uint8Array(nx*ny),result={paths,pathArcs,p,origin},rows=[];let checked=0,remaining=0;
 const paint=(a,b,sagitta=0)=>{
  const r=foot-diagonal-.004-sagitta;if(r<=0)return;
  if(coverage)return coverage.paint(a,b,r);
  const loX=Math.max(0,Math.ceil((Math.min(a[0],b[0])-r-x0)/h-.5)),hiX=Math.min(nx-1,Math.floor((Math.max(a[0],b[0])+r-x0)/h-.5)),loY=Math.max(0,Math.ceil((Math.min(a[1],b[1])-r-y0)/h-.5)),hiY=Math.min(ny-1,Math.floor((Math.max(a[1],b[1])+r-y0)/h-.5)),dx=b[0]-a[0],dy=b[1]-a[1],q=dx*dx+dy*dy;
  for(let y=loY;y<=hiY;y++)for(let x=loX;x<=hiX;x++){
   const k=y*nx+x;if(covered[k])continue;const px=x0+(x+.5)*h,py=y0+(y+.5)*h,t=q?Math.max(0,Math.min(1,((px-a[0])*dx+(py-a[1])*dy)/q)):0;
   if(Math.hypot(px-a[0]-t*dx,py-a[1]-t*dy)<=r)covered[k]=1;
  }
 };
 for(let index=0;index<paths.length;index++){
  const row=paths[index],arcs=new Map(validatedPathArcs(result,index,origin).map(arc=>[arc.start,arc]));paint(contourRounded(row[0],origin),contourRounded(row[0],origin));
  for(let i=1;i<row.length;i++){const arc=arcs.get(i-1);if(arc){let last=null;for(const point of mach3ArcSamples(arc,origin,.005)){if(last)paint(last,point,.00501);last=point;}i=arc.end;}else paint(contourRounded(row[i-1],origin),contourRounded(row[i],origin));}
 }
 const clear=(a,b)=>boundary.segmentClearance(a,b)>=radius+p.allowance+.003;
 const append=(a,b)=>{rows.push([a,b]);paint(a,b);};
 for(let y=0;y<ny;y++){
  let first=null,last=null;
  const flush=()=>{if(first){append(first,last);first=last=null;}};
  // Alternate direction to make neighboring residual strokes connect locally.
  for(let j=0;j<nx;j++){
   const x=y%2?nx-1-j:j,k=y*nx+x;if(covered[k])continue;
   if(!coverage&&!selected(x,y))continue;
   const point=pointAt(x,y);checked++;
   if(boundary.query(point[0],point[1]).distance<radius+p.allowance+.003)continue;
   if(first&&!clear(last,point))flush();if(!first)first=point;last=point;
  }
  flush();
 }
 // Every eligible cell visited above is now wholly covered. Recheck the
 // certificate independently of scan order; never silently leave a nucleus.
 for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)if(!covered[y*nx+x]){
  if(!coverage&&!selected(x,y))continue;
  const point=pointAt(x,y);
  if(boundary.query(point[0],point[1]).distance>=radius+p.allowance+.003)remaining++;
 }
 if(remaining)throw Error('Não foi possível completar a cobertura do acabamento nessa região. Reduza a malha de apoio ou revise a seleção.');
 return {rows,stats:{method:'whole-cell-swept-cutter',resolution:h,cells:nx*ny,checkedCells:checked,residualPaths:rows.length,remainingCells:remaining}};
}
function contourInsertResidual(paths,pathArcs,passIndices,rows,p,origin,boundary,pass,pocket){
 const groups=[],baseLinks=contourLinks(paths,p,origin,()=>boundary).links;
 for(let i=0;i<paths.length;i++){if(i===0||!baseLinks[i])groups.push({records:[],residual:[]});groups.at(-1).records.push({row:paths[i],arcs:pathArcs[i],pass:passIndices[i]});}
 const fallback={records:[],residual:[]},search=rows.length?pocket?.segmentSearch(groups,origin):null;
 for(const row of rows){
  let owner=null,best=Infinity;
  const test=(group,ax,ay,bx,by,z)=>{
   const dx=bx-ax,dy=by-ay,q=dx*dx+dy*dy,t=q?Math.max(0,Math.min(1,((row[0][0]-ax)*dx+(row[0][1]-ay)*dy)/q)):0,point=contourRounded([ax+t*dx,ay+t*dy,z],origin),distance=Math.hypot(point[0]-row[0][0],point[1]-row[0][1]);
   if(distance<best&&boundary.segmentClearance(row[0],point)>=planarCutRadius(p,row[0][2])+p.allowance+.003){best=distance;owner=group;}
   return best;
  };
  if(search)search(row[0],test);
  else for(const group of groups)for(const {row:base} of group.records)for(let i=1;i<base.length;i++){
   const a=base[i-1],b=base[i];test(group,a[0],a[1],b[0],b[1],a[2]);
  }
  (owner??fallback).residual.push(row);
 }
 if(fallback.residual.length)groups.push(fallback);
 paths.length=pathArcs.length=passIndices.length=0;const indices=[];
 for(const group of groups){
  for(const record of group.records){paths.push(record.row);pathArcs.push(record.arcs);passIndices.push(record.pass);}
  while(group.residual.length){
   const position=paths.at(-1)?.at(-1);let chosen=0,reverse=false,best=Infinity;
   if(position)for(let i=0;i<group.residual.length;i++)for(const end of [0,1]){const point=group.residual[i][end],distance=Math.hypot(point[0]-position[0],point[1]-position[1]);if(distance<best){best=distance;chosen=i;reverse=end===1;}}
   const row=group.residual.splice(chosen,1)[0];if(reverse)row.reverse();indices.push(paths.length);paths.push(row);pathArcs.push([]);passIndices.push(pass);
  }
 }
 return indices;
}
// Move a closed contour's seam without reversing its cutting direction or
// introducing a new chord. The exact same vertices and edges remain present.
function contourNearestSeam(row,position){
 if(!position||row.length<3)return row;
 let chosen=0,best=Infinity;
 for(let i=0;i<row.length-1;i++){const distance=Math.hypot(row[i][0]-position[0],row[i][1]-position[1]);if(distance<best-1e-9){best=distance;chosen=i;}}
 if(!chosen)return row;
 const points=row.slice(0,-1),rotated=points.slice(chosen).concat(points.slice(0,chosen));rotated.push(rotated[0]);return rotated;
}
function contourTravel(paths,position=null){let distance=0;for(const row of paths){if(position)distance+=Math.hypot(row[0][0]-position[0],row[0][1]-position[1]);position=row.at(-1);}return distance;}
// Closed isolines of the distance from excluded XY cells. The caller certifies
// any connections separately; these chains never shortcut holes or faces.
export function contourIsolines(field,nx,ny,h,level){
 const segments=[],vertices=new Map(),edges=new Map();
 const addVertex=(key,x,y)=>{if(!vertices.has(key))vertices.set(key,[x,y]);return key;};
 const connect=(a,b)=>{const id=segments.length;segments.push([a,b]);for(const k of [a,b]){if(!edges.has(k))edges.set(k,[]);edges.get(k).push(id);}};
 for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){
  const v=[field[y*nx+x],field[y*nx+x+1],field[(y+1)*nx+x+1],field[(y+1)*nx+x]],corners=[[x,y],[x+1,y],[x+1,y+1],[x,y+1]],hits=[];
  for(let e=0;e<4;e++){const k=(e+1)%4;if((v[e]>=level)===(v[k]>=level))continue;const a=corners[e],b=corners[k],t=(level-v[e])/(v[k]-v[e]),key=e===0?'h'+x+','+y:e===1?'v'+(x+1)+','+y:e===2?'h'+x+','+(y+1):'v'+x+','+y;hits.push(addVertex(key,(a[0]+t*(b[0]-a[0])-.5)*h,(a[1]+t*(b[1]-a[1])-.5)*h));}
  if(hits.length===2)connect(...hits);
  else if(hits.length===4){const center=v.reduce((a,b)=>a+b,0)/4;if((v[0]>=level)===(center>=level)){connect(hits[0],hits[1]);connect(hits[2],hits[3]);}else{connect(hits[0],hits[3]);connect(hits[1],hits[2]);}}
 }
 const used=new Uint8Array(segments.length),loops=[];
 for(let i=0;i<segments.length;i++)if(!used[i]){const start=segments[i][0],loop=[vertices.get(start)];let current=start,edge=i;
  while(edge!==undefined&&!used[edge]){used[edge]=1;const pair=segments[edge];current=pair[0]===current?pair[1]:pair[0];loop.push(vertices.get(current));if(current===start)break;edge=(edges.get(current)??[]).find(k=>!used[k]);}
  if(current!==start)throw Error('Contorno aberto na aproximação XY. Ajuste a resolução ou selecione outra face.');
  if(loop.length>3)loops.push(loop);
 }return loops;
}
// Outside finishing is the stock rectangle minus the filled outer outlines.
// Through holes are not outside the part. Shift a padded polygon into positive
// coordinates to reuse the exact chain certificates, then intersect the real
// stock rectangle. The padding also handles zero setup margins without touching
// polygon chains. No synthetic geometry is sent back to the UI or saved.
export function buildOutsideContourArea(model,p){
 const [mx,my]=stockMargins(p),[w,d]=model.size,h=p.resolution,x0=-mx,y0=-my,width=w+2*mx,height=d+2*my;
 const pad=Math.max(1,2*planarCutRadius(p)),sx=mx+pad,sy=my+pad,W=width+2*pad,H=height+2*pad;
 const outer=[[0,0],[W,0],[W,H],[0,H]],holes=profileSilhouetteLoops(model,p).map(loop=>loop.slice(0,-1).map(([x,y])=>[x+sx,y+sy]));
 const chain=createCavityGeometry({size:[W,H,model.size[2]],triangles:model.triangles},{areaMode:'cavity',areaCavities:[{planeZ:0,seed:[pad/4,pad/4],bounds:{min:[0,0],max:[W,H]},loops:[outer,...holes]}]});
 const rectangle=(x,y)=>{
  const choices=[{distance:x-x0,nearest:[x0,y]},{distance:x0+width-x,nearest:[x0+width,y]},{distance:y-y0,nearest:[x,y0]},{distance:y0+height-y,nearest:[x,y0+height]}];
  return choices.reduce((a,b)=>a.distance<=b.distance?a:b);
 };
 const selection={mode:'silhouette',stats:chain.stats,query(x,y){const hit=chain.query(x+sx,y+sy),edge=rectangle(x,y);return edge.distance<=hit.distance?edge:{distance:hit.distance,nearest:hit.nearest.map((v,i)=>v-(i?sy:sx))};},segmentClearance(a,b){return Math.min(rectangle(...a).distance,rectangle(...b).distance,chain.segmentClearance([a[0]+sx,a[1]+sy],[b[0]+sx,b[1]+sy]));}};
 const nx=Math.ceil(width/h),ny=Math.ceil(height/h),rawMask=new Uint8Array(nx*ny),diagonal=h*Math.SQRT2/2;
 if(!Number.isFinite(h)||h<.02||nx*ny>170000)throw Error('A área externa excede a malha de apoio. Aumente a malha em mm.');
 for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)if(selection.query(x0+(x+.5)*h,y0+(y+.5)*h).distance>=diagonal+1e-9)rawMask[y*nx+x]=1;
 if(!rawMask.some(Boolean))throw Error('Não há espaço externo entre a silhueta e o bloco. Aumente as margens X/Y do bloco ou reduza a malha de apoio.');
 return {area:{mode:'silhouette',silhouetteSide:'outside',h,nx,ny,x0,y0,mask:rawMask,rawMask,selected:model.triangles.length},selection};
}
// A rectangular floor can end on a stock face without a wall above it.
// Require a shared, oppositely traversed edge with the descending outside
// face over the full width. A naked mesh edge or a projected gap is not air.
function contourOpenEnds(model,p,selected,z,progress){
 if(p.tool!=='flat'||model.dxf||p.rotaryAngle!==undefined||model.assemblyParts)return null;
 const cad=p.areaMode==='cavity'&&p.cadPocket&&p.areaCavities?.length===1?p.areaCavities[0]:null;
 if(!cad&&p.areaMode!=='faces')return null;
 const floor=cad?cad.planeZ:model.triangles[p.areaFaces?.[0]]?.[2],eps=1e-7;
 if(!(floor<0&&z>=floor+p.allowance-1e-9))return null;
 const faces=cad?null:new Set(p.areaFaces);
 if(faces)for(const id of faces)if([2,5,8].some(k=>Math.abs(model.triangles[id][k]-floor)>eps))return null;
 const segments=selected.boundarySegments,min=[Infinity,Infinity],max=[-Infinity,-Infinity];
 if(!segments?.length)return null;
 for(const edge of segments)for(const q of edge)for(let i=0;i<2;i++){
  min[i]=Math.min(min[i],q[i]);max[i]=Math.max(max[i],q[i]);
 }
 // The other two walls must be internal. Exclude terraces, holes, split
 // selections and oblique edges rather than widening their projection.
 const margins=stockMargins(p),axis=[0,1].find(i=>margins[i]===0&&
  (Math.abs(min[i])<=eps||Math.abs(max[i]-model.size[i])<=eps)&&min[1-i]>eps&&max[1-i]<model.size[1-i]-eps);
 if(axis===undefined)return null;
 const across=1-axis,lo=min[across],hi=max[across],ends=[];
 for(const [a,b] of segments)if(![0,1].some(i=>[min[i],max[i]].some(v=>Math.abs(a[i]-v)<=eps&&Math.abs(b[i]-v)<=eps)))return null;
 for(const sign of [-1,1]){
  const edge=sign<0?0:model.size[axis];
  if(Math.abs((sign<0?min:max)[axis]-edge)>eps)continue;
  const pairs=new Map();
  for(let id=0;id<model.triangles.length;id++){
   const t=model.triangles[id];
   for(let a=0;a<9;a+=3){
    const b=(a+3)%9,c=(a+6)%9;
    if(Math.abs(t[a+axis]-edge)>eps||Math.abs(t[b+axis]-edge)>eps||
       Math.abs(t[a+2]-floor)>eps||Math.abs(t[b+2]-floor)>eps)continue;
    const u=t[a+across],v=t[b+across],left=Math.min(u,v),right=Math.max(u,v);
    if(right<=lo+eps||left>=hi-eps||left===right)continue;
    // Exact vertex identity, including Z, even when the CAD trim and its
    // tessellation differ slightly. Never weld the two faces by proximity.
    const first=u<v?a:b,last=u<v?b:a;
    const start=t.slice(first,first+3).join(','),end=t.slice(last,last+3).join(','),key=start+'|'+end;
    const pair=pairs.get(key)??{left,right,start,end,base:0,wall:0,count:0};
    pair.count++;
    if((!faces||faces.has(id))&&Math.abs(t[c+2]-floor)<=eps&&sign*(t[c+axis]-edge)<-eps)pair.base=Math.sign(v-u);
    if(Math.abs(t[c+axis]-edge)<=eps&&t[c+2]<floor-eps)pair.wall=Math.sign(v-u);
    pairs.set(key,pair);
   }
  }
  let cursor;
  for(const pair of [...pairs.values()].sort((a,b)=>a.left-b.left)){
   const joined=cursor?pair.start===cursor.end:Math.abs(pair.left-lo)<=eps;
   if(pair.count!==2||!pair.base||pair.base!==-pair.wall||!joined){cursor=null;break;}
   cursor=pair;
  }
  if(cursor&&Math.abs(cursor.right-hi)<=eps)ends.push({edge,sign});
  else progress({message:'Abertura do rasgo não confirmada. O percurso permanece contido nessa borda. Confira o material restante.'});
 }
 return ends.length?{axis,across,lo,hi,ends,length:max[axis]-min[axis]}:null;
}

// Leave the original pocket mask, seams, leads and arcs intact. Branch from
// an existing cut and return at feed, never plunge at a new XY position.
function clearContourEnds(slot,p,z,origin,paths,pathArcs,anchor,boundary,protectedLevel,wallLevel,fixtures){
 const {axis,across,lo,hi,ends,length}=slot,r=p.diameter/2,guard=r+p.allowance+.003;
 const tolerance=p.meshTolerance??.1,inset=guard+.001,span=hi-lo-2*inset;
 const blocked='Não foi possível verificar a cobertura da extremidade aberta do rasgo. Confira paredes, ferramenta, fixadores e tolerância.';
 const row=paths[0],index=row.indexOf(anchor);
 if(index<0||span<0||length<2*inset)throw Error(blocked);
 const count=Math.ceil(span/p.step),round=q=>contourRounded(q,origin);
 checkRoughingSteps((count+1)*3*ends.length);
 const start=round(anchor),extra=[];
 let from=start;
 const move=(to,exit=false)=>{
  if(Math.abs(to[2]-z)>1e-9||(!exit&&boundary.segmentClearance(from,to)<guard-1e-9)||
     protectedLevel.segmentClearance(from,to)<guard-1e-9||wallLevel&&wallLevel.segmentClearance(from,to)<guard-1e-9||
     fixtures&&!fixtures.segmentClear(from,to))throw Error(blocked);
  extra.push(to);from=to;
 };
 for(const {edge,sign} of ends){
  const point=(s,v)=>round(axis===0?[edge+sign*s,v,z]:[v,edge+sign*s,z]);
  let previous;
  for(let i=0;i<=count;i++){
   const v=lo+inset+(count?span*i/count:0);
   const inside=point(-Math.min(length/2,2*inset),v),outside=point(r+.001,v),y=inside[across];
   // On the rounded path every disk crosses the stock edge. The two
   // extreme disks reach the allowance and adjacent intervals overlap.
   if(sign*(outside[axis]-edge)<r||sign*(inside[axis]-edge)>-guard||
      Math.abs(outside[across]-y)>1e-9||Math.min(y-lo,hi-y)<guard-1e-9||
      i===0&&y-lo>r+p.allowance+tolerance||i===count&&hi-y>r+p.allowance+tolerance||
      i>0&&(!(y>previous)||y-previous>2*r))throw Error(blocked);
   move(inside);move(outside,true);move(inside,true);previous=y;
  }
  move(start);
 }
 const tail=row.splice(index+1);
 for(const q of extra)row.push(q);
 for(const q of tail)row.push(q);
 for(const arc of pathArcs[0])if(arc.start>=index){arc.start+=extra.length;arc.end+=extra.length;}
}

export function generateContours2D(model,p,{area,grid,origin,limits,selection,startPosition=null,previousOperations=[],progress=()=>{},onContourProgress=null,wallClearance=null,cutZ=null,allowEmpty=false,pocketLeads=null,pocketId=0,fixtureObstacles=null,sidePlan={}}){
 validateAdaptiveGeometryOptions(p);
 if(!['flat','bull','tapered-flat'].includes(p.tool))throw Error('Fresa incompatível. Use uma fresa de topo reto ou outro perfil compatível com esta operação.');
 if(!area)throw Error('Selecione uma face, uma cavidade ou a silhueta para gerar Desbaste 2D.');
 if(!Number.isFinite(p.step)||p.step<=0||p.step>p.diameter*.8)throw Error('Passo lateral deve ser positivo e no máximo 80% do diâmetro.');
 const report=onContourProgress??(fraction=>progress({message:'Calculando as camadas do Desbaste 2D…',fraction}));
 const wallGuard=wallClearance??createPlanarWallClearance(model,p,{previousOperations,progress});
 const heightMode=cutZ===null?p.contourHeight??'previous':'lower',hasPrevious=heightMode==='previous'&&Number.isFinite(p.contourPreviousZ),surfaceHeight=heightMode==='surface'||heightMode==='previous'&&!hasPrevious;
 if(!['previous','surface','lower'].includes(heightMode))throw Error('Escolha a referência de altura dos contornos.');
 const heightSource={mode:hasPrevious?'previous':surfaceHeight&&heightMode==='previous'?'surface-fallback':heightMode,...(hasPrevious?{previousZ:p.contourPreviousZ,previousName:p.contourPreviousName??''}:{})};
 const cavities=p.areaMode==='cavity'?selectedCavities(p):[];
 if(surfaceHeight&&cavities.length>1){
  // Each opening keeps its own automatic Z. Different heights always retract;
  // same-height links are certified against the selected union and the STL.
  const results=[],paths=[],pathArcs=[],passIndices=[],cavityIndices=[],pending=cavities.map((cavity,index)=>({cavity,index})),heightGroups=[];let position=startPosition;
  for(const cavity of cavities)if(!heightGroups.some(height=>Math.abs(height-cavity.planeZ)<1e-8))heightGroups.push(cavity.planeZ);
  while(pending.length){
   // Preserve the first encountered height group. Within that group, finish
   // the nearest cavity completely before choosing the next one.
   const height=heightGroups.find(value=>pending.some(item=>Math.abs(item.cavity.planeZ-value)<1e-8));let chosen=pending.findIndex(item=>Math.abs(item.cavity.planeZ-height)<1e-8),best=Infinity;
   if(position)for(let i=0;i<pending.length;i++)if(Math.abs(pending[i].cavity.planeZ-height)<1e-8){let distance=Infinity;for(const loop of pending[i].cavity.loops)for(const point of loop)distance=Math.min(distance,Math.hypot(point[0]-position[0],point[1]-position[1]));if(distance<best){best=distance;chosen=i;}}
   const {index}=pending.splice(chosen,1)[0];
   const child={...p,areaCavities:[cavities[index]],areaCavity:undefined};let result;
   try{result=generateContours2D(model,child,{area:buildArea(model,{...child,resolution:area.h},true),grid,origin,limits,startPosition:position,previousOperations,progress,onContourProgress:part=>report((results.length+part)/cavities.length),wallClearance:wallGuard,pocketLeads,pocketId:index+1});}
   catch(error){throw Error('Cavidade '+(index+1)+': '+error.message);}
   results.push(result);cavityIndices.push(index+1);for(const row of result.paths)paths.push(row);pathArcs.push(...result.pathArcs);passIndices.push(...result.contours.passIndices);position=paths.at(-1)?.at(-1)??position;
  }
  const first=results[0],zs=[...new Set(results.map(result=>result.contours.z))],contours={...first.contours,zs,passes:Math.max(...results.map(result=>result.contours.passes)),loops:paths.length,passIndices,cavities:results.map((result,index)=>({index:cavityIndices[index],z:result.contours.z,passes:result.contours.passes,loops:result.contours.loops})),optimization:{orderedContours:paths.length,arcs:pathArcs.reduce((n,row)=>n+row.length,0),rapidXYBefore:results.reduce((n,result)=>n+result.contours.optimization.rapidXYBefore,0),rapidXYAfter:contourTravel(paths,startPosition)}};
  const merged={...first,paths,pathArcs,p,area,contours};
  const unionSelection=createSelectionGeometry(model,p),unionGeometry=createAdaptiveGeometry(model,p),boundaries=new Map();
  const direct=contourLinks(paths,p,origin,height=>{
   if(!boundaries.has(height)){const level=unionGeometry.level(height+.002);boundaries.set(height,wallGuard.wrap({segmentClearance(a,b){return Math.min(unionSelection.segmentClearance(a,b),level.segmentClearance(a,b));}},height));}
   return boundaries.get(height);
  });
  merged.pathDirectLinks=direct.links;contours.heightSource=heightSource;contours.offsetPasses=Math.max(...results.map(result=>result.contours.offsetPasses));
  contours.optimization.directLinks=direct.count;contours.optimization.directDistance=direct.distance;contours.optimization.rapidXYAfter=Math.max(0,contourTravel(paths,startPosition)-direct.distance);
  let pathOffset=0;contours.residualPathIndices=results.flatMap(result=>{const indices=result.contours.residualPathIndices.map(index=>index+pathOffset);pathOffset+=result.paths.length;return indices;});
  contours.coverage={method:'whole-cell-swept-cutter',resolution:Math.max(...results.map(result=>result.contours.coverage.resolution))};
  for(const key of ['cells','checkedCells','residualPaths','remainingCells'])contours.coverage[key]=results.reduce((sum,result)=>sum+result.contours.coverage[key],0);
  if(first.mesh){
   const meshes=results.map(result=>result.mesh),mesh={...first.mesh};
   for(const key of ['projectedPoints','subdivisions','simplifiedPoints','refinedContours','unrefinedContours','emittedRefinedContours','emittedFallbackContours'])mesh[key]=meshes.reduce((sum,item)=>sum+item[key],0);
   mesh.minSegmentLength=Math.min(...meshes.map(item=>item.minSegmentLength));mesh.maxSegmentLength=Math.max(...meshes.map(item=>item.maxSegmentLength));mesh.testedChordError=Math.max(...meshes.map(item=>item.testedChordError));
   for(const key of ['selection','geometry']){const records=meshes.map(item=>item[key]),stats={...records[0]};for(const property of Object.keys(stats))if(typeof stats[property]==='number')stats[property]=property==='sourceTriangles'?Math.max(...records.map(item=>item[property])):records.reduce((sum,item)=>sum+item[property],0);mesh[key]=stats;}
   merged.mesh=mesh;
  }
  contours.wallClearance=wallGuard.summary();merged.restStock=wallGuard.stock();return merged;
 }
 let surface=0;
 if(surfaceHeight&&p.areaMode==='faces'){
  const indices=p.areaFaces??[];surface=model.triangles[indices[0]]?.[2];
  if(!Number.isFinite(surface)||indices.some(i=>[2,5,8].some(k=>Math.abs(model.triangles[i][k]-surface)>1e-5)))throw Error('Altura automática exige faces horizontais na mesma altura. Selecione uma face plana ou escolha Linha inferior.');
 }
 if(surfaceHeight&&p.areaMode==='cavity'){
  surface=cavities[0]?.planeZ;
  if(!Number.isFinite(surface))throw Error('Selecione a silhueta da cavidade para usar a altura da abertura.');
 }
 const base=hasPrevious?p.contourPreviousZ:heightMode==='lower'?limits.bottom:surface,oz=origin.position[2],target=cutZ??(hasPrevious?Math.max(limits.bottom,Math.min(limits.top,base+p.allowance)):base+p.allowance);let z=oz+Math.ceil((target-oz)*1000-1e-8)/1000;
 if(hasPrevious&&z>limits.top)z=oz+Math.floor((limits.top-oz)*1000+1e-8)/1000;
 if(surfaceHeight&&p.areaMode==='cavity'){
  // A cavity opening at the upper limit can straddle the 0.001 mm G54
  // grid. Keep a one-quantum tie inside the band, never above its top.
  // Larger height mismatches still fail below; model clearance is checked
  // at the resulting Z by the same grid/exact geometry as every contour.
  const inwardTop=oz+Math.floor((limits.top-oz)*1000+1e-8)/1000;
  if(z>inwardTop&&z-inwardTop<=.001+1e-8)z=inwardTop;
 }
 if(z<limits.bottom-1e-8||z>limits.top+1e-8)throw Error('A altura do acabamento com sobremetal está fora das linhas superior e inferior. Ajuste as alturas.');
 const cutRadius=planarCutRadius(p,z);
 const adaptive=p.meshMode==='adaptive',outside=p.areaMode==='silhouette'&&p.silhouetteSide==='outside',wallLevel=wallGuard.level(z),exact=adaptive||outside||!!wallLevel,tolerance=p.meshTolerance??.1;
 const selected=selection??createSelectionGeometry(model,p),protectedGeometry=!outside?createAdaptiveGeometry(model,p):null;
 // The equal-height face itself is allowed at this constant tip Z. The
 // shared oracle's 0.002 axial roughing guard is canceled for this strategy.
 const protectedLevel=protectedGeometry?protectedGeometry.level(z+.002):null;
 const modelBoundary=outside?selected:{query(x,y){const a=selected.query(x,y),b=protectedLevel.query(x,y);return a.distance<=b.distance?a:b;},segmentClearance(a,b){return Math.min(selected.segmentClearance(a,b),protectedLevel.segmentClearance(a,b));}},boundary=wallGuard.wrap(modelBoundary,z);
 const meshStats={projectedPoints:0,subdivisions:0,simplifiedPoints:0,refinedContours:0,unrefinedContours:0,emittedRefinedContours:0,emittedFallbackContours:0,minSegmentLength:Infinity,maxSegmentLength:0,testedChordError:0};
 const h=area.h,nx=area.nx+2,ny=area.ny+2,mask=new Uint8Array(nx*ny);
 const gridOffset=(area.gridY??0)*grid.nx+(area.gridX??0);
 for(let y=0;y<area.ny;y++)for(let x=0;x<area.nx;x++)if(area.rawMask[y*area.nx+x]&&(model.dxf||outside||grid.cells[gridOffset+y*grid.nx+x]+p.allowance<=z+1e-8)){
  if(wallLevel){
   const px=(area.x0??0)+(x+.5)*h,py=(area.y0??0)+(y+.5)*h,required=cutRadius+p.allowance+.003;
   if(modelBoundary.query(px,py).distance>=required&&wallLevel.query(px,py).distance<required)wallLevel.recordExcluded(h*h);
   if(!wallLevel.allowsMask(px,py))continue;
  }
  mask[(y+1)*nx+x+1]=1;
 }
 report(.1);
 const pocket=createPocketKernel(mask,nx,ny,h);
 let field,maximum=pocket?.maximum??0;
 if(!pocket){
  field=squaredBoundaryDistance(mask,nx,ny);
  for(let i=0;i<field.length;i++){field[i]=Math.sqrt(field[i])*h;maximum=Math.max(maximum,field[i]);}
 }
 // Distance samples can overestimate distance between grid nodes. Two cell
 // diagonals conservatively cover interpolation, cell size and NC rounding.
 const extra=Math.SQRT2*h+.003,start=cutRadius+p.allowance+extra,paths=[],groups=[];let actualPasses=0;
 const passCount=Math.ceil(Math.max(0,maximum-start)/p.step);
 checkRoughingSteps(passCount);
 let previousLevel=-Infinity;
 for(let pass=0;start+pass*p.step<maximum;pass++){
  if(pass%Math.max(1,Math.ceil(passCount/50))===0)report(.2+.5*pass/passCount);
  const level=start+pass*p.step;
  checkRoughingSteps(pass+1,level>previousLevel);
  previousLevel=level;
  const loops=pocket?pocket.level(level,area.x0,area.y0):contourIsolines(field,nx,ny,h,level).map(loop=>loop.map(([x,y])=>[x+(area.x0??0),y+(area.y0??0)]));
  if(!loops.length)break;actualPasses++;
  const fronts=[];groups.push({offset:pass*p.step,fronts});
  for(const loop of loops){
   let xy=loop,refined=null;
   if(exact){
    refined=refineAdaptiveContour({points:loop,closed:true},boundary,cutRadius+p.allowance+tolerance*.5+.004+pass*p.step,tolerance,Math.max(4*h,2*tolerance),meshStats);
    const clear=row=>{for(let i=1;i<row.length;i++)if(boundary.segmentClearance(row[i-1],row[i])<cutRadius+p.allowance+.003)return false;return true;};
    if(refined&&refined.length>3&&clear(refined)){xy=refined;meshStats.emittedRefinedContours++;}
    else{meshStats.emittedFallbackContours++;if(!clear(loop))throw Error('Não foi possível certificar um contorno na área selecionada. Reduza a malha de apoio ou selecione outra região.');}
   }
   const row=xy.map(([x,y])=>[x,y,z]);paths.push(row);fronts.push({points:row,closed:true,pass});
  }
 }
 const rapidXYBefore=contourTravel(paths,startPosition),ordered=[],passIndices=[];let position=sidePlan.seam??startPosition;
 visitAdaptiveFronts(groups,()=>position,front=>{const row=contourNearestSeam(front.points,position);if(pocketLeads?.reverse)row.reverse();ordered.push(row);passIndices.push(front.pass);position=row.at(-1);},2*h);
 paths.length=0;for(const row of ordered)paths.push(row);
 const slot=paths.length&&contourOpenEnds(model,p,selected,z,progress);
 let prefix=null;
 if(paths.length&&!slot&&!pocketLeads&&!wallLevel){
  if(!('entry' in sidePlan))sidePlan.entry=createFaceSideEntry(model,p,limits,q=>contourRounded(q,origin),fixtureObstacles,selected);
  if(sidePlan.entry){
   const row=paths[0],n=row.length-1,stride=Math.max(1,Math.ceil(n/128));
   for(let i=0;i<n;i+=stride){
    prefix=sidePlan.entry(row[i],protectedLevel);
    if(prefix){sidePlan.seam=row[i];paths[0]=contourNearestSeam(row,row[i]);break;}
   }
  }
 }
 pocketLeads?.prepare({paths,area,mask,nx,cutRadius,boundary,round:q=>contourRounded(q,origin)});
 // Fitting an arc is optional: failure keeps the accepted source polyline.
 // Both the arc capsule and its coordinate rounding need the same certificate.
 let arcEnabled=true;
 const pathArcs=paths.map(row=>{
  if(!arcEnabled)return [];
  try{return fitMach3Arcs(row,origin,adaptive?tolerance:.08,({points,sagitta})=>{
   for(let i=1;i<points.length;i++)if(boundary.segmentClearance(points[i-1],points[i])<cutRadius+p.allowance+.003+sagitta)return false;return true;
  });}
  catch{arcEnabled=false;return [];}
 });
 report(.8);
 const residual=contourResidual(paths,pathArcs,area,p,origin,z,boundary,pocket),residualPathIndices=contourInsertResidual(paths,pathArcs,passIndices,residual.rows,p,origin,boundary,actualPasses,pocket);
 if(!paths.length&&allowEmpty&&!wallLevel)return null;
 if(!paths.length)throw Error(wallLevel?'Não há área livre para a haste acima do corte útil nessa altura. Desbaste o material restante nas paredes antes do Desbaste 2D ou selecione uma ferramenta com corte útil suficiente.':'A fresa não cabe na área nessa altura. Confira o diâmetro, a face e a altura do acabamento.');
 // Keep the certified clearing strokes and all their indices. Only extend
 // the exposed ends of a pocket after its residual passes have been inserted.
 // Capture an interior vertex before leads are attached. Arc endpoints
 // are valid, but a sampled vertex inside an exported arc is not.
 const anchor=slot?paths[0][pathArcs[0][0]?.start===0?pathArcs[0][0].end:1]:null;
 pocketLeads?.layer({paths,pathArcs,area,mask,nx,z,pocketId,cutRadius,boundary,round:q=>contourRounded(q,origin)});
 if(slot)clearContourEnds(slot,p,z,origin,paths,pathArcs,anchor,boundary,protectedLevel,wallLevel,fixtureObstacles);
 const direct=contourLinks(paths,p,origin,()=>boundary);
 // Keep proven in-cut links. Independent contours can use their own
 // exterior approach without moving the end of any preceding stroke.
 if(!slot&&!pocketLeads&&!wallLevel&&sidePlan.entry)for(let i=0;i<paths.length;i++){
  if(direct.links[i])continue;
  const entry=i===0?prefix:sidePlan.entry(paths[i][0],protectedLevel);
  if(!entry)continue;
  paths[i]=entry.concat(paths[i]);
  for(const arc of pathArcs[i]){arc.start+=entry.length;arc.end+=entry.length;}
 }
 report(1);
 if(adaptive){meshStats.minSegmentLength=Infinity;meshStats.maxSegmentLength=0;for(const row of paths)for(let i=1;i<row.length;i++){const length=Math.hypot(row[i][0]-row[i-1][0],row[i][1]-row[i-1][1]);if(length>1e-8){meshStats.minSegmentLength=Math.min(meshStats.minSegmentLength,length);meshStats.maxSegmentLength=Math.max(meshStats.maxSegmentLength,length);}}}
 return {paths,pathArcs,pathDirectLinks:direct.links,p,modelSize:model.size,origin,limits,area,restStock:wallGuard.stock(),stockEnvelope:limits.assumesClearedAbove?grid:undefined,contours:{z,heightSource,wallClearance:wallGuard.summary(),passes:actualPasses+(residual.rows.length?1:0),offsetPasses:actualPasses,automaticPasses:true,loops:paths.length,resolution:h,approximationMargin:extra,passIndices,residualPathIndices,coverage:residual.stats,optimization:{orderedContours:paths.length,arcs:pathArcs.reduce((n,row)=>n+row.length,0),rapidXYBefore,rapidXYAfter:Math.max(0,contourTravel(paths,startPosition)-direct.distance),directLinks:direct.count,directDistance:direct.distance}},...(adaptive?{mesh:{mode:'adaptive',tolerance,method:'exact-selection-contours',coarseResolution:h,...meshStats,minSegmentLength:Number.isFinite(meshStats.minSegmentLength)?meshStats.minSegmentLength:0,selection:{...selected.stats},geometry:{...(protectedGeometry?.stats??{kind:'filled-silhouette-protection',sourceTriangles:model.triangles.length})},limitations:['coarse-region-discovery']}}:{})};
}
// Reuse the same clearance solver for vector pockets and mesh cavities.
export function dxfPocketParameters(model,p){
 const {loops}=resolveProfileGeometry(model,{...p,profileOffsetEnabled:false});
 const areaCavities=loops.map(source=>{
  const loop=source.map(point=>point.map((value,i)=>Math.max(0,Math.min(model.size[i],value))));
  const min=[Infinity,Infinity],max=[-Infinity,-Infinity];
  for(const point of loop)for(let i=0;i<2;i++){min[i]=Math.min(min[i],point[i]);max[i]=Math.max(max[i],point[i]);}
  return {loops:[loop.slice(0,-1)],bounds:{min,max},seed:closedProfileSeed(loop),planeZ:0};
 });
 return {...p,areaMode:'cavity',areaCavities};
}

export function cadPocketParameters(model,p){
 const floors=p.operation==='contours2d'&&p.cadPockets!==undefined?p.cadPockets:[p.cadPocket];
 if(model.dxf||!Array.isArray(floors)||!floors.length||floors.length>1000||
    floors.some(floor=>!floor||!Number.isFinite(floor.planeZ)||floor.planeZ>=0||!Array.isArray(floor.loops)||!floor.loops.length||!floor.matchKey)||
    new Set(floors.map(floor=>floor.matchKey)).size!==floors.length||
    (p.cadPocket&&floors[0].matchKey!==p.cadPocket.matchKey))throw Error('Selecione um fundo plano do STEP antes de calcular.');
 return {...p,areaMode:'cavity',areaCavities:floors};
}

export function cadPocketTarget(p,limits){
 return Math.max(limits.bottom,p.cadPocket.planeZ+p.allowance);
}

function contourDepthPlan(model,p,limits,oz){
 const start=Math.ceil((limits.stockTop-oz)*1000-1e-8);
 const requested=model.dxf&&p.contourDepthMode==='fixed'?limits.stockTop-p.contourDepth:limits.bottom;
 if(!Number.isFinite(requested)||requested<limits.bottom-1e-8)throw Error('A profundidade fixa excede o limite inferior de usinagem.');
 const finalZ=p.areaMode==='cad-pocket'?cadPocketTarget(p,limits):requested+(model.dxf?0:p.allowance);
 const target=Math.ceil((finalZ-oz)*1000-1e-8);
 const step=Math.floor((p.contourMultiLayer?p.depth:p.flute)*1000+1e-8);
 if(target>=start)throw Error('A profundidade selecionada não deixa material para usinar.');
 if(!p.contourMultiLayer&&start-target>step)throw Error('A profundidade excede o Corte útil. Ative Múltiplas passadas ou ajuste a profundidade.');
 const count=Math.ceil((start-target)/step);
 if(!Number.isSafeInteger(count)||count>2000)throw Error('Quantidade de passadas verticais fora do intervalo permitido.');
 return {start,target,step,count};
}

// Keep the global stock grid and G54 origin. Restrict the expensive distance
// field and coverage audit to the selected component, not the empty space
// between pockets. A mask from the union alone cannot protect nested islands.
function contourPocketWindow(model,parameters,area){
 const {h}=area,selection=createCavityGeometry(model,parameters);
 const bounds=parameters.areaCavities.map(c=>c.bounds);
 const gridX=Math.floor(Math.min(...bounds.map(b=>b.min[0]))/h);
 const gridY=Math.floor(Math.min(...bounds.map(b=>b.min[1]))/h);
 const nx=Math.min(area.nx,Math.ceil(Math.max(...bounds.map(b=>b.max[0]))/h))-gridX;
 const ny=Math.min(area.ny,Math.ceil(Math.max(...bounds.map(b=>b.max[1]))/h))-gridY;
 const rawMask=new Uint8Array(nx*ny),diagonal=h*Math.SQRT2/2;
 for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
  if(area.rawMask[(gridY+y)*area.nx+gridX+x]&&selection.query((gridX+x+.5)*h,(gridY+y+.5)*h).distance>=diagonal+1e-9)rawMask[y*nx+x]=1;
 }
 return {selection,area:{mode:'cavity',h,gridX,gridY,x0:gridX*h,y0:gridY*h,nx,ny,rawMask,mask:rawMask}};
}

// A projection can contain several disconnected pockets, even when the
// selected silhouette itself is a single rectangle. At each descent the
// accessible footprint can shrink or split, but never merge. Label the
// components before cutting so a sibling cannot lend its shank clearance.
function contourPocketRegions(model,p,area,grid,z){
 const {h,nx,ny,rawMask,gridX=0,gridY=0,x0=0,y0=0}=area;
 const outside=area.silhouetteSide==='outside';
 const cells=new Uint8Array(rawMask.length),queue=new Int32Array(cells.length);
 const radius=planarCutRadius(p,z)+p.allowance;
 // The residual audit may use a finer pitch than the support grid. A
 // partially blocked coarse cell can still contain a valid cutter centre.
 // Keep such cells unless the model proves every point is too close.
 let level,checks=0;
 function mayContainResidual(x,y){
  if(radius>=Math.SQRT2*h)return false;
  const n=Math.ceil(h/radius),pitch=h/n,limit=radius-pitch*Math.SQRT1_2;
  checks+=n*n;
  if(checks>1500000)throw Error('A verificação de cobertura excede 1,5 milhão de células. Reduza a região ou use uma fresa maior.');
  level??=createAdaptiveGeometry(model,p).level(z+.002);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++)
   if(level.query(x0+x*h+(i+.5)*pitch,y0+y*h+(j+.5)*pitch).distance>=limit)return true;
  return false;
 }
 for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
  const k=y*nx+x;
  if(rawMask[k]&&(outside||grid.cells[(gridY+y)*grid.nx+gridX+x]+p.allowance<=z+1e-8||mayContainResidual(x,y)))cells[k]=1;
 }
 const parts=[];
 let end=0;
 function enqueue(k){if(cells[k]){cells[k]=0;queue[end++]=k;}}
 for(let k=0;k<cells.length;k++)if(cells[k]){
  let left=nx,right=0,bottom=ny,top=0;
  const first=end;
  enqueue(k);
  for(let read=first;read<end;read++){
   const i=queue[read],x=i%nx,y=Math.floor(i/nx);
   left=Math.min(left,x);right=Math.max(right,x);bottom=Math.min(bottom,y);top=Math.max(top,y);
   if(x>0)enqueue(i-1);
   if(x+1<nx)enqueue(i+1);
   if(y>0)enqueue(i-nx);
   if(y+1<ny)enqueue(i+nx);
  }
  parts.push({left,bottom,width:right-left+1,height:top-bottom+1,first,end});
 }
 if(!parts.length)return [];
 if(parts.length===1)return null;
 // Only bound the distance field. Keep the exact selection, holes, model
 // coordinates and global stock grid. Overlapping boxes must not share cells.
 return parts.map(({left,bottom,width,height,first,end})=>{
  const mask=new Uint8Array(width*height),x=x0+left*h,y=y0+bottom*h;
  for(let i=first;i<end;i++){
   const k=queue[i];
   mask[(Math.floor(k/nx)-bottom)*width+k%nx-left]=1;
  }
  return {bounds:{min:[x,y],max:[x+width*h,y+height*h]},
   area:{...area,nx:width,ny:height,gridX:gridX+left,gridY:gridY+bottom,x0:x,y0:y,mask,rawMask:mask}};
 });
}

// Every pocket uses the same boundary, stock, wall, arc and residual checks
// as a single-pocket operation. Only its own earlier layers and any common
// top layers count towards shank clearance, never an unmachined neighbor.
function contourHistory(pass,p,model,context){
 const result={...pass,p,orientation:model.orientation??[0,0,0]};
 return context.pocketLeads?context.pocketLeads.history(result):result;
}
function distinctPocketContours(model,p,context,planningParameters,groups){
 const {limits,origin,progress=()=>{}}=context,oz=origin.position[2],cad=p.areaMode==='cad-pocket';
 const byPocket=p.contourOrder==='cavity',projected=byPocket&&!model.dxf&&!cad;
 const pending=groups?groups.map(indices=>{
  const areaCavities=indices.map(i=>planningParameters.areaCavities[i]);
  const local=cad?{...p,cadPocket:areaCavities[0]}:p;
  const plan=contourDepthPlan(model,local,limits,oz);
  const params={...planningParameters,areaCavity:undefined,areaCavities};
  return {...plan,params,bounds:areaCavities.map(c=>c.bounds),index:indices[0]+1,indices,done:0,loops:0,previousOperations:[...(context.previousOperations??[])]};
 }):[{...contourDepthPlan(model,p,limits,oz),params:planningParameters,index:1,indices:[],done:0,loops:0,
  window:{area:context.area,selection:context.selection},previousOperations:[...(context.previousOperations??[])]}];
 let nextIndex=groups?planningParameters.areaCavities.length+1:2;
 const total=pending.reduce((count,job)=>count+job.count,0);
 const targetZ=oz+pending.reduce((lowest,job)=>Math.min(lowest,job.target),Infinity)/1000;
 const nextZ=job=>oz+Math.max(job.target,job.start-(job.done+1)*job.step)/1000;
 const paths=[],pathArcs=[],pathDirectLinks=[],passIndices=[],residualPathIndices=[],sequence=[],depths=new Map(),cavities=[];
 let first=null,current=null,completed=0,passes=0,offsetPasses=0,wall=null,coverage=null;
 let directLinks=0,directDistance=0,rapidXYBefore=0;
 while(pending.length){
  const position=paths.at(-1)?.at(-1);
  if(!current||!byPocket){
   // Preserve the first pick. At each transfer choose the nearest eligible
   // opening; in layer mode finish all higher levels before a deeper one.
   let best=Infinity,highest=-Infinity;
   for(const job of pending){
    // Finish children of a shared upper layer before leaving that pocket.
    const z=byPocket?(job.generation??0):nextZ(job);
    if(z<highest)continue;
    let distance=0;
    if(position){
     distance=Infinity;
     for(const {min,max} of job.bounds){
      const dx=Math.max(min[0]-position[0],0,position[0]-max[0]),dy=Math.max(min[1]-position[1],0,position[1]-max[1]);
      distance=Math.min(distance,dx*dx+dy*dy);
     }
    }
    if(z>highest||distance<best){current=job;best=distance;highest=z;}
   }
  }
  const job=current,z=nextZ(job),weight=job.weight??1;
  job.window??=contourPocketWindow(model,job.params,context.area);
  const scan=projected&&job.scannedZ!==z&&!(job.done&&job.window.area.silhouetteSide==='outside');
  const regions=scan?contourPocketRegions(model,job.params,job.window.area,context.grid,z):null;
  if(regions?.length){
   const selection=job.window.selection??createSelectionGeometry(model,job.params);
   pending.splice(pending.indexOf(job),1);
   for(const [i,{area,bounds}] of regions.entries()){
    pending.push({...job,index:i===0?job.index:nextIndex++,bounds:[bounds],window:{area,selection},
     previousOperations:job.previousOperations.slice(),loops:i===0?job.loops:0,firstLayer:i===0?job.firstLayer:job.done,
     generation:(job.generation??0)+1,scannedZ:z,weight:weight/regions.length});
   }
   current=null;
   continue;
  }
  const onContourProgress=part=>progress({message:'Desbaste 2D: camada '+(job.done+1)+'/'+job.count+'…',fraction:(completed+part*weight)/total});
  onContourProgress(0);
  let pass;
  try{
   // An empty section below a finished floor needs no further descent,
   // even if the shank would require a clearance check at that depth.
   const belowFloor=regions?.length===0&&job.done>0;
   if(!belowFloor)pass=generateContours2D(model,job.params,{...context,...job.window,pocketId:job.index,cutZ:z,startPosition:position,
    previousOperations:job.previousOperations,onContourProgress,allowEmpty:!model.dxf&&(job.done>0||job.generation>0||!groups)});
   if(!pass&&cad)throw Error('A fresa não alcançou o fundo CAD nas alturas programadas. Confira a ferramenta e a abertura do bolsão.');
  }catch(error){throw Error('Cavidade '+job.index+': '+error.message);}
  if(pass){
   first??=pass;
   const info=pass.contours,offset=paths.length;
   // A new batch starts with no in-cut link. The ordinary clearance solver
   // and fixture checks apply to the resulting retract/rapid/entry.
   for(let i=0;i<pass.paths.length;i++){
    paths.push(pass.paths[i]);pathArcs.push(pass.pathArcs[i]);passIndices.push(info.passIndices[i]);
    pathDirectLinks.push(i===0?null:pass.pathDirectLinks[i]);
   }
   for(const i of info.residualPathIndices)residualPathIndices.push(offset+i);
   sequence.push({index:job.index,z,firstPath:offset,paths:pass.paths.length});
   depths.set(z,(depths.get(z)??0)+pass.paths.length);
   passes=Math.max(passes,info.passes);offsetPasses=Math.max(offsetPasses,info.offsetPasses);
   directLinks+=info.optimization.directLinks;directDistance+=info.optimization.directDistance;
   rapidXYBefore+=info.optimization.rapidXYBefore;
   if(!wall||info.wallClearance.adjusted||(!wall.active&&info.wallClearance.active))wall=info.wallClearance;
   if(!coverage)coverage={...info.coverage};
   else for(const key of ['cells','checkedCells','residualPaths','remainingCells'])coverage[key]+=info.coverage[key];
   job.loops+=pass.paths.length;job.done++;completed+=weight;job.z=z;
   if(job.done<job.count){
    job.previousOperations.push({name:'Camada '+job.done,result:contourHistory(pass,p,model,context)});
    continue;
   }
  }
  completed+=(job.count-job.done)*weight;
  if(job.loops)cavities.push({index:job.index,indices:job.indices.map(i=>i+1),z:job.z,loops:job.loops,layers:job.done-(job.firstLayer??0)});
  pending.splice(pending.indexOf(job),1);current=null;
 }
 if(!first)throw Error('A fresa não cabe na área nas alturas programadas.');
 const zs=[...depths.keys()].sort((a,b)=>b-a),layers=zs.map(z=>({z,paths:depths.get(z)}));
 const optimization={orderedContours:paths.length,arcs:pathArcs.reduce((n,row)=>n+row.length,0),rapidXYBefore,
  rapidXYAfter:Math.max(0,contourTravel(paths)-directDistance),directLinks,directDistance};
 return {...first,p,area:context.area,paths,pathArcs,pathDirectLinks,contours:{...first.contours,z:zs.at(-1),zs,layers,
  targetZ,cavities,sequence,loops:paths.length,passes,offsetPasses,passIndices,residualPathIndices,wallClearance:wall,coverage,optimization}};
}

export function generateLayeredContours2D(model,p,context,planningParameters=p){
 context={...context,sidePlan:{}};
 const {limits,origin,progress=()=>{}}=context,oz=origin.position[2];
 const cavities=planningParameters.areaMode==='cavity'?selectedCavities(planningParameters):[];
 if(cavities.length>1&&(p.contourOrder==='cavity'||p.areaMode==='cad-pocket')){
  const groups=p.areaMode==='cad-pocket'?cavities.map((_,i)=>[i]):cavityOpeningGroups(cavities);
  if(groups.length>1)return distinctPocketContours(model,p,context,planningParameters,groups);
 }
 if(p.contourOrder==='cavity'&&!model.dxf&&p.areaMode!=='cad-pocket'&&context.area)
  return distinctPocketContours(model,p,context,planningParameters,null);
 const {start,target,step,count}=contourDepthPlan(model,p,limits,oz);
 const layers=[],paths=[],pathArcs=[],pathDirectLinks=[],passIndices=[],residualPathIndices=[],previousOperations=[...(context.previousOperations??[])];
 let first=null,last=null,wallAdjusted=false;
 for(let index=1;index<=count;index++){
  const z=oz+Math.max(target,start-index*step)/1000;
  const onContourProgress=part=>progress({message:'Desbaste 2D: camada '+index+'/'+count+'…',fraction:(index-1+part)/count});
  onContourProgress(0);
  const pass=generateContours2D(model,planningParameters,{...context,cutZ:z,previousOperations,onContourProgress,allowEmpty:!model.dxf,
   startPosition:paths.at(-1)?.at(-1)??null});
  if(!pass){
   if(p.areaMode==='cad-pocket')throw Error('A fresa não alcançou o fundo CAD nas alturas programadas. Confira a ferramenta e a abertura do bolsão.');
   break;
  }
  const offset=paths.length;
  for(const row of pass.paths)paths.push(row);
  for(const arcs of pass.pathArcs)pathArcs.push(arcs);
  for(const link of pass.pathDirectLinks)pathDirectLinks.push(link);
  for(const passIndex of pass.contours.passIndices)passIndices.push(passIndex);
  for(const residualIndex of pass.contours.residualPathIndices)residualPathIndices.push(residualIndex+offset);
  layers.push({z,paths:pass.paths.length});
  first??=pass;last=pass;wallAdjusted||=pass.contours.wallClearance.adjusted;
  if(index<count)previousOperations.push({name:'Camada '+index,result:contourHistory(pass,p,model,context)});
 }
 if(!first)throw Error('A fresa não cabe na área nas alturas programadas.');
 const wall={...last.contours.wallClearance,adjusted:wallAdjusted};
 return {...first,p,paths,pathArcs,pathDirectLinks,contours:{...last.contours,zs:layers.map(layer=>layer.z),layers,targetZ:oz+target/1000,loops:paths.length,passIndices,residualPathIndices,wallClearance:wall}};
}
export function demoContours2D(){
 // Reuse the exact first vertex at closure; sin(2*pi) otherwise leaves a
 // numerical radial slit in this demonstration's projected triangle union.
 const triangles=[],n=128,point=(i,rx,ry,z)=>[32+rx*Math.cos((i%n)*2*Math.PI/n),24+ry*Math.sin((i%n)*2*Math.PI/n),z];
 for(let i=0;i<n;i++){const a=point(i,32,24,0),b=point(i+1,32,24,0),c=point(i+1,14,10,0),d=point(i,14,10,0);triangles.push([...a,...b,...c],[...a,...c,...d]);for(const [u,v] of [[a,b],[d,c]])triangles.push([...u,...v,v[0],v[1],-4],[...u,v[0],v[1],-4,u[0],u[1],-4]);}
 return {size:[64,48,4],triangles};
}
