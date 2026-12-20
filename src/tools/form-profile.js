// The meridian is measured from the bottom of the cutting edge. A lower
// bearing changes the physical tip datum, never the stored drawing. Each
// bulge belongs to the outgoing segment in (radius, Z), as in DXF.
const formPointsError=()=>Error('Defina de 2 a 256 pontos, da ponta em Z0 até o fim do corte útil.');
const formShapeError=()=>Error('O perfil deve subir sem reentrâncias, cruzamentos ou pontos repetidos.');
const formArcError=()=>Error('Arco inválido. Reduza a curvatura para manter o raio e a altura crescentes.');
const formRefError=()=>Error('Escolha um ponto de compensação na aresta de corte.');
const badBearing=()=>Error('Confira o diâmetro e a altura do rolamento e sua posição acima ou abaixo do corte.');
const badFormArc=()=>Error('O arco não pode voltar em Z nem cruzar o eixo da fresa.');

function formEdges(a,b,allow){
 const dr=b.r-a.r,dz=b.z-a.z;
 if(!allow&&dr<0)throw formShapeError();
 if(dz<0||!b.r||Math.hypot(dr,dz)<1e-7)
  throw allow?Error('As alturas devem subir da ponta para a haste, sem pontos repetidos.'):formShapeError();
 if(!a.bulge)return [{a,b}];
 // Even a rising chord can conceal a Z reversal, an axial crossing, or a
 // radial extremum. Both tangent directions must have non-negative Z.
 const g=a.bulge,sweep=4*Math.atan(g),half=Math.abs(sweep)/2,angle=Math.atan2(dz,dr);
 if(!allow&&(!dr||!dz||half>Math.min(angle,Math.PI/2-angle)+1e-12))throw formArcError();
 if(!dz||half>Math.min(angle,Math.PI-angle)+1e-12)throw badFormArc();
 const k=(1/g-g)/4,center={r:(a.r+b.r)/2-dz*k,z:(a.z+b.z)/2+dr*k};
 const radius=Math.hypot(a.r-center.r,a.z-center.z);
 if(!(radius>0&&radius<=1e8))throw allow?badFormArc():formArcError();
 const arc={center,radius};
 // Decompose only the evaluator. The original arc and editable points are
 // preserved exactly. Both coordinates are monotone on each subarc.
 if(allow&&Math.abs(angle-Math.PI/2)<half-1e-12){
  const first=Math.PI/2-angle+sweep/2;
  const peak={r:center.r+Math.sign(g)*radius,z:center.z,bulge:Math.tan((sweep-first)/4)};
  if(!(peak.r>0&&peak.r<=1000&&peak.z>a.z&&peak.z<b.z))throw badFormArc();
  return [{a,b:peak,...arc,sweep:first},{a:peak,b,...arc,sweep:sweep-first}];
 }
 return [{a,b,...arc,sweep}];
}

// Evaluate one coordinate relative to the endpoint closest to the circle's
// centre on the output axis. Rationalizing the difference of square roots
// retains shallow arcs and tangent ends on both rising and falling radii.
function formCoordinate(edge,key,value){
 const {a,b,center}=edge,out=key==='r'?'z':'r';
 const start=a[key]<=b[key]?a:b,end=start===a?b:a;
 if(value<=start[key])return start[out];
 if(value>=end[key])return end[out];
 if(!center)return a[out]+(b[out]-a[out])*((value-a[key])/(b[key]-a[key]));
 const sign=(key==='r'?-Math.sign(b.r-a.r):1)*Math.sign(a.bulge);
 const p=Math.abs(a[out]-center[out])<=Math.abs(b[out]-center[out])?a:b;
 const base=Math.abs(p[out]-center[out]),delta=value-p[key];
 const n=Math.max(0,delta*(2*(center[key]-p[key])-delta));
 return n===0?p[out]:p[out]+sign*n/(Math.sqrt(base*base+n)+base);
}

function formReferenceOnEdge(point,flatRadius,segments){
 if(!Number.isFinite(point?.r)||!Number.isFinite(point.z)||point.r<0||point.z<0)return false;
 if(point.z===0&&point.r<=flatRadius)return true;
 const {r,z}=point;
 return segments.some(edge=>{
  const {a,b}=edge;
  if(r<Math.min(a.r,b.r)||r>Math.max(a.r,b.r)||z<a.z||z>b.z)return false;
  return b.r!==a.r&&Math.abs(formCoordinate(edge,'r',r)-z)<=1e-7||
         b.z>a.z&&Math.abs(formCoordinate(edge,'z',z)-r)<=1e-7;
 });
}

