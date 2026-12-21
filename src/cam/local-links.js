import {createLinkKernel} from './link-kernel.js';
import {cutterProfile,getToolReach} from '../tools/cutter.js';
import {stockMargins} from '../geometry/stock.js';
import {validatedPathArcs,mach3ArcSamples} from './arc-motion.js';
import {createSurfaceOracle} from './3d/surface-resolution.js';
import {restrictArea} from './2d/area.js';
import {pathDirectLink} from './engine.js';
import {parallelFrame} from './3d/parallel-frame.js';
import {createParallelLoop} from './3d/parallel-loops.js';

function localWork(point,origin){const d=point.map((v,i)=>v-origin.position[i]);return (origin.axes??[[1,0,0],[0,1,0],[0,0,1]]).map(axis=>axis.reduce((s,v,i)=>s+v*d[i],0));}
function localModel(point,origin){const axes=origin.axes??[[1,0,0],[0,1,0],[0,0,1]];return origin.position.map((v,i)=>v+point.reduce((s,n,j)=>s+n*axes[j][i],0));}
function localRounded(point,origin){return localModel(localWork(point,origin).map(v=>Number(v.toFixed(3))),origin);}
function localProjection(x,y,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],q=dx*dx+dy*dy,t=q?Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/q)):0;return {distance:Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy),t};}

