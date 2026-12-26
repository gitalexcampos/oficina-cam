// Run from the repository root with CAM_BROWSER and playwright-core.
// The app module gets a local benchmark driver only in these two test pages.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {once} from 'node:events';
import {createRequire} from 'node:module';
import {createDevServer} from '../scripts/development/serve.mjs';
import {runtimeSource} from '../scripts/build/sources.mjs';
import {referenceCase,calculateReference} from '../tests/helpers/cam-reference.mjs';
import {modelRendererMesh} from '../src/ui/model-renderer.js';
import {toolpathDisplay} from '../src/ui/path-display.js';

const {chromium}=createRequire(import.meta.url)('playwright-core');
const pairs=Number(process.argv[2]??30),frames=Number(process.argv[3]??120);
assert(Number.isInteger(pairs)&&pairs>0&&Number.isInteger(frames)&&frames>0&&frames<=120);
const input=await referenceCase('3d'),motion=calculateReference(input),display=toolpathDisplay(motion);
const model={...input.model,triangles:input.model.triangles.map(row=>row.map(Math.fround))};
const center=[35.99999958276749,35.96500000357628,-3.2654099464416504],scale=5.814725976212868;
const cameras=Array.from({length:120},(_,i)=>{
 const a=.6+2*Math.PI*i/120,e=.65,ca=Math.cos(a),sa=Math.sin(a),ce=Math.cos(e),se=Math.sin(e);
 return {right:[ca,sa,0],up:[-sa*se,ca*se,ce],view:[sa*ce,-ca*ce,se],center,scale};
});
const hash=value=>createHash('sha256').update(value).digest('hex');
assert.equal(hash(modelRendererMesh(model).vertices),'34db8589427a497929bf33a4a5b71d9203f837593f92b7b2794e24c838b749f9');
assert.equal(hash(new Float32Array(display.segments.flatMap(s=>[...s.a,...s.b]))),'4362a93950e9d8a9432db093b59d632ab341275b779edc5c43fdd53d8a95fd2e');
assert.equal(hash(Uint8Array.from(display.segments,s=>['entry','travel','cut'].indexOf(s.kind))),'1b0d84087ce9ebf718ba75cb9d48184aad5bc0e737d97567037aa21fcb216262');
assert.equal(hash(JSON.stringify(cameras)),'6f084424e572f444176e8c484bb8c78e781749eeece08ddac08b6ae1d7e2c38b');

