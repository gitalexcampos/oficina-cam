// @ts-check
// Offset the actual chains, independently of the distance-transform mask.
// Keep material to the right of each directed edge (outer CCW, holes CW).
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];

function offset(loop,hole,r,sag){
 const area=loop.reduce((sum,[x,y],i)=>{
  const [u,v]=loop[(i+1)%loop.length];
  return sum+x*v-u*y;
 },0);
 const points=(area<0)===hole?loop:loop.slice().reverse();
 const normals=points.map((a,i)=>{
  const b=points[(i+1)%points.length],d=distance(a,b);
  return [(a[1]-b[1])/d,(b[0]-a[0])/d];
 });
 const result=[];
 for(const [i,[x,y]] of points.entries()){
  const [u,v]=normals.at(i-1),[a,b]=normals[i];
  const turn=Math.atan2(u*b-v*a,u*a+v*b);
  // Intersect successive tangents. At a reentrant corner subdivide the
  // normal fan so even the middle of a chord respects the radial guard.
  const n=Math.max(1,Math.ceil(-turn/(2*Math.acos(r/(r+sag)))));
  if(!Number.isFinite(n)||result.length+n>1000000)throw Error('Fronteira da seleção muito complexa. Reduza a região.');
  const length=r/Math.cos(turn/(2*n));
  for(let j=0;j<n;j++){
   const t=Math.atan2(v,u)+(j+.5)*turn/n;
   result.push([x+length*Math.cos(t),y+length*Math.sin(t)]);
  }
 }
 result.push(result[0]);
 return result;
}

const wallSag=tolerance=>Math.min(.004,tolerance/12);

export function pocketWalls(cavities,guard,tolerance){
 return cavities.flatMap(cavity=>cavity.loops.map((loop,i)=>offset(loop,i>0,guard+.001,wallSag(tolerance))));
}

// Clip only where another wall occludes the offset. Segment clearance
// proves whole retained intervals. Distance is 1-Lipschitz on rejected ones.
export function clipPocketWalls(offsets,boundary,guard,tolerance,belongs){
 const sag=wallSag(tolerance),walls=[];
 let calls=0;
 for(const points of offsets){
  const chains=[];
  let current;
  function clip(a,b){
   if(++calls>1000000)throw Error('Fronteira da seleção muito complexa. Reduza a região.');
   const d=distance(a,b);
   if(d<1e-9)return;
   if(boundary.segmentClearance(a,b)>=guard+.0008){
    if(!belongs(mid(a,b)))return;
    if(!current||current.at(-1)!==a){
     current=[a];
     chains.push(current);
    }
    current.push(b);
    return;
   }
   const m=mid(a,b);
   if(d<=sag||boundary.query(...m).distance+d/2<guard)return;
   clip(a,m);
   clip(m,b);
  }
  for(let j=1;j<points.length;j++)clip(points[j-1],points[j]);
  if(chains.length>1&&chains[0][0]===chains.at(-1).at(-1)){
   const last=chains.pop();
   chains[0]=last.concat(chains[0].slice(1));
  }
  for(const row of chains)walls.push(row);
 }
 return walls;
}

// A centre displacement <= t puts the entire reachable flat disk within t
// of the sweep, including bull noses. Prove a segment at once when both
// ends fit the same capsule (convex), otherwise subdivide at changes of cut.
export function missingWallSegments(walls,rows,tolerance){
 // fitMach3Arcs bounds deviation from each G54 chord in both directions.
 const uncertainty=.001+Math.min(.02,tolerance/4);
 const pitch=Math.max(1,8*tolerance),bins=new Map();
 const bin=v=>Math.floor(v/pitch);
 const key=(x,y)=>x+y*1048576;
 for(const row of rows)for(let i=1;i<row.length;i++){
  const a=row[i-1],b=row[i],dx=b[0]-a[0],dy=b[1]-a[1],q=dx*dx+dy*dy;
  const segment={a,dx,dy,q};
  const n=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/pitch));
  let previous;
  for(let j=0;j<=n;j++){
   const k=key(bin(a[0]+dx*j/n),bin(a[1]+dy*j/n));
   if(k===previous)continue;
   previous=k;
   const list=bins.get(k);
   if(list)list.push(segment);
   else bins.set(k,[segment]);
  }
 }
 function fits(p,{a,dx,dy,q},r){
  const x=p[0]-a[0],y=p[1]-a[1],t=q?Math.max(0,Math.min(1,(x*dx+y*dy)/q)):0;
  return (x-t*dx)**2+(y-t*dy)**2<=r*r;
 }
 function covered(a,b,r){
  const x=bin(a[0]),y=bin(a[1]);
  let start=false;
  for(let u=x-1;u<=x+1;u++)for(let v=y-1;v<=y+1;v++){
   const list=bins.get(key(u,v));
   if(!list)continue;
   for(const line of list)if(fits(a,line,r)){
    start=true;
    if(fits(b,line,r))return true;
   }
  }
  if(!start||distance(a,b)<.0001)return false;
  const m=mid(a,b);
  return covered(a,m,r)&&covered(m,b,r);
 }
 let missing=0;
 for(const row of walls)for(let i=1;i<row.length;i++){
  const a=row[i-1],b=row[i];
  // Reserve NC rounding and arc fitting out of the requested tolerance.
  // Near a junction allow both incident edges their chord budget. Never
  // extend that extra budget more than two tolerances along either edge.
  const r=tolerance-uncertainty;
  if(covered(a,b,r))continue;
  const t=Math.min(.5,2*tolerance/distance(a,b));
  const u=[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])];
  const v=[b[0]+t*(a[0]-b[0]),b[1]+t*(a[1]-b[1])];
  if(!covered(a,u,r+tolerance)||!covered(v,b,r+tolerance)||t<.5&&!covered(u,v,r))missing++;
 }
 return missing;
}

// Join the clipped chains at the two mouths of an impassable neck.
// No bridge across a gap unless the same exact clearance proof succeeds.
export function wallLoops(walls,boundary,guard,tolerance){
 const loops=[],open=[];
 for(const row of walls){
  if(row[0]===row.at(-1))loops.push(row);
  else open.push(row);
 }
 while(open.length){
  const row=open.pop().slice();
  for(;;){
   const a=row.at(-1);
   let best=2*tolerance,index=-2;
   for(let i=-1;i<open.length;i++){
    const b=(i<0?row:open[i])[0],d=distance(a,b);
    if(d<best&&boundary.segmentClearance(a,b)>=guard+.0008){
     best=d;
     index=i;
    }
   }
   if(index===-2)return null;
   if(index===-1){
    row.push(row[0]);
    loops.push(row);
    break;
   }
   for(const point of open.splice(index,1)[0])row.push(point);
  }
 }
 return loops.map(row=>{
  const area=row.reduce((sum,[x,y],i)=>i?sum+row[i-1][0]*y-row[i-1][1]*x:0,0);
  // Retain seam choices on long straight spans. Cutting direction is
  // reversed, if requested, by the usual ordering pass.
  const points=[];
  for(let i=1;i<row.length;i++){
   const a=row[i-1],b=row[i],n=Math.ceil(distance(a,b)/(2*guard));
   if(points.length+n>1000000)throw Error('Fronteira da seleção muito complexa. Reduza a região.');
   for(let j=0;j<n;j++)points.push([a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n]);
  }
  points.push(points[0]);
  return area>0?points.reverse():points;
 });
}
