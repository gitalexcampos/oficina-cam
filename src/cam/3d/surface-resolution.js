// Tolerance-driven cutter contact against the source STL, with no fine XY raster.
// Facet contact is concave for all supported convex cutter profiles. The maximum
// over a moving cutter/facet occurs at a motion endpoint or a facet edge: at an
// interior contact, the t derivative is facetGradient·motionXY - motionZ. A
// nonzero derivative reaches an endpoint/edge; a zero derivative is a plateau
// that also reaches one. Thus the continuous sweep cannot miss a narrow peak.
import {createParallelSurface} from './parallel-kernel.js';
import {cutterProfile,validateForm3D} from '../../tools/cutter.js';
import {createCADRadialOracle} from './cad-surface-contact.js';
import {stockMargins} from '../../geometry/stock.js';
import {restrictArea} from '../2d/area.js';
import {fitSurfaceArcs} from './surface-arcs.js';
import {orderParallelPaths} from './parallel-order.js';
import {parallelFrame,parallelScanBounds,parallelScanInterval} from './parallel-frame.js';

function surfacePointSegment(point,a,b){const x=b[0]-a[0],y=b[1]-a[1],q=x*x+y*y,t=q?Math.max(0,Math.min(1,((point[0]-a[0])*x+(point[1]-a[1])*y)/q)):0;return {distance:Math.hypot(point[0]-a[0]-t*x,point[1]-a[1]-t*y),t};}
function surfaceBoxGap(a,b){return Math.hypot(Math.max(a.minX-b.maxX,b.minX-a.maxX,0),Math.max(a.minY-b.maxY,b.minY-a.maxY,0));}
function surfaceToolSupport(p,profile,gx,gy){
 const norm=Math.hypot(gx,gy);
 if(!norm)return {dx:0,dy:0,height:0,offset:0};
 let radius=profile.radius;
 // The supporting contact on a toroidal end is the flat core plus a
 // translated circular quadrant. A frustum supports a plane on one of its
 // two rims, depending on whether the wall is steeper than the flank.
 if(p.tool==='barrel'||p.tool==='form')radius=profile.supportRadius(norm);
 else if(p.tool==='bull')radius=profile.flatRadius+p.cornerRadius*norm/Math.hypot(1,norm);
 else if(p.tool==='tapered-flat')radius=norm*profile.slope<=1?profile.flatRadius:profile.radius;
 else if(p.tool!=='flat'){
  radius=(p.diameter/2)*norm/Math.sqrt(1+norm*norm);
  if(p.tool==='tapered-ball'&&radius>profile.tangentRadius)radius=profile.radius;
 }
 const dx=gx/norm*radius,dy=gy/norm*radius,offset=profile.offset(radius);
 return {dx,dy,height:norm*radius-offset,offset};
}
function surfaceFacet(triangle,p,profile){const vertices=[triangle.slice(0,3),triangle.slice(3,6),triangle.slice(6,9)],a=vertices[0],b=vertices[1],c=vertices[2],ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-a[0],vy=c[1]-a[1],det=ux*vy-uy*vx;let plane=null;
 if(Math.abs(det)>1e-18){const gx=((b[2]-a[2])*vy-(c[2]-a[2])*uy)/det,gy=(ux*(c[2]-a[2])-vx*(b[2]-a[2]))/det,roundoff=64*Number.EPSILON*Math.max(1,...vertices.flatMap(v=>v.slice(0,2).map(Math.abs)))*(1+Math.abs(gx)+Math.abs(gy));plane={gx,gy,c:a[2]-gx*a[0]-gy*a[1],roundoff,support:surfaceToolSupport(p,profile,gx,gy)};}
 return {vertices,det,plane,minX:Math.min(a[0],b[0],c[0]),maxX:Math.max(a[0],b[0],c[0]),minY:Math.min(a[1],b[1],c[1]),maxY:Math.max(a[1],b[1],c[1]),maxZ:Math.max(a[2],b[2],c[2])};}
function surfaceInside(facet,x,y){const sign=Math.sign(facet.det);for(let i=0;i<3;i++){const a=facet.vertices[i],b=facet.vertices[(i+1)%3];if(sign*((b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]))<0)return false;}return true;}
function surfaceIndex(facets){if(!facets.length)return null;const node={minX:Infinity,minY:Infinity,maxX:-Infinity,maxY:-Infinity,maxZ:-Infinity};for(const f of facets){node.minX=Math.min(node.minX,f.minX);node.minY=Math.min(node.minY,f.minY);node.maxX=Math.max(node.maxX,f.maxX);node.maxY=Math.max(node.maxY,f.maxY);node.maxZ=Math.max(node.maxZ,f.maxZ);}if(facets.length<=8){node.facets=facets;return node;}const axis=node.maxX-node.minX>=node.maxY-node.minY?'X':'Y';facets.sort((a,b)=>a['min'+axis]+a['max'+axis]-b['min'+axis]-b['max'+axis]);const half=Math.floor(facets.length/2);node.left=surfaceIndex(facets.slice(0,half));node.right=surfaceIndex(facets.slice(half));return node;}

