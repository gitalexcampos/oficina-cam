// Edge playback for face-reopen-check.cjs. All assets are intercepted in memory.
// No HTTP server, persistent context or OS picker. Only the synthetic save may download.
'use strict';
const fs = require('node:fs');
const {join} = require('node:path');
const assert = require('node:assert/strict');
const {chromium} = require('playwright-core');
const {saveAssets,saveDocument} = require('./face-save-web.cjs');
const origin = 'http://127.0.0.1:18439';
const html = '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body,canvas{width:100%;height:100%;margin:0;overflow:hidden;display:block}</style><canvas></canvas><script src="/face-open-host.js"></script></html>';
const settle = page=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));

async function start({touch,absent,saving=false}) {
 if (absent) Object.defineProperty(navigator,'gpu',{value:undefined});
 const {default:init,BrowserCommand} = await import('/command_web.js');
 await init();
 const p = window.command131 = new BrowserCommand();
 const load = async name=>new Uint8Array(await (await fetch('/'+name)).arrayBuffer());
 const [normal,bold,request,view,labels,project,semibold] =
  await Promise.all(['normal','bold','request','view','labels','project','semibold'].map(load));
 if (!saving) p.start_reopen();
 await p.start(document.querySelector('canvas'),normal,bold,request,touch,false,view,labels,project,semibold,await load('symbols'));
 if (saving) {
  (await import('/save-host.js')).startSaveHost(p);
  return;
 }
 window.installFaceOpenHost(p);
 const events = window.openTrace131 = [];
 for (const type of ['pointerdown','pointerup','wheel','click','input','change','cancel']) {
  document.addEventListener(type,e=>{
   const target=e.target;
   if (target.id!=='project-file' && target.localName!=='canvas') return;
   events.push({type,target:target.id || target.localName,activation:navigator.userActivation.isActive,
    trusted:e.isTrusted,pointer:e.pointerType,point:'clientX' in e?[e.clientX,e.clientY]:null,
    dy:e.deltaY,files:target.files?.length});
  },{capture:true,passive:true});
 }
}

