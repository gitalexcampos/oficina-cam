// @ts-check
// A manual confirmation is scoped to the physical cut, never to a particular camera or feed.
function rectangle(region){
 if(!region)return null;
 const [[x,y],[u,v]]=region;
 return [Math.min(x,u),Math.min(y,v),Math.max(x,u),Math.max(y,v)];
}

export function finishingContext(model,p,limits,toolNumber){
 const faces=p.areaMode==='faces'?(p.cadFaces?.length?p.cadFaces:p.cadParallelFaces?.length?p.cadParallelFaces:p.areaFaces):[];
 const cavities=['cavity','faces'].includes(p.areaMode)?p.areaCavities??(p.areaCavity?[p.areaCavity]:[]):[];
 const fixed=[p.operation,p.areaMode,p.assemblyIds,p.libraryToolId,toolNumber,p.tool,p.diameter,p.taperAngle,p.cornerRadius,
  p.flute,p.reach,p.shankDiameter,p.formProfile,p.tipDiameter,p.barrelRadius,p.allowance,p.marginX,p.marginY,p.top,p.bottomMargin,
  p.cavityHeightMode,p.cavityHeight,p.limitTopRef,p.limitTopOffset,p.limitBottomRef,p.limitBottomOffset,
  limits?.top,limits?.bottom,model.size,!!p.cadFaces?.length,!!p.cadParallelFaces?.length];
 return {
  model,key:JSON.stringify(fixed),bounds:rectangle(p.zRegion),
  slopes:[p.zSlopeMin??0,p.zSlopeMax??90],faces:Array.from(faces??[]),
  cavities:cavities.map(c=>JSON.stringify([c.planeZ,c.loops,c.clippedToModelBounds]))
 };
}

function subset(next,prev){
 if(!next.length||!prev.length)return next.length===prev.length;
 const known=new Set(prev);
 return next.every(item=>known.has(item));
}

export function retainsPreclear(previous,current,strict){
 if(!previous)return true;
 if(previous.model!==current.model||previous.key!==current.key)return false;
 if(!current.slopes||!previous.slopes)return current.slopes===previous.slopes;
 const contains=(a,b)=>{
  if(a.slopes[0]>b.slopes[0]||a.slopes[1]<b.slopes[1]||!b.slopes.every(Number.isFinite))return false;
  if(!subset(b.faces,a.faces)||!subset(b.cavities,a.cavities))return false;
  if(!a.bounds||!b.bounds)return a.bounds===b.bounds;
  return b.bounds.every((value,i)=>i<2?value>=a.bounds[i]:value<=a.bounds[i]);
 };
 return contains(previous,current)&&(!strict||contains(current,previous));
}
