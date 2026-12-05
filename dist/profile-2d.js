import {createSelectionGeometry} from './selection-geometry.js';
import {createAdaptiveGeometry} from './adaptive-geometry.js';
import {contourIsolines} from './contours-2d.js';
import {refineAdaptiveContour} from './adaptive-contour-refinement.js';
import {stockMargins} from './stock.js';
import {createCavityGeometry} from './cavity.js';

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
export function profileSilhouetteLoops(model,p={}){
 const geometry=createSelectionGeometry(model,{...p,areaMode:'silhouette'}),epsilon=Math.max(1e-7,Math.max(...model.size)*1e-9),key=point=>point.map(v=>Math.round(v/epsilon)).join(','),edges=[],outgoing=new Map(),snapped=new Map();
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

export function validateProfile2D(p,limits){
 if(p.operation!=='profile2d')return;
 if(p.tool!=='flat')throw Error('Contorno 2D exige fresa de topo reto.');
 if((p.areaMode??'silhouette')!=='silhouette')throw Error('Contorno 2D usa a silhueta inteira do STL.');
 if(!['outside','inside'].includes(p.silhouetteSide??'outside'))throw Error('Lado da silhueta inválido. Escolha Dentro ou Fora.');
 if(!['single','multiple'].includes(p.profilePassMode??'multiple'))throw Error('Escolha passagem única ou múltiplas passagens.');
 const positive=(value,label,min,max)=>{if(!Number.isFinite(value)||value<min||value>max)throw Error(label+' fora da faixa permitida.');};
 positive(p.profileWidth??0,'Largura adicional',0,10000);positive(p.profileRampAngle??2,'Ângulo da rampa',.1,10);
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
  const thickness=limits.stockTop-limits.bottom,axial=(p.profilePassMode??'multiple')==='single'?thickness:Math.min(p.depth,thickness);
  if(axial>p.flute+1e-9)throw Error('A profundidade da passagem supera o Corte útil da fresa. Use múltiplas passagens com descida menor ou uma ferramenta adequada.');
  if(p.profileTabs&&(p.profileTabHeight??1)>=thickness-1e-8)throw Error('A altura da guia deve ser menor que a espessura entre o topo de usinagem e o limite inferior.');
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
function profileTabFloor(point,tabs,radius,guard,bottom){
 let floor=bottom;
 for(const tab of tabs)for(const piece of tab.pieces){
  const dx=point[0]-piece.point[0],dy=point[1]-piece.point[1],u=dx*piece.tangent[0]+dy*piece.tangent[1],v=dx*piece.normal[0]+dy*piece.normal[1],dv=Math.max(-v,0,v-tab.reach),r=radius+guard;if(dv>r)continue;
  const du=Math.sqrt(Math.max(0,r*r-dv*dv)),low=Math.max(-piece.width/2,u-du),high=Math.min(piece.width/2,u+du);if(low>high)continue;
  // Width follows the source silhouette, including curved walls and corners.
  // For a triangular bridge, maximize the linear roof over the cutter disk.
  const nearPeak=Math.max(low,Math.min(high,-piece.relative)),height=tab.shape==='triangular'?tab.height*Math.max(0,1-Math.abs(piece.relative+nearPeak)/(tab.width/2)):tab.height;
  floor=Math.max(floor,bottom+height+.002);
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

function profileSafeContours(model,p,geometry,offset,progress,stats){
 const inside=p.silhouetteSide==='inside',label=inside?'interna':'externa';
 const tolerance=p.meshTolerance??.1,target=offset+.004+tolerance/2,pad=target+Math.max(2,p.resolution*3),width=model.size[0]+2*pad,height=model.size[1]+2*pad;
 let h=Math.max(.02,Math.min(p.resolution,p.diameter/6),Math.sqrt(width*height/65000));while((Math.ceil(width/h)+1)*(Math.ceil(height/h)+1)>70000)h*=1.025;
 const nx=Math.ceil(width/h)+1,ny=Math.ceil(height/h)+1,field=new Float64Array(nx*ny);
 for(let y=0;y<ny;y++){if(y%40===0)progress?.({message:'Compensando a silhueta '+label+': '+Math.round(y/ny*100)+'%…'});for(let x=0;x<nx;x++)field[y*nx+x]=geometry.query(-pad+x*h,-pad+y*h).distance;}
 let loops=contourIsolines(field,nx,ny,h,target).map(loop=>loop.map(([x,y])=>[x-pad+h/2,y-pad+h/2]));loops=profileOuterLoops(loops);
 if(!loops.length)throw Error(inside?'A fresa, o sobremetal e a largura adicional não cabem por dentro da silhueta. Reduza a largura ou escolha uma fresa menor.':'Não foi possível compensar a silhueta externa com esta fresa.');
 return loops.map(loop=>{
  const refined=refineAdaptiveContour({points:loop,closed:true},geometry,target,tolerance,Math.max(h*4,target*2),stats);
  if(!refined||refined.some((point,i)=>i&&geometry.segmentClearance(refined[i-1],point)<offset+.002))throw Error('Não foi possível certificar a compensação '+label+'. Reduza a malha de apoio ou revise a silhueta.');
  return profileArea(refined)>0?refined:refined.slice().reverse();
 });
}

export function generateProfile2D(model,p,{origin,limits},progress){
 validateProfile2D(p,limits);
 const loops=profileSilhouetteLoops(model,p),inside=p.silhouetteSide==='inside',geometrySource=inside?profileInteriorGeometry(model,loops):createAdaptiveGeometry(model,{...p,allowance:0}),geometry=inside?geometrySource:geometrySource.level(-model.size[2]-.01),radius=p.diameter/2,width=p.profileWidth??0,tolerance=p.meshTolerance??.1;
 const radialCount=width>0?Math.ceil(width/p.step)+1:1,offsets=Array.from({length:radialCount},(_,i)=>width>0?Math.max(0,width-i*p.step):0),levels=[];
 const thickness=limits.stockTop-limits.bottom,count=(p.profilePassMode??'multiple')==='single'?1:Math.ceil(thickness/p.depth);
 if(radialCount*count>100000)throw Error('A combinação de passagens laterais e alturas é muito grande. Revise largura, passo lateral e descida máxima.');
 for(let i=1;i<=count;i++)levels.push(Math.max(limits.bottom,limits.stockTop-((p.profilePassMode??'multiple')==='single'?thickness:i*p.depth)));
 const tabs=profileTabsForLoops(loops,p,radius*2+p.allowance+width+.02),paths=[],pathFeeds=[],pathRampEnds=[],pathContinuations=[],pathEntryHeights=[],pathRetractHeights=[],pathArcs=[],stats={projectedPoints:0,subdivisions:0,simplifiedPoints:0,refinedContours:0,unrefinedContours:0,minSegmentLength:Infinity,maxSegmentLength:0,testedChordError:0};
 const oz=origin.position[2],ceilZ=z=>oz+Math.ceil((z-oz)*1000-1e-8)/1000,slope=Math.tan((p.profileRampAngle??2)*Math.PI/180),entryTop=ceilZ(limits.stockTop+.002),sampleStep=Math.min(.25,radius/4,p.profileTabs?(p.profileTabWidth??4)/8:Infinity),guard=sampleStep+.004;
 const append=(row,ramp,continuation)=>{row=profileCompact(row);if(row.length<2)return;paths.push(row);pathFeeds.push(ramp?p.plunge:p.feed);pathRampEnds.push(ramp?row.length-1:0);pathContinuations.push(continuation);pathEntryHeights.push(continuation?p.safe:entryTop);pathRetractHeights.push(p.safe);pathArcs.push([]);};
 let cutLoops=0;
 for(let pass=0;pass<offsets.length;pass++){
  progress?.({message:'Contorno 2D: passagem lateral '+(pass+1)+'/'+offsets.length+'…'});
  const rows=profileSafeContours(model,p,geometry,radius+p.allowance+offsets[pass],progress,stats);
  for(const xy of rows){
   const metric=profileMetrics(xy),samples=[];
   for(let i=1;i<xy.length;i++){const length=profileDistance(xy[i-1],xy[i]),n=Math.max(1,Math.ceil(length/sampleStep));for(let j=0;j<n;j++){const d=metric.distances[i-1]+length*j/n,point=profileAt(metric,d).point;samples.push({distance:d,point,floor:ceilZ(profileTabFloor(point,tabs,radius,guard,limits.bottom))});}}
   if(!samples.length)continue;
   // Rotate the seam to the lowest tab envelope; this avoids starting on the
   // top of a holding bridge whenever an unblocked segment is available.
   let seam=0;for(let i=1;i<samples.length;i++)if(samples[i].floor<samples[seam].floor)seam=i;
   const rotated=samples.slice(seam).concat(samples.slice(0,seam)),seamDistance=samples[seam].distance;
   for(const sample of rotated)sample.distance=((sample.distance-seamDistance)%metric.length+metric.length)%metric.length;
   rotated.push({...rotated[0],distance:metric.length});
   let previousDepth=entryTop;
   for(let layer=0;layer<levels.length;layer++){
    progress?.({message:'Contorno 2D: altura '+(layer+1)+'/'+levels.length+' · passagem '+(pass+1)+'/'+offsets.length+'…'});
    const depth=ceilZ(levels[layer]),floorAt=sample=>Math.max(depth,sample.floor),startHeight=Math.max(previousDepth,rotated[0].floor),drop=Math.max(0,startHeight-depth),turns=Math.max(1,Math.ceil(drop/(metric.length*slope))),ramp=[];
    // Integral revolutions end at the same seam and therefore connect to the
    // final constant-depth contour without any extra crossing or retraction.
    const rampLength=turns*metric.length,effectiveSlope=drop/rampLength;
    for(let turn=0;turn<turns;turn++)for(let i=turn?1:0;i<rotated.length;i++){const sample=rotated[i],distance=turn*metric.length+sample.distance;ramp.push([...sample.point,Math.max(floorAt(sample),startHeight-distance*effectiveSlope)]);}
    append(ramp,true,layer>0);const cut=rotated.map(sample=>[...sample.point,floorAt(sample)]);append(cut,false,true);previousDepth=depth;cutLoops++;
   }
  }
 }
 if(!paths.length)throw Error('O Contorno 2D não gerou passagens.');
 const [mx,my]=stockMargins(p),unsupportedTabs=tabs.filter(tab=>{
  const beyond=item=>item.point.map((v,i)=>v+item.normal[i]*(radius*2+p.allowance+width+.01));
  if(inside)return tab.pieces.some(piece=>!loops.some(loop=>profileInside(beyond(piece),loop)));
  const q=beyond(tab);return q[0]<-mx||q[0]>model.size[0]+mx||q[1]<-my||q[1]>model.size[1]+my;
 }).length;
 return {paths,pathFeeds,pathRampEnds,pathContinuations,pathEntryHeights,pathRetractHeights,pathArcs,p,origin,limits,modelSize:model.size,profile2d:{silhouetteSide:inside?'inside':'outside',silhouettes:loops,tabPositions:tabs.map(tab=>({point:tab.point,tangent:tab.tangent,normal:tab.normal,width:tab.width,height:tab.height,shape:tab.shape})),tabs:tabs.length,unsupportedTabs,tabsBelowModelBase:tabs.length>0&&limits.bottom+(p.profileTabHeight??1)<=-model.size[2]+1e-9,layers:levels.length,levels,radialPasses:offsets.length,radialOffsets:offsets,width,cutLoops,rampAngle:p.profileRampAngle??2},mesh:{mode:'adaptive',tolerance,method:inside?'internal-silhouette-contours':'external-silhouette-contours',...stats,minSegmentLength:Number.isFinite(stats.minSegmentLength)?stats.minSegmentLength:0,geometry:geometrySource.stats}};
}
