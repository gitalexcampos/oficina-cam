import {componentRadiusBetween,roundoverContact} from './fixtures.js';

// Inspect simulation samples, never the original blank or the target model.
// Columns extend to their CURRENT height minus any hidden form-cutter
// cavities. Rotary cells are material points
// in the spindle frame, transformed to the tool frame for each swept interval.
// No copy of the height field or occupancy grid is needed.
const stockEps=1e-7;
const stockZero=[0,0,0];

export function simulationStockClearance(stock,components,a,b,margin=1,options={}){
 if(!stock||!components?.length)return null;
 const volume=!!stock.cells;
 const origin=options.origin??stockZero;
 const {rotation=0,endRotation=rotation,config,field,rapid=false}=options;
 const turn=volume?endRotation-rotation:0;
 const lift=!turn&&a[0]===b[0]&&a[1]===b[1]&&b[2]>=a[2];
 const radius=volume?(config?.shape==='cylinder'?config.width/2:Math.hypot(stock.ny*stock.dy,stock.nz*stock.dz)/2):0;
 const top=volume?(!turn&&field?field.top:origin[2]+radius):stock.maxInitialHeight??stock.top;
 const lowZ=Math.min(a[2],b[2]);
 const cutter=components[0].name==='cutter'?components[0]:null;
 // A barrel can strike material above its equator even on a vertical
 // withdrawal. A cleared mouth is not implied by its starting position.
 // Entry and exit of a trapped head are clearance moves even when
 // programmed at feed. A lower bearing starts below the cutting edge.
 // A thread mill cuts on a helix. A purely axial move still needs the
 // full opening, even at feed, and cannot excavate a missing pilot.
 const threadAxial=cutter?.threadMill&&a[0]===b[0]&&a[1]===b[1]&&a[2]!==b[2];
 const skipLift=lift&&cutter?.peakHeight===undefined&&!cutter?.lateral&&!threadAxial;
 const checkHead=!skipLift&&(rapid||threadAxial||cutter?.lateral&&a[2]!==b[2]);
 const firstHeight=checkHead||cutter?.lateral?0:(cutter?.high??0);
 if(lowZ+firstHeight>top+margin)return null;
 let hit=null;
 for(const part of components){
  const cutting=part.name==='cutter';
  if(cutting&&!checkHead)continue;
  const pad=cutting?0:margin;
  if(lowZ+part.low>top+pad)continue;
  const ox=volume?origin[0]:0;
  if(Math.max(a[0],b[0])+part.radius+pad<stock.x0+ox||
     Math.min(a[0],b[0])-part.radius-pad>stock.x0+ox+stock.nx*stock.dx)continue;
  // A tapping stroke does not clear the nominal diameter for the shank.
  const priorCut=!rapid&&!cutting&&!cutter?.lateral&&!cutter?.threadMill&&!cutter?.tap?cutter:null;
  if(volume){
   // Bound the chord error by a small fraction of one voxel. The chord is
   // only a broad phase: confirm penetration against the actual rotation.
   const error=Math.min(.01,Math.min(stock.dy,stock.dz)*.04);
   const bins=Math.max(1,Math.ceil(Math.abs(turn)/Math.min(.15,Math.sqrt(8*error/radius))));
   for(let k=0;k<bins;k++){
    if(hit?.collision&&hit.fraction<=k/bins)break;
    hit=stockVolumeInterval(stock,a,b,part,pad,priorCut,hit,origin,rotation,turn,radius,k,bins,field);
   }
  }else hit=stockHeightInterval(stock,a,b,part,pad,priorCut,hit);
  if(hit?.collision&&hit.fraction===0)return hit;
 }
 return hit;
}

