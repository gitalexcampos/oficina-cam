import {importedGeometry,inspectGeometry} from '../application/input-geometry.js';

// Disposable worker. It receives only the frozen job inputs, no file handles,
// local approvals, session objects, or editor transactions.
self.onmessage=({data:{task,input}})=>{
 try{
  const result=task==='import'?importedGeometry(input):inspectGeometry(input);
  self.postMessage({result});
 }catch(error){self.postMessage({code:error.code??'INVALID_GEOMETRY',field:error.field??'model'});}
};
