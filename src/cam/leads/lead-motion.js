import {leadErrors,leadFingerprint,leadGeometryKey,leadPositionRefs,normalizeLeads,validateSpatialLeadOptions,isFinishingLeadOperation,validateFinishingLeadOptions} from './options.js';
import {leadMarkerPair,orientLeadChains} from './selection.js';

export function checkedLeadParameters(p,model){
 if(p.leads===undefined)return p;
 const leads=normalizeLeads(p.leads,p.operation);
 if(!leads){const params={...p};delete params.leads;return params;}
 const adaptive=p.operation==='adaptive2d'&&['engagement','trochoidal','auto'].includes(p.adaptive2dStrategy)&&p.tool==='flat';
 if(p.operation==='adaptive3d')validateSpatialLeadOptions({...p,leads});
 const finishing=isFinishingLeadOperation(p.operation);
 if(finishing)validateFinishingLeadOptions({...p,leads});
 if(!finishing&&!adaptive&&!['profile2d','trace','contours2d','adaptive3d'].includes(p.operation)||p.cylinderTrace||p.rotaryFinish||p.rotaryAngle!==undefined||p.assemblyIds||model.assemblyParts)
  throw Error(leadErrors.unsupported);
 let key;
 for(const ref of leadPositionRefs(leads))if(ref.id&&ref.id!==(key??=leadGeometryKey(p)))throw Error(leadErrors.stale);
 if(!finishing&&(p.tool==='form'||p.tool==='roundover')&&[leads.in,leads.match?leads.in:leads.out].some(hasShape))throw Error(leadErrors.unsupported);
 return {...p,leads};
}
function hasShape(s){return s.length||s.radius||s.vertical;}
function arcCount(radius,angle){
 // Bound the sagitta even on posts that emit only G1.
 const n=Math.ceil(angle/(2*Math.acos(Math.max(-1,1-.0005/radius))));
 if(!Number.isFinite(n)||n>6000)throw Error(leadErrors.invalid);
 return Math.max(3,n);
}

// Construct the motion outwards from the contact. The entry travels in
// reverse, so left/right is always relative to the actual cutting direction.
// Keep the vertical fillet in the plane of the last horizontal tangent.
export function leadTransition(p,row,incoming,autoSide,verify){
 const opts=p.leads,s=incoming||opts.match?opts.in:opts.out;
 if(!hasShape(s))return null;
 const index=incoming?0:row.length-1,point=row[index];
 let i=index,ux=0,uy=0,d=0;
 while(d<1e-7){
  i+=incoming?1:-1;
  if(!row[i])throw Error(leadErrors.unsafe);
  ux=point[0]-row[i][0];uy=point[1]-row[i][1];d=Math.hypot(ux,uy);
 }
 ux/=d;uy/=d;
 const side=s.side==='auto'?autoSide:s.side;
 const sign=(side==='right'?-1:1)*(incoming?-1:1);
 const sweep=s.angle*Math.PI/180;
 const points=[point];
 if(s.radius){
  const n=arcCount(s.radius,sweep);
  for(let j=1;j<=n;j++){
   const a=sweep*j/n,x=s.radius*Math.sin(a),y=sign*s.radius*(1-Math.cos(a));
   points.push([point[0]+x*ux-y*uy,point[1]+x*uy+y*ux,point[2]]);
  }
  [ux,uy]=[ux*Math.cos(sweep)-uy*sign*Math.sin(sweep),uy*Math.cos(sweep)+ux*sign*Math.sin(sweep)];
 }
 const tail=points.at(-1);
 if(s.length)points.push([tail[0]+s.length*ux,tail[1]+s.length*uy,point[2]]);
 if(s.vertical){
  const base=points.at(-1),n=arcCount(s.vertical,Math.PI/2);
  for(let j=1;j<=n;j++){
   const a=Math.PI*j/(2*n),x=s.vertical*Math.sin(a);
   points.push([base[0]+ux*x,base[1]+uy*x,base[2]+s.vertical*(1-Math.cos(a))]);
  }
 }
 if(points.at(-1)[2]>p.safe+1e-9)throw Error(leadErrors.unsafe);
 for(let j=1;j<points.length;j++){
  const a=points[j-1],b=points[j];
  if(!b.every(Number.isFinite)||!verify(a,b))throw Error(leadErrors.unsafe);
 }
 return incoming?points.reverse():points;
}

