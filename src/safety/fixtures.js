import {collisionDrawing} from './collision-inspection.js';
import {hasSpecialDrillProfile} from '../tools/drill-profile.js';
// Fixture geometry is independent of the machinable STL and is stored in the
// model/setup frame: x/y are the centre, z is the bottom, rotation is about +Z.
// This module does not reroute CAM paths. It checks the final rounded motion
// stream supplied by simulationMotionSegments, including its arc subdivisions.
import {createFixtureKernel} from './fixture-kernel.js';
import {cutterProfile,isUndercutTool,isSpecialMill,validateTaper,validateToolReachParameters} from '../tools/cutter.js';

export const FIXTURE_LIMIT=64;
const finite=(v,max)=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=max;
const positive=(v,max=2000)=>finite(v,max)&&v>0;
const epsilon=1e-8;

export function validateFixtures(input=[]){
 if(!Array.isArray(input)||input.length>FIXTURE_LIMIT)throw Error('Fixadores: informe uma lista com até 64 fixadores.');
 const ids=new Set();
 return input.map(value=>{
  if(!value||typeof value!=='object'||Array.isArray(value)||![Object.prototype,null].includes(Object.getPrototypeOf(value)))throw Error('Fixador inválido.');
  const {id,type}=value,name=typeof value.name==='string'?value.name.trim():'';
  if(typeof id!=='string'||!/^[-a-zA-Z0-9_]{1,80}$/.test(id)||ids.has(id))throw Error('Identificador do fixador inválido ou repetido.');
  ids.add(id);
  if(!name||name.length>80||/[\u0000-\u001f\u007f]/.test(name))throw Error('Nome do fixador: informe até 80 caracteres.');
  if(!['box','cylinder'].includes(type))throw Error('Formato do fixador inválido.');
  const out={id,name,type};
  if(value.viseCapacity!==undefined){
   if(!positive(value.viseCapacity,10000)||type!=='box')throw Error('Fixador inválido.');
   out.viseCapacity=value.viseCapacity;
  }
  if(value.anchor!==undefined){
   if(value.anchor!=='table')throw Error('Fixador inválido.');
   out.anchor='table';
  }
  for(const key of ['x','y','z']){if(!finite(value[key],100000))throw Error('Posição do fixador inválida: '+key+'.');out[key]=value[key];}
  for(const [key,fallback] of Object.entries({width:20,depth:10,height:15,diameter:10})){
   const n=value[key]===undefined?fallback:value[key];if(!positive(n,10000))throw Error('Dimensão do fixador inválida: '+key+'.');out[key]=n;
  }
  const rotation=value.rotation===undefined?0:value.rotation,clearance=value.clearance===undefined?2:value.clearance;
  if(!finite(rotation,360000))throw Error('Rotação do fixador inválida.');
  if(!finite(clearance,1000)||clearance<0)throw Error('Folga do fixador: informe de 0 a 1000 mm.');
  out.rotation=((rotation+180)%360+360)%360-180;out.clearance=clearance;
  return out;
 });
}

export function createFixture(type,stock={min:[0,0,-10],max:[60,40,0]},existing=[]){
 const items=validateFixtures(existing);if(items.length>=FIXTURE_LIMIT)throw Error('Limite de 64 fixadores atingido.');
 let serial=1;while(items.some(item=>item.id==='fixture-'+serial))serial++;
 const min=stock.min??[0,0,-10],max=stock.max??[60,40,0];
 return validateFixtures([{id:'fixture-'+serial,name:'Fixador '+serial,type,x:max[0]+(type==='box'?10:5)+7,y:(min[1]+max[1])/2,z:min[2],width:20,depth:10,height:15,diameter:10,rotation:0,clearance:2}])[0];
}

