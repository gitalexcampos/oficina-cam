// Narrow fallback for a verified G2/G3 block in incremental XY mode. The
// caller checks the actual G code, feed, modes, tool and other machine state.
// The only permitted change is nearest-micron formatting. Split arcs must
// be checked from the previous *printed* point and the previous CAM point.
const grid=v=>Number(v.toFixed(3));
function cardinalTurn(a,b,i,j,sense){
 const u=[-i,-j],v=[b.x-a.x-i,b.y-a.y-j];
 const r=Math.hypot(...u),s=Math.hypot(...v);
 if(Math.min(r,s)<.05||Math.max(r,s)>1e6)return;
 const ray=([x,y])=>Math.abs(x)<1e-10?(y>0?1:3):Math.abs(y)<1e-10?(x>0?0:2):-1;
 const from=ray(u),to=ray(v),turn=(4+sense*(to-from))%4;
 if(from<0||to<0||turn<1||turn>2)return;
 return {from,to,turn,lo:Math.min(r,s),hi:Math.max(r,s),x:a.x+i,y:a.y+j};
}
export function cpsArcEquivalent(start,event,words,tolerance,nominal=start,maxSweep=180){
 if(!start||!event||!words||!Number.isFinite(tolerance)||tolerance<=0||
    event.plane!=='xy'||event.helical||event.radius!==undefined||event.a!==undefined||
    words.A!==undefined||words.K!==undefined||words.R!==undefined||
    words.I===undefined&&words.J===undefined)return false;
 const sense=event.type==='cw'?-1:event.type==='ccw'?1:0;
 const {x,y,z,i,j}=event,{I=0,J=0,X=start.x,Y=start.y,Z=start.z}=words;
 if(!sense||![start.x,start.y,start.z,nominal?.x,nominal?.y,maxSweep,x,y,z,i,j,I,J].every(Number.isFinite)||
    X!==grid(x)||Y!==grid(y)||Z!==z||z!==start.z||z!==nominal.z||I!==grid(i)||J!==grid(j)||
    start.x!==grid(nominal.x)||start.y!==grid(nominal.y))return false;
 const planned=cardinalTurn(nominal,event,i,j,sense);
 if(planned){
  const printed=cardinalTurn(start,{x:X,y:Y},I,J,sense);
  if(!printed||planned.from!==printed.from||planned.to!==printed.to||90*planned.turn>maxSweep||
     planned.hi-planned.lo>.000002||printed.hi-printed.lo>.001000001)return false;
  // Matching cardinal rays give the same angular progression, including
  // a diameter with signed zero cross product. Bound every intermediate
  // radius between the endpoint radii, plus centre shift and ray noise.
  const guard=1e-9+64*Number.EPSILON*Math.max(1,Math.abs(x),Math.abs(y),Math.abs(start.x),Math.abs(start.y),planned.hi);
  const error=Math.hypot(printed.x-planned.x,printed.y-planned.y)+
    Math.max(planned.hi-printed.lo,printed.hi-planned.lo)+guard;
  return error<=Math.min(.002,tolerance);
 }
 if(X!==x||Y!==y||start.x!==nominal.x||start.y!==nominal.y)return false;

 // Work relative to the common start to avoid subtracting absolute centres.
 // The compatible CAM profiles only certify partial turns up to 180 degrees.
 // Reject ambiguous diameters, major turns and near-zero or reversed sweeps.
 const dx=x-start.x,dy=y-start.y;
 if(Math.hypot(dx,dy)<.002)return false;
 function span(u,v){
  const first=Math.hypot(u,v),last=Math.hypot(dx-u,dy-v);
  const angle=Math.atan2(sense*(dx*v-dy*u),u*(u-dx)+v*(v-dy));
  if(!(first>=.05&&first<=1e6&&last>=.05&&last<=1e6&&angle>1e-8&&angle<Math.PI-1e-8))return null;
  return {angle,radius:Math.max(first,last),residual:Math.abs(first-last)};
 }
 const cam=span(i,j),nc=span(I,J);
 if(!cam||!nc||Math.max(cam.angle,nc.angle)>maxSweep*Math.PI/180||cam.residual>.000002||nc.residual>.0005)return false;

 // Pair both turns at equal fractional progress. Rotate from the nearer
 // common endpoint, so the fraction t is at most 1/2. Shifting the centre
 // by d changes that rotation by |(1 - R(t*angle))d|. The remaining angle
 // difference costs at most r*t*|delta|. Charge each entire endpoint radius
 // mismatch too, covering any radius between the two endpoint radii.
 const shift=2*Math.sin(nc.angle/4)*Math.hypot(I-i,J-j);
 const phase=cam.radius*Math.abs(nc.angle-cam.angle)/2;
 const guard=64*Number.EPSILON*Math.max(1,Math.abs(x),Math.abs(y),Math.abs(start.x),Math.abs(start.y),cam.radius,nc.radius);
 return shift+phase+cam.residual+nc.residual+guard<=Math.min(.001,tolerance);
}