// A Trace or a selected straight edge is a sequence of independent chains.
// For ramped edge cuts the planner returns to the same point between layers.
// Attach the approach/withdrawal only to the outside of each such group.
export function planLeadChains(chains,p,origin,limits,planner){
 const ramped=!!planner,choices=orientLeadChains(chains,p.leads,ramped);
 const plan=planner?.(choices.map(c=>c.row));
 const paths=[],pathRampEnds=[],pathFeeds=[],pathContinuations=[],pathEntryHeights=[],leadMarkers=[];
 let total=0;
 function append(row,continuation,rampEnd=0,feed=p.feed,entry=p.safe){
  total+=row.length;
  if(total>1500000)throw Error(leadErrors.invalid);
  paths.push(row);pathContinuations.push(continuation);pathRampEnds.push(rampEnd);pathFeeds.push(feed);pathEntryHeights.push(entry);
 }
 const stride=ramped?plan.levels.length*2:1;
 if(ramped&&plan.paths.length!==stride*choices.length)throw Error(leadErrors.unsafe);
 for(const [i,choice] of choices.entries()){
  const first=i*stride,last=first+stride-1,head=plan?.paths[first]??choice.row;
  const a=head[0],source=choice.row[0],offset=[a[0]-source[0],a[1]-source[1]];
  // The selected engraving itself is intentional cutting. For a compensated
  // edge a lead must remain entirely on its designated waste side.
  const side=p.operation==='profile2d'?p.profileLineSide:'center';
  const edge=p.profileLines?.[i],sign=side==='right'?-1:1;
  const cross=q=>sign*((edge.b[0]-edge.a[0])*(q[1]-a[1])-(edge.b[1]-edge.a[1])*(q[0]-a[0]));
  const verify=(u,v)=>!edge||!side||side==='center'||Math.min(cross(u),cross(v))>=-1e-7;
  // The compensation arrow can oppose the source independently of the
  // user's lead direction. Compare it with the actual start of the pass.
  const againstArrow=edge&&side&&side!=='center'?source[0]===edge.b[0]&&source[1]===edge.b[1]:!!choice.start;
  const autoSide=(side==='right')!==againstArrow?'right':'left';
  const approach=leadTransition(p,head,true,autoSide,verify);
  if(approach)append(approach,false,approach.length-1,p.plunge);
  if(ramped){
   for(let j=first;j<=last;j++){
    const continuation=j>first||!!approach;
    const row=plan.paths[j];
    if(continuation&&row[0].some((v,k)=>Math.abs(v-paths.at(-1).at(-1)[k])>1e-7))throw Error(leadErrors.unsafe);
    append(row,continuation,plan.pathRampEnds[j],plan.pathFeeds[j],plan.pathEntryHeights[j]);
   }
  }else append(choice.row,!!approach);
  if(choice.extra.length>1){
   const end=paths.at(-1).at(-1);
   const overlap=choice.extra.map(q=>[q[0]+offset[0],q[1]+offset[1],end[2]]);
   overlap[0]=end;
   append(overlap,true);
  }
  // A ramped line normally returns along the opposite tangent. Auto must
  // continue to point towards the physical waste side on the way out.
  const outgoingSide=ramped&&edge&&!choice.extra.length?(autoSide==='left'?'right':'left'):autoSide;
  const cut=paths.at(-1),withdrawal=leadTransition(p,cut,false,outgoingSide,verify);
  leadMarkers.push(...leadMarkerPair(choice.binding,a,cut.at(-1),choice.entryMatched,choice.exitMatched));
  if(withdrawal)append(withdrawal,true);
 }
 return {paths,pathRampEnds,pathFeeds,pathContinuations,pathEntryHeights,leadMarkers,...(plan?{levels:plan.levels}:{})};
}