// Minimum convex cutter surface swept over a line, and its minimizing t.
// Taper candidates are the spherical or flat tip, the conical stationary
// point, their join, and the footprint endpoints.
function surfaceSweep(x,y,a,b,p,profile){const ux=b[0]-a[0],uy=b[1]-a[1],dz=b[2]-a[2],vx=x-a[0],vy=y-a[1],q=ux*ux+uy*uy,R=profile.radius;
 if(q<1e-24){const distance=Math.hypot(vx,vy);return distance>R+1e-9?{height:Infinity,t:0}:{height:Math.min(a[2],b[2])+profile.offset(Math.min(R,distance)),t:a[2]<=b[2]?0:1};}
 const center=(vx*ux+vy*uy)/q,cross=vx*uy-vy*ux,perp=cross*cross/q,remaining=(R+1e-9)*(R+1e-9)-perp;if(remaining<0)return {height:Infinity,t:0};const span=Math.sqrt(remaining/q),lo=Math.max(0,center-span),hi=Math.min(1,center+span);if(lo>hi)return {height:Infinity,t:0};
 const candidates=[lo,hi],tip=p.diameter/2,at=t=>a[2]+dz*t+profile.offset(Math.min(R,Math.sqrt(Math.max(0,perp+q*(t-center)**2))));
 if(p.tool==='flat'){const t=dz===0?Math.max(lo,Math.min(hi,center)):dz>0?lo:hi;return {height:a[2]+dz*t,t};}
 if(p.tool==='bull'||p.tool==='barrel'||p.tool==='form'){
  const nearest=Math.max(lo,Math.min(hi,center));
  if(!dz)return {height:at(nearest),t:nearest};
  // Minimize z(t) + cornerOffset(distance(t)). The only possible interior
  // minimum is on the downhill side of the closest point. On this interval
  // the derivative of the convex corner increases monotonically. Compare its
  // square to dz² to avoid divisions at the core and vertical outer wall.
  let inner=nearest,outer=dz>0?lo:hi;
  const corner2=p.cornerRadius*p.cornerRadius,flat=profile.flatRadius,barrel=p.tool==='barrel';
  for(let i=0;i<50&&Math.abs(dz*(outer-inner))>1e-10;i++){
   const mid=(inner+outer)/2,radial=q*(mid-center),r2=perp+radial*(mid-center);
   // The two circular arcs meet tangentially. The derivative stays
   // monotonic through their junction up to the widest radial section.
   // Above the equator the back of the barrel never lowers a 3-axis contact.
   const r=Math.sqrt(r2),flank=barrel&&r>profile.joinRadius;
   if(p.tool==='form'){
    // On each convex arc/line, dZ/dr is monotone, with upward jumps at
    // corners. The same bracket also encloses minima right on those joins.
    if(profile.contactSlope(r)*Math.abs(radial)<=Math.abs(dz)*r)inner=mid;
    else outer=mid;
    continue;
   }
   const u=flank?p.barrelRadius-(R-r):Math.max(0,r-flat),u2=u*u;
   const vertical2=flank?(R-r)*(2*p.barrelRadius-(R-r)):corner2-u2;
   if(u2*radial*radial<=dz*dz*r2*vertical2)inner=mid;
   else outer=mid;
  }
  // The lower Z and the smaller radial offset bound the whole bracket.
  // Use that lower bound for clearance, even at a tangency.
  return {height:at(inner)+dz*(outer-inner),t:inner};
 }
 const sphere=tip*tip-perp;if(p.tool!=='tapered-flat'&&sphere>=0){const t=Math.max(lo,Math.min(hi,center-dz*Math.sqrt(sphere)/(Math.sqrt(q)*Math.sqrt(q+dz*dz))));if(p.tool==='ball'||perp+q*(t-center)**2<=profile.tangentRadius**2+1e-12)candidates.push(t);}
 if(p.tool==='tapered-ball'||p.tool==='tapered-flat'){
  const transition=p.tool==='tapered-flat'?profile.flatRadius:profile.tangentRadius;
  const k=1/Math.tan(p.taperAngle*Math.PI/180),den=k*k*q-dz*dz;
  if(den>0){const t=Math.max(lo,Math.min(hi,center-dz*Math.sqrt(perp)/(Math.sqrt(q)*Math.sqrt(den))));if(perp+q*(t-center)**2>=transition**2-1e-12)candidates.push(t);}
  if(transition**2>=perp){const join=Math.sqrt((transition**2-perp)/q);for(const t of [center-join,center+join])if(t>=lo&&t<=hi)candidates.push(t);}
 }
 let height=Infinity,t=lo;for(const candidate of candidates){const h=at(candidate);if(h<height){height=h;t=candidate;}}return {height,t};
}
// Evaluate near the source triangle, rather than subtracting large world-plane
// terms. Almost vertical facets can otherwise lose hundredths of a millimetre
// in gx*x + c + support, even though their exact cone contact is on a top edge.
function surfacePlaneHeight(facet,x,y){const a=facet.vertices[0],plane=facet.plane;return a[2]+plane.gx*(x-a[0])+plane.gy*(y-a[1]);}
function surfaceContact(facet,x,y,p,profile){let best=-Infinity,witness=null;
 if(facet.plane){const plane=facet.plane,px=x+plane.support.dx,py=y+plane.support.dy;if(surfaceInside(facet,px,py)){const z=surfacePlaneHeight(facet,px,py);best=z-plane.support.offset;witness=[px,py,z];if(plane.roundoff<=1e-7)return {height:best,witness};}}
 for(let i=0;i<3;i++){const a=facet.vertices[i],b=facet.vertices[(i+1)%3],sample=surfaceSweep(x,y,[a[0],a[1],-a[2]],[b[0],b[1],-b[2]],p,profile),value=-sample.height;if(value>best){best=value;witness=a.map((v,k)=>v+(b[k]-v)*sample.t);}}
 return {height:best,witness};
}
function surfaceQuadraticInterval(A,B,C,lo,hi){if(A<1e-24)return C<=0?[lo,hi]:null;const disc=B*B-4*A*C;if(disc<0)return null;const root=Math.sqrt(Math.max(0,disc)),a=Math.max(lo,(-B-root)/(2*A)),b=Math.min(hi,(-B+root)/(2*A));return a<=b?[a,b]:null;}
// Intersection of an edge with the complete capsule, including narrow contacts
// near an edge endpoint. Golden maximization is only used inside this domain.
function surfaceCapsuleInterval(a,b,c,d,r){r+=1e-9;const ex=b[0]-a[0],ey=b[1]-a[1],ux=d[0]-c[0],uy=d[1]-c[1],q=ux*ux+uy*uy,cuts=[0,1],vx=a[0]-c[0],vy=a[1]-c[1],u0=q?(vx*ux+vy*uy)/q:0,du=q?(ex*ux+ey*uy)/q:0;
 if(du)for(const target of [0,1]){const t=(target-u0)/du;if(t>0&&t<1)cuts.push(t);}cuts.sort((a,b)=>a-b);let first=Infinity,last=-Infinity;
 for(let i=1;i<cuts.length;i++){const lo=cuts[i-1],hi=cuts[i],u=u0+du*(lo+hi)/2;let px=vx,py=vy,dx=ex,dy=ey;if(q&&u>=0&&u<=1){px-=u0*ux;py-=u0*uy;dx-=du*ux;dy-=du*uy;}else if(q&&u>1){px-=ux;py-=uy;}const interval=surfaceQuadraticInterval(dx*dx+dy*dy,2*(px*dx+py*dy),px*px+py*py-r*r,lo,hi);if(interval){first=Math.min(first,interval[0]);last=Math.max(last,interval[1]);}}
 return first<=last?[first,last]:null;
}
function surfaceEdgeViolationNumeric(a,b,c,d,p,profile){const overlap=surfaceCapsuleInterval(a,b,c,d,profile.radius);if(!overlap)return -Infinity;const [begin,end]=overlap,at=t=>{const x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t,z=a[2]+(b[2]-a[2])*t;return z-surfaceSweep(x,y,c,d,p,profile).height;};
 let lo=begin,hi=end,best=Math.max(at(lo),at(hi)),k=(Math.sqrt(5)-1)/2,l=hi-k*(hi-lo),h=lo+k*(hi-lo),fl=at(l),fh=at(h);best=Math.max(best,fl,fh);
 for(let n=0;n<64&&hi-lo>4e-16;n++){if(fl<fh){lo=l;l=h;fl=fh;h=lo+k*(hi-lo);fh=at(h);}else{hi=h;h=l;fh=fl;l=hi-k*(hi-lo);fl=at(l);}best=Math.max(best,fl,fh);}
 // The bracket encloses the concave maximum. Its source-height variation and
 // the sqrt modulus at footprint tangencies bound the finite search residual.
 const delta=Math.hypot(b[0]-a[0],b[1]-a[1])*(hi-lo),pathLength=Math.hypot(d[0]-c[0],d[1]-c[1]),slope=pathLength?Math.abs(d[2]-c[2])/pathLength:0,cone=p.tool==='tapered-ball'||p.tool==='tapered-flat'?1/Math.tan(p.taperAngle*Math.PI/180):0;
 // Near a vertical tangent, the axial variation depends on the radius
 // of the side arc, which can greatly exceed the cutter's footprint.
 const arcRadius=p.tool==='barrel'?p.barrelRadius:profile.maxArcRadius??profile.radius;
 const residual=Math.abs(b[2]-a[2])*(hi-lo)+(1+slope)*Math.sqrt(8*arcRadius*delta)+(profile.maxLineSlope??cone)*delta+1e-8;
 return best+residual;
}

