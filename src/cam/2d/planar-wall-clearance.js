import {createPlanarWallIndex} from '../../geometry/planar-kernel.js';
import {createRestStock} from '../3d/rest-stock.js';
import {stockMargins} from '../../geometry/stock.js';
import {getToolReach} from '../../tools/cutter.js';

function planarWallBoxDistance(a,b){const dx=Math.max(a.minX-b.maxX,b.minX-a.maxX,0),dy=Math.max(a.minY-b.maxY,b.minY-a.maxY,0);return dx*dx+dy*dy;}
function planarWallPointDistance(box,x,y){const px=Math.max(box.minX,Math.min(box.maxX,x)),py=Math.max(box.minY,Math.min(box.maxY,y));return {squared:(x-px)**2+(y-py)**2,nearest:[px,py]};}
function planarWallPointSegment(x,y,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],q=dx*dx+dy*dy,t=q?Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/q)):0;return (x-a[0]-t*dx)**2+(y-a[1]-t*dy)**2;}
function planarWallSegmentDistance(box,a,b){
 let low=0,high=1;
 for(const [axis,min,max] of [[0,box.minX,box.maxX],[1,box.minY,box.maxY]]){const delta=b[axis]-a[axis];if(Math.abs(delta)<1e-15){if(a[axis]<min||a[axis]>max){low=1;high=0;break;}}else{let from=(min-a[axis])/delta,to=(max-a[axis])/delta;if(from>to)[from,to]=[to,from];low=Math.max(low,from);high=Math.min(high,to);}}
 if(low<=high)return 0;
 return Math.min(planarWallPointDistance(box,a[0],a[1]).squared,planarWallPointDistance(box,b[0],b[1]).squared,...[[box.minX,box.minY],[box.minX,box.maxY],[box.maxX,box.minY],[box.maxX,box.maxY]].map(([x,y])=>planarWallPointSegment(x,y,a,b)));
}
function planarWallIndex(rectangles){
 if(!rectangles.length)return null;
 const node={minX:Infinity,minY:Infinity,maxX:-Infinity,maxY:-Infinity};for(const box of rectangles){node.minX=Math.min(node.minX,box.minX);node.minY=Math.min(node.minY,box.minY);node.maxX=Math.max(node.maxX,box.maxX);node.maxY=Math.max(node.maxY,box.maxY);}
 if(rectangles.length<=8){node.rectangles=rectangles;return node;}
 const axis=node.maxX-node.minX>=node.maxY-node.minY?'X':'Y';rectangles.sort((a,b)=>a['min'+axis]+a['max'+axis]-b['min'+axis]-b['max'+axis]);const middle=Math.floor(rectangles.length/2);node.left=planarWallIndex(rectangles.slice(0,middle));node.right=planarWallIndex(rectangles.slice(middle));return node;
}
// Adjacent cells with the same occupied run become one rectangle. These are
// full cell envelopes, never center samples or interpolated stock heights.
function planarWallRectangles(stock,cutoff,bounds){
 const {x0,y0,h,nx,ny,heights}=stock,rectangles=[];let previous=new Map(),cells=0;
 for(let y=0;y<ny;y++){
  const next=new Map();let x=0;
  while(x<nx){if(!(heights[y*nx+x]>cutoff+1e-8)){x++;continue;}const start=x;while(x<nx&&heights[y*nx+x]>cutoff+1e-8){cells++;x++;}const key=start+':'+x,old=previous.get(key),maxY=Math.min(bounds.maxY,y0+(y+1)*h);
   if(old){old.maxY=maxY;next.set(key,old);}else{const box={minX:Math.max(bounds.minX,x0+start*h),maxX:Math.min(bounds.maxX,x0+x*h),minY:Math.max(bounds.minY,y0+y*h),maxY};if(box.minX<box.maxX&&box.minY<box.maxY){rectangles.push(box);next.set(key,box);}}
  }
  previous=next;
 }
 return {rectangles,cells};
}
function planarWallOracle(rectangles,batch){
 let checks=0;
 const budget=(count=1)=>{if((checks+=count)>250000000)throw Error('A verificação das paredes atingiu o limite de cálculo. O percurso não foi gerado; revise a geometria do bloco e da ferramenta.');};
 const native=createPlanarWallIndex(rectangles,batch,budget);
 if(native)return native;
 const root=planarWallIndex(rectangles);
 return {query(x,y){let best=Infinity,nearest=null;const stack=root?[root]:[];while(stack.length){const node=stack.pop();if(planarWallPointDistance(node,x,y).squared>=best)continue;if(node.rectangles){for(const box of node.rectangles){budget();const value=planarWallPointDistance(box,x,y);if(value.squared<best){best=value.squared;nearest=value.nearest;if(!best)return {distance:0,nearest};}}}else{stack.push(node.left,node.right);}}return {distance:Math.sqrt(best),nearest};},segmentClearance(a,b){let best=Infinity;const bounds={minX:Math.min(a[0],b[0]),maxX:Math.max(a[0],b[0]),minY:Math.min(a[1],b[1]),maxY:Math.max(a[1],b[1])},stack=root?[root]:[];while(stack.length){const node=stack.pop();if(planarWallBoxDistance(node,bounds)>=best)continue;if(node.rectangles){for(const box of node.rectangles){if(planarWallBoxDistance(box,bounds)>=best)continue;budget();best=Math.min(best,planarWallSegmentDistance(box,a,b));if(!best)return 0;}}else stack.push(node.left,node.right);}return Math.sqrt(best);}};
}

