import {importedGeometry,inspectGeometry} from '../application/input-geometry.js';
import {simulatePlate} from '../simulation/plate-report.js';

async function releaseReport(input){
 const {verifyLocalPlate}=await import('./plate-output.js');
 return verifyLocalPlate(()=>input,(progress,completed)=>self.postMessage({progress,completed}));
}

// Disposable worker. It receives only the frozen job inputs, no file handles,
// local approvals, session objects, or editor transactions.
self.onmessage=async event=>{
 if(event.origin&&event.origin!==self.location?.origin)return;
 if(event.source!=null||event.isTrusted===false||self.document||!event.data||typeof event.data!=='object'||Array.isArray(event.data))return;
 const {data:{task,input}}=event;
 try{
  let result;
  switch(task){
   case 'release':
    result=await releaseReport(input);
    break;
   case 'simulate':
    result=simulatePlate(input);
    break;
   case 'import':
    result=importedGeometry(input);
    break;
   case 'analyze':
    result=inspectGeometry(input);
    break;
   default:
    throw Error('Invalid input task');
  }
  self.postMessage({result});
 }catch(error){self.postMessage({code:error.code??'INVALID_GEOMETRY',field:error.field??'model'});}
};
