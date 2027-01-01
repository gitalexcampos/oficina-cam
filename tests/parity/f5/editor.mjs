// @ts-check
// Drive the existing Program state machine with freshly resolved worker inputs.
// The requested geometry, settings, and user choices remain separate.
import {generate} from '../../../src/cam/engine.js';
import {createCalculationJobs} from '../../../src/application/calculation-jobs.js';
import {PlungeChoices} from '../../../src/application/plunge-review.js';
import assert from 'node:assert/strict';

export function flat(){
 const p={operation:'drill',tool:'flat',drillCycle:'peck',areaMode:'stock',diameter:4,flute:10,reach:16,
  shankDiameter:4,flutes:2,drillRetract:2,feed:100,plunge:100,top:0,safe:4,rpm:3000,resolution:.2,drillPeck:1.5,
  limitBottomRef:'custom',limitBottomOffset:-4,drillHoles:[{kind:'manual',xy:[10,10]}]};
 return {model:{size:[50,40,12],triangles:[]},p};
}

function observe(request,id,number,calculated){
 const jobs=createCalculationJobs();
 const expired=jobs.beginWorker();
 expired.stop();
 const job=jobs.beginWorker();
 assert.throws(()=>expired.result(1,calculated),err=>err?.code==='REQUEST_EXPIRED');
 job.result(1,calculated);
 const {paths,origin,limits}=calculated;
 return {id:id??1,number,operation:request.p.operation,paths,limits,origin,stale:expired.current(),eligible:false};
}

export async function cases(){
 const rows=[];
 let serial=0;
 for(const group of ['setup','holes','planar','pockets','surface']){
  const source=await(await import('./'+group+'.mjs')).cases();
  for(const {id,input:request,expected:result} of source){
   if(request.probe||!result?.paths?.length)continue;
   const {model,p}=request;
   // Legacy rough has no new command. Reopening forces adaptive resolution,
   // which is outside the isolated raster batch.
   if(p.operation==='rough')continue;
   const saved=p.operation==='photo';
   const number=serial++%999+1;
   const input={probe:'editor',request,number,...(saved?{id:71}:{})};
   const output=saved?generate(model,{...p,meshMode:'adaptive',pathControl:'continuous'}):result;
   rows.push({id:'editor-new-'+id,input,expected:observe(request,input.id,number,output)});
   if(!['face','drill','bore','tap','thread','screwSeat'].includes(p.operation))continue;
   const operation=300+serial;
   const {model:_,p:__,...context}=request;
   const changed={...p,meshMode:'adaptive',pathControl:'continuous'};
   const next=generate(structuredClone(model),changed,undefined,context.job??context.jobContext??context);
   const edit={probe:'editor',request,id:operation,number};
   rows.push({id:'editor-edit-'+id,input:edit,expected:observe(request,operation,number,next)});
  }
 }
 const request=flat();
 const choices=new PlungeChoices();
 for(const selected of [undefined,3]){
  for(const job of [{},{flatDrillAuthorized:true}]){
   let error;
   try{choices.authorize(request.p,3,selected);}
   catch(e){
    assert(e instanceof Error);
    error=e.message;
   }
   assert(error);
   const input={probe:'editor',id:selected,number:3,request:{...request,job}};
   rows.push({id:'editor-untrusted-'+rows.length,input,error});
  }
 }
 return rows;
}
