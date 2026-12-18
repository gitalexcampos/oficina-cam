import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import {spawnSync} from 'node:child_process';
import {generate,gcode} from '../../../src/cam/engine.js';
import {motionPlan} from '../../../src/simulation/simulation.js';
import {analyzeToolReach} from '../../../src/safety/tool-reach-analysis.js';
import {fixture} from '../../helpers/adaptive-2d-benchmark-fixtures.mjs';

const root=path.resolve(import.meta.dirname,'../../..'),directory=fs.mkdtempSync(path.join(os.tmpdir(),'oficina-rest-worker-'));
const build=spawnSync(process.execPath,['scripts/build/portable.mjs',directory],{cwd:root,encoding:'utf8'});assert.equal(build.status,0,build.stderr);
const html=fs.readFileSync(path.join(directory,'Oficina-CAM.html'),'utf8'),script=html.match(/<script>([\s\S]*)<\/script>/)?.[1];assert.ok(script);new vm.Script(script);
const literal=script.match(/const workerURL=URL.createObjectURL\(new Blob\(\[("(?:[^"\\]|\\.)*")\]/)?.[1];assert.ok(literal);
let decoded=0;
let returned=null,error=null,reachMap=null;const context=vm.createContext({performance,structuredClone,atob(text){decoded++;return atob(text);},self:{postMessage(data){if(data.result)returned=structuredClone(data.result);if(data.reachAnalysis)reachMap=structuredClone(data.reachAnalysis);if(data.error)error=data.error;}}});
vm.runInContext(JSON.parse(literal),context);
assert.equal(decoded,0,'worker startup should not decode Rust for unrelated operations');
{
 const {model,p}=fixture(false);
 const task={model,p:{...p,diameter:8,step:3.6,meshTolerance:.3,depth:3,
  adaptive2dStrategy:'engagement',adaptive2dMotion:'hybrid',adaptive2dHelixDiameter:5.6}};
 context.self.onmessage({data:structuredClone(task)});
 assert.equal(error,null);
 assert.ok(returned?.adaptive2d.cuts>0);
 assert.equal(decoded,1,'adaptive roughing must load the local Wasm module offline');
 const [a,b]=vm.runInContext('[roughingKernel(),roughingKernel()]',context);
 assert.equal(a.kernel_version(),1);
 assert.notEqual(a.memory,b.memory,'stock must be isolated across calculations');
 assert.equal(decoded,1,'only compiled code is cached');
 const fallback=vm.createContext({performance,structuredClone,atob,self:{postMessage(data){
  if(data.error)assert.fail(data.error);
  if(data.result)this.result=structuredClone(data.result);
 }}},{codeGeneration:{wasm:false}});
 vm.runInContext(JSON.parse(literal),fallback);
 assert.equal(vm.runInContext('roughingKernel()',fallback),null);
 // Exercise the same flattened playback modules used in the standalone UI.
 const playback=`(()=>{
  const p={tool:'ball',diameter:2,top:0,resolution:.25};
  const s=createStock({p,modelSize:[8,6,3]});
  removeSweep(s,[1,1,-.1],[7,5,-2],p);
  return s;
 })()`;
 const fast=vm.runInContext(playback,context),compat=vm.runInContext(playback,fallback);
 assert.ok(fast.heights.byteOffset>0&&fast.removed>0);
 assert.equal(compat.heights.byteOffset,0);
 assert.deepEqual(structuredClone(fast),structuredClone(compat));
 assert.equal(decoded,1,'playback must share the cached offline Wasm module');
 fallback.self.onmessage({data:structuredClone(task)});
 assert.deepEqual(returned,fallback.self.result,'offline Wasm and CSP fallback must match');
 returned=null;
}
const rectangle=(x,w)=>[[x,0,-4,x+w,0,-4,x+w,16,-4],[x,0,-4,x+w,16,-4,x,16,-4]];
const model={size:[20,16,4],triangles:[...rectangle(0,10),...rectangle(10,10)]};
const p={operation:'adaptive3d',tool:'flat',diameter:6,flute:20,reach:40,step:1,resolution:.25,feed:1000,plunge:300,rpm:15000,safe:8,depth:2,allowance:.2,marginX:0,marginY:0,top:0,direction:'x',areaMode:'faces',areaFaces:[0,1],adaptiveLoad:1.5,adaptiveFineStep:0,adaptiveHelixDiameter:2,adaptiveRampAngle:4,meshMode:'adaptive',meshTolerance:.05};
const prior=generate(model,p),next={...p,areaMode:'stock',areaFaces:[],diameter:2,adaptiveLoad:.5,adaptiveHelixDiameter:.8,restMachining:true},job={previousOperations:[{id:1,name:'Primeira Ø6',result:prior}]};
const expected=generate(model,next,()=>{},job);
context.self.onmessage({data:structuredClone({model,p:next,context:job})});
assert.equal(error,null);assert.ok(returned);assert.deepEqual(returned,expected,'portable worker returns identical stock, paths, metadata and links');
assert.equal(gcode(returned),gcode(expected));assert.equal(motionPlan(returned).duration,motionPlan(expected).duration);
returned=null;context.self.onmessage({data:{model,p:next}});assert.match(error,/operação anterior/);assert.equal(returned,null);
const finishing={...p,operation:'parallel',areaMode:'stock',areaFaces:[],tool:'ball',diameter:2,allowance:0,step:1,smoothPath:true,smoothingTolerance:.01};
const finished=generate(model,finishing);
returned=null;error=null;context.self.onmessage({data:structuredClone({model,p:finishing})});
assert.equal(error,null);assert.deepEqual(returned,finished,'portable smoothing is identical to modular generation');
assert.equal(gcode(returned),gcode(finished));assert.ok(returned.pathSmoothing.enabled);
const reachOptions={resolution:4,maxSamples:64},reachTool={...finishing,shankDiameter:2,holderDiameter:12,holderLength:20},expectedMap=analyzeToolReach(model,reachTool,reachOptions);
error=null;context.self.onmessage({data:structuredClone({task:'analyze-reach',model,tool:reachTool,options:reachOptions})});
assert.equal(error,null);assert.deepEqual(reachMap,expectedMap,'portable reach worker returns the same patches, decisions and component report');
assert.ok(!script.includes("new Worker('./worker.js'"),'all portable analysis and CAM workers must use the embedded blob URL');
const safeDirectory=path.resolve(directory);assert.ok(safeDirectory.startsWith(path.resolve(os.tmpdir())+path.sep)&&path.basename(safeDirectory).startsWith('oficina-rest-worker-'));fs.rmSync(safeDirectory,{recursive:true});
console.log('PASS: standalone worker, isolated lazy Rust kernels and CSP fallback, stock context, identical modular/portable REST, smoothing and reach results, G-code/time and missing-source rejection.');
