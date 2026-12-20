import {appendHelix} from '../helix.js';
import {screwSeatSuggestion} from './screw-standards.js';
import {generateHoleMilling,validateHoleMilling} from './hole-milling.js';
import {DRILL_MAX_HOLES} from './drilling.js';
import {chamferTool} from '../../tools/chamfer-tool.js';
import {getToolReach,validateToolReachParameters} from '../../tools/cutter.js';
import {stockBottom} from '../../geometry/stock.js';

const dimensionsError='Confira o diâmetro do pré-furo, o diâmetro do alojamento e a profundidade.';
const angleError='Use uma fresa em V com o mesmo ângulo total do escareamento.';
const coneError='O escareamento e o deslocamento da ponta devem caber na parte cônica da fresa e no pré-furo.';
const pilotError='Confirme o pré-furo e sua profundidade livre até abaixo da ponta da ferramenta.';
const toolError='Use uma fresa de topo reto menor que o pré-furo para o rebaixo ou faceamento localizado.';
const heightsError='O alojamento deve partir do topo do bloco e respeitar os limites de altura e o alcance da ferramenta.';
const budgetError='Percurso de furos muito extenso. Revise passos, alturas e quantidade de furos.';
const guard=.01;
const turn=2*Math.PI;
const valid=(n,min,max=100000)=>Number.isFinite(n)&&n>=min&&n<=max;

// All dimensions refer to a prepared cylindrical pilot at the stock surface.
// A head diameter is not a cutter diameter, and the cone's physical tip may
// enter the pilot below the theoretical end of the taper.
export function screwSeatDimensions(p){
 const pilot=p.pilotDiameter/2,radius=p.seatDiameter/2;
 if(!['countersink','counterbore','spotface'].includes(p.seatType)||
    !valid(p.pilotDiameter,.001)||!valid(p.seatDiameter,.001)||radius-pilot<guard-1e-9)
  throw Error(dimensionsError);
 if(p.seatType!=='countersink'){
  if(!valid(p.seatDepth,.001))throw Error(dimensionsError);
  if(p.tool!=='flat'||!valid(p.diameter,.05,2000)||pilot-p.diameter/2<guard-1e-9)throw Error(toolError);
  return {radius,pilot,depth:p.seatDepth,tipDepth:p.seatDepth,orbit:radius-p.diameter/2};
 }
 if(p.tool!=='vbit'||!valid(p.seatAngle,.1,179.9)||!Number.isFinite(p.vAngle)||
    Math.abs(p.seatAngle-p.vAngle)>1e-8)throw Error(angleError);
 const {slope,tipRadius,height}=chamferTool(p);
 const depth=(radius-pilot)/slope,tipDepth=depth+p.seatTipOffset;
 // At the pilot rim the cone radius is tipRadius + offset * slope. The
 // orbit must put that exact radius on the rim, not the nominal tool OD.
 const orbit=pilot-tipRadius-p.seatTipOffset*slope;
 if(!valid(p.seatTipOffset,0)||!valid(depth,.001-1e-9)||tipDepth>height+1e-9||
    p.seatTipOffset*slope<guard-1e-9||orbit< -1e-9||orbit>1e-9&&orbit<guard)
  throw Error(coneError);
 return {radius,pilot,depth,tipDepth,orbit:orbit<=1e-9?0:orbit,slope,tipRadius};
}

