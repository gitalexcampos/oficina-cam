import {cadRegionTriangles} from '../2d/area.js';
import {createSelectionGeometry} from '../../geometry/selection-geometry.js';
import {stepAdaptiveFacesForModel,stepPocketFloorAt,stepPocketFloorsForModel} from '../../importers/step-profiles.js';

// The original STEP arcs are sampled to the chord tolerance in step-profiles.js.
const stepChordTolerance=.001;
const maxBoundaryQueries=1000000;
const maxDepthTriangles=160000;
const footprints=new WeakMap();
const silhouetteError='Não foi possível confirmar a silhueta pelo STEP original. Selecione um fundo de bolsão ou altere a orientação da peça.';
const depthError='Não foi possível confirmar a projeção do STEP original nesta altura. Selecione um fundo de bolsão ou altere a faixa de alturas.';
// Neighboring caps can sample the same CAD edge in opposite directions.
// Remove floating-point differences before combining their projected areas.
const snapXY=value=>Math.round(value*1e7)/1e7;

function boundaryWithin(segments,geometry,tolerance){
 let queried=0;
 const distance=([x,y])=>{
  if(++queried>maxBoundaryQueries)throw Error(silhouetteError);
  return Math.abs(geometry.query(x,y).distance);
 };
 for(const [a,b] of segments){
  const pending=[[a,b,distance(a),distance(b)]];
  while(pending.length){
   const [start,end,dStart,dEnd]=pending.pop();
   if(dStart>tolerance||dEnd>tolerance)return false;
   // The nearest-boundary distance is 1-Lipschitz, so the two endpoint bounds
   // cover this entire interval once their cones intersect below the tolerance.
   const length=Math.hypot(end[0]-start[0],end[1]-start[1]);
   if((dStart+dEnd+length)/2<=tolerance)continue;
   const mid=[(start[0]+end[0])/2,(start[1]+end[1])/2],dMid=distance(mid);
   pending.push([mid,end,dMid,dEnd],[start,mid,dStart,dMid]);
  }
 }
 return true;
}

export function trianglesAbove(triangles,z){
 const clipped=[];
 for(const triangle of triangles){
  const polygon=[];
  for(let i=0;i<9;i+=3){
   const j=(i+3)%9,a=triangle[i+2],b=triangle[j+2];
   if(a>z)polygon.push([snapXY(triangle[i]),snapXY(triangle[i+1]),0]);
   if((a>z)!==(b>z)){
    const t=(z-a)/(b-a);
    polygon.push([snapXY(triangle[i]+t*(triangle[j]-triangle[i])),snapXY(triangle[i+1]+t*(triangle[j+1]-triangle[i+1])),0]);
   }
  }
  for(let i=2;i<polygon.length;i++){
   const [a,b,c]=[polygon[0],polygon[i-1],polygon[i]];
   if((b[0]-a[0])*(c[1]-a[1])!==(b[1]-a[1])*(c[0]-a[0]))clipped.push([...a,...b,...c]);
  }
 }
 return clipped;
}

const projectedLoops=outline=>outline.map(loop=>loop.map(point=>point.slice(0,2).map(snapXY)));

function planarTrianglesAbove(outline,z){
 const triangles=cadRegionTriangles([{loops:projectedLoops(outline)}]);
 const [a]=outline[0];
 const farthest=(compare)=>outline[0].reduce((best,point)=>compare(point)>compare(best)?point:best,a);
 const [x,y,h]=farthest(point=>Math.hypot(point[0]-a[0],point[1]-a[1]));
 const u=x-a[0],v=y-a[1],w=h-a[2],cross=([x,y])=>u*(y-a[1])-v*(x-a[0]);
 const b=farthest(point=>Math.abs(cross(point))),det=cross(b);
 if(!det)throw Error(depthError);
 const i=((b[1]-a[1])*w-v*(b[2]-a[2]))/det,j=(u*(b[2]-a[2])-(b[0]-a[0])*w)/det;
 for(const triangle of triangles)for(let k=0;k<9;k+=3)triangle[k+2]=a[2]+i*(triangle[k]-a[0])+j*(triangle[k+1]-a[1]);
 return trianglesAbove(triangles,z);
}

