// @ts-check
// app.js setupChanged, captureSharedSetup and the generation preflight.
// The first answer belongs to the setup before the edit.
import {cases as operations} from './editor.mjs';
import {updateSetupParameters} from '../../../src/projects/setup-update.js';
import {generate} from '../../../src/cam/engine.js';
import {Z_CONTOUR_PRECLEAR_MESSAGE} from '../../../src/cam/3d/z-contour.js';
import assert from 'node:assert/strict';

export async function observations(){
 const rows=[];
 const seen=new Set();
 for(const {input,expected} of await operations()){
  if(!expected||seen.has(expected.operation))continue;
  const {request,id,number}=input;
  const {p,model,...context}=request;
  if(p.rotaryAngle!=null||p.assemblyIds||p.cylinderTrace||p.rotaryFinish)continue;
  seen.add(expected.operation);
  const initial=id?{...p,pathControl:'continuous',meshMode:'adaptive'}:p;
  const patches=[
   {originRef:'model',originPoint:4,originAxis:'x+'},
   {originRef:'stock',originPoint:8,originAxis:'y-'},
   {originRef:'custom',originX:.2512,originY:-.6472,originZ:'custom',originZValue:.1265},
   {originZ:'model-bottom',originAxis:'x-'},
   {originZ:'stock-top',originAxis:'y+'},
   {marginX:.127,marginY:.419},
   {top:(p.top??0)+.1123},
   {bottomMargin:(p.bottomMargin??0)+.031}
  ];
  for(const [i,setup] of patches.entries()){
   const key='stock-edit-'+p.operation+'-'+i;
   const parameters=updateSetupParameters(initial,setup);
   const entry={id:key,input:{...input,setup}};
   assert.equal(parameters.operation,p.operation);
   if(['scallop','zContour'].includes(p.operation)){
    assert.equal(parameters.zPrecleared,i<5);
    if(!parameters.zPrecleared){
     rows.push({...entry,error:Z_CONTOUR_PRECLEAR_MESSAGE});
     continue;
    }
   }
   try{
    const job=context.job??context.jobContext??context;
    const {paths,limits,origin}=generate(structuredClone(model),parameters,undefined,job);
    for(const path of paths)assert(path.every(pt=>pt.every(Number.isFinite)),key);
    rows.push({...entry,expected:{id:id??1,number,operation:p.operation,paths,limits,origin,stale:false,eligible:false}});
   }catch(error){
    if(!(error instanceof Error)||error instanceof assert.AssertionError)throw error;
    rows.push({...entry,error:error.message});
   }
  }
 }
 assert.equal(seen.size,17);
 assert.equal(rows.length,136);
 return rows;
}

// These two requests switch from an open slot to a closed helical entry.
// The separate check must reproduce and report both gaps on both hosts.
export const missing=['stock-edit-adaptive3d-2','stock-edit-adaptive3d-5'];
export async function cases(){
 return (await observations()).filter(row=>!missing.includes(row.id));
}
