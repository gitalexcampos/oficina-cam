// @ts-check
// Abre o cliente Rust da web no Edge e registra os mesmos estados de reference.cjs.
// Uso: node tests/parity/tela/client.cjs <pasta com command_web> <saída> [largura] [altura] [idioma] [estados]
// Em estados, `touch` abre o cliente com toque e registra os estados do tablet de reference.cjs.
'use strict';
const fs=require('node:fs');
const {join,resolve}=require('node:path');
const {chromium}=require('playwright-core');
const {saveAssets}=require('../face-save-web.cjs');
const build=resolve(process.argv[2]);
const out=resolve(process.argv[3]);
const width=Number(process.argv[4]||1440);
const height=Number(process.argv[5]||900);
const language=process.argv[6]||'pt';
const touch=process.argv[7]==='touch';
const only=touch?undefined:process.argv[7]?.split(',');
const evidence=resolve('artifacts/131');
const origin='http://127.0.0.1:18462';
fs.mkdirSync(out,{recursive:true});

const html=`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>html,body,canvas{width:100%;height:100%;margin:0;overflow:hidden;display:block}</style>
<canvas></canvas><script src="/face-open-host.js"></script>`;
const binary=path=>['application/octet-stream',fs.readFileSync(path)];
const script=path=>['text/javascript',fs.readFileSync(path)];
/** @type {Record<string,any>} */
const assets={...saveAssets(),
 '/':['text/html',html],
 '/view':binary(join(evidence,'save-dock/classic.view')),
 '/project':binary(join(evidence,'project-oracle/sample/classic-before.ofcam')),
 '/command_web.js':script(join(build,'command_web.js')),
 '/command_web_bg.wasm':['application/wasm',fs.readFileSync(join(build,'command_web_bg.wasm'))],
 '/face-open-host.js':script('tests/parity/face-open-host.js')};
const fonts={normal:'segoeui.ttf',bold:'segoeuib.ttf',semibold:'seguisb.ttf',symbols:'seguisym.ttf',labels:'arialbd.ttf',cjk:'msjh.ttc'};
for(const [id,file] of Object.entries(fonts))assets['/'+id]=['font/ttf',fs.readFileSync(join(process.env.WINDIR||'','Fonts',file))];

async function start(language){
 // @ts-ignore
 const {default:init,BrowserCommand}=await import('/command_web.js');
 await init();
 const host=/** @type {any} */(window);
 const p=host.probe=new BrowserCommand();
 const load=async name=>new Uint8Array(await (await fetch('/'+name)).arrayBuffer());
 const names=['normal','bold','view','labels','project','semibold','symbols','cjk'];
 const [normal,bold,view,labels,project,semibold,symbols,cjk]=await Promise.all(names.map(load));
 p.start_client(language,cjk);
 await p.start(document.querySelector('canvas'),normal,bold,new Uint8Array(),false,false,view,labels,project,semibold,symbols);
 host.installFaceOpenHost(p);
 // @ts-ignore
 (await import('/save-host.js')).startSaveHost(p);
}

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
 try{
  const context=await browser.newContext({viewport:{width,height},hasTouch:touch,offline:true,locale:'pt-BR',deviceScaleFactor:1,serviceWorkers:'block'});
  await context.route('**/*',r=>{
   const url=new URL(r.request().url());
   const found=assets[url.pathname];
   return url.origin===origin&&found?r.fulfill({contentType:found[0],body:found[1]}):r.abort();
  });
  await context.addInitScript(()=>{
   const host=/** @type {any} */(window);
   delete host.showOpenFilePicker;
   delete host.showSaveFilePicker;
  });
  const page=await context.newPage();
  page.setDefaultTimeout(20000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message.slice(0,300)));
  await page.goto(origin);
  await page.evaluate(start,language);
  const state=()=>page.evaluate('window.probe.snapshot()');
  const until=text=>page.waitForFunction(t=>/** @type {any} */(window).probe.snapshot().includes(t),text);
  const settle=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r)))));
  const click=async(id,at=0.5)=>{
   await settle();
   const [x,y,w,h,on]=await page.evaluate(id=>Array.from(/** @type {any} */(window).probe.target(id)),id);
   if(!(w>0&&h>0&&on===1))throw Error('sem alvo '+id+' em '+await state());
   if(touch)await page.touchscreen.tap(x+(at-0.5)*w,y);
   else await page.mouse.click(x+(at-0.5)*w,y);
   await settle();
  };
  const shot=async name=>{
   if(only&&!only.includes(name))return;
   if(!touch)await page.mouse.move(width/2,height-5);
   await settle();
   await page.screenshot({path:join(out,name+'.png')});
   fs.writeFileSync(join(out,name+'.txt'),await state()+'\n');
   console.log(name);
  };
  await until('phase=start');
  await shot('00-inicio');
  await click('start');
  await shot('01-exemplo');
  if(only?.includes('06-manufatura')){
   await click('bench');
   await page.screenshot({path:join(out,'06-manufatura.png')});
   await page.keyboard.press('Escape');
  }
  if(only?.includes('07-furacao')){
   await click('drill-menu');
   await page.screenshot({path:join(out,'07-furacao.png')});
   await click('drill-menu');
  }
  if(only?.includes('08-configuracoes')){
   await click('settings');
   await shot('08-configuracoes');
   await click('operations');
  }
  if(language!=='pt'&&!only&&!touch)return;
  if(touch){
   await click('project');
   await shot('01b-arvore');
   await click('fold');
   for(const [id,name] of [['operations','01c-operacoes'],['simulate-menu','01d-simular'],['more','01e-mais']]){
    await click(id);
    await shot(name);
    await page.keyboard.press('Escape');
   }
   await click('shortcuts');
   await shot('01f-atalhos');
   await click('done-pins');
   await click('operations');
  }
  await click('face');
  await shot('02-aberta');
  for(const [id,name] of [['strategy','strategy'],['tool','tool'],['geometry','area'],['heights','heights']]){
   const there=await page.evaluate(id=>/** @type {any} */(window).probe.target(id).length,id);
   if(!there)continue;
   await click(id);
   await shot('03-tab-'+name);
  }
  await click('tool');
  await click('diameter');
  await page.keyboard.press('Control+a');
  await page.keyboard.type('6,5',{delay:30});
  await page.keyboard.press('Tab');
  const hold=on=>page.evaluate(on=>/** @type {any} */(window).probe.defer_delivery(on),on);
  await hold(true);
  await click('calculate');
  await shot('04-calculando');
  await hold(false);
  await until('segments=293');
  await shot('04-calculada');
  await click('commit');
  await until('ready');
  await shot('05-adicionada');
  if(touch){
   await click('project');
   await shot('06-arvore-operacao');
   await click('row1');
  }else await click('edit1');
  await shot('09-editando');
  await click('tool');
  await click('diameter');
  await page.keyboard.press('Control+a');
  await page.keyboard.type('1/0',{delay:30});
  await page.keyboard.press('Tab');
  await click('calculate');
  await shot('10-recusa');
  if(errors.length)throw Error(errors.join('\n'));
 }finally{
  await browser.close();
 }
})().catch(e=>{
 console.error(e);
 process.exitCode=1;
});
