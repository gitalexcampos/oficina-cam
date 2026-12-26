import {recordRoughingRegions,orderRoughingPockets} from './adaptive-pocket-order.js';
import {addSpatialLeads,spatialLeadPreferences} from '../leads/spatial-leads.js';
import {createTransferGrid} from '../link-kernel.js';
import {squaredBoundaryDistance} from '../boundary-distance.js';
import {createConventionalGrid} from '../conventional-kernel.js';
import {adaptive3DMotion} from './adaptive-3d-motion.js';
import {stockMargins} from '../../geometry/stock.js';
import {cutterProfile,validateSpecialMill} from '../../tools/cutter.js';
import {createEngagementRoughing,validateEngagementRoughing} from './adaptive-3d-load.js';
import {planHybridLevel} from './adaptive-hybrid.js';
import {createAdaptiveGeometry} from './adaptive-geometry.js';
import {checkRoughingSteps,visitAdaptiveFronts} from './adaptive-order.js';
import {fitMach3Arcs} from '../arc-motion.js';
import {refineAdaptiveContour} from './adaptive-contour-refinement.js';
import {compactAdaptiveAirMoves} from './adaptive-links.js';
import {smoothAdaptiveCorners} from './adaptive-corners.js';
import {adaptiveFrontIsolines,smoothAdaptiveFront,adaptiveClearanceBound} from './adaptive-fronts.js';
import {createRestStock} from '../3d/rest-stock.js';
import {createFaceSideEntry} from '../face-side-entry.js';

// Both roughing strategies share sections, stock limits and transfer heights.
// Legacy projects keep the original offset contours unless explicitly opted in.
export function validateAdaptive3D(p){
 if(p.operation!=='adaptive3d')return;
 if(p.contourOrder!==undefined&&!['cavity','layer'].includes(p.contourOrder))throw Error('Ordem de usinagem inválida.');
 validateEngagementRoughing(p);
 if(p.restMachining!==undefined&&typeof p.restMachining!=='boolean')throw Error('Opção de usinagem de resíduos inválida.');
 if(p.meshMode!==undefined&&!['fixed','adaptive'].includes(p.meshMode))throw Error('Modo de resolução geométrica inválido.');
 if(p.meshMode==='adaptive'&&(!Number.isFinite(p.meshTolerance??.1)||(p.meshTolerance??.1)<.005||(p.meshTolerance??.1)>5))throw Error('Tolerância adaptativa: use um valor entre 0,005 e 5 mm.');
 let cuttingWidth=p.diameter;
 if(!p.adaptiveEngagement&&(p.tool==='bull'||p.tool==='tapered-flat')){
  validateSpecialMill(p);
  cuttingWidth=2*cutterProfile(p).flatRadius;
  // Only the core cuts all the way to Z. A wider helix leaves a central
  // pillar, and a wider pass leaves material between neighboring sweeps.
  if(cuttingWidth<=.008||Math.max(p.adaptiveLoad,p.adaptiveHelixDiameter)>cuttingWidth*.8)
   throw Error('No Desbaste 3D, use passo lateral e hélice de até 80% do diâmetro plano da base da fresa.');
 }else if(p.tool!=='flat')throw Error('Fresa incompatível. Use uma fresa de topo reto ou outro perfil compatível com esta operação.');
 if(!Number.isFinite(p.adaptiveLoad)||p.adaptiveLoad<=0||p.adaptiveLoad>cuttingWidth*.8)throw Error('Passo lateral XY: maior que zero e até 80% do diâmetro.');
 if(!Number.isFinite(p.adaptiveFineStep)||p.adaptiveFineStep<0||p.adaptiveFineStep>p.depth)throw Error('Passo intermediário: use zero para desativar ou um valor até a camada principal.');
 if(!Number.isFinite(p.adaptiveHelixDiameter)||p.adaptiveHelixDiameter<=0||p.adaptiveHelixDiameter>cuttingWidth*.8)throw Error('Diâmetro da hélice: maior que zero e até 80% do diâmetro da fresa.');
 if(!Number.isFinite(p.adaptiveRampAngle)||p.adaptiveRampAngle<=0||p.adaptiveRampAngle>10)throw Error('Ângulo da rampa: maior que zero e até 10°.');
}

// Fixture fronts may not project onto the original STL boundary. Preserve
// their grid-derived shape but remove redundant points within the operation
// tolerance. Each accepted chord is checked against both the STL and mounted
// assembly before entry, stock replay, corner feeds and arc fitting take place.
function compactFixtureFront(row,tolerance,safeModel){
 if(row.length<3)return row;
 const keep=new Uint8Array(row.length);keep[0]=keep[row.length-1]=1;
 const stack=[[0,row.length-1]];
 while(stack.length){
  const [first,last]=stack.pop();if(last<=first+1)continue;
  const a=row[first],b=row[last],dx=b[0]-a[0],dy=b[1]-a[1],q=dx*dx+dy*dy;let farthest=-1,error=0;
  for(let i=first+1;i<last;i++){const p=row[i],t=q?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/q)):0,d=Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy);if(d>error){error=d;farthest=i;}}
  if(error<=tolerance&&safeModel([a,b],.0015))continue;
  const split=farthest>first&&farthest<last?farthest:Math.floor((first+last)/2);keep[split]=1;stack.push([first,split],[split,last]);
 }
 return row.filter((_,i)=>keep[i]);
}