export function fixtureMesh(input,{segments=48}={}){
 const f=validateFixtures([input])[0],triangles=[],angle=f.rotation*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
 const p=(x,y,z)=>[f.x+x*c-y*s,f.y+x*s+y*c,f.z+z],tri=(a,b,c)=>triangles.push([...a,...b,...c]);
 if(f.type==='box'){
  const w=f.width/2,d=f.depth/2,points=[p(-w,-d,0),p(w,-d,0),p(w,d,0),p(-w,d,0),p(-w,-d,f.height),p(w,-d,f.height),p(w,d,f.height),p(-w,d,f.height)];
  for(const face of [[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]]){tri(...face.slice(0,3).map(i=>points[i]));tri(...[face[0],face[2],face[3]].map(i=>points[i]));}
 }else{
  if(!Number.isInteger(segments)||segments<12||segments>256)throw Error('Detalhe visual do cilindro inválido.');
  for(let i=0;i<segments;i++){
   const a=2*Math.PI*i/segments,b=2*Math.PI*(i+1)/segments,r=f.diameter/2,loA=p(r*Math.cos(a),r*Math.sin(a),0),loB=p(r*Math.cos(b),r*Math.sin(b),0),hiA=p(r*Math.cos(a),r*Math.sin(a),f.height),hiB=p(r*Math.cos(b),r*Math.sin(b),f.height);
   tri(p(0,0,0),loB,loA);tri(p(0,0,f.height),hiA,hiB);tri(loA,loB,hiB);tri(loA,hiB,hiA);
  }
 }
 return triangles;
}

function pointSegmentDistance(x,y,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],q=dx*dx+dy*dy,t=q?Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/q)):0;return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy);}
function rectDistance(point,w,d){return Math.hypot(Math.max(0,Math.abs(point[0])-w),Math.max(0,Math.abs(point[1])-d));}
function rectangleSegmentDistance(a,b,w,d){
 let lo=0,hi=1;
 for(let i=0;i<2;i++){const half=i===0?w:d,delta=b[i]-a[i];if(Math.abs(delta)<1e-20){if(Math.abs(a[i])>half){lo=2;break;}}else{const l=(-half-a[i])/delta,h=(half-a[i])/delta;lo=Math.max(lo,Math.min(l,h));hi=Math.min(hi,Math.max(l,h));}}
 if(lo<=hi)return 0;
 let distance=Math.min(rectDistance(a,w,d),rectDistance(b,w,d));
 for(const x of [-w,w])for(const y of [-d,d])distance=Math.min(distance,pointSegmentDistance(x,y,a,b));
 return distance;
}
export function componentBounds(components){
 return {height:Math.max(...components.map(c=>c.high)),radius:Math.max(...components.map(c=>c.radius))};
}

