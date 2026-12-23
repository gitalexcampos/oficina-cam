import {validateTapGeometry} from './tap-tool.js';
import {ncTranslator,ncToolName} from '../postprocessors/nc-language.js';
import {threadMillSections,validateThreadMill} from './thread-mill.js';
import {drillCuttingProfile,drillKindLabel} from './drill-profile.js';
import {formMillProfile,normalizeFormProfile,formContactProfile,formChamferFlank} from './form-profile.js';

// Diameter is the spherical tip diameter for tapered-ball tools.
// taperAngle is the angle of one side relative to the tool's Z axis.
// Reach describes the mounted distance from the tool tip to the fixation.
// Legacy tools have no measured reach; their flute length remains a
// conservative fallback rather than inventing a longer mounted tool.
export function getToolReach(p){return p.reach===undefined||p.reach===null||p.reach===''?p.flute:p.reach;}
export function validateToolReachParameters(p){
 if(p.reach===undefined||p.reach===null||p.reach==='')return;
 if(typeof p.reach!=='number'||!Number.isFinite(p.reach)||p.reach<=0||p.reach>2000)throw Error('Comprimento livre: informe a distância real da ponta até a fixação, maior que zero e até 2000 mm.');
 if(p.reach+1e-9<p.flute)throw Error('O Comprimento livre não pode ser menor que o Corte útil da fresa.');
}

// A solid of revolution is described from the tip upwards. Equal heights
// describe horizontal shoulders. Radius need not be monotone: at a fixed
// distance from the axis there can be several separate intervals of metal.
export function revolutionProfile(input){
 if(!Array.isArray(input)||input.length<2)throw Error('Perfil de revolução inválido.');
 const sections=input.map((pair,i)=>{
  if(!Array.isArray(pair)||pair.length!==2||!pair.every(Number.isFinite)||pair[1]<0||
    (i===0?pair[0]!==0:pair[0]<input[i-1][0]||pair[0]===input[i-1][0]&&pair[1]===input[i-1][1]))throw Error('Perfil de revolução inválido.');
  return Object.freeze(pair.slice());
 });
 Object.freeze(sections);
 const radius=sections.reduce((r,[,s])=>Math.max(r,s),0),height=sections.at(-1)[0];
 if(!radius||!height)throw Error('Perfil de revolução inválido.');
 function maxRadiusBetween(low,high){
  let max=0;
  for(let i=1;i<sections.length;i++){
   const [a,r]=sections[i-1],[b,s]=sections[i];
   if(a>high)break;
   if(b<low)continue;
   if(a===b){max=Math.max(max,r,s);continue;}
   const z=s>=r?Math.min(b,high):Math.max(a,low);
   max=Math.max(max,z===a?r:z===b?s:r+(s-r)*(z-a)/(b-a));
  }
  return max;
 }
 function axialIntervalsAtRadius(d){
  const result=[];
  if(!Number.isFinite(d)||d<0||d>radius)return result;
  for(let i=1;i<sections.length;i++){
   const [a,r]=sections[i-1],[b,s]=sections[i];
   if(d>r&&d>s)continue;
   const lo=d>r?a+(b-a)*(d-r)/(s-r):a,hi=d>s?a+(b-a)*(d-r)/(s-r):b;
   const last=result.at(-1);
   if(last&&lo<=last[1])last[1]=Math.max(last[1],hi);
   else result.push([lo,hi]);
  }
  return result;
 }
 return {sections,sectionHeights:[...new Set(sections.map(([z])=>z))],radius,height,
  maxRadiusBetween,radiusAtHeight:z=>maxRadiusBetween(z,z),axialIntervalsAtRadius,
  // A lower envelope alone cannot represent the material *above* an undercut.
  offset:d=>axialIntervalsAtRadius(d)[0]?.[0]??Infinity};
}

