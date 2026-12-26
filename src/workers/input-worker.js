import {importedGeometry,inspectGeometry} from '../application/input-geometry.js';
import {simulatePlate} from '../simulation/plate-report.js';

// Disposable worker. It receives only the frozen job inputs, no file handles,
// local approvals, session objects, or editor transactions.
self.onmessage=({data:{task,input}})=>{
 try{
  if(task==='simulate'){
   self.postMessage({result:simulatePlate(input)});
   return;
  }
  const result=task==='import'?importedGeometry(input):inspectGeometry(input);
  self.postMessage({result});
 }catch(error){self.postMessage({code:error.code??'INVALID_GEOMETRY',field:error.field??'model'});}
};
