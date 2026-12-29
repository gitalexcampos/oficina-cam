import {verifyPackage} from './plugin-package.js';

// Host verifier only. Never import, evaluate, instantiate or compile package data.
self.onmessage=async event=>{
 if(event.origin&&event.origin!==self.location?.origin)return;
 if(event.source!=null||event.isTrusted===false||self.document||!event.data||typeof event.data!=='object'||Array.isArray(event.data))return;
 const {data}=event;
 try{self.postMessage({verified:await verifyPackage(data.raw,data.edition)});}
 catch(error){self.postMessage({failure:['signature','format','manifest','compatibility','file','limit'].includes(error.message)?error.message:'format'});}
};
