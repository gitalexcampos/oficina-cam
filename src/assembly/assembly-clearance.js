import {assemblyKernelConflict,assemblyKernelSweep} from './assembly-kernel.js';

// Projected triangles form a union, not a convex hull. This retains concave
// corners and real through openings, but not a blind pocket's empty upper space.
// Spindle access is along Z, so disjoint heights cannot disambiguate an overlap.
const precision=1e-7,indices=new WeakMap();

export function createFootprintXY(xy,size,padding=0){
 if(!(xy instanceof Float64Array)||!xy.length||xy.length%6||!Number.isFinite(padding)||padding<0)
  throw Error('assembly.invalidLayout');
 const w=size[0],h=size[1];
 // Positive proof of a full rectangle: two projected triangles sharing a
 // diagonal. A bounding box alone is never evidence of a filled footprint.
 // Number corners from 0 to 3 by binary XY. Triangles missing opposite
 // corners fill the whole box, even if the other side is finely tessellated.
 let missing=0;
 for(let i=0;i<xy.length;i+=6){
  let mask=0;
  for(let j=i;j<i+6;j+=2){
   const x=xy[j],y=xy[j+1];
   if((x!==0&&x!==w)||(y!==0&&y!==h))break;
   mask|=1<<((y===h?2:0)+(x===w?1:0));
  }
  if(mask===7||mask===11||mask===13||mask===14)missing|=15-mask;
  if((missing&9)===9||(missing&6)===6)break;
 }
 return {xy,size:[w,h],padding,solidBox:(missing&9)===9||(missing&6)===6};
}

// Build only on demand. The same index is reused by every translated copy
// and by all cutter / shank / holder queries on that part.
function indexFor(shape){
 const cached=indices.get(shape);
 if(cached)return cached;
 const xy=shape.xy,n=xy.length/6,order=new Uint32Array(n);
 for(let i=0;i<n;i++)order[i]=6*i;
 function build(lo,hi){
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
  for(let i=lo;i<hi;i++){
   const o=order[i];
   x0=Math.min(x0,xy[o],xy[o+2],xy[o+4]);x1=Math.max(x1,xy[o],xy[o+2],xy[o+4]);
   y0=Math.min(y0,xy[o+1],xy[o+3],xy[o+5]);y1=Math.max(y1,xy[o+1],xy[o+3],xy[o+5]);
  }
  const node={x0,y0,x1,y1,lo,hi};
  if(hi-lo>8){
   const k=x1-x0>=y1-y0?0:1,pivot=1.5*(k?y0+y1:x0+x1);
   let mid=lo;
   for(let i=lo;i<hi;i++){
    const o=order[i]+k;
    if(xy[o]+xy[o+2]+xy[o+4]<pivot){
     const t=order[mid];order[mid++]=order[i];order[i]=t;
    }
   }
   if(Math.min(mid-lo,hi-mid)<(hi-lo)/8)mid=(lo+hi)>>>1;
   node.left=build(lo,mid);node.right=build(mid,hi);
  }
  return node;
 }
 const index={root:build(0,n),order};
 indices.set(shape,index);
 return index;
}

function nearEdges(x,y,b,j,d2){
 for(let i=0;i<6;i+=2){
  const start=j+i,end=j+(i+2)%6;
  const u=x-b[start],v=y-b[start+1],dx=b[end]-b[start],dy=b[end+1]-b[start+1];
  const len=dx*dx+dy*dy,t=len?Math.max(0,Math.min(1,(u*dx+v*dy)/len)):0;
  const rx=u-t*dx,ry=v-t*dy;
  if(rx*rx+ry*ry<d2)return true;
 }
 return false;
}