export function componentGeometry(p){
 if(!p||(!isUndercutTool(p)&&!isSpecialMill(p)&&!['flat','ball','tapered-ball','drill','vbit','threadMill','tap'].includes(p.tool))||!positive(p.diameter)||!positive(p.flute))throw Error('Verificação de fixadores: geometria cortante da ferramenta inválida.');
 validateTaper(p);validateToolReachParameters(p);
 if(p.tool==='ball'&&p.flute<p.diameter/2)throw Error('Verificação de fixadores: corte útil menor que o raio da ponta.');
 for(const key of ['shankDiameter','holderDiameter','holderLength'])if(p[key]!==undefined&&p[key]!==null&&p[key]!==''&&!positive(p[key]))throw Error('Verificação de fixadores: dimensão inválida da montagem ('+key+').');
 const profile=cutterProfile(p),r=p.diameter/2,components=[{name:'cutter',low:0,high:p.flute,radius:profile.radius,radiusAt:p.tool==='flat'?()=>r:p.tool==='ball'?z=>z>=r?r:Math.sqrt(Math.max(0,2*r*z-z*z)):profile.radiusAtHeight}],missing=[];
 if(p.tool==='tap')components[0].tap=true;
 if(profile.roundover)components[0].roundover=true;
 if(profile.form||profile.pilot)components[0].form=true;
 if(profile.barrel)components[0].peakHeight=profile.peakHeight;
 const mounted=positive(p.reach),reach=mounted?p.reach:p.flute;
 if(!mounted)missing.push('reach');
 if(profile.lateral){
  const {cutLow,cutHigh,bearing,neck}=profile;
  Object.assign(components[0],{low:cutLow,high:cutHigh,lateral:true,
   radiusAt:z=>profile.radiusAtHeight(z-cutLow),
   maxBetween:(lo,hi)=>profile.maxRadiusBetween(lo-cutLow,hi-cutLow)});
  const cylinder=(name,part,z)=>{
   const radius=part.diameter/2;
   components.push({name,low:z,high:z+part.height,radius,radiusAt:()=>radius});
  };
  if(bearing)cylinder('bearing',bearing,bearing.position==='lower'?0:cutHigh);
  if(neck)cylinder('neck',neck,profile.assemblyHeight-neck.height);
  if(reach>profile.assemblyHeight)cylinder('shank',{height:reach-profile.assemblyHeight,diameter:p.shankDiameter},profile.assemblyHeight);
 }else if(p.tool==='face-mill'){
  // Distinguish the wide non-cutting body from the exposed shank.
  const shoulder=p.flute+p.bodyLength,body=p.bodyDiameter/2,shank=p.shankDiameter/2;
  components.push({name:'body',low:p.flute,high:shoulder,radius:body,radiusAt:()=>body});
  if(reach>shoulder)components.push({name:'shank',low:shoulder,high:reach,radius:shank,radiusAt:()=>shank});
 }else if(profile.threadMill){
  // A collision can occur on any tooth in the middle of a sloping move.
  // Reuse the interval bound of the non-monotone form-tool solver.
  Object.assign(components[0],{threadMill:true,form:true,maxBetween:profile.maxRadiusBetween});
  const shoulder=p.flute+p.neckLength;
  for(const [name,low,high,radius] of [['neck',p.flute,shoulder,p.neckDiameter/2],['shank',shoulder,reach,p.shankDiameter/2]]){
   if(high>low)components.push({name,low,high,radius,radiusAt:()=>radius});
  }
 }else if(isUndercutTool(p)){
  // Check each shoulder at both ends of its cylinder, including a wide head
  // under a thin neck. Only the dovetail has a continuously decreasing radius.
  if(p.tool==='dovetail')components[0].decreasing=true;
  else components[0].radiusAt=()=>r;
  const cuttingNeck=p.tool!=='dovetail'&&p.neckCutting===true;
  const shoulder=p.flute+p.neckLength,neck=p.neckDiameter/2,shank=p.shankDiameter/2;
  if(p.neckLength>0)components.push({name:cuttingNeck?'cutter':'shank',neck:true,low:p.flute,high:shoulder,radius:neck,radiusAt:()=>neck});
  components.push({name:'shank',low:shoulder,high:reach,radius:shank,radiusAt:()=>shank});
 }
 else if(reach>p.flute+epsilon){if(positive(p.shankDiameter))components.push({name:'shank',low:p.flute,high:reach,radius:p.shankDiameter/2,radiusAt:()=>p.shankDiameter/2});else missing.push('shank');}
 else if(!mounted)missing.push('shank');
 if(mounted&&positive(p.holderDiameter)&&positive(p.holderLength))components.push({name:'holder',low:reach,high:reach+p.holderLength,radius:p.holderDiameter/2,radiusAt:()=>p.holderDiameter/2});else missing.push('holder');
 return {components,missing};
}
// Caller checks axial overlap first. Clamp tiny round-off at contacts to
// the end face of the component, never to empty space beyond the shoulder.
export function componentRadiusBetween(c,low,high){
 // Reentrant profiles can reach their widest point strictly inside a
 // fixture's axial interval, including a zero-height flange at either end.
 if(c.maxBetween)return c.maxBetween(Math.max(c.low,low-epsilon),Math.min(c.high,high+epsilon));
 // A barrel is widest inside its cutting length. The maximum in the
 // overlap is on that station or whichever end is closest to it.
 // A translated fixture face can round infinitesimally below a radial
 // step. Include the upper rim when checking nominal contact.
 const z=c.peakHeight!==undefined?Math.max(low,Math.min(high,c.peakHeight)):c.decreasing?low:c.form?high+epsilon:high;
 return c.radiusAt(Math.max(c.low,Math.min(c.high,z)));
}
// A roundover or a monotone form mill can have disjoint contact
// intervals on a ramp, even for one cylinder. The endpoint bound also
// works across a radial step as the larger radius is taken at that Z.
// Exclude an interval only when its whole XY projection clears the widest
// cross section attained there. Precision/work limits fail closed.
export function roundoverContact(lo,hi,spanDistance,radius,bound=null){
 let budget=1024;
 function first(l,h){
  const r=radius(l);
  if(spanDistance(l,h)>(bound?bound(l,h):Math.max(r,radius(h))))return Infinity;
  if(spanDistance(l,l)<=r||h-l<1e-12||--budget<=0)return l;
  const mid=(l+h)/2,t=first(l,mid);
  return Number.isFinite(t)?t:first(mid,h);
 }
 return first(lo,hi);
}
function fixtureLocal(point,f){const dx=point[0]-f.x,dy=point[1]-f.y;return [f.cos*dx+f.sin*dy,-f.sin*dx+f.cos*dy,point[2]];}
function segmentCollision(segment,f,component){
 // Z interval clipping is exact for a linear move. Extra 0.0011 mm covers the
 // maximum 0.001 mm sagitta of every supplied simulation arc subdivision in
 // all planes, so the analytic arc cannot slip between checked chord volumes.
 const margin=f.clearance+(segment.arc ? .0011 : 0),low=f.z-margin,high=f.z+f.height+margin,a=fixtureLocal(segment.a,f),b=fixtureLocal(segment.b,f),dz=b[2]-a[2];
 // A controller may execute a G0 as a dog-leg, not as the diagonal shown by
 // playback. The enclosing XYZ box covers all monotone axis trajectories.
 // A rotated box uses a further enclosing rectangle and is labelled as such.
 if(segment.kind==='rapid'&&segment.a.filter((v,i)=>Math.abs(segment.b[i]-v)>epsilon).length>1){
  const zmin=Math.min(segment.a[2],segment.b[2]),zmax=Math.max(segment.a[2],segment.b[2]);
  if(zmin+component.low>high+epsilon||zmax+component.high<low-epsilon)return null;
  const xy=[];for(const x of [segment.a[0],segment.b[0]])for(const y of [segment.a[1],segment.b[1]])xy.push(fixtureLocal([x,y,0],f));
  const xmin=Math.min(...xy.map(p=>p[0])),xmax=Math.max(...xy.map(p=>p[0])),ymin=Math.min(...xy.map(p=>p[1])),ymax=Math.max(...xy.map(p=>p[1]));
  const distance=f.type==='box'?Math.hypot(Math.max(0,xmin-f.width/2,-f.width/2-xmax),Math.max(0,ymin-f.depth/2,-f.depth/2-ymax)):Math.max(0,Math.hypot(Math.max(0,xmin,-xmax),Math.max(0,ymin,-ymax))-f.diameter/2);
  const radius=componentRadiusBetween(component,low-zmax,high-zmin),gap=distance-radius-margin;
  if(gap>epsilon)return null;
  return {point:[Math.max(Math.min(segment.a[0],segment.b[0]),Math.min(Math.max(segment.a[0],segment.b[0]),f.x)),Math.max(Math.min(segment.a[1],segment.b[1]),Math.min(Math.max(segment.a[1],segment.b[1]),f.y)),zmin],fraction:null,clearanceGap:gap,conservative:true,rapidEnvelope:true,arcEnvelope:false};
 }
 let lo=0,hi=1;
 if(Math.abs(dz)<1e-20){if(a[2]+component.high<low-epsilon||a[2]+component.low>high+epsilon)return null;}
 else{const l=(low-component.high-a[2])/dz,h=(high-component.low-a[2])/dz;lo=Math.max(lo,Math.min(l,h));hi=Math.min(hi,Math.max(l,h));if(lo>hi+1e-14)return null;}
 lo=Math.max(0,Math.min(1,lo));hi=Math.max(0,Math.min(1,hi));
 const at=t=>a.map((v,i)=>v+(b[i]-v)*t),distance=p=>f.type==='box'?rectDistance(p,f.width/2,f.depth/2):Math.max(0,Math.hypot(p[0],p[1])-f.diameter/2);
 const spanDistance=(p,q)=>f.type==='box'?rectangleSegmentDistance(p,q,f.width/2,f.depth/2):Math.max(0,pointSegmentDistance(0,0,p,q)-f.diameter/2);
 if(spanDistance(at(lo),at(hi))>component.radius+margin+epsilon)return null;
 const radius=t=>componentRadiusBetween(component,low-a[2]-dz*t,high-a[2]-dz*t),gap=t=>distance(at(t))-radius(t)-margin;
 if((component.roundover||component.form)&&dz!==0){
  const bound=component.maxBetween?(l,h)=>componentRadiusBetween(component,
   low-a[2]-Math.max(dz*l,dz*h),high-a[2]-Math.min(dz*l,dz*h))+margin+epsilon:null;
  const t=roundoverContact(lo,hi,(l,h)=>spanDistance(at(l),at(h)),u=>radius(u)+margin+epsilon,bound);
  if(!Number.isFinite(t))return null;
  const g=gap(t);
  return {point:segment.a.map((v,i)=>v+(segment.b[i]-v)*t),fraction:t,clearanceGap:g,conservative:g>epsilon,arcEnvelope:!!segment.arc};
 }
 // For a concave radius the maximum over a translating Z interval is
 // concave too, including the plateau while it spans the barrel equator.
 // The distance minus this maximum is convex on the clipped interval.
 // Find its minimum without fixed-length sampling, retaining a conservative
 // interval lower bound to cover numerical uncertainty and exact tangencies.
 let left=lo,right=hi;
 for(let i=0;i<64&&right-left>1e-14;i++){const x=left+(right-left)/3,y=right-(right-left)/3;if(gap(x)<=gap(y))right=y;else left=x;}
 const candidates=[lo,hi,(left+right)/2];let t=candidates.reduce((best,next)=>gap(next)<gap(best)?next:best,lo),g=gap(t);
 if(g>epsilon){
  const za=a[2]+dz*left,zb=a[2]+dz*right;
  const upper=componentRadiusBetween(component,low-Math.max(za,zb),high-Math.min(za,zb));
  if(spanDistance(at(left),at(right))-upper-margin>epsilon)return null;
 }
 return {point:segment.a.map((v,i)=>v+(segment.b[i]-v)*t),fraction:t,clearanceGap:g,conservative:g>epsilon,arcEnvelope:!!segment.arc};
}

