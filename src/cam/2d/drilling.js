import {drillPointLength,validateDrillGeometry,drillCuttingProfile} from '../../tools/drill-profile.js';
import {stockBottom} from '../../geometry/stock.js';
export {drillPointLength,validateDrillGeometry};

export const DRILL_MAX_HOLES=1000;
export const flatDrillChoiceError='Para furar com fresa plana, escolha a ferramenta nesta operação ou reaplique a fresa da biblioteca.';
export function isFlatDrill(p){return p?.operation==='drill'&&p.tool==='flat';}
// Project data can describe a flat plunge but never authorizes it. Keep the
// actual cutter identity so a program can reuse the contour's physical tool.
export function validateFlatDrillIntent(p,draft=false){
 if(!isFlatDrill(p)||!['simple','peck'].includes(p.drillCycle)||p.rotaryAngle!==undefined||p.rotaryFinish||p.cylinderTrace||p.assemblyIds!==undefined||
    p.drillKind!==undefined&&p.drillKind!=='twist'||p.drillAngle!==undefined&&p.drillAngle!==180||
    p.drillTipDiameter!=null||p.drillPilotLength!=null||p.drillPilotAngle!=null||p.formProfile!=null||
    p.cornerRadius>0||p.barrelRadius>0||p.vAngle>0||p.dovetailAngle>0||p.leadAngle>0)
  throw Error('Use uma fresa reta de ponta plana em furação simples ou por etapas, em uma única peça XYZ.');
 if(draft)return;
 // A missing bottom must never turn an unfinished plunge into a through cut.
 if(!['stock-top','model-top','model-bottom','custom'].includes(p.limitBottomRef)||
    (p.limitBottomRef==='custom'||p.limitBottomOffset!==undefined)&&!Number.isFinite(p.limitBottomOffset))
  throw Error('Referências e deslocamentos dos limites de usinagem inválidos.');
 if(!Number.isFinite(p.plunge)||p.plunge<.001||p.plunge>1000000||p.plunge!==p.feed)
  throw Error('Informe o avanço axial da fresa para a furação.');
 if(!Number.isFinite(p.diameter)||p.diameter<.001||p.diameter>2000||!Number.isFinite(p.flute)||p.flute<.001||p.flute>2000)
  throw Error('Confira o diâmetro e o corte útil da fresa.');
 if(p.flutes!==undefined&&(!Number.isInteger(p.flutes)||p.flutes<1||p.flutes>12))
  throw Error('Número de cortes da ferramenta: informe um inteiro de 1 a 12.');
 for(const key of ['shankDiameter','holderDiameter','holderLength'])if(p[key]!=null&&(!Number.isFinite(p[key])||p[key]<=0||p[key]>2000))
  throw Error('Geometria da montagem: '+key+' deve ser maior que zero e até 2000 mm, ou ficar em branco.');
 if(Array.isArray(p.drillHoles))for(const hole of p.drillHoles){
  if(hole?.kind==='manual'&&hole.radius===undefined)continue;
  if(!Number.isFinite(hole?.radius)||hole.radius<=0||Math.abs(hole.radius-p.diameter/2)>1e-5)
   throw Error('O diâmetro do furo deve ser igual ao da fresa reta.');
 }
}
export const DRILL_CYCLES=['simple','peck','chipBreak','dwell','center','countersink','ream'];
export function drillKindForCycle(cycle){
 return cycle==='ream'?'reamer':['center','countersink'].includes(cycle)?cycle:'twist';
}
export function needsDrillPilot(p){
 return p.operation==='drill'&&['countersink','ream'].includes(p.drillCycle);
}

export function drillPauseMilliseconds(seconds){
 const ms=Number.isFinite(seconds)?Math.round(seconds*1000):NaN;
 if(!Number.isInteger(ms)||ms<1||ms>60000||Math.abs(seconds*1000-ms)>1e-8)
  throw Error('Pausa no fundo inválida. Informe de 0,001 a 60 segundos, em milésimos de segundo.');
 return ms;
}

