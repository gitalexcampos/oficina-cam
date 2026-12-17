import {nativePhotoMask} from './image-kernel.js';

// Squared distance from every sample to the nearest alpha-zero rectangle.
// Pixels extend halfway to their neighbours. Work in mm in both directions,
// even if the two grid spacings differ. Time and storage are linear in pixels.
function maskDistances(bytes,cols,rows,dx,dy){
 const d=new Float64Array(cols*rows);
 for(let y=0;y<rows;y++){
  const start=y*cols;
  let last=-Infinity;
  for(let x=0;x<cols;x++){
   const i=start+x;
   if(!bytes[2*i+1])last=x;
   d[i]=(Math.max(0,x-last-.5)*dx)**2;
  }
  last=Infinity;
  for(let x=cols-1;x>=0;x--){
   const i=start+x;
   if(!bytes[2*i+1])last=x;
   d[i]=Math.min(d[i],(Math.max(0,last-x-.5)*dx)**2);
  }
 }

 // For integer query rows the nearest Y on a rectangle is either its centre
 // or one of its edges. Insert both at half-row resolution and take the lower
 // envelope of the resulting squared-distance parabolas, column by column.
 const n=2*rows-1,cost=new Float64Array(n),site=new Int32Array(n),begin=new Float64Array(n);
 const scale=(dy/2)**2;
 for(let x=0;x<cols;x++){
  let end=-1;
  for(let j=0;j<n;j++){
   const i=(j>>1)*cols+x;
   cost[j]=j%2?Math.min(d[i],d[i+cols]):d[i];
   if(!Number.isFinite(cost[j]))continue;
   let cross;
   while(end>=0){
    const k=site[end];
    cross=(j+k)/2+(cost[j]-cost[k])/(2*scale*(j-k));
    if(cross>begin[end])break;
    end--;
   }
   site[++end]=j;begin[end]=end?cross:-Infinity;
  }
  for(let y=0,k=0;y<rows;y++){
   while(k<end&&begin[k+1]<=2*y)k++;
   const j=site[k];
   d[y*cols+x]=cost[j]+scale*(2*y-j)**2;
  }
 }
 return d;
}

// Clamp depths BEFORE bilinear interpolation. Split paths at half-cell
// boundaries and skip intervals whose nearest sample has a zero limit.
export function photoMaskLimits(bytes,cols,rows,width,height,tool){
 const native=nativePhotoMask(bytes,cols,rows,width,height,tool);
 if(native!==undefined)return native;
 let first=1;
 while(first<bytes.length&&bytes[first]!==0)first+=2;
 if(first>=bytes.length)return null;
 const dx=width/(cols-1),dy=height/(rows-1),limits=maskDistances(bytes,cols,rows,dx,dy);
 const slope=Math.tan(tool.vAngle*Math.PI/360);
 const protection=tool.photo?.finish?.protect?tool.photo.finish:null;
 const tip=(tool.tipDiameter+(protection?.tipError??0))/2;
 const zMargin=.005+(protection?.zError??0); // Chord simplification. NC rounds Z up.
 const xyMargin=.001; // Covers both XY axes rounded to the nearest .001 mm.

 // Distance to the mask is 1-Lipschitz. Under bilinear weights the RMS
 // distance to the four corners is at most half a cell diagonal. Subtract
 // that bound so the interpolated cutter radius fits between samples too.
 // Clamping to zero is safe on a retained half-cell: the nearest corner
 // has positive clearance, and every other corner is at least as far from
 // the query point, so its Lipschitz upper bound is also nonnegative.
 const guard=Math.hypot(dx,dy)/2+xyMargin+tip;
 for(let i=0;i<limits.length;i++)limits[i]=Math.max(0,(Math.sqrt(limits[i])-guard)/slope-zMargin);
 return limits;
}
