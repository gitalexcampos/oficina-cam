import {chamferTool} from '../../tools/chamfer-tool.js';
import {analyzeFixtureCollisions,assertFixtureClearance} from '../../safety/fixtures.js';
import {simulationMotionSegments} from '../../simulation/simulation.js';
import {getToolReach} from '../../tools/cutter.js';
import {createAdaptiveGeometry} from '../adaptive/adaptive-geometry.js';
import {chamferStockCheck} from './chamfer-geometry.js';

const dimensionsError='Confira a largura ou profundidade, o deslocamento da ponta, o sobremetal e as passadas do chanfro.';
const optionsError='Confira o lado, a direção e os parâmetros de corte do Chanfro 2D.';
const heightsError='A cota da aresta e o curso da ponta devem respeitar os limites de altura e o alcance da ferramenta.';
const edgesError='Escolha arestas horizontais válidas no mesmo nível do limite superior.';
const offsetError='A compensação do chanfro não cabe ou cruza outra aresta. Revise o lado e as dimensões.';
const sizeError='A entrada ou o perfil do chanfro excede o limite de movimentos. Reduza a seleção ou as passadas.';
const staleError='Percurso do Chanfro 2D alterado. Recalcule a operação.';
const valid=(v,min,max=2000)=>Number.isFinite(v)&&v>=min&&v<=max;
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const turn=2*Math.PI;
const roundedZ=(z,oz)=>oz+Math.ceil((z-oz)*1000-1e-8)/1000;

// At the theoretical corner the tool has radius rTip + slope * tipOffset.
// An existing bevel is picked at its upper rim, one nominal width farther
// into the part. Stock to leave is radial and never moves that datum.
export function chamferDimensions(p){
 const {slope,angle,tipRadius,height}=chamferTool(p);
 const {chamferTipOffset:tipOffset,chamferPasses:passes,allowance=0}=p;
 if(!['sharp','existing'].includes(p.chamferMode)||!['width','depth'].includes(p.chamferDimension)||
    !valid(tipOffset,0)||!valid(allowance,0)||!Number.isInteger(passes)||!valid(passes,1,100))throw Error(dimensionsError);
 const width=p.chamferDimension==='width'?p.chamferWidth:p.chamferDepth*slope;
 const depth=width/slope,cutWidth=width-allowance,cutDepth=cutWidth/slope;
 if(!valid(p.chamferDimension==='width'?p.chamferWidth:p.chamferDepth,.001)||
    !valid(cutWidth,.001-1e-9)||!valid(cutDepth,.001*passes-1e-9))throw Error(dimensionsError);
 if(cutDepth+tipOffset>height+1e-9)throw Error('O chanfro e o deslocamento da ponta ultrapassam a parte cônica de corte.');
 const wallRadius=tipRadius+tipOffset*slope;
 return {width,depth,cutWidth,cutDepth,tipOffset,passes,slope,angle,tipRadius,
  radius:wallRadius+cutWidth,offset:wallRadius+(p.chamferMode==='existing'?width:0)};
}

export function validateChamfer(p,{origin,limits}){
 const d=chamferDimensions(p);
 if(p.blankConfirmed!==true)throw Error('Confirme a preparação da aresta e o espaço livre para a ponta antes de chanfrar.');
 if(p.operation!=='chamfer'||!['climb','conventional'].includes(p.millDirection)||
    !valid(p.feed,.001,1e6)||!valid(p.plunge,.001,1e6)||!valid(p.rpm,1,1e6)||!valid(p.meshTolerance,.001,10)||
    p.rotaryAngle!==undefined||p.cylinderTrace||p.rotaryFinish)throw Error(optionsError);
 const oz=origin.position[2],{top,bottom}=limits;
 if(![top,bottom,p.top,oz,p.safe].every(Number.isFinite)||top>p.top+.001||p.safe<=Math.max(p.top,top)+.002||
    limits.spoilboardTop!==undefined||top-d.cutDepth-d.tipOffset<bottom-1e-9||
    p.top-top+d.cutDepth+d.tipOffset>getToolReach(p)+1e-9)throw Error(heightsError);
 // Round in the exported work frame, always towards the uncut side.
 const levels=Array.from({length:d.passes},(_,i)=>roundedZ(top-d.tipOffset-d.cutDepth*(i+1)/d.passes,oz));
 if(levels.some((v,i)=>v>=(i?levels[i-1]:top-d.tipOffset)-1e-9))throw Error(dimensionsError);
 return {...d,levels};
}

