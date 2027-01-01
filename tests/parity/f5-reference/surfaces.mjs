// @ts-check
import assert from 'node:assert/strict';
import {createAdaptiveGeometry} from '../../../src/cam/adaptive/adaptive-geometry.js';
import {createSurfaceOracle} from '../../../src/cam/3d/surface-resolution.js';
import {generate} from '../../../src/cam/engine.js';
import {updateSetupParameters} from '../../../src/projects/setup-update.js';
import {cases as surface} from '../f5/surface.mjs';
import {measure} from './capture.mjs';

function requests(previous){
 const rows=surface();
 // setup-update.js, same first eligible editor entry as stock-edit.mjs.
 // The original operation number and all inputs are checked by the previous SHA-256.
 return previous.map(({id,sha256,error})=>{
  const rough=id.startsWith('surface-rough-');
  const source=rough?id:'surface-slot-one-adaptive-true';
  const request=rows.find(r=>r.id===source).input;
  const setup=id.endsWith('-2')
   ?{originRef:'custom',originX:.2512,originY:-.6472,originZ:'custom',originZValue:.1265}
   :{marginX:.127,marginY:.419};
  const input=rough?{probe:'editor',request,number:3,id:6}:{probe:'editor',request,number:362,setup};
  const p=rough?{...request.p,meshMode:'adaptive',pathControl:'continuous'}:updateSetupParameters(request.p,setup);
  return {id,input,sha256,error,rough,p};
 });
}

function replayRows(model,p,plan,calls,hash){
 const api=js=>measure(js,()=>createSurfaceOracle(model,p)).result;
 const wasm=api(false);
 const js=api(true);
 const counts={rows:0,contacts:0,witnesses:0,sweeps:0,intervals:0,facets:plan.mesh.geometry.rowFacetChecks};
 const trace=[];
 const start=calls.filter(c=>c.name==='parallel_start');
 assert.equal(start.length,1);
 const [n,kind,...tool]=start[0].input;
 assert.equal(n,6);
 assert.equal(kind,['flat','ball','tapered-ball'].indexOf(p.tool));
 for(const {name,input} of calls){
  if(name==='parallel_start')continue;
  if(name==='parallel_row'){
   const [x,y,u,v,cross,cardinal]=input;
   assert(cardinal);
   assert.deepEqual([x,y,u,v],x?[1,0,0,1]:[0,1,1,0]);
   const row=wasm.rowCertificates(!!x,cross);
   assert.deepEqual(row,js.rowCertificates(!!x,cross));
   counts.rows++;
   counts.intervals+=row.length;
   const intervals=row.map(({lo,hi,slope,intercept})=>[String(lo),String(hi),slope,intercept]);
   trace.push(['row',cross,intervals]);
   continue;
  }
  assert.equal(name,'parallel_query');
  const [x,y,z,u,v,w,mode]=input;
  if(mode===0){
   const hit=wasm.contact(x,y);
   assert.deepEqual(hit,js.contact(x,y));
   counts.contacts++;
   if(hit.witness)counts.witnesses++;
   trace.push(['contact',x,y,hit]);
  }else{
   assert.equal(mode,2);
   const a=[x,y,z];
   const b=[u,v,w];
   const lift=wasm.violation(a,b,true);
   assert.equal(lift,js.violation(a,b,true));
   counts.sweeps++;
   trace.push(['sweep',a,b,lift]);
  }
 }
 assert.equal(counts.contacts,plan.mesh.geometry.heightQueries);
 assert.equal(counts.sweeps,plan.mesh.geometry.sweepQueries);
 assert(counts.witnesses>0&&counts.rows>0);
 return {kind,tool,counts,trace:hash(trace)};
}

