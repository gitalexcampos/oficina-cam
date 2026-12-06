// Corner conditioning is a geometric heuristic, not a stock-engagement model.
// Only constant-Z cutting rows enter here. Entry anchors and closed seams stay
// fixed; each changed polyline must pass the caller's complete cutter guard in
// the coordinates that Mach3 will actually receive.
export function smoothAdaptiveCorners(row,p,origin,safeModel){
 const nominal=p.feed,stats={smoothedCorners:0,blockedCorners:0,reducedSegments:0,minimumFeedFactor:1,maxDeviation:0,nonPlanar:false};
 if(!Array.isArray(row)||row.some(point=>!Array.isArray(point)||point.length!==3||!point.every(Number.isFinite)))throw Error('Percurso inválido para suavizar cantos.');
 if(!Number.isFinite(nominal)||nominal<=0||typeof safeModel!=='function')throw Error('Avanço ou verificação de cantos inválidos.');
 const unchanged=()=>({row:row.map(point=>point.slice()),segmentFeeds:row.map(()=>nominal),stats});
 if(row.length<3)return unchanged();
 const z=row[0][2];if(row.some(point=>Math.abs(point[2]-z)>1e-8)){stats.nonPlanar=true;return unchanged();}
 const axes=origin?.axes??[[1,0,0],[0,1,0],[0,0,1]],offset=origin?.position??[0,0,0];
 const rounded=point=>{const delta=point.map((v,i)=>v-offset[i]),work=axes.map(axis=>Number(axis.reduce((sum,v,i)=>sum+v*delta[i],0).toFixed(3)));return offset.map((v,i)=>v+work.reduce((sum,n,j)=>sum+n*axes[j][i],0));};
 const distance=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]),same=(a,b)=>a.every((v,i)=>Math.abs(v-b[i])<1e-10);
 const source=[];for(const point of row)if(!source.length||!same(source.at(-1),point))source.push(point.slice());
 if(source.length<3)return unchanged();
 const closed=same(source[0],source.at(-1)),diameter=p.diameter,load=p.adaptiveLoad??diameter*.25,tolerance=p.meshMode==='adaptive'?(p.meshTolerance??.1):.08;
 if(![diameter,load,tolerance].every(value=>Number.isFinite(value)&&value>0))return unchanged();
 const deviation=Math.min(.08,tolerance/2,diameter*.025,load*.1),sagitta=Math.min(.002,deviation/8),shapeBudget=Math.max(0,deviation-sagitta-.0015),fillets=new Map();
 const certify=(points,extra=0)=>safeModel(points.map(rounded),extra)===true;
 for(let i=1;i<source.length-1;i++){
  const a=source[i-1],b=source[i],c=source[i+1],before=distance(a,b),after=distance(b,c);
  if(Math.min(before,after)<.01)continue;
  const u=[(b[0]-a[0])/before,(b[1]-a[1])/before],v=[(c[0]-b[0])/after,(c[1]-b[1])/after],cross=u[0]*v[1]-u[1]*v[0],angle=Math.atan2(cross,u[0]*v[0]+u[1]*v[1]),turn=Math.abs(angle);
  if(turn<Math.PI/6||turn>Math.PI*5/6)continue;
  // No two neighboring fillets can consume the same original edge. The
  // deviation bound is the vertex-to-arc distance r(sec(turn/2)-1).
  const tangent=Math.tan(turn/2),radius=Math.min(shapeBudget/(1/Math.cos(turn/2)-1),Math.min(before,after)*.24/tangent,diameter*.25,load*.5),trim=radius*tangent;
  if(radius<.02||trim<.01)continue;
  const first=[b[0]-u[0]*trim,b[1]-u[1]*trim,z],last=[b[0]+v[0]*trim,b[1]+v[1]*trim,z],sign=Math.sign(angle),center=[first[0]-u[1]*sign*radius,first[1]+u[0]*sign*radius],start=Math.atan2(first[1]-center[1],first[0]-center[0]);
  const step=2*Math.acos(Math.max(-1,Math.min(1,1-sagitta/radius))),count=Math.max(3,Math.min(64,Math.ceil(turn/step))),curve=[];
  for(let k=0;k<=count;k++){const t=start+angle*k/count;curve.push(k===0?first:k===count?last:[center[0]+radius*Math.cos(t),center[1]+radius*Math.sin(t),z]);}
  // Extra clearance covers the small change of chord caused by rounding two
  // adjacent trimmed endpoints independently. A final whole-row guard follows.
  if(!certify([a,...curve,c],.0015)){stats.blockedCorners++;continue;}
  fillets.set(i,curve);stats.smoothedCorners++;stats.maxDeviation=Math.max(stats.maxDeviation,radius*(1/Math.cos(turn/2)-1)+sagitta+.0015);
 }
 let conditioned=[];for(let i=0;i<source.length;i++)conditioned.push(...(fillets.get(i)??[source[i]]));
 if(fillets.size&&!certify(conditioned)){
  stats.blockedCorners+=stats.smoothedCorners;stats.smoothedCorners=0;stats.maxDeviation=0;conditioned=source;
 }
 // Finite arc-length windows see a tight rounded corner even when individual
 // vertices only turn a few degrees. A broad circular path does not accumulate
 // enough angle in this window to be slowed. Feed levels avoid microscopic F
 // changes as the window slides over tessellated curves.
 const prefix=[0],directions=[];
 for(let i=1;i<conditioned.length;i++){const a=conditioned[i-1],b=conditioned[i],length=distance(a,b);prefix.push(prefix.at(-1)+length);directions.push(length>1e-12?[(b[0]-a[0])/length,(b[1]-a[1])/length]:null);}
 const length=prefix.at(-1),window=Math.min(diameter*.75,load*2,length/3),half=window/2;
 if(window<.01)return {row:conditioned,segmentFeeds:conditioned.map(()=>nominal),stats};
 const tangentAt=value=>{
  let s=closed?((value%length)+length)%length:Math.max(0,Math.min(length-1e-10,value)),lo=0,hi=directions.length-1;
  while(lo<hi){const mid=(lo+hi)>>1;if(prefix[mid+1]<=s)lo=mid+1;else hi=mid;}
  if(directions[lo])return directions[lo];
  for(let delta=1;delta<directions.length;delta++)for(const index of [lo-delta,lo+delta])if(directions[index])return directions[index];
  return [1,0];
 };
 const factorAt=s=>{
  const a=tangentAt(s-half),b=tangentAt(s+half),angle=Math.acos(Math.max(-1,Math.min(1,a[0]*b[0]+a[1]*b[1])))*180/Math.PI;
  return angle<25?1:angle<45?.9:angle<65?.8:angle<85?.7:.6;
 };
 const feedAt=(a,b)=>nominal*Math.min(factorAt(a+(b-a)*.25),factorAt((a+b)/2),factorAt(a+(b-a)*.75));
 const output=[conditioned[0].slice()],feeds=[nominal],coarseFeeds=[nominal];
 for(let i=1;i<conditioned.length;i++){
  const a=conditioned[i-1],b=conditioned[i],span=prefix[i]-prefix[i-1],cuts=span>window+.002?[0,half,span-half,span]:[0,span],parts=[];
  for(let k=1;k<cuts.length;k++)parts.push({end:cuts[k],feed:feedAt(prefix[i-1]+cuts[k-1],prefix[i-1]+cuts[k])});
  coarseFeeds.push(Math.min(...parts.map(part=>part.feed)));
  for(let k=0;k<parts.length;k++){
   if(k+1<parts.length&&parts[k].feed===parts[k+1].feed)continue;
   const t=span?parts[k].end/span:1,point=parts[k].end===span?b.slice():a.map((v,axis)=>v+t*(b[axis]-v));output.push(point);feeds.push(parts[k].feed);
  }
 }
 // Splitting a linear move changes its rounded intermediate vertices. When
 // that cannot be certified, keep the original edge and use its lowest local
 // feed; never trade geometric clearance for a faster feed restoration.
 const split=output.length>conditioned.length;
 const accepted=!split||certify(output),finalRow=accepted?output:conditioned,segmentFeeds=accepted?feeds:coarseFeeds;
 for(let i=1;i<segmentFeeds.length;i++)if(segmentFeeds[i]<nominal-1e-9){stats.reducedSegments++;stats.minimumFeedFactor=Math.min(stats.minimumFeedFactor,segmentFeeds[i]/nominal);}
 return {row:finalRow,segmentFeeds,stats};
}
