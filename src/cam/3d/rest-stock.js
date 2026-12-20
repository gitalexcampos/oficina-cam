import {hasSpecialDrillProfile} from '../../tools/drill-profile.js';
import {stockMargins,stockBottom} from '../../geometry/stock.js';
import {cutterProfile,isSpecialMill,validateSpecialMill} from '../../tools/cutter.js';
import {simulationMotionSegments} from '../../simulation/simulation.js';
import {resolveOrigin} from '../engine.js';
import {createRestKernel} from './rest-kernel.js';
import {formSequenceError} from './form-program.js';

function restEqual(a,b){return Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((value,i)=>Array.isArray(value)?restEqual(value,b[i]):Number.isFinite(value)&&Number.isFinite(b[i])&&Math.abs(value-b[i])<1e-8);}

// The scalar height is an UPPER bound over the entire cell, not a sample of
// its center. Lower it only through a real cutter position covering the whole
// square, with its complete profile and usable cutting length. Arcs use disks
// at points on the actual circle; their tessellation chords are never cut.
export function createRestStock(model,p,previousOperations,grid,progress=()=>{}){
 if(!Array.isArray(previousOperations)||!previousOperations.length)throw Error('Usinagem de resíduos exige pelo menos uma operação anterior calculada.');
 const {x0,y0,h,nx,ny}=grid;
 if(![x0,y0,h].every(Number.isFinite)||h<=0||!Number.isSafeInteger(nx)||!Number.isSafeInteger(ny)||nx<1||ny<1||!Number.isSafeInteger(nx*ny))throw Error('Grade do estoque restante inválida.');
 const origin=resolveOrigin(model.size,p),[mx,my]=stockMargins(p),bottom=stockBottom(model.size,p),stock={minX:-mx,maxX:model.size[0]+mx,minY:-my,maxY:model.size[1]+my};
 // A single stock spans all predecessors. Fall back for the whole replay
 // if any cutter has a profile that the native kernel cannot represent.
 const special=previousOperations.some(entry=>entry?.result?.p?.tool==='tap'||hasSpecialDrillProfile(entry?.result?.p)||entry?.result?.formProgram||isSpecialMill(entry?.result?.p));
 const kernel=special?null:createRestKernel(grid,stock,bottom,p.top),heights=kernel?null:new Float64Array(nx*ny).fill(p.top),diagonal=h*Math.SQRT2/2,guard=.004;
 const stats={sourceOperations:previousOperations.length,segments:0,cutSegments:0,arcSamples:0,testedCells:0,loweredCells:0,removedVolume:0},sources=[];
 const restCutter=result=>{
  const tool=result?.p,previousOrigin=result?.origin;
  if(!result||!tool||!Array.isArray(result.paths)||!result.paths.length||!result.paths.some(row=>Array.isArray(row)&&row.length>1))throw Error('Calcule todas as operações anteriores antes da usinagem de resíduos.');
  if(!restEqual(result.modelSize,model.size)||!restEqual(result.orientation??[0,0,0],model.orientation??[0,0,0])||!restEqual(previousOrigin?.position,origin.position)||!restEqual(previousOrigin?.axes,origin.axes)||!restEqual(stockMargins(tool),[mx,my])||!Number.isFinite(tool.top)||Math.abs(tool.top-p.top)>1e-8||!Number.isFinite(tool.bottomMargin??0)||Math.abs((tool.bottomMargin??0)-(p.bottomMargin??0))>1e-8)throw Error('Operação anterior incompatível com o modelo, a origem ou o bloco atual. Recalcule as operações anteriores.');
  if((!isSpecialMill(tool)&&!(tool.tool==='tap'&&tool.operation==='tap')&&!['flat','ball','tapered-ball','drill','vbit'].includes(tool.tool))||![tool.diameter,tool.flute].every(value=>Number.isFinite(value)&&value>0))throw Error('Ferramenta da operação anterior inválida para reconstruir o estoque.');
  if(isSpecialMill(tool))validateSpecialMill(tool);
  const profile=cutterProfile(tool),radius=profile.radius;if(!Number.isFinite(radius)||radius<=0)throw Error('Perfil da ferramenta anterior inválido para reconstruir o estoque.');
  return {tool,profile,radius};
 };
 for(const [operationIndex,entry] of previousOperations.entries()){
  const result=entry?.result;
  // One operation in the tree, two distinct cutters in the motion stream.
  // Keep the original source ID for subsequent rest and wall dependencies.
  const compound=result?.formProgram;
  if(!compound&&result?.operations?.some(e=>e.result?.formStage))throw formSequenceError();
  if(compound&&(!Array.isArray(result.operations)||result.operations.length!==2||
     result.operations[0]?.result?.formStage!=='rough'||result.operations[1]?.result?.formStage!=='finish'))throw formSequenceError();
  const cutters=compound?result.operations.map(e=>restCutter(e.result)):[restCutter(result)];
  kernel?.tool(cutters[0].tool,cutters[0].profile);
  const source={id:entry.id??null,name:String(entry.name??'Operação '+(operationIndex+1))};sources.push(source);
  progress({message:'Reconstruindo estoque: '+source.name+' · operação '+(operationIndex+1)+'/'+previousOperations.length+'…'});
  const lower=({tool,profile,radius},a,b,verticalSweep=false)=>{
   const minX=Math.max(stock.minX,Math.min(a[0],b[0])-radius),maxX=Math.min(stock.maxX,Math.max(a[0],b[0])+radius),minY=Math.max(stock.minY,Math.min(a[1],b[1])-radius),maxY=Math.min(stock.maxY,Math.max(a[1],b[1])+radius);
   if(minX>=maxX||minY>=maxY)return;
   const dx=b[0]-a[0],dy=b[1]-a[1],q=dx*dx+dy*dy;
   for(let j=Math.max(0,Math.floor((minY-y0)/h));j<=Math.min(ny-1,Math.floor((maxY-y0)/h));j++)for(let i=Math.max(0,Math.floor((minX-x0)/h));i<=Math.min(nx-1,Math.floor((maxX-x0)/h));i++){
    stats.testedCells++;const x=x0+(i+.5)*h,y=y0+(j+.5)*h,t=q?Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/q)):0,distance=Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy)+diagonal+guard;
    if(distance>radius)continue;
    const k=j*nx+i,z=verticalSweep?Math.min(a[2],b[2]):a[2]+(b[2]-a[2])*t;
    const cutLow=profile.lateral?profile.cutLow:0,upper=(verticalSweep?Math.max(a[2],b[2]):z)+cutLow+tool.flute-guard;
    // A side-entry form cutter can leave a roof over a wider lobe. Lower
    // this column only through the uninterrupted exposed cutting interval.
    let offset;
    if(profile.lateral){
     if(verticalSweep||a[2]!==b[2])continue;
     const surface=heights[k]-z-cutLow;
     const open=profile.axialIntervalsAtRadius(distance).find(([lo,hi])=>lo<surface&&hi>=surface+guard);
     if(!open)continue;
     offset=open[0];
    }else offset=profile.offset(distance);
    const floor=Math.max(bottom,z+cutLow+offset+1e-9);
    // A deep horizontal cut with a short flute does not prove the column
    // above it has vanished. A real vertical feed can traverse that column.
    if(!Number.isFinite(floor)||offset>tool.flute||heights[k]>upper+1e-9||floor>=heights[k])continue;
    // A barrel narrows above its widest ring. At the highest available
    // tip position the farthest corner must still be exposed all the way
    // up to the current surface, otherwise retain the roof in this cell.
    if(profile.barrel){
     const depth=heights[k]-(upper-tool.flute);
     if(depth>profile.peakHeight&&profile.radiusAtHeight(depth)<distance)continue;
    }
    const width=Math.max(0,Math.min(x0+(i+1)*h,stock.maxX)-Math.max(x0+i*h,stock.minX)),height=Math.max(0,Math.min(y0+(j+1)*h,stock.maxY)-Math.max(y0+j*h,stock.minY));
    stats.removedVolume+=(heights[k]-floor)*width*height;heights[k]=floor;stats.loweredCells++;
   }
  };
  const tap=result.p.tool==='tap';
  if(tap&&operationIndex===0&&result.p.blankConfirmed===true&&Number.isFinite(result.p.drillPilotDepth)&&result.p.drillPilotDepth>0){
   // Only the explicitly prepared starting blank can supply an initial
   // pilot. Later stages must retain the actual predecessor stock.
   const pilot={...cutters[0],radius:result.p.pilotDiameter/2};
   for(const {xy:[x,y]} of result.p.drillHoles)
    lower(pilot,[x,y,p.top],[x,y,p.top-result.p.drillPilotDepth],true);
  }
  for(const segment of simulationMotionSegments(result.sourceSetupOrigin?{...result,origin:result.sourceSetupOrigin}:result)){
   stats.segments++;
   if(![segment.a,segment.b].every(point=>Array.isArray(point)&&point.length===3&&point.every(Number.isFinite)))throw Error('Percurso anterior contém coordenadas inválidas. Recalcule essa operação.');
   if(tap||segment.kind==='rapid')continue;stats.cutSegments++;
   if(segment.arc)stats.arcSamples+=2;
   const cutter=cutters[compound?segment.operationIndex:0];
   if(!cutter)throw formSequenceError();
   if(kernel)kernel.sweep(segment.a,segment.b,segment.arc);
   else if(segment.arc){lower(cutter,segment.a,segment.a);lower(cutter,segment.b,segment.b);}
   else lower(cutter,segment.a,segment.b,Math.hypot(segment.b[0]-segment.a[0],segment.b[1]-segment.a[1])<1e-12);
   if(stats.cutSegments%10000===0)progress({message:'Reconstruindo estoque: '+source.name+' · '+stats.cutSegments.toLocaleString('pt-BR')+' movimentos de corte…'});
  }
 }
 return {x0,y0,h,nx,ny,heights:kernel?kernel.finish(stats):heights,stats,sources};
}