export function isSlotTool(p){
 const type=typeof p==='string'?p:p?.tool;
 return type==='t-slot'||type==='keyhole';
}
export function isUndercutTool(p){
 return (typeof p==='string'?p:p?.tool)==='dovetail'||isSlotTool(p);
}
// A form is never a built-in slot cutter. Incomplete drafts may be
// inspected by the UI, but validation is mandatory before any motion.
export function isLateralForm(p){
 if(p?.tool!=='form')return false;
 try{return formMillProfile(p.formProfile).lateral;}
 catch{return !!(p.formProfile?.allowUndercut||p.formProfile?.neck||p.formProfile?.bearing);}
}
export function validateSlotTool(p){
 const positive=n=>Number.isFinite(n)&&n>0&&n<=2000;
 if(!isSlotTool(p)||!positive(p.diameter)||!positive(p.flute))throw Error('Informe o diâmetro e a espessura da cabeça da fresa.');
 if(!positive(p.neckDiameter)||p.neckDiameter>=p.diameter)throw Error('O diâmetro do pescoço deve ser positivo e menor que o da cabeça.');
 if(!positive(p.neckLength))throw Error('Informe um comprimento positivo para o pescoço.');
 if(!positive(p.shankDiameter)||!positive(p.reach))throw Error('Informe o diâmetro da haste e o comprimento livre reais da fresa.');
 if(p.reach<p.flute+p.neckLength)throw Error('O comprimento livre deve cobrir o corte útil e o pescoço.');
 if([p.neckCutting,p.keyholePlunge].some(flag=>flag!==undefined&&typeof flag!=='boolean'))throw Error('Confira as capacidades de corte do pescoço e de mergulho da ferramenta.');
 if(p.keyholePlunge&&(p.tool!=='keyhole'||!p.neckCutting))throw Error('Somente a Keyhole com pescoço cortante pode ser configurada para mergulho axial.');
}
// The neck occupies space even when it cannot cut. The planners validate
// cutting permissions separately from the geometric envelope.
function slotSections(p){
 validateSlotTool(p);
 const head=p.diameter/2,neck=p.neckDiameter/2;
 return [[0,head],[p.flute,head],[p.flute,neck],[p.flute+p.neckLength,neck]];
}
export function slotAssemblyProfile(p){
 const sections=slotSections(p),shoulder=p.flute+p.neckLength;
 if(p.neckDiameter!==p.shankDiameter)sections.push([shoulder,p.shankDiameter/2]);
 if(p.reach>shoulder)sections.push([p.reach,p.shankDiameter/2]);
 return revolutionProfile(sections);
}

const dovetailTopRadius=p=>p.diameter/2-p.flute*Math.tan(p.dovetailAngle*Math.PI/180);
export function validateDovetail(p){
 const positive=n=>Number.isFinite(n)&&n>0&&n<=2000;
 if(!positive(p.diameter)||!positive(p.flute))throw Error('Confira o diâmetro máximo e o corte útil da fresa rabo de andorinha.');
 if(!Number.isFinite(p.dovetailAngle)||p.dovetailAngle<=0||p.dovetailAngle>=90)throw Error('O ângulo por lado da fresa rabo de andorinha deve ser maior que 0° e menor que 90°.');
 const top=dovetailTopRadius(p);
 if(!(top>0))throw Error('O ângulo e o corte útil deixam o topo da cabeça sem diâmetro.');
 if(!positive(p.neckDiameter)||p.neckDiameter>2*top+1e-9)throw Error('O diâmetro do pescoço deve ser positivo e não pode exceder o diâmetro superior da cabeça.');
 if(!Number.isFinite(p.neckLength)||p.neckLength<0||p.neckLength>2000)throw Error('Informe o comprimento do pescoço, de 0 a 2000 mm.');
 if(!positive(p.shankDiameter)||!positive(p.reach))throw Error('Informe o diâmetro da haste e o comprimento livre reais da fresa rabo de andorinha.');
 if(p.reach<p.flute+p.neckLength)throw Error('O comprimento livre deve cobrir o corte útil e o pescoço.');
}
export function dovetailAssemblyProfile(p){
 validateDovetail(p);
 const shoulder=p.flute+p.neckLength,neck=p.neckDiameter/2,shank=p.shankDiameter/2;
 const sections=[[0,p.diameter/2],[p.flute,dovetailTopRadius(p)]];
 function add(z,r){
  const last=sections.at(-1);
  if(last[0]!==z||last[1]!==r)sections.push([z,r]);
 }
 if(p.neckLength>0){add(p.flute,neck);add(shoulder,neck);}
 add(shoulder,shank);add(p.reach,shank);
 return revolutionProfile(sections);
}
export function isSpecialMill(p){
 const kind=typeof p==='string'?p:p?.tool;
 return kind==='bull'||kind==='tapered-flat'||kind==='face-mill'||kind==='roundover'||kind==='barrel'||kind==='form';
}