async function play(browser,assets,test,row,put,hash,dir) {
 const {run,files,backend,route} = test;
 const {width,height,touch,mode,tape} = run;
 const context = await browser.newContext({viewport:{width,height},hasTouch:touch,deviceScaleFactor:1,
  locale:'pt-BR',offline:true,acceptDownloads:true,serviceWorkers:'block'});
 try {
  const all = {...assets};
  for (const k of ['request','view','project']) all['/'+k]=['application/octet-stream',files[k]];
  await context.route('**/*',r=>{
   const url=new URL(r.request().url());
   const asset=all[url.pathname];
   if (url.origin===origin && asset) return r.fulfill({contentType:asset[0],body:asset[1]});
   row.errors.push('unrecognized request');
   return r.abort();
  });
  await context.addInitScript(()=>{delete window.showOpenFilePicker;delete window.showSaveFilePicker;});
  const build={js:hash(assets['/command_web.js'][1]),wasm:hash(assets['/command_web_bg.wasm'][1])};
  const download=await saveDocument({context,start,origin,test,row,put,hash,dir,build});
  const page=await context.newPage();
  page.setDefaultTimeout(12000);
  page.on('pageerror',e=>row.errors.push(e.name));
  page.on('dialog',d=>{row.errors.push('unexpected dialog');void d.dismiss();});
  page.on('download',d=>{row.errors.push('unexpected download');void d.cancel();});
  await page.goto(origin);
  await page.evaluate(start,{touch,absent:route==='absent'});
  await page.waitForFunction(()=>['Gl','BrowserWebGpu'].includes(window.command131.state().split('|')[0]) &&
   window.command131.open_phase()==='clean');
  await settle(page);
  row.backend=await page.evaluate(()=>window.command131.state().split('|')[0]);
  assert.equal(row.backend,backend,mode);
  assert.equal(row.backend,route==='absent'?'Gl':'BrowserWebGpu');
  const lines=[];
  const cdp=await context.newCDPSession(page);
  await cdp.send('Page.enable');
  await cdp.send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
  const dialogs=[];
  cdp.on('Page.fileChooserOpened',e=>dialogs.push(e.mode));

  const phase = ()=>page.evaluate(()=>window.command131.open_phase());
  const press = async action=>{
   const [x,y]=action.center;
   if (action.type==='tap') await page.touchscreen.tap(x,y);
   else if (action.type==='click') await page.mouse.click(x,y);
   else throw new Error('Unexpected input type');
  };
  async function cancel(action) {
   await cdp.send('Page.setInterceptFileChooserDialog',{enabled:true,mode:'cancel'});
   await press(action);
   await page.waitForFunction(()=>window.openTrace131.some(e => e.type==='click' && e.target==='project-file'));
   await page.waitForFunction(()=>window.openTrace131.some(e=>e.type==='cancel' && e.target==='project-file'),
    null,{timeout:750}).catch(e=>{if (e.name!=='TimeoutError') throw e;});
   assert.deepEqual(dialogs,['selectSingle']);
   await settle(page);
   const domCancel=await page.evaluate(()=>window.openTrace131.some(e=>e.type==='cancel' && e.target==='project-file'));
   const before=await phase();
   const testAdapter=!domCancel && before==='chooser';
   row.cancellation={method:'Page.setInterceptFileChooserDialog:cancel',domCancel,before,testAdapter};
   // Some CDP versions cancel in the browser process without dispatching a DOM cancel.
   // Never inject a selection. This acknowledgment is only for that already-cancelled request.
   if (testAdapter) await page.evaluate(()=>{
    if (window.command131.open_phase()!=='chooser') throw new Error('Stale cancellation');
    window.command131.open_cancel();
   });
   await cdp.send('Page.setInterceptFileChooserDialog',{enabled:false});
  }

  async function observe(state) {
   const wanted=({cancelled:'clean',project:'clean',scrolled:'opened'})[state] ?? state;
   await page.waitForFunction(v=>[v,'failed'].includes(window.command131.open_phase()),wanted);
   await settle(page);
   const loaded=['opened','scrolled','done','returned'].includes(state);
   const data=await page.evaluate(loaded=>{
    const p=window.command131;
    return {phase:p.open_phase(),screen:[innerWidth,innerHeight,devicePixelRatio],offline:!navigator.onLine,
     metrics:Array.from(p.open_metrics()),labels:p.open_labels(),events:window.openTrace131.splice(0),
     document:loaded?Array.from(p.open_bytes()):[],preview:loaded?Array.from(p.open_preview()):[]};
   },loaded);
   assert.ok(data.offline);
   assert.deepEqual(data.screen,[width,height,1]);
   assert.deepEqual(row.errors,[]);
   assert.equal(data.phase,wanted,state);
   assert.ok(data.metrics.length===72 && data.metrics.every(Number.isFinite),state);
   assert.ok(!/[\r\n|]/.test(data.labels) && data.labels.split('\t').length===12,state);
   const action=tape.find(a=>a.state===state);
   if (action?.type==='tap' || action?.type==='click') {
    const pointer=action.type==='tap'?'touch':'mouse';
    for (const type of ['pointerdown','pointerup']) {
     assert.ok(data.events.some(e=>e.trusted && e.pointer===pointer && e.type===type &&
      e.point.every((v,i)=>Math.abs(v-action.center[i])<1)),state+' '+type);
    }
   }
   if (action?.control==='open') {
    const clicks=data.events.filter(e=>e.type==='click' && e.target==='project-file');
    assert.equal(clicks.length,1,state);
    assert.ok(clicks[0].activation,state+' activation');
   }
   if (state==='opened') assert.ok(data.events.some(e=>e.type==='change' && e.files===1 && e.target==='project-file'));
   if (state==='scrolled') assert.ok(data.events.some(e=>e.trusted && e.type==='wheel' && e.dy===action.dy));
   const stem=mode+'-'+state+'.web';
   const image=await page.screenshot();
   put(stem+'.png',image);
   const document=Buffer.from(data.document), preview=Buffer.from(data.preview);
   if (loaded) put(stem+'.ofcam',document);
   if (state==='done' || state==='returned') put(stem+'.preview',preview);
   else assert.equal(preview.length,0,state);
   lines.push([state,data.phase,data.metrics.join(' '),data.labels].join('|'));
   row.states.push({state,phase:data.phase,events:data.events,image:hash(image),document:hash(document),preview:hash(preview)});
  }
  await observe('clean');
  let chooser;
  for (const action of tape) {
   switch (action.state) {
    case 'cancelled': await cancel(action); break;
    case 'chooser':
     [chooser]=await Promise.all([page.waitForEvent('filechooser'),press(action)]);
     assert.equal(await chooser.element().getAttribute('id'),'project-file');
     assert.ok(!chooser.isMultiple());
     break;
    case 'opened':
     assert.equal(hash(download),action.hash);
     assert.equal(row.save.filename,action.name);
     await chooser.setFiles({name:row.save.filename,mimeType:'application/json',buffer:download});
     break;
    case 'scrolled':
     await page.mouse.move(...action.center);
     await page.mouse.wheel(0,action.dy);
     await page.waitForFunction(()=>window.openTrace131.some(e=>e.type==='wheel'));
     break;
    default: await press(action);
   }
   await observe(action.state);
  }
  const log=lines.join('\n')+'\n';
  put(mode+'.web.txt',log);
  row.log=hash(log);
  await page.evaluate(()=>window.command131.stop());
  if(process.env.OFICINA_F1_SELECTION){
   await require('./f1-selection-web.cjs')({page,start,touch,route,tape,press,download,mode,settle,put,backend});
  }
  assert.deepEqual(row.errors,[]);
  row.passed=true;
 } finally {await context.close();}
}

module.exports=async function web({tests,sha,reference,get,put,hash,dir}) {
 fs.mkdirSync(join(dir,'save-web'));
 const font=name=>['font/ttf',fs.readFileSync(join(process.env.WINDIR,'Fonts',name+'.ttf'))];
 const assets={...saveAssets(),'/':['text/html',html],'/normal':font('segoeui'),'/bold':font('segoeuib'),
  '/symbols':font('seguisym'),'/semibold':font('seguisb'),'/labels':font('arialbd'),
  '/command_web.js':['text/javascript',get('command_web.js')],'/command_web_bg.wasm':['application/wasm',get('command_web_bg.wasm')],
  '/face-open-host.js':['text/javascript',fs.readFileSync(join(__dirname,'face-open-host.js'))]};
 const report={sha,reference,assets:Object.fromEntries(Object.entries(assets).map(([k,[,b]])=>[k,hash(b)])),runs:[]};
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
 try {
  report.browser=browser.version();
  for (const test of tests) {
   const row={mode:test.run.mode,route:test.route,passed:false,errors:[],states:[]};
   report.runs.push(row);
   try {await play(browser,assets,test,row,put,hash,dir);}
   catch(e) {
    row.error=String(e.message).slice(0,240);
    console.error(row.mode,row.error);
   }
   console.log(row.mode,row.backend,row.states.length,row.passed);
  }
 } finally {
  await browser.close();
  put('web.json',JSON.stringify(report,null,2)+'\n');
 }
 assert.ok(report.runs.length===3 && report.runs.every(r=>r.passed),'Incomplete Edge playback');
};
