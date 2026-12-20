// All axial measurements start at the lowest physical point of the drill.
// A combined center drill's pilot projection includes its own conical point.
export function drillPointLength(diameter,angle){
 if(!Number.isFinite(diameter)||diameter<=0)throw Error('Informe o diâmetro da broca.');
 if(!Number.isFinite(angle)||angle<.1||angle>180)throw Error('Ângulo total da ponta da broca inválido (0,1° a 180°).');
 return angle===180?0:diameter/2/Math.tan(angle*Math.PI/360);
}

export function drillKindLabel(p){
 switch(p.drillKind){
  case 'center':return 'Broca de centro';
  case 'countersink':return 'Escareador';
  case 'reamer':return 'Alargador';
  case 'boring':return 'Ferramenta de mandrilar';
  default:return 'Broca';
 }
}

// Only a conventional drill can use the single-cone Wasm representation.
export function hasSpecialDrillProfile(p){
 return p?.tool==='drill'&&(p.drillKind??'twist')!=='twist';
}

function drillDimensions(p){
 const kind=p.drillKind??'twist',diameter=p.diameter;
 if(!['twist','center','countersink','reamer','boring'].includes(kind))throw Error('Tipo de ferramenta de furação inválido.');
 if(!Number.isFinite(diameter)||diameter<=0)throw Error('Informe o diâmetro da broca.');
 if(kind==='boring')return {pointLength:0};
 const tip=kind==='twist'?0:p.drillTipDiameter??0;
 if(!Number.isFinite(tip)||tip<0||tip>=diameter||(kind==='reamer'&&tip===0))throw Error('Informe o diâmetro de entrada ou piloto, menor que o diâmetro da ferramenta.');
 const cone=drillPointLength(diameter-tip,p.drillAngle);
 let pilot=0,pilotPoint=0;
 if(kind==='center'&&tip>0){
  pilot=p.drillPilotLength;
  const angle=p.drillPilotAngle;
  if(!Number.isFinite(pilot)||pilot<=0||!Number.isFinite(angle)||angle<.1||angle>180||pilot+1e-9<drillPointLength(tip,angle))throw Error('Confira o comprimento e o ângulo da ponta piloto da broca de centro.');
  pilotPoint=Math.min(pilot,drillPointLength(tip,angle));
 }
 return {pointLength:pilot+cone,pilot,pilotPoint,tipRadius:tip/2};
}

export function validateDrillGeometry(p){
 const {pointLength}=drillDimensions(p);
 if(!Number.isFinite(pointLength)||!Number.isFinite(p.flute)||p.flute<=0||pointLength>p.flute+1e-9)throw Error('A ponta da broca deve caber no comprimento útil.');
 return pointLength;
}

export function drillCuttingProfile(p){
 if(p.drillKind==='boring')throw Error('O mandrilamento ainda não está disponível.');
 const {pointLength,pilot,pilotPoint,tipRadius}=drillDimensions(p),radius=p.diameter/2;
 // Match the conventional drill arithmetic in the accelerated geometry
 // kernels, including the order of floating-point operations at contact.
 if(!tipRadius)return {radius,offset:d=>d/radius*pointLength,
  radiusAtHeight:z=>pointLength>0?Math.max(0,Math.min(radius,z/pointLength*radius)):radius,
  sectionHeights:[0,pointLength],pointLength,pilot};
 // The smallest Z swept at a given radius is the lower edge of the pilot,
 // even where its cylinder and the main cone share the same radius.
 const offset=d=>d<=tipRadius?(pilotPoint?d/tipRadius*pilotPoint:0):
  pilot+(d-tipRadius)/(radius-tipRadius)*(pointLength-pilot);
 function radiusAtHeight(z){
  if(z<pilot)return pilotPoint?Math.min(1,Math.max(0,z/pilotPoint))*tipRadius:tipRadius;
  if(z>=pointLength||pointLength===pilot)return radius;
  return tipRadius+(radius-tipRadius)*Math.max(0,z-pilot)/(pointLength-pilot);
 }
 const sectionHeights=pilot?[0,pilotPoint,pilot,pointLength]:[0,pointLength];
 return {radius,offset,radiusAtHeight,sectionHeights,pointLength,pilot};
}
