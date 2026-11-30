import {cutterProfile} from './cutter.js';
import {createCavityGeometry,selectedCavities} from './cavity.js';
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
function half(poly,a,b,inside){
 const cross=p=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]),out=[];
 for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length],d=cross(p),e=cross(q),pin=inside?d>=0:d<=0,qin=inside?e>=0:e<=0;if(pin)out.push(p);if(pin!==qin){const t=d/(d-e);out.push([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])]);}}return out;
}
const area=poly=>Math.abs(poly.reduce((s,p,i)=>s+p[0]*poly[(i+1)%poly.length][1]-p[1]*poly[(i+1)%poly.length][0],0))/2;
function subtract(poly,tri){let inside=poly,out=[];for(let i=0;i<3&&inside.length;i++){const a=tri[i],b=tri[(i+1)%3],outside=half(inside,a,b,false);if(outside.length>=3&&area(outside)>1e-12)out.push(outside);inside=half(inside,a,b,true);}return out;}
export function buildArea(model,p,rawOnly=false){
 const mode=p.areaMode??'stock';if(!['stock','silhouette','faces','cavity'].includes(mode))throw Error('Área de usinagem inválida.');if(mode==='stock')return null;
 if(mode==='cavity')return buildCavityArea(model,p,rawOnly);
 let indices=mode==='silhouette'?model.triangles.map((_,i)=>i):p.areaFaces;
 if(!Array.isArray(indices)||!indices.length||indices.some(i=>!Number.isInteger(i)||!model.triangles[i]))throw Error('Clique em Selecionar faces e escolha uma região da peça.');indices=[...new Set(indices)];
 const h=p.resolution,[w,d]=model.size,nx=Math.ceil(w/h),ny=Math.ceil(d/h);if(!Number.isFinite(h)||h<.02||nx*ny>(rawOnly?170000:80000))throw Error('Seleção excede a malha de 80 mil células. Aumente a resolução (mínimo 0,02 mm).');
 const remain=Array.from({length:nx*ny},(_,k)=>{const x=k%nx*h,y=Math.floor(k/nx)*h;return [[[x,y],[x+h,y],[x+h,y+h],[x,y+h]]];});let work=0;
 for(const idx of indices){const t=model.triangles[idx],tri=[[t[0],t[1]],[t[3],t[4]],[t[6],t[7]]],cross=(tri[1][0]-tri[0][0])*(tri[2][1]-tri[0][1])-(tri[1][1]-tri[0][1])*(tri[2][0]-tri[0][0]);if(Math.abs(cross)<1e-12)continue;if(cross<0)[tri[1],tri[2]]=[tri[2],tri[1]];
  const xs=tri.map(v=>v[0]),ys=tri.map(v=>v[1]);for(let j=Math.max(0,Math.floor(Math.min(...ys)/h));j<=Math.min(ny-1,Math.floor(Math.max(...ys)/h));j++)for(let i=Math.max(0,Math.floor(Math.min(...xs)/h));i<=Math.min(nx-1,Math.floor(Math.max(...xs)/h));i++){
   if(++work>(rawOnly?18000000:5000000))throw Error('Contorno complexo para esta resolução. Aumente a resolução.');const k=j*nx+i;if(!remain[k].length)continue;remain[k]=remain[k].flatMap(poly=>subtract(poly,tri));if(remain[k].length>64)throw Error('Malha da seleção muito complexa nesta célula. Ajuste a resolução.');
  }
 }
 const mask=Uint8Array.from(remain,v=>v.length===0?1:0),safe=new Uint8Array(mask.length),r=cutterProfile(p).radius+.003,reach=Math.ceil(r/h)+1;let checks=0;
 if(rawOnly)return {mode,h,nx,ny,mask,rawMask:mask,selected:indices.length};
 // Certify a whole center cell: its closest point to every excluded cell
 // must clear the tool radius. The .003 margin covers G54 XY rounding.
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){if(!mask[j*nx+i])continue;let ok=true;for(let y=j-reach;y<=j+reach&&ok;y++)for(let x=i-reach;x<=i+reach;x++){
  if(++checks>50000000)throw Error('Contenção da fresa muito complexa. Aumente a resolução.');const dx=Math.max(0,Math.abs(x-i)-1)*h,dy=Math.max(0,Math.abs(y-j)-1)*h;if(dx*dx+dy*dy>r*r)continue;if(x<0||y<0||x>=nx||y>=ny||!mask[y*nx+x]){ok=false;break;}
 }safe[j*nx+i]=ok?1:0;}
 if(!safe.some(Boolean))throw Error('A fresa não cabe na área selecionada nesta resolução. Escolha uma área maior, uma fresa menor ou uma resolução mais fina.');
 return {mode,h,nx,ny,mask:safe,rawMask:mask,selected:indices.length};
}
function buildCavityArea(model,p,rawOnly){
 const geometry=createCavityGeometry(model,p),h=p.resolution,[w,d]=model.size,nx=Math.ceil(w/h),ny=Math.ceil(d/h),limit=rawOnly?170000:80000;
 if(!Number.isFinite(h)||h<.02||nx*ny>limit)throw Error('Silhueta da cavidade excede a malha de '+limit.toLocaleString('pt-BR')+' células. Aumente a resolução (mínimo 0,02 mm).');
 const rawMask=new Uint8Array(nx*ny),mask=rawOnly?rawMask:new Uint8Array(nx*ny),diagonal=h*Math.SQRT2/2,radius=cutterProfile(p).radius+.003;
 // A signed-distance disk enclosing the complete cell certifies its area,
 // even across concave walls or islands smaller than one support cell.
 // The safe mask also contains the full cutter and the NC rounding margin.
 for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
  const k=y*nx+x,distance=geometry.query((x+.5)*h,(y+.5)*h).distance;
  if(distance>=diagonal+1e-9)rawMask[k]=1;
  if(!rawOnly&&distance>=diagonal+radius)mask[k]=1;
 }
 if(!mask.some(Boolean))throw Error(rawOnly?'A silhueta da cavidade não contém células completas nesta resolução. Reduza a malha de apoio ou selecione outra cavidade.':'A fresa não cabe na cavidade nesta resolução. Use uma fresa menor ou uma malha mais fina.');
 const cavities=selectedCavities(p);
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
