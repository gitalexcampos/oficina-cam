// XYZ milling only. A helix is an *authored* motion, never inferred by the
// generic arc fitter. A separate G1 path remains certified for controllers
// where circular interpolation with an axial component is not enabled.
const helixWordError=Math.sqrt(3)*.0005;
const helixInvalid=()=>Error('Hélice inválida. Confira o raio, o passo e a tolerância.');
const helixStale=()=>Error('Percurso helicoidal alterado. Recalcule a operação.');

export function helixPostEnabled(post='mach3'){
 return ['mach3','linuxcnc','grbl','mach4','fluidnc','masso','estlcam'].includes(post);
}
function helixAt(spec,t){
 const angle=spec.startAngle+(spec.clockwise?-1:1)*spec.sweep*t;
 return [spec.center[0]+spec.radius*Math.cos(angle),spec.center[1]+spec.radius*Math.sin(angle),
  t===1?spec.zEnd:spec.zStart+(spec.zEnd-spec.zStart)*t];
}
function helixSpecOk(a){
 return Array.isArray(a?.center)&&a.center.length===2&&a.center.every(Number.isFinite)&&
  [a.radius,a.startAngle,a.sweep,a.zStart,a.zEnd,a.tolerance].every(Number.isFinite)&&
  a.radius>=.001&&a.radius<=1e6&&a.sweep>0&&typeof a.clockwise==='boolean'&&a.tolerance>=.001;
}
function helixPointOk(point){return Array.isArray(point)&&point.length===3&&point.every(Number.isFinite);}
function helixDivisions(a){
 // The chord between two equally timed samples differs by at most
 // R*theta²/8 from the exact XY path. Z is affine. Reserve a separate
 // Euclidean budget for XYZ rounded to the controller's 0.001 mm grid.
 return Math.max(4,Math.ceil(a.sweep*Math.sqrt(a.radius/(8*(a.tolerance-helixWordError)))));
}
export function appendHelix(row,arcs,spec){
 if(!helixSpecOk(spec)||!Array.isArray(row)||!Array.isArray(arcs))throw helixInvalid();
 const {radius,clockwise,startAngle,zStart,zEnd,sweep}=spec;
 const tolerance=Math.min(.003,spec.tolerance);
 const halfTurns=Math.ceil(sweep/Math.PI-1e-12)||1;
 const count=helixDivisions({radius,sweep:Math.min(Math.PI,sweep),tolerance});
 if(!Number.isSafeInteger(count*halfTurns)||row.length+count*halfTurns>2000000)throw helixInvalid();
 const start=helixAt(spec,0);
 if(row.length){
  if(!helixPointOk(row.at(-1))||!(Math.hypot(...start.map((n,k)=>row.at(-1)[k]-n))<=.001))throw helixInvalid();
 }else row.push(start);
 // Splitting at half-turns avoids ambiguous full-circle words and allows
 // the endpoint of every full turn to be rounded independently of all
 // intermediate heights (no pitch accumulation).
 for(let i=0;i<halfTurns;i++){
  const a=i*Math.PI,b=i===halfTurns-1?sweep:(i+1)*Math.PI;
  const block={kind:'helix',start:row.length-1,center:spec.center.slice(),radius,clockwise,
   startAngle:startAngle+(clockwise?-a:a),sweep:b-a,tolerance,
   zStart:zStart+(zEnd-zStart)*(a/sweep),zEnd:b===sweep?zEnd:zStart+(zEnd-zStart)*(b/sweep)};
  const n=helixDivisions(block);
  for(let j=1;j<=n;j++)row.push(helixAt(block,j/n));
  block.end=row.length-1;
  arcs.push(block);
 }
 return row;
}

