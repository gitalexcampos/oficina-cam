// Local contour geometry follows the exact protected STL projection. The
// coarse planner discovers regions; this module changes their actual paths.
export function refineAdaptiveContour(front,level,target,tolerance,maxTravel,stats,{maximumProjectedPoints=1000000}={}){
 const chordTolerance=tolerance/2,source=front.points;
 const distanceToLine=(point,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],q=dx*dx+dy*dy,t=q?Math.max(0,Math.min(1,((point[0]-a[0])*dx+(point[1]-a[1])*dy)/q)):0;return Math.hypot(point[0]-a[0]-t*dx,point[1]-a[1]-t*dy);};
 const project=point=>{
  if(++stats.projectedPoints>maximumProjectedPoints)throw Error('Refinamento adaptativo excede 1 milhão de amostras. Aumente a tolerância ou reduza a região.');
  let value=point.slice();
  for(let i=0;i<12;i++){
   const hit=level.query(value[0],value[1]);if(!Number.isFinite(hit.distance)||!hit.nearest)return value;if(hit.distance<1e-10)return null;
   if(Math.abs(hit.distance-target)<=Math.max(.0005,tolerance/32))return value;
   const scale=target/hit.distance,next=[hit.nearest[0]+(value[0]-hit.nearest[0])*scale,hit.nearest[1]+(value[1]-hit.nearest[1])*scale];
   if(Math.hypot(next[0]-point[0],next[1]-point[1])>maxTravel)return null;value=next;
  }
  return Math.abs(level.query(value[0],value[1]).distance-target)<=tolerance/8?value:null;
 };
 const projected=[];
 for(const point of source){const value=project(point);if(!value){stats.unrefinedContours++;return null;}if(!projected.length||Math.hypot(value[0]-projected.at(-1)[0],value[1]-projected.at(-1)[1])>1e-8)projected.push(value);}
 if(projected.length<2){stats.unrefinedContours++;return null;}
 if(front.closed){if(Math.hypot(projected[0][0]-projected.at(-1)[0],projected[0][1]-projected.at(-1)[1])>1e-8)projected.push(projected[0].slice());else projected[projected.length-1]=projected[0].slice();}
 const keep=new Uint8Array(projected.length);keep[0]=keep[projected.length-1]=1;const stack=[[0,projected.length-1]];
 while(stack.length){const [a,b]=stack.pop();let maximum=tolerance/4,index=-1;for(let i=a+1;i<b;i++){const d=distanceToLine(projected[i],projected[a],projected[b]);if(d>maximum){maximum=d;index=i;}}if(index>=0){keep[index]=1;stack.push([a,index],[index,b]);}}
 const reduced=projected.filter((_,i)=>keep[i]);stats.simplifiedPoints+=projected.length-reduced.length;
 const output=[reduced[0]];
 const segment=(a,b,depth)=>{
  const middle=project([(a[0]+b[0])/2,(a[1]+b[1])/2]);if(!middle)return false;
  const error=distanceToLine(middle,a,b),length=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const near=level.segmentClearance?level.segmentClearance(a,b):Math.min(level.query(a[0],a[1]).distance,level.query(b[0],b[1]).distance)-length;
  if(error>chordTolerance||near<target-chordTolerance-.0005){if(depth>=16||length<.001)return false;stats.subdivisions++;return segment(a,middle,depth+1)&&segment(middle,b,depth+1);}
  stats.testedChordError=Math.max(stats.testedChordError,error);output.push(b);return true;
 };
 for(let i=1;i<reduced.length;i++)if(!segment(reduced[i-1],reduced[i],0)){stats.unrefinedContours++;return null;}
 for(let i=1;i<output.length;i++){const length=Math.hypot(output[i][0]-output[i-1][0],output[i][1]-output[i-1][1]);if(length>1e-8){stats.minSegmentLength=Math.min(stats.minSegmentLength,length);stats.maxSegmentLength=Math.max(stats.maxSegmentLength,length);}}
 stats.refinedContours++;return output;
}
