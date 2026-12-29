import {createSurfaceOrderCache} from '../cam/3d/parallel-kernel.js';
import {playbackService} from '../simulation/stock-frames.js';
import {machineProfileKey} from '../machines/machine-profile.js';
import {preparePathPreview} from '../ui/path-preview.js';
import {measureCamKernel} from '../cam/cam-kernel.js';
import {analyzeToolReach} from '../safety/tool-reach-analysis.js';
import {generate} from '../cam/engine.js';
import {simulationTimingSummary} from '../simulation/simulation.js';
import {detectCavity} from '../cam/3d/cavity.js';
import {validateFixtures} from '../safety/fixtures.js';
function estimateForTree(result,machine,post){
 if(!machine||!post||post.startsWith('custom-')||result.operations)return;
 try{
  const {duration,start,end,timingModel}=simulationTimingSummary({...result,motionPost:post},machine);
  return {duration,start,end,timingModel,post,safe:result.p.safe,profile:machineProfileKey(machine)};
 }catch{return;}
}
function sendWithPreview(result,ticket,reply){
 let preview;
 try{preview=preparePathPreview(result,ticket);}catch{/* Fall back to the normal display. */}
 if(!preview){self.postMessage(reply);return;}
 const {coordinates,categories,motions}=preview;
 if(reply.timing)reply.timing.sent=performance.timeOrigin+performance.now();
 try{self.postMessage({...reply,preview},[coordinates.buffer,categories.buffer,motions.buffer]);}
 catch{self.postMessage(reply);}
}
// Coalesce synchronous bursts at the source. A timer cannot run during
// generate(), so forward a heartbeat on the next update after 50 ms and
// always flush the latest update before the result or error.
function calculationProgress(workerGeneration){
 const stamp=workerGeneration===undefined?{}:{workerGeneration};
 const timing=workerGeneration===undefined?null:{received:performance.timeOrigin+performance.now()};
 let last=-Infinity,pending,progressCalls=0,progressSent=0;
 function flush(){
  if(!pending)return;
  self.postMessage({...stamp,progress:pending});
  pending=null;progressSent++;
 }
 function report(value){
  pending=value;progressCalls++;
  const now=performance.now();
  if(now-last>=50||value.fraction===1){flush();last=now;}
 }
 function finish(){
  flush();
  if(timing)stamp.timing={...timing,finished:performance.timeOrigin+performance.now(),progressCalls,progressSent};
  return stamp;
 }
 return {report,finish};
}
let surfaceOrders;
let stockFrame;
self.onmessage=event=>{
 if(event.origin&&event.origin!==self.location?.origin)return;
 if(event.source!=null||event.isTrusted===false||self.document||!event.data||typeof event.data!=='object'||Array.isArray(event.data))return;
 const {data}=event;
 const updates=data.task?null:calculationProgress(data.workerGeneration);
 const key=data.geometryKey;
 const cacheable=!data.task&&!data.rotaryRetry&&Number.isSafeInteger(data.workerGeneration)&&
  data.p?.operation==='parallel'&&typeof key==='string'&&key.length>0&&key.length<=8192;
 if(!cacheable)surfaceOrders?.clear();
 try{
 if(data.task!=null&&!['stock-frame','path-preview','analyze-reach','select-cavity','photo-preview'].includes(data.task))
  throw Error('Operação inválida.');
 if(data.task==='stock-frame'){
  stockFrame??=playbackService((message,buffers)=>self.postMessage(message,buffers));
  return stockFrame(data);
 }
 if(data.task==='path-preview')return sendWithPreview(data.input,data.preview,{});
 const progress=updates?.report??(value=>self.postMessage({progress:value}));
 if(data.task==='analyze-reach')self.postMessage({reachAnalysis:analyzeToolReach(data.model,data.tool,data.options,progress)});else if(data.task==='select-cavity')self.postMessage({cavity:detectCavity(data.model,data.seed,progress)});else{
 const kernel=data.measureKernel?measureCamKernel():null;
 const retry=data.rotaryRetry;
 const fixtures=validateFixtures(retry?.fixtures??data.fixtures??[]);
 let sorted=false;
 const sort=cacheable?(extents,order)=>{
  (surfaceOrders??=createSurfaceOrderCache()).sort(key,extents,order);
  sorted=true;
 }:undefined;
 const result=generate(data.model,data.p,progress,{...data.context,fixtures,rotaryRetry:!!retry,rotaryRange:retry},sort);
 if(cacheable&&!sorted)surfaceOrders?.clear();
 const stamp=updates?.finish();
 if(stamp?.timing&&surfaceOrders)stamp.timing.geometry=surfaceOrders.stats();
 if(retry){
  // Temporary indexed obstacles are not XYZ fixtures in the project.
  // The independent rotary verifier checks the actual solids again.
  result.rotaryExclusion={bands:retry.bands};
  delete result.fixtureFingerprint;delete result.fixtureReport;delete result.fixtureAvoidance;
 }
 if(data.task==='photo-preview'){
  const duration=simulationTimingSummary(result,data.context.machine).duration;
  const plan={...result.photoInfo,paths:result.paths};
  let short=0,shallow=0;
  for(const row of plan.paths){
   let previous;
   for(const point of row){
    point[2]-=result.p.top;
    if(previous){
     if(Math.hypot(point[0]-previous[0],point[1]-previous[1],point[2]-previous[2])<.1)short++;
     if(result.p.photo.finish&&-Math.min(previous[2],point[2])<=result.p.photo.finish.zError)shallow++;
    }
    previous=point;
   }
  }
  self.postMessage({plan,duration,short,shallow});
 }else if(data.preview&&!data.task&&!kernel&&!retry){
  const estimate=estimateForTree(result,data.context?.machine,data.estimatePost);
  sendWithPreview(result,data.preview,{result,...stamp,...(estimate?{estimate}:{})});
 }
 else self.postMessage(kernel?{result,kernel,...stamp}:{result,...stamp});
}}catch(e){
 surfaceOrders?.clear();
 const inspection=!data.rotaryRetry&&!data.task&&e.inspection;
 if(inspection&&e.chamferIds)inspection.chamferIds=e.chamferIds;
 const message={error:data.rotaryRetry?.failure??e.message,...updates?.finish()};
 if(inspection)self.postMessage({...message,inspection},inspection.blocks.map(block=>block.buffer));
 else self.postMessage(message);
}finally{if(data.measureKernel)measureCamKernel(false);}};
