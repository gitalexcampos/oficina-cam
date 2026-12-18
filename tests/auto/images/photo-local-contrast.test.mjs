import assert from 'node:assert/strict';
import {photoContrastSession,localInkRaster} from '../../../src/images/photo-local-contrast.js';

const raster={width:200,height:1,tones:new Uint8Array(200),alpha:new Uint8Array(200).fill(255)};
const input=new Float32Array(200).fill(6);
assert.equal(localInkRaster(raster,input,7,1).tones[0],135);
assert.equal(localInkRaster(raster,input,7,2).tones[0],93);
assert.equal(localInkRaster(raster,input,7,1).alpha,raster.alpha);
assert.throws(()=>localInkRaster(raster,input,NaN,1));
const jobs=[],workers=[];
const original=globalThis.Worker;
globalThis.Worker=class {
 constructor(){workers.push(this);}
 postMessage(job){jobs.push(job);}
 terminate(){this.closed=true;}
};
try{
 let refreshed=0;
 const session=photoContrastSession({getElementById:()=>null},()=>refreshed++);
 assert.equal(workers.length,0);assert.equal(session.get(raster,4,7.5,50),null);
 assert.equal(jobs[0].kernel,31);session.get(raster,4,6,50);session.get(raster,4,4,50);
 assert.equal(jobs.length,1);const worker=workers[0];
 worker.onmessage({data:{diff:input}});assert.equal(jobs.length,2);assert.equal(jobs[1].kernel,17);assert.equal(refreshed,0);
 worker.onmessage({data:{diff:input}});assert.equal(refreshed,1);assert.equal(session.get(raster,4,4,50),input);
 assert.throws(()=>session.get(raster,4,0,50));assert.throws(()=>session.get(raster,4,200,50));
 session.get(raster,2,4,50);session.close();worker.onmessage({data:{diff:input}});assert.equal(refreshed,1);
 assert.ok(worker.closed);assert.equal(session.get(raster,4,4,50),null);assert.equal(workers.length,2);
 workers[1].onerror({preventDefault(){}});assert.throws(()=>session.get(raster,4,4,50),/OpenCV/);
 session.close();
 console.log('PASS local contrast controls, physical window, lazy worker, latest request, close and failure handling.');
}finally{if(original===undefined)delete globalThis.Worker;else globalThis.Worker=original;}
