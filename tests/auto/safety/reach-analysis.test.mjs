import assert from 'node:assert/strict';
import {analyzeToolReach} from '../../../src/safety/tool-reach-analysis.js';
import {createSurfaceOracle} from '../../../src/cam/3d/surface-resolution.js';
import {demo} from '../../../src/cam/engine.js';
const rectangle=(x,y,w,h,z)=>[[x,y,z,x+w,y,z,x+w,y+h,z],[x,y,z,x+w,y+h,z,x,y+h,z]];
const wall=(x,y0,y1,z0,z1)=>[[x,y0,z0,x,y1,z0,x,y1,z1],[x,y0,z0,x,y1,z1,x,y0,z1]];
const flat={tool:'flat',diameter:2,flute:12,reach:20,shankDiameter:2,holderDiameter:10,holderLength:12};
const options={resolution:.5,maxSamples:20000};
const centre=t=>[0,1,2].map(k=>(t[k]+t[k+3]+t[k+6])/3);
const subset=(result,predicate)=>result.statuses.filter((_,i)=>predicate(centre(result.triangles[i]),result.sourceTriangleIndices[i]));
const count=rows=>Object.fromEntries(['reachable','unreachable','unknown'].map(s=>[s,rows.filter(x=>x===s).length]));
function checkGreen(result,model,tool){
 const oracle=createSurfaceOracle({...model,size:[...model.size.slice(0,2),1000]},{...tool,allowance:-.004,operation:'parallel'});let checked=0;
 for(let i=0;i<result.triangles.length;i++)if(result.statuses[i]==='reachable'){
  const t=result.triangles[i],c=centre(t),pose=result.poses[i];assert(pose&&pose.every(Number.isFinite));
  for(const p of [c,t.slice(0,3),t.slice(3,6),t.slice(6,9)]){const q=pose.map((x,k)=>x+p[k]-c[k]);assert(oracle.height(q[0],q[1])<=q[2]+1e-6,'every displayed green patch corner has a real cutter-clear contact pose');checked++;}
 }
 return checked;
}
const plane={size:[4,4,4],triangles:rectangle(0,0,4,4,-4)},original=JSON.stringify(plane);
for(const tool of [flat,{...flat,tool:'ball'},{...flat,tool:'tapered-ball',diameter:1,taperAngle:4.18,flute:15}]){
 const result=analyzeToolReach(plane,tool,options);assert(result.statuses.every(x=>x==='reachable'));assert(result.triangles.length>plane.triangles.length);checkGreen(result,plane,tool);
}
assert.equal(JSON.stringify(plane),original,'source geometry is immutable');

// This channel has a 3 mm opening. A flat tool can move its axis while still
// touching the floor, so all feasible axis positions must be ruled out for Ø6.
const channel={size:[9,4,4],triangles:[...rectangle(3,0,3,4,-4),...rectangle(0,0,3,4,0),...rectangle(6,0,3,4,0),...wall(3,0,4,-4,0),...wall(6,0,4,-4,0)]};
const small=analyzeToolReach(channel,flat,options),large=analyzeToolReach(channel,{...flat,diameter:6,shankDiameter:6},options);
const interior=(p,id)=>id<2&&p[0]>4.25&&p[0]<4.75&&p[1]>1&&p[1]<3;
assert(subset(small,interior).some(x=>x==='reachable'),'Ø2 reaches the middle of the 3 mm channel');
assert(subset(large,interior).every(x=>x==='unreachable'),'Ø6 blockage is proven over the entire disk of contacting axis positions');
assert(subset(large,interior).length>0);checkGreen(small,channel,flat);

// The tip alone fits, while the complete cone meets the higher walls. The
// same spherical tip without the cone reaches the middle of the deep channel.
const deep={size:[7,4,12],triangles:[...rectangle(2,0,3,4,-12),...rectangle(0,0,2,4,0),...rectangle(5,0,2,4,0),...wall(2,0,4,-12,0),...wall(5,0,4,-12,0)]},cone={...flat,tool:'tapered-ball',diameter:1,taperAngle:8,flute:20,reach:25,shankDiameter:4},ball={...cone,tool:'ball'};
const coneResult=analyzeToolReach(deep,cone,options),ballResult=analyzeToolReach(deep,ball,options),deepMiddle=(p,id)=>id<2&&p[0]>3.25&&p[0]<3.75&&p[1]>1&&p[1]<3;
assert(subset(ballResult,deepMiddle).some(x=>x==='reachable'));
assert(subset(coneResult,deepMiddle).every(x=>x==='unreachable'),'cone width, not just tip radius, blocks the deep channel');

