import {ncTranslator} from '../postprocessors/nc-language.js';
import {drillPointLength} from '../cam/2d/drilling.js';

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
 if(p.tool==='vbit'){
  const tip=p.tipDiameter/2,slope=Math.tan(p.vAngle*Math.PI/360);
  const coneHeight=(r-tip)/slope;
  const radiusAtHeight=z=>Math.min(r,tip+Math.max(0,z)*slope);
  const sectionHeights=coneHeight<p.flute?[0,coneHeight,p.flute]:[0,p.flute];
  return {radius:radiusAtHeight(p.flute),coneHeight,sectionHeights,radiusAtHeight,offset:d=>Math.max(0,(d-tip)/slope)};
 }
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
export function cutterLabel(p){return p.tool==='vbit'?'Fresa em V':p.tool==='drill'?'Broca':p.tool==='tapered-ball'?'Cônica esférica':p.tool==='ball'?'Esférica':'Plana';}
const ncCutterMessages={
 vbit:['FRESA EM V / ANGULO TOTAL {0} / PONTA D{1} / D MAX {2} / CORTE {3}','V-BIT / INCLUDED ANGLE {0} / TIP D{1} / MAX D {2} / FLUTE {3}','FRESA EN V / ANGULO TOTAL {0} / PUNTA D{1} / D MAX {2} / CORTE {3}','V-FRAESER / SPITZENWINKEL {0} / SPITZE D{1} / MAX D {2} / SCHNEIDE {3}','FRESA A V / ANGOLO TOTALE {0} / PUNTA D{1} / D MAX {2} / TAGLIENTE {3}','FRAISE EN V / ANGLE TOTAL {0} / POINTE D{1} / D MAX {2} / COUPE {3}'],
 taper:['FRESA CONICA ESFERICA / PONTA D{0} / ANGULO POR LADO {1} GRAUS / CORTE {2} / D MAX {3}','TAPERED BALL END MILL / TIP D{0} / ANGLE PER SIDE {1} DEG / FLUTE {2} / MAX D {3}','FRESA CONICA ESFERICA / PUNTA D{0} / ANGULO POR LADO {1} GRADOS / CORTE {2} / D MAX {3}','KONISCHER KUGELFRAESER / SPITZE D{0} / HALBWINKEL {1} GRAD / SCHNEIDE {2} / MAX D {3}','FRESA CONICA SFERICA / PUNTA D{0} / ANGOLO PER LATO {1} GRADI / TAGLIENTE {2} / D MAX {3}','FRAISE CONIQUE SPHERIQUE / POINTE D{0} / ANGLE PAR COTE {1} DEG / COUPE {2} / D MAX {3}'],
};
export function cutterComment(p,language){
 if(p.tool!=='vbit'&&p.tool!=='tapered-ball')return null;
 const tr=ncTranslator(language,ncCutterMessages);
 const text=p.tool==='vbit'?tr('vbit',p.vAngle,p.tipDiameter,p.diameter,p.flute)
  :tr('taper',p.diameter.toFixed(3),p.taperAngle.toFixed(3),p.flute.toFixed(3),(2*cutterProfile(p).radius).toFixed(3));
 return '('+text+')';
}
