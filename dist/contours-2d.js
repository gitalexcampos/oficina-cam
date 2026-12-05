import {createSelectionGeometry} from './selection-geometry.js';
import {createAdaptiveGeometry,validateAdaptiveGeometryOptions} from './adaptive-geometry.js';
import {refineAdaptiveContour} from './adaptive-contour-refinement.js';
import {selectedCavities,createCavityGeometry} from './cavity.js';
import {profileSilhouetteLoops} from './profile-2d.js';
import {stockMargins} from './stock.js';
import {buildArea} from './area.js';
import {visitAdaptiveFronts} from './adaptive-order.js';
import {fitMach3Arcs} from './arc-motion.js';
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
// Squared Euclidean distance to an excluded cell, in linear time.
function squaredBoundaryDistance(mask,nx,ny){
 const field=Float64Array.from(mask,v=>v?1e12:0),n=Math.max(nx,ny),f=new Float64Array(n),d=new Float64Array(n),v=new Int32Array(n),z=new Float64Array(n+1);
 const transform=count=>{let k=0;v[0]=0;z[0]=-Infinity;z[1]=Infinity;for(let q=1;q<count;q++){let s;do{s=((f[q]+q*q)-(f[v[k]]+v[k]*v[k]))/(2*(q-v[k]));if(s<=z[k])k--;else break;}while(k>=0);k++;v[k]=q;z[k]=s;z[k+1]=Infinity;}k=0;for(let q=0;q<count;q++){while(z[k+1]<q)k++;d[q]=(q-v[k])**2+f[v[k]];}};
 for(let y=0;y<ny;y++){for(let x=0;x<nx;x++)f[x]=field[y*nx+x];transform(nx);for(let x=0;x<nx;x++)field[y*nx+x]=d[x];}
 for(let x=0;x<nx;x++){for(let y=0;y<ny;y++)f[y]=field[y*nx+x];transform(ny);for(let y=0;y<ny;y++)field[y*nx+x]=d[y];}return field;
}
// Closed isolines of the distance from excluded XY cells. Each closed loop
// retracts before the next: no unverified links across holes or separate faces.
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
 const pad=Math.max(1,p.diameter),sx=mx+pad,sy=my+pad,W=width+2*pad,H=height+2*pad;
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
export function generateContours2D(model,p,{area,grid,origin,limits,selection,startPosition=null}){
 validateAdaptiveGeometryOptions(p);
 if(p.tool!=='flat')throw Error('Acabamento Plano usa fresa de topo reto.');
 if(!area)throw Error('Selecione uma face, uma cavidade ou a silhueta para gerar Acabamento Plano.');
 if(!Number.isInteger(p.contourPasses)||p.contourPasses<1||p.contourPasses>100)throw Error('Passadas XY: informe um inteiro entre 1 e 100.');
 if(!['surface','lower'].includes(p.contourHeight))throw Error('Escolha a referência de altura dos contornos.');
 const cavities=p.areaMode==='cavity'?selectedCavities(p):[];
 if(p.contourHeight==='surface'&&cavities.length>1){
  // Each opening keeps its own automatic Z. A path always retracts before
  // the next, including between cavities at different heights.
  const results=[],paths=[],pathArcs=[],passIndices=[],cavityIndices=[],pending=cavities.map((cavity,index)=>({cavity,index})),heightGroups=[];let points=0,position=startPosition;
  for(const cavity of cavities)if(!heightGroups.some(height=>Math.abs(height-cavity.planeZ)<1e-8))heightGroups.push(cavity.planeZ);
  while(pending.length){
   // Preserve the first encountered height group. Within that group, finish
   // the nearest cavity completely before choosing the next one.
   const height=heightGroups.find(value=>pending.some(item=>Math.abs(item.cavity.planeZ-value)<1e-8));let chosen=pending.findIndex(item=>Math.abs(item.cavity.planeZ-height)<1e-8),best=Infinity;
   if(position)for(let i=0;i<pending.length;i++)if(Math.abs(pending[i].cavity.planeZ-height)<1e-8){let distance=Infinity;for(const loop of pending[i].cavity.loops)for(const point of loop)distance=Math.min(distance,Math.hypot(point[0]-position[0],point[1]-position[1]));if(distance<best){best=distance;chosen=i;}}
   const {index}=pending.splice(chosen,1)[0];
   const child={...p,areaCavities:[cavities[index]],areaCavity:undefined};let result;
   try{result=generateContours2D(model,child,{area:buildArea(model,{...child,resolution:area.h},true),grid,origin,limits,startPosition:position});}
   catch(error){throw Error('Cavidade '+(index+1)+': '+error.message);}
   results.push(result);cavityIndices.push(index+1);for(const row of result.paths){points+=row.length;if(points>350000)throw Error('Contornos excedem 350 mil pontos. Reduza o número de passadas ou aumente a resolução.');paths.push(row);}pathArcs.push(...result.pathArcs);passIndices.push(...result.contours.passIndices);position=paths.at(-1)?.at(-1)??position;
  }
  const first=results[0],zs=[...new Set(results.map(result=>result.contours.z))],contours={...first.contours,zs,passes:Math.max(...results.map(result=>result.contours.passes)),loops:paths.length,passIndices,cavities:results.map((result,index)=>({index:cavityIndices[index],z:result.contours.z,passes:result.contours.passes,loops:result.contours.loops})),optimization:{orderedContours:paths.length,arcs:pathArcs.reduce((n,row)=>n+row.length,0),rapidXYBefore:results.reduce((n,result)=>n+result.contours.optimization.rapidXYBefore,0),rapidXYAfter:contourTravel(paths,startPosition)}};
  const merged={...first,paths,pathArcs,p,area,contours};
  if(first.mesh){
   const meshes=results.map(result=>result.mesh),mesh={...first.mesh};
   for(const key of ['projectedPoints','subdivisions','simplifiedPoints','refinedContours','unrefinedContours','emittedRefinedContours','emittedFallbackContours'])mesh[key]=meshes.reduce((sum,item)=>sum+item[key],0);
   mesh.minSegmentLength=Math.min(...meshes.map(item=>item.minSegmentLength));mesh.maxSegmentLength=Math.max(...meshes.map(item=>item.maxSegmentLength));mesh.testedChordError=Math.max(...meshes.map(item=>item.testedChordError));
   for(const key of ['selection','geometry']){const records=meshes.map(item=>item[key]),stats={...records[0]};for(const property of Object.keys(stats))if(typeof stats[property]==='number')stats[property]=property==='sourceTriangles'?Math.max(...records.map(item=>item[property])):records.reduce((sum,item)=>sum+item[property],0);mesh[key]=stats;}
   merged.mesh=mesh;
  }
  return merged;
 }
 let surface=0;
 if(p.contourHeight==='surface'&&p.areaMode==='faces'){
  const indices=p.areaFaces??[];surface=model.triangles[indices[0]]?.[2];
  if(!Number.isFinite(surface)||indices.some(i=>[2,5,8].some(k=>Math.abs(model.triangles[i][k]-surface)>1e-5)))throw Error('Altura automática exige faces horizontais na mesma altura. Selecione uma face plana ou escolha Linha inferior.');
 }
 if(p.contourHeight==='surface'&&p.areaMode==='cavity'){
  surface=cavities[0]?.planeZ;
  if(!Number.isFinite(surface))throw Error('Selecione a silhueta da cavidade para usar a altura da abertura.');
 }
 const base=p.contourHeight==='lower'?limits.bottom:surface,oz=origin.position[2];let z=oz+Math.ceil((base+p.allowance-oz)*1000-1e-8)/1000;
 if(p.contourHeight==='surface'&&p.areaMode==='cavity'){
  // A cavity opening at the upper limit can straddle the 0.001 mm G54
  // grid. Keep a one-quantum tie inside the band, never above its top.
  // Larger height mismatches still fail below; model clearance is checked
  // at the resulting Z by the same grid/exact geometry as every contour.
  const inwardTop=oz+Math.floor((limits.top-oz)*1000+1e-8)/1000;
  if(z>inwardTop&&z-inwardTop<=.001+1e-8)z=inwardTop;
 }
 if(z<limits.bottom-1e-8||z>limits.top+1e-8)throw Error('A altura do acabamento com sobremetal está fora das linhas superior e inferior. Ajuste as alturas.');
 const adaptive=p.meshMode==='adaptive',outside=p.areaMode==='silhouette'&&p.silhouetteSide==='outside',exact=adaptive||outside,tolerance=p.meshTolerance??.1;
 const selected=exact?(selection??createSelectionGeometry(model,p)):null,protectedGeometry=exact&&!outside?createAdaptiveGeometry(model,p):null;
 // The equal-height face itself is allowed at this constant tip Z. The
 // shared oracle's 0.002 axial roughing guard is canceled for this strategy.
 const protectedLevel=protectedGeometry?protectedGeometry.level(z+.002):null;
 const boundary=outside?selected:exact?{query(x,y){const a=selected.query(x,y),b=protectedLevel.query(x,y);return a.distance<=b.distance?a:b;},segmentClearance(a,b){return Math.min(selected.segmentClearance(a,b),protectedLevel.segmentClearance(a,b));}}:null;
 const meshStats={projectedPoints:0,subdivisions:0,simplifiedPoints:0,refinedContours:0,unrefinedContours:0,emittedRefinedContours:0,emittedFallbackContours:0,minSegmentLength:Infinity,maxSegmentLength:0,testedChordError:0};
 const h=area.h,nx=area.nx+2,ny=area.ny+2,mask=new Uint8Array(nx*ny);
 for(let y=0;y<area.ny;y++)for(let x=0;x<area.nx;x++)if(area.rawMask[y*area.nx+x]&&(outside||grid.cells[y*grid.nx+x]+p.allowance<=z+1e-8))mask[(y+1)*nx+x+1]=1;
 const field=squaredBoundaryDistance(mask,nx,ny);for(let i=0;i<field.length;i++)field[i]=Math.sqrt(field[i])*h;
 // Distance samples can overestimate distance between grid nodes. Two cell
 // diagonals conservatively cover interpolation, cell size and NC rounding.
 const extra=Math.SQRT2*h+.003,start=p.diameter/2+p.allowance+extra,paths=[],groups=[];let actualPasses=0,points=0;
 for(let pass=0;pass<p.contourPasses;pass++){
  const loops=contourIsolines(field,nx,ny,h,start+pass*p.step).map(loop=>loop.map(([x,y])=>[x+(area.x0??0),y+(area.y0??0)]));if(!loops.length)break;actualPasses++;
  const fronts=[];groups.push({offset:pass*p.step,fronts});
  for(const loop of loops){
   let xy=loop,refined=null;
   if(exact){
    refined=refineAdaptiveContour({points:loop,closed:true},boundary,p.diameter/2+p.allowance+tolerance*.5+.004+pass*p.step,tolerance,Math.max(4*h,2*tolerance),meshStats);
    const clear=row=>{for(let i=1;i<row.length;i++)if(boundary.segmentClearance(row[i-1],row[i])<p.diameter/2+p.allowance+.003)return false;return true;};
    if(refined&&clear(refined)){xy=refined;meshStats.emittedRefinedContours++;}
    else{meshStats.emittedFallbackContours++;if(!clear(loop))throw Error('Não foi possível certificar um contorno na área selecionada. Reduza a malha de apoio ou selecione outra região.');}
   }
   const row=xy.map(([x,y])=>[x,y,z]);points+=row.length;if(points>350000)throw Error('Contornos excedem 350 mil pontos. Reduza o número de passadas ou aumente a resolução.');paths.push(row);fronts.push({points:row,closed:true,pass});
  }
 }
 if(!paths.length)throw Error('A fresa não cabe na área nessa altura. Confira o diâmetro, a face e a altura do acabamento.');
 const rapidXYBefore=contourTravel(paths,startPosition),ordered=[],passIndices=[];let position=startPosition;
 visitAdaptiveFronts(groups,()=>position,front=>{const row=contourNearestSeam(front.points,position);ordered.push(row);passIndices.push(front.pass);position=row.at(-1);},2*h);
 paths.length=0;for(const row of ordered)paths.push(row);
 // Arcs are optional. Fixed-grid jobs retain their accepted linear paths when
 // an exact selection boundary is too complex to certify; no new calculation
 // failure or unverified rounding is introduced by this optimization.
 let arcBoundary=boundary,arcEnabled=true;
 const pathArcs=paths.map(row=>{
  if(!arcEnabled)return [];
  try{return fitMach3Arcs(row,origin,adaptive?tolerance:.08,({points,sagitta})=>{
   if(!arcBoundary){const selectedArc=createSelectionGeometry(model,p),levelArc=createAdaptiveGeometry(model,p).level(z+.002);arcBoundary={segmentClearance(a,b){return Math.min(selectedArc.segmentClearance(a,b),levelArc.segmentClearance(a,b));}};}
   for(let i=1;i<points.length;i++)if(arcBoundary.segmentClearance(points[i-1],points[i])<p.diameter/2+p.allowance+.003+sagitta)return false;return true;
  });}
  catch{arcEnabled=false;return [];}
 });
 if(adaptive){meshStats.minSegmentLength=Infinity;meshStats.maxSegmentLength=0;for(const row of paths)for(let i=1;i<row.length;i++){const length=Math.hypot(row[i][0]-row[i-1][0],row[i][1]-row[i-1][1]);if(length>1e-8){meshStats.minSegmentLength=Math.min(meshStats.minSegmentLength,length);meshStats.maxSegmentLength=Math.max(meshStats.maxSegmentLength,length);}}}
 return {paths,pathArcs,p,modelSize:model.size,origin,limits,area,stockEnvelope:limits.assumesClearedAbove?grid:undefined,contours:{z,passes:actualPasses,requestedPasses:p.contourPasses,loops:paths.length,resolution:h,approximationMargin:extra,passIndices,optimization:{orderedContours:paths.length,arcs:pathArcs.reduce((n,row)=>n+row.length,0),rapidXYBefore,rapidXYAfter:contourTravel(paths,startPosition)}},...(adaptive?{mesh:{mode:'adaptive',tolerance,method:'exact-selection-contours',coarseResolution:h,...meshStats,minSegmentLength:Number.isFinite(meshStats.minSegmentLength)?meshStats.minSegmentLength:0,selection:{...selected.stats},geometry:{...(protectedGeometry?.stats??{kind:'filled-silhouette-protection',sourceTriangles:model.triangles.length})},limitations:['coarse-region-discovery']}}:{})};
}
export function demoContours2D(){
 // Reuse the exact first vertex at closure; sin(2*pi) otherwise leaves a
 // numerical radial slit in this demonstration's projected triangle union.
 const triangles=[],n=128,point=(i,rx,ry,z)=>[32+rx*Math.cos((i%n)*2*Math.PI/n),24+ry*Math.sin((i%n)*2*Math.PI/n),z];
 for(let i=0;i<n;i++){const a=point(i,32,24,0),b=point(i+1,32,24,0),c=point(i+1,14,10,0),d=point(i,14,10,0);triangles.push([...a,...b,...c],[...a,...c,...d]);for(const [u,v] of [[a,b],[d,c]])triangles.push([...u,...v,v[0],v[1],-4],[...u,v[0],v[1],-4,u[0],u[1],-4]);}
 return {size:[64,48,4],triangles};
}
