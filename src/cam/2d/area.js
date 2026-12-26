import {samplePlanarField} from '../../geometry/planar-kernel.js';
import {cutterProfile} from '../../tools/cutter.js';
import {createCavityGeometry,selectedCavities} from '../3d/cavity.js';
import {cadFaceSelection,createSelectionGeometry} from '../../geometry/selection-geometry.js';
// XY selection from the actual projected STL triangles. No convex hull:
// concavities and through holes remain excluded.
export function planarFace(model,seed){
 const ts=model.triangles;if(!Number.isInteger(seed)||!ts[seed])throw Error('Selecione uma face válida.');
 const normal=t=>{const u=t.slice(3,6).map((v,i)=>v-t[i]),v=t.slice(6,9).map((v,i)=>v-t[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n);return n.map(v=>v/(l||1));};
 const n=normal(ts[seed]),p=ts[seed];if(Math.abs(n[2])<1e-5)throw Error('Face vertical não tem área usinável na projeção XY. Selecione uma face superior ou inclinada.');
 const key=p=>p.map(v=>Math.round(v*1e6)).join(','),edges=t=>{const v=[key(t.slice(0,3)),key(t.slice(3,6)),key(t.slice(6,9))];return v.map((a,i)=>[a,v[(i+1)%3]].sort().join('|'));};
 const candidates=new Map(),adj=new Map();
 ts.forEach((t,i)=>{const m=normal(t);if(Math.abs(n.reduce((s,v,j)=>s+v*m[j],0))<1-1e-8)return;for(let k=0;k<9;k+=3)if(Math.abs(n.reduce((s,v,j)=>s+v*(t[k+j]-p[j]),0))>1e-5)return;const es=edges(t);candidates.set(i,es);for(const e of es){if(!adj.has(e))adj.set(e,[]);adj.get(e).push(i);}});
 const found=new Set([seed]),queue=[seed];for(let k=0;k<queue.length;k++)for(const e of candidates.get(queue[k])??[])for(const i of adj.get(e)){if(!found.has(i)){found.add(i);queue.push(i);}}
 return [...found];
}
// Display only the exposed edges of the selected STL faces, including holes.
// Shared triangulation diagonals disappear. Machining still uses buildArea's
// conservative union of the full projected triangles, not this display outline.
export function faceOutline(model,indices){
 const edges=new Map(),key=p=>p.map(v=>Math.round(v*1e6)).join(','),lo=[Infinity,Infinity],hi=[-Infinity,-Infinity];
 for(const index of new Set(indices)){
  const t=model.triangles[index];if(!Number.isInteger(index)||!t)throw Error('Seleção de face inválida.');
  const vertices=[t.slice(0,3),t.slice(3,6),t.slice(6,9)];
  for(const v of vertices)for(let axis=0;axis<2;axis++){lo[axis]=Math.min(lo[axis],v[axis]);hi[axis]=Math.max(hi[axis],v[axis]);}
  vertices.forEach((a,i)=>{const b=vertices[(i+1)%3],k=[key(a),key(b)].sort().join('|');if(edges.has(k))edges.get(k).count++;else edges.set(k,{a,b,count:1});});
 }
 return {edges:[...edges.values()].filter(e=>e.count===1).map(e=>[e.a,e.b]),bounds:indices.length?{min:lo,max:hi}:null};
}
export function demoFaces(){
 const triangles=[],rect=(x0,y0,x1,y1,z)=>{triangles.push([x0,y0,z,x1,y0,z,x1,y1,z],[x0,y0,z,x1,y1,z,x0,y1,z]);};
 rect(0,0,40,8,-6);rect(0,24,40,32,-6);rect(0,8,10,24,-6);rect(30,8,40,24,-6);rect(10,8,30,24,0);rect(0,0,40,32,-12);
 const wall=(a,b,lo,hi)=>triangles.push([...a,lo,...b,lo,...b,hi],[...a,lo,...b,hi,...a,hi]);
 const outer=[[0,0],[40,0],[40,32],[0,32]],inner=[[10,8],[30,8],[30,24],[10,24]];for(let i=0;i<4;i++){wall(outer[i],outer[(i+1)%4],-12,-6);wall(inner[i],inner[(i+1)%4],-6,0);}return {size:[40,32,12],triangles};
}
// Decompose the CAD projection into exact trapezoids of the sampled CAD
// trims, with even-odd fill for inner loops. The existing projected union then
// removes seams between selected faces. The display mesh never supplies a trim.
export function cadRegionTriangles(regions){
 const triangles=[];
 for(const {loops} of regions){
  const events=new Map();
  const event=y=>{if(!events.has(y))events.set(y,{add:[],remove:[]});return events.get(y);};
  for(const loop of loops)for(let i=0;i<loop.length;i++){
   let a=loop[i],b=loop[(i+1)%loop.length];
   if(a[1]===b[1])continue;
   if(a[1]>b[1])[a,b]=[b,a];
   const edge={a,b};event(a[1]).add.push(edge);event(b[1]).remove.push(edge);
  }
  const levels=[...events.keys()].sort((a,b)=>a-b),active=new Set();
  const xAt=({a,b},y)=>y===a[1]?a[0]:y===b[1]?b[0]:a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]);
  for(let i=1;i<levels.length;i++){
   const low=levels[i-1],high=levels[i],mid=(low+high)/2,change=events.get(low);
   for(const edge of change.remove)active.delete(edge);
   for(const edge of change.add)active.add(edge);
   const ordered=[...active].sort((a,b)=>xAt(a,mid)-xAt(b,mid));
   if(ordered.length%2)throw Error('A projeção da face CAD está aberta ou é ambígua.');
   for(let j=0;j<ordered.length;j+=2){
    const a=[xAt(ordered[j],low),low,0],b=[xAt(ordered[j+1],low),low,0],
      c=[xAt(ordered[j+1],high),high,0],d=[xAt(ordered[j],high),high,0];
    if(a[0]!==b[0])triangles.push([...a,...b,...c]);
    if(c[0]!==d[0])triangles.push([...a,...c,...d]);
    if(triangles.length>160000)throw Error('Fronteira CAD muito complexa. Selecione menos faces.');
   }
  }
 }
 return triangles;
}
export function buildArea(model,p,rawOnly=false,cadRegions,onBoundary,faceCaps){
 const mode=p.areaMode??'stock';if(!['stock','silhouette','faces','cavity'].includes(mode))throw Error('Área de usinagem inválida.');if(mode==='stock')return null;
 if(mode==='cavity')return buildCavityArea(model,p,rawOnly,onBoundary);
 const cadTrim=p.operation==='parallel'&&mode==='faces'&&p.cadParallelFaces;
 const cadFaces=mode==='faces'&&p.cadFaces!==undefined?cadFaceSelection(model,p.cadFaces):null;
 if(cadFaces&&!cadFaces.projectedIds.length)throw Error('As faces CAD selecionadas não formam uma área no plano XY da montagem.');
 if(cadTrim){
  if(!p.cadParallelFaces.length||cadRegions?.length!==p.cadParallelFaces.length)throw Error('Selecione uma ou mais faces CAD antes de calcular.');
  createCavityGeometry(model,{areaCavities:cadRegions},{checkSeed:false});
  model={...model,triangles:cadRegionTriangles(cadRegions)};
 }
 let indices=cadFaces?.indices??(mode==='silhouette'||cadTrim?model.triangles.map((_,i)=>i):p.areaFaces);
 if(!Array.isArray(indices)||!indices.length||indices.some(i=>!Number.isInteger(i)||!model.triangles[i]))throw Error('Clique em Selecionar faces e escolha uma região da peça.');indices=[...new Set(indices)];
 const h=p.resolution,[w,d]=model.size,nx=Math.ceil(w/h),ny=Math.ceil(d/h);if(!Number.isFinite(h)||h<.02||nx*ny>(rawOnly?170000:80000))throw Error('Seleção excede a malha de 80 mil células. Aumente a resolução (mínimo 0,02 mm).');
 // Form the top-view silhouette once, before visiting support cells. The
 // triangulation order/density must not create transient polygon fragments
 // inside each cell. This union retains holes, concavities and separate faces.
 const geometry=faceCaps?.length
  ?createSelectionGeometry({...model,triangles:model.triangles.concat(faceCaps)},
    {areaMode:'faces',areaFaces:indices.concat(faceCaps.map((_,i)=>model.triangles.length+i))})
  :createSelectionGeometry(model,{...p,areaFaces:indices});
 const rawMask=new Uint8Array(nx*ny),mask=rawOnly?rawMask:new Uint8Array(nx*ny);
 // Keep the sweep inside the sampled CAD boundary with a guard for tessellation.
 const cadGuard=cadFaces?(model.cadTessellationToleranceMM??0):0;
 const radius=rawOnly?0:cutterProfile(p).radius+.003+(cadTrim||cadFaces?.indices.length ? .002 : 0)+cadGuard;
 const field=samplePlanarField(geometry,1,nx,ny,h);
 for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
  const k=y*nx+x,clearance=field?field[k]:geometry.cellClearance(x*h,y*h,(x+1)*h,(y+1)*h);
  if(clearance<cadGuard)continue;
  rawMask[k]=1;
  // The complete center cell plus the cutter disk remains in the silhouette.
  // The .003 margin also covers the exported G54 XY rounding.
  if(!rawOnly&&clearance>=radius)mask[k]=1;
 }
 if(cadFaces&&!rawMask.some(Boolean))throw Error('A projeção das faces CAD é estreita demais para a malha de apoio. Escolha faces adicionais ou use uma malha mais fina.');
 if(!rawOnly&&!mask.some(Boolean))throw Error('A fresa não cabe na área selecionada nesta resolução. Escolha uma área maior, uma fresa menor ou uma resolução mais fina.');
 // Keep the exact same boundary and guards available for optional sweeps
 // during planning, without serializing a geometry index into the result.
 onBoundary?.(geometry,radius);
 return {mode,h,nx,ny,mask,rawMask,selected:cadFaces?.projectedIds.length??(cadTrim?cadRegions.length:indices.length),...(cadTrim||cadFaces?{cad:true}:{})};
}
function buildCavityArea(model,p,rawOnly,onBoundary){
 const geometry=createCavityGeometry(model,p),h=p.resolution,[w,d]=model.size,nx=Math.ceil(w/h),ny=Math.ceil(d/h),limit=rawOnly?170000:80000;
 if(!Number.isFinite(h)||h<.02||nx*ny>limit)throw Error('Silhueta da cavidade excede a malha de '+limit.toLocaleString('pt-BR')+' células. Aumente a resolução (mínimo 0,02 mm).');
 const rawMask=new Uint8Array(nx*ny),mask=rawOnly?rawMask:new Uint8Array(nx*ny),diagonal=h*Math.SQRT2/2,radius=cutterProfile(p).radius+.003;
 // A signed-distance disk enclosing the complete cell certifies its area,
 // even across concave walls or islands smaller than one support cell.
 // The safe mask also contains the full cutter and the NC rounding margin.
 function sample(region,x0,y0,width,height){
  // The native center-grid mode assumes the model origin. For a cropped
  // grid use point sampling starting at its first cell center instead.
  const field=x0||y0?samplePlanarField(region,0,width,height,h,(x0+.5)*h,(y0+.5)*h):samplePlanarField(region,2,width,height,h);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   const k=(y0+y)*nx+x0+x,distance=field?field[y*width+x]:region.query((x0+x+.5)*h,(y0+y+.5)*h).distance;
   if(distance>=diagonal+1e-9)rawMask[k]=1;
   if(!rawOnly&&distance>=diagonal+radius)mask[k]=1;
  }
 }
 // Testing the maximum signed distance against a positive threshold is
 // equivalent to OR-ing the individual tests. Skip the gaps between pockets.
 if(rawOnly&&p.operation==='contours2d'&&p.contourOrder==='cavity'&&geometry.visitRegions){
  geometry.visitRegions((region,{min,max})=>{
   const left=Math.floor(min[0]/h),bottom=Math.floor(min[1]/h);
   sample(region,left,bottom,Math.ceil(max[0]/h)-left,Math.ceil(max[1]/h)-bottom);
  });
 }else sample(geometry,0,0,nx,ny);
 if(!mask.some(Boolean))throw Error(rawOnly?'A silhueta da cavidade não contém células completas nesta resolução. Reduza a malha de apoio ou selecione outra cavidade.':'A fresa não cabe na cavidade nesta resolução. Use uma fresa menor ou uma malha mais fina.');
 const cavities=selectedCavities(p);
 onBoundary?.(geometry,radius);
 return {mode:'cavity',h,nx,ny,mask,rawMask,selected:cavities.length,planeZ:cavities[0].planeZ,planeZs:cavities.map(data=>data.planeZ),islands:cavities.reduce((sum,data)=>sum+data.loops.length-1,0)};
}
export function restrictArea(paths,region,allowEmpty=false){
 if(!region)return paths;const {h,nx,ny,mask}=region,out=[];let count=0;
 for(const row of paths){let run=[];const flush=()=>{if(run.length>1)out.push(run);run=[];};
  for(let k=1;k<row.length;k++){const a=row[k-1],b=row[k],cuts=[0,1];for(let axis=0;axis<2;axis++){const delta=b[axis]-a[axis];if(Math.abs(delta)<1e-12)continue;for(let grid=Math.floor(Math.min(a[axis],b[axis])/h)+1;grid*h<Math.max(a[axis],b[axis])-1e-10;grid++)cuts.push((grid*h-a[axis])/delta);}cuts.sort((a,b)=>a-b);
   const at=t=>a.map((v,i)=>v+(b[i]-v)*t);for(let q=1;q<cuts.length;q++){const lo=cuts[q-1],hi=cuts[q];if(hi-lo<1e-12)continue;const mid=at((lo+hi)/2),i=Math.floor(mid[0]/h),j=Math.floor(mid[1]/h);if(i>=0&&j>=0&&i<nx&&j<ny&&mask[j*nx+i]){const start=at(lo),end=at(hi);if(!run.length)run.push(start);run.push(end);if(++count>350000)throw Error('Seleção excede 350 mil pontos. Aumente a resolução.');}else flush();}
  }flush();
 }if(!out.length&&!allowEmpty)throw Error('Nenhum corte na interseção da área selecionada com os limites de altura.');if(out.reduce((sum,row)=>sum+row.length,0)>350000)throw Error('Seleção excede 350 mil pontos. Aumente a resolução.');return out;
}
