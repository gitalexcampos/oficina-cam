// @ts-check
import {leadPositions} from '../leads/options.js';
import {pocketContains} from '../../geometry/vector-pockets.js';
import {getToolReach} from '../../tools/cutter.js';

const unsafe='A hélice não pôde ser verificada em todas as camadas. Confira o corte útil, o alcance e as folgas.';
const ambiguous='Marque um único centro obrigatório por cavidade. Confira os pontos fora da seleção ou sobrepostos.';
const blocked='A hélice não cabe no ponto obrigatório. Confira a posição, o diâmetro, o sobremetal e as ilhas.';

// Work XY never enters this assignment. A picked point belongs to one original
// material domain, before the free ends of an open slot expand the boundary.
export function assignAdaptiveCenters(regions,p){
 const ref=p.leads?.entry;
 if(!ref||ref.mode==='auto')return regions;
 const required=ref.mode==='required';
 const groups=regions.map(region=>({...region,helixPick:{required,preferred:ref.mode==='preferred',points:[]}}));
 for(const {x,y} of leadPositions(ref)){
  let owners=groups.filter(group=>group.boundary.query(x,y).distance>0);
  if(!owners.length&&!required)owners=groups.filter(group=>pocketContains(group.outer,[x,y]));
  // On one pocket even an obstructed preference can show the actual alternative.
  const group=groups.length===1?groups[0]:owners.length===1?owners[0]:null;
  if(!group||required&&group.helixPick.points.length)throw Error(ambiguous);
  group.helixPick.points.push([x,y]);
 }
 if(ref.mode!=='helix')for(const group of groups){
  if(!group.helixPick.points.length)group.helixPick=null;
 }
 return groups;
}

export function planPickedHelix(options,solve){
 const {region,p,top,bottom}=options;
 const pick=region.helixPick;
 // Full flute reach keeps all non-cutting parts above the uncut blank.
 // The normal fixture pass still checks the complete mounted assembly.
 const ceiling=options.limits.assumesClearedAbove?Math.max(top,p.allowance??0):top;
 if(getToolReach(p)<=ceiling-bottom+.001||p.flute<ceiling-bottom-1e-9)throw Error(unsafe);
 function candidate(point){
  const job=point?{...region,seed:point}:region;
  const fallback=!point&&pick.preferred;
  const result=solve(job,fallback);
  const {entryCenter:center,entryOrbitDiameter:diameter}=result.adaptive2d;
  const side=result.adaptive2d.entryMode==='stock-edge';
  if(side ? !fallback : !(diameter>0))throw Error(unsafe);
  if(options.checkFixtures&&!options.checkFixtures(result)){
   throw Error('Para verificar a hélice junto aos fixadores, informe o alcance, a haste e o porta-ferramenta.');
  }
  const requested=point??pick.points[0]??null;
  const marker=result.leadMarkers.find(m=>m.role==='entry');
  Object.assign(marker,{requested,actual:side?result.paths[0][0].slice():[...center,top],matched:!requested||!!point,orbit:diameter/2});
  return result;
 }
 for(const point of pick.points){
  try{return candidate(point);}
  catch(error){
   if(pick.required)throw error;
   // A failed candidate has its own stock. Retry only a geometric refusal.
   if(!(error instanceof Error))throw error;
   const fixture='code' in error&&error.code==='FIXTURE_COLLISION';
   if(!fixture&&error.message!==blocked&&error.message!==unsafe&&!options.retryable(error))throw error;
  }
 }
 return candidate(null);
}

export function checkAdaptiveCenter(region,entry,requested){
 if(!region.helixPick?.points.includes(requested.center))return;
 if(!entry||entry.center!==requested.center||entry.radius!==requested.radius)throw Error(blocked);
}

export function checkAdaptiveHelixGeometry(result,top){
 if(!Number.isFinite(top))throw Error(unsafe);
 const {entryCenter:center,entryOrbitDiameter:diameter,layers}=result.adaptive2d;
 const {p}=result;
 if(!Array.isArray(center)||center.length!==2||!center.every(Number.isFinite)||
    !Number.isFinite(diameter)||diameter<=0||!layers.length||!layers.every(Number.isFinite))throw Error(unsafe);
 const count=result.paths.length/layers.length;
 if(!Number.isInteger(count)||count<=0)throw Error(unsafe);
 // A lower level only uses the same certified horizontal sweeps as the
 // layer above. Inspect the actual snapped descent and its landing circle.
 for(const [i,zLevel] of layers.entries()){
  const row=result.paths[i*count];
  if(!result.pathRampEnds[i*count])throw Error(unsafe);
  if(Math.abs(row[0][2]-(i?layers[i-1]:top))>1e-8||Math.abs(row.at(-1)[2]-zLevel)>1e-8)throw Error(unsafe);
  let travel=0;
  for(let k=0;k<row.length;k++){
   const [x,y,z]=row[k];
   if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(z))throw Error(unsafe);
   if(Math.abs(Math.hypot(x-center[0],y-center[1])-diameter/2)>.00071)throw Error(unsafe);
   if(!k)continue;
   const [a,b,h]=row[k-1];
   const d=Math.hypot(x-a,y-b);
   if(!(d>0)||h<z-1e-9||h-z>d*Math.tan((p.adaptive2dRampAngle??4)*Math.PI/180)+1e-8)throw Error(unsafe);
   if(Math.abs(h-layers[i])<1e-9)travel+=d;
  }
  if(travel<diameter*3)throw Error(unsafe);
 }
}
