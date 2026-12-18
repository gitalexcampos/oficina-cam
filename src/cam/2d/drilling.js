export const DRILL_MAX_HOLES=1000;

export function drillPointLength(diameter,angle){
 if(!Number.isFinite(diameter)||diameter<=0)throw Error('Informe o diâmetro da broca.');
 if(!Number.isFinite(angle)||angle<.1||angle>180)throw Error('Ângulo total da ponta da broca inválido (0,1° a 180°).');
 return angle===180?0:diameter/2/Math.tan(angle*Math.PI/360);
}

export function validateDrillGeometry(p){
 const point=drillPointLength(p.diameter,p.drillAngle);
 if(!Number.isFinite(point)||point>p.flute+1e-9)throw Error('A ponta da broca deve caber no comprimento útil.');
 return point;
}

export function validateDrilling(model,p,{origin,limits,bounds}){
 if(p.tool!=='drill')throw Error('Furação exige uma broca.');
 if((p.areaMode??'stock')!=='stock')throw Error('Seleção de furação inválida.');
 if(![p.diameter,p.flute,p.feed,p.rpm,p.safe,p.resolution].every(value=>Number.isFinite(value)&&value>0&&value<=1000000)||p.diameter>2000||p.flute>2000||p.rpm<1)throw Error('Informe diâmetro, corte útil, avanço e RPM válidos para a broca.');
 const pointLength=validateDrillGeometry(p);
 if(!['simple','peck'].includes(p.drillCycle))throw Error('Ciclo de furação inválido.');
 if(!Number.isFinite(p.drillRetract)||p.drillRetract<.001)throw Error('Informe uma retração acima do furo de pelo menos 0,001 mm.');
 const oz=origin.position[2],height=z=>Math.round((z-oz)*1000),top=height(limits.top),bottom=height(limits.bottom),depth=top-bottom;
 if(limits.assumesClearedAbove)throw Error('O topo do furo deve ficar no topo do bloco ou acima dele.');
 if(depth/1000>p.flute+1e-9)throw Error('A profundidade da ponta excede o comprimento útil da broca.');
 const retract=Math.ceil((limits.top+p.drillRetract-oz)*1000-1e-8);
 if(retract<=top||oz+retract/1000<=p.top||height(p.safe)<retract)throw Error('O Z seguro deve alcançar a retração, acima da abertura do furo e do bloco.');
 const step=p.drillCycle==='simple'?depth:Math.floor(p.drillPeck*1000+1e-8);
 if(!Number.isSafeInteger(step)||step<1)throw Error('Informe um passo de furação positivo de pelo menos 0,001 mm.');
 const holes=p.drillHoles;
 if(!Array.isArray(holes)||!holes.length||holes.length>DRILL_MAX_HOLES)throw Error('Selecione de 1 a 1000 centros para furar.');
 if(Math.ceil(depth/step)*holes.length>100000)throw Error('A furação excede 100 mil descidas.');
 const [minX,minY,maxX,maxY]=bounds,seen=new Set();
 for(const hole of holes){
  const xy=hole?.xy;
  if(!Array.isArray(xy)||xy.length!==2||!xy.every(Number.isFinite)||xy[0]<minX||xy[0]>maxX||xy[1]<minY||xy[1]>maxY)throw Error('O centro do furo precisa estar dentro do bloco.');
  if(!['manual','step','dxf'].includes(hole.kind)||hole.kind==='dxf'&&!model.dxf||hole.kind==='step'&&model.dxf)throw Error('Origem do centro do furo inválida.');
  const key=xy.map((value,axis)=>Number((value-origin.position[axis]).toFixed(3))).join(',');
  if(seen.has(key))throw Error('Há centros de furação repetidos.');
  seen.add(key);
 }
 return {pointLength,top,bottom,retract,step};
}

export function generateDrilling(model,p,context){
 const {origin,limits}=context,{pointLength,top,bottom,retract,step}=validateDrilling(model,p,context);
 const z=height=>origin.position[2]+height/1000,retractZ=z(retract);
 const paths=[],pathEntryHeights=[],pathRetractHeights=[];
 for(const hole of p.drillHoles){
  let first=true;
  for(let depth=top;depth>bottom;){
   depth=Math.max(bottom,depth-step);
   paths.push([[...hole.xy,retractZ],[...hole.xy,z(depth)]]);
   pathEntryHeights.push(retractZ);
   pathRetractHeights.push(first?p.safe:retractZ);
   first=false;
  }
 }
 return {paths,pathEntryHeights,pathRetractHeights,p:{...p,plunge:p.feed,allowance:0},origin,limits,modelSize:model.size,drilling:{pointLength,holes:p.drillHoles.length,plunges:paths.length}};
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