// Maximize edgeZ(u) - pathZ(t) - cutterOffset(edgeXY(u)-pathXY(t)).
// This concave function on the parameter square reaches its maximum on one
// of the four sides, or at the cutter support point of its interior plane.
// Every side already has a bounded solution in surfaceSweep. Parallel XY
// directions have a null direction reaching a side without reducing height.
// The numeric certificate remains a fallback for ill-conditioned directions.
function surfaceEdgeViolation(a,b,c,d,p,profile,boundariesCovered=false){
 const ex=b[0]-a[0],ey=b[1]-a[1],ez=b[2]-a[2],dx=d[0]-c[0],dy=d[1]-c[1],dz=d[2]-c[2],det=ex*dy-ey*dx,norm=Math.hypot(ex,ey)*Math.hypot(dx,dy);
 if(det!==0&&Math.abs(det)<norm*1e-8)return surfaceEdgeViolationNumeric(a,b,c,d,p,profile);
 let best=-Infinity;
 if(!boundariesCovered){
  if(!surfaceCapsuleInterval(a,b,c,d,profile.radius))return -Infinity;
  const na=[a[0],a[1],-a[2]],nb=[b[0],b[1],-b[2]];
  best=Math.max(a[2]-surfaceSweep(a[0],a[1],c,d,p,profile).height,b[2]-surfaceSweep(b[0],b[1],c,d,p,profile).height,-surfaceSweep(c[0],c[1],na,nb,p,profile).height-c[2],-surfaceSweep(d[0],d[1],na,nb,p,profile).height-d[2]);
 }
 if(det!==0){
  const gx=(ez*dy-dz*ey)/det,gy=(ex*dz-dx*ez)/det,support=surfaceToolSupport(p,profile,gx,gy),vx=support.dx-a[0]+c[0],vy=support.dy-a[1]+c[1],u=(vx*dy-vy*dx)/det,t=(ey*vx-ex*vy)/det;
  if(u>=0&&u<=1&&t>=0&&t<=1)best=Math.max(best,a[2]-c[2]+ez*u-dz*t-profile.offset(Math.min(profile.radius,Math.hypot(support.dx,support.dy))));
 }
 // Keep a margin above floating-point roundoff and below the 0.001 mm
 // exported Z grid.
 return best+1e-7;
}

