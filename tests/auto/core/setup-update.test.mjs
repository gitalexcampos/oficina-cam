import assert from 'node:assert/strict';
import {updateSetupParameters,rotateOperationRegions} from '../../../src/projects/setup-update.js';
import {rotateModel} from '../../../src/cam/engine.js';
import {demoFaces} from '../../../src/cam/2d/area.js';
import {detectCavity,createCavityGeometry} from '../../../src/cam/3d/cavity.js';

const setup={originAxis:'xy',marginX:2,marginY:4,top:3,bottomMargin:1,originRef:'stock',originPoint:8,originZ:'stock',originX:7,originY:9,originZValue:11};
const parameters={operation:'parallel',feed:1500,safe:15,depth:2,step:.1,tool:'tapered',limitTopRef:'model',limitTop:0,areaMode:'faces',areaFaces:[8,9],toolSnapshot:{diameter:1},...Object.fromEntries(Object.keys(setup).map(key=>[key,'old']))};
const snapshot=structuredClone(parameters),updated=updateSetupParameters(parameters,{...setup,feed:999,safe:999,areaFaces:[],operation:'face'});
for(const [key,value] of Object.entries(setup))assert.equal(updated[key],value,key+' is shared');
for(const key of ['operation','feed','safe','depth','step','tool','limitTopRef','limitTop','areaMode','areaFaces','toolSnapshot'])assert.deepEqual(updated[key],parameters[key],key+' remains operation-specific');
assert.deepEqual(parameters,snapshot);updated.areaFaces.push(1);updated.toolSnapshot.diameter=9;assert.deepEqual(parameters,snapshot,'output owns all nested data');
assert.equal(updateSetupParameters(parameters,{top:null}).top,null,'unfinished setup input invalidates the old value');
assert.equal(updateSetupParameters(parameters,{top:null}).marginX,'old','partial setup leaves absent fields unchanged');

const faceModel=demoFaces(),faceParams={operation:'parallel',areaMode:'faces',areaFaces:[8,9],areaCavities:[{stale:true}],feed:1500},z90=rotateModel(faceModel,[0,0,90]);
let mapped=rotateOperationRegions(faceModel,z90,faceParams);
assert.deepEqual(mapped.parameters.areaFaces,[8,9]);assert.deepEqual(mapped.parameters.areaCavities,[]);assert.equal(mapped.needsAreaReview,false);assert.equal(mapped.keptCount,2);assert.equal(mapped.lostCount,0);
mapped=rotateOperationRegions(faceModel,rotateModel(faceModel,[23,-37,61]),faceParams);assert.equal(mapped.keptCount,2);assert.equal(mapped.needsAreaReview,false,'tilted faces with XY area survive');
mapped=rotateOperationRegions(faceModel,rotateModel(faceModel,[90,0,0]),faceParams);assert.equal(mapped.keptCount,0);assert.equal(mapped.lostCount,2);assert.equal(mapped.needsAreaReview,true);assert.equal(mapped.parameters.areaMode,'faces','vertical faces require review without widening the area');
mapped=rotateOperationRegions(faceModel,z90,{...faceParams,areaFaces:[8,9,8,-1,99999]});assert.equal(mapped.keptCount,2);assert.equal(mapped.lostCount,2);assert.equal(mapped.needsAreaReview,true,'partial selection loss requires review');
const changed=structuredClone(z90);changed.triangles[0][0]+=.01;
mapped=rotateOperationRegions(faceModel,changed,faceParams);assert.equal(mapped.keptCount,0);assert.equal(mapped.needsAreaReview,true,'matching triangle counts do not prove unchanged mesh');
const reordered={...z90,triangles:z90.triangles.slice().reverse()};assert.equal(rotateOperationRegions(faceModel,reordered,faceParams).keptCount,0,'indices are retained only for verified corresponding mesh');
assert.deepEqual(faceParams.areaFaces,[8,9]);

