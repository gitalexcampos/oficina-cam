import {createPlanarIndex,shiftPlanarIndex} from '../../geometry/planar-kernel.js';
// Closed cavity chains from a horizontal section of the original STL. Vertex
// identity is exact: nearby endpoints are never welded to close a mesh gap.
const cavityDetectionBudget=30000000;
function cavityCross(a,b,c){return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);}
function cavityBounds(items){const b={minX:Infinity,minY:Infinity,maxX:-Infinity,maxY:-Infinity};for(const p of items){b.minX=Math.min(b.minX,p.minX);b.minY=Math.min(b.minY,p.minY);b.maxX=Math.max(b.maxX,p.maxX);b.maxY=Math.max(b.maxY,p.maxY);}return b;}
function cavityIndex(items){if(!items.length)return null;const node=cavityBounds(items);if(items.length<=8){node.items=items;return node;}const x=node.maxX-node.minX>=node.maxY-node.minY;items.sort((a,b)=>x?a.minX+a.maxX-b.minX-b.maxX:a.minY+a.maxY-b.minY-b.maxY);const m=items.length>>1;node.left=cavityIndex(items.slice(0,m));node.right=cavityIndex(items.slice(m));return node;}
function cavityBoxesMeet(a,b){return a.minX<=b.maxX&&b.minX<=a.maxX&&a.minY<=b.maxY&&b.minY<=a.maxY;}
function cavityBoxDistance(a,x,y){return Math.max(a.minX-x,0,x-a.maxX)**2+Math.max(a.minY-y,0,y-a.maxY)**2;}
function cavityBoxPair(a,b){return Math.max(a.minX-b.maxX,b.minX-a.maxX,0)**2+Math.max(a.minY-b.maxY,b.minY-a.maxY,0)**2;}
function cavityNearest(a,b,x,y){const dx=b[0]-a[0],dy=b[1]-a[1],q=dx*dx+dy*dy,t=q?Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/q)):0,nearest=[a[0]+t*dx,a[1]+t*dy];return {squared:(x-nearest[0])**2+(y-nearest[1])**2,nearest};}
function cavitySegmentDistance(a,b,c,d){const ux=b[0]-a[0],uy=b[1]-a[1],vx=d[0]-c[0],vy=d[1]-c[1],qx=c[0]-a[0],qy=c[1]-a[1],cross=ux*vy-uy*vx;if(cross!==0){const t=(qx*vy-qy*vx)/cross,u=(qx*uy-qy*ux)/cross;if(t>=0&&t<=1&&u>=0&&u<=1)return 0;}return Math.min(cavityNearest(a,b,...c).squared,cavityNearest(a,b,...d).squared,cavityNearest(c,d,...a).squared,cavityNearest(c,d,...b).squared);}
function cavityInLoop(loop,x,y){let inside=false;for(let i=0,j=loop.length-1;i<loop.length;j=i++){const a=loop[i],b=loop[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside;}
function cavityLoopArea(loop){const origin=loop[0];let sum=0;for(let i=1;i+1<loop.length;i++)sum+=cavityCross(origin,loop[i],loop[i+1]);return sum/2;}
function cavityLoopBounds(loop){return cavityBounds(loop.map(p=>({minX:p[0],minY:p[1],maxX:p[0],maxY:p[1]})));}
function cavityPointInBounds(b,p){return p[0]>=b.minX&&p[0]<=b.maxX&&p[1]>=b.minY&&p[1]<=b.maxY;}
function cavitySegments(loops){const records=[];for(let k=0;k<loops.length;k++){const loop=loops[k];for(let i=0;i<loop.length;i++){const a=loop[i],b=loop[(i+1)%loop.length];records.push({id:records.length,loop:k,index:i,size:loop.length,a,b,minX:Math.min(a[0],b[0]),minY:Math.min(a[1],b[1]),maxX:Math.max(a[0],b[0]),maxY:Math.max(a[1],b[1])});}}return records;}
function cavityValidateChains(loops,tick=()=>{},batch=null){
 for(const loop of loops)for(let i=0;i<loop.length;i++){const a=loop[(i+loop.length-1)%loop.length],b=loop[i],c=loop[(i+1)%loop.length];if(cavityCross(a,b,c)===0&&(b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1])<0)throw Error('Contorno da cavidade volta sobre a mesma aresta.');}
 const records=cavitySegments(loops),native=createPlanarIndex(records,false,batch),tree=native?null:cavityIndex(records.slice());
 for(const s of records){if(s.a[0]===s.b[0]&&s.a[1]===s.b[1])throw Error('Contorno da cavidade contém uma aresta sem comprimento.');
  if(native){native.validate(s,tick);continue;}
  const stack=[tree];while(stack.length){const node=stack.pop();if(!cavityBoxesMeet(node,s))continue;if(node.items){for(const other of node.items){if(other.id<=s.id||!cavityBoxesMeet(s,other))continue;const delta=Math.abs(s.index-other.index);if(s.loop===other.loop&&(delta===1||delta===s.size-1))continue;tick();if(cavitySegmentDistance(s.a,s.b,other.a,other.b)===0)throw Error('Contornos da cavidade se cruzam ou se tocam. Selecione outra altura.');}}else stack.push(node.left,node.right);}}
 return {records,tree,native};
}
function cavityModelSize(model){if(!model||!Array.isArray(model.size)||model.size.length!==3||!model.size.every(Number.isFinite)||model.size[0]<=0||model.size[1]<=0||model.size[2]<0)throw Error('Modelo inválido para selecionar cavidade.');return model.size;}
function cavityTick(state){if(++state.work>cavityDetectionBudget)throw Error('Busca automática da cavidade muito complexa. Informe a altura da silhueta e selecione novamente.');}
function cavityPrepare(model){
 const size=cavityModelSize(model);if(!Array.isArray(model.triangles)||!model.triangles.length||model.triangles.length>250000)throw Error('STL inválido ou muito grande para selecionar cavidade.');
 const vertices=[],ids=new Map(),triangles=[],levels=new Set();
 for(const t of model.triangles){if(!Array.isArray(t)||t.length!==9||!t.every(Number.isFinite))throw Error('STL contém coordenadas inválidas.');const indices=[];for(let k=0;k<9;k+=3){const p=t.slice(k,k+3),key=p.join(',');let id=ids.get(key);if(id===undefined){id=vertices.length;ids.set(key,id);vertices.push(p);levels.add(p[2]);}indices.push(id);}const zs=indices.map(i=>vertices[i][2]);triangles.push({id:triangles.length,vertices:indices,minZ:Math.min(...zs),maxZ:Math.max(...zs)});}
 const sorted=[...levels].sort((a,b)=>b-a);return {size,vertices,triangles,levels:sorted,levelIndices:new Map(sorted.map((value,index)=>[value,index]))};
}
function cavityHitZ(data,x,y){let highest=-Infinity;for(const t of data.triangles){const [a,b,c]=t.vertices.map(i=>data.vertices[i]),den=cavityCross(a,b,c);if(den===0)continue;const u=cavityCross([x,y],b,c)/den,v=cavityCross(a,[x,y],c)/den,w=1-u-v;if(u>=-1e-12&&v>=-1e-12&&w>=-1e-12)highest=Math.max(highest,u*a[2]+v*b[2]+w*c[2]);}return highest;}
function cavitySectionPlane(z,{levels,levelIndices,size}){
 // Offset only coincident vertex planes, and never jump over another level.
 const index=levelIndices.get(z);if(index===undefined)return z;
 const next=levels[index+1];if(next===undefined)return z;
 const delta=Math.min(Math.max(...size,1)*1e-9,(z-next)/4),plane=z-delta;
 if(!(plane<z&&plane>next))throw Error('Alturas do STL próximas demais para distinguir a cadeia da cavidade.');return plane;
}
function cavitySection(data,active,z,state){
 const points=new Map(),segments=[],seen=new Set(),adjacency=new Map();
 const intersection=(ia,ib)=>{const lo=Math.min(ia,ib),hi=Math.max(ia,ib),key=lo+':'+hi;if(!points.has(key)){const a=data.vertices[lo],b=data.vertices[hi],t=(z-a[2])/(b[2]-a[2]);points.set(key,[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);}return key;};
 for(const record of active){cavityTick(state);const ids=record.vertices,hits=[];for(let i=0;i<3;i++){const a=ids[i],b=ids[(i+1)%3];if((data.vertices[a][2]>z)!==(data.vertices[b][2]>z))hits.push(intersection(a,b));}if(!hits.length)continue;if(hits.length!==2||hits[0]===hits[1])throw Error('Interseção ambígua na cavidade. Selecione outra altura.');const key=hits.slice().sort().join('|');if(seen.has(key))continue;seen.add(key);const id=segments.length;segments.push(hits);for(const k of hits){if(!adjacency.has(k))adjacency.set(k,[]);adjacency.get(k).push(id);}}
 if(!segments.length)throw Error('Nenhuma cadeia fechada nessa altura.');
 for(const edges of adjacency.values())if(edges.length!==2)throw Error('Cadeia da cavidade aberta ou ramificada no STL. Selecione outra altura ou repare a malha.');
 const used=new Uint8Array(segments.length),loops=[];
 for(let i=0;i<segments.length;i++)if(!used[i]){const start=segments[i][0],loop=[];let current=start,edge=i;do{if(used[edge])throw Error('Cadeia da cavidade não fecha corretamente.');used[edge]=1;loop.push(points.get(current));const pair=segments[edge];current=pair[0]===current?pair[1]:pair[0];edge=adjacency.get(current).find(next=>!used[next]);}while(current!==start&&edge!==undefined);if(current!==start||loop.length<3||cavityLoopArea(loop)===0)throw Error('Contorno de cavidade aberto ou sem área.');loops.push(loop);}
 cavityValidateChains(loops,()=>cavityTick(state));return loops;
}
function cavityChoose(loops,seed,scale,state,insideParity=0){
 const bounds=loops.map(cavityLoopBounds),areas=loops.map(loop=>Math.abs(cavityLoopArea(loop))),inside=[],epsilon=scale*1e-11;
 for(let k=0;k<loops.length;k++){if(!cavityPointInBounds(bounds[k],seed))continue;const loop=loops[k];for(let i=0;i<loop.length;i++){cavityTick(state);if(cavityNearest(loop[i],loop[(i+1)%loop.length],...seed).squared<=epsilon*epsilon)throw Error('Ponto sobre a borda da cavidade. Clique mais para dentro da abertura.');}if(cavityInLoop(loop,...seed))inside.push(k);}
 if(!inside.length||inside.length%2!==insideParity)throw Error('O ponto não está em uma cavidade fechada nessa altura.');
 const chosen=inside.reduce((a,b)=>areas[a]<areas[b]?a:b),islands=[];
 for(let k=0;k<loops.length;k++){if(k===chosen||areas[k]>=areas[chosen]||!cavityPointInBounds(bounds[chosen],loops[k][0])||!cavityInLoop(loops[chosen],...loops[k][0]))continue;let direct=true;for(let j=0;j<loops.length&&direct;j++){if(j===chosen||j===k||areas[j]<=areas[k]||areas[j]>=areas[chosen]||!cavityPointInBounds(bounds[j],loops[k][0]))continue;cavityTick(state);if(cavityInLoop(loops[j],...loops[k][0]))direct=false;}if(direct)islands.push(k);}
 return [loops[chosen],...islands.map(i=>loops[i])].map(loop=>loop.map(p=>p.slice()));
}
function cavityOpenSection(loops,seed,size,state){
 // Complement a valid solid section inside the model rectangle. The STL
 // chains have already passed closure and intersection validation: no mesh
 // gap is welded here. New edges lie only on the explicitly chosen bounds.
 const [width,height]=size,key=p=>p.join(','),edgeKey=(a,b)=>[key(a),key(b)].sort().join('|'),segments=[],adjacency=new Map(),channels=new Map(),points=new Map();
 const add=(a,b,channel=null)=>{if(key(a)===key(b))return;const id=segments.length,ends=[key(a),key(b)];segments.push(ends);for(let i=0;i<2;i++){points.set(ends[i],i?b:a);if(!adjacency.has(ends[i]))adjacency.set(ends[i],[]);adjacency.get(ends[i]).push(id);}if(channel)channels.set(edgeKey(a,b),channel);};
 const sides=[{axis:0,value:0,length:height,direction:1},{axis:0,value:width,length:height,direction:-1},{axis:1,value:0,length:width,direction:1},{axis:1,value:height,length:width,direction:-1}],breaks=sides.map(side=>new Set([0,side.length]));
 for(const loop of loops)for(let i=0;i<loop.length;i++){
  cavityTick(state);const a=loop[i],b=loop[(i+1)%loop.length];let onBorder=false;
  sides.forEach((side,index)=>{for(const p of [a,b])if(p[side.axis]===side.value)breaks[index].add(p[1-side.axis]);if(a[side.axis]===side.value&&b[side.axis]===side.value)onBorder=true;});
  if(!onBorder)add(a,b);
 }
 // A ray pointing inward from a rectangle side classifies its immediately
 // adjacent material without moving the test point across a thin feature.
 const materialAt=(side,position)=>{let solid=false;const axis=side.axis,cross=1-axis;for(const loop of loops)for(let i=0,j=loop.length-1;i<loop.length;j=i++){
  cavityTick(state);const a=loop[i],b=loop[j];if((a[cross]>position)===(b[cross]>position))continue;
  const hit=a[axis]+(position-a[cross])*(b[axis]-a[axis])/(b[cross]-a[cross]);if((hit-side.value)*side.direction>0)solid=!solid;
 }return solid;};
 sides.forEach((side,index)=>{
  const values=[...breaks[index]].sort((a,b)=>a-b),open=values.slice(1).map((hi,i)=>!materialAt(side,(values[i]+hi)/2)),point=value=>side.axis===0?[side.value,value]:[value,side.value];
  for(let i=0;i<open.length;i++)if(open[i]){const first=i;while(i+1<open.length&&open[i+1])i++;const last=i,channel=values[first]>0&&values[last+1]<side.length?{axis:1-side.axis,width:values[last+1]-values[first]}:null;
   for(let j=first;j<=last;j++)add(point(values[j]),point(values[j+1]),channel);
  }
 });
 if(!channels.size)throw Error('A cavidade não tem um canal delimitado até a borda da peça nessa altura.');
 for(const edges of adjacency.values())if(edges.length!==2)throw Error('Limite aberto da cavidade é ambíguo nessa altura.');
 const used=new Uint8Array(segments.length),regions=[];
 for(let i=0;i<segments.length;i++)if(!used[i]){const start=segments[i][0],loop=[];let current=start,edge=i;
  do{cavityTick(state);if(used[edge])throw Error('Limite da abertura não fecha corretamente.');used[edge]=1;loop.push(points.get(current));const pair=segments[edge];current=pair[0]===current?pair[1]:pair[0];edge=adjacency.get(current).find(next=>!used[next]);}while(current!==start&&edge!==undefined);
  if(current!==start||loop.length<3||cavityLoopArea(loop)===0)throw Error('Abertura sem contorno fechado dentro dos limites da peça.');regions.push(loop);
 }
 cavityValidateChains(regions,()=>cavityTick(state));
 const selected=cavityChoose(regions,seed,Math.max(width,height,1),state,1),outer=selected[0],bounds=cavityLoopBounds(outer),span=[bounds.maxX-bounds.minX,bounds.maxY-bounds.minY];
 // A straight recessed terrace can also run between two raised blocks.
 // Require a narrower mouth leading into a wider cavity, rather than
 // promoting the entire lowered terrace to the global top opening.
 if(!outer.some((a,i)=>{const channel=channels.get(edgeKey(a,outer[(i+1)%outer.length]));return channel&&span[channel.axis]>channel.width+Math.max(width,height,1)*1e-10;}))throw Error('O ponto não pertence a uma cavidade com canal até a borda.');
 return selected;
}
export function detectCavity(model,{x,y,z}={},progress=()=>{}){
 const data=cavityPrepare(model),[width,height,depth]=data.size,seed=[x,y],manual=z!==undefined&&z!==null;
 if(!seed.every(Number.isFinite)||x<0||x>width||y<0||y>height)throw Error('Clique dentro da peça para selecionar uma cavidade.');
 if(manual&&(!Number.isFinite(z)||z>0||z< -depth))throw Error('Altura da silhueta deve ficar entre a base e o topo do STL.');
 const hit=cavityHitZ(data,x,y),candidates=manual?[z]:data.levels.filter(value=>value>hit&&value>=-depth&&value<=0),state={work:0};
 if(!candidates.length)throw Error('Clique na abertura ou no fundo de uma cavidade, não sobre o topo da peça.');
 const starts=data.triangles.filter(t=>t.maxZ>t.minZ).sort((a,b)=>b.maxZ-a.maxZ),ends=starts.slice().sort((a,b)=>b.minZ-a.minZ),active=new Set();let start=0,end=0,lastError=null;
 for(let index=0;index<candidates.length;index++){
  cavityTick(state);const exactPlane=cavitySectionPlane(candidates[index],data),planeZ=manual?exactPlane:Math.min(exactPlane,candidates[index]-Math.max(width,height,depth,1)*1e-9);if(!manual&&planeZ<=hit)continue;
  while(start<starts.length&&starts[start].maxZ>planeZ){const t=starts[start++];if(t.minZ<planeZ)active.add(t);}
  while(end<ends.length&&ends[end].minZ>=planeZ)active.delete(ends[end++]);
  if(index===0||index%20===0)progress({message:'Selecionando cavidade: altura '+(index+1)+'/'+candidates.length+'…'});
  try{const section=cavitySection(data,active,planeZ,state);let loops,clippedToModelBounds=false;
   try{loops=cavityChoose(section,seed,Math.max(width,height,1),state);}
   catch(error){if(!Number.isFinite(hit)||hit>=planeZ)throw error;loops=cavityOpenSection(section,seed,data.size,state);clippedToModelBounds=true;}
   const b=cavityLoopBounds(loops[0]);return {planeZ,loops,bounds:{min:[b.minX,b.minY],max:[b.maxX,b.maxY]},seed:seed.slice(),...(clippedToModelBounds?{clippedToModelBounds:true}:{})};}
  catch(error){if(state.work>cavityDetectionBudget)throw error;lastError=error;if(manual)throw error;}
 }
 throw Error(lastError?.message??'Não foi encontrada uma cavidade fechada nesse ponto. Informe a altura da silhueta ou selecione outra abertura.');
}
// A supplied list is authoritative, including an empty one. Legacy saved
// operations keep their single selection until they are edited and saved.
export function selectedCavities(p){
 if(p?.areaCavities!==undefined){if(!Array.isArray(p.areaCavities))throw Error('Lista de cavidades inválida. Selecione novamente.');return p.areaCavities;}
 return p?.areaCavity?[p.areaCavity]:[];
}
// Partition already validated openings, retaining the union of duplicate,
// touching or overlapping selections. A pocket inside another's island is
// independent even though their XY bounding boxes overlap.
export function cavityOpeningGroups(cavities){
 const parent=cavities.map((_,i)=>i),state={work:0};
 function root(i){while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}return i;}
 const regions=cavities.map(({loops,bounds:{min,max}})=>({loops,minX:min[0],maxX:max[0],minY:min[1],maxY:max[1]}));
 function overlaps(a,b){
  if(!cavityBoxesMeet(a,b))return false;
  a.tree??=cavityIndex(cavitySegments(a.loops));
  b.tree??=cavityIndex(cavitySegments(b.loops));
  const stack=[[a.tree,b.tree]];
  while(stack.length){
   const [first,second]=stack.pop();cavityTick(state);
   if(!cavityBoxesMeet(first,second))continue;
   if(!first.items)stack.push([first.left,second],[first.right,second]);
   else if(!second.items)stack.push([first,second.left],[first,second.right]);
   else for(const s of first.items)for(const t of second.items){
    if(cavityBoxesMeet(s,t)&&cavitySegmentDistance(s.a,s.b,t.a,t.b)===0)return true;
   }
  }
  const inside=(region,point)=>region.loops.reduce((value,loop)=>value!==cavityInLoop(loop,...point),false);
  return inside(a,b.loops[0][0])||inside(b,a.loops[0][0]);
 }
 for(let i=0;i<regions.length;i++)for(let j=0;j<i;j++){
  const a=root(i),b=root(j);
  if(a!==b&&overlaps(regions[i],regions[j]))parent[a]=b;
 }
 const groups=new Map();
 for(let i=0;i<regions.length;i++){
  const id=root(i);
  if(!groups.has(id))groups.set(id,[]);
  groups.get(id).push(i);
 }
 return [...groups.values()];
}
export function createCavityGeometry(model,p,{checkSeed=true}={}){
 const selections=selectedCavities(p);
 if(!selections.length)throw Error('Selecione uma ou mais cavidades antes de calcular.');
 if(selections.length===1)return createSingleCavityGeometry(model,{areaCavity:selections[0]},{checkSeed});
 let requestedSegments=0;for(const data of selections)if(Array.isArray(data?.loops))for(const loop of data.loops){requestedSegments+=Array.isArray(loop)?loop.length:0;if(requestedSegments>160000)throw Error('Contornos das cavidades muito complexos. Simplifique o STL.');}
 const batch={},regions=selections.map(data=>createSingleCavityGeometry(model,{areaCavity:data},{checkSeed,batch})),boundarySegments=regions.flatMap(region=>region.boundarySegments);
 if(boundarySegments.length>160000)throw Error('Contornos das cavidades muito complexos. Simplifique o STL.');
 const stats={kind:'cavity-chains',sourceTriangles:model.triangles?.length??0,cavities:regions.length,boundarySegments:boundarySegments.length,loops:regions.reduce((sum,region)=>sum+region.stats.loops,0),queries:0,segmentQueries:0,get boundaryChecks(){return regions.reduce((sum,region)=>sum+region.stats.boundaryChecks,0);}};
 const checkBudget=()=>{if(stats.boundaryChecks>150000000)throw Error('Consultas das cavidades excedem o limite geométrico. Aumente a tolerância ou reduza a região.');};
 // The largest per-region signed distance is a conservative certificate
 // for their union. It never creates a convex hull or fills an island.
 const query=(x,y)=>{stats.queries++;let best=null;for(const region of regions){const hit=region.query(x,y);if(!best||hit.distance>best.distance)best=hit;}checkBudget();return best;};
 // Certify an entire segment against one selected region. This may keep
 // an extra retract in overlapping regions, but never bridges a gap.
 const segmentClearance=(a,b)=>{stats.segmentQueries++;let best=-1;for(const region of regions)best=Math.max(best,region.segmentClearance(a,b));checkBudget();return best;};
 // Iterate the certified components for sparse masks without losing their
 // shared work limit. Do not expose this iterator on single-region geometry.
 function visitRegions(visit){
  for(let i=0;i<regions.length;i++){visit(regions[i],selections[i].bounds);checkBudget();}
 }
 return {mode:'cavity',planeZ:selections[0].planeZ,planeZs:selections.map(data=>data.planeZ),boundarySegments,query,segmentClearance,stats,visitRegions};
}
function createSingleCavityGeometry(model,p,{outside=false,checkSeed=true,batch=null}={}){
 const size=cavityModelSize(model),data=p?.areaCavity;if(!data||!Array.isArray(data.loops)||!data.loops.length)throw Error('Selecione uma cavidade antes de calcular.');
 if(!Number.isFinite(data.planeZ)||data.planeZ>0||data.planeZ< -size[2]||checkSeed&&(!Array.isArray(data.seed)||data.seed.length!==2||!data.seed.every(Number.isFinite)))throw Error('Dados da cavidade inválidos. Selecione novamente.');
 let count=0;const loops=data.loops.map(loop=>{if(!Array.isArray(loop)||loop.length<3)throw Error('Contorno da cavidade inválido.');count+=loop.length;if(count>160000)throw Error('Contorno da cavidade muito complexo. Simplifique o STL.');return loop.map(a=>{if(!Array.isArray(a)||a.length!==2||!a.every(Number.isFinite)||a[0]<0||a[0]>size[0]||a[1]<0||a[1]>size[1])throw Error('Coordenadas da cavidade fora do modelo. Selecione novamente.');return a.slice();});});
 const expected=cavityLoopBounds(loops[0]);if(!data.bounds||!['min','max'].every(key=>Array.isArray(data.bounds[key])&&data.bounds[key].length===2&&data.bounds[key].every(Number.isFinite))||data.bounds.min[0]!==expected.minX||data.bounds.min[1]!==expected.minY||data.bounds.max[0]!==expected.maxX||data.bounds.max[1]!==expected.maxY)throw Error('Limites da cavidade inválidos. Selecione novamente.');
 for(const loop of loops)if(cavityLoopArea(loop)===0)throw Error('Contorno da cavidade sem área.');
 const validation={work:0},{records,tree,native}=cavityValidateChains(loops,()=>cavityTick(validation),batch);
 for(let i=1;i<loops.length;i++){if(!cavityInLoop(loops[0],...loops[i][0]))throw Error('Ilha fora do contorno da cavidade.');for(let j=1;j<i;j++)if(cavityInLoop(loops[j],...loops[i][0])||cavityInLoop(loops[i],...loops[j][0]))throw Error('Ilhas da cavidade inválidas ou sobrepostas.');}
 const stats={kind:'cavity-chain',sourceTriangles:model.triangles?.length??0,boundarySegments:records.length,loops:loops.length,queries:0,segmentQueries:0,boundaryChecks:0},tick=()=>{if(++stats.boundaryChecks>150000000)throw Error('Consultas da cavidade excedem o limite geométrico. Aumente a tolerância ou reduza a região.');};
 if(native){
  if(checkSeed&&!native.inside(...data.seed))throw Error('O ponto salvo não pertence à cavidade. Selecione novamente.');
  return native.attach({mode:'cavity',planeZ:data.planeZ,boundarySegments:records.map(s=>[s.a,s.b]),stats},outside);
 }
 const inside=(x,y)=>{let result=false;const stack=[tree];while(stack.length){const node=stack.pop();if(y<node.minY||y>node.maxY||node.maxX<x)continue;if(node.items){for(const s of node.items){const a=s.a,b=s.b;if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])result=!result;}}else stack.push(node.left,node.right);}return result;};
 if(checkSeed&&!inside(...data.seed))throw Error('O ponto salvo não pertence à cavidade. Selecione novamente.');
 const query=(x,y)=>{if(!Number.isFinite(x)||!Number.isFinite(y))throw Error('Ponto da cavidade inválido.');stats.queries++;let squared=Infinity,nearest=null;const stack=[tree];while(stack.length){const node=stack.pop();if(cavityBoxDistance(node,x,y)>=squared)continue;if(node.items){for(const s of node.items){if(cavityBoxDistance(s,x,y)>=squared)continue;tick();const hit=cavityNearest(s.a,s.b,x,y);if(hit.squared<squared){squared=hit.squared;nearest=hit.nearest;}}}else{const a=cavityBoxDistance(node.left,x,y),b=cavityBoxDistance(node.right,x,y);if(a<b){if(b<squared)stack.push(node.right);if(a<squared)stack.push(node.left);}else{if(a<squared)stack.push(node.left);if(b<squared)stack.push(node.right);}}}return {distance:Math.sqrt(squared)*(inside(x,y)?1:-1),nearest};};
 const segmentClearance=(a,b)=>{if(!a||!b||![a[0],a[1],b[0],b[1]].every(Number.isFinite))throw Error('Segmento da cavidade inválido.');stats.segmentQueries++;if(inside(...a)===outside||inside(...b)===outside)return -1;const bounds={minX:Math.min(a[0],b[0]),minY:Math.min(a[1],b[1]),maxX:Math.max(a[0],b[0]),maxY:Math.max(a[1],b[1])};let squared=Infinity;const stack=[tree];while(stack.length){const node=stack.pop();if(cavityBoxPair(bounds,node)>=squared)continue;if(node.items){for(const s of node.items){if(cavityBoxPair(bounds,s)>=squared)continue;tick();squared=Math.min(squared,cavitySegmentDistance(a,b,s.a,s.b));if(squared===0)return 0;}}else stack.push(node.left,node.right);}return Math.sqrt(squared);};
 return {mode:'cavity',planeZ:data.planeZ,boundarySegments:records.map(s=>[s.a,s.b]),query:outside?(x,y)=>{const hit=query(x,y);return {...hit,distance:-hit.distance};}:query,segmentClearance,stats};
}

// A profile offset can extend beyond the model. Query it in a fixed local frame
// whose bounds enclose the contour, independently of the stock and CAD mesh.
export function createClosedContourGeometry(loop,seed,outside,batch=null){
 const min=[Infinity,Infinity],max=[-Infinity,-Infinity];
 for(const point of loop)for(let i=0;i<2;i++){min[i]=Math.min(min[i],point[i]);max[i]=Math.max(max[i],point[i]);}
 const move=point=>point.map((value,i)=>value-min[i]);
 const size=[max[0]-min[0],max[1]-min[1],1];
 const region=createSingleCavityGeometry({size},{areaCavity:{loops:[loop.map(move)],seed:move(seed),bounds:{min:[0,0],max:size.slice(0,2)},planeZ:0}},{outside,batch});
 return shiftPlanarIndex({bounds:{min,max},stats:region.stats,query(x,y){
  const hit=region.query(x-min[0],y-min[1]);
  return {...hit,nearest:hit.nearest?.map((value,i)=>value+min[i])};
 },segmentClearance(a,b){return region.segmentClearance(move(a),move(b));}},region,min);
}
