// @ts-check
// Camera-only reference. Keep inputs independent of the recorded responses.
// Standard XYZ viewport from app.js, with the bounds of spacemouse-camera.test.mjs.
import assert from 'node:assert/strict';
import {createSpaceMouseCamera} from '../../../src/ui/spacemouse-camera.js';
import {projectViewDirection} from '../../../src/ui/view-cube.js';

const anchor=[50,12,-6];
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);
const keys=['yaw','pitch','roll','zoom','panX','panY'];
const pole=Math.PI/2;
function near(a,b,tolerance=1e-7){
 assert.equal(a.length,b.length);
 a.forEach((v,i)=>assert(Math.abs(v-b[i])<=tolerance,i+' '+v+' vs '+b[i]));
}

function basis(yaw,pitch,roll){
 const axes=[[1,0,0],[0,1,0],[0,0,1]].map(v=>projectViewDirection(v,yaw,pitch,roll));
 return [axes.map(v=>v[0]),axes.map(v=>-v[1]),axes.map(v=>v[2])];
}
const matrix=([right,up,back],position)=>[...right,0,...up,0,...back,0,...position,1];

function boundsFor([w,d,z]){
 const bounds=[];
 for(const x of [-13,w+13]){
  for(const y of [-7,d+7]){
   for(const h of [-z-4,4])bounds.push([x,y,h]);
  }
 }
 return [...bounds,[-13,-7,4],[-13,-7,28],[11,-7,4],[-13,17,4]];
}

export function scenario(id,exercise,{size=[123,57,31],viewport=[1100,730],view=[-.65,.8,.23,2.5,93,-47],click=undefined}={}){
 const bounds=boundsFor(size);
 const [w,d,z]=size;
 const [width,height]=viewport;
 const center=[w/2,d/2,0];
 const events=[];
 const expected=[];
 const state=Object.fromEntries(keys.map((key,i)=>[key,view[i]]));
 const direction=p=>projectViewDirection(sub(p,center),state.yaw,state.pitch,state.roll);
 function frame(){
  const projected=bounds.map(direction);
  const xs=projected.map(p=>p[0]);
  const ys=projected.map(p=>p[1]);
  const minX=Math.min(...xs);
  const maxX=Math.max(...xs);
  const minY=Math.min(...ys);
  const maxY=Math.max(...ys);
  const scale=Math.min((width-80)/(maxX-minX||1),(height-65)/(maxY-minY||1))*state.zoom;
  return {width,height,center,midX:(minX+maxX)/2,midY:(minY+maxY)/2,scale};
 }
 let current=frame();
 let changes=0;
 let draws=0;
 const camera=createSpaceMouseCamera({
  getFrame:()=>current,
  getView:()=>({...state}),
  setView:next=>Object.assign(state,next),
  getModelExtents:()=>[0,0,-z,w,d,0],
  redraw(){
   current=frame();
   draws++;
  },
  onChange:()=>changes++
 });
 function send(op,data=[],accept=true){
  // Normalize -0 before both targets consume JSON, including the pole tests.
  assert(data.every(Number.isFinite),id);
  const values=data.map(n=>n===0?0:n);
  events.push({op,values});
  let accepted=true;
  if(op==='matrix')accepted=camera.setViewMatrix(values);
  else if(op==='extents')accepted=camera.setViewExtents(values);
  else if(op==='pivot')camera.setPivotPosition(values);
  else if(op==='reset')camera.reset();
  else if(op==='fit')camera.fit();
  else if(op==='button'){
   assert(click);
   click(values[0],state);
   current=frame();
   changes++;
  }
  else assert.equal(op,'read');
  assert.equal(accepted,accept,id+' '+op);
  const [x,y]=direction(anchor);
  const pixel=[width/2+state.panX+(x-current.midX)*current.scale,height/2+state.panY+(y-current.midY)*current.scale];
  const result={
   accepted,changes,draws,view:keys.map(k=>state[k]),matrix:camera.getViewMatrix(),
   extents:camera.getViewExtents(),pivot:camera.getPivotPosition(),pixel
  };
  assert.deepEqual(result.pivot,camera.getViewTarget());
  for(const field of [result.view,result.matrix,result.extents,result.pivot,pixel])assert(field.every(Number.isFinite),id);
  expected.push(result);
  return result;
 }
 exercise(send);
 return {id,input:{size,viewport,bounds,view,events},expected};
}

function orbit(send,angles){
 const before=send('read');
 const m=before.matrix;
 const delta=sub(m.slice(12,15),anchor);
 const [x,y,z]=[0,4,8].map(i=>dot(m.slice(i,i+3),delta));
 const axes=basis(...angles);
 const position=anchor.map((v,i)=>v+axes[0][i]*x+axes[1][i]*y+axes[2][i]*z);
 const after=send('matrix',matrix(axes,position));
 near(after.pixel,before.pixel);
 near(after.extents,before.extents);
}