// Project the intended centre onto the perpendicular bisector of the two
// rounded endpoints. Repeated half-turns share a centre. For partial turns
// use the nearest centre and retain G1 if the representation drifts too far.
function helixNative(a,first,last,desired,start,end,tolerance){
 const x=last[0]-first[0],y=last[1]-first[1],length2=x*x+y*y;
 if(length2<.002**2)return null;
 const mid=[(first[0]+last[0])/2,(first[1]+last[1])/2];
 const shift=((mid[0]-desired[0])*x+(mid[1]-desired[1])*y)/length2;
 const fitted=Math.abs(Math.PI-a.sweep)<1e-10?mid:[desired[0]+x*shift,desired[1]+y*shift];
 const center=fitted.map((v,k)=>first[k]+Number((v-first[k]).toFixed(6)));
 const radius=Math.hypot(first[0]-center[0],first[1]-center[1]);
 if(radius<.05||Math.abs(Math.hypot(last[0]-center[0],last[1]-center[1])-radius)>.000002)return null;
 const phase=point=>Math.atan2(point[1]-center[1],point[0]-center[0]);
 const diff=(phase(last)-phase(first))*(a.clockwise?-1:1);
 const sweep=diff>0?diff:diff+2*Math.PI;
 if(Math.abs(a.sweep-sweep)>.05||sweep<1e-5)return null;
 // End-angle errors bound the phase deviation at *all* parameters since
 // both motions interpolate angle linearly. Include centre and radius
 // drift, six-decimal IJ and the independent axial endpoint error.
 const initial=Math.atan2(start[1]-desired[1],start[0]-desired[0]);
 const err0=Math.atan2(Math.sin(phase(first)-initial),Math.cos(phase(first)-initial));
 const err1=err0+(a.clockwise?-1:1)*(sweep-a.sweep);
 const xy=Math.hypot(center[0]-desired[0],center[1]-desired[1])+
  Math.hypot(radius-a.radius,Math.sqrt(radius*a.radius)*Math.max(Math.abs(err0),Math.abs(err1)))+.000002;
 const maxDeviation=Math.hypot(xy,Math.max(Math.abs(first[2]-start[2]),Math.abs(last[2]-end[2])));
 if(maxDeviation>tolerance)return null;
 return {kind:'helix',start:a.start,end:a.end,plane:'G17',center,clockwise:a.clockwise,radius,sweep,
  startPoint:first,endPoint:last,tolerance,maxDeviation};
}

export function validateHelixRow(result,index,origin,toWork,round){
 const row=result.paths[index],source=result.pathArcs?.[index];
 if(!Array.isArray(row)||!Array.isArray(source)||!source.length||!helixPointOk(origin?.position))throw helixStale();
 if(origin.axes){
  const [u,v,w]=origin.axes;
  if(origin.axes.length!==3||![u,v,w].every(helixPointOk)||u[2]!==0||v[2]!==0||
     w[0]!==0||w[1]!==0||w[2]!==1||u[0]!==v[1]||u[1]!==-v[0]||Math.abs(Math.hypot(...u)-1)>1e-12)throw helixStale();
 }
 const accepted=[],feeds=result.pathSegmentFeeds?.[index];
 let previous=-1;
 for(const a of source){
  if(a?.kind!=='helix'||!helixSpecOk(a)||a.sweep>Math.PI+1e-10||a.tolerance>.003||
     !Number.isInteger(a.start)||a.start<0||a.start<previous||!Number.isInteger(a.end)||
     a.end>=row.length||a.end-a.start!==helixDivisions(a))throw helixStale();
  const n=a.end-a.start;
  const chord=a.radius*(a.sweep/n)**2/8;
  let constantFeed=true;
  for(let j=0;j<=n;j++){
   const point=row[a.start+j];
   if(!helixPointOk(point))throw helixStale();
   const nominal=helixAt(a,j/n);
   const delta=point.map((v,k)=>v-nominal[k]);
   const error=Math.hypot(...delta);
   if(error>(j===0?.001:1e-8))throw helixStale();
   // Only the initial endpoint can be provided by the preceding lead.
   if(error+chord+helixWordError>a.tolerance+1e-9){
    const ideal=toWork(nominal,origin),actual=round(toWork(point,origin));
    if(Math.hypot(...actual.map((v,k)=>v-ideal[k]))+chord>a.tolerance+1e-9)throw helixStale();
   }
   if(j>1&&feeds?.[a.start+j]!==feeds?.[a.start+1])constantFeed=false;
  }
  const first=round(toWork(row[a.start],origin)),last=round(toWork(row[a.end],origin));
  const desired=toWork([...a.center,a.zStart],origin);
  const arc=constantFeed&&helixNative(a,first,last,desired,toWork(helixAt(a,0),origin),
                                  toWork(helixAt(a,1),origin),a.tolerance);
  if(arc)accepted.push(arc);
  previous=a.end;
 }
 return accepted;
}
