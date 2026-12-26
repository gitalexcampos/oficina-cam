import {isUndercutTool} from '../tools/cutter.js';
import {readPathPreview} from './path-preview.js';

// These are the inputs to simulationMotionSegments and motionDisplayParts.
// Never clone the model, project, stock maps, fixtures or simulation. Leave
// compound results and operations requiring additional proofs on the existing
// synchronous path. The calculation worker already has the full result.
function motionInput(result){
 const {p,paths,origin,modelSize,limits,motionPost,pathContinuations,pathEntryHeights,pathRetractHeights,
  pathDirectLinks,pathSmoothLinks,pathArcs,pathRampEnds,pathMicroLifts,pathFeeds,pathSegmentFeeds}=result;
 if(!p||!origin||isUndercutTool(p)||result.operations||result.jointProgram||result.jointStage||result.formProgram||result.formStage||
    result.formLateral||result.dovetailTrace||result.leadSignature!==undefined||p.leads?.enabled||p.tool==='form')return null;
 const parameters=Object.fromEntries(Object.entries(p).filter(([,v])=>v==null||typeof v!=='object'));
 const input={p:parameters,paths,origin,modelSize,limits,motionPost,pathContinuations,pathEntryHeights,pathRetractHeights,
  pathDirectLinks,pathSmoothLinks,pathArcs,pathRampEnds,pathMicroLifts,pathFeeds,pathSegmentFeeds};
 if(pathSmoothLinks?.some(Boolean)&&result.area){
  const {h,nx,ny,mask}=result.area;
  input.area={h,nx,ny,mask};
 }
 if(result.profile2d?.targetCircles)input.profile2d={targetCircles:result.profile2d.targetCircles};
 if(result.drilling)input.drilling={dwellSeconds:result.drilling.dwellSeconds};
 return input;
}

// At most one ordinary XYZ view is interested. Camera changes don't invalidate
// part coordinates. Recheck the live owner even if there's been no redraw.
export function createPathPreparation({view,cache,createWorker,redraw}){
 let generation=0,pending=null;
 const failed=new WeakSet();
 function clear(){
  const job=pending;pending=null;
  if(job?.worker){clearTimeout(job.timer);job.worker.terminate();}
 }
 function current(job,target){
  const active=view();
  return active&&active.owner===job.ticket.owner&&active.revision===job.ticket.revision&&
   (target?active.target===target:active.draft);
 }
 function sync(){
  if(pending&&!current(pending,pending.target))clear();
 }
 function begin(active,target){
  const ticket={owner:active.owner,revision:active.revision,generation:++generation};
  clear();pending={ticket,target};return pending;
 }
 function calculation(){
  const active=view();
  if(active?.draft)return begin(active,null).ticket;
 }
 function accept(ticket,target,preview){
  if(!pending||pending.ticket!==ticket)return;
  const job=pending;clear();
  if(!current(job,target))return;
  const display=readPathPreview(preview,ticket);
  if(display)cache.set(target,{...display,source:job.worker?'demand':'calculation'});
  else failed.add(target);
  if(job.worker)redraw();
 }
 function preparing(target){
  sync();
  if(pending?.target===target)return true;
  if(failed.has(target)||cache.has(target))return false;
  const active=view();
  if(active?.target!==target)return false;
  const input=motionInput(target);
  if(!input)return false;
  const job=begin(active,target);
  try{
   const worker=job.worker=createWorker();
   worker.onmessage=({data})=>accept(job.ticket,target,data?.preview);
   worker.onerror=worker.onmessageerror=()=>accept(job.ticket,target,null);
   job.timer=setTimeout(()=>accept(job.ticket,target,null),120000);
   // No transfer list here. Every input still belongs to the application.
   worker.postMessage({task:'path-preview',input,preview:job.ticket});
   return true;
  }catch{
   clear();failed.add(target);return false;
  }
 }
 return {calculation,accept,preparing,sync,clear};
}
