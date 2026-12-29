import {packAssembly} from '../assembly/assembly-packing.js';

self.onmessage=event=>{
 if(event.origin&&event.origin!==self.location?.origin)return;
 if(event.source!=null||event.isTrusted===false||self.document||!event.data||typeof event.data!=='object'||Array.isArray(event.data))return;
 const {data}=event;
 try{self.postMessage({result:packAssembly(data.layout,data.options,data.fixtures)});}
 catch(error){self.postMessage({error:error.message});}
};