// Other tool families keep their own compatibility rules.
export function isMillCompatible(tool,operation){
 const kind=typeof tool==='string'?tool:tool?.tool;
 if(operation==='tap'||kind==='tap')return operation==='tap'&&kind==='tap';
 if(operation==='thread'||kind==='threadMill')return operation==='thread'&&kind==='threadMill';
 if(operation==='screwSeat')return tool?.seatType?kind===(tool.seatType==='countersink'?'vbit':'flat'):kind==='vbit'||kind==='flat';
 if(operation==='bore')return kind==='flat';
 if(operation==='chamfer'){
  if(!['vbit','tapered-flat','form'].includes(kind))return false;
  if(typeof tool==='string')return true;
  try{
   validateTaper(tool);validateToolReachParameters(tool);
   if(kind==='form')formChamferFlank(cutterProfile(tool));
   return true;
  }catch{return false;}
 }
 if(!isSpecialMill(tool))return true;
 if(kind==='barrel')return operation==='parallel'||operation==='zContour';
 if(kind==='form'&&(operation==='parallel'||operation==='zContour')){
  if(typeof tool==='string')return true;
  try{validateForm3D(tool);return true;}
  catch{return false;}
 }
 if(kind==='face-mill')return operation==='face';
 if(kind==='roundover'||kind==='form')return operation==='profile2d'||operation==='trace';
 return ['face','trace','profile2d','contours2d','adaptive3d','parallel','rough'].includes(operation);
}

export function validateForm3D(p,shell=0){
 const positive=n=>Number.isFinite(n)&&n>0&&n<=2000;
 if(p?.tool!=='form'||!positive(p.diameter)||!positive(p.flute))throw Error('Confira o diâmetro e o corte útil reais da ferramenta.');
 const profile=formContactProfile(specialMillProfile(p),shell);
 if(!positive(p.shankDiameter)||!positive(p.reach))
  throw Error('Informe o diâmetro da haste e o comprimento livre reais da fresa.');
 validateToolReachParameters(p);
 return profile;
}

export function validateSpecialMill(p){
 const positive=n=>Number.isFinite(n)&&n>0&&n<=2000;
 if(!isSpecialMill(p)||!positive(p.diameter)||!positive(p.flute))throw Error('Confira o diâmetro e o corte útil reais da ferramenta.');
 validateToolReachParameters(p);
 if(p.tool==='barrel'||p.tool==='form'){
  const profile=specialMillProfile(p);
  if(profile.lateral){
   if(!positive(p.shankDiameter)||!positive(p.reach))throw Error('Informe o diâmetro da haste e o comprimento livre reais da fresa.');
   if(p.reach+1e-9<profile.assemblyHeight)throw Error('O comprimento livre deve cobrir o corte, o pescoço e o rolamento.');
  }
  return;
 }
 if(p.tool==='bull'){
  if(!positive(p.cornerRadius)||p.cornerRadius>=p.diameter/2||p.cornerRadius>p.flute)
   throw Error('O raio de canto deve ser maior que zero, menor que metade do diâmetro e não superar o corte útil.');
 }else if(p.tool==='roundover'){
  if(!positive(p.cornerRadius)||p.cornerRadius>p.diameter/2||p.cornerRadius>p.flute)
   throw Error('O raio de arredondamento deve ser maior que zero e não superar metade do diâmetro nem o corte útil.');
 }else if(p.tool==='tapered-flat'){
  if(!positive(p.taperAngle)||p.taperAngle>45)throw Error('Ângulo da fresa cônica: maior que 0 e até 45° por lado (metade do ângulo total).');
 }else{
  if(!Number.isFinite(p.leadAngle)||p.leadAngle<45||p.leadAngle>90)throw Error('O ângulo de posição da pastilha deve ficar entre 45° e 90°.');
  if(!positive(p.bodyDiameter)||!positive(p.bodyLength))throw Error('Informe o diâmetro e o comprimento do corpo da fresa de facear.');
  if(!positive(p.shankDiameter)||!positive(p.reach))throw Error('Informe o diâmetro da haste e o comprimento livre reais da fresa.');
  if(p.reach+1e-9<p.flute+p.bodyLength)throw Error('O comprimento livre deve cobrir as pastilhas e o corpo da fresa.');
 }
 if(specialMillProfile(p).radius>1000)throw Error('O diâmetro máximo de corte não pode ultrapassar 2000 mm.');
}