function area(row){
 let sum=0;
 for(let i=2;i<row.length;i++)sum+=cross(row[0],row[i-1],row[i]);
 return sum/2;
}
function arcSteps(radius,sweep,tolerance){
 return Math.ceil(Math.abs(sweep)/Math.min(Math.PI/12,2*Math.acos(Math.max(-1,1-tolerance/radius))));
}
function circleXY(center,r,tolerance){
 if(!(r>=.001&&r<1e5))throw Error(offsetError);
 const count=4*Math.ceil(arcSteps(r,turn,tolerance)/4);
 if(count>160000)throw Error(sizeError);
 const row=Array.from({length:count},(_,i)=>[center[0]+r*Math.cos(i*turn/count),center[1]+r*Math.sin(i*turn/count)]);
 row.push(row[0].slice());return row;
}

// Offset each segment on its selected side. Exposed vertices get a round
// join around the true vertex; recesses intersect the two parallel lines.
// Reject a disappearing leg instead of bridging the gap to the next leg.
function shiftEdge(points,closed,shift,tolerance){
 if(shift===0)return points;
 const n=points.length-1,normals=[];
 for(let i=0;i<n;i++){
  const a=points[i],b=points[i+1],l=distance(a,b);
  normals.push([(a[1]-b[1])/l,(b[0]-a[0])/l]);
 }
 const out=[];
 let last;
 for(let i=0;i<=n;i++){
  const q=points[i],u=normals[i-1]??normals[closed?n-1:0],v=normals[i]??normals[closed?0:n-1];
  const cos=u[0]*v[0]+u[1]*v[1],sin=u[0]*v[1]-u[1]*v[0];
  if(cos<-.99999999)throw Error(offsetError);
  const start=out.length;
  if(sin*shift<0){
   const sweep=Math.atan2(sin,cos),steps=arcSteps(Math.abs(shift),sweep,tolerance);
   if(out.length+steps>160000)throw Error(sizeError);
   for(let j=i===0?steps:0;j<=steps;j++){
    const a=sweep*j/steps,c=Math.cos(a),s=Math.sin(a);
    out.push([q[0]+shift*(c*u[0]-s*u[1]),q[1]+shift*(s*u[0]+c*u[1])]);
   }
  }else{
   out.push([q[0]+shift*(u[0]+v[0])/(1+cos),q[1]+shift*(u[1]+v[1])/(1+cos)]);
  }
  if(i&&(out[start][0]-last[0])*u[1]-(out[start][1]-last[1])*u[0]<=1e-9)throw Error(offsetError);
  last=out.at(-1);
 }
 if(closed)out[out.length-1]=out[0].slice();
 return out;
}

function pointDistance(q,a,b){
 const x=b[0]-a[0],y=b[1]-a[1];
 const t=Math.min(1,Math.max(0,((q[0]-a[0])*x+(q[1]-a[1])*y)/(x*x+y*y)));
 return Math.hypot(q[0]-a[0]-t*x,q[1]-a[1]-t*y);
}
function segmentDistance({a,b},{a:c,b:d}){
 const sideA=cross(a,b,c)*cross(a,b,d),sideB=cross(c,d,a)*cross(c,d,b);
 if(sideA<0&&sideB<0)return 0;
 return Math.min(pointDistance(a,c,d),pointDistance(b,c,d),pointDistance(c,a,b),pointDistance(d,a,b));
}

// Check the actual straight moves (not just vertices), including opposite
// sides of a narrow neck, self intersections and other selected profiles.
function checkEdges(chains,dimensions){
 const segments=[],guard=.003,extent=Math.max(dimensions.offset,dimensions.radius)+guard;
 for(const {xy,source,edge} of chains){
  for(const row of [source,xy]){
   for(let i=1;i<row.length;i++){
    const a=row[i-1],b=row[i];
    segments.push({a,b,i,row,edge,cut:row===xy,minX:Math.min(a[0],b[0]),maxX:Math.max(a[0],b[0]),
     minY:Math.min(a[1],b[1]),maxY:Math.max(a[1],b[1])});
   }
  }
 }
 segments.sort((a,b)=>a.minX-b.minX);
 let budget=20000000;
 for(let i=0;i<segments.length;i++){
  const s=segments[i];
  for(let j=i+1;j<segments.length;j++){
   const t=segments[j];
   if(t.minX>s.maxX+extent)break;
   if(--budget<0)throw Error(sizeError);
   if(s.minY>t.maxY+extent||t.minY>s.maxY+extent)continue;
   if(s.cut===t.cut){
    if(t.minX>s.maxX||s.minY>t.maxY||t.minY>s.maxY)continue;
    const delta=Math.abs(t.i-s.i);
    if(s.row===t.row&&(delta===1||s.edge.closed&&delta===s.row.length-2))continue;
    if(segmentDistance(s,t)<1e-9)throw Error(offsetError);
   }else{
    const required=s.edge===t.edge?Math.max(0,dimensions.offset-guard):dimensions.radius+guard;
    if(required>0&&segmentDistance(s,t)<required)throw Error(offsetError);
   }
  }
 }
}