export function validateScrewSeat(model,p,context){
 const {origin,limits,bounds}=context,d=screwSeatDimensions(p);
 // Do not let a stale or edited snapshot silently present a manual cut
 // as one of the reference sizes. The user can explicitly choose custom.
 if(p.seatSize!==undefined&&p.seatSize!=='custom'){
  const standard=screwSeatSuggestion(p.seatType,p.seatSize);
  if(!standard||p.pilotDiameter!==standard.pilotDiameter||p.seatDiameter!==standard.seatDiameter||
     (p.seatType==='countersink'?p.seatAngle!==standard.seatAngle:p.seatDepth!==standard.seatDepth))
   throw Error('Confirme as medidas personalizadas ou selecione novamente o parafuso.');
 }
 if(p.operation!=='screwSeat'||(p.areaMode??'stock')!=='stock'||p.rotaryAngle!==undefined||
    p.cylinderTrace||p.rotaryFinish)throw Error('Seleção de furação inválida.');
 if(p.blankConfirmed!==true||!valid(p.seatPilotDepth,d.tipDepth+guard-1e-9))throw Error(pilotError);
 validateToolReachParameters(p);
 if(!valid(p.flute,.001,2000)||!valid(p.depth,.001,2000)||!valid(p.feed,.001,1e6)||
    !valid(p.plunge,.001,1e6)||!valid(p.rpm,1,1e6)||!valid(p.meshTolerance,.001,10)||
    !['climb','conventional'].includes(p.millDirection))
  throw Error('Confira ferramenta, avanços, tolerância, correção e passadas de acabamento.');
 const oz=origin.position[2],up=z=>oz+Math.ceil((z-oz)*1000-1e-8)/1000;
 const top=up(p.top),bottom=up(p.top-d.tipDepth),start=up(p.top-(d.tipDepth-d.depth));
 // Never infer a previously cleared surface from a lower limit or allow a
 // large assumed pilot depth to authorize cutting below stock.
 if(![limits.top,limits.bottom,oz,p.safe,p.top,model.size[2]].every(Number.isFinite)||
    limits.assumesClearedAbove||limits.spoilboardTop!==undefined||limits.top<top-1e-9||
    p.safe<limits.top+.001-1e-9||bottom<limits.bottom-1e-9||start-bottom<.001-1e-9||
    !valid(p.bottomMargin??0,0)||p.top-d.tipDepth<stockBottom(model.size,p)-1e-9||
    d.tipDepth+((p.shankDiameter>p.diameter)?guard:0)>p.flute+1e-9||
    d.tipDepth+((p.holderDiameter>p.diameter)?guard:0)>getToolReach(p)+1e-9)
  throw Error(heightsError);

 // Divide the quantized stock height into complete passes. Reserve one
 // additional revolution for the full-depth rim after the ramp.
 const step=Math.floor(p.depth*1000+1e-8)/1000;
 const layers=Math.ceil((start-bottom)/step-1e-9);
 if(p.seatType!=='countersink'){
  const bore={...p,operation:'bore',boreMode:'circular',boreDiameter:p.seatDiameter,
   depth:Math.min(step,top-bottom),allowance:0,axialAllowance:0,radialCorrection:0,finishPasses:0};
  const job={...context,limits:{...limits,bottom}};
  validateHoleMilling(model,bore,job);
  return {...d,top,bottom,start,layers,bore,job};
 }

 const holes=p.drillHoles;
 if(!Array.isArray(holes)||!holes.length||holes.length>DRILL_MAX_HOLES)
  throw Error('Selecione de 1 a 1000 centros para furar.');
 if((layers+1)*holes.length>100000)throw Error(budgetError);
 const [x0,y0,x1,y1]=bounds,centers=[];
 for(const h of holes){
  if(!Array.isArray(h?.xy)||h.xy.length!==2||!h.xy.every(Number.isFinite)||
     !['manual','step','dxf'].includes(h.kind)||h.kind!=='manual'&&!valid(h.radius,.001)||
     h.kind==='dxf'&&!model.dxf||h.kind==='step'&&model.dxf)
   throw Error('Centro de usinagem inválido. Selecione o círculo novamente.');
  const [x,y]=h.xy;
  if(x-d.radius<x0-1e-8||x+d.radius>x1+1e-8||y-d.radius<y0-1e-8||y+d.radius>y1+1e-8)
   throw Error('O diâmetro selecionado ultrapassa o bloco.');
  if(centers.some(([a,b])=>Math.hypot(x-a,y-b)<p.seatDiameter+guard))
   throw Error('Há furos sobrepostos ou sem folga entre as peças selecionadas.');
  centers.push(h.xy);
 }
 return {...d,top,bottom,start,layers,centers};
}

function countersinkRows(p,plan,origin){
 const {orbit,radius,start,bottom,layers,centers}=plan;
 const paths=[],pathArcs=[],pathSegmentFeeds=[];
 const feed=Math.min(p.feed,p.plunge);
 const clockwise=p.millDirection==='conventional';
 let count=0;
 for(const center of centers){
  const [x,y]=center;
  // The tip starts over the verified opening. The initial axial feed to
  // 'start' is tangent to the pilot at the stock surface; never rapid down.
  const row=[[x+orbit,y,start]],arcs=[],feeds=[feed];
  if(orbit===0){
   // A matched centered countersink touches only the annulus, not solid
   // stock on axis. It needs no zero-radius arc or lateral compensation.
   for(let i=1;i<=layers;i++){
    row.push([x,y,i===layers?bottom:start-(start-bottom)*i/layers]);
    feeds.push(feed);
   }
  }else{
   const circumference=turn*orbit;
   function pass(zStart,zEnd,turns){
    const pitch=(zStart-zEnd)/turns;
    const length=Math.hypot(circumference,pitch);
    const value=Math.min(p.feed*length/Math.hypot(turn*radius,pitch),pitch?p.plunge*length/pitch:p.feed);
    const corrected=Math.floor(value*1000+1e-9)/1000;
    if(corrected<.001)throw Error('Avanço corrigido abaixo da resolução do programa CNC.');
    appendHelix(row,arcs,{center,radius:orbit,startAngle:0,sweep:turns*turn,clockwise,zStart,zEnd,tolerance:p.meshTolerance,origin});
    while(feeds.length<row.length)feeds.push(corrected);
   }
   pass(start,bottom,layers);
   pass(bottom,bottom,1);
   // At every height the full turn covers the annulus out to the cone.
   // The inward exit stays inside that sweep and the confirmed pilot.
   row.push([x,y,bottom]);feeds.push(feed);
  }
  count+=row.length;
  if(count>1500000)throw Error(budgetError);
  paths.push(row);pathArcs.push(arcs);pathSegmentFeeds.push(feeds);
 }
 return {paths,pathArcs,pathSegmentFeeds};
}

export function generateScrewSeat(model,p,context){
 const plan=validateScrewSeat(model,p,context);
 const result=plan.bore?generateHoleMilling(model,plan.bore,plan.job):countersinkRows(p,plan,context.origin);
 const holes=p.drillHoles.length;
 const screwSeat={holes,type:p.seatType,diameter:p.seatDiameter,depth:plan.depth,
  tipDepth:plan.tipDepth,orbit:plan.orbit,layers:plan.layers,bottom:plan.bottom};
 return {...result,p,origin:context.origin,limits:{...context.limits,bottom:plan.bottom},
  modelSize:model.size,holeMilling:{holes,passes:result.paths.length},screwSeat};
}