// Solve XY disk and Z slab overlap on the same interval. This catches motion
// through a thin wall even if neither playback endpoint touches material.
// u,v are the horizontal coordinates of material relative to the tool axis,
// h its upper surface and bottom its lower surface relative to the tool tip.
function stockContact(part,pad,priorCut,best,u,v,h,bottom,du,dv,dh,arc=null){
 const {low,high,radius:r}=part;
 const bend=arc?.error??0;
 let from=0,to=best?.collision?best.fraction:1;
 const radius=r+bend-stockEps;
 if(dh>0){
  from=Math.max(from,(low+stockEps-bend-h)/dh);
  to=Math.min(to,(high-stockEps+bend-bottom)/dh);
 }else if(dh<0){
  from=Math.max(from,(high-stockEps+bend-bottom)/dh);
  to=Math.min(to,(low+stockEps-bend-h)/dh);
 }else if(h<=low+stockEps-bend||bottom>=high-stockEps+bend)to=-1;
 const speed2=du*du+dv*dv;
 const nearest=speed2?-(u*du+v*dv)/speed2:0;
 if(from<=to){
  if(speed2){
   const dx=u+nearest*du,dy=v+nearest*dv;
   const rem=radius*radius-dx*dx-dy*dy;
   if(rem<0)to=-1;
   else{
    const d=Math.sqrt(rem/speed2);
    from=Math.max(from,nearest-d);to=Math.min(to,nearest+d);
   }
  }else if(u*u+v*v>=radius*radius)to=-1;
 }
 if(from<=to){
  let contact=from;
  if((part.lateral||part.threadMill)&&!arc){
   // Search the complete radius envelope over the uncut part of this
   // column. A wide internal shoulder can catch a roof during withdrawal
   // even if both ends of the Z move and the neck clear the stock.
   const radiusBound=(l,r)=>part.maxBetween(
    Math.max(low,bottom+Math.min(l*dh,r*dh)+stockEps),
    Math.min(high,h+Math.max(l*dh,r*dh)-stockEps))-stockEps;
   contact=roundoverContact(from,to,(l,r)=>{
    const t=Math.max(l,Math.min(r,nearest));
    return Math.hypot(u+t*du,v+t*dv);
   },t=>radiusBound(t,t),radiusBound);
  }else if((part.roundover||part.form)&&dh&&speed2&&!arc){
   // Stock samples are points in XY. The axial overlap interval is
   // already clipped, so it suffices to bound the radial separation.
   contact=roundoverContact(from,to,(l,r)=>{
    const t=Math.max(l,Math.min(r,nearest));
    return Math.hypot(u+t*du,v+t*dv);
   },t=>part.radiusAt(Math.min(high,Math.max(low,h+t*dh-(part.form?stockEps:0))))-stockEps);
  }else if(arc||(part.name==='cutter'&&part.radiusAt(0)!==r)){
   // The true profile may be spherical, pointed or tapered. The outer
   // cylinder is not evidence of a collision. Refine only candidate hits.
   const separation=t=>{
    let y=v+t*dv,z=h+t*dh;
    if(arc){
     const theta=arc.angle+t*arc.delta,c=Math.cos(theta),s=Math.sin(theta);
     y=c*arc.y-s*arc.z-arc.ty-t*arc.vy;
     z=s*arc.y+c*arc.z-arc.tz-t*arc.vz;
    }
    // A height sample is a whole column. In particular, a barrel may
    // hit below its upper surface with its widest cutting section.
    // A horizontal shoulder exactly touching a freshly machined ledge
    // is not penetrating it. Check the radius just inside the material.
    const radial=part.peakHeight!==undefined?componentRadiusBetween(part,arc?z:bottom+t*dh,z):part.radiusAt(Math.min(high,Math.max(low,z-(part.form?stockEps:0))));
    return Math.max(low-z,(arc?z:bottom+t*dh)-high,Math.hypot(u+t*du,y)-radial);
   };
   if(separation(from)>-stockEps*.99){
    let left=from,right=to;
    for(let n=0;n<30;n++){
     const x=(2*left+right)/3,y=(left+2*right)/3;
     if(separation(x)<separation(y))right=y;else left=x;
    }
    let inner=(left+right)/2;
    if(separation(to)<separation(inner))inner=to;
    if(separation(inner)>-stockEps*.99)contact=Infinity;
    else{
     left=from;
     for(let n=0;n<30;n++){
      const t=(left+inner)/2;
      if(separation(t)>-stockEps*.99)left=t;else inner=t;
     }
     contact=inner;
    }
   }
  }
  if(contact<=to){
   // A downfeed can clear this point before the non-cutting part arrives.
   // Only exempt material demonstrably inside the preceding cutter sweep.
   if(priorCut&&dh>0&&!arc){
    const t=Math.min(contact,(priorCut.high-h)/dh);
    if(t>0&&Math.hypot(u+t*du,v+t*dv)<priorCut.radiusAt(h+t*dh)-stockEps)return best;
   }
   return {component:part.name,obstacle:'stock',collision:true,gap:0,fraction:contact};
  }
 }
 if(!pad||best?.collision||best?.gap===0)return best;
 const limit=best?.gap??pad;
 const t=Math.max(0,Math.min(1,nearest));
 const radial=Math.max(0,Math.sqrt((u+t*du)**2+(v+t*dv)**2)-r);
 const axial=Math.max(0,low-Math.max(h,h+dh),Math.min(bottom,bottom+dh)-high);
 if(radial*radial+axial*axial>(limit+bend)**2)return best;
 // Distance to a translating finite cylinder is convex for a column or
 // a linearized point. Horizontal and vertical moves have closed minima.
 let at=t,gap;
 if(!dh)gap=Math.hypot(radial,axial);
 else if(!speed2){
  at=Math.max(0,Math.min(1,dh>0?(low-h)/dh:(high-bottom)/dh));
  gap=Math.hypot(radial,axial);
 }else if(axial>0&&((dh>0)===(h<low)?(u+du)**2+(v+dv)**2:u*u+v*v)<=r*r){
  // At the endpoint closest to the face the point is already inside
  // its disk. The axial lower bound is therefore the actual minimum.
  at=(dh>0)===(h<low)?1:0;gap=axial;
 }else{
  const gap2=x=>Math.max(0,Math.sqrt((u+x*du)**2+(v+x*dv)**2)-r)**2+
   Math.max(0,low-h-x*dh,bottom+x*dh-high)**2;
  let l=0,q=1;
  for(let n=0;n<20;n++){
   const x=(2*l+q)/3,y=(l+2*q)/3;
   if(gap2(x)<gap2(y))q=y;else l=x;
  }
  at=(l+q)/2;
  if(gap2(0)<gap2(at))at=0;
  if(gap2(1)<gap2(at))at=1;
  gap=Math.sqrt(gap2(at));
 }
 return gap<=limit?{component:part.name,obstacle:'stock',collision:false,gap,fraction:at}:best;
}