function curvedLoopsAbove(face,z){
 const {center,radius}=face.contact;
 const dz=z-center[2];
 if(face.kind==='upper-torus'){
  const {major,minor}=face.contact;
  if(dz>=minor)return [];
  if(dz<=0)return projectedLoops(face.outline);
  return [sampleCircle(center,major+Math.sqrt((minor-dz)*(minor+dz)))];
 }
 if(dz>=radius)return [];
 if(face.kind==='horizontal-cylinder'){
  if(dz<=0)return projectedLoops(face.outline);
  const {axis,cross,band}=face.contact,halfWidth=Math.sqrt((radius-dz)*(radius+dz));
  const point=(u,v)=>[center[0]+u*axis[0]+v*cross[0],center[1]+u*axis[1]+v*cross[1]];
  return [[point(band[0],-halfWidth),point(band[1],-halfWidth),point(band[1],halfWidth),point(band[0],halfWidth)]];
 }
 if(z<=face.outline[0][0][2])return projectedLoops(face.outline);
 return [sampleCircle(center,Math.sqrt((radius-dz)*(radius+dz)))];
}

function sampleCircle(center,r){
 const samples=Math.max(12,Math.ceil(Math.PI/Math.acos(1-Math.min(1,stepChordTolerance/r))));
 return Array.from({length:samples},(_,i)=>{
  const angle=2*Math.PI*i/samples;
  return [center[0]+r*Math.cos(angle),center[1]+r*Math.sin(angle)];
 });
}

function cadTriangles(faces,z){
 if(z===undefined)return cadRegionTriangles(faces.map(face=>({loops:projectedLoops(face.outline)})));
 const triangles=[];
 for(const face of faces){
  const projected=face.kind==='plane'?planarTrianglesAbove(face.outline,z):cadRegionTriangles([{loops:curvedLoopsAbove(face,z)}]);
  if(triangles.length+projected.length>maxDepthTriangles)throw Error(depthError);
  for(const triangle of projected)triangles.push(triangle);
 }
 return triangles;
}

export function adaptive2DSTEPFootprint(source,original,oriented,cutoff){
 const message=cutoff===undefined?silhouetteError:depthError;
 if(!source?.step||cutoff!==undefined&&!Number.isFinite(cutoff))throw Error(message);
 const key=cutoff===undefined?'whole':'atDepth';
 let cache=footprints.get(oriented);
 if(cache?.source!==source.step){cache={source:source.step};footprints.set(oriented,cache);}
 const cached=cache[key];
 if(cached&&cached.cutoff===cutoff){
  if(cached.error)throw cached.error;
  return cached.footprint;
 }
 try{
  const deflection=source.step.toleranceMM;
  if(!Number.isFinite(deflection)||deflection<=0)throw Error(message);
  const tolerance=deflection+stepChordTolerance+1e-6;
  const faces=stepAdaptiveFacesForModel(source,original,oriented).filter(face=>face.outline);
  const plane=cutoff===undefined?undefined:cutoff+1e-8;
  const triangles=cadTriangles(faces,plane),display=trianglesAbove(oriented.triangles,plane??-Infinity);
  let boundarySegments=[];
  if(triangles.length&&display.length){
   const cad=createSelectionGeometry({triangles},{areaMode:'silhouette'});
   const mesh=createSelectionGeometry({triangles:display},{areaMode:'silhouette'});
   if(!boundaryWithin(cad.boundarySegments,mesh,tolerance)||!boundaryWithin(mesh.boundarySegments,cad,tolerance))throw Error(message);
   boundarySegments=cad.boundarySegments;
  }else if(plane===undefined||triangles.length||display.length)throw Error(message);
  const footprint={triangles,boundarySegments};
  cache[key]={cutoff,footprint};
  return footprint;
 }catch(cause){
  const error=cause.message===message?cause:Error(message,{cause});
  cache[key]={cutoff,error};
  throw error;
 }
}

export function adaptive2DSTEPFloor(source,original,oriented,selection){
 const message='O fundo do bolsão CAD não corresponde ao STEP original. Selecione novamente uma face válida.';
 if(!source?.step||!selection?.matchKey||!Number.isFinite(selection.planeZ)||!Array.isArray(selection.seed)||selection.seed.length!==2||!selection.seed.every(Number.isFinite))throw Error(message);
 const floors=stepPocketFloorsForModel(source,original,oriented).filter(floor=>floor.matchKey===selection.matchKey);
 const floor=floors.length===1?stepPocketFloorAt(floors,oriented,selection.seed):null;
 if(!floor||Math.abs(floor.planeZ-selection.planeZ)>1e-5)throw Error(message);
 return floor;
}
