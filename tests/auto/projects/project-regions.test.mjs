import assert from 'node:assert/strict';
import {remapProjectRegions} from '../../../src/projects/project-regions.js';
import {detectCavity,createCavityGeometry} from '../../../src/cam/3d/cavity.js';
import {demoFaces} from '../../../src/cam/2d/area.js';

function pockets({changeRight=false,extraIsland=false,unrelated=false}={}){
 const xs=[0,2,4,6,8,10,12,14,16,18,20],ys=[0,2,4,6,8,10],bottom=unrelated?-11:-10,triangles=[];
 const at=(x,y)=>{
  if(x>2&&x<8&&y>2&&y<8)return x>4&&x<6&&y>4&&y<6?0:-6;
  if(x>12&&x<18&&y>2&&y<8)return (x>14&&x<16&&y>4&&y<6)||(extraIsland&&x>14&&x<16&&y>6)?0:changeRight&&x<14?0:-5;
  return 0;
 };
 const heights=ys.slice(1).map((_,j)=>xs.slice(1).map((_,i)=>at((xs[i]+xs[i+1])/2,(ys[j]+ys[j+1])/2))),levels=[...new Set([bottom,...heights.flat()])].sort((a,b)=>a-b);
 const quad=(a,b,c,d)=>triangles.push([...a,...b,...c],[...a,...c,...d]);
 for(let j=0;j<ys.length-1;j++)for(let i=0;i<xs.length-1;i++){
  const z=heights[j][i],x0=xs[i],x1=xs[i+1],y0=ys[j],y1=ys[j+1];quad([x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]);quad([x0,y0,bottom],[x0,y1,bottom],[x1,y1,bottom],[x1,y0,bottom]);
  for(const [a,b,neighbor] of [[[x0,y0],[x1,y0],heights[j-1]?.[i]],[[x1,y0],[x1,y1],heights[j]?.[i+1]],[[x1,y1],[x0,y1],heights[j+1]?.[i]],[[x0,y1],[x0,y0],heights[j]?.[i-1]]]){
   const low=neighbor??bottom;if(z<=low)continue;const sections=levels.filter(level=>level>=low&&level<=z);for(let k=1;k<sections.length;k++)quad([...a,sections[k-1]],[...b,sections[k-1]],[...b,sections[k]],[...a,sections[k]]);
  }
 }
 return {size:[20,10,-bottom],triangles};
}
const faceModel=demoFaces(),indices=[0,1,2,3,8,9],faceParameters={operation:'parallel',areaMode:'faces',areaFaces:indices,feed:900};
const reversed={size:faceModel.size.slice(),triangles:faceModel.triangles.slice().reverse().map(t=>[...t.slice(6,9),...t.slice(3,6),...t.slice(0,3)])};
let mapped=remapProjectRegions(faceModel,reversed,faceParameters);
assert.equal(mapped.needsAreaReview,false);assert.equal(mapped.keptCount,indices.length);assert.equal(mapped.lostCount,0);
assert.deepEqual(mapped.parameters.areaFaces,indices.map(i=>faceModel.triangles.length-1-i),'triangle order and winding do not change selection identity');
assert.deepEqual(faceParameters.areaFaces,indices,'input selection is immutable');
const partial={...reversed,triangles:reversed.triangles.filter((_,i)=>i!==faceModel.triangles.length-1-indices[0])};
mapped=remapProjectRegions(faceModel,partial,faceParameters);assert.equal(mapped.keptCount,indices.length-1);assert.equal(mapped.lostCount,1);assert.equal(mapped.needsAreaReview,true,'partial face loss requires review, never silently authorizes smaller machining area');
const noise={size:faceModel.size.slice(),triangles:faceModel.triangles.map(t=>t.map((v,i)=>v+(i%3===0?1e-7:0)))};
mapped=remapProjectRegions(faceModel,noise,faceParameters);assert.equal(mapped.keptCount,indices.length);assert.equal(mapped.needsAreaReview,false,'sub-micron STL coordinate noise is recognized');
const moved={...faceModel,triangles:faceModel.triangles.map(t=>t.map((v,i)=>v+(i%3===0?.1:0)))};
mapped=remapProjectRegions(faceModel,moved,faceParameters);assert.equal(mapped.keptCount,0);assert.equal(mapped.lostCount,indices.length);assert.equal(mapped.needsAreaReview,true,'no guessed translation after normalization changes');
const ambiguous={size:faceModel.size.slice(),triangles:[...noise.triangles,...noise.triangles.map(t=>t.map((v,i)=>v+(i%3===0?1e-7:0)))]};
mapped=remapProjectRegions(faceModel,ambiguous,faceParameters);assert.equal(mapped.keptCount,0);assert.equal(mapped.needsAreaReview,true,'multiple near triangle matches are not guessed');
const duplicates={size:faceModel.size,triangles:Array.from({length:1000},()=>faceModel.triangles[0].slice())};
mapped=remapProjectRegions(duplicates,structuredClone(duplicates),{areaMode:'faces',areaFaces:duplicates.triangles.map((_,i)=>i)});assert.equal(mapped.keptCount,1000);assert.equal(new Set(mapped.parameters.areaFaces).size,1000,'duplicate STL facets map once each without reusing destination indices');

