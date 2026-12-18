import {packAssembly} from '../assembly/assembly-packing.js';

self.onmessage=({data})=>{
 try{self.postMessage({result:packAssembly(data.layout,data.options,data.fixtures)});}
 catch(error){self.postMessage({error:error.message});}
};
