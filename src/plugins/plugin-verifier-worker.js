import {verifyPackage} from './plugin-package.js';

// Host verifier only. Never import, evaluate, instantiate or compile package data.
self.onmessage=async({data})=>{
 try{self.postMessage({verified:await verifyPackage(data.raw,data.edition)});}
 catch(error){self.postMessage({failure:['signature','format','manifest','compatibility','file','limit'].includes(error.message)?error.message:'format'});}
};
