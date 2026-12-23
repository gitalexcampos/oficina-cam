import {validateHoleCenters} from './drilling.js';
import {tapFeed,validateTapGeometry,copyTapProfile} from '../../tools/tap-tool.js';
import {stockBottom} from '../../geometry/stock.js';
import {ncOutputFormat} from '../../postprocessors/post-processors.js';
import {validateTappingMachine,tappingMachineKey,validateMachineProfile} from '../../machines/machine-profile.js';

export function assertTapPost(post){
 if(post!=='linuxcnc')throw Error('Rosqueamento com macho exige o pós LinuxCNC com G33.1.');
}

// All depths are tip positions. The lead is not a breakthrough allowance.
// The pilot is the usable cylinder, excluding a drill's point.
export function validateTap(model,p,context){
 if(p.operation!=='tap'||p.tool!=='tap'||(p.areaMode??'stock')!=='stock'||p.rotaryAngle!==undefined||p.rotaryFinish||p.cylinderTrace||p.threadStarts!==undefined&&p.threadStarts!==1||p.threadSide!==undefined&&p.threadSide!=='internal'||
    p.adaptive2dStrategy||p.adaptiveEngagement||p.restMachining||p.parallelMultiLayer||p.smoothPath)
  throw Error('Use um macho em uma montagem de três eixos.');
 validateTapGeometry(p);
 const feed=tapFeed(p);
 if(Number(p.threadPitch.toFixed(6))!==p.threadPitch)throw Error('O passo do macho deve ser representável com até seis casas decimais.');
 if(!Number.isFinite(p.feed)||!Number.isFinite(p.plunge)||Math.abs(feed-p.feed)>1e-8||Math.abs(feed-p.plunge)>1e-8)
  throw Error('O avanço do macho deve ser igual à rotação multiplicada pelo passo.');
 if(![p.top,p.bottomMargin??0,...context.bounds].every(Number.isFinite)||p.top<0||(p.bottomMargin??0)<0||
    context.bounds[0]>0||context.bounds[1]>0||!Number.isFinite(p.safe)||p.safe>1000000||!(p.safe>p.top))
  throw Error('Z seguro deve ficar acima do topo do bloco e do limite superior de usinagem.');
 if(p.blankConfirmed!==true)throw Error('Confirme o pré-furo em todos os centros antes de calcular.');
 if(!Number.isFinite(p.drillRetract)||p.drillRetract<.001||context.limits.assumesClearedAbove)
  throw Error('Informe a altura de partida do macho acima da abertura.');
 validateHoleCenters(model,p,context,p.diameter/2);
 const {origin,limits}=context,oz=origin.position[2];
 const entry=oz+Math.ceil((limits.top+p.drillRetract-oz)*1000-1e-8)/1000;
 const depth=p.top-limits.bottom;
 if(!(depth>p.tapLeadLength+1e-8))throw Error('A profundidade de inversão deve ultrapassar a entrada do macho.');
 return {entry,depth,feed};
}

export function generateTapping(model,p,context,machine,post){
 if(post!==undefined)assertTapPost(post);
 const capability=validateTappingMachine(machine,p);
 const profile=validateMachineProfile(machine);
 const {entry,depth,feed}=validateTap(model,p,context);
 const {origin,limits}=context,oz=origin.position[2];
 // LinuxCNC reverses AT the requested Z. Both reversals can overshoot.
 // Reserve the measured bound, rounded outward, without commanding it.
 const extra=Math.ceil(capability.overrun*1000-1e-8)/1000;
 const upper=entry+extra,lower=limits.bottom-extra;
 if(!(upper<=oz+Math.round((p.safe-oz)*1000)/1000+1e-9))
  throw Error('O Z seguro precisa cobrir a partida do macho e o sobrecurso de retorno.');
 const acceleration=Math.min(profile.acceleration,profile.axes?.z?.acceleration??Infinity);
 if(entry-p.top<(feed/60)**2/(2*acceleration)+.001-1e-9)
  throw Error('Aumente a altura de partida para acelerar o eixo Z antes do contato.');
 if(depth+extra>Math.min(p.flute,p.reach)+1e-9)
  throw Error('A inversão com sobrecurso ultrapassa o comprimento útil do macho.');
 if(!Number.isFinite(p.drillPilotDepth)||p.drillPilotDepth<depth+extra+.001-1e-9||p.top-p.drillPilotDepth<stockBottom(model.size,p)-1e-9)
  throw Error('O pré-furo deve cobrir a inversão e o sobrecurso com folga, sem ultrapassar a base do bloco.');
 if(!origin.position.every(Number.isFinite)||!Number.isFinite(lower)||!Number.isFinite(upper))
  throw Error('Percurso de rosqueamento com macho alterado. Recalcule a operação.');
 const paths=p.drillHoles.map(({xy})=>[[...xy,entry],[...xy,limits.bottom],[...xy,entry]]);
 const tapping={machine:profile,key:tappingMachineKey(profile),...copyTapProfile(p),rpm:p.rpm,diameter:p.diameter,
  flute:p.flute,reach:p.reach,shankDiameter:p.shankDiameter,holderDiameter:p.holderDiameter??null,holderLength:p.holderLength??null,
  pilotDepth:p.drillPilotDepth,entry,lower,upper,fullDepth:depth-p.tapLeadLength};
 return {p:{...p,feed,plunge:feed,allowance:0},origin,limits,modelSize:model.size,paths,pathEntryHeights:paths.map(()=>entry),tapping};
}

export function tapClearanceEnvelope(result){
 if(!result.tapping)return result;
 const {lower,upper}=result.tapping;
 return {...result,paths:result.paths.map(([start])=>{
  const [x,y]=start;return [start,[x,y,lower],[x,y,upper],start];
 })};
}

// No G1 emulation. On a synchronized spindle LinuxCNC reverses twice
// and returns to the programmed start before any lateral positioning.
export function* tappingBlocks(result,toWork,format=ncOutputFormat()){
 const {paths,p,origin}=result;
 const safe='G0 Z'+format.z(p.safe-origin.position[2]);
 yield format.unit+' G17 G90 G94 G40 G49 G80';
 yield 'G54 G61.1';
 yield safe;
 yield 'S'+p.rpm+(p.threadHand==='left'?' M4':' M3');
 yield 'G4 P3';
 for(const [start,end] of paths){
  const [x,y,z]=toWork(start,origin);
  yield 'G0 X'+format.xyz(x)+' Y'+format.xyz(y);
  yield 'G0 Z'+format.z(z);
  yield 'G33.1 Z'+format.z(toWork(end,origin)[2])+' K'+Number(format.offset(p.threadPitch));
  yield safe;
 }
 yield 'M5';
 yield 'M30';
}
