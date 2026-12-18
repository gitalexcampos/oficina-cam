// Project the portions strictly above the protected plane. Facets exactly on
// the floor are machinable, as in createAdaptiveGeometry(). Edges crossing
// the plane contribute their interpolated XY points, including vertical walls.
function protectedHull(model,cutoff){
 const points=[];
 for(const triangle of model.triangles){
  if(Math.max(triangle[2],triangle[5],triangle[8])<=cutoff+1e-9)continue;
  if(points.length>800000)return null;
  for(let i=0;i<9;i+=3){
   const next=(i+3)%9,z=triangle[i+2],endZ=triangle[next+2];
   if(z>=cutoff)points.push([triangle[i],triangle[i+1]]);
   if((z<cutoff)===(endZ<cutoff))continue;
   const t=(cutoff-z)/(endZ-z);
   points.push([triangle[i]+t*(triangle[next]-triangle[i]),triangle[i+1]+t*(triangle[next+1]-triangle[i+1])]);
  }
 }
 if(points.length<3)return null;
 points.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 const chain=(start,step)=>{
  const line=[];
  for(let i=start;i>=0&&i<points.length;i+=step){
   const c=points[i];
   while(line.length>1){
    const a=line.at(-2),b=line.at(-1);
    if((b[0]-a[0])*(c[1]-a[1])>(b[1]-a[1])*(c[0]-a[0]))break;
    line.pop();
   }
   line.push(c);
  }
  line.pop();
  return line;
 };
 const hull=chain(0,1).concat(chain(points.length-1,-1));
 return hull.length>=3?hull:null;
}

function directions(hull,step){
 const angles=[0,Math.PI/2,Math.PI,3*Math.PI/2,2*Math.PI];
 for(let i=0;i<hull.length;i++){
  const a=hull[i],b=hull[(i+1)%hull.length];
  const angle=Math.atan2(a[0]-b[0],b[1]-a[1]);
  if(Math.abs(angle)>1e-7)angles.push(angle<0?angle+2*Math.PI:angle);
 }
 angles.sort((a,b)=>a-b);
 const result=[];
 let previous=0;
 for(const angle of angles){
  if(angle-previous<1e-7)continue;
  const parts=Math.ceil((angle-previous)/step);
  for(let i=0;i<parts;i++){
   const theta=previous+(angle-previous)*i/parts;
   result.push([Math.cos(theta),Math.sin(theta)]);
  }
  previous=angle;
 }
 return result;
}

function intersection(a,b,field){
 const [x,y]=a.normal,[u,v]=b.normal,det=x*v-y*u;
 return [(a[field]*v-b[field]*y)/det,(b[field]*x-a[field]*u)/det];
}

// Predict the inward increment of each revolution. The material left behind
// a previous support lies at least one tool radius inside that support. At
// the requested immersion angle, project the leading contact point onto this
// and neighboring support normals. The front can advance farther around a
// convex corner than along a straight wall. Each projected bound is affine
// in the previous revolution's progress. This prediction is only a proposal:
// actual rounded segments must still pass the continuous engagement check.
function revolutionStops(supports,vertices,radius,stride){
 const phi=Math.acos(Math.max(-1,1-stride/radius));
 const cosPhi=Math.cos(phi),sinPhi=Math.sin(phi);
 const cosLimit=Math.cos((Math.PI-phi)/2);
 const choices=supports.map((support,i)=>{
  const start=vertices[(i+vertices.length-1)%vertices.length];
  const [x,y]=support.normal,options=[];
  for(let j=0;j<Math.min(20,vertices.length);j++){
   const neighbor=supports[(i+j)%supports.length];
   const [u,v]=neighbor.normal;
   const cosine=x*u+y*v,sine=x*v-y*u;
   if(cosine<cosLimit)break;
   const outer=start.outer[0]*u+start.outer[1]*v;
   const inner=start.inner[0]*u+start.inner[1]*v;
   const travel=outer-inner;
   if(travel<1e-5)continue;
   const bite=radius*(1-cosPhi*cosine+sinPhi*sine);
   options.push({
    intercept:(outer-neighbor.outer+bite)/travel,
    slope:(neighbor.outer-neighbor.inner)/travel
   });
  }
  return options;
 });
 const stops=[0];
 while(stops.at(-1)<1-1e-9){
  const current=stops.at(-1);
  let next=1;
  for(const options of choices){
   let best=0;
   for(const option of options)best=Math.max(best,option.intercept+option.slope*current);
   next=Math.min(next,best);
  }
  if(next<=current||stops.length>=500||vertices.length*(stops.length+1)>250000)return null;
  stops.push(next);
 }
 return stops;
}