export function generateAdaptive3D(model,p,{grid,area,selection,origin,limits,geometry,previousOperations,fixtureObstacles,linkTiming},progress=()=>{}){
 validateAdaptive3D(p);
 const controlled=p.adaptiveEngagement===true;
 const preferences=p.leads?.enabled?spatialLeadPreferences(model,p):null;
 const pocketRegions=p.contourOrder==='cavity'?[]:null;
 let multipleRegions=false;
 const mode=controlled?adaptive3DMotion(p):null;
 const hybrid=mode==='hybrid',continuous=mode==='continuous';
 const pathExactStops=[],hybridLinks=[];
 const meshAdaptive=controlled||p.meshMode==='adaptive',meshTolerance=p.meshTolerance??.1;
 if(controlled)geometry??=createAdaptiveGeometry(model,p);
 if(meshAdaptive&&!geometry)throw Error('Geometria adaptativa indisponível.');
 const meshStats={projectedPoints:0,subdivisions:0,simplifiedPoints:0,refinedContours:0,unrefinedContours:0,emittedRefinedContours:0,emittedFallbackContours:0,minSegmentLength:Infinity,maxSegmentLength:0,testedChordError:0};
 const fixtureStats=fixtureObstacles?{maskedCells:0,layers:0,fullHeightTransfers:true,simplifiedFallbackPoints:0}:null;
 let previousGeometry=null;
 // Use the largest engaged section for collision tests, and credit only
 // the flat core as cleared stock. The same disk-based proofs then apply
 // to both the JS and the native conventional geometry backends.
 const profile=p.tool==='flat'?null:cutterProfile(p),core=profile?.flatRadius??p.diameter/2;
 const [w,d,depth]=model.size,[mx,my]=stockMargins(p),h=grid.h,orbit=p.adaptiveHelixDiameter/2,oz=origin.position[2];
 const roundUp=v=>oz+Math.ceil((v-oz)*1000-1e-8)/1000,target=roundUp(limits.bottom+p.allowance+.002),top=limits.stockTop;
 if(target>=top-.001)throw Error('A faixa de usinagem deve comportar o sobremetal axial e pelo menos 0,001 mm de remoção.');
 if(p.depth>p.flute+1e-9)throw Error('A camada principal não pode superar o comprimento de corte da fresa.');
 function* sequence(){let upper=top;
  while(upper>target+1e-8){
   const z=roundUp(Math.max(target,upper-p.depth));if(z>=upper-1e-8)throw Error('Camada principal menor que a precisão de 0,001 mm do programa.');
   // Reject only a non-representable loop counter; sub-NC steps still keep
   // their existing rounding and sequence, without a preset layer budget.
   const fineSpan=upper-.001-z;
   if(p.adaptiveFineStep>0&&fineSpan>0&&!Number.isSafeInteger(Math.ceil(fineSpan/p.adaptiveFineStep)))throw Error('Passo intermediário produz uma quantidade de alturas que não pode ser representada numericamente. Aumente o passo intermediário.');
   yield {z,kind:'main'};if(p.adaptiveFineStep>0)for(let fine=1;z+fine*p.adaptiveFineStep<upper-.001;fine++)yield {z:roundUp(z+fine*p.adaptiveFineStep),kind:'fine'};upper=z;
  }
 }
 // Count progress without retaining another array of every scheduled height.
 let levelCount=0,mainCount=0;for(const level of sequence()){
  levelCount++;
  if(level.kind==='main')mainCount++;
  if(controlled&&levelCount>1000)throw Error('O Adaptativo 3D atingiu o limite de cálculo. Reduza a região ou aumente a carga radial ou a tolerância.');
 }
 // Padding permits external stock-edge cuts. Explicit face/silhouette limits
 // remain closed domains, and always contain the full cutter footprint.
 const outer=profile?profile.radiusAtHeight(p.top-target+.004):core;
 const pad=area?h:2*(outer+orbit)+2*h,x0=-Math.ceil((mx+pad)/h)*h,y0=-Math.ceil((my+pad)/h)*h,nx=Math.ceil((w+mx+pad-x0)/h)+1,ny=Math.ceil((d+my+pad-y0)/h)+1;
 if(nx*ny>180000)throw Error('Malha expandida de Desbaste 3D muito grande. Aumente a resolução ou reduza o bloco.');
 const native=controlled?null:createConventionalGrid(nx,ny,h,x0,y0,meshAdaptive,!!(meshAdaptive&&area));
 const coverage=controlled?createTransferGrid(nx,ny,h,x0,y0):native;
 const n=nx*ny,diag=h*Math.SQRT2/2,modelHeight=new Float64Array(n).fill(-depth),selected=new Uint8Array(n),initial=new Float64Array(n).fill(-Infinity),centerClearedHeight=coverage?null:new Float64Array(n).fill(Infinity),stockCell=new Uint8Array(n);
 let clearedHeight=coverage?null:new Float64Array(n).fill(Infinity);
 const stockMinX=-mx,stockMaxX=w+mx,stockMinY=-my,stockMaxY=d+my;
 const restStock=p.restMachining?createRestStock(model,p,previousOperations,{x0,y0,h,nx,ny},progress):null;
 const restStats=restStock?{...restStock.stats,omittedSegments:0,retainedSegments:0,omittedContours:0,fragments:0,entriesFromPrevious:0}:null;
 for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){
  const k=j*nx+i,xa=x0+i*h,ya=y0+j*h,xb=xa+h,yb=ya+h,gx=Math.floor(xa/h+1e-7),gy=Math.floor(ya/h+1e-7);
  if(xb>0&&yb>0&&xa<w&&ya<d&&gx>=0&&gy>=0&&gx<grid.nx&&gy<grid.ny)modelHeight[k]=grid.cells[gy*grid.nx+gx];
  selected[k]=!area||(gx>=0&&gy>=0&&gx<area.nx&&gy<area.ny&&area.rawMask[gy*area.nx+gx])?1:0;
  const intersects=xb>stockMinX&&yb>stockMinY&&xa<stockMaxX&&ya<stockMaxY;
  if(intersects)initial[k]=restStock?restStock.heights[k]:limits.assumesClearedAbove?Math.max(top,modelHeight[k]+p.allowance):p.top;
  stockCell[k]=xa>=stockMinX-1e-8&&ya>=stockMinY-1e-8&&xb<=stockMaxX+1e-8&&yb<=stockMaxY+1e-8&&selected[k]?1:0;
 }
 if(restStock&&limits.assumesClearedAbove)for(let k=0;k<n;k++)if(selected[k]&&Number.isFinite(initial[k])&&modelHeight[k]+p.allowance<top-.001&&initial[k]>top+1e-8)throw Error('Há material remanescente acima do limite superior. Inclua as operações que o removem ou eleve esse limite antes de calcular os resíduos.');
 if(controlled&&coverage)coverage.seed(initial,stockCell);
 const selectionDistance=native?native.seed(initial,modelHeight,stockCell,selected):meshAdaptive&&area?Float64Array.from(squaredBoundaryDistance(selected,nx,ny),value=>Math.sqrt(value)*h):null,selectionClearance=(x,y)=>selectionDistance?adaptiveClearanceBound(selectionDistance,nx,ny,h,x0,y0,x,y):Infinity;
 const adaptiveBoundarySweeps=meshAdaptive&&!controlled&&!native?Array.from({length:n},()=>[]):null;
 const indexAt=(x,y)=>{const i=Math.floor((x-x0)/h),j=Math.floor((y-y0)/h);return i<0||j<0||i>=nx||j>=ny?-1:j*nx+i;};
 const hashSize=Math.max(core,h),hash=new Map(),bucket=(x,y)=>Math.floor(x/hashSize)+','+Math.floor(y/hashSize);
 let cycleDisks=[],entryDisks=[];
 const getBucket=(x,y)=>hash.get(bucket(x,y))??[];
 const diskCleared=(x,y,radius,z)=>{
  if(x+radius<=stockMinX||x-radius>=stockMaxX||y+radius<=stockMinY||y-radius>=stockMaxY)return true;
  const list=getBucket(x,y);for(let i=list.length-1;i>=0;i--){const c=list[i];if(c.z<=z+1e-8&&Math.hypot(x-c.x,y-c.y)+radius<=c.radius)return true;}
  if(native)return native.clear(x,y,radius,z);
  for(let j=Math.max(0,Math.floor((y-radius-y0)/h));j<=Math.min(ny-1,Math.ceil((y+radius-y0)/h));j++)for(let i=Math.max(0,Math.floor((x-radius-x0)/h));i<=Math.min(nx-1,Math.ceil((x+radius-x0)/h));i++){const k=j*nx+i;if(Math.hypot(x0+(i+.5)*h-x,y0+(j+.5)*h-y)<=radius+diag&&Math.min(initial[k],clearedHeight[k])>z+1e-8)return false;}return true;
 };
 const pointClearedAdaptive=(x,y,z)=>{if(x<stockMinX||x>stockMaxX||y<stockMinY||y>stockMaxY)return true;const k=indexAt(x,y);if(k<0)return false;if(native?native.point(k,x,y,z):Math.min(initial[k],clearedHeight[k])<=z+1e-8)return true;for(const c of getBucket(x,y))if(c.z<=z+1e-8&&Math.hypot(x-c.x,y-c.y)<=c.radius)return true;if(native)return false;for(const a of adaptiveBoundarySweeps[k]){if(a.z>z+1e-8)continue;const t=a.q?Math.max(0,Math.min(1,((x-a.a[0])*a.ux+(y-a.a[1])*a.uy)/a.q)):0;if(Math.hypot(x-a.a[0]-t*a.ux,y-a.a[1]-t*a.uy)<=a.radius)return true;}return false;};
 const arcReserve=!controlled&&core>=.05?.025:0;
 const circleSteps=meshAdaptive?Math.max(32,Math.ceil(Math.PI/Math.acos(Math.max(-1,1-meshTolerance*.5/orbit)))):32,circleRadius=rr=>core+rr*Math.cos(Math.PI/circleSteps)-.004-arcReserve;
 const addDisk=(x,y,radius,z)=>{
  const c={x,y,radius,z};cycleDisks.push(c);
  for(let j=Math.floor((y-radius)/hashSize);j<=Math.floor((y+radius)/hashSize);j++)for(let i=Math.floor((x-radius)/hashSize);i<=Math.floor((x+radius)/hashSize);i++){const key=i+','+j;if(!hash.has(key))hash.set(key,[]);hash.get(key).push(c);}
  if(native)return native.disk(x,y,radius,z);
  let removed=0;
  for(let j=Math.max(0,Math.floor((y-radius-y0)/h));j<=Math.min(ny-1,Math.ceil((y+radius-y0)/h));j++)for(let i=Math.max(0,Math.floor((x-radius-x0)/h));i<=Math.min(nx-1,Math.ceil((x+radius-x0)/h));i++){
   const k=j*nx+i,distance=Math.hypot(x0+(i+.5)*h-x,y0+(j+.5)*h-y);
   if(distance<=radius)centerClearedHeight[k]=Math.min(centerClearedHeight[k],z);
   if(distance+diag<=radius){if(stockCell[k])removed+=Math.max(0,Math.min(initial[k],clearedHeight[k])-z)*h*h;clearedHeight[k]=Math.min(clearedHeight[k],z);}
  }
  return removed;
 };
 const addSweep=(a,b,z)=>{
  const radius=Math.max(0,core-.004-arcReserve);
  if(coverage)return coverage.cut(a,b,radius,z);
  const s={ux:b[0]-a[0],uy:b[1]-a[1],a,z,radius};s.q=s.ux*s.ux+s.uy*s.uy;let removed=0;
  for(let j=Math.max(0,Math.floor((Math.min(a[1],b[1])-radius-y0)/h));j<=Math.min(ny-1,Math.ceil((Math.max(a[1],b[1])+radius-y0)/h));j++)for(let i=Math.max(0,Math.floor((Math.min(a[0],b[0])-radius-x0)/h));i<=Math.min(nx-1,Math.ceil((Math.max(a[0],b[0])+radius-x0)/h));i++){
   const k=j*nx+i;
   if(controlled&&clearedHeight[k]<=z)continue;
   const x=x0+(i+.5)*h,y=y0+(j+.5)*h,t=s.q?Math.max(0,Math.min(1,((x-a[0])*s.ux+(y-a[1])*s.uy)/s.q)):0,distance=Math.hypot(x-a[0]-t*s.ux,y-a[1]-t*s.uy);
   if(distance<=radius)centerClearedHeight[k]=Math.min(centerClearedHeight[k],z);
   if(distance+diag<=radius){if(stockCell[k])removed+=Math.max(0,Math.min(initial[k],clearedHeight[k])-z)*h*h;clearedHeight[k]=Math.min(clearedHeight[k],z);}
   else if(adaptiveBoundarySweeps&&distance-diag<=radius)adaptiveBoundarySweeps[k].push(s);
  }return removed;
 };
 const paths=[],pathFeeds=[],pathEntryHeights=[],pathRetractHeights=[],pathContinuations=[],pathRampEnds=[],pathArcs=[],pathMicroLifts=[],pathSegmentFeeds=[],levels=[],anchors=new Map(),helicalColumns=[];
 const links={localRetracts:0,fullRetracts:0,connectedContours:0,orderedContours:0,savedVerticalDistance:0,microLifts:0,microLiftDistance:0,microTransferLifts:0};let loops=0,entries=0,previousMask=null,unreachableContours=0;
 const corners={smoothedCorners:0,blockedCorners:0,reducedSegments:0,minimumFeedFactor:1,maxDeviation:0};
 const rounded=point=>{const axes=origin.axes??[[1,0,0],[0,1,0],[0,0,1]],delta=point.map((v,i)=>v-origin.position[i]),work=axes.map(axis=>Number(axis.reduce((sum,v,i)=>sum+v*delta[i],0).toFixed(3)));return origin.position.map((v,i)=>v+work.reduce((sum,n,j)=>sum+n*axes[j][i],0));};
 const twoPi=2*Math.PI;
 const sideEntry=createFaceSideEntry(model,p,limits,rounded,fixtureObstacles,selection);
 const sideGeometry=sideEntry?(geometry??createAdaptiveGeometry(model,p)):null;
 const remember=(row,arcs=[])=>{let arcIndex=0;for(let i=0;i<row.length;i++){while(arcIndex<arcs.length&&arcs[arcIndex].end<i)arcIndex++;const arc=arcs[arcIndex];if(arc&&i>arc.start&&i<arc.end)continue;const a=row[i],key=Math.floor(a[0]/h)+','+Math.floor(a[1]/h),old=anchors.get(key);if(!old||a[2]<old[2])anchors.set(key,a);}};
 // Remaining heights are conservative: only fully swept cells are lowered.
 // Inflating the capsule by half a cell diagonal includes every cell touched
 // by the rounded cutter during the complete XY transfer, not just endpoints.
 const retractHeight=(old,first,entry)=>{
  // With fixtures, keep separate transfers above their highest clearance
  // envelope. A lower diagonal G0 could follow controller-specific doglegs.
  // Continuous cutting links still use the certified stock/fixture checks.
  if(fixtureObstacles)return p.safe;
  if(!old||entry>=p.safe)return p.safe;
  const radius=outer+.004,dx=first[0]-old[0],dy=first[1]-old[1],q=dx*dx+dy*dy;
  let highest=coverage?coverage.highest(old,first,radius):-Infinity;
  if(!coverage)for(let j=Math.max(0,Math.floor((Math.min(old[1],first[1])-radius-y0)/h));j<=Math.min(ny-1,Math.ceil((Math.max(old[1],first[1])+radius-y0)/h));j++)for(let i=Math.max(0,Math.floor((Math.min(old[0],first[0])-radius-x0)/h));i<=Math.min(nx-1,Math.ceil((Math.max(old[0],first[0])+radius-x0)/h));i++){
   const x=x0+(i+.5)*h,y=y0+(j+.5)*h,t=q?Math.max(0,Math.min(1,((x-old[0])*dx+(y-old[1])*dy)/q)):0;
   if(Math.hypot(x-old[0]-t*dx,y-old[1]-t*dy)<=radius+diag){const k=j*nx+i;highest=Math.max(highest,Math.min(initial[k],clearedHeight[k]));}
  }
  const required=roundUp(Math.max(old[2],entry,highest+.5,hybrid||continuous?top+.5:-Infinity));
  return Number.isFinite(required)&&required<p.safe-.001?required:p.safe;
 };
 const append=(row,feed,entryHeight,rampEnd=0,arcs=[],microLifts=[],segmentFeeds=null)=>{
  const old=paths.at(-1)?.at(-1),first=row[0],same=!!old&&Math.hypot(...old.map((v,i)=>v-first[i]))<1e-8;
  // Prior-stock cells may retain conservative slivers beside a previously
  // swept approach column. Keep fixture-mode rapid approaches above the
  // original stock; descend to the certified entry in plunge feed instead.
  // Under G64 a rounded cut can leave a lip at a subsequent landing.
  // Keep G0 above the blank and feed the final approach in this mode.
  const approachFloor=Math.max(fixtureObstacles?Math.max(p.top,p.allowance)+.01:-Infinity,continuous?roundUp(Math.max(p.top,p.allowance)+.5):-Infinity);
  const entry=Math.max(first[2],Math.min(p.safe,Math.max(entryHeight??p.safe,approachFloor))),retract=same?p.safe:retractHeight(old,first,entry);
  const transferLift=microLifts.some(lift=>lift.start===-1);
  if(old&&!same){if(transferLift)links.microTransferLifts++;else if(retract<p.safe-.001){links.localRetracts++;links.savedVerticalDistance+=2*(p.safe-retract);}else links.fullRetracts++;}
  paths.push(row);pathFeeds.push(feed);pathContinuations.push(same);pathEntryHeights.push(entry);pathRetractHeights.push(retract);pathRampEnds.push(rampEnd);pathArcs.push(arcs);pathMicroLifts.push(microLifts);pathSegmentFeeds.push(segmentFeeds??new Array(row.length).fill(feed));remember(row,arcs);
 };
 const dense=xy=>{const out=[xy[0]];for(let i=1;i<xy.length;i++){const a=xy[i-1],b=xy[i],count=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/Math.min(h,core/2)));for(let k=1;k<=count;k++){const t=k/count;out.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);}}return out;};
 const engagement=controlled?createEngagementRoughing({
  model,p,top,origin,bounds:{min:[stockMinX,stockMinY],max:[stockMaxX,stockMaxY]},
  grid:{x0,y0,nx,ny,h,stockCell},append,addSweep,linkTiming,retractHeight,mainCount
 }):null;
 let levelIndex=0,lastFraction=-1;
 // Track work, not elapsed time. Bound worker traffic independently of
 // the number of points, and always deliver a change of stage.
 const report=(message,part,force=false)=>{
  const fraction=(levelIndex-1+part)/levelCount;
  if(!force&&fraction-lastFraction<.005)return;
  lastFraction=fraction;progress({message,fraction});
 };
 for(const level of sequence()){
  const z=level.z,pathStart=paths.length;let levelRemoved=0,levelLoops=0,levelEntries=0;
  // The entire approach, including a ramp, stays at this Z or higher.
  // The widest part that can overlap the stock occurs at the lowest Z.
  const r=profile?profile.radiusAtHeight(p.top-z+.004):core;
  levelIndex++;
  report('Desbaste 3D: altura '+levelIndex+'/'+levelCount+' · '+(level.kind==='fine'?'contornos intermediários':'camada principal')+'…',0,true);
  const mask=native?native.mask(z,p.allowance,!area):Uint8Array.from(selected,(value,k)=>value&&modelHeight[k]+p.allowance+.002<=z+1e-8?1:0);
  if(!native&&!area){for(let i=0;i<nx;i++)mask[i]=mask[(ny-1)*nx+i]=1;for(let j=0;j<ny;j++)mask[j*nx]=mask[j*nx+nx-1]=1;}
  // Reconstruct an equivalent raw obstacle boundary: the distance transform
  // below already adds the cutter radius/allowance. The signed fixture query
  // includes the mounted assembly and the entire vertical approach column.
  // Cover whole grid cells; the exact query certifies final moves separately.
  if(fixtureObstacles){fixtureStats.layers++;for(let k=0;k<n;k++)if(mask[k]&&fixtureObstacles.clearanceAt(x0+(k%nx+.5)*h,y0+(Math.floor(k/nx)+.5)*h,z)+r+p.allowance<=diag){mask[k]=0;fixtureStats.maskedCells++;}}
  const fresh=level.kind==='fine'?Uint8Array.from(mask,(value,k)=>value&&!previousMask?.[k]?1:0):null;
  const sameFineGeometry=fresh&&!fresh.some(Boolean),levelGeometry=meshAdaptive?geometry.level(z):null,previousLevelGeometry=previousGeometry;
  previousGeometry=levelGeometry;previousMask=mask;
  if(!meshAdaptive&&sameFineGeometry){levels.push({...level,pathStart,pathEnd:pathStart,pathCount:0,loops:0,entries:0,removedVolume:0,sameFineGeometry:true});continue;}
  if(level.kind==='main'){entryDisks=cycleDisks;cycleDisks=[];hash.clear();if(adaptiveBoundarySweeps)for(const list of adaptiveBoundarySweeps)list.length=0;}
  const modelDistance=levelGeometry?.distanceAt??((x,y)=>levelGeometry.query(x,y).distance);
  const blocked=(controlled&&levelGeometry?.collides)||((a,b,required)=>levelGeometry.segmentClearance(a,b)<required);
  const threshold=r+p.allowance+diag+.004,layer=native?.layer(mask,fresh,threshold,z);
  const distance=layer?.distance??Float64Array.from(squaredBoundaryDistance(mask,nx,ny),value=>Math.sqrt(value)*h),clearance=(x,y)=>Math.min(meshAdaptive?Math.min(modelDistance(x,y),selectionClearance(x,y)):adaptiveClearanceBound(distance,nx,ny,h,x0,y0,x,y),fixtureObstacles?fixtureObstacles.clearanceAt(x,y,z)+r+p.allowance:Infinity);
  const safeModel=(row,extra=0)=>{if(fixtureObstacles){for(let i=1;i<row.length;i++)if(!fixtureObstacles.segmentClear(row[i-1],row[i],extra))return false;}if(meshAdaptive){for(let i=1;i<row.length;i++){const a=row[i-1],b=row[i];if(blocked(a,b,r+p.allowance+.004+extra))return false;if(selectionDistance){if(native){if(!native.safe(a,b,r,p.allowance,extra))return false;continue;}const length=Math.hypot(b[0]-a[0],b[1]-a[1]),parts=Math.max(1,Math.ceil(length/Math.min(h/2,r/4))),margin=length/parts/2+.004+extra;for(let k=0;k<=parts;k++){const t=k/parts;if(selectionClearance(a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]))<r+p.allowance+margin)return false;}}}return true;}
   if(native&&!fixtureObstacles){
    for(let i=1;i<row.length;i++)if(!native.safe(row[i-1],row[i],r,p.allowance,extra))return false;
    return true;
   }
   for(let i=1;i<row.length;i++){const a=row[i-1],b=row[i],length=Math.hypot(b[0]-a[0],b[1]-a[1]),parts=Math.max(1,Math.ceil(length/Math.min(h/2,r/4))),margin=length/parts/2+.004+extra;for(let k=0;k<=parts;k++){const t=k/parts;if(clearance(a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]))<r+p.allowance+margin)return false;}}return true;};
  const rowGainAdaptive=row=>{const witness=(x,y)=>{if(x<stockMinX||x>stockMaxX||y<stockMinY||y>stockMaxY||pointClearedAdaptive(x,y,z))return false;const currentDistance=levelGeometry.query(x,y).distance;if(currentDistance<=1e-8)return false;if(level.kind!=='fine')return true;if(!previousLevelGeometry)return false;const previousDistance=previousLevelGeometry.query(x,y).distance;return previousDistance<=p.allowance+meshTolerance*.5+.012&&currentDistance>previousDistance+1e-7;};for(let i=0;i<row.length;i++){const a=row[i?i-1:0],b=row[i],parts=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/Math.min(h,core/2)));for(let k=i?1:0;k<=parts;k++){const t=k/parts,x=a[0]+t*(b[0]-a[0]),y=a[1]+t*(b[1]-a[1]);if(witness(x,y))return true;const hit=levelGeometry.query(x,y);if(hit.nearest&&hit.distance>0&&witness(x+(hit.nearest[0]-x)*(core-.004)/hit.distance,y+(hit.nearest[1]-y)*(core-.004)/hit.distance))return true;for(let n=0;n<8;n++){const angle=n*Math.PI/4;if(witness(x+(r-.004)*Math.cos(angle),y+(r-.004)*Math.sin(angle)))return true;}}}return false;};
  const rowGain=row=>{if(meshAdaptive)return rowGainAdaptive(row);if(native)return row.some(a=>native.gain(a,core,z));for(const a of row)for(let j=Math.max(0,Math.floor((a[1]-r-y0)/h));j<=Math.min(ny-1,Math.ceil((a[1]+r-y0)/h));j++)for(let i=Math.max(0,Math.floor((a[0]-r-x0)/h));i<=Math.min(nx-1,Math.ceil((a[0]+r-x0)/h));i++){const k=j*nx+i;if(stockCell[k]&&mask[k]&&(!fresh||fresh[k])&&Math.min(initial[k],centerClearedHeight[k])>z+.001&&Math.hypot(x0+(i+.5)*h-a[0],y0+(j+.5)*h-a[1])+diag<=core)return true;}return false;};
  const safeAir=(a,b,cutZ=z)=>{if(fixtureObstacles&&!fixtureObstacles.segmentClear([a[0],a[1],cutZ],[b[0],b[1],cutZ]))return false;const length=Math.hypot(b[0]-a[0],b[1]-a[1]),parts=Math.max(1,Math.ceil(length/Math.min(h,r/4))),margin=length/parts/2+.004;for(let i=0;i<=parts;i++){const t=i/parts;if(!diskCleared(a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),r+margin,cutZ))return false;}return true;};
  // Omit a residual segment only when every cell intersecting its full
  // capsule is already clear. Conservative mixed boundary cells can keep an
  // extra cut, but a narrow missed corner may never disappear between probes.
  const restNeedsCut=(a,b)=>{
   if(native)return native.remaining(a,b,r+.004,z);
   const radius=r+.004,dx=b[0]-a[0],dy=b[1]-a[1],q=dx*dx+dy*dy;
   for(let j=Math.max(0,Math.floor((Math.min(a[1],b[1])-radius-y0)/h));j<=Math.min(ny-1,Math.ceil((Math.max(a[1],b[1])+radius-y0)/h));j++)for(let i=Math.max(0,Math.floor((Math.min(a[0],b[0])-radius-x0)/h));i<=Math.min(nx-1,Math.ceil((Math.max(a[0],b[0])+radius-x0)/h));i++){
    const k=j*nx+i;if(!selected[k]||!Number.isFinite(initial[k])||Math.min(initial[k],clearedHeight[k])<=z+1e-8)continue;
    const x=x0+(i+.5)*h,y=y0+(j+.5)*h,t=q?Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/q)):0;if(Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy)<=radius+diag)return true;
   }
   return false;
  };
  const restFragments=(row,closed)=>{
   const points=[row[0]],keep=[];
   for(let i=1;i<row.length;i++){
    const a=row[i-1],b=row[i],parts=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/Math.min(h,core/2,p.adaptiveLoad)));
    checkRoughingSteps(parts);
    for(let k=1;k<=parts;k++){const point=a.map((v,axis)=>v+(b[axis]-v)*k/parts),needed=restNeedsCut(points.at(-1),point);keep.push(needed);points.push(point);restStats[needed?'retainedSegments':'omittedSegments']++;}
   }
   if(keep.every(Boolean))return [{row,closed}];
   const runs=[];let current=[];
   for(let i=0;i<keep.length;i++){if(keep[i]){if(!current.length)current.push(points[i]);current.push(points[i+1]);}else if(current.length){runs.push(current);current=[];}}
   if(current.length)runs.push(current);
   if(closed&&runs.length>1&&keep[0]&&keep.at(-1)){const last=runs.pop(),first=runs.shift();runs.unshift([...last,...first.slice(1)]);}
   if(!runs.length)restStats.omittedContours++;restStats.fragments+=runs.length;
   return runs.map(run=>({row:run,closed:false}));
  };
  // This certificate is created BEFORE replaying the candidate row. Requiring
  // the whole rounded capsule to be clear at CUT Z prevents changing a cut
  // into a rapid merely because a raised tool would pass above the material.
  const microLift=(a,b,start,end)=>{
   if(fixtureObstacles)return null;
   const from=rounded(a),to=rounded(b),liftZ=from[2]+.3,safeZ=rounded([from[0],from[1],p.safe])[2];
   if(Math.abs(from[2]-to[2])>1e-9||Math.abs(from[2]-z)>1e-8||Math.hypot(to[0]-from[0],to[1]-from[1])<.001||liftZ>safeZ+1e-9)return null;
   if(!safeModel([from,to])||!safeAir(from,to,Math.min(from[2],to[2])))return null;
   links.microLifts++;links.microLiftDistance+=Math.hypot(to[0]-from[0],to[1]-from[1]);
   return {start,end,from,to,z:liftZ,diameter:p.diameter,allowance:p.allowance};
  };
  const labels=layer?.labels??new Int32Array(n).fill(-1),components=layer?.components??[],queue=layer?null:new Int32Array(n);
  if(!layer)for(let k=0;k<n;k++)if(labels[k]===-1&&mask[k]&&distance[k]>=threshold){const component={id:components.length,external:false,max:0,seed:null,stock:0};let head=0,tail=0;queue[tail++]=k;labels[k]=component.id;
   while(head<tail){const cell=queue[head++],i=cell%nx,j=Math.floor(cell/nx);if(!i||!j||i===nx-1||j===ny-1)component.external=true;
    if(stockCell[cell]){component.stock++;if(distance[cell]>component.max){component.max=distance[cell];component.seed=[x0+(i+.5)*h,y0+(j+.5)*h,z];}}
    for(const next of [i?cell-1:-1,i<nx-1?cell+1:-1,j?cell-nx:-1,j<ny-1?cell+nx:-1])if(next>=0&&labels[next]===-1&&mask[next]&&distance[next]>=threshold){labels[next]=component.id;queue[tail++]=next;}
   }if(component.stock)components.push(component);else{for(let q=0;q<tail;q++)labels[queue[q]]=-2;}
  }
  if(pocketRegions&&components.length>1)multipleRegions=true;
  const componentAt=(x,y)=>{const k=indexAt(x,y);return k<0?-1:labels[k];};
  if(preferences)preferences.seed(components,componentAt,clearance,r+orbit+p.allowance+.008);
  if(controlled){
   // The discovery grid erodes a wall twice (highest facet per cell and
   // cutter clearance). Resolve the uncertain band against the actual part
   // before measuring coverage, including curved pocket walls.
   const centers=Uint8Array.from(labels,(id,k)=>{
    if(id>=0)return 0;
    if(!mask[k]||distance[k]<threshold-3*diag)return 1;
    const x=x0+(k%nx+.5)*h,y=y0+(Math.floor(k/nx)+.5)*h;
    return clearance(x,y)>=r+p.allowance+.004?0:1;
   });
   const reach=squaredBoundaryDistance(centers,nx,ny);
   const contact='Verificando o contato da fresa no Adaptativo 3D…';
   // The hybrid pass also checks the junctions of the emitted segments.
   const contactShare=hybrid ? .65 : 1;
   report(contact,0,true);
   const stats=engagement.planLevel({level,components,reach,clearance,safeModel,levelGeometry,
    onCoverage:covered=>report(contact,covered*contactShare)});
   if(hybrid&&paths.length>pathStart){
    const junctions='Verificando as junções do percurso híbrido…';
    report(junctions,contactShare,true);
    planHybridLevel({paths,pathStart,pathRampEnds,pathExactStops,hybridLinks,engagement,level,safeModel,
     onProgress:checked=>report(junctions,contactShare+(1-contactShare)*checked),
     p,bounds:{min:[stockMinX,stockMinY],max:[stockMaxX,stockMaxY]},deviation:linkTiming?.machine?.junctionDeviation??.02});
   }
   loops+=stats.loops;entries+=stats.entries;unreachableContours+=stats.unresolved;
   if(pocketRegions)recordRoughingRegions(pocketRegions,paths,pathStart,componentAt);
   levels.push({...level,...stats,pathStart,pathEnd:paths.length,pathCount:paths.length-pathStart});
   continue;
  }
  const maxLead=Math.max(2*r,3*p.adaptiveLoad+2*diag),minOffset=r+p.allowance+2*diag+.006;
  const pilotAt=center=>{
   if(clearance(center[0],center[1])<r+orbit+p.allowance+.008)return false;
   const polygon=Array.from({length:circleSteps},(_,i)=>{const a=-i*twoPi/circleSteps;return [center[0]+orbit*Math.cos(a),center[1]+orbit*Math.sin(a),z];});
   if(sideEntry&&level.kind==='main'){
    // Retain the entire bottom lap and its original endpoint. The same
    // inscribed disk is then valid for later landings and stock replay.
    const lap=[...polygon,polygon[0]];
    if(!fixtureObstacles||safeModel(lap)){
     const prefix=sideEntry(lap[0],levelGeometry??sideGeometry.level(z));
     if(prefix){
      const row=prefix.concat(lap);
      append(row,p.plunge,p.safe);
      for(let i=0;i<prefix.length;i++)levelRemoved+=addSweep(row[i],row[i+1],z);
      levelRemoved+=addDisk(center[0],center[1],circleRadius(orbit),z);
      return true;
     }
    }
   }
   let entryTop=top;for(const c of helicalColumns)if(center[0]===c.x&&center[1]===c.y&&c.orbit===orbit&&c.steps===circleSteps)entryTop=Math.min(entryTop,Math.max(z,c.z+.004));for(const c of entryDisks)if(Math.hypot(center[0]-c.x,center[1]-c.y)+r+orbit+.004<=c.radius)entryTop=Math.min(entryTop,Math.max(z,c.z+.004));
   const turns=Math.max(1,Math.ceil((entryTop-z)/(twoPi*orbit*Math.tan(p.adaptiveRampAngle*Math.PI/180)))),segments=turns*circleSteps,row=Array.from({length:segments+circleSteps+1},(_,i)=>{const a=polygon[i%circleSteps];return [a[0],a[1],i<=segments?entryTop+(z-entryTop)*i/segments:z];});
   if(fixtureObstacles&&!safeModel(row))return false;
   append(row,p.plunge,entryTop+.5,entryTop>z+1e-8?segments:0);levelRemoved+=addDisk(center[0],center[1],circleRadius(orbit),z);entries++;levelEntries++;helicalColumns.push({x:center[0],y:center[1],z,orbit,steps:circleSteps});return true;
  };
  const emitContour=(front,component,targetDistance)=>{
   let xy=front.points;if(xy.length<2)return false;
   let usedRefined=front.restRefined??false,row;
   if(front.restPrepared)row=xy.map(a=>[a[0],a[1],z]);
   else{const original=dense(xy),smoothed=front.closed?smoothAdaptiveFront(xy,true,Math.min(h,.4),core*.5,{maximumPoints:Infinity}):original,refined=meshAdaptive?refineAdaptiveContour(front,levelGeometry,targetDistance??r+p.allowance+meshTolerance*.5+.004,meshTolerance,Math.max(4*h,2*meshTolerance),meshStats,{maximumProjectedPoints:Infinity}):null;
    usedRefined=!!refined;row=(refined??smoothed).map(a=>[a[0],a[1],z]);if(!safeModel(row)){usedRefined=false;if(meshAdaptive&&refined)meshStats.unrefinedContours++;row=smoothed.map(a=>[a[0],a[1],z]);if(!safeModel(row)){row=original.map(a=>[a[0],a[1],z]);if(!safeModel(row))return false;}}
   }
   if(fixtureObstacles&&meshAdaptive&&!usedRefined){const compact=compactFixtureFront(row,meshTolerance/2,safeModel);fixtureStats.simplifiedFallbackPoints+=row.length-compact.length;row=compact;}
   // Smoothing can collapse a degenerate closed front to a point or line.
   // It is not an entry or a closed cutting loop; never index/emit it as one.
   if(row.length<(front.closed?4:2))return false;
   if(restStock&&!front.restPrepared){let accepted=true;for(const fragment of restFragments(row,front.closed))if(!emitContour({points:fragment.row,closed:fragment.closed,restPrepared:true,restRefined:usedRefined},component,targetDistance))accepted=false;return accepted;}
   // Sparse adaptive gain witnesses can miss a small residual island inside
   // the tool disk. The final unblocked core loop is a coverage pass and must
   // still use the normal clearance/entry checks even without such a witness.
   if(!restStock&&!front.finishCore&&!rowGain(row))return true;
   const closed=front.closed,unique=closed?row.slice(0,-1):row,indices=closed?Array.from({length:Math.min(100,unique.length)},(_,i)=>Math.floor(i*unique.length/Math.min(100,unique.length))):[0,unique.length-1];
   let entry=null,chosen=0,best=Infinity;
   const consider=(anchor,i)=>{const target=unique[i],length=Math.hypot(target[0]-anchor[0],target[1]-anchor[1]);if(length>maxLead||length>=best||!safeModel([[anchor[0],anchor[1],z],target]))return;entry=[anchor[0],anchor[1],z];chosen=i;best=length;};
   const last=paths.at(-1)?.at(-1);
   if(last&&Math.abs(last[2]-z)<1e-8&&componentAt(last[0],last[1])===component.id)for(const i of indices)consider(last,i);
   // Entry anchors are actual previously cut NC vertices at this or a deeper
   // Z. Reusing their exact XY certifies the entire vertical approach column.
   if(!entry)for(const i of indices){const point=unique[i],cx=Math.floor(point[0]/h),cy=Math.floor(point[1]/h),range=Math.ceil(maxLead/h);for(let j=cy-range;j<=cy+range;j++)for(let k=cx-range;k<=cx+range;k++){const a=anchors.get(k+','+j);if(a&&a[2]<=z+1e-8&&componentAt(a[0],a[1])===component.id)consider(a,i);}}
   if(!entry)for(const i of indices){const point=unique[i];if(diskCleared(point[0],point[1],r+.004,z)){entry=point;chosen=i;best=0;break;}}
   // A trimmed residual can begin beyond the large tool's cleared footprint.
   // Find a nearby whole cleared column and certify its cutting lead into the
   // fragment, rather than requiring a new helix inside a narrow corner.
   // The ring search only probes existing cells. No sweep or level change
   // can invalidate this view until a candidate has been chosen.
   const entryCells=restStock&&!entry&&native?native.cleared():clearedHeight;
   if(restStock&&!entry)for(const i of indices){
    const point=unique[i],cx=Math.floor((point[0]-x0)/h),cy=Math.floor((point[1]-y0)/h),range=Math.ceil(maxLead/h);
    for(let ring=1;ring<=range&&!entry;ring++)for(let dy=-ring;dy<=ring;dy++)for(let dx=-ring;dx<=ring;dx++){
     if(Math.max(Math.abs(dx),Math.abs(dy))!==ring)continue;const xx=cx+dx,yy=cy+dy;if(xx<0||yy<0||xx>=nx||yy>=ny)continue;
     const k=yy*nx+xx;if(Math.min(initial[k],entryCells[k])>z+1e-8)continue;const candidate=[x0+(xx+.5)*h,y0+(yy+.5)*h,z];
     if(componentAt(candidate[0],candidate[1])!==component.id||Math.hypot(candidate[0]-point[0],candidate[1]-point[1])>maxLead||!diskCleared(candidate[0],candidate[1],r+.004,z))continue;
     consider(candidate,i);
    }
    if(entry){restStats.entriesFromPrevious++;break;}
   }
   if(!entry&&component.external){for(const i of indices){const point=unique[i],k=indexAt(point[0],point[1]);if(k<0)continue;const cx=k%nx,cy=Math.floor(k/nx),dx=distance[cy*nx+Math.min(nx-1,cx+1)]-distance[cy*nx+Math.max(0,cx-1)],dy=distance[Math.min(ny-1,cy+1)*nx+cx]-distance[Math.max(0,cy-1)*nx+cx],norm=Math.hypot(dx,dy);if(!norm)continue;
     for(const lead of [p.adaptiveLoad+2*diag+.1,2*p.adaptiveLoad+2*diag+.1,maxLead]){const a=[point[0]+dx/norm*lead,point[1]+dy/norm*lead,z];if(diskCleared(a[0],a[1],r+.004,z))consider(a,i);}if(entry)break;
    }}
   if(!entry){
    let center=component.seed;
    if(component.leadSeed){
     // Keep the programmed front. A preference may only replace the pilot
     // when its full last lap can actually reach this contour.
     const candidate=component.leadSeed,anchor=[candidate[0]+orbit,candidate[1],z];
     if(indices.some(i=>Math.hypot(unique[i][0]-anchor[0],unique[i][1]-anchor[1])<=maxLead&&safeModel([anchor,unique[i]])))
      center=candidate;
    }
    if(!center||clearance(center[0],center[1])<r+orbit+p.allowance+.008)return false;
    // A second local maximum can be disconnected from the first offset
    // front. Give it a real helical entry instead of plunging into its ring.
    let nearest=0;for(let i=1;i<unique.length;i++)if(Math.hypot(unique[i][0]-center[0],unique[i][1]-center[1])<Math.hypot(unique[nearest][0]-center[0],unique[nearest][1]-center[1]))nearest=i;
    if(center!==component.leadSeed&&Math.hypot(unique[nearest][0]-center[0],unique[nearest][1]-center[1])>maxLead){center=null;for(const i of indices){const point=unique[i];if(clearance(point[0],point[1])>=r+orbit+p.allowance+.008){center=point;nearest=i;break;}}}
    if(!center||!pilotAt(center))return false;const a=paths.at(-1).at(-1);for(const i of indices)consider(a,i);if(!entry)return false;
   }
   if(closed){row=[...unique.slice(chosen),...unique.slice(0,chosen)];row.push(row[0]);}else if(chosen===unique.length-1)row=unique.slice().reverse();else row=unique;
   if(Math.hypot(entry[0]-row[0][0],entry[1]-row[0][1])>1e-9)row=[entry,...row];else row[0]=entry;
   const cornerResult=smoothAdaptiveCorners(compactAdaptiveAirMoves(row,safeAir),p,origin,safeModel),compact=cornerResult.row,segmentFeeds=cornerResult.segmentFeeds,previous=paths.at(-1)?.at(-1),continuation=previous&&Math.hypot(...previous.map((v,i)=>v-compact[0][i]))<1e-8,microLifts=[],blockedSegments=[];
   for(const key of ['smoothedCorners','blockedCorners'])corners[key]+=cornerResult.stats[key];corners.maxDeviation=Math.max(corners.maxDeviation,cornerResult.stats.maxDeviation);
   for(let i=1;i<compact.length;i++){const lift=microLift(compact[i-1],compact[i],i-1,i);if(lift){microLifts.push(lift);blockedSegments.push(i);}}
   if(previous&&!continuation){const lift=microLift(previous,compact[0],-1,0);if(lift)microLifts.unshift(lift);}
   const blocked=new Set(blockedSegments),arcs=arcReserve?fitMach3Arcs(compact,origin,meshAdaptive?meshTolerance:.08,({points,sagitta,arc})=>{
    for(let i=arc.start+1;i<=arc.end;i++)if(blocked.has(i))return false;
    return safeModel(points,sagitta);
   },{segmentFeeds,blockedSegments}):[];
   for(let i=1;i<segmentFeeds.length;i++)if(!blocked.has(i)&&segmentFeeds[i]<p.feed-1e-9){corners.reducedSegments++;corners.minimumFeedFactor=Math.min(corners.minimumFeedFactor,segmentFeeds[i]/p.feed);}
   if(continuation&&pathFeeds.at(-1)===p.feed){const offset=paths.at(-1).length-1;for(let i=1;i<compact.length;i++){paths.at(-1).push(compact[i]);pathSegmentFeeds.at(-1).push(segmentFeeds[i]);}for(const arc of arcs)pathArcs.at(-1).push({...arc,start:arc.start+offset,end:arc.end+offset});for(const lift of microLifts)pathMicroLifts.at(-1).push({...lift,start:lift.start+offset,end:lift.end+offset});remember(compact,arcs);links.connectedContours++;}else append(compact,p.feed,z+.5,0,arcs,microLifts,segmentFeeds);
   for(let i=1;i<compact.length;i++)if(!blocked.has(i))levelRemoved+=addSweep(compact[i-1],compact[i],z);if(meshAdaptive)meshStats[usedRefined?'emittedRefinedContours':'emittedFallbackContours']++;loops++;levelLoops++;return true;
  };
  const anyBlocked=mask.some(value=>!value);
  if(!anyBlocked){
   const component=components[0],half=Math.min(stockMaxX-stockMinX,stockMaxY-stockMinY)/2,start=-core/Math.SQRT2+.01;
   // The cutter sweeps the center before the rectangle collapses. Keep a
   // genuine final loop whose remaining half-width is at most half the tool
   // radius; this covers square and narrow rectangular cores without making
   // a point plunge or dropping an uncleared center strip.
   const finishOffset=Math.max(start,half-Math.min(core*.5,half/2));
   if(component)checkRoughingSteps(1+Math.ceil(Math.max(0,finishOffset-1e-8-start)/p.adaptiveLoad));
   let previousOffset=-Infinity,pass=0;
   if(component&&!restStock){const entry=[stockMinX-r-.01,stockMinY-r-.01,z];append([entry],p.feed,z+.5);}
   if(component)for(let offset=start;;offset=Math.min(finishOffset,offset+p.adaptiveLoad)){
    checkRoughingSteps(++pass,offset>previousOffset);
    previousOffset=offset;
    const x1=stockMinX+offset,x2=stockMaxX-offset,y1=stockMinY+offset,y2=stockMaxY-offset,xy=dense([[x1,y1],[x2,y1],[x2,y2],[x1,y2],[x1,y1]]),front={points:xy,closed:true,finishCore:(level.kind==='main'||!sameFineGeometry)&&offset>=finishOffset-1e-8};
    if(!emitContour(front,component)){
     const entry=[stockMinX-r-.01,stockMinY-r-.01,z];if(diskCleared(entry[0],entry[1],r+.004,z))append([entry],p.feed,z+.5);
     if(!emitContour(front,component))unreachableContours++;
    }if(offset>=finishOffset-1e-8)break;
   }
  }else{const pending=components.slice();while(pending.length){const last=paths.at(-1)?.at(-1);let closest=0;if(last)for(let i=1;i<pending.length;i++)if(Math.hypot(pending[i].seed[0]-last[0],pending[i].seed[1]-last[1])<Math.hypot(pending[closest].seed[0]-last[0],pending[closest].seed[1]-last[1]))closest=i;const component=pending.splice(closest,1)[0];
   const start=component.external?component.max+r+p.adaptiveLoad:Math.max(minOffset,component.max-orbit*.75),offsets=[];
   const stop=minOffset+.001;
   // Reserve the final pass at minOffset, even when there are no outer rings.
   checkRoughingSteps(1+Math.ceil(Math.max(0,start-stop)/p.adaptiveLoad));
   for(let offset=start;offset>stop;offset-=p.adaptiveLoad){
    checkRoughingSteps(offsets.length+2,!offsets.length||offset<offsets.at(-1));
    offsets.push(offset);
   }
   offsets.push(minOffset);
   const groups=[];
   for(const offset of offsets){if(meshAdaptive&&sameFineGeometry&&offset>minOffset+2*diag+p.adaptiveLoad)continue;const fronts=(native?native.fronts(offset):adaptiveFrontIsolines(distance,nx,ny,h,offset,x0+h/2,y0+h/2)).filter(front=>front.points.length&&componentAt(front.points[0][0],front.points[0][1])===component.id);groups.push({offset,fronts,target:meshAdaptive?offset-minOffset+r+p.allowance+meshTolerance*.5+.004:undefined});}
   links.orderedContours+=visitAdaptiveFronts(groups,()=>paths.at(-1)?.at(-1),(front,targetDistance)=>{if(!emitContour(front,component,targetDistance))unreachableContours++;},2*diag+.008);
  }}
  if(pocketRegions)recordRoughingRegions(pocketRegions,paths,pathStart,componentAt);
  levels.push({...level,pathStart,pathEnd:paths.length,pathCount:paths.length-pathStart,loops:levelLoops,entries:levelEntries,removedVolume:levelRemoved});
 }
 if(controlled&&!engagement.stats.cuts)throw Error('Nenhum corte lateral verificado no Adaptativo 3D. Confira a região, a hélice e a carga radial.');
 if(!paths.length||restStock&&!paths.some(row=>row.length>1))throw Error(restStock?'Nenhum material remanescente acessível nessas alturas. Confira as operações anteriores, a ferramenta e a região.':'Não há contorno acessível para a fresa e a hélice nessas alturas. Ajuste a região, a ferramenta ou a faixa Z.');
 if(meshAdaptive&&!controlled){meshStats.minSegmentLength=Infinity;meshStats.maxSegmentLength=0;for(let rowIndex=0;rowIndex<paths.length;rowIndex++)if(pathFeeds[rowIndex]===p.feed){const row=paths[rowIndex];for(let i=1;i<row.length;i++){const length=Math.hypot(row[i][0]-row[i-1][0],row[i][1]-row[i-1][1]);if(length>1e-8){meshStats.minSegmentLength=Math.min(meshStats.minSegmentLength,length);meshStats.maxSegmentLength=Math.max(meshStats.maxSegmentLength,length);}}}}
 let initialVolume=0,residualVolume=0;
 if(coverage)clearedHeight=coverage.cleared();
 for(let k=0;k<n;k++)if(stockCell[k]){const floor=Math.max(target,modelHeight[k]+p.allowance+.002);initialVolume+=Math.max(0,initial[k]-floor)*h*h;residualVolume+=Math.max(0,Math.min(initial[k],clearedHeight[k])-floor)*h*h;}
 const result={paths,pathFeeds,pathEntryHeights,pathRetractHeights,pathContinuations,pathRampEnds,pathArcs,pathMicroLifts,pathSegmentFeeds,...(hybrid?{pathExactStops,hybridLinks}:{}),p:controlled?{...p,pathControl:continuous?'continuous':'exact'}:p,modelSize:model.size,origin,limits,area,stockEnvelope:limits.assumesClearedAbove?grid:undefined,...(restStock?{restStock:{x0,y0,h,nx,ny,heights:restStock.heights},restMachining:{enabled:true,sources:restStock.sources,sourceOperationIds:restStock.sources.map(source=>source.id),sourceNames:restStock.sources.map(source=>source.name),resolution:h,stats:restStats}}:{}),adaptive3d:{...(controlled?engagement.stats:{strategy:'contour'}),links,corners,...(fixtureStats?{fixtureAvoidance:fixtureStats}:{}),mainLayers:levels.filter(level=>level.kind==='main'&&level.pathCount).length,fineLayers:levels.filter(level=>level.kind==='fine'&&level.pathCount).length,levels,loops,entries,resolution:h,initialVolume,residualVolume,residualPercent:initialVolume?100*residualVolume/initialVolume:0,stepover:p.adaptiveLoad,target,unreachableContours,...(meshAdaptive&&!controlled?{mesh:{mode:'adaptive',tolerance:meshTolerance,method:'exact-boundary-contours',coarseResolution:h,...meshStats,minSegmentLength:Number.isFinite(meshStats.minSegmentLength)?meshStats.minSegmentLength:0,geometry:{...geometry.stats},limitations:['coarse-region-discovery',...(area?['selection-grid']:[])]}}:{})}};
 if(pocketRegions&&multipleRegions){
  const penetration=p.top-target+.004;
  const shank=penetration>p.flute?(p.shankDiameter??p.diameter)/2:0;
  const holder=penetration>(p.reach??p.flute)?(p.holderDiameter??0)/2:0;
  orderRoughingPockets(result,pocketRegions,Math.max(outer,shank,holder));
 }
 if(preferences){
  // Re-evaluate transfers in execution order. The discovery grid now
  // contains cuts from the future and cannot prove a lead is in air.
  const field=area&&!selectionDistance?squaredBoundaryDistance(selected,nx,ny):null;
  addSpatialLeads(result,{preferences,profile,core,outer,top,h,pad,rounded,fixtureObstacles,
   geometry:geometry??createAdaptiveGeometry(model,p),bounds:{min:[stockMinX,stockMinY],max:[stockMaxX,stockMaxY]},
   selection:area?(field?(x,y)=>adaptiveClearanceBound(field,nx,ny,h,x0,y0,x,y,true):selectionClearance):null});
 }
 return result;
}

export function demoAdaptive3D(){
 const triangles=[],nx=28,ny=24,point=(x,y)=>{const rho=Math.hypot((x-14)/7,(y-12)/5),z=-4+4*Math.max(0,1-rho*rho);return [x,y,z];};
 for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){const a=point(x,y),b=point(x+1,y),c=point(x+1,y+1),d=point(x,y+1);triangles.push([...a,...b,...c],[...a,...c,...d]);}
 return {size:[28,24,4],triangles};
}
