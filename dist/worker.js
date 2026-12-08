import {analyzeToolReach} from './tool-reach-analysis.js';
import {generate} from './engine.js';
import {detectCavity} from './cavity.js';
import {validateFixtures} from './fixtures.js';
self.onmessage=({data})=>{try{const progress=value=>self.postMessage({progress:value});if(data.task==='analyze-reach')self.postMessage({reachAnalysis:analyzeToolReach(data.model,data.tool,data.options,progress)});else if(data.task==='select-cavity')self.postMessage({cavity:detectCavity(data.model,data.seed,progress)});else{
 const fixtures=validateFixtures(data.fixtures??[]),result=generate(data.model,data.p,progress,{...data.context,fixtures});
 self.postMessage({result});
}}catch(e){self.postMessage({error:e.message});}};