// Separating axes classify intersection; for a positive gap, corner-to-corner
// separation may be larger than all axis projections. Check Euclidean distances
// on every vertex-edge pair in that case, including degenerate projected walls.
function triangleConflict(a,i,b,j,dx,dy,gap){
 const ax=a[i],ay=a[i+1],bx=a[i+2],by=a[i+3],cx=a[i+4],cy=a[i+5];
 const px=b[j]+dx,py=b[j+1]+dy,qx=b[j+2]+dx,qy=b[j+3]+dy,rx=b[j+4]+dx,ry=b[j+5]+dy;
 const threshold=gap-precision;
 if(threshold<=0&&((bx-ax)*(cy-ay)===(cx-ax)*(by-ay)||(qx-px)*(ry-py)===(rx-px)*(qy-py)))return false;
 let separated=false;
 for(let edge=-2;edge<6;edge++){
  let x=+(edge===-2),y=+(edge===-1);
  if(edge>=0){
   const row=edge<3?a:b,base=edge<3?i:j,start=base+2*(edge%3),end=base+2*((edge+1)%3);
   x=row[end+1]-row[start+1];y=row[start]-row[end];
   const len=Math.sqrt(x*x+y*y);if(!len)continue;
   x/=len;y/=len;
  }
  const u=ax*x+ay*y,v=bx*x+by*y,w=cx*x+cy*y;
  const l=px*x+py*y,m=qx*x+qy*y,n=rx*x+ry*y;
  const a0=Math.min(u,v,w),a1=Math.max(u,v,w),b0=Math.min(l,m,n),b1=Math.max(l,m,n);
  if(threshold<=0){
   if(Math.min(a1,b1)-Math.max(a0,b0)<=precision)return false;
  }else{
   const dist=Math.max(b0-a1,a0-b1);
   if(dist>=threshold)return false;
   if(dist>0)separated=true;
  }
 }
 if(!separated)return true;
 const d2=threshold*threshold;
 for(let k=0;k<6;k+=2)if(nearEdges(a[i+k]-dx,a[i+k+1]-dy,b,j,d2)||
  nearEdges(b[j+k]+dx,b[j+k+1]+dy,a,i,d2))return true;
 return false;
}

function indexConflict(a,b,dx,dy,gap){
 const first=indexFor(a),second=indexFor(b),guard=Math.max(0,gap-precision);
 function visit(s,t){
  if(s.x1+guard<t.x0+dx||s.x0-guard>t.x1+dx||s.y1+guard<t.y0+dy||s.y0-guard>t.y1+dy)return false;
  if(s.left&&(!t.left||s.hi-s.lo>=t.hi-t.lo))return visit(s.left,t)||visit(s.right,t);
  if(t.left)return visit(s,t.left)||visit(s,t.right);
  for(let i=s.lo;i<s.hi;i++)for(let j=t.lo;j<t.hi;j++){
   if(triangleConflict(a.xy,first.order[i],b.xy,second.order[j],dx,dy,gap))return true;
  }
  return false;
 }
 return visit(first.root,second.root);
}

export function footprintsConflict(a,positionA,b,positionB,gap=0){
 const dx=positionB[0]-positionA[0],dy=positionB[1]-positionA[1];
 if(!Number.isFinite(gap)||gap<0||!Number.isFinite(dx)||!Number.isFinite(dy))throw Error('assembly.invalidLayout');
 gap+=a.padding+b.padding;
 const gx=Math.max(dx-a.size[0],-dx-b.size[0]),gy=Math.max(dy-a.size[1],-dy-b.size[1]);
 if(gap<=precision?gx>=-precision||gy>=-precision:Math.hypot(Math.max(gx,0),Math.max(gy,0))>=gap-precision)return false;
 if(a.solidBox&&b.solidBox)return true;
 return assemblyKernelConflict(a,positionA,b,positionB,gap)??indexConflict(a,b,dx,dy,gap);
}

// Sweep of a disk along a line, or the *entire* XY rectangle of a G0
// dog-leg. A positive radius preserves degenerate plunges and skinny walls.
export function footprintSweepConflict(shape,position,a,b,radius,rapid=false){
 if(!Number.isFinite(radius)||radius<=0)throw Error('assembly.invalidLayout');
 const x=a[0]-position[0],y=a[1]-position[1],u=b[0]-position[0],v=b[1]-position[1];
 const gap=radius+shape.padding+2*precision;
 if(Math.min(x,u)>shape.size[0]+gap||Math.max(x,u)<-gap||Math.min(y,v)>shape.size[1]+gap||Math.max(y,v)<-gap)return false;
 const accelerated=assemblyKernelSweep(shape,x,y,u,v,gap,rapid);
 if(accelerated!==null)return accelerated;
 const xy=rapid&&x!==u&&y!==v?[x,y,u,y,u,v,x,y,u,v,x,v]:[x,y,u,v,u,v];
 return indexConflict(shape,{xy},0,0,gap);
}
