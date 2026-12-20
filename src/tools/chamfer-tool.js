import {cutterProfile,isMillCompatible,validateTaper,validateToolReachParameters} from './cutter.js';
import {formChamferFlank} from './form-profile.js';

export function isChamferTool(p){
 return isMillCompatible(p,'chamfer');
}

// All three types use the same physical tip datum as stock removal and
// collision checking. Slope is radial growth per axial mm. V-bit angles are
// included angles, while a tapered flat tool specifies the angle per side.
export function chamferTool(p){
 if(!['vbit','tapered-flat','form'].includes(p?.tool))
  throw Error('Use uma fresa em V, cônica de topo reto ou de perfil cônico reto no Chanfro 2D.');
 validateTaper(p);
 validateToolReachParameters(p);
 const profile=cutterProfile(p);
 if(p.tool==='form')return formChamferFlank(profile);
 const v=p.tool==='vbit',angle=v?p.vAngle:2*p.taperAngle;
 return {
  tipRadius:v?p.tipDiameter/2:p.diameter/2,radius:profile.radius,
  slope:Math.tan(angle*Math.PI/360),angle,
  height:v?Math.min(profile.coneHeight,p.flute):p.flute
 };
}