function checkDrillCycle(p,step,pointLength,materialDepth){
 const cycle=p.drillCycle;
 if(!DRILL_CYCLES.includes(cycle))throw Error('Ciclo de furação inválido.');
 if((p.drillKind??'twist')!==drillKindForCycle(cycle))throw Error('Escolha uma ferramenta compatível com o ciclo de furação.');
 if(cycle==='dwell'){
  drillPauseMilliseconds(p.drillDwell);
  if(p.drillDwellUnit!=null&&!['seconds','milliseconds'].includes(p.drillDwellUnit))
   throw Error('Confirme se o Mach3 usa segundos ou milissegundos para G4.');
 }
 if(cycle==='chipBreak'){
  const lift=Math.round(p.drillChipLift*1000);
  if(!Number.isFinite(p.drillChipLift)||Math.abs(lift-p.drillChipLift*1000)>1e-8||lift<1||lift>=step)
   throw Error('A retração curta deve ser menor que o passo e ter pelo menos 0,001 mm, em milésimos.');
  return lift;
 }
 if(cycle==='center'||needsDrillPilot(p)){
  if(p.drillAngle>=180||!(materialDepth>0))throw Error('Confira o ângulo da ferramenta e a profundidade dentro do bloco.');
  if(cycle!=='ream'&&materialDepth>pointLength+1e-8)throw Error('A profundidade de entrada ultrapassa o cone de corte da ferramenta.');
  if(needsDrillPilot(p)){
   if(p.blankConfirmed!==true)throw Error('Confirme o pré-furo em todos os centros antes de calcular.');
   if(!Number.isFinite(p.pilotDiameter)||!Number.isFinite(p.drillTipDiameter)||p.pilotDiameter<=p.drillTipDiameter||p.pilotDiameter>=p.diameter)
    throw Error('O diâmetro do pré-furo deve ficar entre o da ponta e o da ferramenta.');
   if(!Number.isFinite(p.drillPilotDepth)||p.drillPilotDepth<materialDepth+.001-1e-8)
    throw Error('O pré-furo deve ser mais profundo que o destino da ponta.');
   if(cycle==='ream'&&materialDepth<=pointLength+1e-8)
    throw Error('A entrada do alargador ainda não atingiu o diâmetro de corte.');
   if(cycle==='countersink'&&2*drillCuttingProfile(p).radiusAtHeight(materialDepth)<=p.pilotDiameter+1e-8)
    throw Error('O escareador ainda não toca a borda do pré-furo.');
  }
 }
 return 0;
}

export function validateDrilling(model,p,{origin,limits,bounds}){
 const flat=isFlatDrill(p);
 if(flat){
  validateFlatDrillIntent(p);
  if(model.assemblyParts!==undefined||model.assemblyIssues!==undefined||!bounds.every(Number.isFinite))
   throw Error('Use uma fresa reta de ponta plana em furação simples ou por etapas, em uma única peça XYZ.');
 }else if(p.tool!=='drill')throw Error('Escolha uma ferramenta compatível com o ciclo de furação.');
 if((p.areaMode??'stock')!=='stock')throw Error('Seleção de furação inválida.');
 if(![p.diameter,p.flute,p.feed,p.rpm,p.safe,p.resolution].every(value=>Number.isFinite(value)&&value>0&&value<=1000000)||p.diameter>2000||p.flute>2000||p.rpm<1)throw Error('Informe diâmetro, corte útil, avanço e RPM válidos para a broca.');
 const pointLength=flat?0:validateDrillGeometry(p);
 if(!Number.isFinite(p.drillRetract)||p.drillRetract<.001)throw Error('Informe uma retração acima do furo de pelo menos 0,001 mm.');
 const oz=origin.position[2],height=z=>Math.round((z-oz)*1000),top=height(limits.top),bottom=height(limits.bottom),depth=top-bottom;
 if(limits.assumesClearedAbove)throw Error('O topo do furo deve ficar no topo do bloco ou acima dele.');
 if(depth/1000>p.flute+1e-9)throw Error(flat?'A profundidade do furo excede o corte útil ou o comprimento livre.':'A profundidade da ponta excede o comprimento útil da broca.');
 const retract=Math.ceil((limits.top+p.drillRetract-oz)*1000-1e-8);
 if(retract<=top||oz+retract/1000<=p.top||height(p.safe)<retract||flat&&p.safe<oz+retract/1000-1e-9)throw Error('O Z seguro deve alcançar a retração, acima da abertura do furo e do bloco.');
 const step=['peck','chipBreak'].includes(p.drillCycle)?Math.floor(p.drillPeck*1000+1e-8):depth;
 if(!Number.isSafeInteger(step)||step<1)throw Error('Informe um passo de furação positivo de pelo menos 0,001 mm.');
 const materialDepth=p.top-(oz+bottom/1000);
 if(flat){
  if(!Number.isSafeInteger(depth)||depth<1||materialDepth<.001-1e-9||oz+bottom/1000<stockBottom(model.size,p)-1e-9)
   throw Error('O limite inferior não pode ficar abaixo da base do bloco.');
  // A wider shank or holder must remain clear even at full depth.
  const shoulder=p.shankDiameter>p.diameter ? .001 : 0,holder=p.holderDiameter>p.diameter ? .001 : 0;
  if(materialDepth>Math.min(p.flute-shoulder,(p.reach||p.flute)-holder)+1e-9)
   throw Error('A profundidade do furo excede o corte útil ou o comprimento livre.');
 }
 const lift=checkDrillCycle(p,step,pointLength,materialDepth);
 const opening=flat?p.diameter/2:drillKindForCycle(p.drillCycle)==='twist'?0:drillCuttingProfile(p).radiusAtHeight(materialDepth);
 validateHoleCenters(model,p,{origin,bounds},opening);
 if(Math.ceil(depth/step)*p.drillHoles.length>100000)throw Error('A furação excede 100 mil descidas.');
 return {pointLength,top,bottom,retract,step,lift};
}

