// @ts-check
// Real Edge WASM modules, hosted entirely by Playwright's in-memory route.
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
const {chromium}=createRequire(import.meta.url)('playwright-core');

export async function runEdge(test){
 const browser=await chromium.launch({headless:true,executablePath:process.env.CAM_BROWSER});
 try{
  const page=await browser.newPage({serviceWorkers:'block'});
  const origin='http://127.0.0.1:18454';
  const files=new Map([['/',{contentType:'text/html',body:'<!doctype html>'}]]);
  for(const folder of ['profile-inclusion-02','p24-diagnostic-01']){
   for(const [ext,type] of [['.js','text/javascript'],['_bg.wasm','application/wasm']]){
    const key='/'+folder+'/machining_web'+ext;
    files.set(key,{contentType:type,body:readFileSync('artifacts/131'+key)});
   }
  }
  await page.route('**/*',route=>{
   const url=new URL(route.request().url());
   const response=files.get(url.pathname);
   if(url.origin!==origin||!response)return route.abort();
   return route.fulfill(response);
  });
  await page.goto(origin);
  await page.evaluate(async()=>{
   const before=await import('/profile-inclusion-02/machining_web.js');
   const after=await import('/p24-diagnostic-01/machining_web.js');
   await before.default();
   await after.default();
   globalThis.runP24=(input,previous=false,polls=0)=>{
    try{return {expected:(previous?before:after).calculate(input,polls)}}
    catch(error){
     if(typeof error!=='string')throw error;
     return {error};
    }
   };
  });
  await test(page);
  console.log('Edge',browser.version());
 }finally{await browser.close()}
}