// The flat tip blends into a corner circle, which is internally tangent
// to the larger flank circle. The axial position of maximum diameter follows
// from those two tangencies. Do not assume that it is halfway up the flute.
function barrelProfile(p){
 const r=p.diameter/2,t=p.tipDiameter/2,c=p.cornerRadius,B=p.barrelRadius,height=p.flute;
 const run=r-t-c,centres=B-c,dx=centres-run;
 if(![p.tipDiameter,c,B].every(Number.isFinite)||t<0||!(c>0&&B>r&&B<=2000&&run>0&&dx>0))
  throw Error('Confira o diâmetro plano da ponta e os raios de canto e lateral do barril. Os dois arcos devem ser tangentes.');
 const rise=Math.sqrt(run*(centres+dx)),peakHeight=c+rise;
 if(!(height>=peakHeight&&height<peakHeight+Math.sqrt(r*(2*B-r))))
  throw Error('O corte útil deve alcançar o diâmetro máximo do barril e terminar antes de o perfil fechar.');
 const joinRadius=t+c*dx/centres,joinHeight=c*(1-rise/centres);
 const sectionHeights=[0];
 // Display stations only. Collision and contact use the analytic functions.
 for(const [a,b] of [[0,joinHeight],[joinHeight,peakHeight],[peakHeight,height]]){
  if(a===b)continue;
  for(let i=1;i<16;i++)sectionHeights.push(a+(b-a)*i/16);
  sectionHeights.push(b);
 }
 return {barrel:true,radius:r,flatRadius:t,cornerRadius:c,barrelRadius:B,height,peakHeight,joinRadius,joinHeight,sectionHeights,
  radiusAtHeight(h){
   const z=Math.min(height,Math.max(0,h));
   if(z<=joinHeight)return t+Math.sqrt(z*(2*c-z));
   const d=z-peakHeight;
   return r-d*d/(B+Math.sqrt((B-d)*(B+d)));
  },
  // Lowest contact at each radial distance; the upper half is not a
  // cutting allowance for an overhang in three-axis machining.
  offset(d){
   if(d<=t)return 0;
   if(d<=joinRadius)return (d-t)**2/(c+Math.sqrt((c-(d-t))*(c+d-t)));
   const s=Math.max(0,r-d);
   return peakHeight-Math.sqrt(s*(2*B-s));
  },
  // Upper intersection of the same flank circle, truncated at the
  // flutes. The shank above this plane is never part of the cut.
  upperOffset(d){
   const s=Math.max(0,r-d);
   return Math.min(height,peakHeight+Math.sqrt(s*(2*B-s)));
  },
  supportRadius(norm){
   // A supporting normal on either circular arc is parallel to (norm,-1).
   if(norm<=0)return t;
   const hyp=Math.hypot(1,norm);
   return norm<=dx/rise?t+c*(norm/hyp):r-B/(hyp*(hyp+norm));
  }
 };
}