function formMount(input,radius,height,flatRadius){
 const positive=value=>Number.isFinite(value)&&value>0&&value<=2000;
 let neck,bearing;
 if(input.neck!==undefined){
  const n=input.neck;
  if(!positive(n?.diameter)||n.diameter>radius*2+1e-9||!positive(n.height))
   throw Error('O pescoço deve ter altura positiva e diâmetro de até o diâmetro máximo de corte.');
  neck={diameter:n.diameter,height:n.height};
 }
 if(input.bearing!==undefined){
  const b=input.bearing;
  if(!positive(b?.diameter)||!positive(b.height)||!['lower','upper'].includes(b.position)||
     b.position==='lower'&&flatRadius<=0)throw badBearing();
  bearing={position:b.position,diameter:b.diameter,height:b.height};
 }
 const cutLow=bearing?.position==='lower'?bearing.height:0,cutHigh=cutLow+height;
 const assemblyHeight=cutHigh+(bearing?.position==='upper'?bearing.height:0)+(neck?.height??0);
 if(assemblyHeight>2000)throw Error('O comprimento livre deve cobrir o corte, o pescoço e o rolamento.');
 return {cutLow,cutHigh,assemblyHeight,assemblyRadius:Math.max(radius,(bearing?.diameter??0)/2,(neck?.diameter??0)/2),neck,bearing};
}