// Synthetic height probes only. Never feed changes to the original operation.
function floorProbe(model,p,level,native,pure){
 const t=model.triangles[p.areaFaces[0]];
 assert.deepEqual([t[2],t[5],t[8]],[-3,-3,-3]);
 const point=[0,1].map(i=>(t[i]+t[i+3]+t[i+6])/3);
 const probe=[-2e-9,-.5e-9,0,2e-9].map(delta=>{
  const a=native.level(level.z+delta);
  const b=pure.level(level.z+delta);
  assert(a.kernel&&!b.kernel);
  assert.equal(a.primitiveCount,b.primitiveCount);
  assert.equal(a.cutoff,b.cutoff);
  const hit=a.query(...point);
  assert.deepEqual(hit,b.query(...point));
  return {delta,cutoff:a.cutoff,active:a.primitiveCount,distance:hit.distance};
 });
 assert.equal(probe[2].cutoff,t[2]);
 assert.deepEqual(probe.map(item=>item.active),[38,34,34,34]);
 assert.equal(probe[0].distance,0);
 for(const item of probe.slice(1))assert.equal(item.distance,probe[2].distance);
 assert(probe[2].distance>0);
 return probe;
}

function replayLevels(model,p,plan,calls,hash){
 // createAdaptiveGeometry captures the implementation switch at construction.
 const api=js=>measure(js,()=>createAdaptiveGeometry(model,p)).result;
 const native=api(false);
 const pure=api(true);
 const levels=plan.adaptive3d.levels;
 assert.equal(levels.length,2);
 assert.equal(calls.filter(c=>c.name==='geometry_start').length,2);
 assert.deepEqual(plan.pathRampEnds,[160,0,128,0]);
 const rows=[];
 for(const {z} of levels){
  const a=native.level(z);
  const b=pure.level(z);
  assert.equal(a.cutoff,b.cutoff);
  assert.equal(a.primitiveCount,b.primitiveCount);
  assert(a.kernel&&!b.kernel);
  const trace=[];
  let points=0;
  let segments=0;
  for(const {name,cutoff,input} of calls){
   if(cutoff!==a.cutoff||name==='geometry_start')continue;
   const [x,y,u,v]=input;
   if(name==='geometry_point'){
    const hit=a.query(x,y);
    assert.deepEqual(hit,b.query(x,y));
    points++;
    trace.push(['point',x,y,hit]);
   }else{
    assert.equal(name,'geometry_segment');
    assert.equal(input[5],0);
    const first=[x,y];
    const last=[u,v];
    const gap=a.segmentClearance(first,last);
    assert.equal(gap,b.segmentClearance(first,last));
    segments++;
    trace.push(['segment',first,last,gap]);
   }
  }
  assert(points>0&&segments>0);
  rows.push({z,cutoff:a.cutoff,active:a.primitiveCount,points,segments,trace:hash(trace)});
 }
 const stats=plan.adaptive3d.mesh.geometry;
 assert.equal(rows[0].points+rows[1].points,stats.queries);
 assert.equal(rows[0].segments+rows[1].segments,stats.segmentQueries);
 assert.equal(calls.length,stats.queries+stats.segmentQueries+2);
 const floor=rows[1].cutoff===-3?floorProbe(model,p,levels[1],native,pure):undefined;
 return {top:plan.limits.top,bottom:plan.limits.bottom,levels:rows,...(floor?{floor}:{})};
}

export function surfaces(previous,hash,refusal){
 return requests(previous).map(({id,input,p,rough,sha256,error})=>{
  const model=input.request.model;
  const solve=()=>generate(structuredClone(model),structuredClone(p));
  const {calls,result}=measure(false,solve);
  const alt=measure(true,solve).result;
  const {paths,origin,limits}=result;
  const expected=rough?{paths,origin,limits}:{id:1,number:362,operation:p.operation,paths,limits,origin,stale:false,eligible:false};
  assert.equal(hash({id,input,expected}),sha256,id);
  for(const key of ['paths','origin','limits','pathRampEnds','pathEntryHeights'])assert.deepEqual(result[key],alt[key],id+' '+key);
  if(!rough){
   const a=result.adaptive3d.mesh.geometry;
   const b=alt.adaptive3d.mesh.geometry;
   for(const key of ['queries','segmentQueries','levelsBuilt','activePrimitives'])assert.equal(a[key],b[key],id+' '+key);
   assert.deepEqual(result.adaptive3d.levels,alt.adaptive3d.levels);
  }
  assert.equal(error,'UNSUPPORTED_OPERATION');
  refusal(input,error);
  const proof=rough?replayRows(model,p,result,calls,hash):replayLevels(model,p,result,calls,hash);
  return {id,paths:hash(paths),...proof};
 });
}