// Watertight stepped stock: two closed pockets, each with one island. Split
// walls at all Z levels so the detector can follow exact shared mesh vertices.
function setupPockets(){
 const xs=[0,2,4,6,8,10,12,14,16,18,20],ys=[0,2,4,6,8,10],bottom=-10,triangles=[];
 const at=(x,y)=>x>2&&x<8&&y>2&&y<8?(x>4&&x<6&&y>4&&y<6?0:-6):x>12&&x<18&&y>2&&y<8?(x>14&&x<16&&y>4&&y<6?0:-5):0;
 const heights=ys.slice(1).map((_,j)=>xs.slice(1).map((_,i)=>at((xs[i]+xs[i+1])/2,(ys[j]+ys[j+1])/2))),levels=[bottom,-6,-5,0];
 const quad=(a,b,c,d)=>triangles.push([...a,...b,...c],[...a,...c,...d]);
 for(let j=0;j<ys.length-1;j++)for(let i=0;i<xs.length-1;i++){
  const z=heights[j][i],x0=xs[i],x1=xs[i+1],y0=ys[j],y1=ys[j+1];quad([x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]);quad([x0,y0,bottom],[x0,y1,bottom],[x1,y1,bottom],[x1,y0,bottom]);
  for(const [a,b,neighbor] of [[[x0,y0],[x1,y0],heights[j-1]?.[i]],[[x1,y0],[x1,y1],heights[j]?.[i+1]],[[x1,y1],[x0,y1],heights[j+1]?.[i]],[[x0,y1],[x0,y0],heights[j]?.[i-1]]]){
   const low=neighbor??bottom;if(z<=low)continue;const sections=levels.filter(level=>level>=low&&level<=z);for(let k=1;k<sections.length;k++)quad([...a,sections[k-1]],[...b,sections[k-1]],[...b,sections[k]],[...a,sections[k]]);
  }
 }
 return {size:[20,10,10],triangles};
}
const cavityModel=setupPockets(),left=detectCavity(cavityModel,{x:3,y:3}),right=detectCavity(cavityModel,{x:13,y:3}),cavityParams={operation:'adaptive3d',areaMode:'cavity',areaCavities:[left,right],areaFaces:[8],cavityHeightMode:'manual',cavityHeight:-2,feed:1000},cavitySnapshot=structuredClone(cavityParams);
assert.equal(left.loops.length,2);assert.equal(right.loops.length,2);
for(const angle of [0,90,37,180,-73]){
 const rotated=rotateModel(cavityModel,[0,0,angle]);mapped=rotateOperationRegions(cavityModel,rotated,cavityParams);
 assert.equal(mapped.keptCount,2,'both cavities survive Z'+angle);assert.equal(mapped.lostCount,0);assert.equal(mapped.needsAreaReview,false);assert.deepEqual(mapped.parameters.areaFaces,[]);assert.equal(mapped.parameters.feed,1000);assert.equal(mapped.parameters.cavityHeight,-2);
 const geometry=createCavityGeometry(rotated,mapped.parameters);
 for(const selection of mapped.parameters.areaCavities){assert.equal(selection.loops.length,2);assert(geometry.query(...selection.seed).distance>0);const island=selection.loops[1],center=island.reduce((p,q)=>[p[0]+q[0]/island.length,p[1]+q[1]/island.length],[0,0]);assert(geometry.query(...center).distance<0,'rotated island remains excluded');}
 const restored=rotateOperationRegions(rotated,cavityModel,mapped.parameters);assert.equal(restored.keptCount,2,'round-trip rotation keeps both openings');for(let i=0;i<2;i++)for(let axis=0;axis<2;axis++)assert(Math.abs(restored.parameters.areaCavities[i].seed[axis]-cavityParams.areaCavities[i].seed[axis])<1e-8);
}
const rotated37=rotateModel(cavityModel,[0,0,37]),params37=rotateOperationRegions(cavityModel,rotated37,cavityParams).parameters;
assert.equal(rotateOperationRegions(rotated37,rotateModel(cavityModel,[0,0,-42]),params37).keptCount,2,'relative rotations start in the previous normalized frame');
for(const angles of [[90,0,0],[0,25,0],[180,0,0]]){
 mapped=rotateOperationRegions(cavityModel,rotateModel(cavityModel,angles),cavityParams);assert.equal(mapped.keptCount,0);assert.equal(mapped.lostCount,2);assert.equal(mapped.needsAreaReview,true);assert.equal(mapped.parameters.areaMode,'cavity');assert.deepEqual(mapped.parameters.areaCavities,[]);assert.equal(mapped.parameters.cavityHeightMode,'auto');assert.equal(mapped.parameters.cavityHeight,0,'tilted section plane is not reused as a scalar Z');
}
mapped=rotateOperationRegions(cavityModel,rotateModel(cavityModel,[0,0,90]),{areaMode:'cavity',areaCavity:left});assert.equal(mapped.keptCount,1);assert.equal(mapped.parameters.areaCavity,undefined,'legacy selection becomes authoritative list');
const wrongChain=structuredClone(cavityParams);wrongChain.areaCavities[0].loops[1][0][0]+=.1;
mapped=rotateOperationRegions(cavityModel,rotateModel(cavityModel,[0,0,90]),wrongChain);assert.equal(mapped.keptCount,1);assert.equal(mapped.lostCount,1);assert.equal(mapped.needsAreaReview,true,'cavity re-detection rejects a stale island even with valid seed');
for(const areaMode of ['faces','cavity'])assert.equal(rotateOperationRegions(cavityModel,cavityModel,{areaMode,areaFaces:[],areaCavities:[]}).needsAreaReview,true,'empty active selection is never widened');
for(const areaMode of ['stock','silhouette']){mapped=rotateOperationRegions(cavityModel,rotateModel(cavityModel,[90,0,0]),{...cavityParams,areaMode,areaCavity:left});assert.equal(mapped.needsAreaReview,false);assert.deepEqual(mapped.parameters.areaFaces,[]);assert.deepEqual(mapped.parameters.areaCavities,[]);assert.equal(mapped.parameters.areaCavity,undefined);}
assert.deepEqual(cavityParams,cavitySnapshot,'all rotation/remapping paths leave the original selections untouched');
console.log('PASS: shared setup whitelist and null inputs; immutable operation parameters; verified face rotation; revalidated multi-cavity Z rotations with islands; unsupported tilt and stale-chain review.');