function stockHeightInterval(stock,a,b,part,pad,priorCut,best){
 const {dx,dy,nx,ny,heights,bottom}=stock;
 const cx=stock.x0+dx*.5,cy=stock.y0+dy*.5;
 const reach=part.radius+pad,low=Math.min(a[2],b[2])+part.low-pad;
 if(Math.max(a[2],b[2])+part.high+pad<bottom)return best;
 const minGap=Math.min(a[2],b[2])+part.low-(stock.maxInitialHeight??stock.top);
 const y0=Math.max(0,Math.ceil((Math.min(a[1],b[1])-reach-cy)/dy));
 const y1=Math.min(ny-1,Math.floor((Math.max(a[1],b[1])+reach-cy)/dy));
 const du=a[0]-b[0],dv=a[1]-b[1],dh=a[2]-b[2];
 for(let j=y0;j<=y1;j++){
  const v=cy+j*dy-a[1];
  // Restrict each row to its part of the swept strip, not the bounding
  // rectangle of a potentially long diagonal rapid.
  const ta=dv?Math.max(0,(-Math.sign(dv)*reach-v)/dv):0;
  const tb=dv?Math.min(1,(Math.sign(dv)*reach-v)/dv):1;
  const xa=a[0]-du*ta,xb=a[0]-du*tb;
  const left=Math.max(0,Math.ceil((Math.min(xa,xb)-reach-cx)/dx));
  const right=Math.min(nx-1,Math.floor((Math.max(xa,xb)+reach-cx)/dx));
  for(let i=left;i<=right;i++){
   const z=heights[j*nx+i];
   if(z<low||z<=bottom+stockEps)continue;
   let floor=bottom;
   const holes=stock.formVoids?.get(j*nx+i);
   // Test each surviving solid slab. A hidden void is not a free path
   // through the material above it or below it.
   if(holes)for(let k=0;k<holes.length;k+=2){
    if(holes[k]>floor+stockEps)best=stockContact(part,pad,priorCut,best,cx+i*dx-a[0],v,holes[k]-a[2],floor-a[2],du,dv,dh);
    floor=holes[k+1];
   }
   best=stockContact(part,pad,priorCut,best,cx+i*dx-a[0],v,z-a[2],floor-a[2],du,dv,dh);
   if(best?.collision?best.fraction===0:best&&best.gap<=minGap)return best;
  }
 }
 return best;
}

