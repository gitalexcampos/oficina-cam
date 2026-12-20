// Geometric access from +Z to the source STL. This module never changes CAM
// paths, stock, selections or the input mesh. Green means a certified contact
// family over a small planar patch; it does not mean that stock/fixtures clear.
import {cutterProfile,validateTaper} from '../tools/cutter.js';
import {createSurfaceOracle} from '../cam/3d/surface-resolution.js';
import {createReachKernel} from './reach-kernel.js';

const reachEPS=1e-7;
const reachAdd=(a,b)=>a.map((x,i)=>x+b[i]);
const reachSub=(a,b)=>a.map((x,i)=>x-b[i]);
const reachScale=(a,s)=>a.map(x=>x*s);
const reachDot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const reachDistance=(a,b)=>Math.hypot(...reachSub(a,b));
const reachMidpoint=(a,b)=>reachScale(reachAdd(a,b),.5);
const reachPositive=v=>typeof v==='number'&&Number.isFinite(v)&&v>0&&v<=2000;
function reachFacet(triangle,index){
 if(!Array.isArray(triangle))triangle=Array.from(triangle);
 const vertices=[triangle.slice(0,3),triangle.slice(3,6),triangle.slice(6,9)],a=reachSub(vertices[1],vertices[0]),b=reachSub(vertices[2],vertices[0]),cross=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],length=Math.hypot(...cross);
 let normal=length>1e-15?reachScale(cross,1/length):null;if(normal&&normal[2]<0)normal=reachScale(normal,-1);
 return {triangle,vertices,index,normal,minX:Math.min(...vertices.map(v=>v[0])),maxX:Math.max(...vertices.map(v=>v[0])),minY:Math.min(...vertices.map(v=>v[1])),maxY:Math.max(...vertices.map(v=>v[1])),minZ:Math.min(...vertices.map(v=>v[2])),maxZ:Math.max(...vertices.map(v=>v[2]))};
}
function reachSpatialIndex(items){
 if(!items.length)return null;
 const node={minX:Infinity,maxX:-Infinity,minY:Infinity,maxY:-Infinity,maxZ:-Infinity};for(const f of items)for(const key of ['minX','maxX','minY','maxY','maxZ'])node[key]=key.startsWith('min')?Math.min(node[key],f[key]):Math.max(node[key],f[key]);
 if(items.length<=12){node.items=items;return node;}
 const axis=node.maxX-node.minX>=node.maxY-node.minY?'X':'Y';items.sort((a,b)=>a['min'+axis]+a['max'+axis]-b['min'+axis]-b['max'+axis]);const middle=items.length>>1;node.left=reachSpatialIndex(items.slice(0,middle));node.right=reachSpatialIndex(items.slice(middle));return node;
}
function reachNearby(tree,x,y,radius,low,visit){
 const stack=[tree];while(stack.length){const node=stack.pop();if(!node||node.maxZ<low-reachEPS||node.minX>x+radius||node.maxX<x-radius||node.minY>y+radius||node.maxY<y-radius)continue;
  if(node.items){for(const f of node.items)if(f.maxZ>=low-reachEPS&&f.minX<=x+radius&&f.maxX>=x-radius&&f.minY<=y+radius&&f.maxY>=y-radius)visit(f);}else stack.push(node.left,node.right);
 }
}
// Every actual contact cutter lies above its supporting plane, even when the
// isotropic enclosure extends below it. Whole facets below that plane are
// therefore safe analytically and need not meet the coarser enclosure test.
function reachCoplanar(f,plane){return f.vertices.every(v=>{const side=reachDot(reachSub(v,plane.point),plane.normal);return plane.normal[2]>1e-10?side<=1e-9:Math.abs(side)<=1e-9;});}
function reachToolProblem(tool){
 if(tool.tool==='form')return 'Análise de alcance indisponível para fresas de perfil personalizado. Confira a montagem na simulação.';
 if(!['flat','ball','tapered-ball','bull','tapered-flat','barrel'].includes(tool.tool)||!reachPositive(tool.diameter)||!reachPositive(tool.flute))return 'Informe tipo, diâmetro e corte útil reais da ferramenta.';
 if(tool.tool==='ball'&&tool.flute<tool.diameter/2)return 'O corte útil informado não alcança a esfera da ferramenta.';
 try{validateTaper(tool);}catch(error){return error.message;}
 if(tool.reach!==undefined&&tool.reach!==null&&tool.reach!==''&&(!reachPositive(tool.reach)||tool.reach<tool.flute))return 'O comprimento livre deve ser real e não menor que o corte útil.';
 for(const key of ['shankDiameter','holderDiameter','holderLength'])if(tool[key]!==undefined&&tool[key]!==null&&tool[key]!==''&&!reachPositive(tool[key]))return 'Confira as dimensões informadas da haste e do porta-ferramenta.';
 return null;
}
function reachComponentReport(tool){return {
 cutter:{status:reachToolProblem(tool)?'unknown':'included',message:'Perfil completo cortante; contato e aproximação vertical.'},
 shank:{status:reachPositive(tool.reach)&&tool.reach===tool.flute?'not-needed':reachPositive(tool.reach)&&reachPositive(tool.shankDiameter)?'included':'conditional',message:reachPositive(tool.shankDiameter)?'Haste cilíndrica entre o corte útil e a fixação.':'Sem diâmetro medido: só é liberada onde toda a faixa fica acima do STL.'},
 holder:{status:reachPositive(tool.reach)&&reachPositive(tool.holderDiameter)&&reachPositive(tool.holderLength)?'included':'conditional',message:reachPositive(tool.holderDiameter)&&reachPositive(tool.holderLength)?'Porta-ferramenta cilíndrico a partir do comprimento livre.':'Sem dimensões completas: só é liberado onde começa acima do STL.'}
};}

