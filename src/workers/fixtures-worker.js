import {analyzeFixtureCollisions} from '../safety/fixtures.js';
import {simulationMotionSegments} from '../simulation/simulation.js';
self.onmessage=event=>{
 if(event.origin&&event.origin!==self.location?.origin)return;
 if(event.source!=null||event.isTrusted===false||self.document||!event.data||typeof event.data!=='object'||Array.isArray(event.data))return;
 const {data}=event;
 try{self.postMessage({report:analyzeFixtureCollisions(data.result,data.fixtures,{segments:simulationMotionSegments(data.result)})});}
 catch(error){self.postMessage({error:error.message});}
};