export function createSurfaceOracle(model,p,progress=()=>{},cad,shell=0,sort){
 progress({message:'Preparando os contatos da fresa com '+model.triangles.length.toLocaleString('pt-BR')+' triângulos…'});
 const profile=p.tool==='form'?validateForm3D(p,shell):cutterProfile(p);
 const organize=()=>progress({message:'Organizando a busca espacial na superfície do STL…'});
 const kernel=createParallelSurface(model,p,profile,cad,organize,sort);
 let tree;
 if(!kernel){
  const facets=model.triangles.map(t=>surfaceFacet(t,p,profile));
  if(cad?.planarFacets)for(const triangle of cad.planarFacets)facets.push(surfaceFacet(triangle,p,profile));
  organize();
  tree=surfaceIndex(facets.slice());
 }
 const base=-model.size[2],guard=p.allowance+.004,stats={method:cad?'step-and-facet-contact':'source-facet-contact',sourceTriangles:model.triangles.length,heightQueries:0,sweepQueries:0,facetChecks:0,edgeChecks:0,rowFacetChecks:0};
 const radial=cad?.contacts?.length?createCADRadialOracle(cad.contacts,profile,guard,p.tool):null;
 if(cad)stats.cad={planarFacets:cad.planarFacets.length,curvedSurfaces:cad.contacts.length};
 // Finishing certificates are mandatory: their cost grows with the actual
 // source detail and number of passes, and cannot truncate a valid job. Only
 // the optional arc optimizer has a work budget; exhaustion preserves G1.
 let optionalStart=null;
 const beginArcOptimization=()=>{optionalStart=stats.facetChecks;},endArcOptimization=()=>{optionalStart=null;};
 const tick=(count=1)=>{stats.facetChecks+=count;if(p.operation!=='parallel'?stats.facetChecks>15000000:optionalStart!==null&&stats.facetChecks-optionalStart>15000000){const error=Error('Resolução por tolerância excedeu o limite geométrico. Aumente a tolerância ou o passo lateral.');error.code='SURFACE_GEOMETRY_LIMIT';throw error;}};
 if(kernel){
  const budget=()=>optionalStart===null?Infinity:Math.max(0,15000000-(stats.facetChecks-optionalStart));
  function account(data){
   stats.edgeChecks+=data[5];
   if(data[4])tick(data[4]);
  }
  function contact(x,y){
   stats.heightQueries++;
   const data=kernel.query(x,y,0,x,y,0,0,budget());
   account(data);
   const baseline={height:data[0]+guard,witness:Number.isNaN(data[1])?null:[data[1],data[2],data[3]]};
   return radial?radial.contact(x,y,baseline):baseline;
  }
  function violation(a,b,positiveOnly=false){
   stats.sweepQueries++;
   const data=kernel.query(a[0],a[1],a[2],b[0],b[1],b[2],positiveOnly?2:1,budget());
   account(data);
   return radial?radial.violation(a,b,data[0]):data[0];
  }
  const rowCertificates=(frame,cross)=>kernel.rowCertificates(frame,cross,stats);
  return {contact,height:(x,y)=>contact(x,y).height,violation,rowCertificates,beginArcOptimization,endArcOptimization,profile,guard,stats};
 }
 const upperBound=(box,node)=>{if(!node)return -Infinity;const distance=surfaceBoxGap(box,node);return distance>profile.radius+1e-9?-Infinity:node.maxZ-profile.offset(Math.min(profile.radius,distance));};
 const contact=(x,y)=>{stats.heightQueries++;let height=base,witness=null;const box={minX:x,maxX:x,minY:y,maxY:y},stack=[[tree,upperBound(box,tree)]];while(stack.length){const [node,upper]=stack.pop();if(!node||upper<=height)continue;if(node.facets){for(const facet of node.facets){if(upperBound(box,facet)<=height)continue;tick();const hit=surfaceContact(facet,x,y,p,profile);if(hit.height>height){height=hit.height;witness=hit.witness;}}}else{const l=upperBound(box,node.left),r=upperBound(box,node.right);if(l>r){if(r>height)stack.push([node.right,r]);if(l>height)stack.push([node.left,l]);}else{if(l>height)stack.push([node.left,l]);if(r>height)stack.push([node.right,r]);}}}const baseline={height:height+guard,witness};return radial?radial.contact(x,y,baseline):baseline;};
 const violation=(a,b,positiveOnly=false)=>{stats.sweepQueries++;const box={minX:Math.min(a[0],b[0]),maxX:Math.max(a[0],b[0]),minY:Math.min(a[1],b[1]),maxY:Math.max(a[1],b[1])},low=Math.min(a[2],b[2]),stack=[tree];let best=positiveOnly?Math.max(-1e-7,base+guard-low):base+guard-low;while(stack.length){const node=stack.pop();if(!node)continue;const distance=surfaceBoxGap(box,node);if(distance>profile.radius+1e-9||node.maxZ+guard-low-profile.offset(distance)<=best)continue;if(node.facets){for(const facet of node.facets){const dist=surfaceBoxGap(box,facet);if(dist>profile.radius+1e-9||facet.maxZ+guard-low-profile.offset(dist)<=best)continue;tick();if(facet.plane&&facet.plane.roundoff<=1e-7){const f=facet.plane,at=point=>surfacePlaneHeight(facet,point[0]+f.support.dx,point[1]+f.support.dy)-f.support.offset-point[2],upper=Math.max(at(a),at(b))+guard+f.roundoff;if(upper<=best)continue;}
 best=Math.max(best,surfaceContact(facet,a[0],a[1],p,profile).height+guard-a[2]+1e-7,surfaceContact(facet,b[0],b[1],p,profile).height+guard-b[2]+1e-7);
 // The two motion endpoints cover the t sides of every edge rectangle. Each
 // source vertex covers the u side of its two incident edges, so evaluate it
 // once, then ask only for the remaining interior support candidates.
 for(const vertex of facet.vertices)best=Math.max(best,vertex[2]-surfaceSweep(vertex[0],vertex[1],a,b,p,profile).height+guard+1e-7);
 for(let i=0;i<3;i++){stats.edgeChecks++;best=Math.max(best,surfaceEdgeViolation(facet.vertices[i],facet.vertices[(i+1)%3],a,b,p,profile,true)+guard);}
 }}else{const l=upperBound(box,node.left),r=upperBound(box,node.right);if(l>r)stack.push(node.right,node.left);else stack.push(node.left,node.right);}}return radial?radial.violation(a,b,best):best;};
 const cardinalRowCertificates=(alongX,cross)=>{const certificates=[{lo:-Infinity,hi:Infinity,slope:0,intercept:base+guard}],nearby=[],stack=[tree],min=alongX?'minY':'minX',max=alongX?'maxY':'maxX',radius=profile.radius+1e-9;
 // Both the planar support displacement and parallel-edge contact are inside
 // the cutter footprint. Query that strip once, instead of scanning the whole
 // STL twice for every finishing pass.
 while(stack.length){const node=stack.pop();if(!node||node[min]>cross+radius||node[max]<cross-radius)continue;if(node.facets){for(const facet of node.facets)if(facet[min]<=cross+radius&&facet[max]>=cross-radius)nearby.push(facet);}else stack.push(node.left,node.right);}
 stats.rowFacetChecks+=nearby.length;
 for(const facet of nearby){const plane=facet.plane;if(!plane||plane.roundoff>1e-7)continue;const du=alongX?plane.support.dx:plane.support.dy,dv=alongX?plane.support.dy:plane.support.dx,v=cross+dv,vs=facet.vertices.map(p=>alongX?p[1]:p[0]),us=facet.vertices.map(p=>alongX?p[0]:p[1]);if(v<Math.min(...vs)||v>Math.max(...vs))continue;const hits=[];for(let i=0;i<3;i++){const j=(i+1)%3;if(vs[i]===vs[j]){if(v===vs[i])hits.push(us[i],us[j]);}else{const t=(v-vs[i])/(vs[j]-vs[i]);if(t>=0&&t<=1)hits.push(us[i]+t*(us[j]-us[i]));}}if(hits.length>=2)certificates.push({lo:Math.min(...hits)-du,hi:Math.max(...hits)-du,slope:alongX?plane.gx:plane.gy,intercept:(alongX?plane.gy:plane.gx)*cross+plane.c+plane.support.height+guard});}
 // A source edge parallel to a pass is a continuous contact witness, including
 // the exact tangency where a fixed point has zero coverage interval. This is
 // essential at a part boundary/vertical wall: refining to the NC lattice there
 // would add thousands of points while the true contact height is linear.
 const seenEdges=new Set(),axis=alongX?0:1,other=1-axis;
 for(const facet of nearby)for(let i=0;i<3;i++){
  const a=facet.vertices[i],b=facet.vertices[(i+1)%3];if(Math.abs(a[other]-b[other])>1e-12||a[axis]===b[axis])continue;
  const crossDistance=Math.abs(a[other]-cross),radius=profile.radius;if(crossDistance>radius+1e-9)continue;
  const v=Math.min(radius,crossDistance),span=Math.sqrt(Math.max(0,radius*radius-v*v)),slope=(b[2]-a[2])/(b[axis]-a[axis]);
  const hit=surfaceSweep(0,0,[-span,v,slope*span],[span,v,-slope*span],p,profile),delta=-span+2*span*hit.t,intercept=a[2]-slope*a[axis]+slope*delta-profile.offset(Math.min(radius,Math.hypot(delta,v)))+guard;
  const lo=Math.min(a[axis],b[axis])-delta,hi=Math.max(a[axis],b[axis])-delta,key=[lo,hi,slope,intercept].join(',');
  if(!seenEdges.has(key)){seenEdges.add(key);certificates.push({lo,hi,slope,intercept});}
 }
 return certificates;};
 // Project only the visited BVH bounds and source facets, not another copy of
 // the STL. The same continuous witnesses work for any orthonormal XY frame.
 const rowCertificates=(frame,cross)=>{
  if(typeof frame==='boolean')return cardinalRowCertificates(frame,cross);
  const certificates=[{lo:-Infinity,hi:Infinity,slope:0,intercept:base+guard}],nearby=[],stack=[tree],radius=profile.radius+1e-9,v=frame.cross,u=frame.along;
  const overlaps=node=>{const lo=v[0]*(v[0]>=0?node.minX:node.maxX)+v[1]*(v[1]>=0?node.minY:node.maxY),hi=v[0]*(v[0]>=0?node.maxX:node.minX)+v[1]*(v[1]>=0?node.maxY:node.minY);return lo<=cross+radius&&hi>=cross-radius;};
  while(stack.length){const node=stack.pop();if(!node||!overlaps(node))continue;if(node.facets){for(const facet of node.facets)if(overlaps(facet))nearby.push(facet);}else stack.push(node.left,node.right);}
  stats.rowFacetChecks+=nearby.length;const seenEdges=new Set();
  for(const facet of nearby){
   const points=facet.vertices.map(frame.toScan),plane=facet.plane;
   if(plane&&plane.roundoff<=1e-7){
    const du=plane.support.dx*u[0]+plane.support.dy*u[1],dv=plane.support.dx*v[0]+plane.support.dy*v[1],at=cross+dv,hits=[];
    for(let i=0;i<3;i++){const a=points[i],b=points[(i+1)%3];if(a[1]===b[1]){if(at===a[1])hits.push(a[0],b[0]);}else{const t=(at-a[1])/(b[1]-a[1]);if(t>=0&&t<=1)hits.push(a[0]+t*(b[0]-a[0]));}}
    if(hits.length>=2)certificates.push({lo:Math.min(...hits)-du,hi:Math.max(...hits)-du,slope:plane.gx*u[0]+plane.gy*u[1],intercept:(plane.gx*v[0]+plane.gy*v[1])*cross+plane.c+plane.support.height+guard});
   }
   for(let i=0;i<3;i++){
    const a=points[i],b=points[(i+1)%3];if(Math.abs(a[1]-b[1])>1e-12||a[0]===b[0])continue;
    const distance=Math.abs(a[1]-cross);if(distance>radius)continue;const transverse=Math.min(profile.radius,distance),span=Math.sqrt(Math.max(0,profile.radius**2-transverse**2)),slope=(b[2]-a[2])/(b[0]-a[0]);
    const hit=surfaceSweep(0,0,[-span,transverse,slope*span],[span,transverse,-slope*span],p,profile),delta=-span+2*span*hit.t,intercept=a[2]-slope*a[0]+slope*delta-profile.offset(Math.min(profile.radius,Math.hypot(delta,transverse)))+guard;
    const lo=Math.min(a[0],b[0])-delta,hi=Math.max(a[0],b[0])-delta,key=[lo,hi,slope,intercept].join(',');if(!seenEdges.has(key)){seenEdges.add(key);certificates.push({lo,hi,slope,intercept});}
   }
  }
  return certificates;
 };
 return {contact,height:(x,y)=>contact(x,y).height,violation,rowCertificates,beginArcOptimization,endArcOptimization,profile,guard,stats};
}

