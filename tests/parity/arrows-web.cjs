// Isolated companion to command.cjs. Use the same *inputs* as typed-check.
// Read the local test bundles directly. No server or browser profile.
'use strict';
const assert=require('node:assert/strict');
const {join,resolve}=require('node:path');
const fs=require('node:fs');
const {createHash}=require('node:crypto');
const {chromium}=require('playwright-core');
const {prepare,check}=require('./arrow-check.cjs');
const root=resolve('artifacts/131'),folder=join(root,'arrow-touch'),origin='http://127.0.0.1:18435';
const hash=b=>createHash('sha256').update(b).digest('hex');
const report={runs:[],assets:{}};
const prior=fs.readFileSync(join(root,'typed-check/report.json'));
assert.equal(hash(prior),'e247e52e0f60ed9f412b9ac395c598b05a9cf13483ae10df7772b662aeffa262');
const previous=JSON.parse(prior);
report.sha=previous.sha;
const modes=['classic','landscape','portrait'];
const font=name=>fs.readFileSync(join(process.env.WINDIR,'Fonts',name+'.ttf'));
const pageHtml='<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body,canvas{width:100%;height:100%;margin:0;overflow:hidden;display:block}</style><canvas></canvas></html>';
async function run(browser,mode,route){
 const fixture=previous.fixtures[mode];
 const [width,height]=fixture.size,touch=mode!=='classic';
 const raw=name=>fs.readFileSync(join(root,'typed-check',mode+'.'+name));
 const assets=new Map([
  ['/',[Buffer.from(pageHtml),'text/html']],
  ['/command_web.js',[fs.readFileSync(join(folder,'command_web.js')),'text/javascript']],
  ['/command_web_bg.wasm',[fs.readFileSync(join(folder,'command_web_bg.wasm')),'application/wasm']],
  ['/normal',[font('segoeui')]],['/bold',[font('segoeuib')]],['/semibold',[font('seguisb')]],['/labels',[font('arialbd')]],
  ['/view',[raw('view')]],['/request',[raw('request')]],
  ['/project',[fs.readFileSync(join(root,'project-oracle/sample',mode+'-before.ofcam'))]]
 ]);
 for(const [k,[buf]] of assets){
  const digest=hash(buf);
  report.assets[mode+k]=digest;
  if(k==='/request')assert.equal(digest,fixture.request);
  if(k==='/project')assert.equal(digest,'8019e9e329b7cd9b9e2f812f5446b579f692a78296b86984c749b10a4e469c08');
 }
 const context=await browser.newContext({viewport:{width,height},hasTouch:touch,locale:'pt-BR',
   deviceScaleFactor:1,serviceWorkers:'block',acceptDownloads:false});
 const row={mode,route,errors:[],passed:false};
 report.runs.push(row);
 try{
  await context.route('**/*',r=>{
   const u=new URL(r.request().url());
   if(u.origin!==origin||!assets.has(u.pathname)){row.errors.push('unexpected request');return r.abort()}
   const [body,contentType='application/octet-stream']=assets.get(u.pathname);
   return r.fulfill({body,contentType});
  });
  const page=await context.newPage();
  page.on('pageerror',e=>row.errors.push(e.name));
  await page.goto(origin);
  await page.evaluate(async ({route,touch})=>{
   if(route==='absent')Object.defineProperty(navigator,'gpu',{value:undefined});
   const {default:init,BrowserCommand}=await import('/command_web.js');
   await init();
   const probe=window.command131=new BrowserCommand();
   const get=async name=>new Uint8Array(await (await fetch('/'+name)).arrayBuffer());
   await probe.start(document.querySelector('canvas'),await get('normal'),await get('bold'),await get('request'),
    touch,false,await get('view'),await get('labels'),await get('project'),await get('semibold'));
  },{route,touch});
  const click=([x,y,w,h])=>touch?page.touchscreen.tap(x+w/2,y+h/2):page.mouse.click(x+w/2,y+h/2);
  const wait=s=>page.waitForFunction(value=>window.command131.state().endsWith(value),s,{timeout:6500});
  await wait('4|2|None|idle');
  row.backend=await page.evaluate(()=>window.command131.state().split('|')[0]);
  assert.equal(row.backend,route==='auto'?'BrowserWebGpu':'Gl');
  row.arrows=await check({mode,route,folder,page,click,wait});
  assert.deepEqual(row.errors,[]);
  row.passed=true;
 }finally{await context.close()}
}
(async()=>{
 if(fs.existsSync(join(folder,'report.json')))throw Error('preserve the earlier report');
 for(const mode of modes)prepare(mode,folder);
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
 try{
  report.browser=browser.version();
  for(const mode of modes)for(const route of ['auto','absent'])await run(browser,mode,route);
 }finally{
  await browser.close();
  fs.writeFileSync(join(folder,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 }
})().catch(e=>{console.error(e);process.exitCode=1});
