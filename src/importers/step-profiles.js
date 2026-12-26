import {setupRotationPoint,setupRotationTransform} from '../projects/setup-update.js';

const tau=2*Math.PI, tolerance=.005, stepProfilesCache=new WeakMap(), stepHolesCache=new WeakMap(), stepPocketCache=new WeakMap(), stepContourCache=new WeakMap(), stepParallelCache=new WeakMap(), stepAdaptiveCache=new WeakMap();
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function unit(v){const length=Math.hypot(...v);if(!length)throw Error('Direção CAD inválida.');return v.map(x=>x/length);}
function args(text){
 const parts=[];let start=0,depth=0;
 for(let i=0;i<text.length;i++){
  if(text[i]==='(')depth++;else if(text[i]===')')depth--;
  else if(text[i]===','&&!depth){parts.push(text.slice(start,i).trim());start=i+1;}
 }
 return [...parts,text.slice(start).trim()];
}
function stepRecords(text){
 // Strings and comments may themselves contain semicolons, parentheses or IDs.
 const safe=text.replace(/'(?:[^']|'')*'|\/\*[\s\S]*?\*\//g,match=>match[0]==="'"?"''":" ");
 const records=new Map();
 for(const [,id,body] of safe.matchAll(/(#\d+)\s*=\s*([^;]+);/g)){
  if(records.size>=500000)throw Error('O STEP excede o limite para leitura de perfis CAD.');
  const type=body.match(/^([A-Z_][A-Z_0-9]*)\s*\(([\s\S]*)\)$/);
  records.set(id,type?{type:type[1],body,params:args(type[2])}:{body,params:[]});
 }
 return records;
}
function millimeterFactor(records){
 const factors=new Set();
 const resolve=(id)=>{
  const body=records.get(id)?.body??'';
  if(!/LENGTH_UNIT\s*\(/.test(body))return null;
  const si=body.match(/SI_UNIT\s*\(\s*(\$|\.[A-Z]+\.)\s*,\s*\.METRE\./);
  if(si){const scales={'$':1000,'.MILLI.':1,'.CENTI.':10,'.DECI.':100,'.MICRO.':.001,'.KILO.':1e6};return scales[si[1]]??NaN;}
  const conversion=body.match(/CONVERSION_BASED_UNIT\s*\(\s*''\s*,\s*(#\d+)/);
  const unitDefinition=records.get(conversion?.[1])?.body??'';
  const length=unitDefinition.match(/(?:LENGTH_MEASURE|POSITIVE_LENGTH_MEASURE)\s*\(\s*([+\-\d.E]+)\s*\)\s*,\s*(#\d+)\s*\)/)
   ??unitDefinition.match(/LENGTH_MEASURE_WITH_UNIT\s*\(\s*([+\-\d.E]+)\s*,\s*(#\d+)\s*\)/);
  if(length&&length[2]!==id){
   const ref=records.get(length[2])?.body??'';
   if(!ref.includes('CONVERSION_BASED_UNIT'))return Number(length[1])*resolve(length[2]);
  }
  return NaN;
 };
 for(const {body} of records.values()){
  const context=body.match(/GLOBAL_UNIT_ASSIGNED_CONTEXT\s*\(\s*\(([^)]*)/);
  if(context)for(const id of context[1].match(/#\d+/g)??[]){const factor=resolve(id);if(factor!==null)factors.add(factor);}
 }
 if(factors.size!==1||![...factors].every(value=>Number.isFinite(value)&&value>0))throw Error('As unidades das arestas do STEP são ambíguas ou não são suportadas.');
 return [...factors][0];
}
const quantized=values=>values.map(value=>Math.round(value*1000)).join(',');
function stepFaceKey(type,regions){
 const geometry=regions.map(({outer,edges})=>[outer,edges.map(edge=>edge.kind==='line'?edge.identity.slice(2).split(':').sort().join(':'):edge.identity+':'+edge.arcIdentity).sort().join('/')]).sort();
 const descriptor=type+JSON.stringify(geometry);
 let hash=0x6c62272e07bb014262b821756295c58dn;
 for(let i=0;i<descriptor.length;i++)hash=BigInt.asUintN(128,(hash^BigInt(descriptor.charCodeAt(i)))*0x1000000000000000000013bn);
 return 'step-face-'+hash.toString(16).padStart(32,'0');
}

// Read analytic Part 21 boundary curves. The mesh is used only for the setup
// transform. EDGE_LOOP supplies topology, so nearby endpoints are never joined
// by geometric proximity.
export function readSTEPProfiles(text,translationMM,original,oriented,options){
 return profilesFromRecords(stepRecords(text),translationMM,original,oriented,options);
}
function profilesFromRecords(records,translationMM,original,oriented,{detectLines=false,includeArcs=false,detectHoles=false,detectPocketFloors=false,detectContourFaces=false,detectParallelFaces=false,detectAdaptiveFaces=false}={}){
 if(detectAdaptiveFaces)detectParallelFaces=true;
 const scale=millimeterFactor(records);
 const transform=setupRotationTransform(original,oriented);
 if(!transform)throw Error('Não foi possível alinhar as arestas CAD à peça.');
 const vector=(id,type)=>{
  const r=records.get(id);
  if(r?.type!==type)throw Error('Coordenada STEP não suportada.');
  const v=r.params[1]?.slice(1,-1).split(',').map(Number);
  if(v?.length!==3||!v.every(Number.isFinite))throw Error('Coordenada STEP inválida.');
  return v;
 };
 const world=id=>vector(id,'CARTESIAN_POINT').map(v=>v*scale);
 const map=p=>setupRotationPoint(transform,p.map((v,i)=>v+translationMM[i]));
 const direction=id=>unit(vector(id,'DIRECTION'));
 const axes=id=>{
  const r=records.get(id);
  if(r?.type!=='AXIS2_PLACEMENT_3D')throw Error('Plano STEP inválido.');
  const center=world(r.params[1]);
  const normal=r.params[2]&&r.params[2]!=='$'?direction(r.params[2]):[0,0,1];
  const ref=r.params[3]&&r.params[3]!=='$'?direction(r.params[3]):Math.abs(normal[0])>.9?[0,1,0]:[1,0,0];
  const u=unit(ref.map((v,i)=>v-normal[i]*dot(ref,normal)));
  return {center,normal,u,v:cross(normal,u)};
 };
 for(const {type,params} of records.values())if(type==='ITEM_DEFINED_TRANSFORMATION'){
  const a=axes(params[2]),b=axes(params[3]);
  if(['center','u','normal'].some(key=>Math.hypot(...sub(a[key],b[key]))>1e-7))throw Error('Perfis de ocorrências STEP transformadas não são suportados.');
 }
 const vertex=id=>{
  const r=records.get(id);
  if(r?.type!=='VERTEX_POINT')throw Error('Vértice STEP não suportado.');
  return world(r.params[1]);
 };
 const loopEdges=loopId=>{
  const loop=records.get(loopId),ids=loop?.type==='EDGE_LOOP'?loop.params[1]?.match(/#\d+/g)??[]:[];
  if(!ids.length||ids.length>2000)throw Error('Aresta STEP inválida.');
  return ids.map(id=>{
   const item=records.get(id);
   if(item?.type!=='ORIENTED_EDGE')throw Error('Aresta STEP inválida.');
   return {id:item.params[3],reverse:item.params[4]==='.F.'};
  });
 };
 function edge(curveId,reverse,allowTilted=false){
  const curveEdge=records.get(curveId);
  if(curveEdge?.type!=='EDGE_CURVE')throw Error('Curva STEP inválida.');
  const [,first,last,support,sense]=curveEdge.params;
  const start=reverse?last:first,end=reverse?first:last,a=vertex(start),b=vertex(end);
  let curve=records.get(support);
  if(['SURFACE_CURVE','SEAM_CURVE'].includes(curve?.type))curve=records.get(curve.params[1]);
  if(curve?.type==='LINE')return {curveId,start,end,points:[map(a),map(b)],identity:'L:'+quantized(a)+':'+quantized(b),kind:'line'};
  // Full circles belong to closed profiles. Never pass a curve off as a line.
  if(detectLines&&(!includeArcs||start===end||curve?.type!=='CIRCLE'||!['.T.','.F.'].includes(sense)))return null;
  if(curve?.type!=='CIRCLE')throw Error('O perfil contém uma curva diferente de linha ou arco circular.');
  const {center,normal,u,v}=axes(curve.params[1]),radius=Number(curve.params[2])*scale;
  if(!(radius>0&&radius<=10000))throw Error('Raio STEP inválido.');
  const angle=p=>{const d=sub(p,center);if(Math.abs(Math.hypot(...d)-radius)>tolerance||Math.abs(dot(d,normal))>tolerance)throw Error('Arco STEP inconsistente.');return Math.atan2(dot(d,v),dot(d,u));};
  const alpha=angle(a),beta=angle(b),forward=(sense==='.T.')!==reverse,sign=forward?1:-1;
  const full=start===end,span=full?tau:((sign*(beta-alpha)%tau)+tau)%tau;
  if(span<1e-7)throw Error('Arco STEP sem extensão.');
  const normalReference=map(center.map((x,i)=>x+normal[i]));
  const placedCenter=map(center);
  if(!allowTilted&&Math.abs(Math.abs(normalReference[2]-placedCenter[2])-1)>1e-8)throw Error('O arco CAD não é paralelo ao plano XY.');
  if(detectLines&&Math.hypot(normalReference[0]-placedCenter[0],normalReference[1]-placedCenter[1])>1e-8)return null;
  const point=t=>center.map((x,i)=>x+radius*(Math.cos(t)*u[i]+Math.sin(t)*v[i]));
  // Keep the actual STEP vertices. Reserve their radial error in the 1 µm
  // chord budget for individual arcs, even on the first and last spans.
  const error=detectLines?Math.max(Math.hypot(...sub(point(alpha),a)),Math.hypot(...sub(point(beta),b))):0;
  if(error>.0001)return null; // Same vertex tolerance as saved STEP arcs.
  const step=Math.min(.15,2*Math.acos(Math.max(-1,1-(.001-error)/radius))),count=Math.max(detectLines?2:1,Math.ceil(span/step));
  if(count>4096)throw Error('Curva STEP extensa demais.');
  const points=Array.from({length:count+1},(_,i)=>map(i===0?a:i===count?b:point(alpha+sign*span*i/count)));
  const circle={center:placedCenter.slice(0,2),radius};
  if(detectLines){
   const sweep=sign*span*Math.sign(normalReference[2]-placedCenter[2]);
   return {start,end,points,arc:{...circle,sweep}};
  }
  const mid=point(alpha+sign*span/2);
  const identity=quantized([...center,...normal.map(x=>Math.abs(x))]);
  return {curveId,start,end,points,circle,full,sweep:span,identity,arcIdentity:'A:'+quantized([...center,radius])+':'+quantized(mid),kind:'arc'};
 }

 if(detectLines){
  // Only topological edges of real faces. Do not expose construction lines,
  // loose EDGE_CURVEs or unrelated geometry stored in the STEP document.
  const ids=new Set(),lines=[];
  for(const {type,params} of records.values())if(type==='ADVANCED_FACE'){
   for(const id of params[1]?.match(/#\d+/g)??[]){
    const bound=records.get(id);
    if(!['FACE_BOUND','FACE_OUTER_BOUND'].includes(bound?.type))continue;
    try{for(const item of loopEdges(bound.params[1]))ids.add(item.id);}catch{/* Malformed loop. */}
   }
  }
  for(const id of ids)try{
   const item=edge(id,false);
   if(!item||item.start===item.end)continue;
   const {points,arc}=item,a=points[0],b=points.at(-1);
   if(points.every(q=>Math.abs(a[2]-q[2])<1e-7))lines.push({id:'step-'+id.slice(1),a,b,...(arc?{points,arc}:{})});
  }catch{/* Unsupported edge. */}
  return lines;
 }
 const loopRoles=new Map();
 for(const {type,params} of records.values())if(type==='ADVANCED_FACE'&&records.get(params[2])?.type==='PLANE'){
  for(const id of params[1]?.match(/#\d+/g)??[]){
   const bound=records.get(id),role=bound?.type==='FACE_BOUND'?'hole':bound?.type==='FACE_OUTER_BOUND'?'rim':null;
   if(!role)continue;
   const roles=loopRoles.get(bound.params[1])??new Set();
   roles.add(role);loopRoles.set(bound.params[1],roles);
  }
 }
 const profiles=[],seen=new Map(),usedCurves=new Set(),circlesByLoop=new Map();
 const profilesByEdge=detectContourFaces?new Map():null;
 const planar=points=>points.every(p=>Math.abs(p[2]-points[0][2])<.00001);
 if(detectParallelFaces)return contourFaces();
 function addProfile(edges,role='unclassified',loopId){
  if(!edges.length||profiles.length>=2000||edges.some((e,i)=>e.end!==edges[(i+1)%edges.length].start))return;
  if(new Set(edges.map(e=>e.start)).size!==edges.length)return;
  const head=edges[0];
  let circle=null,matchKey;
  if(edges.every(e=>e.kind==='arc'&&e.identity===head.identity&&Math.abs(e.circle.radius-head.circle.radius)<1e-7)&&Math.abs(edges.reduce((sum,e)=>sum+e.sweep,0)-tau)<1e-6){
   circle=head.circle;matchKey='circle:'+role+':'+head.identity;
  }else matchKey='wire:'+edges.map(e=>e.kind==='arc'?e.arcIdentity:'L:'+e.identity.slice(2).split(':').sort().join(':')).sort().join('/');
  if(matchKey.length>48000)return;
  const points=edges.flatMap(e=>e.points.slice(0,-1)),z=points[0][2];
  if(points.length<3||points.length>12000||!planar(points))return;
  // Reject geometry from placements outside the corresponding tessellated part.
  if(points.some(([x,y,z])=>x<-.06||x>oriented.size[0]+.06||y<-.06||y>oriented.size[1]+.06||z< -oriented.size[2]-.06||z>.06))return;
  for(const e of edges)usedCurves.add(e.curveId);
  const descriptor=matchKey+(circle?':'+quantized([circle.radius]):'');
  const profile={matchKey,z,points:points.map(p=>p.slice(0,2)),...(circle?{circle}:{})};
  if(loopId&&(detectPocketFloors||detectHoles&&circle))circlesByLoop.set(loopId,{profile,edges:edges.map(e=>e.curveId),
   rounded:detectPocketFloors?roundedPocketEvidence(edges):null});
  if(profilesByEdge){
   const linked={profile:seen.get(descriptor)??profile,edges:edges.map(e=>e.curveId),joined:!loopId};
   for(const id of linked.edges){
    if(!profilesByEdge.has(id))profilesByEdge.set(id,[]);
    profilesByEdge.get(id).push(linked);
   }
  }
  if(seen.has(descriptor))return;
  seen.set(descriptor,profile);
  profiles.push(profile);
 }
 for(const [loopId,{type,params}] of records)if(type==='EDGE_LOOP'){
  try{
   addProfile(loopEdges(loopId).map(item=>edge(item.id,item.reverse)),[...(loopRoles.get(loopId)??[])].sort().join('+')||'unclassified',loopId);
  }catch{ /* Unsupported or non-planar loops remain unavailable for picking. */ }
 }

 // A horizontal chain may cross several faces without being a face's wire.
 // Join only original shared vertices and require exactly two edges per vertex.
 // Include the known wires in degree counts to reject branches at a wire.
 if(detectPocketFloors)return findSTEPFloors(records,circlesByLoop,axes,map,oriented.size,loopEdges,vertex);
 if(detectHoles)return findCylindricalSTEPHoles(records,circlesByLoop,loopEdges,edge,axes,map,scale);
 const edges=[],incident=new Map();
 for(const [id,{type}] of records)if(type==='EDGE_CURVE'){
  try{
   const item=edge(id,false);
   if(!planar(item.points))continue;
   if(item.start===item.end){if(item.full&&!usedCurves.has(id))addProfile([item]);continue;}
   edges.push(item);
   for(const vertexId of [item.start,item.end]){
    if(!incident.has(vertexId))incident.set(vertexId,[]);
    incident.get(vertexId).push(item);
   }
  }catch{ /* Unsupported boundaries are excluded from the analytic picker. */ }
 }
 const visited=new Set(usedCurves);
 for(const initial of edges){
  if(visited.has(initial.curveId))continue;
  const chain=[];let vertexId=initial.start,next=initial;
  while(next&&chain.length<2000&&!visited.has(next.curveId)){
   visited.add(next.curveId);
   const segment=next.start===vertexId?next:{...next,start:next.end,end:next.start,points:next.points.slice().reverse()};
   const neighbors=incident.get(vertexId);
   if(neighbors.length!==2)break;
   chain.push(segment);vertexId=segment.end;
   if(vertexId===initial.start){addProfile(chain);break;}
   next=incident.get(vertexId).find(item=>item!==next);
  }
 }
 return detectContourFaces?contourFaces():profiles;

 function contourFaces(){
  const faces=[];
  for(const [id,{type,params}] of records){
   if(type!=='ADVANCED_FACE')continue;
   const surface=records.get(params[2]);
   if(!['PLANE','CYLINDRICAL_SURFACE',...(detectParallelFaces?['SPHERICAL_SURFACE']:[]),...(detectAdaptiveFaces?['TOROIDAL_SURFACE']:[])].includes(surface?.type))continue;
   try{
    const {center,normal,u,v}=axes(surface.params[1]),origin=map(center);
    const direction=axis=>unit(sub(map(center.map((x,i)=>x+axis[i])),origin));
    const n=direction(normal),x=direction(u),y=direction(v);
    const project=point=>{const delta=sub(point,origin);return [dot(delta,x),dot(delta,y),dot(delta,n)];};
    const wires=(params[1]?.match(/#\d+/g)??[]).map(ref=>{
     const bound=records.get(ref),segments=loopEdges(bound?.params[1]);
     return {outer:bound.type==='FACE_OUTER_BOUND',forward:bound.params[2]==='.T.',segments};
    });
    if(surface.type==='TOROIDAL_SURFACE'){
     // A convex upper fillet of a round island is bounded by two full rims
     // and a seam used in both directions. Its horizontal projection is a disk.
     const [wire]=wires,major=Number(surface.params[2])*scale,minor=Number(surface.params[3])*scale;
     if(wires.length!==1||!wire.outer||wire.segments.length!==4||params[3]!=='.T.'||n[2]<1-1e-8||!(major>0&&minor>0))continue;
     const seams=wire.segments.filter(segment=>wire.segments.some(other=>other.id===segment.id&&other.reverse!==segment.reverse));
     if(seams.length!==2)continue;
     const rims=wire.segments.filter(({id})=>id!==seams[0].id).map(({id,reverse})=>edge(id,reverse,true)).sort((a,b)=>a.points[0][2]-b.points[0][2]);
     const rimMatches=(rim,z,radius)=>rim.full&&rim.circle&&Math.abs(rim.circle.radius-radius)<1e-5&&Math.hypot(...sub(rim.circle.center,origin.slice(0,2)))<1e-5&&rim.points.every(point=>Math.abs(point[2]-z)<1e-5);
     if(!rimMatches(rims[0],origin[2],major+minor)||!rimMatches(rims[1],origin[2]+minor,major))continue;
     const seam=records.get(seams[0].id);
     const rimVertices=rims.map(rim=>rim.start);
     if(seam?.type!=='EDGE_CURVE'||!rimVertices.every(id=>seam.params.slice(1,3).includes(id)))continue;
     faces.push({kind:'upper-torus',outline:[rims[0].points.slice(0,-1)],contact:{center:origin,major,minor}});
     continue;
    }
    const edgeIds=new Set(wires.flatMap(({segments})=>segments.map(({id})=>id)));
    const linked=new Set([...edgeIds].flatMap(id=>profilesByEdge?.get(id)??[]));
    const loops=[...new Set([...linked].filter(wire=>wire.joined||wire.edges.every(id=>edgeIds.has(id))).map(wire=>wire.profile))];
    let regions;
    try{
     regions=wires.map(({outer,forward,segments})=>({outer,forward,edges:segments.map(({id,reverse})=>edge(id,reverse,true))}));
    }catch{ /* An unreadable trim cannot establish that a click is inside the CAD face. */ }
    const faceId=detectParallelFaces&&regions?stepFaceKey(surface.type,regions):id;
    if(surface.type==='PLANE'){
     const closed=regions?.every(({edges})=>edges.every((edge,i)=>edge.end===edges[(i+1)%edges.length].start));
     const trims=closed?regions.map(({outer,edges})=>({outer,points:edges.flatMap(e=>e.points.slice(0,-1)).map(project)})):null;
     const outer=trims?.filter(trim=>trim.outer);
     const trim=outer?.length===1?{outer:outer[0].points,holes:trims.filter(trim=>!trim.outer).map(trim=>trim.points)}:null;
     const outline=trim&&Math.abs(n[2])>1e-5?[...regions.filter(region=>region.outer),...regions.filter(region=>!region.outer)].map(region=>region.edges.flatMap(e=>e.points.slice(0,-1))):null;
     const straight=detectParallelFaces&&outline?.length===1&&regions[0].edges.every(e=>e.kind==='line');
     const points=trim?.outer,turns=straight?points.map((a,i)=>{const b=points[(i+1)%points.length],c=points[(i+2)%points.length];return cross(sub(b,a),sub(c,b))[2];}):[];
     const convex=turns.some(v=>Math.abs(v)>1e-8)&&!(turns.some(v=>v< -1e-8)&&turns.some(v=>v>1e-8));
     const planarFacets=convex?outline[0].slice(1,-1).map((b,i)=>[...outline[0][0],...b,...outline[0][i+2]]):[];
     faces.push({id:faceId,project,loops,trim,...(detectParallelFaces?{outline,planarFacets,kind:'plane'}:{})});
    }else if(surface.type==='SPHERICAL_SURFACE'){
     const radius=Number(surface.params[2])*scale;
     const rim=regions?.length===1&&regions[0].outer&&regions[0].edges.length===1?regions[0].edges[0]:null;
     if(!rim?.full||!rim.circle||!(radius>0)||!['.T.','.F.'].includes(params[3]))continue;
     const outline=rim.points.slice(0,-1),height=outline[0][2],delta=height-origin[2];
     if(delta<-1e-6||delta>=radius||Math.hypot(...sub(rim.circle.center,origin.slice(0,2)))>1e-5||Math.abs(Math.hypot(delta,rim.circle.radius)-radius)>1e-5)continue;
     const ccw=outline.reduce((sum,a,i)=>{const b=outline[(i+1)%outline.length];return sum+(a[0]-origin[0])*(b[1]-origin[1])-(a[1]-origin[1])*(b[0]-origin[0]);},0)>0;
     if(ccw!==(regions[0].forward===(params[3]==='.T.')))continue;
     const contact={kind:'sphere',center:origin,radius,rim:rim.circle.radius};
     if(origin[2]+radius>.015||!planar(outline))continue;
     faces.push({id:faceId,kind:'sphere',outline:[outline],contact});
    }else{
     const radius=Number(surface.params[2])*scale;
     // Match only a verified full cylindrical band. Tessellated points on a
     // circular facet are chords, so compare the triangle vertices to the surface.
     const circles=regions?.flatMap(({edges})=>edges.filter(e=>e.full).map(e=>e.points.map(project))).filter(points=>points.every(p=>Math.abs(p[2]-points[0][2])<1e-5&&Math.abs(Math.hypot(p[0],p[1])-radius)<1e-5));
     const heights=[...new Set(circles?.map(points=>Math.round(points[0][2]*1e6)/1e6))].sort((a,b)=>a-b);
     const band=heights.length===2&&regions.flatMap(r=>r.edges).every(e=>e.full||e.kind==='line')?heights:null;
     if(radius>0){
      const heights=band&&Math.hypot(n[0],n[1])<1e-8?band.map(z=>origin[2]+z*n[2]).sort((a,b)=>a-b):null;
      const horizontal=detectParallelFaces&&band&&Math.abs(n[2])<1e-8;
      const axis=n.slice(0,2),cross=[-axis[1],axis[0]];
      const contact=heights?{kind:'cylinder',center:origin,radius,bottom:heights[0],top:heights[1]}:horizontal?
       {kind:'horizontal-cylinder',center:origin,radius,rim:radius,axis,cross,band}:null;
      const projected=(u,v)=>[origin[0]+u*axis[0]+v*cross[0],origin[1]+u*axis[1]+v*cross[1],origin[2]];
      const outline=horizontal?[[projected(band[0],-radius),projected(band[1],-radius),projected(band[1],radius),projected(band[0],radius)]]:null;
      faces.push({id:faceId,project,loops,radius,band,...(detectParallelFaces?{kind:horizontal?'horizontal-cylinder':'wall',contact,outline}:{})});
     }
    }
   }catch{ /* Unsupported face topology is not selectable. */ }
  }
  return faces;
 }
}

const faceMatchTolerance=.00001;
function inCADTrim(point,polygon){
 let inside=false;
 for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
  const [ax,ay]=polygon[j],[bx,by]=polygon[i],[px,py]=point;
  const dx=bx-ax,dy=by-ay,len=dx*dx+dy*dy;
  const t=len?Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/len)):0;
  if(Math.hypot(px-ax-t*dx,py-ay-t*dy)<=tolerance)return null;
  if((ay>py)!==(by>py)&&px<ax+(py-ay)*dx/dy)inside=!inside;
 }
 return inside;
}

export function stepContourFaceAt(faces,hit){
 if(!hit)return {reason:'miss'};
 const matches=[];
 for(const face of faces){
  const point=face.project(hit.point);
  if(face.radius){
   if(face.band&&(point[2]<face.band[0]-faceMatchTolerance||point[2]>face.band[1]+faceMatchTolerance))continue;
   if(hit.vertices.some(vertex=>{
    const [x,y]=face.project(vertex);return Math.abs(Math.hypot(x,y)-face.radius)>faceMatchTolerance;
   }))continue;
   matches.push(face.band?face:null);
  }else{
   if(hit.vertices.some(vertex=>Math.abs(face.project(vertex)[2])>faceMatchTolerance))continue;
   if(!face.trim){matches.push(null);continue;}
   const outer=inCADTrim(point,face.trim.outer),holes=face.trim.holes.map(hole=>inCADTrim(point,hole));
   if(outer===false||holes.includes(true))continue;
   matches.push(outer===null||holes.includes(null)?null:face);
  }
 }
 if(matches.length>1)return {reason:'ambiguous'};
 if(!matches[0])return {reason:matches.length?'trim':'unsupported'};
 return matches[0].loops.length?{loops:matches[0].loops}:{reason:'no-loops'};
}

// Pair full circular rims through their shared B-rep edges. A circle on an
// outer boss or a slot with partial cylindrical walls is not a drill candidate.
const holeFaces=new WeakMap();
export function stepHoleFaces(profile){return holeFaces.get(profile)?.slice()??[];}
function findCylindricalSTEPHoles(records,circlesByLoop,loopEdges,edge,axes,map,scale){
 const eps=1e-5,wallByEdge=new Map(),planarRims=[],planarByEdge=new Map();
 const sameXY=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<=eps;
 const sameZ=(a,b)=>Math.abs(a-b)<=eps;
 const add=(index,key,value)=>{if(!index.has(key))index.set(key,[]);index.get(key).push(value);};
 const planeDirection=placement=>{
  const {center,normal}=axes(placement),a=map(center),b=map(center.map((v,i)=>v+normal[i])),direction=sub(b,a);
  return Math.hypot(direction[0],direction[1])<=eps?{center:a,up:direction[2]>0}:null;
 };
 for(const [faceId,{type,params}] of records)if(type==='ADVANCED_FACE'){
  const surface=records.get(params[2]);
  if(!['PLANE','CYLINDRICAL_SURFACE'].includes(surface?.type)||!['.T.','.F.'].includes(params[3]))continue;
  try{
   const frame=planeDirection(surface.params[1]);if(!frame)continue;
   const bounds=(params[1]?.match(/#\d+/g)??[]).map(id=>records.get(id));
   if(surface.type==='PLANE'){
    const up=frame.up===(params[3]==='.T.');
    for(const bound of bounds){
     const circle=circlesByLoop.get(bound?.params[1]);
     if(!circle||!sameZ(circle.profile.z,frame.center[2])||!['FACE_BOUND','FACE_OUTER_BOUND'].includes(bound.type))continue;
     const rim={...circle,faceId,opening:bound.type==='FACE_BOUND',disk:bounds.length===1&&bound.type==='FACE_OUTER_BOUND',up};
     planarRims.push(rim);for(const id of rim.edges)add(planarByEdge,id,rim);
    }
    continue;
   }
   if(params[3]!=='.F.'||!bounds.length)continue;
   const radius=Number(surface.params[2])*scale;
   const boundary=bounds.flatMap(bound=>loopEdges(bound.params[1])).map(item=>edge(item.id,item.reverse));
   const arcs=boundary.filter(item=>item.kind==='arc');
   if(arcs.length<2||arcs.some(arc=>!sameXY(arc.circle.center,frame.center)||Math.abs(arc.circle.radius-radius)>eps))continue;
   const z=arc=>arc.points[0][2],top=Math.max(...arcs.map(z)),bottom=Math.min(...arcs.map(z));
   const endPlane=value=>sameZ(value,top)||sameZ(value,bottom);
   if(top-bottom<=eps||arcs.some(arc=>!endPlane(z(arc))))continue;
   // A wall may have longitudinal seams, but no cutouts or interrupted rims.
   if(boundary.some(item=>item.kind!=='arc'&&(!sameXY(item.points[0],item.points[1])||!item.points.every(p=>endPlane(p[2]))||sameZ(item.points[0][2],item.points[1][2]))))continue;
   const wall={top,bottom,faceId,upper:arcs.filter(arc=>sameZ(z(arc),top)).map(arc=>arc.curveId),lower:arcs.filter(arc=>sameZ(z(arc),bottom)).map(arc=>arc.curveId)};
   for(const id of new Set(wall.upper))add(wallByEdge,id,wall);
  }catch{ /* Unknown face formats cannot certify a drilled hole. */ }
 }
 const holes=[];
 for(const rim of planarRims){
  if(!rim.opening||!rim.up)continue;
  const owners=rim.edges.map(id=>wallByEdge.get(id)??[]);
  if(!owners.every(list=>list.length===1))continue;
  const walls=[...new Set(owners.flat())],upper=new Set(rim.edges),bottom=walls[0].bottom;
  if(!walls.every(wall=>sameZ(wall.top,rim.profile.z)&&sameZ(wall.bottom,bottom)&&wall.upper.every(id=>upper.has(id))))continue;
  const lower=new Set(walls.flatMap(wall=>wall.lower));
  const ends=(planarByEdge.get(lower.values().next().value)??[]).filter(end=>sameZ(end.profile.z,bottom)&&end.edges.length===lower.size&&end.edges.every(id=>lower.has(id)));
  const end=ends.length===1?ends[0]:null;
  const type=end?.opening&&!end.up?'through':end?.disk&&end.up?'blind':null;
  // An exit into another feature, or a nonplanar floor, provides no final depth.
  const profile={...rim.profile,drilling:{type,entryZ:rim.profile.z,bottomZ:type?bottom:null}};
  if(type)holeFaces.set(profile,[rim.faceId,...walls.map(wall=>wall.faceId),end.faceId]);
  holes.push(profile);
 }
 return holes;
}
// Keep extra evidence local. Manual picks and saved CAD geometry retain their
// original shape, including floors with islands or without a matching top rim.
const pocketEvidence=new WeakMap();
// Narrow pilot: four straight walls joined tangentially by quarter circles.
// A missing arc or a sharp corner cannot certify any positive cutter radius.
function roundedPocketEvidence(edges){
 if(edges.length!==8)return null;
 let radius=Infinity,twiceArea=0;
 for(const [i,edge] of edges.entries()){
  const next=edges[(i+1)%edges.length];
  if(edge.kind===next.kind)return null;
  const [arc,line]=edge.kind==='arc'?[edge,next]:[next,edge];
  const [a,b]=line.points,dx=b[0]-a[0],dy=b[1]-a[1],joint=next.points[0],center=arc.circle.center;
  if(Math.abs(arc.sweep-Math.PI/2)>1e-5||Math.hypot(dx,dy)<1e-5||
   Math.abs(dx*(joint[0]-center[0])+dy*(joint[1]-center[1]))>1e-5*Math.hypot(dx,dy))return null;
  radius=Math.min(radius,arc.circle.radius);
  // Green's theorem on the analytic wire. Replace each chord by its
  // signed circular segment, independent of tessellation density.
  const p=edge.points[0],q=edge.points.at(-1);
  twiceArea+=p[0]*q[1]-q[0]*p[1];
  if(edge.kind==='arc'){
   const {center:[x,y],radius:r}=edge.circle;
   const sign=Math.sign((p[0]-x)*(q[1]-y)-(q[0]-x)*(p[1]-y));
   if(!sign)return null;
   twiceArea+=sign*r*r*(edge.sweep-Math.sin(edge.sweep));
  }
 }
 return {minRadius:radius,area:Math.abs(twiceArea)/2};
}
export function stepPocketEvidence(floor){
 const evidence=pocketEvidence.get(floor);
 if(!evidence||evidence.openings.filter(points=>sameOpening(floor.loops[0],points)).length!==1)return null;
 return {minRadius:evidence.minRadius,area:evidence.area,faceId:evidence.faceId};
}
function sameOpening(loop,points){
 if(loop.length!==points.length)return false;
 const near=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<=1e-5;
 const start=points.findIndex(point=>near(loop[0],point));
 return start>=0&&[1,-1].some(sign=>loop.every((point,i)=>near(point,points[(start+points.length+sign*i)%points.length])));
}
// A floor uses the complete face wire set, not separate circles or a projected mesh.
function findSTEPFloors(records,profilesByLoop,axes,map,size,loopEdges,vertex){
 const floors=[],openings=[],keys=new Set(),ambiguous=new Set(),eps=1e-5;
 for(const [faceId,{type,params}] of records)if(type==='ADVANCED_FACE'){
  const plane=records.get(params[2]);
  if(plane?.type!=='PLANE'||!['.T.','.F.'].includes(params[3]))continue;
  try{
   const {center,normal}=axes(plane.params[1]),a=map(center),b=map(center.map((v,i)=>v+normal[i])),normalZ=(b[2]-a[2])*(params[3]==='.T.'?1:-1);
   if(normalZ<=0||Math.hypot(b[0]-a[0],b[1]-a[1])>eps)continue;
   const bounds=(params[1]?.match(/#\d+/g)??[]).map(id=>records.get(id));
   const outer=bounds.filter(bound=>bound?.type==='FACE_OUTER_BOUND'),inner=bounds.filter(bound=>bound?.type==='FACE_BOUND');
   if(outer.length!==1||outer.length+inner.length!==bounds.length)continue;
   const wires=[outer[0],...inner].map(bound=>profilesByLoop.get(bound.params[1]));
   const profiles=wires.map(wire=>wire?.profile);
   const planeZ=profiles[0]?.z;
   if(Math.abs(a[2])<=eps)for(const profile of profiles.slice(1))if(profile&&Math.abs(profile.z)<=eps)openings.push(profile.points);
   if(!Number.isFinite(planeZ)||planeZ>=-eps||planeZ< -size[2]-eps||profiles.some(profile=>!profile||Math.abs(profile.z-planeZ)>eps))continue;
   if(profiles.some(profile=>profile.points.some(point=>point.some((v,i)=>v< -eps||v>size[i]+eps))))continue;
   const key=profile=>profile.matchKey+(profile.circle?':r'+quantized([profile.circle.radius]):'');
   const matchKey=JSON.stringify([key(profiles[0]),profiles.slice(1).map(key).sort()]);
   if(matchKey.length>48000||profiles.reduce((sum,profile)=>sum+profile.points.length,0)>160000)continue;
   if(keys.has(matchKey)){ambiguous.add(matchKey);continue;}
   keys.add(matchKey);
   const loops=profiles.map(profile=>profile.points.map(point=>point.map((value,i)=>Math.max(0,Math.min(size[i],value)))));
   const min=[Infinity,Infinity],max=[-Infinity,-Infinity];
   for(const point of loops[0])for(let i=0;i<2;i++){min[i]=Math.min(min[i],point[i]);max[i]=Math.max(max[i],point[i]);}
   floors.push({floor:{matchKey,planeZ:Math.max(-size[2],planeZ),loops,bounds:{min,max}},boundaryEdges:wires.flatMap(wire=>wire.edges),
    rounded:wires[0].rounded,faceId});
  }catch{ /* Skip partial or unsupported wire sets. */ }
 }
 // A pocket has a rising wall on the outside, or around an inner island
 // when the surrounding floor is open at the outside of the part.
 const rimHeights=new Map(floors.flatMap(({boundaryEdges})=>boundaryEdges.map(id=>[id,-Infinity]))),vertexZ=new Map();
 for(const {type,params} of records.values())if(type==='ADVANCED_FACE')try{
  const ids=(params[1]?.match(/#\d+/g)??[]).flatMap(id=>loopEdges(records.get(id)?.params[1])).map(item=>item.id);
  const rims=ids.filter(id=>rimHeights.has(id));if(!rims.length)continue;
  let highest=-Infinity;
  for(const id of ids){
   const edge=records.get(id);if(edge?.type!=='EDGE_CURVE')continue;
   for(const end of edge.params.slice(1,3)){
    if(!vertexZ.has(end))vertexZ.set(end,map(vertex(end))[2]);
    highest=Math.max(highest,vertexZ.get(end));
   }
  }
  for(const id of rims)rimHeights.set(id,Math.max(rimHeights.get(id),highest));
 }catch{ /* An unsupported adjacent face cannot establish a rising wall. */ }
 return floors.filter(({floor,boundaryEdges})=>!ambiguous.has(floor.matchKey)&&boundaryEdges.some(id=>rimHeights.get(id)>floor.planeZ+eps)).map(({floor,rounded,faceId,boundaryEdges})=>{
  // The assisted subset excludes circular blind holes, islands and steps.
  if(rounded&&floor.loops.length===1&&boundaryEdges.every(id=>Math.abs(rimHeights.get(id))<=eps))
   pocketEvidence.set(floor,{...rounded,faceId,openings});
  return floor;
 });
}
// Instances can share the decoded STEP records, never the placed geometry.
// A weak value lets the parser release large B-reps between calculations.
const decodedSteps=new WeakMap();
function recordsForStep(step){
 const cached=decodedSteps.get(step)?.deref();
 if(cached)return cached;
 const binary=atob(step.data);
 const text=new TextDecoder().decode(Uint8Array.from(binary,char=>char.charCodeAt(0)));
 const records=stepRecords(text);
 if(typeof WeakRef==='function')decodedSteps.set(step,new WeakRef(records));
 return records;
}
// The existing profile readers inspect all faces. Bind automatic selections
// only when every face belongs to one untransformed closed STEP solid.
export function stepScaleToMm(step){return millimeterFactor(recordsForStep(step));}
// For automatic prismatic selection, require each analytic vertex to occur
// in the independently tessellated body at the declared scale and offset.
export function stepVerticesMatch(step,model){
 const records=recordsForStep(step),scale=millimeterFactor(records),vertices=new Set();
 const key=point=>point.map(v=>Math.round(v*10000)).join(',');
 for(const triangle of model.triangles)for(let i=0;i<9;i+=3)vertices.add(key(triangle.slice(i,i+3)));
 let count=0;
 for(const {type,params} of records.values())if(type==='VERTEX_POINT'){
  const record=records.get(params[1]);
  if(record?.type!=='CARTESIAN_POINT')return false;
  const xyz=record.params[1]?.slice(1,-1).split(',').map((x,i)=>Number(x)*scale+step.translationMM[i]);
  if(xyz?.length!==3||!vertices.has(key(xyz)))return false;
  count++;
 }
 return count>0;
}
export function stepSelectionBody(step){
 const records=recordsForStep(step),solids=[],faces=[];
 for(const [id,{type}] of records){
  if(type==='MANIFOLD_SOLID_BREP')solids.push(id);
  if(type==='ADVANCED_FACE')faces.push(id);
  if(['BREP_WITH_VOIDS','ITEM_DEFINED_TRANSFORMATION','MAPPED_ITEM'].includes(type))return null;
 }
 if(solids.length!==1||!faces.length)return null;
 const shell=records.get(records.get(solids[0]).params[1]);
 if(shell?.type!=='CLOSED_SHELL')return null;
 const owned=new Set(shell.params[1]?.match(/#\d+/g));
 return owned.size===faces.length&&faces.every(id=>owned.has(id))?solids[0]:null;
}
function stepDataForModel(source,original,oriented,{detectHoles=false,detectPocketFloors=false,detectContourFaces=false,detectParallelFaces=false,detectAdaptiveFaces=false}={}){
 if(!source?.step)return [];
 const cache=detectAdaptiveFaces?stepAdaptiveCache:detectParallelFaces?stepParallelCache:detectContourFaces?stepContourCache:detectPocketFloors?stepPocketCache:detectHoles?stepHolesCache:stepProfilesCache,cached=cache.get(oriented);
 if(cached?.source===source.step)return cached.profiles;
 const profiles=profilesFromRecords(recordsForStep(source.step),source.step.translationMM,original,oriented,{detectHoles,detectPocketFloors,detectContourFaces,detectParallelFaces,detectAdaptiveFaces});
 cache.set(oriented,{source:source.step,profiles});
 return profiles;
}
export function stepLinesForModel(source,original,oriented,{includeArcs=false}={}){
 if(!source?.step)return [];
 return profilesFromRecords(recordsForStep(source.step),source.step.translationMM,original,oriented,{detectLines:true,includeArcs});
}
export function stepHolesForModel(source,original,oriented){
 return stepDataForModel(source,original,oriented,{detectHoles:true});
}
export function stepPocketFloorAt(floors,model,xy){
 const [x,y]=xy;
 const inside=loop=>{
  let hit=false;
  for(let i=0,j=loop.length-1;i<loop.length;j=i++){
   const [ax,ay]=loop[j],[bx,by]=loop[i];
   if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)hit=!hit;
  }
  return hit;
 };
 const candidates=floors.filter(({loops,bounds})=>x>bounds.min[0]&&x<bounds.max[0]&&y>bounds.min[1]&&y<bounds.max[1]&&inside(loops[0])&&!loops.slice(1).some(inside));
 if(!candidates.length)return null;
 let surface=-Infinity;
 for(const [ax,ay,az,bx,by,bz,cx,cy,cz] of model.triangles){
  if(x<Math.min(ax,bx,cx)||x>Math.max(ax,bx,cx)||y<Math.min(ay,by,cy)||y>Math.max(ay,by,cy))continue;
  const denom=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(denom)<1e-12)continue;
  const u=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/denom,v=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/denom;
  if(u>=-1e-9&&v>=-1e-9&&u+v<=1+1e-9)surface=Math.max(surface,u*az+v*bz+(1-u-v)*cz);
 }
 // The mesh is used only for visibility. The floor height and both kinds of
 // contour stay in the original CAD coordinates.
 const visible=candidates.filter(floor=>Math.abs(floor.planeZ-surface)<1e-5);
 return visible.length===1?{...visible[0],seed:xy.slice()}:null;
}
export function stepPocketFloorsForModel(source,original,oriented){
 return stepDataForModel(source,original,oriented,{detectPocketFloors:true});
}
export function stepAdaptiveFacesForModel(source,original,oriented){
 return stepDataForModel(source,original,oriented,{detectAdaptiveFaces:true});
}
export function stepParallelFacesForModel(source,original,oriented){
 return stepDataForModel(source,original,oriented,{detectParallelFaces:true});
}

export function stepParallelFaceAt(faces,hit){
 if(!hit)return null;
 const candidates=faces.filter(face=>{
  if(face.kind==='sphere'){
   const {center,radius}=face.contact;
   return hit.vertices.every(vertex=>vertex[2]>=face.outline[0][0][2]-faceMatchTolerance&&Math.abs(Math.hypot(...sub(vertex,center))-radius)<=faceMatchTolerance);
  }
  if(face.kind==='horizontal-cylinder')return hit.vertices.every(vertex=>{
   const [u,v,z]=face.project(vertex);
   return z>=face.band[0]-faceMatchTolerance&&z<=face.band[1]+faceMatchTolerance&&Math.abs(Math.hypot(u,v)-face.radius)<=faceMatchTolerance;
  });
  return face.kind==='plane'&&face.trim&&hit.vertices.every(vertex=>Math.abs(face.project(vertex)[2])<=faceMatchTolerance)&&
   inCADTrim(face.project(hit.point),face.trim.outer)===true&&face.trim.holes.every(hole=>inCADTrim(face.project(hit.point),hole)===false);
 });
 const [face]=candidates;
 return candidates.length===1&&face.outline&&faces.filter(other=>other.id===face.id).length===1?face:null;
}

export function stepParallelJob(source,original,oriented,ids){
 if(!source?.step){if(ids)throw Error('A seleção de faces exige o STEP original. Selecione novamente.');return null;}
 let faces;
 try{faces=stepParallelFacesForModel(source,original,oriented);}catch(error){if(ids)throw error;return {contacts:[],planarFacets:[]};}
 const regions=ids?.map(id=>{
  const matches=faces.filter(item=>item.id===id);
  const [face]=matches;
  if(matches.length!==1||!face?.outline)throw Error('Uma face CAD ficou inválida nesta orientação. Selecione novamente.');
  const loops=face.outline.map(loop=>loop.map(point=>point.slice(0,2).map((v,axis)=>Math.min(oriented.size[axis],Math.max(0,v)))));
  const min=[Infinity,Infinity],max=[-Infinity,-Infinity];
  for(const point of loops[0])for(let i=0;i<2;i++){min[i]=Math.min(min[i],point[i]);max[i]=Math.max(max[i],point[i]);}
  return {loops,bounds:{min,max},planeZ:0};
 });
 return {regions,contacts:faces.flatMap(face=>face.contact?[face.contact]:[]),planarFacets:faces.flatMap(face=>face.planarFacets??[])};
}

export function stepParallelOutline(source,original,oriented,ids){
 if(!ids.length)return {edges:[],bounds:null};
 try{
  const edges=[],bounds={min:[Infinity,Infinity],max:[-Infinity,-Infinity]};
  for(const face of stepParallelFacesForModel(source,original,oriented))if(ids.includes(face.id))for(const loop of face.outline??[])for(let i=0;i<loop.length;i++){
   const a=loop[i];edges.push([a,loop[(i+1)%loop.length]]);
   for(let axis=0;axis<2;axis++){bounds.min[axis]=Math.min(bounds.min[axis],a[axis]);bounds.max[axis]=Math.max(bounds.max[axis],a[axis]);}
  }
  return {edges,bounds:edges.length?bounds:null};
 }catch{return {edges:[],bounds:null};}
}

export function stepContourFacesForModel(source,original,oriented){
 return stepDataForModel(source,original,oriented,{detectContourFaces:true});
}
export function stepProfilesForModel(source,original,oriented){
 return stepDataForModel(source,original,oriented);
}
export function matchSTEPProfile(previous,candidates){
 if(!previous)return null;
 const same=candidates.filter(profile=>profile.matchKey===previous.matchKey);
 if(!previous.circle)return same.length===1?same[0]:null;
 const exact=same.filter(profile=>profile.circle&&Math.abs(profile.circle.radius-previous.circle.radius)<1e-6);
 if(exact.length===1)return exact[0];
 // Radius edits are safe to remap only when the circle's role on the
 // planar face is known and there's one candidate with the same center and axis.
 return /^circle:(hole|rim):/.test(previous.matchKey)&&same.length===1&&same[0].circle?same[0]:null;
}


// Compare the single-solid representation and its referenced geometry. Headers,
// product labels, styling and STEP instance numbering do not define the body.
export function sameSTEPGeometry(previous,next){
 if(!previous||!next||previous.translationMM.some((value,index)=>Math.abs(value-next.translationMM[index])>1e-8))return false;
 if(previous.data===next.data)return true;
 try{
  const graphs=[previous,next].map(source=>{
   const records=stepRecords(atob(source.data));
   const roots=[...records].filter(([,record])=>['MANIFOLD_SOLID_BREP','BREP_WITH_VOIDS'].includes(record.type));
   if(roots.length!==1||[...records.values()].some(record=>record.type==='ITEM_DEFINED_TRANSFORMATION'))return null;
   const solid=roots[0][0];
   const reps=[...records].filter(([,record])=>record.type==='ADVANCED_BREP_SHAPE_REPRESENTATION'&&(record.params[1]?.match(/#\d+/g)??[]).includes(solid));
   if(reps.length!==1)return null;
   const [,items,context]=reps[0][1].params;
   const units=records.get(context)?.body.match(/GLOBAL_UNIT_ASSIGNED_CONTEXT\s*\(\s*\(([^)]*)/);
   if(!units)return null;
   return {records,ids:[...(items.match(/#\d+/g)??[]),...(units[1].match(/#\d+/g)??[])]};
  });
  const [a,b]=graphs;
  if(!a||!b||a.ids.length!==b.ids.length)return false;
  const queue=a.ids.map((id,index)=>[id,b.ids[index]]),visited=new Set();
  const refs=/#\d+/g;
  const numbers=/([,(])([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:E[+-]?\d+)?)(?=[,)])/g;
  const geometry=record=>record?.body.replace(/\s+/g,'').replace(numbers,(_,prefix,value)=>prefix+String(Number(value)));
  for(let index=0;index<queue.length;index++){
   if(queue.length>3000000)return false;
   const [left,right]=queue[index],pair=left+':'+right;
   if(visited.has(pair))continue;
   visited.add(pair);
   const shapeA=geometry(a.records.get(left)),shapeB=geometry(b.records.get(right));
   if(!shapeA||!shapeB||shapeA.replace(refs,'#')!==shapeB.replace(refs,'#'))return false;
   const matchesA=shapeA.match(refs)??[],matchesB=shapeB.match(refs)??[];
   for(let i=0;i<matchesA.length;i++)queue.push([matchesA[i],matchesB[i]]);
  }
  return true;
 }catch{return false;}
}