function surfaceCertificateIndex(certificates){
 const fixed=[],finite=[];for(const certificate of certificates)(Number.isFinite(certificate.lo)&&Number.isFinite(certificate.hi)?finite:fixed).push(certificate);
 finite.sort((a,b)=>a.lo-b.lo);
 const build=(begin,end)=>{if(begin===end)return null;let hi=-Infinity;for(let i=begin;i<end;i++)hi=Math.max(hi,finite[i].hi);const node={lo:finite[begin].lo,hi};if(end-begin<=12){node.items=finite.slice(begin,end);return node;}const mid=(begin+end)>>1;node.left=build(begin,mid);node.right=build(mid,end);return node;};
 return {fixed,tree:build(0,finite.length)};
}
function surfaceCertificatesWithin(index,lo,hi,visit){
 for(const certificate of index.fixed)visit(certificate);
 const stack=[index.tree];while(stack.length){const node=stack.pop();if(!node||node.lo>hi||node.hi<lo)continue;if(node.items){for(const certificate of node.items)if(certificate.lo<=hi&&certificate.hi>=lo)visit(certificate);}else stack.push(node.left,node.right);}
}

function surfaceCoverage(a,b,contacts,certificates,p,oracle,alongX,tolerance){const axis=alongX?0:1,u0=a[axis],u1=b[axis],du=u1-u0;if(du<=0)return false;const slope=(b[2]-a[2])/du,intercept=a[2]-slope*u0,covered=[];
 surfaceCertificatesWithin(certificates,u0,u1,cert=>{let lo=Math.max(u0,cert.lo),hi=Math.min(u1,cert.hi);if(lo>hi)return;const m=slope-cert.slope,c=intercept-cert.intercept-tolerance;if(Math.abs(m)<1e-14){if(c>0)return;}else if(m>0)hi=Math.min(hi,-c/m);else lo=Math.max(lo,-c/m);if(lo<=hi)covered.push([lo,hi]);});
 for(const sample of contacts){const witness=sample.witness;if(!witness)continue;const cross=alongX?a[1]:a[0],crossDistance=(alongX?witness[1]:witness[0])-cross,R=oracle.profile.radius;if(Math.abs(crossDistance)>R)continue;const center=witness[axis],span=Math.sqrt(Math.max(0,R*R-crossDistance*crossDistance)),lo=Math.max(u0,center-span),hi=Math.min(u1,center+span);if(lo>hi)continue;const at=u=>slope*u+intercept+oracle.profile.offset(Math.min(R,Math.hypot(u-center,crossDistance)))-witness[2]-oracle.guard-tolerance;
 const aa=a.slice(),bb=b.slice();aa[axis]=lo;aa[2]=slope*lo+intercept;bb[axis]=hi;bb[2]=slope*hi+intercept;const minimum=surfaceSweep(witness[0],witness[1],aa,bb,p,oracle.profile),middle=lo+(hi-lo)*minimum.t;if(at(middle)>1e-8)continue;let left=lo,right=hi;if(at(lo)>0){let l=lo,h=middle;for(let i=0;i<32;i++){const m=(l+h)/2;if(at(m)>0)l=m;else h=m;}left=h;}if(at(hi)>0){let l=middle,h=hi;for(let i=0;i<32;i++){const m=(l+h)/2;if(at(m)>0)h=m;else l=m;}right=l;}covered.push([left,right]);}
 covered.sort((a,b)=>a[0]-b[0]);let end=u0;for(const [lo,hi] of covered){if(lo>end+1e-8)return false;end=Math.max(end,hi);if(end>=u1-1e-8)return true;}return false;
}