function buildChain(edge,p,d,origin,tolerance){
 const validPoint=q=>Array.isArray(q)&&q.length===2&&q.every(v=>valid(v,-100000,100000));
 const {closed,circle}=edge;
 const inside=p.silhouetteSide==='inside';
 if(closed?!['inside','outside'].includes(p.silhouetteSide):!['left','right'].includes(p.profileLineSide))throw Error(optionsError);
 let source,shifted;
 let left=closed?inside:p.profileLineSide==='left';
 if(circle){
  if(!closed||!validPoint(circle.center)||!valid(circle.radius,.001,100000))throw Error(edgesError);
  source=circleXY(circle.center,circle.radius,tolerance);
  shifted=circleXY(circle.center,circle.radius+(inside?-1:1)*d.offset,tolerance);
 }else{
  if(!Array.isArray(edge.points)||!edge.points.every(validPoint)||edge.points.length>160000)throw Error(edgesError);
  source=edge.points.slice();
  if(source.length<2||closed&&source.length<3)throw Error(edgesError);
  if(closed&&distance(source[0],source.at(-1))>1e-9)source.push(source[0]);
  if(source.some((q,i)=>i&&distance(q,source[i-1])<1e-9))throw Error(edgesError);
  for(let i=1;i<source.length-1;i++){
   const a=source[i-1],b=source[i],c=source[i+1];
   if(!cross(a,b,c)&&(b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1])<0)throw Error(edgesError);
  }
  if(closed){
   const orientation=area(source);
   if(Math.abs(orientation)<1e-8)throw Error(edgesError);
   if(orientation<0)left=!left;
  }
  shifted=shiftEdge(source,closed,(left?1:-1)*d.offset,tolerance);
 }
 const xy=[];
 for(const q of shifted){
  const a=q.map((v,k)=>origin.position[k]+Math.round((v-origin.position[k])*1000)/1000);
  if(!xy.length||distance(a,xy.at(-1))>1e-9)xy.push(a);
 }
 if(xy.length<2||closed&&(xy.length<4||area(source)*area(xy)<=0))throw Error(offsetError);
 // Clockwise outside, counterclockwise inside for climb with M3. For an
 // open stroke the side refers to the selected order before reversing.
 if(left!==(p.millDirection==='climb'))xy.reverse();
 return {edge,source,xy};
}

// Walk back from the start of the finishing pass along its own verified
// chords. The entry never bridges profiles and never plunges into stock.
// Rotate around a loop, or shuttle on a short open edge, at most 100 laps.
function rampToStart(xy,closed,from,z,oz,budget){
 const required=(from-z)/Math.tan(3*Math.PI/180);
 const ramp=[[...xy[0],z]];
 let index=0,step=closed?-1:1,length=0,laps=0;
 while(length<required-1e-9){
  if(index===0&&step<0&&closed)index=xy.length-1;
  if(!closed&&(index+step===xy.length||index+step<0))step=-step;
  const a=xy[index],b=xy[index+=step],span=distance(a,b);
  if(index===0&&++laps>100||ramp.length>=budget)throw Error(sizeError);
  const t=Math.min(1,(required-length)/span);
  length+=span*t;
  if(span*t<.001&&ramp.length>1){ramp.at(-1)[2]=from;break;}
  ramp.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,roundedZ(z+(from-z)*length/required,oz)]);
 }
 ramp.at(-1)[2]=from;
 return ramp.reverse();
}