// Contact and stock removal always use these analytical profiles. The
// samples in sectionHeights are exclusively for displaying the tool.
function specialMillProfile(p){
 if(p.tool==='form'){
  const profile=formMillProfile(p.formProfile);
  if(!Number.isFinite(p.diameter)||!Number.isFinite(p.flute)||Math.abs(profile.radius*2-p.diameter)>1e-9||Math.abs(profile.height-p.flute)>1e-9)
   throw Error('O diâmetro e o corte útil devem corresponder ao perfil.');
  return profile;
 }
 if(p.tool==='barrel')return barrelProfile(p);
 const r=p.diameter/2,height=p.flute;
 if(p.tool==='roundover'){
  // Concave quarter-circle centred at (r,0). A point cutter has a
  // zero-width tip. Rationalize the small radial rise close to that tip.
  const c=p.cornerRadius,flatRadius=r-c,sectionHeights=[0];
  for(let i=1;i<16;i++)sectionHeights.push(c*Math.sin(i*Math.PI/32));
  sectionHeights.push(c);
  if(height>c)sectionHeights.push(height);
  return {roundover:true,cornerRadius:c,radius:r,height,flatRadius,sectionHeights,
   radiusAtHeight(z){
    if(z<=0)return flatRadius;
    if(z>=c)return r;
    return flatRadius+z*z/(c+Math.sqrt((c-z)*(c+z)));
   },
   offset(d){
    if(d<=flatRadius)return 0;
    if(d>=r)return c;
    return Math.sqrt((d-flatRadius)*(c+(r-d)));
   }};
 }
 if(p.tool==='bull'){
  const c=p.cornerRadius,flatRadius=r-c;
  const sectionHeights=[0];
  for(let i=1;i<12;i++)sectionHeights.push(c*(1-Math.cos(i*Math.PI/24)));
  sectionHeights.push(c);
  if(height>c)sectionHeights.push(height);
  return {radius:r,height,flatRadius,sectionHeights,
   radiusAtHeight(z){
    if(z>=c)return r;
    return z<=0?flatRadius:flatRadius+Math.sqrt(z*(2*c-z));
   },
   offset(d){
    if(d<=flatRadius)return 0;
    if(d>=r)return c;
    const q=d-flatRadius;
    return q*q/(c+Math.sqrt(Math.max(0,(c-q)*(c+q))));
   }};
 }
 // Taper is measured from Z. The insert's entering angle is measured
 // from XY, so a 90-degree shoulder has no radial growth.
 const slope=Math.tan((p.tool==='face-mill'?90-p.leadAngle:p.taperAngle)*Math.PI/180);
 const radius=r+height*slope;
 return {radius,height,flatRadius:r,slope,sectionHeights:[0,height],
  radiusAtHeight:z=>r+Math.max(0,Math.min(z,height))*slope,
  offset:d=>d<=r||slope===0?0:Math.min(height,(d-r)/slope)};
}

// Roundover follows the edge with its tip and engages the stock with
// its curved flank. Other profiles protect the wall at the widest cut.
// Include one micron for rounding the emitted coordinates.
export function planarCutRadius(p,z){
 if(p.tool==='form')return cutterProfile(p).referenceRadius;
 if(p.tool==='roundover')return p.diameter/2-p.cornerRadius;
 if(p.tool!=='tapered-flat')return p.diameter/2;
 const profile=cutterProfile(p);
 return Number.isFinite(z)&&Number.isFinite(p.top)
  ?profile.radiusAtHeight(Math.max(0,p.top-z)+.001):profile.radius;
}

