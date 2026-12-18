// Optional regression against a user-provided 384 x 269 luminance grid and
// the corresponding approved 160 x 112 mm line-only SVG. No study assets required by the app.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {preparePhotoInk} from '../../src/images/vector-preparation.js';
import {fitVectorContours} from '../../src/images/vector-fit.js';
import {dxfPaths} from '../../src/importers/dxf.js';

const tones=new Uint8Array(readFileSync(process.argv[2]));
const raster={width:384,height:269,tones,alpha:new Uint8Array(tones.length).fill(255)};
const {mask,spots,holes}=preparePhotoInk(raster,160,112);
const {drawing,rawCount,epsilon,binary,topology,fallback,restored}=fitVectorContours(mask,'compact',.105);
const loops=dxfPaths(drawing).map(p=>{
 assert.equal(p.kind,'closed');
 return p.chains[0].slice(0,-1).map(([x,y])=>[x+drawing.originMM[0],112-y-drawing.originMM[1]]);
});
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const length=loops.reduce((sum,l)=>sum+l.reduce((n,q,i)=>n+distance(q,l[(i+1)%l.length]),0),0);
const {components,holes:voids,edges}=topology;
console.log({spots,holes,rawCount,binary,epsilon,edges,components,voids,length,loops:loops.length,fallback,restored});
const svg=readFileSync(process.argv[3],'utf8');
const expected=[...svg.matchAll(/M([\d. L-]+)[Zz]/g)].map(m=>m[1].split('L').map(s=>s.trim().split(/\s+/).map(Number)));
assert.equal(expected.length,76);
for(const loop of expected)if(distance(loop[0],loop.at(-1))===0)loop.pop();
let maxError=0;
for(const points of loops){
 let best=Infinity,index=-1;
 expected.forEach((ref,k)=>{
  if(points.length!==ref.length)return;
  for(let start=0;start<ref.length;start++){
   if(distance(points[0],ref[start])>1e-5)continue;
   for(const step of [-1,1]){
    const error=points.reduce((max,p,i)=>Math.max(max,distance(p,ref[(start+ref.length+step*i)%ref.length])),0);
    if(error<best){best=error;index=k;}
   }
  }
 });
 assert.ok(best<=1e-5,'Unexpected outline at '+points[0]+' with '+points.length+' vertices');
 maxError=Math.max(maxError,best);expected.splice(index,1);
}
assert.equal(expected.length,0);
assert.deepEqual([spots,holes,rawCount,binary,edges,components,voids],[36,7,9200,false,2093,72,4]);
assert.ok(Math.abs(length-3103.410343)<1e-5);
console.log({maxError});
