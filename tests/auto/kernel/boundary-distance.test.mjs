import assert from 'node:assert/strict';
import test from 'node:test';
import {squaredBoundaryDistance} from '../../../src/cam/boundary-distance.js';

// Direct minimum over excluded cells. No scan order or interpolation assumptions.
function check(mask,nx,ny){
 const excluded=[];
 for(let i=0;i<mask.length;i++)if(!mask[i])excluded.push([i%nx,Math.floor(i/nx)]);
 const expected=Float64Array.from(mask,(_,i)=>{
  const x=i%nx,y=Math.floor(i/nx);
  let nearest=1e12;
  for(const [a,b] of excluded)nearest=Math.min(nearest,(x-a)**2+(y-b)**2);
  return nearest;
 });
 const before=mask.slice(),field=squaredBoundaryDistance(mask,nx,ny);
 assert.deepEqual(mask,before);
 assert.deepEqual(field,expected,`${nx} × ${ny}`);
}

test('squared distance matches a direct search for all 682 masks up to 3 × 3',()=>{
 let count=0;
 for(let nx=1;nx<=3;nx++)for(let ny=1;ny<=3;ny++){
  for(let bits=0;bits<2**(nx*ny);bits++){
   check(Uint8Array.from({length:nx*ny},(_,i)=>(bits>>i)&1),nx,ny);
   count++;
  }
 }
 assert.equal(count,682);
});

test('empty grids, full masks and equidistant ends of a single row or column',()=>{
 for(const [nx,ny] of [[0,0],[0,17],[19,0],[1,257],[257,1]]){
  const mask=new Uint8Array(nx*ny);
  check(mask,nx,ny);
  if(!mask.length)continue;
  check(mask.fill(1),nx,ny);
  mask[0]=mask[mask.length-1]=0;
  check(mask,nx,ny);
 }
});

test('squared distance matches a direct search on larger asymmetric random masks',()=>{
 let seed=177;
 for(const [nx,ny] of [[2,83],[79,3],[17,31],[43,19],[65,37]]){
  for(const density of [.05,.5,.97]){
   const mask=Uint8Array.from({length:nx*ny},()=>{
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    return seed/2**32<density?1:0;
   });
   check(mask,nx,ny);
  }
 }
});
