// The portable embeds the same runtime and weights in this worker.
if (!self.ort) importScripts('vendor/depth-small/ort.wasm.min.js');

self.onmessage = async ({data: {width, height, rgba}}) => {
 let session, wasmURL, input, prediction;
 try {
  const root = 'vendor/depth-small/';
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.simd = true;
  const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  let model = root + 'model.onnx';
  let wasmPath;
  if (self.depthEmbedded) {
   wasmURL = URL.createObjectURL(new Blob([bytes(self.depthEmbedded.wasm)], {type:'application/wasm'}));
   wasmPath = wasmURL;
   model = bytes(self.depthEmbedded.model);
   self.depthEmbedded = null;
  } else wasmPath = new URL(root + 'ort-wasm-simd.wasm', self.location.href).href;
  ort.env.wasm.wasmPaths = {'ort-wasm-simd.wasm':wasmPath};
  session = await ort.InferenceSession.create(model, {executionProviders:['wasm']});
  const count = width*height, rgb = new Float32Array(3*count);
  const mean = [.485,.456,.406], std = [.229,.224,.225];
  for (let c=0;c<3;c++) for (let i=0;i<count;i++) {
   const opacity=rgba[i*4+3]/255;
   rgb[c*count+i]=((rgba[i*4+c]/255-mean[c])*opacity)/std[c];
  }
  input = new ort.Tensor('float32',rgb,[1,3,height,width]);
  prediction = (await session.run({[session.inputNames[0]]:input}))[session.outputNames[0]];
  const shape=prediction.dims, w=shape.at(-1), h=shape.at(-2);
  const values=Float32Array.from(prediction.data);
  if (values.length!==w*h || !values.every(Number.isFinite)) throw Error('Invalid depth output');
  const visible=[];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=Math.floor((y+.5)*height/h)*width+Math.floor((x+.5)*width/w);
   if(rgba[i*4+3]) visible.push(values[y*w+x]);
  }
  visible.sort((a,b)=>a-b);
  const low=visible[Math.floor((visible.length-1)*.005)],high=visible[Math.floor((visible.length-1)*.995)];
  if(!(high-low>1e-6)) throw Error('No depth range');
  for(let i=0;i<values.length;i++) values[i]=Math.max(0,Math.min(1,(values[i]-low)/(high-low)));
  self.postMessage({width:w,height:h,values},[values.buffer]);
 } catch (error) {
  console.error('Depth Anything V2 Small',error);
  self.postMessage({error:true});
 } finally {
  prediction?.dispose();input?.dispose();await session?.release();
  if(wasmURL) URL.revokeObjectURL(wasmURL);
 }
};
