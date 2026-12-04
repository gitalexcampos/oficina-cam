import {cutterProfile} from './cutter.js';
import {stockMargins} from './stock.js';
import {validatedPathArcs,mach3ArcSamples} from './arc-motion.js';

function localWork(point,origin){const d=point.map((v,i)=>v-origin.position[i]);return (origin.axes??[[1,0,0],[0,1,0],[0,0,1]]).map(axis=>axis.reduce((s,v,i)=>s+v*d[i],0));}
function localModel(point,origin){const axes=origin.axes??[[1,0,0],[0,1,0],[0,0,1]];return origin.position.map((v,i)=>v+point.reduce((s,n,j)=>s+n*axes[j][i],0));}
function localRounded(point,origin){return localModel(localWork(point,origin).map(v=>Number(v.toFixed(3))),origin);}
function localProjection(x,y,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],q=dx*dx+dy*dy,t=q?Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/q)):0;return {distance:Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy),t};}

// Upper bounds for the stock remaining after this operation's already emitted
// cuts. A cell is lowered only when ONE real cutter position covers its entire
// square. No prior operation or point-sampled removal grid is assumed cleared.
// The certificate deliberately uses the tool's complete radial envelope for
// rapids, including a tapered tool's wider cutting section.
export function applyLocalLinks(model,result,progress=()=>{}){
 const {p,paths,origin}=result;
 if(p.operation==='adaptive3d'||!paths?.length||!origin)return result;
 // Facing can intentionally cover stock that is wider than the setup. Its
 // extra strip is real uncut stock for clearance certificates, not empty air.
 const profile=cutterProfile(p),radius=profile.radius,[stockX,stockY]=stockMargins(p),expandedFace=p.operation==='face'&&(p.areaMode??'stock')==='stock',mx=stockX+(expandedFace?p.faceMarginX??0:0),my=stockY+(expandedFace?p.faceMarginY??0:0),width=model.size[0]+2*mx,height=model.size[1]+2*my;
 if(!Number.isFinite(radius)||radius<=0||!Number.isFinite(width*height)||width<=0||height<=0)return result;
 const x0=-mx,y0=-my,roundGuard=.004,clearance=.5;
 let h=Math.max(.05,Math.min(.5,radius/8),Math.sqrt(width*height/65000));
 while(Math.ceil(width/h)*Math.ceil(height/h)>65000)h*=1.025;
 const nx=Math.ceil(width/h),ny=Math.ceil(height/h),diagonal=h*Math.SQRT2/2;
 let initialTop=Math.max(p.top,result.limits?.stockTop??p.top);
 // Prepared-stock limits can retain STL peaks above the nominal upper line.
 // A uniform upper envelope also protects them, at the cost of some clearance.
 if(result.limits?.assumesClearedAbove)for(const triangle of model.triangles)for(const k of [2,5,8])initialTop=Math.max(initialTop,triangle[k]+p.allowance);
 const remaining=new Float64Array(nx*ny).fill(initialTop),oz=origin.position[2],ceilZ=z=>oz+Math.ceil((z-oz)*1000-1e-8)/1000;
 const maxWork=12000000;let testedCells=0,replayLimited=false,localRetracts=0,localEntries=0,savedVerticalDistance=0;
 const bounds=(a,b,r)=>({loX:Math.max(0,Math.floor((Math.min(a[0],b[0])-r-x0)/h)),hiX:Math.min(nx-1,Math.floor((Math.max(a[0],b[0])+r-x0)/h)),loY:Math.max(0,Math.floor((Math.min(a[1],b[1])-r-y0)/h)),hiY:Math.min(ny-1,Math.floor((Math.max(a[1],b[1])+r-y0)/h))});
 const upperAlong=(a,b)=>{
  const box=bounds(a,b,radius+roundGuard);let upper=-Infinity;
  for(let y=box.loY;y<=box.hiY;y++)for(let x=box.loX;x<=box.hiX;x++){
   if(++testedCells>maxWork){replayLimited=true;return initialTop;}
   const distance=localProjection(x0+(x+.5)*h,y0+(y+.5)*h,a,b).distance;
   // The nearest possible point of the square has the lowest profile offset.
   // At any other point the cutter bottom is higher, so this bounds the tip Z
   // required along the entire rapid capsule, not just at cell centers.
   if(distance<=radius+roundGuard+diagonal){const nearest=Math.max(0,distance-diagonal-roundGuard);upper=Math.max(upper,remaining[y*nx+x]-profile.offset(Math.min(radius,nearest)));}
  }
  return upper;
 };
 const cut=(a,b)=>{
  if(replayLimited)return;
  const box=bounds(a,b,radius-roundGuard);
  for(let y=box.loY;y<=box.hiY;y++)for(let x=box.loX;x<=box.hiX;x++){
   if(++testedCells>maxWork){replayLimited=true;return;}
   const projection=localProjection(x0+(x+.5)*h,y0+(y+.5)*h,a,b),distance=projection.distance+diagonal+roundGuard;
   if(distance>radius)continue;
   // At this real path position the entire square is inside the tool. The
   // monotone profile bounds the highest residual surface anywhere in it.
   const top=a[2]+(b[2]-a[2])*projection.t+profile.offset(distance)+roundGuard,k=y*nx+x;
   if(Number.isFinite(top))remaining[k]=Math.min(remaining[k],top);
  }
 };
 const entries=new Array(paths.length).fill(p.safe),retracts=new Array(paths.length).fill(p.safe);
 for(let index=0;index<paths.length;index++){
  const row=paths[index];if(!row.length)continue;
  if(index%100===0)progress({message:'Conferindo ligações livres: '+(index+1)+'/'+paths.length+'…'});
  const first=localRounded(row[0],origin),old=index?localRounded(paths[index-1].at(-1),origin):null;
  if(index&&old){
   const entry=ceilZ(Math.max(row[0][2],first[2],upperAlong(first,first)+clearance));
   if(Number.isFinite(entry)&&entry<=p.safe&&entry>=row[0][2])entries[index]=entry;
   const retract=ceilZ(Math.max(paths[index-1].at(-1)[2],old[2],row[0][2],first[2],entries[index],upperAlong(old,first)+clearance));
   if(Number.isFinite(retract)&&retract<=p.safe&&retract>=entries[index])retracts[index]=retract;
   if(entries[index]<p.safe-.0005)localEntries++;
   if(retracts[index]<p.safe-.0005){localRetracts++;savedVerticalDistance+=2*(p.safe-retracts[index]);}
  }
  // The actual plunge reaches the first point; only that final position is
  // needed to certify a (conservative) subset of its removal.
  cut(first,first);
  const arcs=new Map(validatedPathArcs(result,index,origin).map(arc=>[arc.start,arc]));
  for(let point=1;point<row.length;point++){
   const arc=arcs.get(point-1);
   if(arc){
    // Samples lie on the exported arc itself. Using disks at those positions
    // is conservative even for a vertical-plane arc; chord interiors are NOT
    // recorded as cut, avoiding arc/chord deviations in the stock proof.
    for(const sample of mach3ArcSamples(arc,origin,.02))cut(sample,sample);
    point=arc.end;
   }else cut(localRounded(row[point-1],origin),localRounded(row[point],origin));
  }
 }
 result.pathEntryHeights=entries;result.pathRetractHeights=retracts;
 result.links={method:'conservative-remaining-stock',clearance,localRetracts,localEntries,fullRetracts:paths.length-localRetracts,savedVerticalDistance,gridResolution:h,gridCells:nx*ny,testedCells:Math.min(testedCells,maxWork+1),replayLimited};
 return result;
}
