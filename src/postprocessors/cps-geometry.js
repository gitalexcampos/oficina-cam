// Narrow fallback for a verified G2/G3 block in incremental XY mode. The
// caller checks the actual G code, feed, modes, tool and other machine state.
// The only permitted change is nearest-micron formatting. Split arcs must
// be checked from the previous *printed* point and the previous CAM point.
const grid=v=>Number(v.toFixed(3));

// Replay in millimetres. Only the known 4-place inch grids may round the
// nominal XYZ events. Arbitrary scripts have no such contract and must
// preserve the supplied coordinates to nine inch places.
export function inchReplaySections(sections,dialect,context,maxSweep,fail){
 const known=dialect==='mach3mill'||dialect==='grbl',digits=known?4:9;
 const feedDigits=dialect==='mach3mill'?1:dialect==='grbl'?2:9;
 const limits=context.inchLimits;
 const quantize=(v,places)=>Number((Number((v/25.4).toFixed(places))*25.4).toPrecision(15));
 return sections.map(section=>{
  // An unknown work zero allows a span check only. If a measured zero
  // exists, each printed Z must fit that same absolute reference.
  let lo=context.zeroZ??limits?.minZ,hi=context.zeroZ??limits?.maxZ;
  const nominal={},printed={},axes=['x','y','z'];
  const tolerance=Number.isFinite(section.toleranceMM)?section.toleranceMM:0;
  const events=section.events.map(event=>{
   const e={...event},arc=e.type==='cw'||e.type==='ccw';
   if(e.a!==undefined||e.type==='index'||e.type==='inverseOn')fail('G20 · XYZ');
   if(e.feed!==undefined){
    e.feed=quantize(event.feed,feedDigits);
    if(!(e.feed>0)||Math.abs(e.feed-event.feed)>event.feed*.01+1e-9||
       e.feed>(context.maxFeed??1e6)+1e-9)fail('G20 · F precision');
   }
   for(const k of ['x','y','z','i','j'])if(e[k]!==undefined)e[k]=quantize(event[k],digits);
   if(limits&&e.z!==undefined){
    lo=Math.max(lo,limits.minZ-e.z);hi=Math.min(hi,limits.maxZ-e.z);
    if(lo>hi+1e-9)fail('G20 · Z travel');
   }
   const errors=axes.map(k=>(e[k]??printed[k]??0)-(event[k]??nominal[k]??0));
   const error=Math.hypot(...errors);
   const atSafeZ=event.z===section.values.safeZ;
   if(error>3e-8&&(context.hasFixtures||error>Math.min(.0022,tolerance))||
       e.z!==undefined&&['rapid','retract'].includes(e.type)&&e.z<event.z-1e-9||
       atSafeZ&&Math.abs(e.z-event.z)>3e-8)fail('G20 · XYZ precision');
   if(axes.some(k=>event[k]!==undefined&&event[k]!==nominal[k])&&
      axes.every(k=>e[k]===undefined||e[k]===printed[k]))fail('G20 · collapsed move');
   if(arc&&(!known||!inchArc(nominal,event,printed,e,maxSweep,context.hasFixtures,tolerance))){
    if(!axes.every(k=>Math.abs((nominal[k]??0)-(printed[k]??0))<1e-9&&Math.abs((e[k]??0)-(event[k]??0))<1e-9)||
       Math.abs(event.i-e.i)>1e-9||Math.abs(event.j-e.j)>1e-9)fail('G20 · arc precision');
   }
   for(const k of axes)if(e[k]!==undefined){nominal[k]=event[k];printed[k]=e[k];}
   return e;
  });
  return {...section,events,values:{...section.values,safeZ:quantize(section.values.safeZ,digits)}};
 });
}

// Bound the displacement over the entire turn: centre shift + initial ray
// shift + phase drift + endpoint radius mismatch. Never spend more than
// the unused arc budget supplied by the CAM.
function inchArc(a,b,c,d,maxSweep,fixtures,tolerance){
 if(fixtures||b.plane!=='xy'||b.helical||a.z!==b.z||c.z!==d.z||!(b.cpsArcTolerance>0))return false;
 const sense=b.type==='cw'?-1:1;
 function turn(start,end){
  const {i,j}=end,dx=end.x-start.x,dy=end.y-start.y;
  const angle=Math.atan2(sense*(dx*j-dy*i),i*(i-dx)+j*(j-dy));
  const r=Math.hypot(i,j),last=Math.hypot(dx-i,dy-j);
  return {r,error:Math.abs(r-last),angle:Math.abs(angle)===Math.PI?Math.PI:angle};
 }
 const u=turn(a,b),v=turn(c,d);
 if(!(Math.min(u.r,v.r)>=.05&&Math.min(u.angle,v.angle)>1e-8&&
    Math.max(u.angle,v.angle)<=Math.min(180,maxSweep)*Math.PI/180+1e-12&&u.error<=.000002&&v.error<=.00254))return false;
 const shift=Math.hypot(a.x+b.i-c.x-d.i,a.y+b.j-c.y-d.j,a.z-c.z);
 const drift=shift+Math.hypot(b.i-d.i,b.j-d.j)+Math.max(u.r,v.r)*Math.abs(u.angle-v.angle)+u.error+v.error;
 return drift+1e-9<=Math.min(.005,tolerance,b.cpsArcTolerance);
}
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