const motionKeys=['paths','pathContinuations','pathFeeds','pathRampEnds'];
function planChamfer(model,p,context,edges,checkStock){
 const d=validateChamfer(p,context),{origin,limits}=context;
 if(!Array.isArray(edges)||!edges.length||edges.length>2000)throw Error(edgesError);
 const tolerance=Math.min(.001,p.meshTolerance/3);
 const chains=[];
 let segments=0,budget=1500000;
 for(const edge of edges){
  if(typeof edge?.closed!=='boolean'||edge.z!==undefined&&(!Number.isFinite(edge.z)||Math.abs(edge.z-limits.top)>.001001))throw Error(edgesError);
  const chain=buildChain(edge,p,d,origin,tolerance);
  segments+=chain.source.length+chain.xy.length;
  budget-=chain.xy.length*d.passes;
  if(segments>350000||budget<0)throw Error(sizeError);
  chains.push(chain);
 }
 checkEdges(chains,d);
 const paths=[],pathRampEnds=[],pathContinuations=[],pathFeeds=[];
 const oz=origin.position[2],entry=roundedZ(limits.top+.002,oz);
 // Above a recessed edge, protect all higher facets, including vertical
 // walls. The projection kernel internally subtracts its 0.002 mm guard.
 const raised=checkStock&&model.triangles?.length&&limits.top<-.001?
  createAdaptiveGeometry(model,{allowance:0}).level(limits.top+.003):null;
 const radius=Math.max(chamferTool(p).radius,(p.shankDiameter??0)/2);
 const inspect=checkStock&&chamferStockCheck(model,p,limits.top,edges,d);
 for(const {xy,edge} of chains){
  // The cone radius grows monotonically. The deepest sweep bounds the
  // shallower passes and every ramp along this very same XY chain.
  for(let i=1;i<xy.length;i++){
   const a=xy[i-1],b=xy[i];
   if(raised&&raised.segmentClearance(a,b)<radius+.002)throw Error(offsetError);
   if(inspect)inspect(a,b,d.radius,d.levels.at(-1),edge);
  }
  for(const z of d.levels){
   const ramp=rampToStart(xy,edge.closed,entry,z,oz,budget);
   budget-=ramp.length;
   paths.push(ramp,xy.map(q=>[...q,z]));
   pathRampEnds.push(ramp.length-1,0);
   pathFeeds.push(Math.min(p.feed,p.plunge),p.feed);
   pathContinuations.push(false,true);
  }
 }
 return {p,modelSize:model.size,origin,limits,paths,pathRampEnds,pathFeeds,pathContinuations,
  chamfer:{...d,edges:structuredClone(edges),
   minimumSafe:p.safe,setup:[p.rpm,p.tool,p.diameter,p.flute,p.reach,p.shankDiameter,p.holderDiameter,p.holderLength]}};
}

export function generateChamfer(model,p,context,edges){
 return planChamfer(model,p,context,edges,true);
}

// Only accept the motion derived from the prepared edges. This preflight
// has no access to the mesh; collision checks run at calculation time.
export function assertChamferMotion(result,context){
 if(!result.chamfer||result.p.operation!=='chamfer')throw Error(staleError);
 // A multi-operation program may raise every retract to its highest
 // common safe plane, but can never lower a previously validated one.
 const safe=result.chamfer.minimumSafe;
 if(!Number.isFinite(safe)||!Number.isFinite(result.p.safe)||result.p.safe<safe)throw Error(staleError);
 const rebuilt=planChamfer({size:result.modelSize},{...result.p,safe},context,result.chamfer.edges,false);
 for(const key of ['origin','limits','chamfer',...motionKeys]){
  if(JSON.stringify(result[key])!==JSON.stringify(rebuilt[key]))throw Error(staleError);
 }
 if(Object.keys(result).some(key=>key.startsWith('path')&&!motionKeys.includes(key)&&result[key]!=null))throw Error(staleError);
}

export function mergeChamferResults(children,settings,fixtures=[]){
 const first=children[0];
 if(!first?.chamfer||children.some(child=>JSON.stringify(child.origin)!==JSON.stringify(first.origin)||
    JSON.stringify(child.limits)!==JSON.stringify(first.limits)))throw Error(heightsError);
 // Do not restore the original safe plane or an obsolete holder over the
 // values that were checked by the per-part planner.
 const result={...first,p:{...settings,...first.p},chamfer:{...first.chamfer,edges:children.flatMap(child=>child.chamfer.edges)}};
 for(const key of motionKeys)result[key]=children.flatMap(child=>child[key]);
 assertChamferMotion(result,{origin:first.origin,limits:first.limits});
 if(result.fixtureReport||fixtures?.length){
  if(!fixtures?.length)throw Error(staleError);
  result.fixtureReport=analyzeFixtureCollisions(result,fixtures,{segments:simulationMotionSegments(result)});
  assertFixtureClearance(result.fixtureReport);
 }
 return result;
}
