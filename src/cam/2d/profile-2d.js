import {leadErrors,leadFingerprint} from '../leads/options.js';
import {bindLeadPositions,closedLeadSeam,closedLeadExit,leadMarkerPair} from '../leads/selection.js';
import {leadTransition} from '../leads/lead-motion.js';
import {cutterProfile,isLateralForm,planarCutRadius} from '../../tools/cutter.js';
import {appendHelix,helixDivisions} from '../helix.js';
import {profileRapidHeight,contourAngleLimit,verifyRampResolution,partialContourLayer} from './profile-entry.js';
import {validateProfileLines} from './profile-lines.js';
import {samplePlanarField,planarOffsets} from '../../geometry/planar-kernel.js';
import {createSelectionGeometry} from '../../geometry/selection-geometry.js';
import {createAdaptiveGeometry} from '../adaptive/adaptive-geometry.js';
import {contourIsolines} from './contours-2d.js';
import {refineAdaptiveContour} from '../adaptive/adaptive-contour-refinement.js';
import {stepCircleArcs,fitMach3Arcs} from '../arc-motion.js';
import {dxfPaths} from '../../importers/dxf.js';
import {stockMargins} from '../../geometry/stock.js';
import {createCavityGeometry,createClosedContourGeometry,selectedCavities} from '../3d/cavity.js';

