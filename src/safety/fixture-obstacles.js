import {validateFixtures,prepareFixtureQuery,componentRadiusBetween} from './fixtures.js';

// The planning envelope includes vertical access to the safe plane. A cut may
// be geometrically clear at its final Z but inaccessible under a clamp/holder.
// Keep these columns out of the machining domain instead of teleporting the
// assembly beneath the obstruction. Unknown components remain unknown.
const guard=.006;
function local(point,f){const x=point[0]-f.x,y=point[1]-f.y;return [f.c*x+f.s*y,-f.s*x+f.c*y];}
function pointSegmentDistance(x,y,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],q=dx*dx+dy*dy,t=q?Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/q)):0;return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy);}
function boxDistance(a,w,d){const x=Math.abs(a[0])-w,y=Math.abs(a[1])-d;return Math.hypot(Math.max(0,x),Math.max(0,y))+Math.min(0,Math.max(x,y));}
function footprintDistance(point,f){const q=local(point,f);return f.type==='box'?boxDistance(q,f.width/2,f.depth/2):Math.hypot(...q)-f.diameter/2;}
function footprintSegmentDistance(a,b,f){
 a=local(a,f);b=local(b,f);
 if(f.type==='cylinder')return Math.max(0,pointSegmentDistance(0,0,a,b)-f.diameter/2);
 const w=f.width/2,d=f.depth/2;let lo=0,hi=1;
 for(let i=0;i<2;i++){const half=i?d:w,delta=b[i]-a[i];if(Math.abs(delta)<1e-20){if(Math.abs(a[i])>half){lo=2;break;}}else{const l=(-half-a[i])/delta,h=(half-a[i])/delta;lo=Math.max(lo,Math.min(l,h));hi=Math.min(hi,Math.max(l,h));}}
 if(lo<=hi)return 0;
 let distance=Math.min(Math.max(0,boxDistance(a,w,d)),Math.max(0,boxDistance(b,w,d)));
 for(const x of [-w,w])for(const y of [-d,d])distance=Math.min(distance,pointSegmentDistance(x,y,a,b));
 return distance;
}
export function createFixtureObstacles(input,p){
 const fixtures=validateFixtures(input),{query,kernel}=prepareFixtureQuery(p,fixtures,guard),prepared=kernel?null:fixtures.map(f=>({...f,c:Math.cos(f.rotation*Math.PI/180),s:Math.sin(f.rotation*Math.PI/180)}));
 const requiredSafeZ=Math.max(p.safe,...fixtures.map(f=>f.z+f.height+f.clearance+.01));
 function radiusFor(f,z,extra=0){
  const high=f.z+f.height+f.clearance+guard+extra,low=f.z-f.clearance-guard-extra;let radius=-Infinity;
  for(const c of query.components){
   if(z+c.low>high||requiredSafeZ+c.high<low)continue;
   radius=Math.max(radius,componentRadiusBetween(c,low-requiredSafeZ,high-z));
  }
  return radius;
 }
 function clearanceAt(x,y,z){
  if(![x,y,z].every(Number.isFinite))throw Error('Posição inválida na proteção dos fixadores.');
  if(kernel)return kernel.clearanceAt(x,y,z,requiredSafeZ,guard);
  let distance=Infinity;for(const f of prepared){const radius=radiusFor(f,z);if(radius===-Infinity)continue;distance=Math.min(distance,footprintDistance([x,y],f)-radius-f.clearance-guard);}return distance;
 }
 function segmentClear(a,b,extra=0,{vertical=true,kind='cut'}={}){
  if(![...a,...b,extra].every(Number.isFinite)||a.length!==3||b.length!==3||extra<0)throw Error('Movimento inválido na proteção dos fixadores.');
  if(!vertical)return query.segmentClear(a,b,extra,kind);
  if(kernel)return kernel.vertical(a,b,requiredSafeZ,guard,extra);
  // Taking the lower tip over the whole segment is conservative for tapered
  // profiles and never misses a thin fixture between two sampled points.
  for(const f of prepared){const radius=radiusFor(f,Math.min(a[2],b[2]),extra);if(radius===-Infinity)continue;if(footprintSegmentDistance(a,b,f)<=radius+f.clearance+guard+extra)return false;}return true;
 }
 return {fixtures,requiredSafeZ,clearanceAt,segmentClear,missingComponents:query.missing,checkedComponents:query.components.map(c=>c.name)};
}
