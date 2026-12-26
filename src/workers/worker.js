import {preparePathPreview} from '../ui/path-preview.js';
import {measureCamKernel} from '../cam/cam-kernel.js';
import {analyzeToolReach} from '../safety/tool-reach-analysis.js';
import {generate} from '../cam/engine.js';
import {simulationTimingSummary} from '../simulation/simulation.js';
import {detectCavity} from '../cam/3d/cavity.js';
import {validateFixtures} from '../safety/fixtures.js';
function sendWithPreview(result,ticket,reply){
 let preview;
 try{preview=preparePathPreview(result,ticket);}catch{/* Fall back to the normal display. */}
 if(!preview){self.postMessage(reply);return;}
 const {coordinates,categories,motions}=preview;
 try{self.postMessage({...reply,preview},[coordinates.buffer,categories.buffer,motions.buffer]);}
 catch{self.postMessage(reply);}
}
self.onmessage=({data})=>{try{
 if(data.task==='path-preview')return sendWithPreview(data.input,data.preview,{});
 const progress=value=>self.postMessage({progress:value});if(data.task==='analyze-reach')self.postMessage({reachAnalysis:analyzeToolReach(data.model,data.tool,data.options,progress)});else if(data.task==='select-cavity')self.postMessage({cavity:detectCavity(data.model,data.seed,progress)});else{
 const kernel=data.measureKernel?measureCamKernel():null;
 const retry=data.rotaryRetry;
 const fixtures=validateFixtures(retry?.fixtures??data.fixtures??[]);
 const result=generate(data.model,data.p,progress,{...data.context,fixtures,rotaryRetry:!!retry,rotaryRange:retry});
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
 }else if(data.preview&&!data.task&&!kernel&&!retry)sendWithPreview(result,data.preview,{result});
 else self.postMessage(kernel?{result,kernel}:{result});
}}catch(e){self.postMessage({error:data.rotaryRetry?.failure??e.message});}finally{if(data.measureKernel)measureCamKernel(false);}};