// Contact loci of the supporting plane against the convex cutting profile.
// The flat floor admits a DISK of possible axis positions, not just its centre.
// A cone-tangent plane admits the whole conical generator. Other nonvertical
// planes have a unique ball/rim contact. On a vertical plane the highest contact
// pose dominates lower contacts for an approach from +Z; both orientations are
// considered because STL winding is not a reliable inside/outside oracle.
function reachContactDomains(tool,normal){
 const R=tool.diameter/2,profile=cutterProfile(tool),nxy=Math.hypot(normal[0],normal[1]);
 const floorRadius=tool.tool==='flat'?R:profile.flatRadius;
 if(floorRadius>0&&nxy<1e-10)return [{kind:'disk',bounds:[[-floorRadius,floorRadius],[-floorRadius,floorRadius]],pose:v=>[v[0],v[1],0],radius:floorRadius}];
 const normals=normal[2]<1e-10?[normal,reachScale(normal,-1)]:[normal],domains=[];
 for(const n of normals){const xy=Math.hypot(n[0],n[1]),dir=xy?[n[0]/xy,n[1]/xy]:[0,0];let radius=R,offset=0;
  if(tool.tool==='ball'){radius=R*xy;offset=R*(1-n[2]);}
  if(tool.tool==='barrel'){
   radius=n[2]<=1e-10?R:profile.supportRadius(xy/n[2]);
   offset=profile.offset(radius);
  }
  if(tool.tool==='bull'){radius=profile.flatRadius+tool.cornerRadius*xy;offset=tool.cornerRadius*(1-n[2]);}
  if(tool.tool==='tapered-ball'||tool.tool==='tapered-flat'){
   const flat=tool.tool==='tapered-flat',start=flat?R:profile.tangentRadius;
   const sin=Math.sin(tool.taperAngle*Math.PI/180);
   if(Math.abs(n[2]-sin)<1e-9){domains.push({kind:'line',bounds:[[start,profile.radius]],pose:v=>[dir[0]*v[0],dir[1]*v[0],-profile.offset(v[0])]});continue;}
   radius=n[2]>sin?(flat?R:R*xy):profile.radius;offset=profile.offset(radius);
  }
  domains.push({kind:'point',bounds:[],pose:()=>[dir[0]*radius,dir[1]*radius,-offset]});
 }
 return domains;
}
function reachOutsideDomain(domain,bounds){return domain.kind==='disk'&&Math.hypot(...bounds.map(([lo,hi])=>lo>0?lo:hi<0?-hi:0))>domain.radius;}
function reachCandidate(domain,bounds){let v=bounds.map(([lo,hi])=>(lo+hi)/2);if(domain.kind==='disk'){const r=Math.hypot(...v);if(r>domain.radius)v=v.map(x=>x*domain.radius/r);}return domain.pose(v);}
function reachDomainRadius(domain,bounds,center){
 if(!bounds.length)return 0;let max=0;const count=1<<bounds.length;
 for(let mask=0;mask<count;mask++){const values=bounds.map((pair,i)=>pair[(mask>>i)&1]);max=Math.max(max,reachDistance(domain.pose(values),center));}return max;
}
// Exact support of the convex cutting body. Together with the three contact
// poses this is the support of its entire Minkowski sweep over a patch. An
// upward separating plane remains separating throughout the vertical approach.
function reachCuttingSupport(tool,direction){
 const radial=Math.hypot(direction[0],direction[1]),z=direction[2],R=tool.diameter/2,profile=cutterProfile(tool);
 if(tool.tool==='flat')return R*radial+Math.max(0,z*tool.flute);
 if(z>=0)return profile.radius*radial+z*tool.flute;
 if(tool.tool==='barrel'){
  const contact=profile.supportRadius(radial/-z);
  return radial*contact+z*profile.offset(contact);
 }
 if(tool.tool==='bull')return profile.flatRadius*radial+tool.cornerRadius*(Math.hypot(radial,z)+z);
 if(tool.tool==='tapered-flat')return Math.max(R*radial,profile.radius*radial+z*tool.flute);
 const radius=Math.min(tool.tool==='tapered-ball'?profile.tangentRadius:R,R*radial/Math.hypot(radial,z));
 return Math.max(radial*radius+z*profile.offset(radius),radial*profile.radius+z*tool.flute);
}
function reachPatchSeparated(f,patch,tool){
 const n=f.normal;if(!n||n[2]<=1e-10)return false;
 const low=Math.min(...patch.vertices.map(v=>reachDot(reachAdd(v,patch.offset),n)))-reachCuttingSupport(tool,reachScale(n,-1)),high=Math.max(...f.vertices.map(v=>reachDot(v,n)));
 return low>=high-1e-9;
}

