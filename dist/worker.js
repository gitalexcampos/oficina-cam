import {analyzeToolReach} from './tool-reach-analysis.js';
import {generate} from './engine.js';
import {simulationTimingSummary} from './simulation.js';
import {detectCavity} from './cavity.js';
import {validateFixtures} from './fixtures.js';
self.onmessage=({data})=>{try{const progress=value=>self.postMessage({progress:value});if(data.task==='analyze-reach')self.postMessage({reachAnalysis:analyzeToolReach(data.model,data.tool,data.options,progress)});else if(data.task==='select-cavity')self.postMessage({cavity:detectCavity(data.model,data.seed,progress)});else{
 const fixtures=validateFixtures(data.fixtures??[]),result=generate(data.model,data.p,progress,{...data.context,fixtures});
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
 }else self.postMessage({result});
}}catch(e){self.postMessage({error:e.message});}};
