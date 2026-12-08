import {analyzeFixtureCollisions} from './fixtures.js';
import {simulationMotionSegments} from './simulation.js';
self.onmessage=({data})=>{
 try{self.postMessage({report:analyzeFixtureCollisions(data.result,data.fixtures,{segments:simulationMotionSegments(data.result)})});}
 catch(error){self.postMessage({error:error.message});}
};