// This function is appended to a response in memory, so it can exercise
// the actual draw closure, including framing, stock, axes and legends.
function mountScene({mesh,job,views}){
 setModel(mesh,'B0');
 result=job;
 for(const key of ['marginX','marginY','top','bottomMargin','diameter'])$(key).value=String(job.p[key]);
 $('showpath').checked=true;$('showlimits').checked=false;
 const started=performance.now(),sample=toolpathDisplay(result),prepareMs=performance.now()-started;
 if(sample.segments.length!==40000)throw Error('sample');
 // Freeze the display sample at B0 precision without touching motion.
 pathDisplayCache.set(result,{...sample,segments:sample.segments.map(({a,b,kind})=>({a:a.map(Math.fround),b:b.map(Math.fround),kind}))});
 function frame(index){
  const {right,center,scale}=views[index];
  yaw=-Math.atan2(right[1],right[0]);pitch=.65;roll=0;
  zoom=1;panX=panY=0;
  draw({frameOnly:true});
  const [x,y]=projectViewDirection([center[0]-model.size[0]/2,center[1]-model.size[1]/2,center[2]],yaw,pitch,roll);
  zoom=scale/cameraFrame.scale;panX=(cameraFrame.midX-x)*scale;panY=(cameraFrame.midY-y)*scale;
  const t0=performance.now();
  draw();
  const t1=performance.now();
  for(const gl of window.benchContexts)gl.finish();
  ctx.getImageData(W/2,H/2,1,1);
  const t2=performance.now();
  if(pathRenderer&&canvas.dataset.pathRenderer!=='webgl')throw Error(JSON.stringify(pathRenderer.getStats()));
  if(!pathRenderer&&canvas.dataset.pathRenderer)throw Error('unexpected opt-in');
  const q=faceProjection(center);
  if(Math.hypot(q[0]-640,q[1]-360)>1e-6||Math.abs(scale-cameraFrame.scale)>1e-6)throw Error('camera');
  return {submit:t1-t0,waitRead:t2-t1,total:t2-t0};
 }
 window.benchRun=(n,warmup=10)=>{
  if(W!==1280||H!==720){W=canvas.width=1280;H=canvas.height=720;ctx.setTransform(1,0,0,1,0,0);}
  for(let i=0;i<warmup;i++)frame(i);
  return Array.from({length:n},(_,i)=>frame(Math.floor(i*120/n)));
 };
 const first=window.benchRun(1,0)[0];
 const contexts=window.benchContexts.map(gl=>{
  const debug=gl.getExtension('WEBGL_debug_renderer_info');
  return {samples:gl.getParameter(gl.SAMPLES),stencil:gl.getParameter(gl.STENCIL_BITS),
   renderer:gl.getParameter(debug?debug.UNMASKED_RENDERER_WEBGL:gl.RENDERER)};
 });
 return {first,prepareMs,contexts,mesh:modelRenderer.getStats(),paths:pathRenderer?.getStats()};
}
const server=createDevServer().listen(0,'127.0.0.1');
await once(server,'listening');
let browser;
try{
 browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
 const url='http://127.0.0.1:'+server.address().port+'/',pages={},setup={},runs=[];
 for(const name of ['canvas2d','webgl']){
  const page=pages[name]=await browser.newPage({viewport:{width:1600,height:960},deviceScaleFactor:1});
  await page.addInitScript(()=>{
   window.benchContexts=[];
   const get=HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext=function(type,options){
    const gl=get.apply(this,arguments);
    if(gl&&type.startsWith('webgl')&&options?.premultipliedAlpha===true&&!window.benchContexts.includes(gl))window.benchContexts.push(gl);
    return gl;
   };
  });
  await page.route('**/app.js',route=>route.fulfill({contentType:'text/javascript',body:runtimeSource('app.js')+'\nwindow.mountScene='+mountScene.toString()+';'}));
  await page.goto(url+(name==='webgl'?'?webglPaths=1':''));
  setup[name]=await page.evaluate(json=>window.mountScene(JSON.parse(json)),JSON.stringify({mesh:model,job:motion,views:cameras}));
  assert.equal(setup[name].mesh.triangles,1152);
  if(name==='webgl')assert.equal(setup[name].paths.gpuBytes,960032);
 }
 console.log(JSON.stringify({browser:browser.version(),pairs,frames,setup}));
 for(let i=0;i<pairs;i++){
  const row={};
  for(const name of i%2?['webgl','canvas2d']:['canvas2d','webgl']){
   row[name]=await pages[name].evaluate(n=>window.benchRun(n),frames);
  }
  runs.push(row);
  console.log(JSON.stringify({pair:i+1,...row}));
 }
 const quantile=(values,p)=>values.toSorted((a,b)=>a-b)[Math.ceil(values.length*p)-1];
 const median=values=>quantile(values,.5);
 const summary={};
 for(const name of ['canvas2d','webgl']){
  const all=runs.flatMap(row=>row[name]);
  summary[name]=Object.fromEntries(['submit','waitRead','total'].map(k=>{
   const values=all.map(frame=>frame[k]);
   return [k,{median:median(values),p95:quantile(values,.95)}];
  }));
 }
 const differences=runs.map(row=>median(row.webgl.map(f=>f.total))-median(row.canvas2d.map(f=>f.total)));
 let seed=25;
 const bootstrap=Array.from({length:5000},()=>median(differences.map(()=>{
  seed=(1664525*seed+1013904223)>>>0;
  return differences[Math.floor(seed/4294967296*pairs)];
 })));
 console.log(JSON.stringify({summary,pairedMedianDeltaMs:median(differences),bootstrap95Ms:[quantile(bootstrap,.025),quantile(bootstrap,.975)]}));
}finally{await browser?.close();server.close();}