function envelopeSupports(hull,bounds,air,rim,error,angleLimit){
 const step=Math.min(angleLimit,2*Math.acos(rim/(rim+error)));
 if(!(step>=.0001))return null;
 const normals=directions(hull,step),supports=[];
 if(normals.length>8192)return null;
 // The supporting vertex moves counterclockwise as the normal rotates.
 let vertex=0;
 for(let i=1;i<hull.length;i++)if(hull[i][0]>hull[vertex][0])vertex=i;
 for(const normal of normals){
  const [x,y]=normal;
  const outer=(x<0?bounds.min[0]:bounds.max[0])*x+(y<0?bounds.min[1]:bounds.max[1])*y+air;
  const projection=point=>x*point[0]+y*point[1];
  while(projection(hull[(vertex+1)%hull.length])>projection(hull[vertex]))vertex=(vertex+1)%hull.length;
  const inner=projection(hull[vertex])+rim;
  if(inner>outer)return null;
  supports.push({normal,outer,inner,contact:hull[vertex]});
 }
 return supports;
}

// Removing a support expands the circumscribed polygon. Only omit it if
// the new corner is within tolerance of BOTH original offset envelopes.
// A hull vertex within the enlarged radius is a sufficient witness. Convexity
// bounds the interpolated edges as well as the two endpoint polygons.
function compactSupports(source,bounds,air,rim,limit){
 const result=[];
 let i=0;
 while(i<source.length){
  const first=source[i];
  result.push(first);
  let j=i+1;
  while(j<source.length&&j-i<32){
   const next=source[(j+1)%source.length];
   const [u,v]=next.normal;
   if(first.normal[0]*u+first.normal[1]*v<Math.SQRT1_2)break;
   const [x,y]=intersection(first,next,'outer');
   const dx=Math.max(bounds.min[0]-x,0,x-bounds.max[0]);
   const dy=Math.max(bounds.min[1]-y,0,y-bounds.max[1]);
   if(Math.hypot(dx,dy)>air+limit)break;
   const inner=intersection(first,next,'inner');
   let nearHull=false;
   for(let k=i;k<=j;k++){
    const contact=source[k].contact;
    if(Math.hypot(inner[0]-contact[0],inner[1]-contact[1])<=rim+limit){
     nearHull=true;
     break;
    }
   }
   if(!nearHull)break;
   j++;
  }
  i=j;
 }
 return result;
}

function envelopeVertices(supports){
 return supports.map((a,i)=>{
  const b=supports[(i+1)%supports.length];
  return {outer:intersection(a,b,'outer'),inner:intersection(a,b,'inner')};
 });
}

// Interpolate the stock and the protected hull in support coordinates. Adjacent
// points share a supporting line, so the interpolation also protects the hull
// between vertices. The caller checks rounded chords against the actual model
// and evolving swept stock, then handles residual concavities separately.
export function adaptiveEnvelopeSpiral({model,cutoff,bounds,radius,clearance,radialEngagement,tolerance,snap,advanceFactor}){
 if(!(advanceFactor>0&&radialEngagement>0&&tolerance>0&&clearance>=radius&&radius>0))return null;
 const hull=protectedHull(model,cutoff);
 if(!hull)return null;
 const air=radius+.02,rim=clearance+.002;
 const error=Math.min(tolerance*.3,.04);
 const supports=envelopeSupports(hull,bounds,air,rim,error,Math.PI/6);
 if(!supports)return null;
 const full=envelopeVertices(supports);
 const stops=revolutionStops(supports,full,radius,radialEngagement*advanceFactor);
 if(!stops)return null;
 // G61 exact stop makes even a very short redundant segment expensive.
 // Simplify intermediate turns only. The original final lap controls the
 // actual wall position, and also seeds subsequent stock-front corrections.
 const limit=tolerance-.003;
 const sparse=limit>error?envelopeSupports(hull,bounds,air,rim,limit,Math.PI/4):null;
 const vertices=sparse?envelopeVertices(compactSupports(sparse,bounds,air,rim,limit)):full;
 const points=[];
 const append=point=>{
  const last=points.at(-1);
  if(!last||last[0]!==point[0]||last[1]!==point[1])points.push(point);
 };
 for(let turn=0;turn<stops.length-1;turn++){
  for(let i=0;i<vertices.length;i++){
   const {outer,inner}=vertices[i];
   const t=stops[turn]+(stops[turn+1]-stops[turn])*i/vertices.length;
   append(outer.map((start,axis)=>snap(start+t*(inner[axis]-start),axis)));
  }
 }
 append(full[0].inner.map(snap));
 const firstOnRim=points.at(-1);
 for(let i=1;i<full.length;i++)append(full[i].inner.map(snap));
 append(firstOnRim);
 return points.length>=4?points:null;
}
