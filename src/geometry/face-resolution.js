import {isSpecialMill,cutterProfile} from '../tools/cutter.js';
import {createSelectionGeometry} from './selection-geometry.js';
import {selectedCavities} from '../cam/3d/cavity.js';

// Clip a straight XYZ move to the exact inward offset of an XY selection.
// Every transition lies on an edge capsule: its parallel sides or endpoint
// circles. Enumerating those events cannot miss a narrow hole between probes.
export function clipPathsToSelection(paths,selection,radius){
 const output=[];let work=0,points=0;
 const segments=selection.boundarySegments;
 const same=(a,b)=>a&&b&&a.every((v,i)=>Math.abs(v-b[i])<1e-9);
 const append=(run,point)=>{
  if(same(run.at(-1),point))return;
  if(run.length>1){const a=run.at(-2),b=run.at(-1),u=b.map((v,i)=>v-a[i]),v=point.map((v,i)=>v-b[i]),cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
   if(Math.hypot(...cross)<=1e-10*Math.max(1,Math.hypot(...u)*Math.hypot(...v))&&u.reduce((s,n,i)=>s+n*v[i],0)>=0){run[run.length-1]=point;return;}}
  run.push(point);
 };
 for(const row of paths){let run=[];
  const flush=()=>{if(run.length>1){points+=run.length;if(points>350000)throw Error('A seleção por tolerância excede 350 mil pontos. Reduza a região ou a quantidade de passadas.');output.push(run);}run=[];};
  for(let k=1;k<row.length;k++){
   const a=row[k-1],b=row[k],dx=b[0]-a[0],dy=b[1]-a[1],length2=dx*dx+dy*dy,events=[0,1];
   if(length2<1e-20){if(selection.query(a[0],a[1]).distance>=radius){if(!same(run.at(-1),a))flush();append(run,a);append(run,b);}else flush();continue;}
   const event=t=>{if(t>1e-12&&t<1-1e-12)events.push(t);};
   const circle=c=>{const x=a[0]-c[0],y=a[1]-c[1],dot=x*dx+y*dy,discriminant=dot*dot-length2*(x*x+y*y-radius*radius);if(discriminant<0)return;const root=Math.sqrt(discriminant);event((-dot-root)/length2);event((-dot+root)/length2);};
   for(const [c,d] of segments){
    if(++work>20000000)throw Error('Limite de cálculo da seleção por tolerância. Reduza a quantidade de passadas ou a complexidade da seleção.');
    if(Math.max(a[0],b[0])+radius<Math.min(c[0],d[0])||Math.min(a[0],b[0])-radius>Math.max(c[0],d[0])||Math.max(a[1],b[1])+radius<Math.min(c[1],d[1])||Math.min(a[1],b[1])-radius>Math.max(c[1],d[1]))continue;
    circle(c);circle(d);
    const ex=d[0]-c[0],ey=d[1]-c[1],edge2=ex*ex+ey*ey,cross=ex*dy-ey*dx,at=ex*(a[1]-c[1])-ey*(a[0]-c[0]);
    if(edge2>1e-20&&Math.abs(cross)>1e-20)for(const sign of [-1,1]){const t=(sign*radius*Math.sqrt(edge2)-at)/cross,along=((a[0]+t*dx-c[0])*ex+(a[1]+t*dy-c[1])*ey)/edge2;if(along>=-1e-10&&along<=1+1e-10)event(t);}
   }
   events.sort((x,y)=>x-y);const unique=events.filter((t,i)=>!i||t-events[i-1]>1e-11),at=t=>a.map((v,i)=>v+t*(b[i]-v));
   for(let q=1;q<unique.length;q++){
    const lo=unique[q-1],hi=unique[q],mid=(lo+hi)/2;
    if(selection.query(a[0]+mid*dx,a[1]+mid*dy).distance<radius-1e-9){flush();continue;}
    const start=at(lo),end=at(hi);
    if(selection.segmentClearance(start,end)<radius-1e-8){flush();continue;}
    if(!same(run.at(-1),start))flush();append(run,start);append(run,end);
   }
  }flush();
 }
 if(!output.length)throw Error('Nenhum corte dentro da seleção para esta ferramenta. Confira a área, o diâmetro e as alturas.');
 return output;
}

export function applyFaceResolution(model,p,result){
 const selected=(p.areaMode??'stock')!=='stock',geometry=selected?createSelectionGeometry(model,p):null;
 if(geometry){result.paths=clipPathsToSelection(result.paths,geometry,(isSpecialMill(p)?cutterProfile(p).radius:p.diameter/2)+.004);const cavities=p.areaMode==='cavity'?selectedCavities(p):null;result.area={mode:p.areaMode,h:0,selected:cavities?.length??geometry.stats?.sourceTriangles??p.areaFaces?.length??0,method:'exact-selection-boundary',...(cavities?{planeZ:cavities[0].planeZ,planeZs:cavities.map(data=>data.planeZ),islands:cavities.reduce((sum,data)=>sum+data.loops.length-1,0)}:{})};result.face.cutPasses=result.paths.reduce((sum,row)=>sum+row.length-1,0);}
 result.mesh={mode:'adaptive',tolerance:p.meshTolerance??.1,method:'exact-straight-facing',exactStraightPaths:true,selectedBoundaries:selected,points:result.paths.reduce((sum,row)=>sum+row.length,0),...(geometry?{selection:{...geometry.stats}}:{}),limitations:[]};
 return result;
}