// Prepared narrow-phase query shared by planning and the final independent
// report. No report allocation or fixture revalidation for every CAM segment.
export function createFixtureCollisionQuery(p,input,padding=0){
 return prepareFixtureQuery(p,input,padding).query;
}
export function prepareFixtureQuery(p,input,padding=0){
 if(!Number.isFinite(padding)||padding<0)throw Error('Folga de cálculo inválida.');
 const fixtures=validateFixtures(input).map(f=>({...f,cos:Math.cos(f.rotation*Math.PI/180),sin:Math.sin(f.rotation*Math.PI/180)})),geometry=componentGeometry(p);
 // The Wasm ABI assumes a widening head and at most two mounted cylinders.
 const kernel=hasSpecialDrillProfile(p)||p.tool==='tap'||p.tool==='threadMill'||isUndercutTool(p)||isSpecialMill(p)?null:createFixtureKernel(fixtures);
 if(kernel)kernel.tool(p,geometry.components);
 else for(const f of fixtures)f.clearance+=padding;
 const query={...geometry,segmentClear(a,b,extra=0,kind='cut'){
  if(![...a,...b,extra].every(Number.isFinite)||extra<0)throw Error('Movimento inválido na proteção dos fixadores.');
  if(kernel)return kernel.clear(a,b,padding,extra,kind);
  return !fixtures.some(f=>geometry.components.some(c=>segmentCollision({a,b,kind},extra?{...f,clearance:f.clearance+extra}:f,c)));
 }};
 return {query,kernel};
}

