// Analytic flat-tool oracle for linear moves and constant-Z G17 arcs.
// Return the lowest Z reached at (x,y), or Infinity outside the sweep.
// Keep this independent of production cutter, stock and simulation code.
export function flatSweepAt(move,x,y,radius){
 const {a,b}=move;
 if(move.center){
  const theta=Math.atan2(y-move.center[1],x-move.center[0]);
  let delta=move.sign*(theta-move.start);
  while(delta<0)delta+=2*Math.PI;
  while(delta>=2*Math.PI)delta-=2*Math.PI;
  const distance=delta<=move.sweep+1e-10
   ?Math.abs(Math.hypot(x-move.center[0],y-move.center[1])-move.radius)
   :Math.min(Math.hypot(x-a[0],y-a[1]),Math.hypot(x-b[0],y-b[1]));
  return distance<=radius?a[2]:Infinity;
 }
 const ux=b[0]-a[0],uy=b[1]-a[1],q=ux*ux+uy*uy;
 if(q<1e-18)return Math.hypot(x-a[0],y-a[1])<=radius?Math.min(a[2],b[2]):Infinity;
 const t=((x-a[0])*ux+(y-a[1])*uy)/q,perp=(x-a[0]-t*ux)**2+(y-a[1]-t*uy)**2;
 if(perp>radius*radius)return Infinity;
 const span=Math.sqrt(Math.max(0,radius*radius-perp)/q),lo=Math.max(0,t-span),hi=Math.min(1,t+span);
 if(lo>hi)return Infinity;
 return a[2]+(b[2]-a[2])*(b[2]>=a[2]?lo:hi);
}
