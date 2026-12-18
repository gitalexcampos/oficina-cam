import fs from 'node:fs';
import {exportBinarySTL} from '../../src/importers/stl-export.js';
import {parseSTL} from '../../src/cam/engine.js';
import {detectCavity} from '../../src/cam/3d/cavity.js';
import {fixture} from './adaptive-2d-benchmark-fixtures.mjs';
import {defaultMachineProfile} from '../../src/machines/machine-profile.js';

// A watertight stepped solid, round-tripped through the actual STL importer.
function pocketSTL(width,height,islands){
 const stops=(size,axis)=>[...new Set([-3,0,size,size+3,...islands.flatMap(box=>[box[axis],box[axis+2]])])].sort((a,b)=>a-b);
 const xs=stops(width,0),ys=stops(height,1);
 const triangles=[];
 const quad=(a,b,c,d)=>triangles.push([...a,...b,...c],[...a,...c,...d]);
 function level(i,j){
  if(i<0||j<0||i>=xs.length-1||j>=ys.length-1)return -4;
  const x=(xs[i]+xs[i+1])/2,y=(ys[j]+ys[j+1])/2;
  const inside=x>0&&x<width&&y>0&&y<height;
  return inside&&!islands.some(([x0,y0,x1,y1])=>x>x0&&x<x1&&y>y0&&y<y1)?-2.2:0;
 }
 const sides=[[0,-1],[1,0],[0,1],[-1,0]];
 for(let i=0;i<xs.length-1;i++)for(let j=0;j<ys.length-1;j++){
  const z=level(i,j),corners=[[xs[i],ys[j]],[xs[i+1],ys[j]],[xs[i+1],ys[j+1]],[xs[i],ys[j+1]]];
  quad(...corners.map(v=>[...v,z]));
  quad(...corners.slice().reverse().map(v=>[...v,-4]));
  sides.forEach(([di,dj],edge)=>{
   const other=level(i+di,j+dj),a=corners[edge],b=corners[(edge+1)%4];
   if(other<z)quad([...a,other],[...b,other],[...b,z],[...a,z]);
  });
 }
 return parseSTL(exportBinarySTL({triangles}));
}

// Optional third benchmark: node tests/auto/adaptive/adaptive-2d-links.test.mjs "<path to the reference STL>"
// Only the selected cavity seed, operating parameters and NC digests are distributed.
export function studyCase(name,stlFile){
 const p={...fixture(false).p,limitBottomRef:'custom',limitBottomOffset:-2.2,pathControl:'exact'};
 let model,seed;
 if(name==='stl'){
  model=parseSTL(Uint8Array.from(fs.readFileSync(stlFile)).buffer);
  seed=[162,98];
  Object.assign(p,{flute:42,reach:50,step:1.6,depth:10,feed:1000,plunge:333,rpm:13000,
   limitTopRef:'model-top',limitTopOffset:-20,limitBottomRef:'model-top',limitBottomOffset:-40});
 }else if(name==='channel'){
  model=pocketSTL(40,9,[]);seed=[8,7.5];
 }else if(name==='two'){
  model=pocketSTL(36,24,[[10,9,14,15],[23,9,27,15]]);seed=[8,15];
 }else throw Error('Unknown link fixture');
 p.areaCavities=[detectCavity(model,{x:seed[0],y:seed[1]})];
 return {model,p,m:defaultMachineProfile()};
}