// This protects the NON-CUTTING portion of a flat tool. Material within the
// flute's axial span may still be cut by the finishing pass; a short flute is
// not allowed to borrow clearance from a nominal STL wall or an allowance.
export function createPlanarWallClearance(model,p,{previousOperations=[],progress=()=>{}}={}){
 const supplied=key=>p[key]!==undefined&&p[key]!==null&&p[key]!=='';
 for(const [key,label] of Object.entries({shankDiameter:'Diâmetro da haste',holderDiameter:'Diâmetro do porta-ferramenta',holderLength:'Comprimento do porta-ferramenta'}))if(supplied(key)&&(typeof p[key]!=='number'||!Number.isFinite(p[key])||p[key]<=0||p[key]>2000))throw Error(label+': informe um número maior que zero e até 2000 mm, ou deixe em branco.');
 if(supplied('holderDiameter')!==supplied('holderLength'))throw Error('Para conferir o porta-ferramenta no Desbaste 2D, informe seu diâmetro e comprimento, ou deixe ambos em branco.');
 const [mx,my]=stockMargins(p),bounds={minX:-mx,maxX:model.size[0]+mx,minY:-my,maxY:model.size[1]+my},width=bounds.maxX-bounds.minX,height=bounds.maxY-bounds.minY,reach=getToolReach(p),nominalRadius=p.diameter/2+p.allowance;
 const suppliedShank=Number.isFinite(p.shankDiameter)&&p.shankDiameter>0,shankDiameter=suppliedShank?p.shankDiameter:p.diameter;
 const components=[{kind:'shank',radius:shankDiameter/2,start:p.flute}],holder=Number.isFinite(p.holderDiameter)&&p.holderDiameter>0&&Number.isFinite(p.holderLength)&&p.holderLength>0;
 if(holder)components.push({kind:'holder',radius:p.holderDiameter/2,start:reach});
 const metadata={active:false,adjusted:false,source:previousOperations.length?'previous-operations':'initial-stock',sourceOperations:previousOperations.length,sourceOperationIds:previousOperations.map(entry=>entry.id??null),sourceNames:previousOperations.map(entry=>String(entry.name??'')),resolution:null,fluteLength:p.flute,shankDiameter,assumedShankDiameter:!suppliedShank,holderIncluded:holder,blockedCells:0,protectedAreaMm2:0,areaEstimate:true,levels:[],clearanceMm:.003};
 let stock=null;const cache=new Map(),batch={};
 function ensureStock(){
  if(stock)return stock;
  const h=Math.min(p.resolution,p.diameter/8),nx=Math.ceil(width/h),ny=Math.ceil(height/h);
  if(!Number.isFinite(h)||h<=0||!Number.isSafeInteger(nx*ny)||nx*ny>750000)throw Error('A verificação conservadora das paredes excede 750 mil células para este bloco e diâmetro de fresa. O percurso não foi gerado.');
  const layout={x0:bounds.minX,y0:bounds.minY,h,nx,ny};metadata.resolution=h;
  progress({message:'Conferindo estoque acima do corte útil da fresa…'});
  stock=previousOperations.length?createRestStock(model,p,previousOperations,layout,progress):{...layout,heights:new Float64Array(nx*ny).fill(p.top)};return stock;
 }
 function level(z){
  if(cache.has(z))return cache.get(z);
  const possible=components.filter(component=>p.top>z+component.start+1e-8);
  if(!possible.length){cache.set(z,null);return null;}
  const material=ensureStock(),active=[];let occupied=0;
  for(const component of possible){const data=planarWallRectangles(material,z+component.start,bounds);if(!data.rectangles.length)continue;occupied=Math.max(occupied,data.cells);active.push({...component,oracle:planarWallOracle(data.rectangles,batch)});}
  if(!active.length){cache.set(z,null);return null;}
  metadata.active=true;metadata.levels.push({z,stockCells:occupied,components:active.map(component=>component.kind)});
  // Existing contour certificates compare every move to nominalRadius. Shift
  // the distance (and its nearest point) so that the same certificate instead
  // enforces each real body's radius against the conservative stock envelope.
  const guard={query(x,y){let best={distance:Infinity,nearest:null};for(const component of active){const hit=component.oracle.query(x,y),distance=hit.distance+nominalRadius-component.radius;if(distance<best.distance){let nearest=hit.nearest;if(nearest&&hit.distance>1e-12)nearest=[x-(x-nearest[0])*distance/hit.distance,y-(y-nearest[1])*distance/hit.distance];best={distance,nearest};}}return best;},segmentClearance(a,b){return Math.min(...active.map(component=>component.oracle.segmentClearance(a,b)+nominalRadius-component.radius));},allowsMask(x,y){return active.every(component=>component.oracle.query(x,y).distance>Math.max(0,component.radius-nominalRadius)+1e-9);},recordExcluded(area){metadata.adjusted=true;metadata.blockedCells++;metadata.protectedAreaMm2+=area;},markAdjusted(){metadata.adjusted=true;}};
  cache.set(z,guard);return guard;
 }
 return {level,summary(){return {...metadata,levels:metadata.levels.map(item=>({...item,components:item.components.slice()})),sourceOperationIds:metadata.sourceOperationIds.slice(),sourceNames:metadata.sourceNames.slice()};},stock(){if(!stock||!previousOperations.length)return undefined;const {x0,y0,h,nx,ny,heights}=stock;return {x0,y0,h,nx,ny,heights};},wrap(boundary,z){const guard=level(z);if(!guard)return boundary;return {query(x,y){const original=boundary.query(x,y),wall=guard.query(x,y);if(original.distance>=nominalRadius+.003&&wall.distance<nominalRadius+.003)guard.markAdjusted();return original.distance<=wall.distance?original:wall;},segmentClearance(a,b){const original=boundary.segmentClearance(a,b),wall=guard.segmentClearance(a,b);if(original>=nominalRadius+.003&&wall<nominalRadius+.003)guard.markAdjusted();return Math.min(original,wall);}};}};
}
