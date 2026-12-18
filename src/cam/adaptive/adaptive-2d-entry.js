export const adaptive2DHelixSteps=64;

const halfStep=Math.PI/adaptive2DHelixSteps;
const turnInscribedRatio=Math.cos(halfStep);
const maxHelixMoves=20000;
const maxFullTurnMoves=Math.floor(maxHelixMoves/adaptive2DHelixSteps)*adaptive2DHelixSteps;
const roundingReserve=lattice=>lattice ? .002 : 0;

export function adaptive2DHelixOrbit(entry,radius,lattice){
 return (entry.radius-radius+roundingReserve(lattice))/turnInscribedRatio;
}

// `entry.radius` is the disk certified clear after a full horizontal turn,
// including the cutter radius. It is larger than the programmed orbit.
export function fitAdaptive2DHelix(entry,radius,allowance,lattice,bounds,clearanceAt,{tolerance,layerDepth}){
 const angle=entry.rampAngle;
 if(!(angle>0&&angle<=10)||!(tolerance>0)||!(layerDepth>0))return null;
 const requestedOrbit=adaptive2DHelixOrbit(entry,radius,lattice),guard=radius+allowance+.003;
 // The helix must leave enough room for a snapped grid center and enough
 // horizontal travel for the per-move ramp angle after Z/XY rounding.
 const gridReach=tolerance*.75*Math.SQRT1_2+(lattice ? .001 : 0);
 const dropReserve=lattice ? .0015 : 0;
 const minimumOrbit=Math.max((gridReach+roundingReserve(lattice))/turnInscribedRatio,
  (layerDepth/maxFullTurnMoves+dropReserve)/(2*Math.sin(halfStep)*Math.tan(angle*Math.PI/180)));
 const nominalFits=clearance=>requestedOrbit>=minimumOrbit&&requestedOrbit<radius&&clearance>=guard+requestedOrbit;
 const preferredClearance=clearanceAt(entry.center);
 if(nominalFits(preferredClearance))return entry;

 const extent=bounds.max.map((max,i)=>max-bounds.min[i]);
 const spacing=Math.max(radius/4,...extent.map(span=>span/80));
 const [nx,ny]=extent.map(span=>Math.max(1,Math.ceil(span/spacing)));
 let center=entry.center,bestClearance=preferredClearance,bestDistance=0;
 const consider=point=>{
  const available=clearanceAt(point),distance=Math.hypot(point[0]-entry.center[0],point[1]-entry.center[1]);
  if(available>bestClearance+1e-8||Math.abs(available-bestClearance)<=1e-8&&distance<bestDistance){
   center=point;bestClearance=available;bestDistance=distance;
  }
 };
 for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)consider([
  bounds.min[0]+extent[0]*(x+.5)/nx,bounds.min[1]+extent[1]*(y+.5)/ny,
 ]);
 for(let step=spacing/2;step>=.01;step/=2){
  const [x,y]=center;
  for(const dx of [-step,0,step])for(const dy of [-step,0,step])consider([x+dx,y+dy]);
 }
 if(nominalFits(bestClearance))return {...entry,center};

 // Leave an extra micron for the independent geometry reconstruction.
 const orbit=Math.min(requestedOrbit,radius-.001,bestClearance-guard-.001);
 if(!(orbit>=minimumOrbit+1e-8))return null;
 const disk=radius+orbit*turnInscribedRatio-roundingReserve(lattice);
 return {...entry,center,radius:disk};
}
