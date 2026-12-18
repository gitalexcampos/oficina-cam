import assert from 'node:assert/strict';
import {generate} from '../../src/cam/engine.js';
import {createCavityGeometry} from '../../src/cam/3d/cavity.js';
const rect=(a,b,c,d)=>[[a,b],[c,b],[c,d],[a,d]],outer=rect(0,0,25,20),floor=-2.2,r=2;
const xy=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
export function fixture(island){
 const slab=([a,b,c,d],z)=>[[...a,z,...b,z,...c,z],[...a,z,...c,z,...d,z]];
 const islands=island?[rect(12,7,17,13)]:[];
 const model={size:[25,20,2.2],triangles:[[0,0,0,.04,0,0,0,.04,0],...slab(outer,floor),...islands.flatMap(loop=>slab(loop,0))]};
 const p={operation:'adaptive2d',tool:'flat',diameter:4,flute:12,reach:25,step:1,resolution:.15,meshMode:'adaptive',meshTolerance:.24,feed:1200,plunge:300,rpm:15000,safe:4,depth:1.3,allowance:.2,marginX:0,marginY:0,top:0,bottomMargin:0,adaptive2dRampAngle:4,direction:'x',originRef:'stock',originPoint:0,originZ:'stock-top',limitTopRef:'stock-top',limitBottomRef:'model-bottom',areaMode:'cavity',areaCavities:[{loops:[outer,...islands],planeZ:0,seed:[7,8],bounds:{min:[0,0],max:[25,20]}}]};
 return {model,p,islands};
}
export function sweptIndex(){
 const bins=new Map(),key=(x,y)=>Math.floor(x/3)+','+Math.floor(y/3);
 return {add(a,b){
  for(let x=Math.floor((Math.min(a[0],b[0])-2.24)/3);x<=Math.floor((Math.max(a[0],b[0])+2.24)/3);x++)
   for(let y=Math.floor((Math.min(a[1],b[1])-2.24)/3);y<=Math.floor((Math.max(a[1],b[1])+2.24)/3);y++){
    const k=x+','+y,list=bins.get(k)??[];list.push([a,b]);bins.set(k,list);
   }
 },has(x,y,extra=0){
  const list=bins.get(key(x,y))??[];
  for(let i=list.length-1;i>=0;i--){
   const [a,b]=list[i],dx=b[0]-a[0],dy=b[1]-a[1],px=x-a[0],py=y-a[1],q=dx*dx+dy*dy,t=q?Math.max(0,Math.min(1,(px*dx+py*dy)/q)):0;
   if((px-t*dx)**2+(py-t*dy)**2<=(r+extra)**2+1e-9)return true;
  }
  return false;
 }};
}
export function fixedWithSharedEntry(model,p,adaptive,islands,step=p.step){
 const fixed=generate(model,{...p,operation:'contours2d',contourMultiLayer:true,meshTolerance:.04,step});
 const geometry=createCavityGeometry(model,p),paths=[],pathEntryHeights=[],pathRampEnds=[],pathSegmentFeeds=[],connectors=[];
 let offset=0,entryIndex=0;
 for(const layer of fixed.contours.layers){
  while(!adaptive.pathRampEnds[entryIndex])entryIndex++;
  const end=adaptive.pathRampEnds[entryIndex],seed=adaptive.paths[entryIndex].slice(0,end+2),row=[...seed];
  const clear=(a,b)=>geometry.segmentClearance(a,b)>=2.203-1e-8,guide=islands.length?rect(9.75,4.75,19.25,15.25).map(p=>[...p,layer.z]):[];
  const connect=goal=>{
   function choose(from,remaining){
    if(clear(from,goal))return [goal];
    for(const next of remaining)if(clear(from,next)){
     const tail=choose(next,remaining.filter(p=>p!==next));if(tail)return [next,...tail];
    }
    return null;
   }
   const route=choose(row.at(-1),guide);assert.ok(route,'fixed comparison requires a safe feed connector');for(const point of route){links.add(row.length);row.push(point);}
  };
  const links=new Set();connectors.push(links);
  for(const loop of fixed.paths.slice(offset,offset+layer.paths)){connect(loop[0]);row.push(...loop.slice(1));}
  paths.push(row);pathEntryHeights.push(seed[0][2]);pathRampEnds.push(end);pathSegmentFeeds.push(adaptive.pathSegmentFeeds[entryIndex].slice(0,end+1));
  offset+=layer.paths;entryIndex++;
 }
 return {...adaptive,paths,pathEntryHeights,pathRampEnds,pathSegmentFeeds,fixedConnectors:connectors};
}
export {outer,xy};