export function validateHoleCenters(model,p,{origin,bounds},opening){
 const holes=p.drillHoles;
 if(!Array.isArray(holes)||!holes.length||holes.length>DRILL_MAX_HOLES)throw Error('Selecione de 1 a 1000 centros para furar.');
 const [minX,minY,maxX,maxY]=bounds,seen=new Set();
 for(const [index,hole] of holes.entries()){
  const xy=hole?.xy;
  if(!Array.isArray(xy)||xy.length!==2||!xy.every(Number.isFinite)||xy[0]<minX||xy[0]>maxX||xy[1]<minY||xy[1]>maxY)throw Error('O centro do furo precisa estar dentro do bloco.');
  if(!['manual','step','dxf'].includes(hole.kind)||hole.kind==='dxf'&&!model.dxf||hole.kind==='step'&&model.dxf)throw Error('Origem do centro do furo inválida.');
  if(opening>0){
   if(Math.min(xy[0]-minX,xy[1]-minY,maxX-xy[0],maxY-xy[1])<opening+.001)
    throw Error('A entrada da ferramenta ultrapassa a borda do bloco.');
   for(let i=0;i<index;i++)if(Math.hypot(xy[0]-holes[i].xy[0],xy[1]-holes[i].xy[1])<2*opening+.002)
    throw Error('Os furos se sobrepõem. Confira os centros e o diâmetro de entrada.');
  }
  const key=xy.map((value,axis)=>Number((value-origin.position[axis]).toFixed(3))).join(',');
  if(seen.has(key))throw Error('Há centros de furação repetidos.');
  seen.add(key);
 }
}

export function generateDrilling(model,p,context){
 const {origin,limits}=context,{pointLength,top,bottom,retract,step,lift}=validateDrilling(model,p,context);
 const z=height=>origin.position[2]+height/1000,retractZ=z(retract);
 const paths=[],pathEntryHeights=[],pathRetractHeights=[];
 let plunges=0;
 for(const hole of p.drillHoles){
  let first=true;
  for(let depth=top;depth>bottom;){
   depth=Math.max(bottom,depth-step);
   // Short chip breaks stay in one feed row. A new row would insert
   // an automatic rapid back to the opening before the next peck.
   if(first||!lift){
    paths.push([[...hole.xy,retractZ]]);
    pathEntryHeights.push(retractZ);
    pathRetractHeights.push(first?p.safe:retractZ);
   }
   const row=paths.at(-1);
   row.push([...hole.xy,z(depth)]);
   plunges++;
   if(lift&&depth>bottom)row.push([...hole.xy,z(depth+lift)]);
   if(p.drillCycle==='ream')row.push([...hole.xy,retractZ]);
   first=false;
  }
 }
 const drilling={pointLength,holes:p.drillHoles.length,plunges};
 if(isFlatDrill(p))drilling.axialFeed=p.plunge;
 if(!['simple','peck'].includes(p.drillCycle))drilling.cycle=p.drillCycle;
 if(p.drillCycle==='dwell')Object.assign(drilling,{dwellSeconds:p.drillDwell,dwellUnit:p.drillDwellUnit});
 return {paths,pathEntryHeights,pathRetractHeights,p:{...p,plunge:p.feed,allowance:0},origin,limits,modelSize:model.size,drilling};
}