export function formMillProfile(input){
 if(!Array.isArray(input?.points)||input.points.length<2||input.points.length>256)throw formPointsError();
 if(input.allowUndercut!==undefined&&typeof input.allowUndercut!=='boolean')throw formShapeError();
 const allow=input.allowUndercut===true;
 const vertices=Array.from(input.points,(p,i)=>{
  if(!p||!Number.isFinite(p.r)||!Number.isFinite(p.z)||p.r<0||p.r>1000||p.z<0||p.z>2000||!i&&p.z!==0)
   throw formPointsError();
  if(p.bulge!==undefined&&(!Number.isFinite(p.bulge)||p.bulge&&i===input.points.length-1))throw allow?badFormArc():formArcError();
  return p.bulge?{r:p.r,z:p.z,bulge:p.bulge}:{r:p.r,z:p.z};
 });
 const height=vertices.at(-1).z;
 if(!(height>0))throw formPointsError();
 const segments=vertices.slice(1).flatMap((p,i)=>{
  const a=vertices[i],prior=vertices[i-1];
  // The bottom face already extends from the axis to the first vertex.
  // Backtracking along that face would create a zero-thickness rim.
  if(a.z===p.z&&(a.z===0&&p.r<a.r||prior&&a.z===prior.z&&(a.r-prior.r)*(p.r-a.r)<0))
   throw Error('Não inverta o sentido de um degrau na mesma altura.');
  return formEdges(a,p,allow);
 });
 const undercut=segments.some(({a,b})=>a.r>b.r);
 const radius=Math.max(...segments.map(({a,b})=>Math.max(a.r,b.r)));
 // Include both radii of every step. The minimum is a conservative lower
 // bound for an open passage; the maximum is the collision envelope.
 function extremum(low,high,max){
  let current=max?0:Infinity;
  const pick=max?Math.max:Math.min;
  if(low>high||high<0||low>height)return 0;
  for(const edge of segments){
   const {a,b}=edge;
   if(b.z<low)continue;
   if(a.z>high)break;
   if(a.z===b.z)current=pick(current,a.r,b.r);
   else{
    const at=(b.r>=a.r)===max?Math.min(high,b.z):Math.max(low,a.z);
    current=pick(current,formCoordinate(edge,'z',at));
   }
  }
  return current===Infinity?0:current;
 }
 const maxRadiusBetween=(lo,hi)=>extremum(lo,hi,true),minRadiusBetween=(lo,hi)=>extremum(lo,hi,false);
 // A radial query can encounter several independent lobes separated by
 // intact wood. A lower envelope alone would incorrectly erase the roof.
 function axialIntervalsAtRadius(d){
  const intervals=[];
  if(!Number.isFinite(d)||d<0||d>radius)return intervals;
  for(const edge of segments){
   const {a,b}=edge;
   if(d>a.r&&d>b.r)continue;
   const lo=d>a.r?formCoordinate(edge,'r',d):a.z,hi=d>b.r?formCoordinate(edge,'r',d):b.z;
   const last=intervals.at(-1);
   if(last&&lo<=last[1])last[1]=Math.max(last[1],hi);
   else intervals.push([lo,hi]);
  }
  return intervals;
 }
 // Preserve the fast monotone path for ordinary forms in full-area stock
 // simulation. For undercuts use the first intersection and the outermost
 // radius at a shoulder; neither defines permission to retract.
 function lookup(key,value){
  let lo=0,hi=segments.length-1;
  while(lo<hi){
   const mid=(lo+hi)>>1,end=segments[mid].b[key];
   if(value>end||key==='z'&&value===end)lo=mid+1;
   else hi=mid;
  }
  return formCoordinate(segments[lo],key,value);
 }
 function radiusAtHeight(z){
  const h=Math.max(0,Math.min(height,z));
  return undercut||h===height?maxRadiusBetween(h,h):lookup('z',h);
 }
 const flatRadius=radiusAtHeight(0);
 const offset=d=>d<=flatRadius?0:undercut?(axialIntervalsAtRadius(Math.min(d,radius))[0]?.[0]??Infinity):lookup('r',Math.min(d,radius));
 const mount=formMount(input,radius,height,flatRadius),lateral=!!(undercut||mount.neck||mount.bearing);
 let referenceRadius,referenceHeight;
 switch(input.reference){
  case 'center':referenceRadius=0;referenceHeight=0;break;
  case 'tip':referenceRadius=flatRadius;referenceHeight=0;break;
  case 'max':referenceRadius=radius;referenceHeight=offset(radius);break;
  case 'bearing':
   if(!mount.bearing)throw badBearing();
   referenceRadius=mount.bearing.diameter/2;
   referenceHeight=mount.bearing.position==='lower'?0:height;
   break;
  case 'point':
   if(!formReferenceOnEdge(input.point,flatRadius,segments))throw formRefError();
   referenceRadius=input.point.r;referenceHeight=input.point.z;break;
  default:throw formRefError();
 }
 // Display only. Never use a straight interpolation between these rings
 // for cutter contact or clearance. Same-Z rings describe a shoulder.
 const sections=[[0,vertices[0].r]];
 for(const {a,b,center,sweep} of segments){
  if(center){
   const count=Math.ceil(Math.abs(sweep)/(Math.PI/48));
   for(let i=1;i<count;i++){
    const angle=sweep*i/count,s=Math.sin(angle),v=-2*Math.sin(angle/2)**2;
    const dr=a.r-center.r,dz=a.z-center.z;
    sections.push([a.z+dr*s+dz*v,a.r+dr*v-dz*s]);
   }
  }
  sections.push([b.z,b.r]);
 }
 return {form:true,radius,height,flatRadius,vertices,segments,sections,sectionHeights:sections.map(([z])=>z),
  ...mount,undercut,lateral,referenceRadius,referenceHeight,radiusAtHeight,offset,maxRadiusBetween,minRadiusBetween,axialIntervalsAtRadius};
}

// Chamfer compensation assumes one straight flank from the physical tip.
// Inspect the exact meridian, not its display tessellation. A split straight
// line, a flat at Z0 or a cylindrical land above the flank are equivalent.
export function formChamferFlank(profile){
 const invalid=()=>Error('O Chanfro 2D exige um flanco cônico reto, sem reentrância, pescoço ou rolamento.');
 if(profile.lateral)throw invalid();
 const {flatRadius:tipRadius,radius,segments}=profile;
 let height=0,slope=0;
 for(const {a,b,center} of segments){
  if(center)throw invalid();
  if(b.z===0)continue;
  if(a.r===radius&&b.r===radius)continue;
  if(b.r<=a.r||b.z<=a.z)throw invalid();
  if(!slope)slope=(b.r-a.r)/(b.z-a.z);
  if(Math.abs(b.r-tipRadius-b.z*slope)>1e-8)throw invalid();
  height=b.z;
 }
 if(!(height>0&&slope>0&&Number.isFinite(slope)))throw invalid();
 return {tipRadius,radius,slope,height,angle:Math.atan(slope)*360/Math.PI};
}

