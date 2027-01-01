// @ts-check
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {channel,hash} from './meter.mjs';
import fixtures from '../preview-fixture.cjs';

const names=['draft-fragments','preview-model','preview-paths'];
const seals=['73cc06502ff36b296d369aa9c7881b2b5d0e79330b40f7d9ae07f40fe72f819a',
 '015b7e8a651d5e134bc48ae3b0fefdbefb544e392f8c77a837dd04551e07bd7c',
 '63c1c5e4758a3d7cf6fc5f23f5659e28b32eda599fbac18c014557fa766abd94'];
const commands=['cold','warm','first','frames'];
export function layerInputs(sha){
 const {line,oracle}=fixtures.command('classic','draft',sha);
 const inputs=names.map((name,i)=>{
  const data=readFileSync('artifacts/131/gpu-command/classic-'+name+'.in');
  assert.equal(hash(data),seals[i]);
  if(i){
   assert.deepEqual([data.readFloatLE(4),data.readFloatLE(8)],[820,683]);
  }else assert.ok(data.subarray(12).equals(line));
  return data;
 });
 assert.ok(inputs[2].subarray(-line.length).equals(line));
 assert.deepEqual([oracle.readUInt32LE(),oracle.readUInt32LE(4)],[293,147]);
 return {inputs,oracle,seals};
}

async function measure(meter,scope,backend,read,oracle){
 const row={backend};
 for(const [i,command] of commands.entries()){
  row[command]=await meter.batch(scope,async()=>{
   const {samples,output}=await read(command);
   assert.equal(samples.length,[1,200,1,24][i]);
   assert.ok(samples.every(t=>Number.isFinite(t)&&t>=0));
   if(i<2)assert.deepEqual(Buffer.from(output),oracle);
   return {samples};
  });
 }
 return row;
}

export async function native(meter,oracle){
 const host=channel('native/ui/target/debug/f2-host.exe',[]);
 try{
  const backend=await host.read();
  assert.match(backend,/^(Dx12|Vulkan)\//);
  return await measure(meter,host.pid,backend,async cmd=>{
   const [times,hex]=(await host.read(cmd)).split('|');
   return {samples:JSON.parse(times),output:Buffer.from(hex,'hex')};
  },oracle);
 }finally{await host.close();}
}

export async function web(meter,browser,scope,dir,{inputs,oracle},gl=false){
 const page=await browser.newPage({offline:true,serviceWorkers:'block'});
 const origin='http://127.0.0.1:18432';
 try{
  await page.route('**/*',route=>{
   const {origin:root,pathname}=new URL(route.request().url());
   if(root!==origin)return route.abort();
   if(pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><canvas></canvas>'});
   const file=pathname.slice(1);
   if(names.includes(file))return route.fulfill({body:inputs[names.indexOf(file)]});
   if(!['scene_web.js','scene_web_bg.wasm'].includes(file))return route.abort();
   return route.fulfill({path:join(dir,file),contentType:file.endsWith('.js')?'text/javascript':'application/wasm'});
  });
  await page.goto(origin);
  const backend=await page.evaluate(async({names,gl})=>{
   if(gl)Object.defineProperty(navigator,'gpu',{value:undefined});
   const {default:init,Gpu}=await import('/scene_web.js');
   await init();
   const gpu=await Gpu.start(document.querySelector('canvas'),gl);
   const [req,model,paths]=await Promise.all(names.map(async n=>new Uint8Array(await (await fetch('/'+n)).arrayBuffer())));
   const visible=buf=>buf.length===820*683*4 && buf.some((v,i)=>i%4===3&&v!==0);
   window.batch=async command=>{
    const samples=[];
    const layers=command==='first'||command==='frames';
    const n=command==='warm'?200:command==='frames'?24:1;
    let output;
    let frame;
    const poll=()=>{
     gpu.poll();
     frame=requestAnimationFrame(poll);
    };
    if(gl)frame=requestAnimationFrame(poll);
    try{
     for(let i=0;i<n;i++){
      const start=performance.now();
      if(layers){
       const a=await gpu.draw(model);
       const b=await gpu.draw(paths);
       samples.push(performance.now()-start);
       if(!visible(a)||!visible(b))throw Error('Empty layer');
      }else{
       const next=await gpu.draw(req);
       samples.push(performance.now()-start);
       if(output&&(next.length!==output.length||!next.every((v,i)=>v===output[i])))throw Error('Changed preview');
       output=next;
      }
     }
    }finally{cancelAnimationFrame(frame);}
    return {samples,output:output?Array.from(output):[]};
   };
   return gpu.backend();
  },{names,gl});
  assert.ok(backend.startsWith(gl?'Gl/':'BrowserWebGpu/'),backend);
  return await measure(meter,scope,backend,command=>page.evaluate(c=>window.batch(c),command),oracle);
 }finally{await page.close();}
}
