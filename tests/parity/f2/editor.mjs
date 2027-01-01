// @ts-check
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {verify} from './inputs.mjs';

export async function portable(browser,dpr=1){
 const page=await browser.newPage({offline:true,viewport:{width:1440,height:900},deviceScaleFactor:dpr,locale:'pt-BR'});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(pathToFileURL(resolve('portable-output/Oficina-CAM.html')).href+'?motionDetail=0');
 await page.click('#startup-continue');
 return {page,errors};
}

export async function editor(page,{id,input,proof}){
 await page.evaluate(model=>{
  setLanguage('pt',{persist:false});
  setModel(model,'F2');
 },input.model);
 await page.click('#workbench-operations [data-cam-help="contours2d"]');
 await page.locator('#roughing2dStrategy').selectOption('engagement');
 await page.evaluate(p=>applyParameterInputs(p),input.p);
 await page.evaluate(()=>{
  const send=Worker.prototype.postMessage;
  const generate=document.getElementById('generate');
  window.sample={};
  generate.addEventListener('click',e=>{
   window.sample.trusted=e.isTrusted;
   window.sample.start=performance.now();
  },{once:true,capture:true});
  Worker.prototype.postMessage=function(data,...rest){
   if(data?.p?.operation==='adaptive2d'&&!data.task){
    Worker.prototype.postMessage=send;
    window.sample.sent=performance.now();
    this.addEventListener('message',e=>{
     if(e.data.result)window.sample.received=performance.now();
    },{capture:true});
   }
   return send.call(this,data,...rest);
  };
 });
 await page.click('#generate',{timeout:5000});
 await page.waitForFunction(()=>!worker,null,{timeout:30000});
 const {job,timing,status}=await page.evaluate(async()=>{
  await new Promise(resolve=>requestAnimationFrame(resolve));
  ctx.getImageData(0,0,1,1);
  const {trusted,start,sent,received}=window.sample;
  return {job:result,status:document.getElementById('calculation-status').textContent,
   timing:{trusted,dispatch:sent-start,worker:received-sent,delivery:performance.now()-received}};
 });
 assert.ok(job && timing.trusted && Object.values(timing).every(v=>v===true||v>=0),status);
 const actual=verify(input,job);
 assert.deepEqual(actual,proof,id);
 for(const key of ['diameter','step','depth','resolution','meshTolerance','adaptive2dStrategy','adaptive2dMotion',
  'adaptive2dHelixDiameter','limitBottomOffset','areaCavities']){
  assert.deepEqual(job.p[key],input.p[key],id+' '+key);
 }
 return timing;
}
