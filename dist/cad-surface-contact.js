// Axisymmetric STEP faces are evaluated in the cutter's radial section.
// The displayed mesh is kept as an additional envelope for all other faces.
const finishProofError=.00015,contactProofError=.000015;
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));

function crownContact(face,distance,tool,axialGap,toolKind){
 const {center,radius,rim}=face,reach=tool.radius;
 if(axialGap>reach)return {height:-Infinity};
 const transverseReach=Math.sqrt(Math.max(0,reach*reach-axialGap*axialGap));
 let lo=Math.max(0,distance-transverseReach),hi=Math.min(rim,distance+transverseReach);
 if(lo>hi)return {height:-Infinity};
 const z=r=>center[2]+Math.sqrt(Math.max(0,radius*radius-r*r));
 const offset=r=>tool.offset(Math.min(reach,Math.hypot(axialGap,distance-r)));
 const at=r=>z(r)-offset(r);
 if(toolKind==='ball'||toolKind==='flat'){
  // The two circular cross sections are tangent at the weighted radius.
  const r=toolKind==='flat'?lo:clamp(distance*radius/(radius+transverseReach),lo,hi);
  return {height:at(r),r,z:z(r)};
 }
 const bounds=()=>z(lo)-offset(clamp(distance,lo,hi));
 let r=hi,lower=at(hi);
 const visit=(x,value)=>{if(value>lower){lower=value;r=x;}};
 visit(lo,at(lo));
 // On the upper sphere, z(r) is concave and the reflected tool offset is
 // convex. Golden-section brackets the maximum for all supported cutters.
 const k=(Math.sqrt(5)-1)/2;
 let left=hi-k*(hi-lo),right=lo+k*(hi-lo),fl=at(left),fr=at(right);
 for(let n=0;n<48&&bounds()-lower>contactProofError;n++){
  visit(left,fl);visit(right,fr);
  if(fl<fr){lo=left;left=right;fl=fr;right=lo+k*(hi-lo);fr=at(right);}
  else{hi=right;right=left;fr=fl;left=hi-k*(hi-lo);fl=at(left);}
 }
 return {height:Math.max(lower,bounds()),r,z:z(r)};
}

function radialContact(face,distance,tool,axialGap,toolKind){
 if(face.kind!=='cylinder')return crownContact(face,distance,tool,axialGap,toolKind);
 const gap=Math.abs(distance-face.radius);
 return gap<=tool.radius+1e-10
  ?{height:face.top-tool.offset(Math.min(gap,tool.radius)),r:face.radius,z:face.top}
  :{height:-Infinity};
}

function radialLimits(x,y,dx,dy,lo,hi,speed){
 const t=speed?clamp(-(x*dx+y*dy)/speed,lo,hi):lo;
 const d=u=>Math.hypot(x+dx*u,y+dy*u);
 return [d(t),Math.max(d(lo),d(hi))];
}

export function createCADRadialOracle(faces,tool,guard,toolKind){
 const at=(face,x,y)=>{
 const dx=x-face.center[0],dy=y-face.center[1];
  if(face.kind==='horizontal-cylinder'){
   const u=dx*face.axis[0]+dy*face.axis[1],v=dx*face.cross[0]+dy*face.cross[1],axial=clamp(u,...face.band);
   const hit=radialContact(face,Math.abs(v),tool,Math.abs(u-axial),toolKind);
   if(!Number.isFinite(hit.height))return hit;
   const radial=v<0?-hit.r:hit.r;
   return {height:hit.height+guard,witness:[face.center[0]+axial*face.axis[0]+radial*face.cross[0],face.center[1]+axial*face.axis[1]+radial*face.cross[1],hit.z]};
  }
  const d=Math.hypot(dx,dy),hit=radialContact(face,d,tool,0,toolKind);
  if(!Number.isFinite(hit.height))return hit;
  return {height:hit.height+guard,witness:[face.center[0]+(d?dx/d:1)*hit.r,face.center[1]+(d?dy/d:0)*hit.r,hit.z]};
 };
 return {
  contact(x,y,base){
   let best=base;
   for(const face of faces){
    const candidate=at(face,x,y);
    if(candidate.height>best.height)best=candidate;
   }
   return best;
  },
  violation(a,b,base){
   let best=base;
   const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],speed=dx*dx+dy*dy;
   for(const face of faces){
    const x=a[0]-face.center[0],y=a[1]-face.center[1];
    const horizontal=face.kind==='horizontal-cylinder',axis=face.axis,cross=face.cross;
    const u=horizontal?x*axis[0]+y*axis[1]:0,v=horizontal?x*cross[0]+y*cross[1]:0;
    const du=horizontal?dx*axis[0]+dy*axis[1]:0,dv=horizontal?dx*cross[0]+dy*cross[1]:0;
    const at=t=>{const hit=horizontal?radialContact(face,Math.abs(v+dv*t),tool,Math.abs(u+du*t-clamp(u+du*t,...face.band)),toolKind):radialContact(face,Math.hypot(x+dx*t,y+dy*t),tool,0,toolKind);return hit.height+guard-(a[2]+dz*t);};
    const bound=(lo,hi)=>{
     if(horizontal){
      const startU=u+du*lo,endU=u+du*hi,startV=v+dv*lo,endV=v+dv*hi;
      const d=Math.max(0,Math.min(startV,endV),-Math.max(startV,endV));
      const gap=Math.max(0,Math.min(startU,endU)-face.band[1],face.band[0]-Math.max(startU,endU));
      return radialContact(face,d,tool,gap,toolKind).height+guard-Math.min(a[2]+dz*lo,a[2]+dz*hi);
     }
     const [low,high]=radialLimits(x,y,dx,dy,lo,hi,speed);
     // Sphere-cap contact decreases radially. The highest cylinder contact
     // is at the distance closest to its rim. Both use the full XY interval.
     const d=face.kind==='sphere'?low:clamp(face.radius,low,high);
     return radialContact(face,d,tool,0,toolKind).height+guard-Math.min(a[2]+dz*lo,a[2]+dz*hi);
    };
    const first=bound(0,1);
    if(first<=best)continue;
    if(!speed||!dz&&!horizontal){best=Math.max(best,first);continue;}
    let lower=Math.max(best,at(0),at(.5),at(1)),upper=lower,visited=0;
    const pending=[[0,1,first]];
    while(pending.length){
     const [lo,hi,ceiling]=pending.pop();
     if(ceiling<=lower+finishProofError||++visited>=1024||hi-lo<1e-8){
      upper=Math.max(upper,ceiling);
      continue;
     }
     const mid=(lo+hi)/2;
     lower=Math.max(lower,at(mid));
     pending.push([lo,mid,bound(lo,mid)],[mid,hi,bound(mid,hi)]);
    }
    best=Math.max(best,lower,upper);
   }
   return best;
  }
 };
}