// Upper bounds for the stock remaining after this operation's already emitted
// cuts. A cell is lowered only when ONE real cutter position covers its entire
// square. No prior operation or point-sampled removal grid is assumed cleared.
// The certificate deliberately uses the tool's complete radial envelope for
// rapids, including a tapered tool's wider cutting section.
export function applyLocalLinks(model,result,progress=()=>{},surfaceOracle=null,fixtureObstacles=null,layerBoundaries=null,transferReplay=false){
 const {p,paths,origin}=result;
 if(p.operation==='adaptive3d'||!transferReplay&&p.tool==='form'&&p.operation==='parallel'||!paths?.length||!origin)return result;
 // Facing can intentionally cover stock that is wider than the setup. Its
 // extra strip is real uncut stock for clearance certificates, not empty air.
 const profile=cutterProfile(p),radius=profile.radius,[stockX,stockY]=stockMargins(p),expandedFace=p.operation==='face'&&(p.areaMode??'stock')==='stock',mx=stockX+(expandedFace?p.faceMarginX??0:0),my=stockY+(expandedFace?p.faceMarginY??0:0),width=model.size[0]+2*mx,height=model.size[1]+2*my;
 // Independent replay considers the complete G0 rectangle and assembly.
 // It must not invent new raster turns or assume a pre-cleared blank.
 const scallop=transferReplay||p.operation==='scallop',shank=scallop?(p.shankDiameter??0)/2:0,holder=scallop?(p.holderDiameter??0)/2:0;
 const reach=getToolReach(p),rapidRadius=Math.max(radius,shank,holder);
 if(!Number.isFinite(radius)||radius<=0||!Number.isFinite(width*height)||width<=0||height<=0)return result;
 const x0=-mx,y0=-my,roundGuard=.004,clearance=.5;
 const cellLimit=transferReplay?220000:65000;
 let h=Math.max(.05,Math.min(.5,radius/(transferReplay?14:8)),Math.sqrt(width*height/cellLimit));
 while(Math.ceil(width/h)*Math.ceil(height/h)>cellLimit)h*=1.025;
 const nx=Math.ceil(width/h),ny=Math.ceil(height/h),diagonal=h*Math.SQRT2/2;
 let initialTop=Math.max(p.top,result.limits?.stockTop??p.top);
 // Prepared-stock limits can retain STL peaks above the nominal upper line.
 // A uniform upper envelope also protects them, at the cost of some clearance.
 if(result.limits?.assumesClearedAbove)for(const triangle of model.triangles)for(const k of [2,5,8])initialTop=Math.max(initialTop,triangle[k]+p.allowance);
 const oz=origin.position[2],ceilZ=z=>oz+Math.ceil((z-oz)*1000-1e-8)/1000;
 const maxWork=transferReplay?26000000:12000000;let testedCells=0,replayLimited=false,localRetracts=0,localEntries=0,savedVerticalDistance=0,directLinks=0,directDistance=0,directLimited=false,directWorkStart=null;
 const connections=new Array(paths.length).fill(null),smoothConnections=new Array(paths.length).fill(null),frame=p.operation==='parallel'?parallelFrame(p,origin):null;
 const native=transferReplay?null:createLinkKernel(p,profile,frame,result.limits,{nx,ny,x0,y0,h,initialTop,maxWork,roundGuard,clearance,oz,shank,holder,reach});
 const remaining=native?null:new Float64Array(nx*ny).fill(initialTop);
 let smoothLoops=0,loopArcs=0,loopSegments=0,smoothLimited=false,arcOracle=null,fixtureRetracts=0;
 // A short cross-feed between adjacent finishing rows is a CUT, not a rapid
 // through assumed empty stock. Certify its continuous full-cutter sweep
 // against every STL facet, retaining peaks outside the selected Z band.
 // Small scallops between rows can be removed at the programmed cutting feed.
 const directConnection=(a,b,candidate)=>{
  if(p.operation!=='parallel'||!Number.isFinite(p.step))return false;
  if(fixtureObstacles&&!fixtureObstacles.segmentClear(a,b,0,{vertical:false,kind:'cut'}))return false;
  if(native&&!candidate)return false;
  if(!native){
   const aa=frame.toScan(a),bb=frame.toScan(b),across=Math.abs(bb[1]-aa[1]),along=Math.abs(bb[0]-aa[0]),length=Math.hypot(b[0]-a[0],b[1]-a[1]);
   // A Z-clipped or sloping boundary shifts the row endpoint along the raster.
   // Allow up to two stepovers diagonally, but never skip the adjacent row.
   if(across<.0005||across>p.step+.002||along>p.step*2+.002||length>p.step*2+.004)return false;
   if(result.limits?.enabled&&(Math.min(a[2],b[2])<result.limits.bottom-1e-9||Math.max(a[2],b[2])>result.limits.top+1e-9))return false;
  }
  if(result.area){
   const pieces=restrictArea([[a,b]],result.area,true);let current=a;
   for(const piece of pieces){if(Math.hypot(...piece[0].map((n,i)=>n-current[i]))>1e-8)return false;current=piece.at(-1);}
   if(Math.hypot(...b.map((n,i)=>n-current[i]))>1e-8)return false;
  }
  surfaceOracle??=createSurfaceOracle(model,p,progress);
  directWorkStart??=surfaceOracle.stats.facetChecks;
  // This is an optional travel optimization. Keep every finishing pass and
  // fall back to the existing approach when its independent budget is spent.
  if(surfaceOracle.stats.facetChecks-directWorkStart+(arcOracle?.stats.facetChecks??0)>5000000){directLimited=true;return false;}
  return surfaceOracle.violation(a,b,true)<=1e-8;
 };
 const certifyLoop=(a,b,sagitta)=>{
  if(fixtureObstacles&&!fixtureObstacles.segmentClear(a,b,sagitta??0,{vertical:false,kind:'cut'}))return false;
  if(surfaceOracle.stats.facetChecks-directWorkStart+(arcOracle?.stats.facetChecks??0)>5000000){smoothLimited=true;return false;}
  if(!sagitta)return surfaceOracle.violation(a,b,true)<=1e-8;
  const dilation=.00102;
  if(sagitta>dilation)return false;
  // A sphere of R+delta with tip lowered delta encloses every horizontally
  // displaced sphere of R. The tangent cone expands by delta/cos(angle) at
  // its top when flute also increases delta, hence includes Rmax+delta. A
  // flat cutter simply expands its radius. Reserve .002 of the oracle's .004
  // internal guard: the requested STL/allowance remains protected throughout.
  arcOracle??=createSurfaceOracle(model,{...p,diameter:p.diameter+2*dilation,flute:p.flute+dilation,allowance:p.allowance-.002},progress);
  const offset=p.tool==='ball'||p.tool==='tapered-ball'?dilation:0;
  return arcOracle.violation([a[0],a[1],a[2]-offset],[b[0],b[1],b[2]-offset],true)<=1e-8;
 };
 const bounds=(a,b,r)=>({loX:Math.max(0,Math.floor((Math.min(a[0],b[0])-r-x0)/h)),hiX:Math.min(nx-1,Math.floor((Math.max(a[0],b[0])+r-x0)/h)),loY:Math.max(0,Math.floor((Math.min(a[1],b[1])-r-y0)/h)),hiY:Math.min(ny-1,Math.floor((Math.max(a[1],b[1])+r-y0)/h))});
 const upperAlong=(a,b)=>{
  if(transferReplay&&(replayLimited||['barrel','form'].includes(p.tool)))return initialTop;
  const box=bounds(a,b,rapidRadius+roundGuard);
  const left=Math.min(a[0],b[0]),right=Math.max(a[0],b[0]),bottom=Math.min(a[1],b[1]),top=Math.max(a[1],b[1]);
  let upper=-Infinity;
  for(let y=box.loY;y<=box.hiY;y++)for(let x=box.loX;x<=box.hiX;x++){
   if(++testedCells>maxWork){replayLimited=true;return initialTop;}
   const cx=x0+(x+.5)*h,cy=y0+(y+.5)*h;
   // For Scallop, enclose any Mach3 XY rapid dog-leg and both axis orders.
   const distance=scallop?Math.hypot(Math.max(left-cx,cx-right,0),Math.max(bottom-cy,cy-top,0)):localProjection(cx,cy,a,b).distance;
   // The nearest possible point of the square has the lowest profile offset.
   // At any other point the cutter bottom is higher, so this bounds the tip Z
   // required along the entire rapid envelope, not just at cell centers.
   const nearest=Math.max(0,distance-diagonal-roundGuard),stockZ=remaining[y*nx+x];
   if(distance<=radius+roundGuard+diagonal)upper=Math.max(upper,stockZ-profile.offset(Math.min(radius,nearest)));
   if(shank>0&&nearest<=shank)upper=Math.max(upper,stockZ-p.flute);
   if(holder>0&&nearest<=holder)upper=Math.max(upper,stockZ-reach);
  }
  return upper;
 };
 const cut=(a,b)=>{
  if(replayLimited||transferReplay&&['barrel','form'].includes(p.tool))return;
  if(native){replayLimited=native.cut(a,b);return;}
  const box=bounds(a,b,radius-roundGuard);
  for(let y=box.loY;y<=box.hiY;y++)for(let x=box.loX;x<=box.hiX;x++){
   if(++testedCells>maxWork){replayLimited=true;return;}
   const projection=localProjection(x0+(x+.5)*h,y0+(y+.5)*h,a,b),distance=projection.distance+diagonal+roundGuard;
   if(distance>radius)continue;
   // At this real path position the entire square is inside the tool. The
   // monotone profile bounds the highest residual surface anywhere in it.
   const axialHeight=profile.offset(distance);
   if(scallop&&axialHeight+roundGuard>p.flute)continue;
   const top=a[2]+(b[2]-a[2])*projection.t+axialHeight+roundGuard,k=y*nx+x;
   if(Number.isFinite(top))remaining[k]=Math.min(remaining[k],top);
  }
 };
 const entries=new Array(paths.length).fill(p.safe),retracts=new Array(paths.length).fill(p.safe);
 for(let index=0;index<paths.length;index++){
  const row=paths[index];if(!row.length)continue;
  if(index%100===0)progress({message:'Conferindo ligações livres: '+(index+1)+'/'+paths.length+'…'});
  const first=localRounded(row[0],origin),old=index?localRounded(paths[index-1].at(-1),origin):null;
  if(index&&old&&!(transferReplay&&(result.pathContinuations?.[index]||result.pathDirectLinks?.[index]))){
   let candidate=false;
   if(native)candidate=native.plan(old,first,paths[index-1].at(-1)[2],row[0][2],entries,retracts,index);
   else{
    const entry=ceilZ(Math.max(row[0][2],first[2],upperAlong(first,first)+clearance));
    if(Number.isFinite(entry)&&entry<=p.safe&&entry>=row[0][2])entries[index]=entry;
    const retract=ceilZ(Math.max(paths[index-1].at(-1)[2],old[2],row[0][2],first[2],entries[index],upperAlong(old,first)+clearance));
    if(Number.isFinite(retract)&&retract<=p.safe&&retract>=entries[index])retracts[index]=retract;
   }
   if(!transferReplay&&(p.operation==='contours2d'&&pathDirectLink(result,index)||!layerBoundaries?.has(index)&&directConnection(old,first,candidate))){
    connections[index]={from:old,to:first};directLinks++;directDistance+=Math.hypot(...first.map((n,i)=>n-old[i]));
    savedVerticalDistance+=Math.max(0,2*p.safe-old[2]-first[2]-Math.abs(first[2]-old[2]));
    const loop=p.operation==='parallel'?createParallelLoop(result,index,certifyLoop):null;
    if(loop){
     smoothConnections[index]=loop;smoothLoops++;loopArcs+=loop.arcs.length;
     const turns=new Map(loop.arcs.map(arc=>[arc.start,arc]));
     for(let k=1;k<loop.points.length;k++){
      const arc=turns.get(k-1);loopSegments++;
      if(arc){for(const sample of mach3ArcSamples(arc,origin,.02))cut(sample,sample);k=arc.end;}
      else cut(loop.points[k-1],loop.points[k]);
     }
    }else cut(old,first);
   }else{
    if(fixtureObstacles){
     // Replay was built from the retained cuts only. Its stock certificate
     // is necessary but does not know clamps: validate each actual transfer
     // too. The G0 query includes controller-specific XY dog-leg envelopes.
     const highOld=[old[0],old[1],retracts[index]],highFirst=[first[0],first[1],retracts[index]],entryFirst=[first[0],first[1],entries[index]];
     const clear=(a,b)=>fixtureObstacles.segmentClear(a,b,0,{vertical:false,kind:'rapid'});
     if(!clear(old,highOld)||!clear(highOld,highFirst)||!clear(highFirst,entryFirst)){
      retracts[index]=p.safe;fixtureRetracts++;
      // The clipping stage certifies the whole access column. Keep a local
      // descent only if this rounded vertical motion is independently clear.
      if(scallop||!clear([first[0],first[1],p.safe],entryFirst))entries[index]=p.safe;
     }
    }
    if(entries[index]<p.safe-.0005)localEntries++;
    if(retracts[index]<p.safe-.0005){localRetracts++;savedVerticalDistance+=2*(p.safe-retracts[index]);}
   }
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
    // A different post can linearize the arc. Only its endpoints are
    // common witnesses of removed stock across those representations.
    if(transferReplay){
     const endpoint=localRounded(row[arc.end],origin);
     cut(endpoint,endpoint);
    }else for(const sample of mach3ArcSamples(arc,origin,.02))cut(sample,sample);
    point=arc.end;
   }else cut(localRounded(row[point-1],origin),localRounded(row[point],origin));
  }
 }
 if(native){testedCells=native.tested();replayLimited=testedCells>maxWork;}
 result.pathEntryHeights=entries;result.pathRetractHeights=retracts;
 if(!transferReplay&&p.operation==='parallel'){result.pathDirectLinks=connections;result.pathSmoothLinks=smoothConnections;}
 result.links={method:'conservative-remaining-stock',clearance,localRetracts,localEntries,fullRetracts:paths.length-localRetracts-directLinks,savedVerticalDistance,directLinks,directDistance,smoothLoops,loopArcs,loopSegments,smoothLimited,directMethod:p.operation==='contours2d'?'continuous-planar-boundary':'continuous-full-cutter-surface',directFacetChecks:directWorkStart===null?0:surfaceOracle.stats.facetChecks-directWorkStart+(arcOracle?.stats.facetChecks??0),directLimited,gridResolution:h,gridCells:nx*ny,testedCells:Math.min(testedCells,maxWork+1),replayLimited,...(fixtureObstacles?{fixtureExclusion:true,fixtureRetracts}:{})};
 return result;
}
