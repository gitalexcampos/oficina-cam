import {vectorProcessor} from '../images/vector-job.js';

const processVector=vectorProcessor();
self.onmessage=({data:{id,request}})=>{
 const start=performance.now();
 try{
  const result=processVector(request);
  self.postMessage({id,result,ms:performance.now()-start});
 }catch(error){self.postMessage({id,error:error.message});}
};
