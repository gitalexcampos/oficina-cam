import {prepareDXFDrawing,dxfPaths} from '../importers/dxf.js';
import {vcarveTopology,estimateVCarveWork,VCARVE_EDGE_LIMIT} from '../cam/2d/vector-vcarve.js';
import {preparePhotoInk,prepareDrawingInk} from './vector-preparation.js';
import {photoTrace} from './vector-photo-trace.js';
import {fitVectorContours} from './vector-fit.js';
import {skeletonizeInk} from './raster-centerline.js';
import {rasterInkMask} from './raster-vector.js';
import {simplifyPhotoTones} from './raster-simplify.js';

function prepare(raster,w,h,options){
 const method=options.method;
 if(method==='logo')return prepareDrawingInk(raster,w,h,options);
 if(method==='local'||method==='tones'){
  const prepared=method==='local'?raster:simplifyPhotoTones(raster,options);
  const mask=rasterInkMask(prepared,w,h,{threshold:127,invert:false,minArea:options.minArea});
  return {prepared,mask};
 }
 if(method==='layers'){
  const shades=new Uint8Array(raster.tones.length).fill(255);
  for(const cut of [-42,13,72]){
   const {mask}=preparePhotoInk(raster,w,h,{...options,cut});
   for(let i=0;i<shades.length;i++)if(mask.field[i]>=mask.level)shades[i]-=85;
  }
  return {layers:shades};
 }
 return preparePhotoInk(raster,w,h,options);
}

function describe(result){
 const {parsed,topology,warning,rawCount}=result;
 const drawing=result.drawing??prepareDXFDrawing(parsed,{name:'bitmap',thickness:1,unit:'mm'});
 const paths=dxfPaths(drawing);
 const edges=paths.reduce((sum,p)=>sum+p.chains[0].length-1,0);
 const {pruned,isolated,junctions,reverted}=parsed;
 return {drawing,topology,warning,edges,rawCount,paths:paths.length,pruned,isolated,junctions,reverted,
  length:result.length,discarded:result.discarded};
}

// The image dialog has no operation yet. Estimate all filled regions at the
// inspection depth. A positive result is never a substitute for generate().
export function vectorFeasibility(item,inspection){
 if(!item?.topology?.verified||item.edges>VCARVE_EDGE_LIMIT)return {fits:false};
 const rings=vcarveTopology(item.drawing);
 const ids=rings.filter(r=>!r.invalid&&r.level%2===0).map(r=>r.id);
 if(!ids.length||!inspection?.tool)return {fits:false};
 return estimateVCarveWork(item.drawing,{...inspection.tool,meshTolerance:inspection.tolerance,dxfProfileIds:ids},inspection.depth);
}

// One mask per job session, with independent outline and centreline caches.
// Preview-only switches never change the source geometry.
export function vectorProcessor(){
 let last,prepared,cache;
 return function process({raster,source,width,height,options,output,view,quality,tolerance,spur,adjusted,compare,inspection}){
  const key=JSON.stringify([source,width,height,options]);
  if(key!==last){
   const trace=output==='trace';
   prepared=trace?{trace:photoTrace(raster,width,height,options)}:prepare(raster,width,height,options);
   cache=new Map();last=key;
  }
  if(prepared.layers)return {layers:prepared.layers};
  const {mask,spots,holes,threshold,lowContrast}=prepared;
  function get(kind,original=false){
   const geometry=kind==='edges'?[original?'original':quality,tolerance]:kind==='center'?[spur,!original&&adjusted]:[];
   const id=JSON.stringify([kind,...geometry]);
   if(cache.has(id))return cache.get(id);
   let value;
   try{
    const shape=kind==='edges'?fitVectorContours(mask,...geometry):
     kind==='center'?{parsed:skeletonizeInk(mask,spur,{adjusted:geometry[1]})}:prepared.trace;
    value=describe(shape);
   }catch(e){value={error:e.message};}
   if(cache.size>=4)cache.delete(cache.keys().next().value);
   cache.set(id,value);
   return value;
  }
  const target=get(output);
  let visible;
  switch(view??output){
   case 'both':visible={edges:get('edges'),center:get('center')};break;
   case 'center':visible={center:get('center')};break;
   case 'edges':visible={edges:get('edges')};break;
   case 'trace':visible={trace:get('trace')};break;
   default:throw Error('Confira o perfil, o corte e a limpeza da foto.');
  }
  const original=compare?get(output,true):undefined;
  const cost=inspection?vectorFeasibility(target,inspection):undefined;
  return {target,visible,original,cost,mask,spots,holes,threshold,lowContrast,shades:prepared.prepared?.shades};
 };
}