export function analyzeToolReach(model,tool,options={},progress=()=>{}){
 tool=tool&&typeof tool==='object'?tool:{};
 const resolution=options.resolution??.5,maxSamples=options.maxSamples??200000;
 if(!(typeof resolution==='number'&&Number.isFinite(resolution)&&resolution>0&&resolution<=2000))throw Error('Resolução da análise: informe um passo maior que zero e até 2000 mm.');
 if(!Number.isInteger(maxSamples)||maxSamples<1||maxSamples>200000)throw Error('Orçamento da análise: informe de 1 a 200000 amostras.');
 if(!model||!Array.isArray(model.triangles)||!model.triangles.length||model.triangles.some(t=>!t||t.length!==9||!Array.from(t).every(Number.isFinite)))throw Error('A análise de alcance precisa de uma malha STL válida.');
 const facets=model.triangles.map(reachFacet),problem=reachToolProblem(tool);
 const kernel=problem?null:createReachKernel(facets,tool),tree=problem||kernel?null:reachSpatialIndex(facets.slice());
 const maxZ=kernel?.maxZ??tree?.maxZ,stats={sourceTriangles:facets.length,patches:0,analyzedPatches:0,reachable:0,unreachable:0,unknown:0,totalArea:0,reachableArea:0,unreachableArea:0,unknownArea:0,collisionQueries:0,facetChecks:0,searchBoxes:0,budgetLimited:0,resolution,method:'vertical-contact-patch-certificates'},warnings=[],components=reachComponentReport(tool);
 const result={triangles:[],statuses:[],sourceTriangleIndices:[],poses:[],patchReasons:[],components,warnings,stats};
 if(problem)warnings.push(problem);
 const queryLimit=Math.max(256,Math.min(1000000,maxSamples*128)),facetLimit=12000000;
 let exhausted=false;
 const append=(triangle,index,status,reason,pose=null)=>{result.triangles.push(triangle);result.sourceTriangleIndices.push(index);result.statuses.push(status);result.patchReasons.push(reason);result.poses.push(pose);stats[status]++;stats.patches++;const a=reachSub(triangle.slice(3,6),triangle.slice(0,3)),b=reachSub(triangle.slice(6,9),triangle.slice(0,3)),area=Math.hypot(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])/2;stats.totalArea+=area;stats[status+'Area']+=area;};
 const query=(shape,pose,plane=null,patch=null)=>{
  if(stats.collisionQueries>=queryLimit||stats.facetChecks>=facetLimit){exhausted=true;return null;}stats.collisionQueries++;
  if(kernel)return kernel.query(shape,pose,plane,patch,stats);
  const profile=cutterProfile(shape),triangles=[];
  reachNearby(tree,pose[0],pose[1],profile.radius+reachEPS,pose[2],f=>{stats.facetChecks++;if(plane&&reachCoplanar(f,plane))return;if(patch&&reachPatchSeparated(f,patch,tool))return;triangles.push(f.triangle);});
  if(!triangles.length)return false;
  // Move the oracle's synthetic bottom strictly below this query. Reach is an
  // STL analysis and must not collide with an artificial setup/base plane.
  const local={size:[1,1,Math.max(1,-pose[2]+shape.flute+shape.diameter+1)],triangles},p={...shape,operation:'parallel',allowance:-.004};
  const oracle=createSurfaceOracle(local,p),height=oracle.height(pose[0],pose[1]);stats.facetChecks+=oracle.stats.facetChecks;
  return height>pose[2]+reachEPS;
 };
 // Minkowski enclosure/erosion: increasing the spherical tip radius by delta,
 // lowering its tip by delta and extending flute by 2delta encloses every XYZ
 // translation within delta, including the tangent cone. The inverse is an
 // inscribed common solid and can prove collision for a whole parameter box.
 const shiftedCutter=(pose,delta,inflate,plane,patch)=>{
  const sign=inflate?1:-1,r=tool.diameter/2+sign*delta,flute=tool.flute+sign*2*delta;if(r<=1e-10||flute<=1e-10)return inflate?null:false;
  const p={...tool,diameter:2*r,flute};if(p.tool==='ball'&&flute<r)return false;
  if(p.tool==='barrel'){
   // Expanding both tangent arcs by the same delta leaves their centres
   // fixed in world space after shifting the tip. The vertical approach
   // sweeps everything above the equator, so the upper arc is irrelevant
   // to this query. Never extrapolate beyond either arc's valid domain.
   p.cornerRadius+=sign*delta;p.barrelRadius+=sign*delta;
   if(p.cornerRadius<=1e-10||p.barrelRadius>2000)return inflate?null:false;
   p.flute=cutterProfile(tool).peakHeight+sign*delta+1e-7;
   try{cutterProfile(p);}catch{return inflate?null:false;}
  }
  if(p.tool==='bull'&&(r<=p.cornerRadius||flute<p.cornerRadius))return false;
  if(p.tool==='tapered-ball'&&flute<r*(1-Math.sin(p.taperAngle*Math.PI/180)))return false;
  return query(p,[pose[0],pose[1],pose[2]-sign*delta],plane,inflate?patch:null);
 };
 const cylinder=(diameter,start,pose,delta,inflate)=>{
  const sign=inflate?1:-1,r=diameter/2+sign*delta;if(r<=1e-10)return false;
  return query({tool:'flat',diameter:2*r,flute:1},[pose[0],pose[1],pose[2]+start-sign*delta]);
 };
 function check(pose,delta,inflate,plane,vertices){
  const patch=vertices?{vertices,offset:reachSub(pose,plane.point)}:null,cut=shiftedCutter(pose,delta,inflate,plane,patch);if(cut===null)return {unknown:'budget'};if(cut)return {blocked:'cutter'};
  let missing=null;
  const reachKnown=reachPositive(tool.reach),reach=reachKnown?tool.reach:tool.flute;
  // A component may be irrelevant despite missing dimensions when its entire
  // vertical approach starts above the model. Never invent a shank/holder size.
  if(pose[2]+tool.flute-(inflate?delta:-delta)<maxZ-reachEPS){
   if(!reachKnown)missing='reach';
   else if(reach>tool.flute+reachEPS){if(!reachPositive(tool.shankDiameter))missing='shank';else {const hit=cylinder(tool.shankDiameter,tool.flute,pose,delta,inflate);if(hit===null)return {unknown:'budget'};if(hit)return {blocked:'shank'};}}
  }
  if(pose[2]+reach-(inflate?delta:-delta)<maxZ-reachEPS){
   if(!reachKnown||!reachPositive(tool.holderDiameter)||!reachPositive(tool.holderLength))missing=missing||'holder';
   else {const hit=cylinder(tool.holderDiameter,reach,pose,delta,inflate);if(hit===null)return {unknown:'budget'};if(hit)return {blocked:'holder'};}
  }
  return missing?{unknown:missing}:{clear:true};
 }
 function classify(vertices,normal){
  const center=reachScale(reachAdd(reachAdd(vertices[0],vertices[1]),vertices[2]),1/3),patchRadius=Math.max(...vertices.map(v=>reachDistance(v,center))),plane={point:center,normal},domains=reachContactDomains(tool,normal),queue=domains.map(domain=>({domain,bounds:domain.bounds}));
  let boxes=0,unresolved=false,reason='geometry',blockedReason='cutter';
  while(queue.length){
   const {domain,bounds}=queue.pop();if(reachOutsideDomain(domain,bounds))continue;
   if(++boxes>128||exhausted){unresolved=true;reason=exhausted?'budget':'search';break;}stats.searchBoxes++;
   const offset=reachCandidate(domain,bounds),pose=reachAdd(center,offset),clearance=check(pose,patchRadius,true,plane,vertices);
   if(clearance.clear)return {status:'reachable',reason:'clear',pose};
   if(clearance.unknown)reason=clearance.unknown;
   const spread=reachDomainRadius(domain,bounds,offset),blocked=check(pose,patchRadius+spread,false,plane);
   if(blocked.blocked){blockedReason=blocked.blocked;continue;}
   if(blocked.unknown)reason=blocked.unknown;
   if(!bounds.length||spread<Math.max(1e-5,resolution/64)){unresolved=true;continue;}
   let axis=0;for(let i=1;i<bounds.length;i++)if(bounds[i][1]-bounds[i][0]>bounds[axis][1]-bounds[axis][0])axis=i;
   const mid=(bounds[axis][0]+bounds[axis][1])/2,left=bounds.map(x=>x.slice()),right=bounds.map(x=>x.slice());left[axis][1]=mid;right[axis][0]=mid;queue.push({domain,bounds:right},{domain,bounds:left});
  }
  return {status:unresolved?'unknown':'unreachable',reason:unresolved?reason:blockedReason};
 }
 // Breadth-first refinement distributes the available detail over source
 // faces, instead of spending the entire budget on the first large triangle.
 const pending=facets.map(f=>({vertices:f.vertices,index:f.index,normal:f.normal}));let cursor=0;
 while(cursor<pending.length){
  const patch=pending[cursor++],{vertices,index,normal}=patch,triangle=vertices.flat();
  if(problem||!normal){append(triangle,index,'unknown',problem?'tool-data':'degenerate');continue;}
  if(exhausted||stats.analyzedPatches>=maxSamples){stats.budgetLimited++;append(triangle,index,'unknown','budget');continue;}
  let edge=0,maxLength=0;for(let i=0;i<3;i++){const length=reachDistance(vertices[i],vertices[(i+1)%3]);if(length>maxLength){edge=i;maxLength=length;}}
  if(maxLength>resolution*(1+1e-10)){
   // Do not silently coarsen the requested resolution. A subtree which cannot
   // fit the sample budget remains explicitly unknown and keeps its geometry.
   if(stats.patches+pending.length-cursor+2>maxSamples){stats.budgetLimited++;append(triangle,index,'unknown','budget');continue;}
   const a=vertices[edge],b=vertices[(edge+1)%3],c=vertices[(edge+2)%3],m=reachMidpoint(a,b);pending.push({...patch,vertices:[m,b,c]},{...patch,vertices:[a,m,c]});continue;
  }
  stats.analyzedPatches++;const state=classify(vertices,normal);append(triangle,index,state.status,state.reason,state.pose);
  if(stats.analyzedPatches%100===0)progress({message:`Analisando o alcance: ${stats.analyzedPatches.toLocaleString('pt-BR')} regiões…`,percent:Math.min(99,100*stats.analyzedPatches/maxSamples)});
 }
 if(stats.budgetLimited||exhausted)warnings.push('O orçamento da análise foi atingido. Regiões não verificadas estão marcadas como desconhecidas; a resolução solicitada não foi engrossada.');
 if(result.patchReasons.some(x=>['reach','shank','holder','tool-data'].includes(x)))warnings.push('Há regiões sem conclusão por falta de dimensões reais da montagem da ferramenta.');
 if(stats.unknown&&!warnings.length)warnings.push('Algumas regiões não puderam ser certificadas nesta resolução; estão marcadas como desconhecidas.');
 warnings.push('Análise geométrica de acesso vertical ao STL. Não considera bloco restante, grampos, mesa, deflexão nem limites da máquina.');
 stats.certifiedAreaPercent=stats.totalArea?Math.min(100,100*(stats.reachableArea+stats.unreachableArea)/stats.totalArea):0;
 progress({message:'Análise de alcance concluída.',percent:100});return result;
}