const profileDistance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const profileArea=loop=>loop.slice(1).reduce((sum,b,i)=>sum+loop[i][0]*b[1]-b[0]*loop[i][1],0)/2;
function profileInside(point,loop){let inside=false;for(let i=0,j=loop.length-2;i<loop.length-1;j=i++){const a=loop[i],b=loop[j];if((a[1]>point[1])!==(b[1]>point[1])&&point[0]<(b[0]-a[0])*(point[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside;}
function profileOuterLoops(loops){
 const sorted=loops.filter(loop=>loop.length>3&&Math.abs(profileArea(loop))>1e-10).sort((a,b)=>Math.abs(profileArea(b))-Math.abs(profileArea(a))),out=[];
 for(const loop of sorted)if(!out.some(outer=>profileInside(loop[0],outer))){out.push(profileArea(loop)>0?loop:loop.slice().reverse());}
 return out;
}

// The projected union exposes directed edges with material on their left.
// Stitching those edges preserves concavities. Nested outlines, including
// islands inside a through hole, are excluded from an EXTERNAL profile.
export function profileSilhouetteLoops(model,p={},mode='silhouette'){
 const geometry=createSelectionGeometry(model,{...p,areaMode:mode}),epsilon=Math.max(1e-7,Math.max(...model.size)*1e-9),key=point=>point.map(v=>Math.round(v/epsilon)).join(','),edges=[],outgoing=new Map(),snapped=new Map();
 for(const [a,b] of geometry.boundarySegments){const ka=key(a),kb=key(b),id=ka+'>'+kb;if(ka===kb)continue;const reverse=kb+'>'+ka;if(snapped.has(reverse)){snapped.delete(reverse);continue;}snapped.set(id,{a,b,ka,kb});}
 for(const item of snapped.values()){const edge={...item,index:edges.length};edges.push(edge);if(!outgoing.has(edge.ka))outgoing.set(edge.ka,[]);outgoing.get(edge.ka).push(edge);}
 // Floating-point seams can expose a zero-area dangling edge in the
 // projected union. It is not a closed silhouette; prune only such branches.
 const incoming=new Map(),active=new Uint8Array(edges.length).fill(1),counts=new Map();
 for(const edge of edges){if(!incoming.has(edge.kb))incoming.set(edge.kb,[]);incoming.get(edge.kb).push(edge);for(const k of [edge.ka,edge.kb])if(!counts.has(k))counts.set(k,{in:0,out:0});counts.get(edge.ka).out++;counts.get(edge.kb).in++;}
 const queue=[...counts.keys()].filter(k=>!counts.get(k).in||!counts.get(k).out);for(let i=0;i<queue.length;i++){const k=queue[i],count=counts.get(k);if(count.in&&count.out)continue;for(const edge of [...(outgoing.get(k)??[]),...(incoming.get(k)??[])])if(active[edge.index]){active[edge.index]=0;counts.get(edge.ka).out--;counts.get(edge.kb).in--;for(const endpoint of [edge.ka,edge.kb])if(!counts.get(endpoint).in||!counts.get(endpoint).out)queue.push(endpoint);}}
 const used=new Uint8Array(edges.length),loops=[];
 for(const initial of edges){if(!active[initial.index]||used[initial.index])continue;const loop=[initial.a];let edge=initial,closed=false;
  for(let guard=0;guard<=edges.length;guard++){
   if(used[edge.index])break;used[edge.index]=1;loop.push(edge.b);if(edge.kb===initial.ka){loop[loop.length-1]=loop[0].slice();closed=true;break;}
   const choices=(outgoing.get(edge.kb)??[]).filter(item=>active[item.index]&&!used[item.index]);if(!choices.length)break;
   const dx=edge.b[0]-edge.a[0],dy=edge.b[1]-edge.a[1];choices.sort((a,b)=>Math.atan2(dx*(b.b[1]-b.a[1])-dy*(b.b[0]-b.a[0]),dx*(b.b[0]-b.a[0])+dy*(b.b[1]-b.a[1]))-Math.atan2(dx*(a.b[1]-a.a[1])-dy*(a.b[0]-a.a[0]),dx*(a.b[0]-a.a[0])+dy*(a.b[1]-a.a[1])));edge=choices[0];
  }
  if(!closed)throw Error('A silhueta externa contém uma cadeia aberta. Confira a integridade do STL.');
  if(profileArea(loop)>epsilon*epsilon)loops.push(loop);
 }
 const outer=profileOuterLoops(loops);if(!outer.length)throw Error('Não foi possível encontrar uma silhueta externa fechada no STL.');return outer;
}

export function selectedCADProfiles(p){
 return p.cadProfiles??(p.cadProfile?[p.cadProfile]:[]);
}

export function cadProfileParameters(profiles){
 return profiles.length>1?{cadProfiles:profiles}:profiles.length?{cadProfile:profiles[0]}:{};
}

export function isVerticalProfile(p){
 return p?.operation==='profile2d'&&p.profilePassMode==='vertical';
}
export const verticalProfileChoiceError='Para descer na vertical, escolha esse modo com a fresa plana ou reaplique a fresa da biblioteca.';
export const verticalProfileError='A descida vertical exige um perfil fechado, fresa de topo plana e uma peça XYZ, sem largura adicional nem entradas e saídas.';
const verticalClearanceError='Não há espaço livre para a descida vertical. Confira as guias e a folga da fresa.';
export const verticalDepthError='A descida vertical exige o topo do bloco e alcance suficiente até o fundo do corte.';
const verticalStaleError='Percurso de descida vertical alterado. Recalcule a operação.';

export function validateVerticalProfileIntent(p,draft=false){
 if(!isVerticalProfile(p)||p.tool!=='flat'||!['silhouette','faces','cavity','cad-profile','dxf-profile'].includes(p.areaMode)||
    p.rotaryAngle!==undefined||p.rotaryFinish||p.cylinderTrace||p.assemblyIds!==undefined||p.profileLines!==undefined||
    p.leads&&p.leads.enabled!==false||p.profileWidth!=null&&p.profileWidth!==0||
    p.profileRampStep!=null||p.profileRampFeed!=null||p.profileFinishTurns!=null||
    p.formProfile!=null||p.cornerRadius>0||p.barrelRadius>0||p.vAngle>0||p.dovetailAngle>0||p.leadAngle>0)
  throw Error(verticalProfileError);
 if(draft)return;
 if(!['stock-top','model-top','model-bottom','custom','spoilboard',...(p.areaMode==='dxf-profile'?['stock-bottom']:[])].includes(p.limitBottomRef)||
    (['custom','spoilboard'].includes(p.limitBottomRef)||p.limitBottomOffset!==undefined)&&!Number.isFinite(p.limitBottomOffset))
  throw Error('Referências e deslocamentos dos limites de usinagem inválidos.');
 if(![p.plunge,p.feed,p.depth].every(v=>Number.isFinite(v)&&v>=.001&&v<=1000000))
  throw Error('Informe a descida por camada e os avanços axial e lateral para a descida vertical.');
 if(![p.diameter,p.flute].every(v=>Number.isFinite(v)&&v>=.001&&v<=2000))
  throw Error('Confira o diâmetro e o corte útil da fresa.');
 for(const key of ['shankDiameter','holderDiameter','holderLength'])if(p[key]!=null&&(!Number.isFinite(p[key])||p[key]<=0||p[key]>2000))
  throw Error('Geometria da montagem: '+key+' deve ser maior que zero e até 2000 mm, ou ficar em branco.');
}

// The STL is no longer available at export. Bind the compensated, collision-
// checked rows to the original setup, just as for certified lead motions.
// A program may raise the shared safe plane, never lower it or change a row.
function verticalProfileStamp(result,safe){
 const {p,origin,modelSize,limits,profile2d,fixtureFingerprint,fixtureReport,fixtureAvoidance,machineHolderFingerprint}=result;
 const motion=Object.keys(result).filter(key=>key.startsWith('path')).sort().map(key=>[key,result[key]]);
 return leadFingerprint([{...p,flutes:p.flutes??2,safe},origin,modelSize,limits,profile2d,fixtureFingerprint,fixtureReport,fixtureAvoidance,machineHolderFingerprint,motion]);
}
export function certifyVerticalProfile(result){
 const safe=result.p.safe;
 result.verticalProfileProof={safe,stamp:verticalProfileStamp(result,safe)};
}
export function assertVerticalProfileMotion(result){
 const {p,verticalProfileProof:proof}=result;
 if(!isVerticalProfile(p)&&!proof&&!result.profile2d?.vertical)return;
 if(!isVerticalProfile(p)||!result.profile2d?.vertical||!Number.isFinite(proof?.safe)||
    !Number.isFinite(p.safe)||p.safe<proof.safe||p.safe>1000000||
    proof.stamp!==verticalProfileStamp(result,proof.safe))throw Error(verticalStaleError);
 validateVerticalProfileIntent(p);
}

export function validateContinuousRamp(p){
 if(p.areaMode==='model-lines'||!['flat','bull','tapered-flat'].includes(p.tool))
  throw Error('A rampa contínua exige um contorno fechado e uma fresa compatível com descida axial.');
 const {profileRampStep:step=.5,profileRampFeed:feed=p.plunge,profileFinishTurns:finish=1}=p;
 if(!Number.isFinite(step)||step<.001||step>10000)
  throw Error('Informe a descida máxima por volta entre 0,001 mm e 10000 mm.');
 if(!Number.isFinite(feed)||feed<=0||feed>1000000)
  throw Error('Informe um avanço de rampa positivo de até 1000000 mm/min.');
 if(!Number.isInteger(finish)||finish<1||finish>10)
  throw Error('Informe de 1 a 10 voltas inteiras de acabamento.');
}

export function validateProfile2D(p,limits){
 if(p.operation!=='profile2d')return;
 const vertical=isVerticalProfile(p);
 if(p.profileDirection!==undefined&&(!['auto','climb','conventional'].includes(p.profileDirection)||
    p.areaMode==='model-lines'||!['flat','bull','tapered-flat'].includes(p.tool)||
    p.profileDirection!=='auto'&&p.leads?.reverse))throw Error('Confira a direção de corte do Contorno 2D.');
 if(vertical)validateVerticalProfileIntent(p);
 if(p.profilePassMode==='continuous')validateContinuousRamp(p);
 if(p.tool==='form'&&!isLateralForm(p)){
  const depth=limits&&p.top-limits.bottom;
  if(p.profileTabs||p.profileWidth||p.limitBottomRef==='spoilboard'||
     limits&&(Math.abs(limits.top-p.top)>.001||depth<.001-1e-9||depth>p.flute+1e-9))
   throw Error('O perfil personalizado exige o topo do bloco, profundidade dentro do corte útil e nenhuma guia, largura adicional ou penetração na placa de sacrifício.');
  // XY compensation never silently moves the tip deeper. A selected
  // station above the stock would give the wrong moulding at this depth.
  if(limits&&(p.areaMode!=='model-lines'||(p.profileLineSide??'center')!=='center')&&depth+1e-9<cutterProfile(p).referenceHeight)
   throw Error('A profundidade não alcança o ponto de compensação do perfil personalizado. Aumente a profundidade ou escolha outro ponto.');
 }
 if(p.tool==='roundover'){
  if(p.profileTabs||p.profileWidth||p.limitBottomRef==='spoilboard')
   throw Error('O arredondamento de bordas não permite guias, largura adicional ou penetração na placa de sacrifício.');
  if(limits&&(Math.abs(limits.top-p.top)>.001||p.top-limits.bottom<.001-1e-9||p.top-limits.bottom>p.cornerRadius+1e-9))
   throw Error('Para arredondar a borda, use o topo do bloco como limite superior e uma profundidade maior que zero e até o raio da fresa.');
 }
 if(p.areaMode==='model-lines')return validateProfileLines(p,limits);
 if(!['flat','bull','tapered-flat','roundover','form'].includes(p.tool))throw Error('Fresa incompatível. Use uma fresa de topo reto ou outro perfil compatível com esta operação.');
 if(!['silhouette','faces','cavity','cad-profile','dxf-profile'].includes(p.areaMode??'silhouette'))throw Error('Selecione um contorno fechado no Contorno 2D.');
 if(p.areaMode==='cad-profile'&&!selectedCADProfiles(p).length)throw Error('Em Geometria, selecione uma face e escolha o perfil CAD na lista ou na linha azul.');
 if(p.profileOffsetEnabled!==undefined&&typeof p.profileOffsetEnabled!=='boolean')throw Error('Ativação do offset inválida.');
 if(p.profileOffsetEnabled&&(!Number.isFinite(p.profileOffset)||p.profileOffset<=0||p.profileOffset>2000))throw Error('Informe um offset positivo de até 2000 mm.');
 if(!['outside','inside'].includes(p.silhouetteSide??'outside'))throw Error('Lado da silhueta inválido. Escolha Dentro ou Fora.');
 if(!vertical&&!['single','multiple','continuous'].includes(p.profilePassMode??'multiple'))throw Error('Escolha passagem única, múltiplas passagens ou rampa contínua.');
 const positive=(value,label,min,max)=>{if(!Number.isFinite(value)||value<min||value>max)throw Error(label+' fora da faixa permitida.');};
 positive(p.profileWidth??0,'Largura adicional',0,10000);
 if(!vertical)positive(p.profileRampAngle??2,'Ângulo da rampa',.1,contourAngleLimit(p.profilePassMode,p.tool));
 if(p.profileTabs!==undefined&&typeof p.profileTabs!=='boolean')throw Error('Ativação das guias inválida.');
 if(p.profileTabs){
  if(!['rectangular','triangular'].includes(p.profileTabShape??'rectangular'))throw Error('Forma da guia inválida.');
  if(!['distance','count','manual'].includes(p.profileTabPosition??'distance'))throw Error('Posicionamento das guias inválido.');
  positive(p.profileTabWidth??4,'Largura da guia',.1,10000);positive(p.profileTabHeight??1,'Altura da guia',.001,10000);
  if((p.profileTabPosition??'distance')==='distance')positive(p.profileTabSpacing??32,'Distância entre guias',.1,10000);
  if(p.profileTabPosition==='count'){positive(p.profileTabCount??4,'Quantidade de guias',1,2000);if(!Number.isInteger(p.profileTabCount??4))throw Error('Quantidade de guias deve ser inteira.');}
  if(p.profileTabPosition==='manual'&&(!Array.isArray(p.profileTabPoints)||!p.profileTabPoints.length||p.profileTabPoints.length>2000||p.profileTabPoints.some(point=>!Array.isArray(point)||point.length!==2||point.some(v=>!Number.isFinite(v)))))throw Error('Selecione ao menos uma guia manual sobre a silhueta.');
 }
 if(limits){
  const thickness=limits.stockTop-limits.bottom,axial=vertical||(p.profilePassMode??'multiple')==='multiple'?Math.min(p.depth,thickness):thickness;
  if(vertical){
   const shoulder=p.shankDiameter>p.diameter ? .001 : 0,holder=p.holderDiameter>p.diameter ? .001 : 0;
   if(limits.assumesClearedAbove||Math.abs(limits.stockTop-p.top)>1e-9||thickness>Math.min(p.flute-shoulder,(p.reach||p.flute)-holder)+1e-9)
    throw Error(verticalDepthError);
  }
  if(axial>p.flute+1e-9)throw Error('A profundidade da passagem supera o Corte útil da fresa. Use múltiplas passagens com descida menor ou uma ferramenta adequada.');
  if(p.profileTabs&&(p.profileTabHeight??1)>=limits.stockTop-(limits.spoilboardTop??limits.bottom)-1e-8)throw Error('A altura da guia deve ser menor que a espessura entre o topo de usinagem e o limite inferior.');
 }
}

function profileMetrics(loop){const distances=[0];for(let i=1;i<loop.length;i++)distances.push(distances.at(-1)+profileDistance(loop[i-1],loop[i]));return {loop,distances,length:distances.at(-1)};}
function profileAt(metrics,distance){
 const d=((distance%metrics.length)+metrics.length)%metrics.length;let lo=0,hi=metrics.distances.length-1;while(hi-lo>1){const mid=(lo+hi)>>1;if(metrics.distances[mid]<=d)lo=mid;else hi=mid;}
 const a=metrics.loop[lo],b=metrics.loop[lo+1],length=metrics.distances[lo+1]-metrics.distances[lo],t=(d-metrics.distances[lo])/length,dx=(b[0]-a[0])/length,dy=(b[1]-a[1])/length;
 return {point:[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])],tangent:[dx,dy],normal:[dy,-dx],distance:d};
}
function profileNearest(metrics,point){let best=null;for(let i=1;i<metrics.loop.length;i++){const a=metrics.loop[i-1],b=metrics.loop[i],dx=b[0]-a[0],dy=b[1]-a[1],length=profileDistance(a,b),t=Math.max(0,Math.min(1,((point[0]-a[0])*dx+(point[1]-a[1])*dy)/(length*length))),q=[a[0]+t*dx,a[1]+t*dy],distance=profileDistance(point,q);if(!best||distance<best.error)best={...profileAt(metrics,metrics.distances[i-1]+t*length),error:distance};}return best;}
function profileTabsForLoops(loops,p,reach){
 if(!p.profileTabs)return [];const metrics=loops.map(profileMetrics),tabs=[],mode=p.profileTabPosition??'distance',side=p.silhouetteSide==='inside'?-1:1;
 const add=(item,loopIndex)=>{
  const metric=metrics[loopIndex],width=p.profileTabWidth??4,half=Math.min(width,metric.length)/2,begin=item.distance-half,end=item.distance+half,knots=[begin,end],pieces=[];
  for(let turn=Math.floor(begin/metric.length);turn<=Math.floor(end/metric.length);turn++)for(const distance of metric.distances.slice(0,-1)){const d=distance+turn*metric.length;if(d>begin+1e-8&&d<end-1e-8)knots.push(d);}
  knots.sort((a,b)=>a-b);for(let i=1;i<knots.length;i++){const distance=(knots[i-1]+knots[i])/2;pieces.push({...profileAt(metric,distance),width:knots[i]-knots[i-1],relative:distance-item.distance});}
  tabs.push({...item,normal:item.normal.map(v=>v*side),loopIndex,width,height:p.profileTabHeight??1,shape:p.profileTabShape??'rectangular',reach,pieces:pieces.map(piece=>({...piece,normal:piece.normal.map(v=>v*side)}))});
 };
 if(mode==='manual')for(const point of p.profileTabPoints){let nearest=null,index=0;metrics.forEach((metric,i)=>{const hit=profileNearest(metric,point);if(!nearest||hit.error<nearest.error){nearest=hit;index=i;}});if(!tabs.some(tab=>profileDistance(tab.point,nearest.point)<.001))add(nearest,index);}
 else metrics.forEach((metric,index)=>{const count=mode==='count'?(p.profileTabCount??4):Math.max(1,Math.ceil(metric.length/(p.profileTabSpacing??32)));if(count>2000)throw Error('A distância entre guias gera mais de 2.000 posições. Aumente a distância.');for(let i=0;i<count;i++)add(profileAt(metric,(i+.5)*metric.length/count),index);});
 return tabs;
}

// Each tab is a strip from the exact silhouette through EVERY radial pass on
// the selected side. Its normal points toward that side of the contour.
// Evaluate the maximum height under the cutter disk. The additional XY guard
// covers each intervening chord and the exported 0.001 mm coordinate rounding.
function profileTabFloor(point,tabs,radius,guard,limits){
 // A through cut must not reduce the height of a holding tab in the stock.
 let floor=limits.bottom;
 const base=limits.spoilboardTop??limits.bottom;
 for(const tab of tabs)for(const piece of tab.pieces){
  const dx=point[0]-piece.point[0],dy=point[1]-piece.point[1],u=dx*piece.tangent[0]+dy*piece.tangent[1],v=dx*piece.normal[0]+dy*piece.normal[1],dv=Math.max(-v,0,v-tab.reach),r=radius+guard;if(dv>r)continue;
  const du=Math.sqrt(Math.max(0,r*r-dv*dv)),low=Math.max(-piece.width/2,u-du),high=Math.min(piece.width/2,u+du);if(low>high)continue;
  // Width follows the source silhouette, including curved walls and corners.
  // For a triangular bridge, maximize the linear roof over the cutter disk.
  const nearPeak=Math.max(low,Math.min(high,-piece.relative)),height=tab.shape==='triangular'?tab.height*Math.max(0,1-Math.abs(piece.relative+nearPeak)/(tab.width/2)):tab.height;
  floor=Math.max(floor,base+height+.002);
 }return floor;
}
function profileCompact(row){
 const out=[];for(const point of row){while(out.length>=2){const a=out.at(-2),b=out.at(-1),u=b.map((v,i)=>v-a[i]),v=point.map((n,i)=>n-b[i]),lu=Math.hypot(...u),lv=Math.hypot(...v);if(!lu||!lv||Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>1e-10*lu*lv||u.reduce((sum,n,i)=>sum+n*v[i],0)<0)break;out.pop();}out.push(point);}return out;
}
// Fill only the outer silhouettes: an inside profile follows the other side
// of the SAME chain; through holes are not independently selected contours.
// Reuse the exact chain query/certificate instead of triangulating concave
// polygons or negating the outside STL distance (which is zero in material).
function profileInteriorGeometry(model,loops){
 const areaCavities=loops.map(closed=>{
  const loop=closed.slice(0,-1),min=[Infinity,Infinity],max=[-Infinity,-Infinity];
  for(const point of loop)for(let axis=0;axis<2;axis++){min[axis]=Math.min(min[axis],point[axis]);max[axis]=Math.max(max[axis],point[axis]);}
  let seed=null;
  for(let i=1;i<closed.length&&!seed;i++){
   const a=closed[i-1],b=closed[i],length=profileDistance(a,b);if(!length)continue;
   for(let inset=Math.min(length/4,Math.max(...model.size)*1e-5);inset>=1e-12;inset/=10){
    const point=[(a[0]+b[0])/2-(b[1]-a[1])/length*inset,(a[1]+b[1])/2+(b[0]-a[0])/length*inset];
    if(profileInside(point,closed)){seed=point;break;}
   }
  }
  if(!seed)throw Error('A silhueta não tem uma região interna válida para o Contorno 2D.');
  return {loops:[loop],bounds:{min,max},seed,planeZ:0};
 });
 const geometry=createCavityGeometry(model,{areaCavities});geometry.stats.kind='filled-outer-silhouette';return geometry;
}

function profileSafeContours(model,p,geometry,offset,progress,stats,{bounds=null,exactTarget=false,single=false}={}){
 const inside=p.silhouetteSide==='inside',label=inside?'interna':'externa';
 const tolerance=p.meshTolerance??.1,target=exactTarget?offset:offset+.004+tolerance/2;
 const pad=target+Math.max(2,p.resolution*3),min=bounds?.min??[0,0],max=bounds?.max??model.size;
 const x0=min[0]-pad,y0=min[1]-pad,width=max[0]-min[0]+2*pad,height=max[1]-min[1]+2*pad;
 let h=Math.max(.02,Math.min(p.resolution,p.diameter/6),Math.sqrt(width*height/65000));while((Math.ceil(width/h)+1)*(Math.ceil(height/h)+1)>70000)h*=1.025;
 const nx=Math.ceil(width/h)+1,ny=Math.ceil(height/h)+1;
 const report=y=>progress?.({message:'Compensando a silhueta '+label+': '+Math.round(y/ny*100)+'%…'});
 let field=samplePlanarField(geometry,0,nx,ny,h,bounds?x0:-pad,bounds?y0:-pad,report);
 if(!field){
  field=new Float64Array(nx*ny);
  for(let y=0;y<ny;y++){
   if(y%40===0)report(y);
   for(let x=0;x<nx;x++)field[y*nx+x]=geometry.query(bounds?x0+x*h:-pad+x*h,bounds?y0+y*h:-pad+y*h).distance;
  }
 }
 const chains=planarOffsets(geometry,field,nx,ny,h,target)??contourIsolines(field,nx,ny,h,target);
 const raw=chains.map(loop=>loop.map(([x,y])=>bounds?[x+x0+h/2,y+y0+h/2]:[x-pad+h/2,y-pad+h/2]));
 if(single&&raw.length!==1)throw Error('O contorno ficou vazio ou se dividiu em mais de um perfil.');
 const loops=profileOuterLoops(raw);
 if(!loops.length)throw Error(inside?'A fresa, o sobremetal e a largura adicional não cabem por dentro da silhueta. Reduza a largura ou escolha uma fresa menor.':'Não foi possível compensar a silhueta externa com esta fresa.');
 return loops.map(loop=>{
  const refined=refineAdaptiveContour({points:loop,closed:true},geometry,target,tolerance,Math.max(h*4,target*2),stats);
  const minimum=exactTarget?offset-tolerance/2:offset+.002;
  if(!refined||refined.some((point,i)=>i&&geometry.segmentClearance(refined[i-1],point)<minimum))throw Error('Não foi possível certificar a compensação '+label+'. Reduza a malha de apoio ou revise a silhueta.');
  return profileArea(refined)>0?refined:refined.slice().reverse();
 });
}

function profileClose(points){
 if(!Array.isArray(points)||points.length<3||points.length>160000||points.some(p=>!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite)))throw Error('Contorno inválido.');
 const loop=points.map(p=>p.slice());
 if(profileDistance(loop[0],loop.at(-1))>1e-8)loop.push(loop[0].slice());
 if(Math.abs(profileArea(loop))<1e-8)throw Error('O contorno projetado não tem área.');
 return profileArea(loop)>0?loop:loop.reverse();
}

export function closedProfileSeed(loop,islands=[]){
 for(let i=1;i<loop.length;i++){
  const a=loop[i-1],b=loop[i],length=profileDistance(a,b);
  if(!length)continue;
  for(let inset=Math.min(length/4,.001);inset>=1e-10;inset/=10){
   const seed=[(a[0]+b[0])/2-(b[1]-a[1])/length*inset,(a[1]+b[1])/2+(b[0]-a[0])/length*inset];
   if(profileInside(seed,loop)&&!islands.some(hole=>profileInside(seed,hole)))return seed;
  }
 }
 throw Error('O contorno não tem uma região interna válida.');
}

function profileContourQuery(loop,outside,batch){return createClosedContourGeometry(loop.slice(0,-1),closedProfileSeed(loop),outside,batch);}

// Use the same compensated tool centre and segment-clearance checks for a
// single pocket wall or island. Keep the extra rounding margin inside the
// operation tolerance. The caller also checks *all* surrounding geometry.
export function compensatedPocketWall(model,p,points,island,tolerance){
 const loop=profileClose(points);
 const geometry=profileContourQuery(loop,island,{});
 const params={...p,silhouetteSide:island?'outside':'inside',meshTolerance:Math.min(.009,tolerance*.2)};
 const offset=p.diameter/2+p.allowance+(island ? .007 : 0);
 return profileSafeContours(model,params,geometry,offset,null,profileRefinementStats(),{bounds:geometry.bounds,single:true})[0];
}

function profileCirclePoints(circle,quadrants=false){
 const {center,radius}=circle;
 if(!Array.isArray(center)||center.length!==2||!center.every(Number.isFinite)||!Number.isFinite(radius)||radius<=.001||radius>12000)throw Error('O offset eliminou o perfil circular.');
 const samples=Math.max(48,Math.ceil(Math.PI/Math.acos(Math.max(-1,1-.001/radius)))),count=quadrants?4*Math.ceil(samples/4):samples;
 const points=Array.from({length:count},(_,i)=>[center[0]+radius*Math.cos(i*2*Math.PI/count),center[1]+radius*Math.sin(i*2*Math.PI/count)]);
 return [...points,points[0].slice()];
}

function profileRefinementStats(){
 return {projectedPoints:0,subdivisions:0,simplifiedPoints:0,refinedContours:0,unrefinedContours:0,minSegmentLength:Infinity,maxSegmentLength:0,testedChordError:0};
}

export function resolveProfileGeometry(model,p,silhouettes){
 const batch={};
 const mode=p.areaMode??'silhouette';
 let selections;
 if(mode==='dxf-profile'){
  const ids=p.dxfProfileIds,paths=model.dxf&&dxfPaths(model.dxf);
  if(!paths||!Array.isArray(ids)||!ids.length)throw Error('Selecione um perfil fechado do DXF.');
  const byId=new Map(paths.map(path=>[path.id,path]));
  selections=ids.map(id=>{
   const path=byId.get(id);
   if(path?.kind!=='closed')throw Error('O perfil DXF está aberto ou ramificado.');
   const original=path.circle?profileCirclePoints(path.circle):profileClose(path.chains[0]);
   if(!path.circle)profileContourQuery(original,false,batch);
   return {original,circle:path.circle??null,z:0};
  });
 }else if(mode==='cad-profile'){
  const profiles=selectedCADProfiles(p);
  if(!profiles.length)throw Error('Selecione novamente um perfil CAD fechado.');
  selections=profiles.map(({points,circle=null,z})=>({original:circle?profileCirclePoints(circle):profileClose(points),circle,z}));
 }else if(mode==='cavity'){
  const cavities=selectedCavities(p);
  if(!cavities.length)throw Error('Selecione a abertura de uma ou mais cavidades antes de calcular.');
  // Open cavities come with a closed XY boundary clipped to the model, just
  // as in the shared machining area selector.
  selections=cavities.map(cavity=>({original:profileClose(cavity.loops[0]),circle:null}));
 }else{
  const loops=mode==='silhouette'?(silhouettes??profileSilhouetteLoops(model,p)):profileSilhouetteLoops(model,p,'faces');
  selections=loops.map(original=>({original,circle:null}));
 }
 const distance=p.profileOffset,outside=p.silhouetteSide!=='inside';
 if(p.profileOffsetEnabled&&(!Number.isFinite(distance)||distance<=0||distance>2000))throw Error('Informe um offset positivo de até 2000 mm.');
 const profiles=selections.map(selection=>{
  const {original,circle}=selection;
  if(!p.profileOffsetEnabled)return {...selection,loop:original};
  if(circle){
   const target={center:circle.center,radius:circle.radius+(outside?distance:-distance)};
   return {...selection,loop:profileCirclePoints(target),circle:target};
  }
  const geometry=profileContourQuery(original,outside,batch);
  const [loop]=profileSafeContours(model,{...p,meshTolerance:Math.min(p.meshTolerance??.05,.05)},geometry,distance,null,profileRefinementStats(),{bounds:geometry.bounds,exactTarget:true,single:true});
  profileContourQuery(loop,outside,batch);
  return {...selection,loop};
 });
 return {profiles,original:selections.map(selection=>selection.original),loops:profiles.map(profile=>profile.loop),circle:profiles.length===1?profiles[0].circle:null};
}

function checkProfileNeighbors(row,sources,index,inside,radius,p,batch,shaped){
 if(sources.length<2)return;
 if(shaped)return checkShapedToolNeighbors(row,sources,index,p.diameter/2,batch);
 if(inside)return;
 const neighbors=sources.filter((_,i)=>i!==index);
 const min=[Infinity,Infinity],max=[-Infinity,-Infinity];
 for(const point of row)for(let axis=0;axis<2;axis++){min[axis]=Math.min(min[axis],point[axis]);max[axis]=Math.max(max[axis],point[axis]);}
 const clearance=radius+.0015;
 for(const neighbor of neighbors){
  const bounds=neighbor.geometry.bounds;
  if(min.some((value,axis)=>value>bounds.max[axis]+clearance||max[axis]<bounds.min[axis]-clearance))continue;
  for(let i=1;i<row.length;i++){
   if(neighbor.geometry.segmentClearance(row[i-1],row[i])<clearance)throw Error('O percurso externo invade outro contorno selecionado. Ajuste o offset, a largura ou a fresa.');
  }
 }
}

// For a form cutter the reference follows the selected edge, but another edge
// must stay outside the complete head. Use the appropriate side of the
// neighboring loop so that nested profiles are handled as well.
function checkShapedToolNeighbors(row,profiles,index,radius,batch){
 for(const [i,other] of profiles.entries()){
  if(i===index)continue;
  const outside=!profileInside(row[0],other.loop),key=outside?'outerCheck':'innerCheck';
  const geometry=other[key]??=profileContourQuery(other.loop,outside,batch);
  for(let j=1;j<row.length;j++)if(geometry.segmentClearance(row[j-1],row[j])<radius+.003)
   throw Error('Há outra borda selecionada dentro do alcance da fresa. Confira a distância entre os perfis.');
 }
}

// Check the swept disk, not just the end of an extension. This safety
// adapter belongs to the contour strategy. Other strategies may instead
// use a stock map, a pilot opening or a proof of lateral access.
function contourLeadCheck({profile,index,loops,batch,inside,radius,compensation,activeTabs,limits,guard,geometry,cavity}){
 const walls=[];
 function build(){
  walls.push({query:geometry??profileContourQuery(profile,!inside,batch),distance:compensation+.001});
  if(cavity)walls.push({query:cavity,distance:radius+.001});
  for(const [j,other] of loops.entries())if(j!==index){
   const outside=!profileInside(profile[0],other);
   walls.push({query:profileContourQuery(other,outside,batch),distance:radius+.001});
  }
 }
 return (a,b)=>{
  if(!walls.length)build();
  for(const wall of walls)if(!(wall.query.segmentClearance(a.slice(0,2),b.slice(0,2))>=wall.distance))return false;
  if(activeTabs.length){
   const n=Math.max(1,Math.ceil(profileDistance(a,b)/guard));
   if(n>100000)return false;
   for(let i=0;i<=n;i++){
    const q=a.map((v,k)=>v+(b[k]-v)*i/n);
    if(q[2]<profileTabFloor(q,activeTabs,radius,guard,limits)-1e-8)return false;
   }
  }
  return true;
 };
}

function profileSeam(points,binding,reverse,exact){
 if(!exact)return closedLeadSeam(points,binding,reverse);
 // A rotated CAD circle retains four equal quadrants and its true radius.
 const ref=binding.entry?.valid?binding.entry:binding.exit;
 if(!ref?.valid)return reverse?points.slice().reverse():points;
 const {center:[cx,cy],radius:r}=exact,phase=Math.atan2(ref.y-cy,ref.x-cx);
 const count=points.length-1;
 const row=Array.from({length:count},(_,i)=>{
  const angle=phase+(reverse?-1:1)*i*2*Math.PI/count;
  return [cx+r*Math.cos(angle),cy+r*Math.sin(angle)];
 });
 row.push(row[0].slice());
 return row;
}

// Only an authored circle with an uninterrupted floor can certify a full turn.
// Keep the original row for tabs, unknown curves, low precision and legacy jobs.
function circularRamp(circle,xy,turns,zStart,zEnd,tolerance,budget,clockwise){
 if(!circle||tolerance<.004||zStart-zEnd<turns*.002)return null;
 const {center,radius}=circle;
 const startAngle=Math.atan2(xy[0][1]-center[1],xy[0][0]-center[0]);
 const count=helixDivisions({radius,sweep:Math.PI,tolerance:.003});
 if(1+2*turns*count>budget)return null;
 const row=[],arcs=[];
 appendHelix(row,arcs,{center,radius,clockwise,startAngle,zStart,zEnd,sweep:turns*2*Math.PI,tolerance:.003});
 // Exact seams matter at half-micron rounding boundaries. Re-evaluating
 // sin(2πn) can otherwise round a shared endpoint to two different words.
 const seam=xy[0],opposite=center.map((v,k)=>2*v-seam[k]);
 row[0]=[...seam,zStart];
 for(const [i,a] of arcs.entries())row[a.end]=[...(i%2?seam:opposite),a.zEnd];
 return {row,arcs};
}

export function generateProfile2D(model,p,{origin,limits,profileSpindle='cw',assemblyProfile=false},progress){
 validateProfile2D(p,limits);
 const vertical=isVerticalProfile(p);
 if(vertical&&(model.assemblyParts!==undefined||model.assemblyIssues!==undefined||
    p.areaMode==='cavity'&&selectedCavities(p).some(c=>c.clippedToModelBounds)))throw Error(verticalProfileError);
 const continuous=p.profilePassMode==='continuous',finishTurns=continuous?(p.profileFinishTurns??1):1;
 const partial=p.profilePassMode==='multiple'&&p.profileRampAngle>10;
 const ramps=[],rampFeed=continuous?(p.profileRampFeed??p.plunge):p.plunge;
 let rampSamples=0;
 const target=resolveProfileGeometry(model,p),loops=target.loops,inside=p.silhouetteSide==='inside';
 const directed=p.profileDirection==='climb'||p.profileDirection==='conventional';
 if(directed&&!['cw','ccw'].includes(profileSpindle))throw Error('Confira a direção de corte do Contorno 2D.');
 const clockwise=((p.profileDirection==='climb')!==inside)===(profileSpindle==='cw');
 const useHelix=continuous&&p.profileDirection!==undefined&&!p.profileTabs&&p.rotaryAngle===undefined&&!assemblyProfile;
 const leadMarkers=[],bindings=p.leads?bindLeadPositions(p.leads,target.original):null;
 const shaped=p.tool==='roundover'||p.tool==='form';
 const fitError=p.tool==='form'?'O perfil personalizado não cabe nesta região. Confira as medidas da fresa e do contorno.':'O arredondamento não cabe nesta região. Confira as medidas da fresa e do contorno.';
 if(shaped&&p.areaMode==='cad-profile'&&target.profiles.some(face=>!Number.isFinite(face.z)||Math.abs(face.z-p.top)>.001))
  throw Error(p.tool==='form'?'Selecione arestas horizontais no topo do bloco para usar o perfil personalizado.':'Para arredondar, selecione arestas horizontais no topo do bloco.');
 const legacy=!shaped&&(p.areaMode??'silhouette')==='silhouette'&&!p.profileOffsetEnabled;
 const legacySource=legacy?(inside?profileInteriorGeometry(model,loops):createAdaptiveGeometry(model,{...p,allowance:0})):null;
 const legacyGeometry=legacy&&!inside?legacySource.level(-model.size[2]-.01):legacySource;
 const batch={},sources=legacy?[]:target.profiles.map(profile=>({...profile,geometry:!profile.circle||(!inside&&loops.length>1)?profileContourQuery(profile.loop,!inside,batch):null}));
 // The deepest pass sets the lateral envelope for the complete ramp and tabs.
 const radius=planarCutRadius(p,limits.bottom),width=p.profileWidth??0,tolerance=p.meshTolerance??.1;
 // A shallow pass only reaches part of the concave profile. Reject a
 // compensation that puts the complete cutting section off the edge.
 if(p.tool==='roundover'&&radius+p.allowance+(p.profileOffsetEnabled?p.profileOffset:0)>=cutterProfile(p).radiusAtHeight(p.top-limits.bottom))
  throw Error(fitError);
 const radialCount=width>0?Math.ceil(width/p.step)+1:1,offsets=Array.from({length:radialCount},(_,i)=>width>0?Math.max(0,width-i*p.step):0),levels=[];
 const fullDepth=continuous||p.profilePassMode==='single';
 // Compute vertical layers in whole NC increments. Rounding each nominal
 // layer independently could overshoot a fractional step or repeat the last lap.
 const oz=origin.position[2],topTick=Math.ceil((limits.stockTop-oz)*1000-1e-8),bottomTick=Math.round((limits.bottom-oz)*1000);
 const stepTick=vertical?Math.floor(p.depth*1000+1e-8):0;
 const thickness=limits.stockTop-limits.bottom,count=vertical?Math.ceil((topTick-bottomTick)/stepTick):fullDepth?1:Math.ceil(thickness/p.depth);
 if(radialCount*count*(legacy?1:loops.length)>100000)throw Error('A combinação de passagens laterais e alturas é muito grande. Revise largura, passo lateral e descida máxima.');
 for(let i=1;i<=count;i++)levels.push(vertical?oz+Math.max(bottomTick,topTick-i*stepTick)/1000:Math.max(limits.bottom,limits.stockTop-(fullDepth?thickness:i*p.depth)));
 const tabs=profileTabsForLoops(loops,p,radius*2+p.allowance+width+.02),tabsByLoop=loops.map(()=>[]);
 for(const tab of tabs)tabsByLoop[tab.loopIndex].push(tab);
 const paths=[],pathFeeds=[],pathRampEnds=[],pathContinuations=[],pathEntryHeights=[],pathRetractHeights=[],pathArcs=[],stats=profileRefinementStats();
 const ceilZ=z=>oz+Math.ceil((z-oz)*1000-1e-8)/1000,slope=vertical?0:Math.tan((p.profileRampAngle??2)*Math.PI/180),entryTop=ceilZ(limits.stockTop+.002),sampleStep=Math.min(.25,shaped?p.diameter/8:radius/4,p.profileTabs?(p.profileTabWidth??4)/8:Infinity),guard=sampleStep+.004;
 if(vertical&&(p.safe<entryTop-1e-9||!levels.length))throw Error(verticalDepthError);
 const append=(row,ramp,continuation,arcs=[])=>{
  if(!arcs.length)row=profileCompact(row);
  if(row.length<2)return;
  verifyRampResolution(row,origin,ramp?(p.profileRampAngle??2):0);
  paths.push(row);
  pathFeeds.push(ramp?rampFeed:p.feed);
  pathRampEnds.push(ramp?row.length-1:0);
  pathContinuations.push(continuation);
  pathEntryHeights.push(continuation?p.safe:profileRapidHeight(p,oz,row[0][2]));
  pathRetractHeights.push(p.safe);
  pathArcs.push(arcs);
 };
 let cutLoops=0;
 for(let pass=0;pass<offsets.length;pass++){
  progress?.({message:'Contorno 2D: passagem lateral '+(pass+1)+'/'+offsets.length+'…'});
  const compensation=radius+p.allowance+offsets[pass];
  const rows=legacy
   ?profileSafeContours(model,p,legacyGeometry,compensation,progress,stats).map(xy=>({xy,activeTabs:tabs}))
   :sources.map(({circle,geometry,loop},index)=>{
    // A reference on the tool axis follows the actual selected edge.
    const onEdge=shaped&&compensation===0;
    if(shaped&&inside&&circle&&circle.radius<=compensation+.004)throw Error(fitError);
    const centerline=circle?{center:circle.center,radius:onEdge?circle.radius:circle.radius+(inside?-1:1)*(compensation+.004)}:null;
    let exact=null;
    if(centerline&&p.areaMode==='cad-profile'&&!p.profileTabs&&(inside||sources.length===1)){
     const center=centerline.center.map((value,axis)=>origin.position[axis]+Math.round((value-origin.position[axis])*1000)/1000);
     const r=Math.round(centerline.radius*1000)/1000;
     if(r>=.05&&profileDistance(center,centerline.center)+Math.abs(r-centerline.radius)<=tolerance)exact={center,radius:r};
    }
    const xy=circle?profileCirclePoints(exact??centerline,!!exact):onEdge?loop
     :profileSafeContours(model,p,geometry,compensation,progress,stats,{bounds:geometry.bounds,single:true})[0];
    checkProfileNeighbors(xy,sources,index,inside,radius,p,batch,shaped||vertical);
    const rampCircle=useHelix&&(inside||sources.length===1)?exact??centerline:null;
    return {xy,activeTabs:tabsByLoop[index],exact,rampCircle,mixedBoundary:!onEdge&&p.areaMode==='cad-profile'&&!p.profileTabs&&!circle&&(inside||sources.length===1)?geometry:null};
   });
  if(vertical&&rows.length!==loops.length)throw Error(verticalClearanceError);
  const used=new Set();
  for(const [index,{xy:raw,activeTabs,exact,rampCircle,mixedBoundary}] of rows.entries()){
   // An offset of a silhouette can split or merge chains. Never guess
   // which original reference should be applied to such a chain.
   let sourceIndex=index;
   if(bindings&&legacy&&loops.length>1){
    const candidates=loops.map((loop,i)=>({i,d:profileNearest(profileMetrics(loop),raw[0]).error})).sort((a,b)=>a.d-b.d);
    if(candidates[1].d-candidates[0].d<.001)throw Error(leadErrors.stale);
    sourceIndex=candidates[0].i;
   }
   if(bindings&&(rows.length!==loops.length||used.has(sourceIndex)))throw Error(leadErrors.stale);
   used.add(sourceIndex);
   const binding=bindings?.[sourceIndex];
   const reverse=directed?(profileArea(raw)<0)!==clockwise:!!binding&&p.leads.reverse;
   const xy=binding?profileSeam(raw,binding,reverse,exact??rampCircle):reverse?raw.slice().reverse():raw;
   const metric=profileMetrics(xy),samples=[];
   if(vertical){
    if(!(metric.length>=.001)||profileDistance(xy[0],xy.at(-1))>1e-8)throw Error(verticalClearanceError);
    rampSamples+=(metric.length/sampleStep+xy.length+3)*count;
    if(!Number.isFinite(rampSamples)||rampSamples>1500000)
     throw Error('A combinação de passagens laterais e alturas é muito grande. Revise largura, passo lateral e descida máxima.');
   }
   if(shaped&&(!(metric.length>=.001)||metric.length/sampleStep+xy.length>1500000))throw Error(fitError);
   for(let i=1;i<xy.length;i++){const length=profileDistance(xy[i-1],xy[i]),n=Math.max(1,Math.ceil(length/sampleStep));for(let j=0;j<n;j++){const d=metric.distances[i-1]+length*j/n,point=profileAt(metric,d).point;samples.push({distance:d,point,floor:ceilZ(profileTabFloor(point,activeTabs,radius,guard,limits))});}}
   if(!samples.length)continue;
   // Rotate the seam to the lowest tab envelope; this avoids starting on the
   // top of a holding bridge whenever an unblocked segment is available.
   let seam=0;for(let i=1;i<samples.length;i++)if(samples[i].floor<samples[seam].floor)seam=i;
   if(vertical&&(samples[seam].floor>limits.bottom+1e-9||samples.some(s=>s.floor>entryTop)))
    throw Error(verticalClearanceError);
   const rotated=samples.slice(seam).concat(samples.slice(0,seam)),seamDistance=samples[seam].distance;
   for(const sample of rotated)sample.distance=((sample.distance-seamDistance)%metric.length+metric.length)%metric.length;
   rotated.push({...rotated[0],distance:metric.length});
   // Air clearance is not part of the pitch. Approach at feed down to the
   // rounded stock surface, never into stock. A horizontal lead ends there.
   const rampTop=continuous?ceilZ(limits.stockTop):entryTop;
   let previousDepth=rampTop;
   let rampStart=0;
   const autoSide=inside!==reverse?'left':'right';
   const selection=(binding||vertical)&&inside&&p.areaMode==='cavity'?selectedCavities(p)[sourceIndex]:null;
   const cavity=selection?.loops.length>1?createCavityGeometry(model,{areaCavity:selection}):null;
   if(cavity)for(let j=1;j<xy.length;j++){
    if(!(cavity.segmentClearance(xy[j-1],xy[j])>=radius+.001))throw Error(leadErrors.unsafe);
   }
   const verify=binding&&contourLeadCheck({profile:loops[sourceIndex],index:sourceIndex,loops,batch,inside,radius,compensation,activeTabs,limits,guard,cavity,geometry:legacy?legacyGeometry:sources[index].geometry});
   let entryIndex=paths.length,hasApproach=false;
   if(binding){
    const head=rotated.slice(0,2).map(s=>[...s.point,rampTop]);
    const approach=leadTransition(p,head,true,autoSide,verify);
    if(approach){
     // Share the first ramp's drop with its approach, never plunge into
     // uncut stock. Leave at least half the drop for the original ramp.
     const length=profileMetrics(approach).length;
     const drop=continuous?0:Math.min(length*slope,(entryTop-levels[0])/2);
     let travel=0;
     for(let i=1;i<approach.length;i++){
      travel+=profileDistance(approach[i-1],approach[i]);
      approach[i][2]-=drop*travel/length;
     }
     previousDepth=approach.at(-1)[2];
     append(approach,true,false);
     entryIndex++;
     hasApproach=true;
    }
   }
   for(let layer=0;layer<levels.length;layer++){
    progress?.({message:'Contorno 2D: altura '+(layer+1)+'/'+levels.length+' · passagem '+(pass+1)+'/'+offsets.length+'…'});
    const depth=ceilZ(levels[layer]),floorAt=sample=>Math.max(depth,sample.floor),startHeight=Math.max(previousDepth,rotated[0].floor),drop=Math.max(0,startHeight-depth),ramp=[];
    let partialCut;
    if(partial){
     const lap=partialContourLayer({
      samples:rotated,circle:exact,clockwise:profileArea(xy)<0,count:xy.length-1,
      start:rampStart,from:startHeight,to:depth,slope,budget:1500000-rampSamples
     });
     rampStart=lap.end;
     rampSamples+=lap.ramp.length+lap.cut.length;
     append(lap.ramp,true,layer>0||hasApproach);
     partialCut=lap.cut;
    }else if(vertical){
     // Both ends share the actual compensated seam. Reuse the preceding
     // cut's end so that no link, diagonal entry or extra finish lap is needed.
     const point=exact?xy[0]:rotated[0].point;
     if(!(previousDepth>depth))throw Error(verticalDepthError);
     append([[...point,previousDepth],[...point,depth]],false,layer>0);
     pathFeeds[pathFeeds.length-1]=p.plunge;
    }else{
    // Use the compensated centreline length for each loop and radial pass.
    // Evenly distribute the total drop, respecting BOTH upper bounds.
    const maxPitch=continuous?Math.min(p.profileRampStep??.5,metric.length*slope):metric.length*slope;
    const turns=Math.max(1,Math.ceil(drop/maxPitch-(continuous?1e-9:0)));
    if(continuous){
     rampSamples+=(turns+finishTurns)*rotated.length;
     if(!Number.isFinite(rampSamples)||rampSamples>1500000)
      throw Error('A rampa contínua excede o limite de cálculo. Aumente a descida por volta ou o ângulo da rampa.');
     ramps.push({turns,pitch:drop/turns});
    }
    // Integral revolutions end at the same seam and therefore connect to the
    // final constant-depth contour without any extra crossing or retraction.
    if(shaped&&turns*rotated.length>1500000)throw Error('O traço é curto demais para uma entrada em rampa segura.');
    const estimate=(turns+finishTurns)*rotated.length;
    const helix=circularRamp(rampCircle,xy,turns,startHeight,depth,tolerance,1500000-rampSamples+turns*rotated.length,
     profileArea(xy)<0);
    if(helix){
     rampSamples+=helix.row.length+finishTurns*rotated.length-estimate;
     append(helix.row,true,layer>0||hasApproach,helix.arcs);
    }else{
     const effectiveSlope=drop/(turns*metric.length);
     for(let turn=0;turn<turns;turn++)for(let i=turn?1:0;i<rotated.length;i++){
      const sample=rotated[i],distance=turn*metric.length+sample.distance;
      ramp.push([...sample.point,Math.max(floorAt(sample),startHeight-distance*effectiveSlope)]);
     }
     append(ramp,true,layer>0||hasApproach);
    }
    }
    const cut=partialCut??(exact?xy.map(point=>[...point,depth]):rotated.map(sample=>[...sample.point,floorAt(sample)]));
    let arcs=[];
    if(exact)arcs=stepCircleArcs(cut,origin,exact.center);
    else if(mixedBoundary)arcs=fitMach3Arcs(cut,origin,tolerance,({points,sagitta})=>{
     for(let i=1;i<points.length;i++)if(mixedBoundary.segmentClearance(points[i-1],points[i])<compensation+.003+sagitta)return false;
     return true;
    });
    for(let lap=0;lap<finishTurns;lap++){
     append(lap?cut.map(q=>q.slice()):cut,false,true,lap?arcs.map(a=>({...a})):arcs);
     cutLoops++;
    }
    previousDepth=depth;
   }
   if(binding){
    // Finish the full lap before following a previously cut span to a
    // different exit. Preserve the tab envelope and never cross the pocket.
    const extra=closedLeadExit(paths.at(-1),binding);
    if(extra.length>1)append(extra,false,true);
    const end=paths.at(-1),exit=end.at(-1),start=paths[entryIndex][0];
    const deviation=(ref,q)=>!ref||profileDistance(q,ref.point)<=Math.SQRT2*(compensation+(p.profileOffsetEnabled?p.profileOffset:0)+tolerance+.01);
    leadMarkers.push(...leadMarkerPair(binding,start,exit,seam===0&&deviation(binding.entry,start),deviation(binding.exit,exit)));
    const withdrawal=leadTransition(p,end,false,autoSide,verify);
    if(withdrawal){
     if(p.top-exit[2]>p.flute+1e-8)throw Error(leadErrors.unsafe);
     append(withdrawal,false,true);
    }
   }
  }
 }
 if(!paths.length)throw Error('O Contorno 2D não gerou passagens.');
 const [mx,my]=stockMargins(p),unsupportedTabs=tabs.filter(tab=>{
  const beyond=item=>item.point.map((v,i)=>v+item.normal[i]*(radius*2+p.allowance+width+.01));
  if(inside)return tab.pieces.some(piece=>legacy?!loops.some(loop=>profileInside(beyond(piece),loop)):!profileInside(beyond(piece),loops[tab.loopIndex]));
  const q=beyond(tab);return q[0]<-mx||q[0]>model.size[0]+mx||q[1]<-my||q[1]>model.size[1]+my;
 }).length;
 if(vertical&&unsupportedTabs)throw Error(verticalClearanceError);
 return {paths,pathFeeds,pathRampEnds,pathContinuations,pathEntryHeights,pathRetractHeights,pathArcs,...(bindings?{leadMarkers}:{}),p,origin,limits,modelSize:model.size,profile2d:{...(directed?{spindle:profileSpindle}:{}),...(continuous?{ramps,finishTurns}:{}),silhouetteSide:inside?'inside':'outside',silhouettes:loops,...(legacy?{}:{originalContours:target.original,targetContours:loops,targetCircle:target.circle,targetCircles:target.profiles.map(profile=>profile.circle)}),tabPositions:tabs.map(tab=>({point:tab.point,tangent:tab.tangent,normal:tab.normal,width:tab.width,height:tab.height,shape:tab.shape})),tabs:tabs.length,unsupportedTabs,tabsBelowModelBase:tabs.length>0&&(limits.spoilboardTop??limits.bottom)+(p.profileTabHeight??1)<=-model.size[2]+1e-9,layers:levels.length,levels,radialPasses:offsets.length,radialOffsets:offsets,width,cutLoops,...(vertical?{vertical:true}:{rampAngle:p.profileRampAngle??2})},mesh:{mode:'adaptive',tolerance,method:inside?'internal-silhouette-contours':'external-silhouette-contours',...stats,minSegmentLength:Number.isFinite(stats.minSegmentLength)?stats.minSegmentLength:0,geometry:legacySource?.stats??{kind:'closed-profiles',profiles:sources.length}}};
}