// A finishing shortcut must meet the TOTAL operation tolerance against the
// source surface, not add another tolerance budget to its original polyline.
// Continuous facet/edge contact witnesses certify the whole chord. Failure to
// cover an interval is conservative: retain its original finishing segments.
export function surfaceSegmentWithinTolerance(oracle,p,a,b,tolerance){
 const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);if(!(length>1e-12)||!(tolerance>0))return false;
 const along=[dx/length,dy/length],cross=[-along[1],along[0]],frame={along,cross,toScan:point=>[point[0]*along[0]+point[1]*along[1],point[0]*cross[0]+point[1]*cross[1],point[2]]};
 const aa=frame.toScan(a),bb=frame.toScan(b);bb[1]=aa[1];
 const certificates=surfaceCertificateIndex(oracle.rowCertificates(frame,aa[1])),contacts=[];
 for(const t of [0,.5,1]){const x=a[0]+dx*t,y=a[1]+dy*t,hit=oracle.contact(x,y);contacts.push({witness:hit.witness?frame.toScan(hit.witness):null});}
 return surfaceCoverage(aa,bb,contacts,certificates,p,oracle,true,tolerance);
}

export function generateToleranceSurface(model,p,{origin,limits,grid,area,clipLimits,oracle:sharedOracle},progress=()=>{}){
 const modelOracle=sharedOracle??createSurfaceOracle(model,p,progress),frame=p.operation==='parallel'?parallelFrame(p,origin):null,oblique=frame&&frame.along[0]!==0&&frame.along[1]!==0;
 // Refine in an orthonormal scan plane, but every contact and complete cutter
 // sweep is certified against the original model. Z and cutter shape do not
 // change; contact witnesses are transformed back into the scan plane.
 const oracle=oblique?{...modelOracle,contact:(u,v)=>{const point=frame.fromScan([u,v]),hit=modelOracle.contact(...point);return {...hit,witness:hit.witness?frame.toScan(hit.witness):null};},violation:(a,b,positiveOnly)=>modelOracle.violation(frame.fromScan(a),frame.fromScan(b),positiveOnly),rowCertificates:(_,cross)=>modelOracle.rowCertificates(frame,cross)}:modelOracle;
 const layeredParallel=p.operation==='parallel'&&p.parallelMultiLayer===true,layerStep=layeredParallel?Math.floor(p.depth*1000+1e-8)/1000:p.depth;
 const requestedTolerance=p.meshTolerance??.1,tolerance=requestedTolerance*(p.operation==='parallel'?.8:1),alongX=oblique?true:frame?frame.along[0]!==0:(p.direction==='x')!==['y+','y-'].includes(origin.axisX),axis=alongX?0:1,crossAxis=1-axis,[mx,my]=stockMargins(p),[w,d]=model.size,along=alongX?w:d,across=alongX?d:w,ma=alongX?mx:my,mc=alongX?my:mx,bounds={minX:-mx,maxX:w+mx,minY:-my,maxY:d+my},scan=oblique?parallelScanBounds(frame,bounds):null,rows=Math.ceil((oblique?scan.maxV-scan.minV:across+2*mc)/p.step),levels=layeredParallel?Math.max(1,Math.ceil((limits.stockTop-limits.bottom)/layerStep-1e-10)):p.operation==='rough'?Math.ceil((limits.stockTop-limits.bottom)/p.depth):1;
 if(!Number.isSafeInteger(rows)||rows<0||!Number.isSafeInteger(levels)||levels<1||!Number.isSafeInteger((rows+1)*levels))throw Error('Quantidade de faixas ou alturas fora do intervalo numérico. Verifique o passo lateral e a camada.');
 if((p.operation!=='parallel'||layeredParallel)&&(rows+1)*levels>175000)throw Error('Percurso excede 350 mil pontos. Aumente o passo lateral ou a camada.');
 // Work axes only rotate/refelect the XY cardinal axes; quantizing each model
 // coordinate about its matching G54 position exactly matches exported XY.
 const quantModel=(value,ax)=>origin.position[ax]+Math.round((value-origin.position[ax])*1000)/1000,quant=(value,ax)=>oblique?Math.round(value*1000)/1000:quantModel(value,ax),ceilZ=value=>origin.position[2]+Math.ceil((value-origin.position[2])*1000-1e-8)/1000;
 const metadata={mode:'adaptive',tolerance:requestedTolerance,method:modelOracle.stats.cad?'certified-step-and-facet-surface':'certified-facet-surface',heightSamples:0,subdivisions:0,discontinuityTransitions:0,roundedBoundaryOmissions:0,minSegmentLength:Infinity,maxSegmentLength:0,supportResolution:grid?.h??null,limitations:area?['selection-grid']:[]};
 let paths=[],points=0;const rowPlans=[],parallelLayers=[];
 const coordinate=(u,c,z)=>alongX?[u,c,z]:[c,u,z];
 const addPath=row=>{if(row.length<2)return;points+=row.length;if(p.operation!=='parallel'&&points>350000)throw Error('Percurso por tolerância excede 350 mil pontos. Aumente tolerância ou passo lateral.');paths.push(row);};
 for(let layer=1;layer<=levels;layer++){
  const layerStart=paths.length;
  const floor=layeredParallel?ceilZ(Math.max(limits.bottom,ceilZ(limits.stockTop)-layer*layerStep)):-Infinity;
  // Later layers visit only portions below the preceding cut plane.
  const band=layeredParallel?{...limits,enabled:true,top:layer===1?limits.top:ceilZ(limits.stockTop)-(layer-1)*layerStep-.0005}:limits;
  for(let row=0;row<=rows;row++){
  const rowPathStart=paths.length;
  progress({message:'Resolução por tolerância: faixa '+((layer-1)*(rows+1)+row+1)+'/'+((rows+1)*levels)+'…'});
  const cross=oblique?scan.minV+(scan.maxV-scan.minV)*row/Math.max(1,rows):quant(-mc+(across+2*mc)*row/Math.max(1,rows),crossAxis),interval=oblique?parallelScanInterval(frame,cross,bounds):[quant(-ma,axis),quant(along+ma,axis)];if(!interval)continue;const [start,end]=interval;
  const plan=rowPlans[row]??{certificates:surfaceCertificateIndex(oracle.rowCertificates(alongX,cross)),cache:new Map()};
  // Only layered roughing revisits a row. Retaining finishing samples for the
  // whole part duplicates the large output path and its contact witnesses.
  if(p.operation!=='parallel'||layeredParallel)rowPlans[row]=plan;
  const {certificates,cache}=plan;
  const sample=u=>{u=Math.max(start,Math.min(end,quant(u,axis)));if(!cache.has(u)){const point=coordinate(u,cross,0),hit=oracle.contact(point[0],point[1]);cache.set(u,{u,point:coordinate(u,cross,ceilZ(hit.height)),witness:hit.witness});metadata.heightSamples++;}return cache.get(u);};
   const level=p.operation==='rough'?ceilZ(Math.max(limits.bottom,limits.stockTop-layer*p.depth)):floor,at=u=>{const s=sample(u);return {...s,point:[s.point[0],s.point[1],Math.max(level,s.point[2])]};},certs=level===-Infinity?certificates:{tree:certificates.tree,fixed:[...certificates.fixed,{lo:-Infinity,hi:Infinity,slope:0,intercept:level}]},output=[];
   const emit=(point,preserveVertical=false)=>{const previous=output.at(-1);if(previous&&!preserveVertical&&previous[0]===point[0]&&previous[1]===point[1]){previous[2]=Math.max(previous[2],point[2]);return;}if(!previous||point.some((v,i)=>Math.abs(v-previous[i])>1e-10))output.push(point);};
   const refine=(left,right,depth)=>{const a=left.point,b=right.point,middle=quant((left.u+right.u)/2,axis),mid=middle>left.u&&middle<right.u?at(middle):null,violation=oracle.violation(a,b,true),lift=Math.max(0,violation+1e-7),aa=[a[0],a[1],ceilZ(a[2]+lift)],bb=[b[0],b[1],ceilZ(b[2]+lift)];
    if(lift<=tolerance/4&&surfaceCoverage(aa,bb,[left,...(mid?[mid]:[]),right],certs,p,oracle,alongX,tolerance*.75)){emit(aa);emit(bb);return;}
    if(mid&&depth<24){metadata.subdivisions++;refine(left,mid,depth+1);refine(mid,right,depth+1);return;}
    // A flat cutter may have a real discontinuity at a vertical wall. Resolve
    // its position to the 0.001 mm NC lattice, then raise/translate/lower.
    const high=ceilZ(Math.max(a[2],b[2])),highA=[a[0],a[1],high],highB=[b[0],b[1],high],raised=ceilZ(high+Math.max(0,oracle.violation(highA,highB,true))+1e-7);emit(a,true);emit([a[0],a[1],raised],true);emit([b[0],b[1],raised],true);emit(b,true);metadata.discontinuityTransitions++;
   };
   refine(at(start),at(end),0);
   let clipped=clipLimits(oblique?output.map(frame.fromScan):output,band);if(area)clipped=restrictArea(clipped,area,true);
   for(let segment of clipped){let current=[];const flush=()=>{if(current.length>1)addPath(row%2?current.reverse():current);current=[];};for(let i=1;i<segment.length;i++){let a=segment[i-1].map((v,k)=>k===2?ceilZ(v):quantModel(v,k)),b=segment[i].map((v,k)=>k===2?ceilZ(v):quantModel(v,k));const lift=Math.max(0,modelOracle.violation(a,b,true)+1e-7);if(lift>0){a[2]=ceilZ(a[2]+lift);b[2]=ceilZ(b[2]+lift);}if(band.enabled&&(Math.min(a[2],b[2])<band.bottom-1e-9||Math.max(a[2],b[2])>band.top+1e-9)){metadata.roundedBoundaryOmissions++;flush();continue;}if(!current.length)current.push(a);else if(a.some((v,k)=>Math.abs(v-current.at(-1)[k])>1e-9)){const prior=current.at(-1);if(a[0]===prior[0]&&a[1]===prior[1])current.push(a);else{flush();current.push(a);}}current.push(b);}flush();}
  // Fragmented selections keep the same raster direction as the whole pass.
  // Reversing only each fragment would visit left then right on a right-to-left
  // row and create two unnecessary crossings of the gap between cavities.
  if(row%2&&paths.length-rowPathStart>1){const ordered=paths.splice(rowPathStart);ordered.reverse();paths.push(...ordered);}
  }
  if(layeredParallel&&paths.length>layerStart)parallelLayers.push({z:floor,passes:paths.length-layerStart});
 }
 if(!paths.length)throw Error('Nenhum percurso dentro dos limites de usinagem. Ajuste as alturas, a ferramenta ou o sobremetal.');
 const parallelOrder=p.operation==='parallel'&&!layeredParallel?orderParallelPaths(paths):null;if(parallelOrder)paths=parallelOrder.paths;
 for(const row of paths)for(let i=1;i<row.length;i++){const length=Math.hypot(...row[i].map((v,k)=>v-row[i-1][k]));if(length>0){metadata.minSegmentLength=Math.min(metadata.minSegmentLength,length);metadata.maxSegmentLength=Math.max(metadata.maxSegmentLength,length);}}
 if(!Number.isFinite(metadata.minSegmentLength))metadata.minSegmentLength=0;metadata.geometry={...oracle.stats};
 // The pre-cleared region for a custom profile is certified only on the
 // final G1 points. Refitting an arc would sweep a different footprint.
 const allowArcs=p.operation==='parallel'&&p.tool!=='form'&&!layeredParallel;
 if(allowArcs)modelOracle.beginArcOptimization();
 const optimized=allowArcs?fitSurfaceArcs(paths,p,origin,modelOracle,limits,progress):null;
 modelOracle.endArcOptimization();
 if(optimized)metadata.arcOptimization={...optimized.stats,linearTolerance:tolerance};
 return {paths,p,modelSize:model.size,origin,limits,area,stockEnvelope:limits.assumesClearedAbove?grid:undefined,mesh:metadata,...(layeredParallel?{parallelLayers}:{}),...(optimized?{pathArcs:optimized.pathArcs}:{}),...(parallelOrder?{parallelOptimization:parallelOrder.stats}:{})};
}