// Native, declarative and simulation consumers must all see the same certified
// move groups. Tool labels, operation names and post choice are not geometry.
function signature(result){
 const {p,origin,modelSize,paths,pathArcs,pathRampEnds,pathFeeds,pathContinuations,pathEntryHeights,pathRetractHeights}=result;
 const finish=isFinishingLeadOperation(p.operation);
 const safe=finish&&Number.isFinite(p.safe)?Math.min(p.safe,result.finishingLeads?.safeZ??p.safe):p.safe;
 return leadFingerprint([p.leads,leadGeometryKey(p),p.operation,p.tool,p.diameter,p.flute,p.reach,p.top,safe,p.feed,p.plunge,p.depth,
  p.allowance,p.profileOffsetEnabled,p.profileOffset,p.profileLineSide,p.silhouetteSide,origin?.position,origin?.axes,modelSize,
  paths,pathArcs,pathRampEnds,pathFeeds,pathContinuations,pathEntryHeights,pathRetractHeights,
  ...(finish?[result.finishingLeads,...(result.finishingLinks?[result.finishingLinks]:[]),result.limits,result.pathDirectLinks,result.pathSmoothLinks,result.pathSegmentFeeds,result.pathMicroLifts,
   result.pathExactStops,result.hybridLinks,p.pathControl,p.step,p.resolution,p.meshTolerance,p.meshMode,p.marginX,p.marginY,p.bottomMargin,
   p.parallelAngle,p.parallelMultiLayer,p.zSlopeMin,p.zSlopeMax,p.zPrecleared,p.scallopHeight,...(p.scallopRefine?[true]:[]),p.tipDiameter,p.cornerRadius,p.barrelRadius,
   p.formProfile,p.taperAngle,p.shankDiameter,p.holderDiameter,p.holderLength,p.smoothPath,p.smoothingTolerance,
   p.limitTopRef,p.limitTopOffset,p.limitBottomRef,p.limitBottomOffset,p.originAxis,p.direction,origin?.axisX,origin?.axisY,
   result.orientation,p.margin,p.rotaryAngle,p.rotaryFinish,p.cylinderTrace,p.assemblyIds]:[]),
  ...(p.operation==='adaptive3d'?[p.adaptiveEngagement,p.adaptiveStrategy,p.adaptiveLoad,p.adaptiveMotion,p.adaptiveHybrid,p.adaptiveFineStep,
   p.adaptiveHelixDiameter,p.adaptiveRampAngle,p.contourOrder,p.restMachining,p.cornerRadius,p.taperAngle,p.step,p.resolution,
   p.pathControl,p.meshMode,p.meshTolerance,p.shankDiameter,p.holderDiameter,p.holderLength,p.marginX,p.marginY,p.bottomMargin,result.pathSegmentFeeds,
   result.pathMicroLifts,result.pathExactStops,result.hybridLinks,result.adaptive3d?.hybrid,result.limits,result.spatialLeads]:[]),
  ...(p.operation==='adaptive2d'?[p.adaptive2dStrategy,p.adaptive2dMotion,p.adaptive2dHelixDiameter,p.adaptive2dRampAngle,
   p.step,p.pathControl,p.meshTolerance,p.shankDiameter,p.holderDiameter,p.holderLength,result.pathSegmentFeeds,
   result.pathExactStops,result.hybridLinks,result.adaptive2d?.hybrid,result.limits]:[]),
  ...(p.operation==='contours2d'?[p.contourOrder,p.contourMultiLayer,p.contourDepthMode,p.contourDepth,p.contourHeight,p.contourPreviousZ,
   p.step,p.meshTolerance,p.resolution,p.bottomMargin,p.shankDiameter,p.holderDiameter,p.holderLength,
   result.pathDirectLinks,result.pathSegmentFeeds,result.limits]:[])]);
}
export function certifyLeadMotion(result){
 if(!result.p?.leads||result.dovetailTrace||result.formLateral||result.jointProgram)return;
 if(!result.leadMarkers?.length||!result.paths.length)throw Error(leadErrors.unsafe);
 result.leadSignature=signature(result);
}
export function assertLeadMotion(result){
 if(result.leadSignature!==undefined){
  if(signature(result)!==result.leadSignature)throw Error(leadErrors.changed);
 }else if(result.p?.leads?.enabled&&!result.dovetailTrace&&!result.formLateral&&!result.jointProgram)throw Error(leadErrors.changed);
}