// Curved selection uses the same stored facet identity as planar faces. Keep
// both disconnected patches, including vertical facets, without re-growing the
// region from its angle preference after an STL exporter changes the ordering.
const curveTriangles=[];
for(const offset of [0,10])for(let section=0;section<6;section++){
 const point=(angle,y)=>[offset+2+2*Math.cos(angle),y,-2+2*Math.sin(angle)];
 const angle=section*Math.PI/6,next=(section+1)*Math.PI/6,a=point(angle,0),b=point(next,0),c=point(next,4),d=point(angle,4);
 curveTriangles.push([...a,...b,...c],[...a,...c,...d]);
}
// One vertical facet is part of the explicit chosen set and must not disappear.
curveTriangles.push([4,0,-2,4,4,-2,4,4,-4]);
const curveModel={size:[14,4,4],triangles:curveTriangles},curveIndices=curveTriangles.map((_,i)=>i),curveParameters={operation:'parallel',areaMode:'faces',areaFaces:curveIndices,faceSelectionMode:'curved',faceAngle:35,meshTolerance:.02};
const curveReordered={size:curveModel.size.slice(),triangles:curveTriangles.slice().reverse().map(t=>[...t.slice(3,6),...t.slice(0,3),...t.slice(6,9)])};
mapped=remapProjectRegions(curveModel,curveReordered,curveParameters);
assert.equal(mapped.needsAreaReview,false);assert.equal(mapped.keptCount,curveIndices.length);assert.equal(mapped.parameters.faceSelectionMode,'curved');assert.equal(mapped.parameters.faceAngle,35);assert.equal(mapped.parameters.meshTolerance,.02);
assert.deepEqual(mapped.parameters.areaFaces,curveIndices.map(i=>curveTriangles.length-1-i),'both curved patches retain their geometric identity despite order/winding changes');
assert.deepEqual(curveParameters.areaFaces,curveIndices,'remap never mutates the saved curve selection');
const curveChanged={...curveReordered,triangles:curveReordered.triangles.slice(1)};
mapped=remapProjectRegions(curveModel,curveChanged,curveParameters);
assert.equal(mapped.needsAreaReview,true);assert.equal(mapped.lostCount,1);assert.equal(mapped.keptCount,curveIndices.length-1);assert.equal(mapped.parameters.faceAngle,35,'partial loss retains picker preference while requiring explicit area review');
mapped=remapProjectRegions(curveModel,curveReordered,{...curveParameters,areaMode:'stock'});
assert.deepEqual(mapped.parameters.areaFaces,[]);assert.equal(mapped.parameters.faceSelectionMode,'curved');assert.equal(mapped.parameters.faceAngle,35,'inactive stale facet indices clear without losing the next-pick preference');

const model=pockets(),left=detectCavity(model,{x:3,y:3}),right=detectCavity(model,{x:13,y:3}),p={operation:'adaptive3d',areaMode:'cavity',areaCavities:[left,right],areaFaces:[],feed:1000};
assert.equal(left.loops.length,2);assert.equal(right.loops.length,2);
mapped=remapProjectRegions(model,{...model,triangles:model.triangles.slice().reverse()},p);assert.equal(mapped.keptCount,2);assert.equal(mapped.lostCount,0);assert.equal(mapped.needsAreaReview,false);
const geometry=createCavityGeometry(model,mapped.parameters);assert(geometry.query(3,3).distance>0);assert(geometry.query(13,3).distance>0);assert(geometry.query(5,5).distance<0);assert(geometry.query(15,5).distance<0,'both original islands remain excluded');
const otherChange=pockets({unrelated:true});mapped=remapProjectRegions(model,otherChange,p);assert.equal(mapped.keptCount,2);assert.equal(mapped.needsAreaReview,false,'unrelated model changes preserve both openings');
const changed=pockets({changeRight:true});mapped=remapProjectRegions(model,changed,p);assert.equal(mapped.keptCount,1);assert.equal(mapped.lostCount,1);assert.equal(mapped.needsAreaReview,true);assert.deepEqual(mapped.parameters.areaCavities[0].seed,left.seed,'unchanged cavity subset retained for explicit review');
const newIsland=pockets({extraIsland:true});mapped=remapProjectRegions(model,newIsland,p);assert.equal(mapped.keptCount,1);assert.equal(mapped.lostCount,1);assert.equal(mapped.needsAreaReview,true,'an altered island cannot be silently dropped from the bound');

// Equivalent chains may have a different cyclic start, winding and collinear
// split count after an exporter reordered or retriangulated the STL surfaces.
const segmented=structuredClone(left);segmented.loops=segmented.loops.map(loop=>{const points=loop.flatMap((a,i)=>{const b=loop[(i+1)%loop.length];return [a,[(a[0]+b[0])/2,(a[1]+b[1])/2]];}).reverse();return points.slice(3).concat(points.slice(0,3));});
// Restore outer-first: reverse() above reverses each point chain, not loop order.
mapped=remapProjectRegions(model,model,{...p,areaCavities:[segmented]});assert.equal(mapped.keptCount,1);assert.equal(mapped.needsAreaReview,false);
mapped=remapProjectRegions(model,model,{areaMode:'cavity',areaCavity:left});assert.equal(mapped.keptCount,1);assert.equal(mapped.parameters.areaCavity,undefined,'legacy single selection upgrades to authoritative list');
for(const mode of ['faces','cavity'])assert.equal(remapProjectRegions(model,model,{areaMode:mode,areaFaces:[],areaCavities:[]}).needsAreaReview,true,'empty geometric selections cannot silently authorize full-stock cutting');
mapped=remapProjectRegions(model,changed,{...p,areaMode:'stock',areaFaces:[1],areaCavity:left});assert.equal(mapped.needsAreaReview,false);assert.equal(mapped.parameters.areaFaces.length,0);assert.equal(mapped.parameters.areaCavities.length,0);assert.equal(mapped.parameters.areaCavity,undefined);assert.equal(mapped.parameters.feed,1000);
console.log('PASS: geometric face remapping across STL order/winding/noise, ambiguous and lost-face review, unchanged and unrelated-change cavities with islands, altered cavity review, equivalent segmented chains and inactive-selection clearing.');
