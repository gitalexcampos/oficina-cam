import {drillPointLength} from './drilling.js';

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
export function cutterProfile(p){
 const r=p.diameter/2;
 if(p.tool==='drill'){
  const length=drillPointLength(p.diameter,p.drillAngle);
  return {radius:r,offset:d=>d/r*length,radiusAtHeight:z=>length>0?Math.max(0,Math.min(r,z/length*r)):r};
 }
 if(p.tool!=='tapered-ball')return {radius:r,offset:d=>p.tool==='ball'?r-Math.sqrt(Math.max(0,r*r-d*d)):0};
 const a=p.taperAngle*Math.PI/180,tangentRadius=r*Math.cos(a),tangentZ=r*(1-Math.sin(a)),slope=Math.tan(a);
 const radius=tangentRadius+(p.flute-tangentZ)*slope;
 return {radius,tangentRadius,tangentZ,
  offset:d=>d<=tangentRadius?r-Math.sqrt(Math.max(0,r*r-d*d)):tangentZ+(d-tangentRadius)/slope,
  radiusAtHeight:z=>z<=tangentZ?Math.sqrt(Math.max(0,2*r*z-z*z)):tangentRadius+(z-tangentZ)*slope};
}
export function validateTaper(p){
 if(p.tool!=='tapered-ball')return;
 if(!Number.isFinite(p.taperAngle)||p.taperAngle<=0||p.taperAngle>45)throw Error('Ângulo da fresa cônica: maior que 0 e até 45° por lado (metade do ângulo total).');
 const profile=cutterProfile(p);
 if(!Number.isFinite(profile.radius)||p.flute<profile.tangentZ||profile.radius>1000)throw Error('Confira diâmetro da ponta, ângulo e corte útil da fresa cônica. O corte útil deve alcançar o cone e o diâmetro máximo deve ser até 2000 mm.');
}
export function cutterLabel(p){return p.tool==='drill'?'Broca':p.tool==='tapered-ball'?'Cônica esférica':p.tool==='ball'?'Esférica':'Plana';}
export function cutterComment(p){return p.tool==='tapered-ball'?`(FRESA CONICA ESFERICA / PONTA D${p.diameter.toFixed(3)} / ANGULO POR LADO ${p.taperAngle.toFixed(3)} GRAUS / CORTE ${p.flute.toFixed(3)} / D MAX ${(2*cutterProfile(p).radius).toFixed(3)})`:null;}