export function analyzeFixtureCollisions(result,input,options={}){
 const fixtures=validateFixtures(input),report={status:'clear',collisions:[],missingComponents:[],checkedComponents:[],checkedSegments:0,fixtureCount:fixtures.length,complete:true,limitations:['A aproximação da posição real da máquina ao primeiro ponto não está incluída.','Mesa, spindle e movimentos manuais de troca de ferramenta não estão incluídos.','A folga considera o percurso programado; ajustes de G64 do controlador não são simulados.']};
 if(!fixtures.length)return report;
 const stream=typeof options.segments==='function'?options.segments():options.segments;
 if(!stream||typeof stream[Symbol.iterator]!=='function')throw Error('Verificação de fixadores: forneça o percurso final completo.');
 const prepared=fixtures.map(f=>({...f,cos:Math.cos(f.rotation*Math.PI/180),sin:Math.sin(f.rotation*Math.PI/180)})),tools=new Map(),found=new Set();
 const kernel=createFixtureKernel(prepared);
 function tool(index){
  if(!tools.has(index)){
   const entry=result.operations?.[index],p=entry?.result?.p??result.p;if(result.operations&&!entry)throw Error('Verificação de fixadores: operação do movimento inválida.');
   const geometry=componentGeometry(p);
   if(kernel&&!hasSpecialDrillProfile(p)&&p.tool!=='tap'&&p.tool!=='threadMill'&&!isUndercutTool(p)&&!isSpecialMill(p))geometry.handle=kernel.tool(p,geometry.components);
   tools.set(index,geometry);
   report.checkedComponents.push({operationIndex:index,components:geometry.components.map(c=>c.name)});
   for(const component of geometry.missing)report.missingComponents.push({operationIndex:index,component});
  }
  return tools.get(index);
 }
 function record(segment,operationIndex,f,component,hit){
  report.collisions.push({fixtureId:f.id,fixtureName:f.name,operationIndex,operationName:result.operations?.[operationIndex]?.name??null,component:component.name,pathIndex:segment.localPathIndex??segment.pathIndex??null,pointIndex:segment.pointIndex??null,segmentIndex:report.checkedSegments-1,kind:segment.kind??'unknown',a:segment.a.slice(),b:segment.b.slice(),...hit});
 }
 function check(segment){
  if(!segment||!Array.isArray(segment.a)||!Array.isArray(segment.b)||segment.a.length!==3||segment.b.length!==3||![...segment.a,...segment.b].every(n=>finite(n,1e8)))throw Error('Verificação de fixadores: movimento inválido.');
  if(!['rapid','cut','plunge','dwell','stationary'].includes(segment.kind))throw Error('Verificação de fixadores: tipo de movimento inválido.');
  const operationIndex=segment.operationIndex??0;if(!Number.isInteger(operationIndex)||operationIndex<0||!result.operations&&operationIndex!==0)throw Error('Verificação de fixadores: índice de operação inválido.');
  const {components,handle}=tool(operationIndex);report.checkedSegments++;
  if(kernel&&handle!==undefined){
   const hits=kernel.report(segment,handle);
   if(hits)for(const {f,index,hit} of hits)record(segment,operationIndex,f,components[index],hit);
   return;
  }
  for(const f of prepared)for(const component of components){
   const key=operationIndex+':'+f.id+':'+component.name;if(found.has(key))continue;
   const hit=segmentCollision(segment,f,component);if(!hit)continue;found.add(key);
   record(segment,operationIndex,f,component,hit);
  }
 }
 for(const segment of stream)check(segment);
 if(!report.checkedSegments){
  const operation=result.operations?.[0]?.result??result,first=operation.paths?.[0]?.[0];
  if(first&&finite(operation.p?.safe,1e8)){
   let point=[first[0],first[1],operation.p.safe];
   if(operation.origin){const origin=operation.origin,axes=origin.axes??[[1,0,0],[0,1,0],[0,0,1]],delta=point.map((v,i)=>v-origin.position[i]),work=axes.map(axis=>Number(axis.reduce((s,n,i)=>s+n*delta[i],0).toFixed(3)));point=origin.position.map((v,i)=>v+work.reduce((s,n,j)=>s+n*axes[j][i],0));}
   check({a:point,b:point.slice(),kind:'stationary',operationIndex:0,pathIndex:0});
  }
 }
 if(!report.checkedSegments)report.missingComponents.push({operationIndex:0,component:'motion'});
 report.complete=report.missingComponents.length===0;
 report.status=report.collisions.length?'collision':report.complete?'clear':'incomplete';
 return report;
}