// A 3-axis contact needs a convex lower meridian. A non-decreasing radius
// alone is insufficient: a decreasing tangent angle would invalidate the
// continuous sweep proof. Work on the exact lines/arcs, never display rings.
// A positive shell is a Euclidean dilation, with the datum lowered by shell.
// Straight edges translate along their normal, arcs grow and sharp joins
// acquire a circular fillet (including the tip and the outer cylindrical rim).
export function formContactProfile(profile,shell=0){
 const invalid=()=>Error('O acabamento 3D exige um perfil convexo, sem reentrâncias, pescoço ou rolamento. Confira os segmentos da ponta até a haste.');
 if(profile.lateral||!Number.isFinite(shell)||shell<0)throw invalid();
 const halfPi=Math.PI/2,pieces=[];
 let previous=0,maxArcRadius=profile.radius+shell,maxLineSlope=0;
 function shifted(v,theta){
  return {r:v.r+shell*Math.sin(theta),z:v.z+shell*(1-Math.cos(theta))};
 }
 function append(a,b,start,end,center,radius){
  if(b.r<=a.r)return;
  const slope=(b.z-a.z)/(b.r-a.r);
  if(center){
   // formCoordinate only needs the sign of the bulge on a known arc.
   a.bulge=1;
   maxArcRadius=Math.max(maxArcRadius,radius);
  }else{
   if(!Number.isFinite(slope))throw invalid();
   maxLineSlope=Math.max(maxLineSlope,slope);
  }
  pieces.push({a,b,start,end,center,radius,slope});
 }
 function corner(v,theta){
  if(shell>0&&theta>previous)append(shifted(v,previous),shifted(v,theta),previous,theta,{r:v.r,z:v.z+shell},shell);
 }
 for(const edge of profile.segments){
  const {a,b,center,sweep=0}=edge,angle=Math.atan2(b.z-a.z,b.r-a.r);
  if(sweep<0||angle-sweep/2<previous-1e-12||angle+sweep/2>halfPi+1e-12)throw invalid();
  const start=Math.max(previous,Math.min(halfPi,angle-sweep/2)),end=Math.max(start,Math.min(halfPi,angle+sweep/2));
  corner(a,start);
  if(b.z>0)append(shifted(a,start),shifted(b,end),start,end,center&&{r:center.r,z:center.z+shell},center&&edge.radius+shell);
  previous=end;
 }
 corner(profile.vertices.at(-1),halfPi);
 const radius=profile.radius+shell,flatRadius=profile.flatRadius;
 function locate(key,value){
  let lo=0,hi=pieces.length-1;
  while(lo<hi){
   const mid=(lo+hi)>>1,e=pieces[mid];
   if(value>(key==='r'?e.b.r:e.end))lo=mid+1;
   else hi=mid;
  }
  return pieces[lo];
 }
 function supportRadius(norm){
  if(norm<=0)return flatRadius;
  if(!Number.isFinite(norm)||!pieces.length)return radius;
  const theta=Math.atan(norm),edge=locate('theta',theta);
  if(theta>=edge.end)return edge.b.r;
  if(theta<=edge.start||!edge.center)return edge.a.r;
  // Evaluate relative to the starting point for very shallow arcs.
  const dr=2*edge.radius*Math.cos((theta+edge.start)/2)*Math.sin((theta-edge.start)/2);
  return Math.min(edge.b.r,edge.a.r+dr);
 }
 const offset=r=>r<=flatRadius||!pieces.length?0:formCoordinate(locate('r',r),'r',r);
 function contactSlope(r){
  if(r<=flatRadius)return 0;
  if(r>radius)return Infinity;
  const edge=locate('r',r);
  if(!edge.center)return edge.slope;
  const radial=Math.max(0,r-edge.center.r),vertical=edge.center.z-formCoordinate(edge,'r',r);
  return vertical>0?radial/vertical:Infinity;
 }
 // An inflated oracle is not a physical tool. Do not expose the original
 // inverse, display rings or axial sections as if they included the shell.
 const contact={radius,flatRadius,offset,peakHeight:offset(radius),supportRadius,contactSlope,maxArcRadius,maxLineSlope};
 return shell>0?contact:{...profile,...contact};
}

// Imported projects and library entries retain only the editable drawing,
// registration point and mounted components. Derived geometry is rebuilt.
export function normalizeFormProfile(input){
 const {vertices,referenceRadius,referenceHeight,neck,bearing}=formMillProfile(input);
 return {points:vertices,reference:input.reference,...(input.reference==='point'?{point:{r:referenceRadius,z:referenceHeight}}:{}),
  ...(input.allowUndercut?{allowUndercut:true}:{}),...(neck?{neck}:{}),...(bearing?{bearing}:{})};
}
