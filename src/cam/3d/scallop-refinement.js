import {contourIsolines} from '../2d/contours-2d.js';
import {sweptHeight} from '../../simulation/simulation.js';

const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);

// Project a missed contact along the surface normal to the ball's axis.
// This is only a search mask. Neither reach nor removal can be inferred
// from it: both are checked on the actual rounded 3D cutter sweep.
function contactBands(grid,p,radius,shell,limits,residuals){
 const {nx,ny,n,mask,z,normalX,normalY,normalZ,h}=grid;
 const wanted=new Uint8Array(n),unmet=new Uint8Array(n);
 let sample=0,count=0;
 for(let i=0;i<n;i++)if(mask[i]){
  const residual=residuals[sample++];
  if(residual!==null&&residual<=p.scallopHeight+1e-8)continue;
  unmet[i]=residual===null?2:1;
  const offset=radius+shell;
  if(z[i]+offset*normalZ[i]-radius>limits.top+1e-8)continue;
  const x=Math.round(i%nx+normalX[i]*offset/h),y=Math.round(Math.floor(i/nx)+normalY[i]*offset/h);
  if(x<1||x>=nx-1||y<1||y>=ny-1||!mask[y*nx+x])continue;
  count++;
  for(let j=y-1;j<=y+1;j++)for(let k=x-1;k<=x+1;k++)if(mask[j*nx+k])wanted[j*nx+k]=1;
 }
 return {wanted,unmet,count};
}

// Only score samples brought inside the requested cusp. Cap work separately
// from the normal finishing pass; exhausted budgets keep the original path.
export function scallopRefinement({grid,field,positions,paths,p,radius,shell,limits,residuals,tip,certified,available,fixtureObstacles}){
 const {nx,ny,h,x0,y0,z,normalZ}=grid;
 const {wanted,unmet,count}=contactBands(grid,p,radius,shell,limits,residuals);
 if(!count)return [];
 const target=p.scallopHeight,candidates=[],gridTips=new Map();
 let length=0,work=0,points=0;
 for(const row of paths)for(let j=1;j<row.length;j++)length+=distance(row[j-1],row[j]);
 // A large ball or high density mask can span many bins. Limit the actual
 // sample visits, not just the number of proposals.
 const budget=()=>work<10000000&&points<42000&&available();
 function consider(row){
  if(row.length<2)return;
  const hits=new Set();
  let span=0;
  for(let j=1;j<row.length;j++){
   const a=row[j-1],b=row[j];
   span+=distance(a,b);
   const ix=Math.max(0,Math.ceil((Math.min(a[0],b[0])-radius-x0)/h)),ex=Math.min(nx-1,Math.floor((Math.max(a[0],b[0])+radius-x0)/h));
   const iy=Math.max(0,Math.ceil((Math.min(a[1],b[1])-radius-y0)/h)),ey=Math.min(ny-1,Math.floor((Math.max(a[1],b[1])+radius-y0)/h));
   work+=(ex-ix+1)*(ey-iy+1);
   if(work>10000000)return;
   for(let y=iy;y<=ey;y++)for(let x=ix;x<=ex;x++){
    const k=y*nx+x;
    if(!unmet[k]||hits.has(k))continue;
    const cut=sweptHeight(x0+x*h,y0+y*h,a,b,radius,true);
    if((cut-z[k])*normalZ[k]-p.allowance<=target+1e-8)hits.add(k);
   }
  }
  if(hits.size)candidates.push({row,span,hits:[...hits]});
 }
 function trace(pointsXY,onGrid=false){
  let row=[],prior=null;
  const flush=()=>{consider(row);row=[];};
  function segment(a,b,level){
   if(distance(a,b)<1e-8)return;
   if(Math.abs(a[2]-b[2])<=Math.max(2*h,p.meshTolerance)&&certified(a,b)&&
      (!fixtureObstacles||fixtureObstacles.segmentClear(a,b,.002))){
    if(!row.length)row.push(a);
    row.push(b);return;
   }
   if(level&&budget()&&Math.hypot(b[0]-a[0],b[1]-a[1])>.02){
    const mid=tip([(a[0]+b[0])/2,(a[1]+b[1])/2]);
    if(mid){segment(a,mid,level-1);segment(mid,b,level-1);return;}
   }
   flush();
  }
  for(const [x,y] of pointsXY){
   if(!budget())break;
   const index=Math.round((y-y0)/h)*nx+Math.round((x-x0)/h);
   if(!wanted[index]){flush();prior=null;continue;}
   points++;
   // Transverse sweeps visit the same node in both directions. Cache only
   // true grid nodes, never nearby points of a metric contour.
   const q=onGrid&&gridTips.has(index)?gridTips.get(index):tip([x,y]);
   if(onGrid)gridTips.set(index,q);
   if(!q)flush();
   else if(prior)segment(prior,q,2);
   prior=q;
  }
  flush();
 }

 // Interleave the metric contours only inside the residual bands. A local
 // transverse sweep also covers thin branches where isolines terminate.
 const levels=positions.slice(1).map((v,i)=>(v+positions[i])/2);
 if(positions.length)levels.unshift(positions[0]*.55);
 for(const level of levels){
  if(!budget())break;
  for(const loop of contourIsolines(field,nx,ny,h,level)){
   if(!budget())break;
   trace(loop.map(([x,y])=>[x+x0+h/2,y+y0+h/2]));
  }
 }
 for(const alongX of [true,false]){
  const n=alongX?ny:nx,m=alongX?nx:ny;
  for(let j=1;j<n-1&&budget();j++){
   let strip=[];
   for(let k=1;k<m;k++){
    const index=alongX?j*nx+k:k*nx+j;
    if(wanted[index])strip.push(grid.xy(index));
    else if(strip.length){if(strip.length>1)trace(strip,true);strip=[];}
   }
  }
 }
 // Favor long productive passes over isolated points. Do not count the same
 // sample twice when candidates overlap, even across different directions.
 const gain=c=>c.hits.reduce((sum,i)=>sum+(unmet[i]===2?3:unmet[i]),0);
 const price=c=>c.span+Math.max(2*radius,12*h);
 for(const c of candidates)c.score=gain(c)/price(c);
 candidates.sort((a,b)=>b.score-a.score);
 const chosen=[];
 let allowance=Math.max(4*radius,.42*length);
 const limit=Math.min(160,Math.max(6,Math.ceil(length/12)));
 for(const c of candidates){
  if(chosen.length>=limit)break;
  if(c.span>allowance)continue;
  const benefit=gain(c);
  if(benefit<Math.max(3,.35*c.hits.length,.42*price(c)/h))continue;
  for(const index of c.hits)unmet[index]=0;
  chosen.push(c.row);
  allowance-=c.span;
 }
 // No continuous links are introduced here. Each new pass goes through the
 // ordinary retract, stock replay, lead and fixture checks of the engine.
 const ordered=[];
 let at=paths[Math.max(0,paths.length-2)]?.at(-1)??chosen[0]?.[0];
 while(chosen.length){
  let index=0,best=Infinity,flip=false;
  for(const [i,row] of chosen.entries()){
   const start=distance(at,row[0]),end=distance(at,row.at(-1));
   if(Math.min(start,end)<best){index=i;best=Math.min(start,end);flip=end<start;}
  }
  const [row]=chosen.splice(index,1);
  if(flip)row.reverse();
  ordered.push(row);at=row.at(-1);
 }
 return ordered;
}