export function assertFixtureClearance(report,finalMotion){
 if(!report||!['clear','collision','incomplete'].includes(report.status)||!Array.isArray(report.collisions))throw Error('Verificação de fixadores ausente ou inválida.');
 if(report.collisions.length){const hit=report.collisions[0],component={cutter:'fresa',bearing:'rolamento',neck:'pescoço',body:'corpo da fresa',shank:'haste',holder:'porta-ferramenta'}[hit.component]??'ferramenta',error=Error('Fixador “'+hit.fixtureName+'”: interferência com '+component+' ou com a folga de segurança. Revise a posição do fixador e o percurso.');error.code='FIXTURE_COLLISION';error.fixtureReport=report;
  if(finalMotion){
   try{error.inspection=collisionDrawing(report.collisions,finalMotion());}
   catch{/* Do not replace a failed motion check with a partial drawing. */}
  }
  throw error;
 }
 return report;
}

// Playback shares the NC audit's analytic components, fixture clearances,
// arc padding and conservative G0 envelope. Locate first entry, not deepest
// penetration. A rapid envelope alone is reported as a safety limit.
export function simulationFixtureProbe(input,margin){
 const fixtures=validateFixtures(input).map(f=>{
  const angle=f.rotation*Math.PI/180;
  const mounted={...f,cos:Math.cos(angle),sin:Math.sin(angle)};
  return {mounted,near:{...mounted,clearance:f.clearance+margin},
   extent:(f.type==='box'?Math.hypot(f.width,f.depth):f.diameter)/2+f.clearance+margin};
 });
 return (components,a,b,arc=false,kind='cut')=>{
  let best=null;
  const segment={a,b,arc,kind};
  const rapid=kind==='rapid'&&a.filter((x,i)=>Math.abs(x-b[i])>epsilon).length>1;
  for(const {mounted:f,near,extent} of fixtures){
   for(const c of components){
    if(Math.min(a[2],b[2])+c.low>f.z+f.height+near.clearance+.002||
       Math.max(a[2],b[2])+c.high<f.z-near.clearance-.002||
       !rapid&&pointSegmentDistance(f.x,f.y,a,b)>extent+c.radius+.002)continue;
    const hit=segmentCollision(segment,f,c);
    if(!hit){
     if(!best&&segmentCollision(segment,near,c))best={component:c.name,obstacle:'fixture',name:f.name,id:f.id,collision:false};
     continue;
    }
    let lo=0,hi=hit.fraction??1;
    if(segmentCollision({...segment,b:a},f,c))hi=0;
    for(let i=0;i<28&&hi-lo>1e-9;i++){
     const mid=(lo+hi)/2,point=a.map((v,j)=>v+mid*(b[j]-v));
     if(segmentCollision({...segment,a:rapid?a:point,b:point},f,c))hi=mid;
     else lo=mid;
    }
    if(!best?.collision||hi<best.fraction)best={component:c.name,obstacle:'fixture',name:f.name,id:f.id,
     collision:true,fraction:hi,conservative:f.clearance>0||arc||hit.conservative};
   }
  }
  return best;
 };
}