function stockVolumeInterval(stock,a,b,part,pad,priorCut,previous,origin,rotation,turn,radius,k,bins,field){
 const {dx,dy,dz,nx,ny,nz,cells}=stock;
 const cx=stock.x0+dx*.5,cy=stock.y0+dy*.5,cz=stock.z0+dz*.5;
 const vx=(b[0]-a[0])/bins,vy=(b[1]-a[1])/bins,vz=(b[2]-a[2])/bins;
 const x=a[0]-origin[0]+k*vx,y=a[1]-origin[1]+k*vy,z=a[2]-origin[2]+k*vz;
 const delta=turn/bins,angle=rotation+k*delta;
 const c=Math.cos(angle),s=Math.sin(angle),dc=Math.cos(angle+delta)-c,ds=Math.sin(angle+delta)-s;
 const bend=radius*delta*delta/8;
 const reach=part.radius+pad;
 const low=Math.max(-radius,z+Math.min(0,vz)+part.low-pad),high=Math.min(radius,z+Math.max(0,vz)+part.high+pad);
 if(low>high)return previous;
 // Pull the tool-space strip back to the body frame. A rotating point
 // stays within radius * |delta| of its start position for this interval.
 const mid=(low+high)/2,half=(high-low)/2;
 const yMid=y+vy/2,halfWidth=reach+Math.abs(vy)/2;
 const yc=c*yMid+s*mid,zc=-s*yMid+c*mid;
 const hy=Math.abs(c)*halfWidth+Math.abs(s)*half+radius*Math.abs(delta);
 const hz=Math.abs(s)*halfWidth+Math.abs(c)*half+radius*Math.abs(delta);
 const j0=Math.max(0,Math.ceil((yc-hy-cy-stockEps)/dy)),j1=Math.min(ny-1,Math.floor((yc+hy-cy+stockEps)/dy));
 const k0=Math.max(0,Math.ceil((zc-hz-cz-stockEps)/dz)),k1=Math.min(nz-1,Math.floor((zc+hz-cz+stockEps)/dz));
 const left=Math.max(0,Math.ceil((x+Math.min(0,vx)-reach-cx)/dx));
 const right=Math.min(nx-1,Math.floor((x+Math.max(0,vx)+reach-cx)/dx));
 let best=null;
 for(let iz=k0;iz<=k1;iz++)for(let j=j0;j<=j1;j++){
  const Y=cy+j*dy,Z=cz+iz*dz;
  const v=c*Y-s*Z-y,h=s*Y+c*Z-z,dv=dc*Y-ds*Z-vy,dh=ds*Y+dc*Z-vz;
  const limit=(best?.gap??pad)+bend;
  if(Math.min(v,v+dv)>part.radius+limit||Math.max(v,v+dv)<-part.radius-limit||
     Math.min(h,h+dh)>part.high+limit||Math.max(h,h+dh)<part.low-limit)continue;
  const base=(iz*ny+j)*nx;
  const arc=turn?{angle,delta,y:Y,z:Z,ty:y,tz:z,vy,vz,error:bend}:null;
  // The indexed simulator applies its cutting field in batches. Exclude
  // voxels already swept during this batch, using its exact projection.
  const row=field&&!turn?Math.max(0,Math.min(field.ny-1,Math.floor((origin[1]+v+y-field.y0)/field.dy+1e-10)))*field.nx:-1;
  for(let i=left;i<=right;i++){
   if(!cells[base+i])continue;
   const X=cx+i*dx;
   if(row>=0){
    const col=Math.max(0,Math.min(field.nx-1,Math.floor((origin[0]+X-field.x0)/field.dx+1e-10)));
    if(origin[2]+h+z>field.heights[row+col]+stockEps)continue;
   }
   const candidate=stockContact(part,pad,priorCut,best,X-x,v,h,h,-vx,dv,dh,arc);
   if(candidate!==best&&candidate?.collision&&row>=0&&
      field.provenCut?.(base+i,origin[0]+X,origin[1]+v+y,origin[2]+h+z))continue;
   best=candidate;
   if(best?.collision?best.fraction===0:best&&best.gap<=Math.max(part.low-Math.max(h,h+dh),Math.min(h,h+dh)-part.high))break;
  }
  if(best?.collision&&best.fraction===0)break;
 }
 if(!best)return previous;
 best.fraction=(k+best.fraction)/bins;
 if(previous?.collision)return best.collision&&best.fraction<previous.fraction?best:previous;
 return !previous||best.collision||best.gap<previous.gap?best:previous;
}
