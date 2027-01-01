// @ts-check
// Project the reference STEP rims using the same live canvas dimensions.
// The harness sends pointer events only. It cannot give the editor a hole.
import assert from 'node:assert/strict';
import {resolveOrigin,resolveMachiningLimits,toWork} from '../../../src/cam/engine.js';
import {stepProfilesForModel} from '../../../src/importers/step-profiles.js';
import {viewportBounds} from '../../../src/ui/viewport-layers.js';
import {projectViewDirection} from '../../../src/ui/view-cube.js';
import {pickDrillingProfile} from '../../../src/cam/2d/drilling.js';
import {scenarios as samples} from './step-matching-panel.mjs';
import {scenarios as bores} from './step-holes-panel.mjs';

export function projected(model,p,point,view='top'){
 const [w,d,h]=model.size;
 const zero=resolveOrigin(model.size,p);
 const yaw=(view==='iso'?-.65:0)-Math.atan2(zero.axes[0][1],zero.axes[0][0]);
 const pitch=view==='iso'?.8:view==='side'?0:Math.PI/2;
 const raw=([x,y,z])=>projectViewDirection([x-w/2,y-d/2,z],yaw,pitch);
 const limits=resolveMachiningLimits(model.size,p);
 const points=viewportBounds({size:model.size,extent:Math.max(p.marginX,p.marginY),bottom:-h,upper:p.top,limits,zero,axes:o=>o.axes});
 const frame=points.map(raw);
 const [x,y]=raw(point);
 const [a,b]=[0,1].map(i=>Math.min(...frame.map(q=>q[i])));
 const [c,e]=[0,1].map(i=>Math.max(...frame.map(q=>q[i])));
 return [x-(a+c)/2,y-(b+e)/2,c-a,e-b];
}

function label(model,p,hole){
 const [x,y]=toWork([...hole.xy,0],resolveOrigin(model.size,p));
 return {field:'center-0',text:'1 · X '+x.toFixed(3)+' · Y '+y.toFixed(3)+' · Ø'+(2*hole.radius).toFixed(3)};
}

export async function scenarios(){
 const previous=(await bores())[0].request;
 return (await samples()).map(({request,locale,expected},i)=>{
  const {model,originalModel,projectSource}=request;
  const p={...request.p,drillHoles:[]};
  const profiles=stepProfilesForModel(projectSource,originalModel,model);
  const same=profiles.filter(r=>r.circle&&Math.hypot(...r.circle.center.map((x,j)=>x-expected[0].xy[j]))<1e-6);
  const hole=pickDrillingProfile(same.map(profile=>({kind:'step',profile,distance:0})));
  assert.deepEqual(hole,expected[0]);
  const rim=same.find(r=>r.z===hole.z);
  const position=[...rim.points[(7*i)%rim.points.length],rim.z];
  const click={canvas:projected(model,p,position)};
  const edited={...p,marginX:9};
  const next={canvas:projected(model,edited,position)};
  assert.notDeepEqual(click,next);
  const off={disabled:'remove-0'};
  const select={click:'pick-drill-holes'};
  const steps=[off,{field:'pilot',text:'true'},select,{click:'sideview'},click,
   {error:'Use a vista superior para selecionar círculos.'},off,{field:'pilot',text:'true'},{click:'topview'},
   {...click,wheelWhileHeld:12},off,{field:'pilot',text:'true'},{click:'fit'},
   {canvas:projected(model,p,[...hole.xy,0])},{error:'Clique na aresta de um círculo para selecionar o centro.'},off,
   click,label(model,p,hole),{field:'pilot',text:'false'},{invalidated:true},click,off,
   {key:'marginX',type:'9'},{field:'marginX',text:'9'},{click:'fit'},next,label(model,edited,hole),
   select,next,label(model,edited,hole),{invalidated:true}];
  const row={id:'step-canvas-'+locale,locale,request:{...request,p},steps,stepReview:true,expected:[hole]};
  // Press on the old through-hole, switch to P01 before releasing the pointer.
  const old=stepProfilesForModel(previous.projectSource,previous.originalModel,previous.model).find(r=>r.circle);
  const held=projected(previous.model,previous.p,[...old.points[0],old.z]);
  return i===0?{...row,reopen:{request:previous,held}}:row;
 });
}