export function specialMillSections(p){
 const profile=specialMillProfile(p);
 const sections=profile.form?profile.sections.map(([z,r])=>[z+profile.cutLow,r]):profile.sectionHeights.map(z=>[z,profile.radiusAtHeight(z)]);
 let shoulder=profile.cutHigh??p.flute;
 if(profile.bearing?.position==='lower'){
  const r=profile.bearing.diameter/2;
  sections.unshift([0,r],[profile.cutLow,r]);
 }
 for(const part of [profile.bearing?.position==='upper'?profile.bearing:null,profile.neck]){
  if(!part)continue;
  const r=part.diameter/2;
  sections.push([shoulder,r]);shoulder+=part.height;sections.push([shoulder,r]);
 }
 if(p.tool==='face-mill'){
  sections.push([shoulder,p.bodyDiameter/2]);
  shoulder+=p.bodyLength;
  sections.push([shoulder,p.bodyDiameter/2]);
 }
 if(p.shankDiameter>0&&p.reach>shoulder)sections.push([shoulder,p.shankDiameter/2],[p.reach,p.shankDiameter/2]);
 return sections.filter(([z,r],i)=>!i||z!==sections[i-1][0]||r!==sections[i-1][1]);
}
export function cutterProfile(p){
 if(p.tool==='tap'){
  validateTapGeometry(p);
  // Conservative, full nominal diameter even across the chamfer.
  return revolutionProfile([[0,p.diameter/2],[p.flute,p.diameter/2]]);
 }
 if(p.tool==='threadMill')return {...revolutionProfile(threadMillSections(p)),threadMill:true,...validateThreadMill(p)};
 if(isSpecialMill(p))return specialMillProfile(p);
 if(isSlotTool(p))return revolutionProfile(slotSections(p));
 const r=p.diameter/2;
 if(p.tool==='dovetail'){
  validateDovetail(p);
  return revolutionProfile([[0,r],[p.flute,dovetailTopRadius(p)]]);
 }
 if(p.tool==='vbit'){
  const tip=p.tipDiameter/2,slope=Math.tan(p.vAngle*Math.PI/360);
  const coneHeight=(r-tip)/slope;
  const radiusAtHeight=z=>Math.min(r,tip+Math.max(0,z)*slope);
  const sectionHeights=coneHeight<p.flute?[0,coneHeight,p.flute]:[0,p.flute];
  return {radius:radiusAtHeight(p.flute),coneHeight,sectionHeights,radiusAtHeight,offset:d=>Math.max(0,(d-tip)/slope)};
 }
 if(p.tool==='drill')return drillCuttingProfile(p);
 if(p.tool!=='tapered-ball')return {radius:r,offset:d=>p.tool==='ball'?r-Math.sqrt(Math.max(0,r*r-d*d)):0};
 const a=p.taperAngle*Math.PI/180,tangentRadius=r*Math.cos(a),tangentZ=r*(1-Math.sin(a)),slope=Math.tan(a);
 const radius=tangentRadius+(p.flute-tangentZ)*slope;
 return {radius,tangentRadius,tangentZ,
  offset:d=>d<=tangentRadius?r-Math.sqrt(Math.max(0,r*r-d*d)):tangentZ+(d-tangentRadius)/slope,
  radiusAtHeight:z=>z<=tangentZ?Math.sqrt(Math.max(0,2*r*z-z*z)):tangentRadius+(z-tangentZ)*slope};
}
export function validateTaper(p){
 if(p.tool==='tap')return validateTapGeometry(p);
 if(p.tool==='threadMill')return validateThreadMill(p);
 if(isSpecialMill(p))return validateSpecialMill(p);
 if(isSlotTool(p))return validateSlotTool(p);
 if(p.tool==='dovetail')return validateDovetail(p);
 if(p.tool==='vbit'){
  if(!Number.isFinite(p.flute)||p.flute<=0||p.flute>2000||!Number.isFinite(p.diameter)||p.diameter<=0||p.diameter>2000)throw Error('Confira o diâmetro máximo e o corte útil da fresa em V.');
  if(!Number.isFinite(p.vAngle)||p.vAngle<=0||p.vAngle>=180)throw Error('O ângulo total do V deve estar entre 0 e 180 graus, sem incluir os extremos.');
  if(!Number.isFinite(p.tipDiameter)||p.tipDiameter<0||!(p.tipDiameter<p.diameter))throw Error('O diâmetro da ponta deve ser zero ou positivo e menor que o diâmetro máximo.');
  return;
 }
 if(p.tool!=='tapered-ball')return;
 if(!Number.isFinite(p.taperAngle)||p.taperAngle<=0||p.taperAngle>45)throw Error('Ângulo da fresa cônica: maior que 0 e até 45° por lado (metade do ângulo total).');
 const profile=cutterProfile(p);
 if(!Number.isFinite(profile.radius)||p.flute<profile.tangentZ||profile.radius>1000)throw Error('Confira diâmetro da ponta, ângulo e corte útil da fresa cônica. O corte útil deve alcançar o cone e o diâmetro máximo deve ser até 2000 mm.');
}
// Seed the editor from the analytic cutting edge, excluding the shank.
// Unsupported assemblies are not approximated as editable plain cutters.
export function formProfileFromTool(p){
 if(!p||!['form','flat','ball','tapered-ball','vbit','roundover','bull','tapered-flat'].includes(p.tool))return null;
 try{
  if(p.tool==='form'){
   validateSpecialMill(p);
   return normalizeFormProfile(p.formProfile);
  }
  validateTaper(p);
  const r=p.diameter/2,h=p.flute,profile=cutterProfile(p),points=[];
  const start=(radius,sweep=0)=>points.push({r:radius,z:0,...(sweep?{bulge:Math.tan(sweep/4)}:{})});
  if(p.tool==='ball'){
   start(0,Math.PI/2);points.push({r,z:r});
  }else if(p.tool==='bull'||p.tool==='roundover'){
   start(profile.flatRadius,p.tool==='bull'?Math.PI/2:-Math.PI/2);
   points.push({r,z:p.cornerRadius});
  }else if(p.tool==='tapered-ball'){
   start(0,Math.PI/2-p.taperAngle*Math.PI/180);
   points.push({r:profile.tangentRadius,z:profile.tangentZ});
  }else if(p.tool==='vbit'){
   start(p.tipDiameter/2);
   if(profile.coneHeight<h)points.push({r,z:profile.coneHeight});
  }else start(r);
  if(points.at(-1).z!==h)points.push({r:profile.radius,z:h});
  return normalizeFormProfile({points,reference:'tip'});
 }catch{return null;}
}
export function cutterLabel(p){return p.tool==='tap'?(p.tapKind==='form'?'Macho de conformação':'Macho de corte'):p.tool==='threadMill'?'Fresa de rosca':p.tool==='form'?'Perfil personalizado':p.tool==='barrel'?'Fresa barril':p.tool==='roundover'?'Arredondamento de bordas':p.tool==='bull'?'Topo com raio de canto':p.tool==='tapered-flat'?'Cônica de topo reto':p.tool==='face-mill'?'Faceamento com pastilhas':p.tool==='t-slot'?'Canal T':p.tool==='keyhole'?'Keyhole':p.tool==='dovetail'?'Rabo de andorinha':p.tool==='vbit'?'Fresa em V':p.tool==='drill'?drillKindLabel(p):p.tool==='tapered-ball'?'Cônica esférica':p.tool==='ball'?'Esférica':'Plana';}
const ncCutterMessages={
 upper:['ROLAMENTO SUPERIOR','UPPER BEARING','RODAMIENTO SUPERIOR','KUGELLAGER OBEN','CUSCINETTO SUPERIORE','ROULEMENT SUPERIEUR'],
 lower:['ROLAMENTO INFERIOR','LOWER BEARING','RODAMIENTO INFERIOR','KUGELLAGER UNTEN','CUSCINETTO INFERIORE','ROULEMENT INFERIEUR'],
 neck:['PESCOCO','NECK','CUELLO','HALS','COLLO','COL'],
 slot:['{0} / CABECA D{1} X {2} / PESCOCO D{3} X {4}','{0} / HEAD D{1} X {2} / NECK D{3} X {4}','{0} / CABEZA D{1} X {2} / CUELLO D{3} X {4}','{0} / KOPF D{1} X {2} / HALS D{3} X {4}','{0} / TESTA D{1} X {2} / COLLO D{3} X {4}','{0} / TETE D{1} X {2} / COL D{3} X {4}'],
 dovetail:['RABO DE ANDORINHA / D MAX {0} / ANGULO POR LADO {1} / CORTE {2}','DOVETAIL / MAX D {0} / ANGLE PER SIDE {1} / FLUTE {2}','COLA DE MILANO / D MAX {0} / ANGULO POR LADO {1} / CORTE {2}','SCHWALBENSCHWANZ / MAX D {0} / HALBWINKEL {1} / SCHNEIDE {2}','CODA DI RONDINE / D MAX {0} / ANGOLO PER LATO {1} / TAGLIENTE {2}','QUEUE D ARONDE / D MAX {0} / ANGLE PAR COTE {1} / COUPE {2}'],
 vbit:['FRESA EM V / ANGULO TOTAL {0} / PONTA D{1} / D MAX {2} / CORTE {3}','V-BIT / INCLUDED ANGLE {0} / TIP D{1} / MAX D {2} / FLUTE {3}','FRESA EN V / ANGULO TOTAL {0} / PUNTA D{1} / D MAX {2} / CORTE {3}','V-FRAESER / SPITZENWINKEL {0} / SPITZE D{1} / MAX D {2} / SCHNEIDE {3}','FRESA A V / ANGOLO TOTALE {0} / PUNTA D{1} / D MAX {2} / TAGLIENTE {3}','FRAISE EN V / ANGLE TOTAL {0} / POINTE D{1} / D MAX {2} / COUPE {3}'],
 taper:['FRESA CONICA ESFERICA / PONTA D{0} / ANGULO POR LADO {1} GRAUS / CORTE {2} / D MAX {3}','TAPERED BALL END MILL / TIP D{0} / ANGLE PER SIDE {1} DEG / FLUTE {2} / MAX D {3}','FRESA CONICA ESFERICA / PUNTA D{0} / ANGULO POR LADO {1} GRADOS / CORTE {2} / D MAX {3}','KONISCHER KUGELFRAESER / SPITZE D{0} / HALBWINKEL {1} GRAD / SCHNEIDE {2} / MAX D {3}','FRESA CONICA SFERICA / PUNTA D{0} / ANGOLO PER LATO {1} GRADI / TAGLIENTE {2} / D MAX {3}','FRAISE CONIQUE SPHERIQUE / POINTE D{0} / ANGLE PAR COTE {1} DEG / COUPE {2} / D MAX {3}'],
};
export function cutterComment(p,language,inchDimension=null){
 const dim=(value,places)=>inchDimension?inchDimension(value):places===undefined?value:value.toFixed(places);
 if(p.tool==='tap')return '('+ncToolName(p.tool,language??'pt')+' D'+dim(p.diameter)+' / P'+dim(p.threadPitch)+' / '+(p.threadHand==='left'?'LH':'RH')+')';
 if(p.tool==='threadMill')return '('+ncToolName(p.tool,language??'pt')+' D'+dim(p.diameter)+' / '+p.threadAngle+' DEG / N'+p.threadTeeth+' / P'+dim(p.threadPitchMin)+'-'+dim(p.threadPitchMax)+')';
 if(isSpecialMill(p)){
  const name=ncToolName(p.tool,language??'pt'),diameter=' D'+dim(p.diameter);
  if(p.tool==='form'){
   const f=cutterProfile(p),label=ncTranslator(language,ncCutterMessages);
   // The program's axial datum is the lowest physical point of the assembly.
   const component=(kind,part)=>part?' / '+label(kind)+' D'+dim(part.diameter)+' X '+dim(part.height):'';
   return '('+name+diameter+' / REF R'+dim(f.referenceRadius,4)+' Z'+dim(f.cutLow+f.referenceHeight,4)+
    component(f.bearing?.position,f.bearing)+component('neck',f.neck)+')';
  }
  if(p.tool==='barrel')return '('+name+diameter+' / R1 '+dim(p.cornerRadius)+' / R2 '+dim(p.barrelRadius)+' / D0 '+dim(p.tipDiameter)+')';
  if(p.tool==='bull'||p.tool==='roundover')return '('+name+diameter+' R'+dim(p.cornerRadius)+')';
  const taper=p.tool==='tapered-flat',angle=taper?p.taperAngle:p.leadAngle;
  return '('+name+diameter+' / '+(taper?'A':'KAPR')+angle+' / D MAX '+dim(2*cutterProfile(p).radius,3)+(taper?'':' / Z'+p.flutes)+')';
 }
 if(isSlotTool(p)){
  const name=ncToolName(p.tool,language??'pt');
  return '('+ncTranslator(language,ncCutterMessages)('slot',name,dim(p.diameter),dim(p.flute),dim(p.neckDiameter),dim(p.neckLength))+')';
 }
 if(p.tool==='dovetail')return '('+ncTranslator(language,ncCutterMessages)('dovetail',dim(p.diameter),p.dovetailAngle,dim(p.flute))+')';
 if(p.tool!=='vbit'&&p.tool!=='tapered-ball')return null;
 const tr=ncTranslator(language,ncCutterMessages);
 const text=p.tool==='vbit'?tr('vbit',p.vAngle,dim(p.tipDiameter),dim(p.diameter),dim(p.flute))
  :tr('taper',dim(p.diameter,3),p.taperAngle.toFixed(3),dim(p.flute,3),dim(2*cutterProfile(p).radius,3));
 return '('+text+')';
}
