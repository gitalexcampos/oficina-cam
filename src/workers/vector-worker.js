import {vectorProcessor} from '../images/vector-job.js';

const processVector=vectorProcessor();
self.onmessage=event=>{
 if(event.origin&&event.origin!==self.location?.origin)return;
 if(event.source!=null||event.isTrusted===false||self.document||!event.data||typeof event.data!=='object'||Array.isArray(event.data))return;
 const {data:{id,request}}=event;
 const start=performance.now();
 try{
  const result=processVector(request);
  self.postMessage({id,result,ms:performance.now()-start});
 }catch(error){self.postMessage({id,error:error.message});}
};
