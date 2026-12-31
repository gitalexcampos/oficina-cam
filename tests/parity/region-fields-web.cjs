'use strict';
const fs=require('node:fs');
const {join}=require('node:path');
const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
module.exports=async({observations,config,get,put,targets,encode,sequence,pointer,runs})=>{
 const origin='http://127.0.0.1:18437';
 const assets=new Map([
  ['/', ['<!doctype html><style>html,body,canvas{display:block;margin:0;width:100%;height:100%;overflow:hidden}</style><canvas></canvas>','text/html']],
  ['/detail_web.js',[get('detail_web.js'),'text/javascript']],
  ['/detail_web_bg.wasm',[get('detail_web_bg.wasm'),'application/wasm']],
  ['/regular',[fs.readFileSync(join(process.env.WINDIR,'Fonts','segoeui.ttf')),'application/octet-stream']]
 ]);
 if(process.env.OFICINA_REGION_FRAME)for(const name of ['arial','arialbd','seguisb']){
  assets.set('/'+name,[fs.readFileSync(join(process.env.WINDIR,'Fonts',name+'.ttf')),'application/octet-stream']);
 }
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
 try{
  assert.equal(browser.version(),observations.browser);
  for(const r of observations.runs)for(const route of targets){
   const {width,height,input,key}=config(r);
   assert.deepEqual(get(key+'.input'),input);
   const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,locale:'pt-BR',
     hasTouch:r.hasTouch,serviceWorkers:'block',offline:true,acceptDownloads:false});
   const errors=[];
   try{
    await context.route('**/*',req=>{
     const u=new URL(req.request().url()),item=assets.get(u.pathname);
     if(u.origin!==origin||!item){errors.push('network');return req.abort()}
     return req.fulfill({body:item[0],contentType:item[1]});
    });
    const page=await context.newPage();
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(origin);
    await page.evaluate(async({route,input})=>{
     if(route==='gl')Object.defineProperty(navigator,'gpu',{value:undefined});
     if(route==='absent')Object.defineProperty(navigator.gpu,'requestAdapter',{value:()=>Promise.resolve(null)});
     const {default:init,RegionProbe}=await import('/detail_web.js');
     await init();
     const p=window.regionProbe=new RegionProbe();
     const font=new Uint8Array(await(await fetch('/regular')).arrayBuffer());
     const face=async name=>input.length===77?new Uint8Array(await(await fetch('/'+name)).arrayBuffer()):new Uint8Array();
     await p.start(document.querySelector('canvas'),new Float64Array(input),font,await face('arial'),await face('arialbd'),await face('seguisb'));
    },{route,input:Array.from(new Float64Array(Uint8Array.from(input).buffer))});
    await page.waitForFunction(()=>!!window.regionProbe.backend());
    const backend=await page.evaluate(()=>window.regionProbe.backend());
    assert.equal(backend,route==='gpu'?'BrowserWebGpu':'Gl');
    const settle=async()=>{
     await page.waitForTimeout(90);
     await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
    };
    const keys=async list=>{for(const cmd of list){await page.keyboard.press(cmd);await settle()}};
    for(const [stage,list] of Object.entries(sequence)){
     if(typeof list==='string'){
      const index=list==='toggle'?(r.hasTouch?0:3):['iso','top','side','fit'].indexOf(list)+4;
      const offset=2+4*index;
      const [x,y,w,h]=await page.evaluate(o=>Array.from(window.regionProbe.controls().slice(o,o+4)),offset);
      assert.ok(w>0&&h>0);
      if(r.hasTouch)await page.touchscreen.tap(x+w/2,y+h/2);
      else await page.mouse.click(x+w/2,y+h/2);
      await page.mouse.move(1,1);
      await settle();
     }else if(typeof list==='number'){
      await page.mouse.move(width/3,height/2);
      await page.mouse.wheel(0,list);
      await settle();
     }else await keys(list);
     await settle();
     const m=await page.evaluate(async()=>{
      const p=window.regionProbe;
      const bytes=await crypto.subtle.digest('SHA-256',p.heights());
      return {values:Array.from(p.metrics()),text:p.labels(),
       heights:Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('')};
     });
     const file=route+'-'+key+'-'+stage;
     if(process.env.OFICINA_REGION_COMMANDS){
      const v=await page.evaluate(()=>Array.from(window.regionProbe.controls()));
      put(file+'.controls',encode(v));
     }
     put(file+'.metrics',encode(m.values));
     put(file+'.labels',m.text);
     put(file+'.digest',m.heights);
     put(file+'.png',await page.screenshot());
    }
    if(pointer&&r.op==='parallel'){
     const rows=runs.find(t=>t.mode===r.mode).states;
     await pointer.drive({page,route,r,rows,settle,put,encode,width,input});
    }
    assert.deepEqual(errors,[]);
    console.log('Fields',route,key,backend);
   }finally{await context.close()}
  }
 }finally{await browser.close()}
};
