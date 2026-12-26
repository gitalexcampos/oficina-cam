// A native thread supplies the browser message port to a trusted, frozen
// distribution worker. No guest JS is imported by Node.
import {parentPort,workerData} from 'node:worker_threads';
globalThis.self=globalThis;
globalThis.DedicatedWorkerGlobalScope=Object;
self.postMessage=(value,transfer)=>parentPort.postMessage(value,transfer);
await import(workerData);
parentPort.once('message',data=>self.onmessage({data}));
