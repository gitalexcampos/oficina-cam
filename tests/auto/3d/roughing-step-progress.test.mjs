import assert from 'node:assert/strict';
import {Worker,isMainThread} from 'node:worker_threads';
import {generate} from '../../../src/cam/engine.js';
import {detectCavity} from '../../../src/cam/3d/cavity.js';
import {checkRoughingSteps} from '../../../src/cam/adaptive/adaptive-order.js';

// Two through openings separated by a solid bridge.
function plate(){
 const triangles=[],quad=(a,b,c,d)=>triangles.push([...a,...b,...c],[...a,...c,...d]);
 for(const [x,y,w,d] of [[0,0,14,1],[0,6,14,1],[0,1,1,5],[6,1,2,5],[12,1,2,5]]){
  const top=[[x,y,0],[x+w,y,0],[x+w,y+d,0],[x,y+d,0]];
  quad(...top);quad(...top.map(([u,v])=>[u,v,-1]).reverse());
 }
 for(const [x,y,w,d] of [[0,0,14,7],[1,1,5,5],[8,1,4,5]]){
  const ring=[[x,y],[x+w,y],[x+w,y+d],[x,y+d]];
  if(x)ring.reverse();
  for(let i=0;i<4;i++){
   const a=ring[i],b=ring[(i+1)%4];
   quad([...a,0],[...a,-1],[...b,-1],[...b,0]);
  }
 }
 return {size:[14,7,1],triangles};
}

if(isMainThread){
 // A synchronous non-advancing loop cannot be interrupted by its own timer.
 const worker=new Worker(new URL(import.meta.url),{resourceLimits:{maxOldGenerationSizeMb:128}});
 const timer=setTimeout(()=>worker.terminate(),10000);
 try{
  await new Promise((resolve,reject)=>{
   worker.once('error',reject);
   worker.once('exit',code=>code?reject(Error('Roughing worker did not finish cleanly.')):resolve());
  });
 }finally{clearTimeout(timer);}
}

{
 const model=plate(),areaCavities=[3,10].map(x=>detectCavity(model,{x,y:3}));
 const base={tool:'flat',diameter:1.2,flute:5,step:.55,resolution:.3,feed:800,plunge:150,rpm:12000,safe:5,depth:1,allowance:0,marginX:0,marginY:0,bottomMargin:0,top:0,direction:'x',areaMode:'cavity',areaCavities,meshMode:'adaptive',meshTolerance:.1,contourOrder:'cavity',limitBottomRef:'model-bottom'};
 const two={...base,operation:'contours2d',contourMultiLayer:true};
 const three={...base,operation:'adaptive3d',adaptiveLoad:.55,adaptiveFineStep:0,adaptiveHelixDiameter:.6,adaptiveRampAngle:3};
 // The entire cutting plane lies above the model, so the rectangular
 // stock branch increments the offset instead of building decreasing rings.
 const open={...three,areaMode:'stock',areaCavities:[],top:1,limitBottomOffset:1.2};
 const error=/aumente o espaçamento/;
 if(isMainThread){
  checkRoughingSteps(1500000);
  assert.throws(()=>checkRoughingSteps(1500001),error);
  assert.throws(()=>checkRoughingSteps(2,false),error);
 }
 for(const [p,key,minZ] of [[two,'step',-1],[three,'adaptiveLoad',-.998],[open,'adaptiveLoad',.202]]){
  // A stalled floating-point update and a representable but oversized batch.
  if(!isMainThread){
   for(const step of [1e-18,1e-8])assert.throws(()=>generate(model,{...p,[key]:step}),error);
   continue;
  }
  const fine=generate(model,{...p,[key]:.009});
  assert.equal(fine.p[key],.009);
  assert.ok((fine.contours?.passes??fine.adaptive3d.loops)>100);
  assert.ok(Math.abs(Math.min(...fine.paths.flat().map(point=>point[2]))-minZ)<1e-8);
 }
}