export function drillHoleFromProfile(kind,profile){
 const circle=profile?.circle??(kind==='dxf'?profile?.drillCircle:null);
 if(!circle||!Array.isArray(circle.center)||circle.center.length!==2||!circle.center.every(Number.isFinite)||!(circle.radius>0)||
    (kind==='dxf'?profile.kind!=='closed'||!Number.isInteger(profile.id):kind!=='step'||!profile.matchKey||!Number.isFinite(profile.z)))throw Error('Escolha um perfil circular fechado para obter o centro.');
 const hole={kind,xy:circle.center.slice(),radius:circle.radius};
 return kind==='dxf'?{...hole,profileId:profile.id}:{...hole,matchKey:profile.matchKey,z:profile.z};
}

export function pickDrillingProfile(hits){
 const ordered=hits.filter(hit=>hit.distance<=10).sort((a,b)=>a.distance-b.distance);
 if(!ordered.length)throw Error('Clique na aresta de um círculo para selecionar o centro.');
 const hole=drillHoleFromProfile(ordered[0].kind,ordered[0].profile);
 const nearby=ordered.slice(1).filter(hit=>hit.distance-ordered[0].distance<.5);
 // The upper and lower rims of one bore can project to the same circle.
 // Coincident STEP circles have a common center; other overlaps are ambiguous.
 for(const hit of nearby){
  const circle=hit.profile.circle;
  if(hole.kind!=='step'||hit.kind!=='step'||!circle||Math.abs(circle.radius-hole.radius)>1e-6||Math.hypot(circle.center[0]-hole.xy[0],circle.center[1]-hole.xy[1])>1e-6)throw Error('Há mais de um perfil neste ponto. Clique em uma aresta exclusiva.');
  if(hit.profile.z>hole.z){hole.z=hit.profile.z;hole.matchKey=hit.profile.matchKey;}
 }
 return hole;
}

export function detectedDrillProfile(hole,profiles){
 if(hole.kind!=='step')return null;
 const matching=profiles.filter(profile=>profile.matchKey===hole.matchKey&&Math.abs(profile.z-hole.z)<=1e-5&&Math.abs(profile.circle.radius-hole.radius)<=1e-5&&Math.hypot(profile.circle.center[0]-hole.xy[0],profile.circle.center[1]-hole.xy[1])<=1e-5);
 return matching.length===1?matching[0]:null;
}

export function suggestDrillingHeights(holes,profiles,stockTop,originZ){
 const selected=holes.map(hole=>detectedDrillProfile(hole,profiles));
 if(!selected.length||selected.some(profile=>!profile?.drilling.type))throw Error('Selecione somente furos STEP com profundidade identificada para usar a sugestão.');
 const first=selected[0],{entryZ,bottomZ,type}=first.drilling;
 if(selected.some(profile=>profile.drilling.type!==type||Math.abs(profile.drilling.entryZ-entryZ)>1e-5||Math.abs(profile.drilling.bottomZ-bottomZ)>1e-5||Math.abs(profile.circle.radius-first.circle.radius)>1e-5))throw Error('Separe os furos com diâmetro, altura ou profundidade diferentes em outra operação.');
 return {type,diameter:2*first.circle.radius,entryZ:entryZ-originZ,bottomZ:bottomZ-originZ,depth:entryZ-bottomZ,topOffset:Math.max(0,entryZ-stockTop),travelTop:Math.max(stockTop,entryZ)-originZ};
}
