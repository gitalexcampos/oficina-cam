import {createCavityGeometry,selectedCavities} from './cavity.js';
import {cadFaceSelection,isCADFaceAvailable} from '../../geometry/selection-geometry.js';
import {createSurfaceOracle} from './surface-resolution.js';
import {cutterProfile,getToolReach,validateForm3D} from '../../tools/cutter.js';
import {createZContourSections} from './z-contour-kernel.js';

const edgeEpsilon=1e-7;
const mix=(a,b,t)=>a.map((value,i)=>value+(b[i]-value)*t);
const distance=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const cache=new WeakMap();
export const Z_CONTOUR_PRECLEAR_MESSAGE='Na aba Geometria, marque a opção Região já desbastada para acabamento antes de calcular.';

function facetNormal([a,b,c]){
 const u=b.map((v,i)=>v-a[i]),v=c.map((value,i)=>value-a[i]);
 return [u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
}

export function validateZContour(model,p,limits){
 if(p.operation!=='zContour')return;
 if(model.dxf||!['ball','barrel','form'].includes(p.tool))throw Error('O Contorno 3D em Z experimental exige um modelo 3D e uma fresa esférica, barril ou de perfil compatível.');
 if(p.tool==='form')validateForm3D(p);
 if(!Number.isFinite(p.depth)||p.depth<.001||!Number.isFinite(p.meshTolerance)||p.meshTolerance<.01||p.meshTolerance>1)
  throw Error('Contorno 3D em Z: use passo vertical de pelo menos 0,001 mm e tolerância de 0,01 a 1 mm.');
 const [min,max]=[p.zSlopeMin??45,p.zSlopeMax??90];
 if(![min,max].every(Number.isFinite)||min<1||max>90||min>max)throw Error('Inclinação inválida. Use limites entre 1° e 90°, do menor para o maior.');
 if(!(limits.top>limits.bottom))throw Error('Selecione uma faixa de alturas para o Contorno 3D em Z.');
 if(p.zRegion!==undefined)zContourRectangle(model,p.zRegion);
}

function zContourRectangle(model,points){
 if(!Array.isArray(points)||points.length!==2||points.some(point=>!Array.isArray(point)||point.length!==2||
  point.some((v,i)=>!Number.isFinite(v)||v<0||v>model.size[i])))throw Error('Região XY inválida. Selecione dois cantos novamente.');
 const lo=points[0].map((v,i)=>Math.min(v,points[1][i])),hi=points[0].map((v,i)=>Math.max(v,points[1][i]));
 if(hi.some((v,i)=>v-lo[i]<.001))throw Error('Selecione dois cantos opostos da região XY.');
 const margin=point=>Math.min(...point.slice(0,2).flatMap((v,i)=>[v-lo[i],hi[i]-v]));
 return {query:(x,y)=>({distance:margin([x,y])}),segmentClearance:(a,b)=>Math.min(margin(a),margin(b)),rectangle:[lo,hi]};
}

function zContourArea(model,p){
 const scallop=p.operation==='scallop';
 const areas=[],cavities=selectedCavities(p);
 if(p.areaMode==='cavity'||(p.areaMode==='faces'&&cavities.length)){
  if(!p.zRegion&&cavities.some(cavity=>cavity.clippedToModelBounds))
   throw Error('A abertura alcança a borda do modelo. Delimite uma região XY para acabar esta cavidade.');
  areas.push(createCavityGeometry(model,p));
 }
 if(p.zRegion)areas.push(zContourRectangle(model,p.zRegion));
 let ids=null;
 if(p.areaMode==='faces'){
  if(p.cadFaces?.length){
   if(p.cadFaces.some(id=>!isCADFaceAvailable(model,id)))throw Error('Selecione faces STEP identificadas ou delimite a região de acabamento.');
   ids=cadFaceSelection(model,p.cadFaces).indices;
  }else if(scallop&&p.areaFaces?.length)ids=p.areaFaces.filter(index=>!!model.triangles[index]);
  else throw Error('Selecione faces STEP identificadas ou delimite a região de acabamento.');
 }
 if(scallop&&(!areas.length&&!ids?.length||!['cavity','faces','stock'].includes(p.areaMode)))
  throw Error('Selecione uma cavidade, faces ou uma região XY para a Crista Constante.');
 if(!areas.length&&!ids)throw Error('Selecione uma cavidade ou delimite a região XY do Contorno 3D em Z.');
 if(!['cavity','faces','stock'].includes(p.areaMode)||p.areaMode==='stock'&&!p.zRegion)throw Error('Delimite a região de acabamento do Contorno 3D em Z.');
 return {areas,ids};
}

function zContourClip(vertices,axis,value,sign){
 const polygon=[];
 for(let i=0;i<vertices.length;i++){
  const a=vertices[i],b=vertices[(i+1)%vertices.length];
  const u=sign*(a[axis]-value),v=sign*(b[axis]-value);
  if(u>=0)polygon.push(a);
  if((u<0)!==(v<0))polygon.push(mix(a,b,u/(u-v)));
 }
 return polygon;
}

// On a vertical wall the lowest possible contact at maximum diameter can
// lie well above or below a ball's equator. The 2D registration point does
// not enter the support calculation or the range of eligible contact Zs.
function finishingProfile(p){
 if(p.tool==='form')return validateForm3D(p);
 return p.tool==='barrel'?cutterProfile(p):null;
}

export function zContourFacets(model,p,limits,{preview=false,profile=finishingProfile(p)}={}){
 const {areas,ids}=zContourArea(model,p),facets=[];
 const scallop=p.operation==='scallop';
 const r=profile?.peakHeight??p.diameter/2,minimum=p.zSlopeMin??(scallop?0:45),maximum=p.zSlopeMax??(scallop?45:90);
 const indices=ids??model.triangles.keys(),floor=limits.bottom,ceiling=limits.top;
 for(const index of indices){
  const source=model.triangles[index],a=source.slice(0,3),b=source.slice(3,6),c=source.slice(6,9);
  if(Math.max(a[2],b[2],c[2])<floor-edgeEpsilon||Math.min(a[2],b[2],c[2])>ceiling+r+edgeEpsilon)continue;
  const cross=facetNormal([a,b,c]),norm=Math.hypot(...cross);
  if(norm<1e-13||scallop&&model.cadFaceRanges&&cross[2]/norm<=0)continue;
  const slope=Math.atan2(Math.hypot(cross[0],cross[1]),Math.abs(cross[2]))*180/Math.PI;
  if(slope<minimum-edgeEpsilon||slope>maximum+edgeEpsilon)continue;
  let vertices=[a,b,c];const outside=[];
  for(const area of areas)if(area.rectangle){
   const [lo,hi]=area.rectangle;
   for(let axis=0;axis<2;axis++){
    if(preview){
     const low=zContourClip(vertices,axis,lo[axis],-1);
     if(low.length>=3&&low.some(point=>point[axis]<lo[axis]-edgeEpsilon))outside.push(low);
    }
    vertices=zContourClip(vertices,axis,lo[axis],1);
    if(preview){
     const high=zContourClip(vertices,axis,hi[axis],1);
     if(high.length>=3&&high.some(point=>point[axis]>hi[axis]+edgeEpsilon))outside.push(high);
    }
    vertices=zContourClip(vertices,axis,hi[axis],-1);
   }
  }
  if(vertices.length<3)continue;
  // Only use facets lying on the cavity's selected side. At its lip and
  // around islands, contact on the boundary is allowed; the axis stays inside.
  if(areas.some(area=>{
   if(area.rectangle)return false;
   const middle=a.map((value,i)=>(value+b[i]+c[i])/3);
   return [...vertices,middle,...vertices.map((point,i)=>mix(point,vertices[(i+1)%vertices.length],.5))]
    .some(point=>area.query(point[0],point[1]).distance<-(model.cadTessellationToleranceMM??0)-.001);
  }))continue;
  const normal=cross.map(value=>value/norm*(cross[2]<0?-1:1));
  facets.push({index,vertices,source:[a,b,c],normal,outside});
 }
 return {areas,facets};
}

export function zContourHighlight(model,p,limits){
 const key=JSON.stringify([p.operation,p.areaMode,p.zRegion,p.cadFaces,p.areaFaces,selectedCavities(p),p.tool,p.diameter,p.tipDiameter,p.cornerRadius,p.barrelRadius,p.flute,p.formProfile,p.shankDiameter,p.reach,p.zSlopeMin,p.zSlopeMax,limits.top,limits.bottom]);
 const previous=cache.get(model);
 if(previous?.key===key)return previous.indices;
 const {facets}=zContourFacets(model,p,limits,{preview:!!p.zRegion});
 const indices=new Set(facets.map(facet=>facet.index));
 cache.set(model,{key,indices,facets});
 return indices;
}

export function zContourHighlightView(model,p,limits){
 const indices=zContourHighlight(model,p,limits);
 if(!p.zRegion||!indices.size)return {model,indices};
 const preview=cache.get(model);
 if(preview.view)return preview.view;
 const clipped=new Map(preview.facets.filter(facet=>facet.outside.length).map(facet=>[facet.index,facet]));
 if(!clipped.size)return {model,indices};
 const triangles=[],highlight=new Set();
 const append=(polygon,selected)=>{
  for(let i=1;i<polygon.length-1;i++){
   if(selected)highlight.add(triangles.length);
   triangles.push([...polygon[0],...polygon[i],...polygon[i+1]]);
  }
 };
 for(const [index,triangle] of model.triangles.entries()){
  const facet=clipped.get(index);
  if(facet){for(const polygon of facet.outside)append(polygon,false);append(facet.vertices,true);}
  else{if(indices.has(index))highlight.add(triangles.length);triangles.push(triangle);}
 }
 return preview.view={model:{...model,triangles},indices:highlight};
}

function zContourSlice(vertices,z){
 const points=[];
 const add=point=>{if(!points.some(q=>distance(q,point)<edgeEpsilon))points.push(point);};
 for(let i=0;i<vertices.length;i++){
  const a=vertices[i],b=vertices[(i+1)%vertices.length],d=a[2]-z,e=b[2]-z;
  if(Math.abs(d)<edgeEpsilon)add(a);
  if(d*e<0)add(mix(a,b,d/(d-e)));
 }
 if(points.length<2)return null;
 // Clipping may insert collinear vertices. The positive slope constraint
 // means the intersection is one line even for a clipped convex polygon.
 const axis=Math.abs(points[1][0]-points[0][0])>=Math.abs(points[1][1]-points[0][1])?0:1;
 points.sort((a,b)=>a[axis]-b[axis]);return [points[0],points.at(-1)];
}

// For a convex form the supporting ring can be on any arc or straight flank.
// A vertical wall meets the widest ring. Shift the tip down by the actual
// contact height and add stock allowance along the surface normal.
function profileShift(profile,normal,clearance){
 const xy=Math.hypot(normal[0],normal[1]);
 if(xy<1e-12)return [0,0,clearance];
 const r=profile.supportRadius(normal[2]>1e-12?xy/normal[2]:Infinity);
 const k=r/xy+clearance;
 return [normal[0]*k,normal[1]*k,clearance*normal[2]-profile.offset(r)];
}
function cadContourPatches(model,facets,radius,offset,profile){
 if(!model.cadFaceRanges?.length)return {patches:[],remaining:facets,undercuts:0};
 const eligible=new Map(facets.map(facet=>[facet.index,facet]));
 const patches=[];let undercuts=0;
 for(const {first,last} of model.cadFaceRanges){
  const selected=[];
  for(let index=first;index<=last;index++)if(eligible.has(index))selected.push(eligible.get(index));
  if(!selected.length)continue;
  // Accumulate only within the original B-rep face. A shared mesh vertex on
  // two different STEP faces must not smooth out their actual trim/crease.
  const normals=new Map(),key=point=>point.map(value=>value.toFixed(8)).join(',');
  for(let index=first;index<=last;index++){
   const triangle=model.triangles[index],vertices=[triangle.slice(0,3),triangle.slice(3,6),triangle.slice(6)];
   const cross=facetNormal(vertices),length=Math.hypot(...cross);
   if(length<1e-13)continue;
   for(const [i,point] of vertices.entries()){
    const a=vertices[(i+1)%3].map((v,j)=>v-point[j]),b=vertices[(i+2)%3].map((v,j)=>v-point[j]);
    const cosine=a.reduce((sum,v,j)=>sum+v*b[j],0)/(Math.hypot(...a)*Math.hypot(...b));
    const weight=Math.acos(Math.max(-1,Math.min(1,cosine)))/length;
    const id=key(point),sum=normals.get(id)??[0,0,0];
    for(let axis=0;axis<3;axis++)sum[axis]+=cross[axis]*weight;
    normals.set(id,sum);
   }
  }
  for(const facet of selected){
   const cross=facetNormal(facet.source),length=Math.hypot(...cross);
   if(cross[2]/length<-.002){
    eligible.delete(facet.index);undercuts++;continue;
   }
   const vertices=facet.source.map(contact=>{
    const n=normals.get(key(contact)),size=n&&Math.hypot(...n);
    if(!size)return null;
    const normal=n.map(v=>v/size);
    const shift=profile&&profileShift(profile,normal,offset-radius);
    return {contact,normal,center:contact.map((v,i)=>v+(shift?shift[i]:offset*normal[i]-(i===2?radius:0)))};
   });
   if(vertices.some(vertex=>!vertex))continue;
   eligible.delete(facet.index);
   patches.push({facet:facet.index,vertices,seam:facet.source});
  }
 }
 return {patches,remaining:[...eligible.values()],undercuts};
}

function cadContourSections(patches,z){
 const segments=[];
 for(const {facet,vertices,seam} of patches){
  const intersections=[];
  const add=(a,b,t)=>{
   const center=mix(a.center,b.center,t);
   if(intersections.some(point=>distance(point.center,center)<edgeEpsilon))return;
   intersections.push({center,contact:mix(a.contact,b.contact,t),slopeZ:a.normal[2]+t*(b.normal[2]-a.normal[2])});
  };
  for(let i=0;i<vertices.length;i++){
   const a=vertices[i],b=vertices[(i+1)%vertices.length],u=a.center[2]-z,v=b.center[2]-z;
   if(Math.abs(u)<edgeEpsilon)add(a,a,0);
   if(u*v<0)add(a,b,u/(u-v));
  }
  if(intersections.length!==2||intersections.every(point=>point.slopeZ<-.002))continue;
  const [a,b]=intersections;
  if((a.slopeZ<-.002)!==(b.slopeZ<-.002)){
   const t=(a.slopeZ+.002)/(a.slopeZ-b.slopeZ),end=a.slopeZ<-.002?a:b;
   end.center=mix(a.center,b.center,t);end.contact=mix(a.contact,b.contact,t);
  }
  segments.push({facet,vertices:seam,side:1,centers:[a.center,b.center],contacts:[a.contact,b.contact]});
 }
 return segments;
}

function zContourRows(edges){
 const nodes=new Map(),unique=new Set();
 const at=point=>{
  const key=point.join(',');
  if(!nodes.has(key))nodes.set(key,{key,point,edges:[]});
  return nodes.get(key);
 };
 for(const [a,b] of edges){
  const from=at(a),to=at(b),key=[from.key,to.key].sort().join(':');
  if(from===to||unique.has(key))continue;
  unique.add(key);
  const edge={from,to};from.edges.push(edge);to.edges.push(edge);
 }
 const rows=[];
 const walk=(start,edge)=>{
  const row=[start.point];let node=start;
  while(edge&&!edge.used){
   edge.used=true;node=edge.from===node?edge.to:edge.from;row.push(node.point);
   edge=node.edges.length===2?node.edges.find(item=>!item.used):null;
  }
  if(row.length>1)rows.push(row);
 };
 for(const node of nodes.values())if(node.edges.length!==2)for(const edge of node.edges)walk(node,edge);
 for(const node of nodes.values())for(const edge of node.edges)walk(node,edge);
 return rows;
}

function joinAdjacentFacets(edges,ends,clear,maxGap){
 if(!ends.length||maxGap===0)return;
 const byEdge=new Map(),pending=[],degree=new Map();
 for(const [a,b] of edges)for(const point of [a,b]){
  const key=point.join(',');degree.set(key,(degree.get(key)??0)+1);
 }
 // A bridge can only raise a degree. A point already attached to two
 // certified edges can never need a seam lookup, even after later joins.
 for(const end of ends){
  if(degree.get(end.point.join(','))!==1)continue;
  const seam=commonEdge(end.vertices,end.contact);
  if(!seam)continue;
  const list=byEdge.get(seam)??[];
  for(const other of list){
   const gap=distance(end.point,other.point);
   if(end.facet!==other.facet&&end.side===other.side&&gap>0&&gap<=maxGap)
    pending.push({a:end.point,b:other.point,gap});
  }
  list.push(end);byEdge.set(seam,list);
 }
 pending.sort((a,b)=>a.gap-b.gap);
 for(const {a,b} of pending){
  const ka=a.join(','),kb=b.join(',');
  if(degree.get(ka)!==1||degree.get(kb)!==1||!clear(a,b))continue;
  edges.push([a,b]);degree.set(ka,2);degree.set(kb,2);
 }
}

function commonEdge(vertices,point){
 for(let i=0;i<vertices.length;i++){
  const a=vertices[i],b=vertices[(i+1)%vertices.length];
  const delta=b.map((value,j)=>value-a[j]),length=delta.reduce((sum,value)=>sum+value*value,0);
  if(length<1e-14)continue;
  const t=delta.reduce((sum,value,j)=>sum+value*(point[j]-a[j]),0)/length;
  if(t>edgeEpsilon&&t<1-edgeEpsilon&&Math.hypot(...point.map((value,j)=>value-a[j]-t*delta[j]))<edgeEpsilon)
   return [a,b].map(vertex=>vertex.map(value=>value.toFixed(6)).join(',')).sort().join(':');
 }
 return null;
}

export function generateZContour(model,p,{origin,limits,leadProof},progress=()=>{}){
 if(!p.zPrecleared)throw Error(Z_CONTOUR_PRECLEAR_MESSAGE);
 const profile=finishingProfile(p);
 const {areas,facets}=zContourFacets(model,p,limits,{profile});
 if(!facets.length)throw Error('A região selecionada não contém paredes no intervalo de inclinação e alturas.');
 const radius=p.diameter/2,cadError=model.cadTessellationToleranceMM??0;
 const safety=.008+2*cadError;
 if(safety>p.meshTolerance)throw Error('A tolerância é menor que a margem da malha STEP. Aumente a tolerância ou refine a malha de origem.');
 const offset=radius+p.allowance+safety;
 // The continuous offset no longer needs the full per-facet margin at its
 // vertices. The inflated cutter used below still verifies every full span.
 const cadOffset=radius+p.allowance+Math.min(safety,cadError+.018);
 const {patches,remaining,undercuts}=cadContourPatches(model,facets,radius,cadOffset,profile);
 if(!patches.length&&!remaining.length&&undercuts)
  throw Error('A seleção contém paredes reentrantes inacessíveis com a fresa vertical em 3 eixos.');
 // Inflate the complete meridian, including its transitions. Custom forms
 // use the oracle's normal shell rather than changing a nominal diameter.
 const shell=p.allowance+cadError;
 // Expanding both tangent radii and keeping the flat tip diameter fixed
 // preserves the arc centers in world space when the tip drops by shell.
 const envelope={...p,allowance:0};
 if(p.tool!=='form')envelope.diameter+=2*shell;
 if(p.tool==='barrel'){
  envelope.cornerRadius+=shell;envelope.barrelRadius+=shell;envelope.flute+=shell;
 }
 const toolOracle=createSurfaceOracle(model,envelope,progress,null,p.tool==='form'?shell:0);
 const assembly=finishingAssembly(model,p,cadError);
 const [ox,oy,oz]=origin.position;
 const snap=(point,z)=>[Number((point[0]-ox).toFixed(3))+ox,Number((point[1]-oy).toFixed(3))+oy,z];
 const top=Math.floor((limits.top-oz)*1000+1e-8),bottom=Math.ceil((limits.bottom-oz)*1000-1e-8);
 const step=Math.floor(p.depth*1000+1e-8),paths=[],layers=[];
 if((top-bottom)/step>4000)throw Error('Contorno 3D em Z: reduza a faixa ou aumente o passo vertical.');
 const sections=profile?null:createZContourSections(patches,remaining,radius,offset);
 let rejected=0,examined=0;
 const clear=(a,b)=>{
  if(areas.some(area=>area.segmentClearance(a,b)<(area.rectangle?radius:0)+edgeEpsilon))return false;
  if(toolOracle.violation([a[0],a[1],a[2]-shell],[b[0],b[1],b[2]-shell],true)>0)return false;
  return assembly.every(({height,oracle})=>oracle.violation([a[0],a[1],a[2]+height],[b[0],b[1],b[2]+height],true)<=0);
 };
 if(leadProof)leadProof.clear=clear;
 // Keep provenance only while planning. A close pair of endpoints can be
 // on opposite lips of an excluded face or on two unrelated walls.
 const endsOfCuts=leadProof?.fragments?new WeakMap():null;
 if(endsOfCuts)leadProof.adjacent=(a,b)=>{
  const u=endsOfCuts.get(a),v=endsOfCuts.get(b);
  if(!u||!v||a[2]!==b[2]||u.side!==v.side)return false;
  if(u.facet===v.facet)return true;
  const common=u.vertices.filter(c=>v.vertices.some(d=>c.every((x,i)=>Math.abs(x-d[i])<1e-7)));
  return common.length===2;
 };
 for(let plane=top;;plane=Math.max(bottom,plane-step)){
  const z=oz+plane/1000,edges=[],ends=[],segments=sections?sections(z):[
   ...cadContourSections(patches,z),...zContourLevelSegments(remaining,z,radius,offset,profile)
  ];
  const uncovered=new Map();let discarded=0,witness;
  const visit=(a,b,c,d,depth,from,to)=>{
   if(++examined>600000)throw Error('Contorno 3D em Z: a região excedeu o limite de verificação. Divida a seleção ou aumente o passo.');
   if(distance(a,b)<.001)return;
   const contained=areas.every(area=>area.segmentClearance(mix(c,a,.002),mix(d,b,.002))>=0);
   if(contained&&clear(a,b)){
    edges.push([a,b]);
    if(endsOfCuts){endsOfCuts.set(a,witness);endsOfCuts.set(b,witness);}
    if(from)ends.push({...from,point:a});
    if(to)ends.push({...to,point:b});
    return;
   }
   const middle=snap(mix(a,b,.5),z);
   if(depth<14&&distance(a,b)>Math.max(.018,p.meshTolerance/2)&&
    (clear(a,a)||clear(b,b)||clear(middle,middle))){
    const contact= mix(c,d,.5);
    visit(a,middle,c,contact,depth+1,from,null);visit(middle,b,contact,d,depth+1,null,to);
   }else discarded++;
  };
  for(const {centers:[a,b],contacts:[c,d],facet,vertices,side} of segments){
   if(endsOfCuts)witness={facet,side,vertices};
   const before=discarded;
   visit(snap(a,z),snap(b,z),c,d,0,{facet,side,vertices,contact:c},{facet,side,vertices,contact:d});
   // The unused normal of a vertical facet is not missing coverage if its
   // section has a fully verified cut from the other side.
   uncovered.set(facet,Math.min(uncovered.get(facet)??Infinity,discarded-before));
  }
  for(const count of uncovered.values())rejected+=count;
  // Join only offsets of adjacent, retained facets at the very same mesh edge.
  // Each half of the join is within the unused tolerance of a certified end.
  joinAdjacentFacets(edges,ends,clear,Math.max(0,2*(p.meshTolerance-safety-.002)));
  const rows=zContourRows(edges);
  if(rows.length){
   paths.push(...rows);layers.push(z);
   progress({message:'Conferindo os níveis do Contorno 3D em Z…',current:top-plane,total:Math.max(1,top-bottom)});
  }
  if(plane===bottom)break;
 }
 if(!paths.length&&p.tool==='form')throw Error('O perfil personalizado não alcança a parede nessa faixa de alturas. Confira a altura do diâmetro máximo, a inclinação e a folga até o fundo.');
 if(!paths.length&&p.tool==='barrel')throw Error('A fresa barril não alcança a parede nessa faixa de alturas. Confira a altura do diâmetro máximo, a inclinação e a folga até o fundo.');
 if(!paths.length)throw Error('Nenhum contorno pôde ser certificado. Confira a fresa, a seleção e as alturas.');
 // A vertical entry at a certified XY is clear at every higher tip position.
 // Transfers are made at the setup's safe height; fixture sweeps are checked
 // by the shared engine before this result can be simulated or exported.
 return {paths,p,origin,limits,modelSize:model.size,zContour:{layers,facets:facets.length,rejected,
  safety,stepdown:step/1000,cadPatches:patches.length,undercuts,checkedShank:p.shankDiameter>0,
  checkedHolder:!!p.holderDiameter}};
}

export function finishingAssembly(model,p,cadError){
 const assembly=[];
 if(p.shankDiameter>p.diameter)assembly.push({height:p.flute,oracle:createSurfaceOracle(model,{...p,tool:'flat',diameter:p.shankDiameter+.004,allowance:cadError})});
 if(p.holderDiameter>0)assembly.push({height:getToolReach(p),oracle:createSurfaceOracle(model,{...p,tool:'flat',diameter:p.holderDiameter+.004,allowance:cadError})});
 return assembly;
}

function zContourLevelSegments(facets,z,radius,offset,profile){
 const rows=[];
 for(const {index,normal,vertices} of facets){
  const shift=profile&&profileShift(profile,normal,offset-radius);
  const vertical=Math.abs(normal[2])<1e-10,contactZ=shift?z-shift[2]:z+radius-offset*normal[2];
  const slice=zContourSlice(vertices,contactZ);
  if(!slice)continue;
  for(const sign of vertical?[1,-1]:[1]){
   rows.push({facet:index,vertices,side:sign,contacts:slice,centers:slice.map(point=>[point[0]+sign*(shift?shift[0]:normal[0]*offset),point[1]+sign*(shift?shift[1]:normal[1]*offset),z])});
  }
 }
 return rows;
}