function zoom(send){
 const before=send('read');
 const half=before.extents.map((v,i)=>i%3===2?v:v/2);
 const next=send('extents',half);
 near(next.matrix,before.matrix);
 near(next.extents,half);
 const moved=send('extents',next.extents.map((v,i)=>v+[3,-2,0][i%3]));
 const m=next.matrix;
 near(moved.matrix.slice(12,15),m.slice(12,15).map((v,i)=>v+m[i]*3-m[i+4]*2));
 near(moved.extents,next.extents);
 const tiny=moved.extents.map((v,i)=>i%3===2?v:v/1e6);
 assert.equal(send('extents',tiny).view[3],20);
 assert.equal(send('extents',[-1e7,-1e7,-100,1e7,1e7,100]).view[3],.25);
}

function pivot(send){
 const before=send('read');
 const point=[8,9,-10];
 send('pivot',point);
 for(const bad of [[1,2],[1,2,3,4],[0,1,1e9+1]])assert.deepEqual(send('pivot',bad).pivot,point);
 const moved=send('matrix',before.matrix.map((v,i)=>i===14?v+123:v));
 const reset=send('reset');
 assert.deepEqual(reset.pivot,before.pivot);
 assert.deepEqual(reset.view,moved.view);
 assert.equal(reset.changes,moved.changes);
 send('pivot',[-5,2,4]);
 const fit=send('fit');
 assert.deepEqual(fit.pivot,before.pivot);
 assert.deepEqual(fit.view,[...moved.view.slice(0,3),1,0,0]);
}

function refusals(send){
 const before=send('read');
 const m=before.matrix;
 for(const bad of [
  [],m.slice(0,15),[...m,0],Array(16).fill(0),m.with(12,1e9+1),m.with(0,m[0]*2),m.with(15,0),
  m.map((v,i)=>i<3?-v:v),m.with(3,6e-6).with(7,5e-6)
 ])send('matrix',bad,false);
 for(const bad of [
  [],[0,0,0,1,1],[0,0,0,1,1,1,2],[0,0,0,0,1,1],[0,0,0,1,0,1],[0,0,0,1,1,0],
  [-1e9-1,-1,0,1,1,2],[1,1,1,0,0,0]
 ])send('extents',bad,false);
 assert.deepEqual(send('read'),before);
 send('matrix',m);
}

function thresholds(send){
 const m=matrix([[1,0,0],[0,1,0],[0,0,1]],[25,-12,7]);
 send('matrix',m.with(3,1e-5));
 send('matrix',m.with(3,1.0001e-5),false);
 send('matrix',m.with(4,.001));
 send('matrix',m.with(4,.0006).with(8,.0005),false);
 send('matrix',m.with(0,1.00049));
 send('matrix',m.with(0,1.00051),false);
 send('matrix',m.with(0,.9996).with(5,.9996).with(10,.9996),false);
 send('pivot',[-1e9,0,1e9]);
 send('reset');
}

export function scenarios(){
 const rows=[];
 const pitches=[-Math.PI,-2.4,-pole-1e-6,-pole,-pole+1e-9,-1.1,0,.8,pole-1e-9,pole,pole+1e-6,2.4,Math.PI];
 for(const yaw of [-3,-.65,0,2.2]){
  for(const pitch of pitches){
   for(const roll of [-2.9,0,.3,2.8]){
    const target=matrix(basis(yaw,pitch,roll),[225,-63,180]);
    rows.push(scenario('orientation-'+rows.length,send=>{
     const next=send('matrix',target);
     near(next.matrix,target,2e-7);
    }));
   }
  }
 }
 assert.equal(rows.length,208);
 for(const [i,angles] of [[1.2,-.9,.8],[-2,pole,.4],[.5,-pole,-2],[2,2.5,1.4]].entries()){
  rows.push(scenario('orbit-'+i,send=>orbit(send,angles),{view:[-.65,.8,.23,2.5,173,-87]}));
 }
 const setups=[
  {},
  {size:[450,190,43],viewport:[1180,820]},
  {size:[81.25,120,4.5],viewport:[860,570]},
  {size:[300,210,18],viewport:[768,1024]},
  {size:[74.25,35.5,17],viewport:[1024,768]},
  {size:[12.5,8.75,.25],viewport:[734.625,548.25]}
 ];
 for(const [i,settings] of setups.entries()){
  rows.push(scenario('roundtrip-'+i,send=>{
   const original=send('read');
   const next=send('matrix',original.matrix);
   near(next.matrix,original.matrix);
   near(next.view,original.view);
   near(next.pixel,original.pixel);
  },settings));
  rows.push(scenario('zoom-'+i,zoom,settings));
  rows.push(scenario('pivot-'+i,pivot,settings));
 }
 rows.push(scenario('refusals',refusals));
 rows.push(scenario('thresholds',thresholds));
 assert.equal(new Set(rows.map(row=>row.id)).size,rows.length);
 return rows;
}
