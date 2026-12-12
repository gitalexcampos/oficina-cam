import {setupRotationPoint,setupRotationTransform} from './setup-update.js';

const tau=2*Math.PI, tolerance=.005, stepProfilesCache=new WeakMap();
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

// Read analytic Part 21 boundary curves. The mesh is used only for the setup
// transform. EDGE_LOOP supplies topology, so nearby endpoints are never joined
// by geometric proximity.
export function readSTEPProfiles(text,translationMM,original,oriented){
 const records=stepRecords(text),scale=millimeterFactor(records);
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
 function edge(curveId,reverse){
  const curveEdge=records.get(curveId);
  if(curveEdge?.type!=='EDGE_CURVE')throw Error('Curva STEP inválida.');
  const [,first,last,support,sense]=curveEdge.params;
  const start=reverse?last:first,end=reverse?first:last,a=vertex(start),b=vertex(end);
  let curve=records.get(support);
  if(['SURFACE_CURVE','SEAM_CURVE'].includes(curve?.type))curve=records.get(curve.params[1]);
  if(curve?.type==='LINE')return {curveId,start,end,points:[map(a),map(b)],identity:'L:'+quantized(a)+':'+quantized(b),kind:'line'};
  if(curve?.type!=='CIRCLE')throw Error('O perfil contém uma curva diferente de linha ou arco circular.');
  const {center,normal,u,v}=axes(curve.params[1]),radius=Number(curve.params[2])*scale;
  if(!(radius>0&&radius<=10000))throw Error('Raio STEP inválido.');
  const angle=p=>{const d=sub(p,center);if(Math.abs(Math.hypot(...d)-radius)>tolerance||Math.abs(dot(d,normal))>tolerance)throw Error('Arco STEP inconsistente.');return Math.atan2(dot(d,v),dot(d,u));};
  const alpha=angle(a),beta=angle(b),forward=(sense==='.T.')!==reverse,sign=forward?1:-1;
  const full=start===end,span=full?tau:((sign*(beta-alpha)%tau)+tau)%tau;
  if(span<1e-7)throw Error('Arco STEP sem extensão.');
  const point=t=>center.map((x,i)=>x+radius*(Math.cos(t)*u[i]+Math.sin(t)*v[i]));
  const step=Math.min(.15,2*Math.acos(Math.max(-1,1-.001/radius))),count=Math.ceil(span/step);
  if(count>4096)throw Error('Curva STEP extensa demais.');
  const points=Array.from({length:count+1},(_,i)=>map(i===0?a:i===count?b:point(alpha+sign*span*i/count)));
  const mid=point(alpha+sign*span/2);
  const normalReference=map(center.map((x,i)=>x+normal[i]));
  const placedCenter=map(center);
  if(Math.abs(Math.abs(normalReference[2]-placedCenter[2])-1)>1e-8)throw Error('O arco CAD não é paralelo ao plano XY.');
  const circle={center:placedCenter.slice(0,2),radius};
  const identity=quantized([...center,...normal.map(x=>Math.abs(x))]);
  return {curveId,start,end,points,circle,full,sweep:span,identity,arcIdentity:'A:'+quantized([...center,radius])+':'+quantized(mid),kind:'arc'};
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
 const profiles=[],seen=new Set(),usedCurves=new Set();
 const planar=points=>points.every(p=>Math.abs(p[2]-points[0][2])<.00001);
 function addProfile(edges,role='unclassified'){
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
  if(seen.has(descriptor))return;
  seen.add(descriptor);
  profiles.push({matchKey,z,points:points.map(p=>p.slice(0,2)),...(circle?{circle}:{})});
 }
 for(const [loopId,{type,params}] of records)if(type==='EDGE_LOOP'){
  try{
   const ids=params[1]?.match(/#\d+/g)??[];
   if(!ids.length||ids.length>2000)continue;
   addProfile(ids.map(id=>{
    const item=records.get(id);
    if(item?.type!=='ORIENTED_EDGE')throw Error('Aresta STEP inválida.');
    return edge(item.params[3],item.params[4]==='.F.');
   }),[...(loopRoles.get(loopId)??[])].sort().join('+')||'unclassified');
  }catch{ /* Unsupported or non-planar loops remain unavailable for picking. */ }
 }

 // A horizontal chain may cross several faces without being a face's wire.
 // Join only original shared vertices and require exactly two edges per vertex.
 // Include the known wires in degree counts to reject branches at a wire.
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
 return profiles;
}
export function stepProfilesForModel(source,original,oriented){
 if(!source?.step)return [];
 let cached=stepProfilesCache.get(oriented);
 if(cached?.source===source.step)return cached.profiles;
 const binary=atob(source.step.data);
 const text=new TextDecoder().decode(Uint8Array.from(binary,char=>char.charCodeAt(0)));
 const profiles=readSTEPProfiles(text,source.step.translationMM,original,oriented);
 stepProfilesCache.set(oriented,{source:source.step,profiles});
 return profiles;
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