// A sloped planar face contacts the ball laterally: the axis is NOT the XY of
// the analysed surface point. The shifted pose is independently rechecked.
const slope={size:[4,4,6],triangles:[[0,0,-6,4,0,-2,4,4,-2],[0,0,-6,4,4,-2,0,4,-6]]},spherical={...flat,tool:'ball'},sloped=analyzeToolReach(slope,spherical,options);
assert(sloped.statuses.every(x=>x==='reachable'));assert(sloped.poses.every((p,i)=>Math.abs(p[0]-centre(sloped.triangles[i])[0])>.6));checkGreen(sloped,slope,spherical);

// Missing dimensions are only harmless when their whole height range is above
// every source vertex; unknown geometry is never silently assigned a size.
const short={...flat,tool:'ball',diameter:1,flute:2,reach:8,shankDiameter:undefined,holderDiameter:undefined,holderLength:undefined},unknown=analyzeToolReach(deep,short,options);
assert(subset(unknown,deepMiddle).every(x=>x==='unknown'));assert(unknown.warnings.some(x=>/dimensões/.test(x)));
const irrelevant=analyzeToolReach(plane,{tool:'ball',diameter:1,flute:2},options);assert(irrelevant.statuses.every(x=>x==='reachable'),'unknown mounting dimensions above a completely open plane cannot collide');

const shankBlocked=analyzeToolReach(deep,{...short,reach:20,shankDiameter:6,holderDiameter:10,holderLength:12},options),holderBlocked=analyzeToolReach(deep,{...short,reach:4,shankDiameter:1,holderDiameter:8,holderLength:12},options);
assert(subset(shankBlocked,deepMiddle).every(x=>x==='unreachable'));
assert(subset(holderBlocked,deepMiddle).every(x=>x==='unreachable'));
assert(shankBlocked.patchReasons.some(x=>x==='shank'));assert(holderBlocked.patchReasons.some(x=>x==='holder'));
const missingHolder=analyzeToolReach(deep,{...short,reach:4,shankDiameter:1,holderDiameter:1,holderLength:undefined},options);
assert(subset(missingHolder,deepMiddle).every(x=>x==='unknown'),'unknown holder length is not silently omitted where it may meet the model');

const limited=analyzeToolReach(plane,flat,{resolution:.01,maxSamples:2});assert(limited.statuses.some(x=>x==='unknown'));assert(limited.warnings.some(x=>/orçamento/.test(x)));assert.equal(limited.stats.resolution,.01);assert(limited.stats.analyzedPatches<=2);
assert.throws(()=>analyzeToolReach(plane,flat,{resolution:0}),/Resolução/);
assert.throws(()=>analyzeToolReach(plane,flat,{maxSamples:0}),/Orçamento/);
const invalid=analyzeToolReach(plane,{...flat,diameter:null},options);assert(invalid.statuses.every(x=>x==='unknown'));
assert(analyzeToolReach(plane,null,options).statuses.every(x=>x==='unknown'));
const relief=demo(),reliefTool={...flat,tool:'ball',diameter:4,shankDiameter:4,reach:40},reliefMap=analyzeToolReach(relief,reliefTool,{resolution:2});
assert(reliefMap.stats.reachable>500,'analytic separating support must certify useful parts of a faceted curved relief, not mark the entire normal example unknown');
assert(reliefMap.stats.unknown>0,'unproven concave facet transitions remain unknown');checkGreen(reliefMap,relief,reliefTool);
console.log(JSON.stringify({channel2:count(subset(small,interior)),channel6:count(subset(large,interior)),deepBall:count(subset(ballResult,deepMiddle)),deepCone:count(subset(coneResult,deepMiddle)),sloped:sloped.stats,limited:limited.stats},null,2));
console.log('Reach analysis: certified contact patches, full contact loci, cone/shaft data and explicit budgets passed.');
