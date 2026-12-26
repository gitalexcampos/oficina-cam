// Canonical order in the analysis, the worker's raster labels and the report.
// Only the confirmed I2 selection service supplies the actual feature IDs.
export const holeCenters=[[10,10],[70,10],[70,40],[10,40]];
// Fixed physical domain, independent of display quality and CAM mesh spacing.
const spacingMm=.05;
export const plateGrid=Object.freeze({nx:1600,ny:1000,spacingMm,cellRadiusMm:spacingMm/Math.SQRT2,
 comparisonMm:.001,allowanceMm:0,sweepBackend:'js'});
export function plateFeatures(features){
 const near=(a,b)=>Number.isFinite(a)&&Math.abs(a-b)<1e-5;
 const at=(a,b)=>a?.length===b.length&&b.every((v,i)=>near(a[i],v));
 const pocket=features.find(f=>f.kind==='pocket'),p=pocket?.parameters;
 const holes=features.filter(f=>f.kind==='through-hole');
 if(features.length!==5||holes.length!==4||!at(p?.floor,[40,25,-4])||!at(p.dimensions,[44,24,4])||
  !near(p.minRadius,6)||!near(p.area,44*24-36*(4-Math.PI)))return null;
 const ordered=holeCenters.map(([x,y])=>holes.find(({parameters:h})=>
  at(h.entry,[x,y,0])&&near(h.diameter,5)&&near(h.exitZ,-10)));
 return ordered.every(Boolean)?[pocket,...ordered]:null;
}
