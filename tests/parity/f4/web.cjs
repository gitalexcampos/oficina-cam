// @ts-check
// Interactions only. Use a real file chooser, download and independent tab on the isolated origin.
'use strict';
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {join,resolve}=require('node:path');
const {createHash}=require('node:crypto');
const root=resolve('artifacts/131');
const dir=process.env.OFICINA_REGION_FIELDS;
const host='http://127.0.0.1:18459';
const layouts={classic:[1440,900],landscape:[1024,768],portrait:[768,1024]};
const sha=data=>createHash('sha256').update(data).digest('hex');
const read=(...path)=>fs.readFileSync(join(...path));
async function start({touch,gl}){
 if(gl)Object.defineProperty(navigator,'gpu',{value:undefined});
 const {default:init,BrowserCommand}=await import('/command_web.js');
 await init();
 const p=window.probe=new BrowserCommand();
 const load=async name=>new Uint8Array(await (await fetch('/'+name)).arrayBuffer());
 const inputs=['normal','bold','view','labels','project','semibold','symbols','cjk'];
 const [normal,bold,view,labels,project,semibold,symbols,cjk]=await Promise.all(inputs.map(load));
 p.start_client('pt',cjk);
 await p.start(document.querySelector('canvas'),normal,bold,new Uint8Array(),touch,false,view,labels,project,semibold,symbols);
 while(!p.snapshot())await new Promise(r=>requestAnimationFrame(r));
 window.db=await (await import('/files.mjs')).install(p);
}
async function exercise(browser,mode,interactive){
 const [width,height]=layouts[mode];
 const touch=mode!=='classic';
 const html='<!doctype html><meta charset="utf-8"><style>html,body,canvas{margin:0;width:100%;height:100%}</style>'+
  '<canvas></canvas>';
 const assets=new Map([['/',['text/html',html]],
  ['/project',['application/octet-stream',read(root,'project-oracle/sample',mode+'-before.ofcam')]],
  ['/view',['application/octet-stream',read(root,'save-dock',mode+'.view')]]]);
 for(const name of ['command_web','documents_web']){
  assets.set('/'+name+'.js',['text/javascript',read(dir,name+'.js')]);
  assets.set('/'+name+'_bg.wasm',['application/wasm',read(dir,name+'_bg.wasm')]);
 }
 for(const name of ['files.mjs','recovery-store.mjs'])assets.set('/'+name,['text/javascript',read(__dirname,name)]);
 const fonts={normal:'segoeui.ttf',bold:'segoeuib.ttf',labels:'arialbd.ttf',semibold:'seguisb.ttf',symbols:'seguisym.ttf',cjk:'msjh.ttc'};
 for(const [id,name] of Object.entries(fonts))assets.set('/'+id,['font/ttf',read(process.env.WINDIR,'Fonts',name)]);
 const context=await browser.newContext({viewport:{width,height},hasTouch:touch,offline:true,serviceWorkers:'block',acceptDownloads:true});
 const folder=fs.mkdtempSync(join(dir,'tabs-'+mode+'-'));
 const report={mode,browser:browser.version(),errors:[],states:[],passed:false};
 let page;
 const create=async()=>{
  page=await context.newPage();
  page.setDefaultTimeout(15000);
  page.on('pageerror',e=>report.errors.push(e.message));
  page.on('console',e=>{if(e.type()==='error')console.log(e.text().slice(0,200));});
  await page.goto(host);
  await page.evaluate(start,{touch,gl:mode==='portrait'});
  report.backend=await page.evaluate(()=>window.probe.state().split('|')[0]);
  assert.equal(report.backend,mode==='portrait'?'Gl':'BrowserWebGpu');
 };
 const settle=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r)))));
 const click=async key=>{
  await settle();
  const [x,y,w,h,enabled]=await page.evaluate(key=>Array.from(window.probe.target(key)),key);
  assert.ok(w>0&&h>0&&x>0&&y>0&&x<width&&y<height&&enabled===1,key+' '+[x,y,w,h,enabled]);
  if(touch)await page.touchscreen.tap(x,y);
  else await page.mouse.click(x,y);
  await settle();
 };
 const sample=async(label,expected,reference)=>{
  await settle();
  const state=await page.evaluate(()=>Object.fromEntries(window.probe.snapshot().split(';').map(s=>s.split('='))));
  const data=Buffer.from(await page.evaluate(()=>Array.from(window.probe.project())));
  report.states.push({label,state,sha:sha(data)});
  assert.equal(state.fault,'',label);
  for(const [k,v] of Object.entries(expected))assert.equal(state[k],String(v),label+' '+k);
  if(reference)assert.ok(reference.equals(data),label+' bytes');
  return data;
 };
 const open=async buffer=>{
  const [chooser]=await Promise.all([page.waitForEvent('filechooser'),click('open')]);
  await chooser.setFiles({name:'Entrada.ofcam',mimeType:'application/json',buffer});
  await page.waitForFunction(()=>window.probe.open_phase()==='idle');
  await settle();
 };
 const save=async title=>{
  const dialog=page.waitForEvent('dialog');
  const action=click('save');
  const prompt=await dialog;
  if(title)await prompt.accept(title);
  else await prompt.dismiss();
  await action;
  await page.waitForFunction(phase=>window.probe.savePhase()===phase,title?'recovered':'cancelled');
 };
 try{
  await context.route('**/*',r=>{
   const url=new URL(r.request().url());
   const item=assets.get(url.pathname);
   if(url.origin===host&&item)return r.fulfill({contentType:item[0],body:item[1]});
   return r.abort();
  });
  await create();
  if(interactive){await page.waitForEvent('close',{timeout:0});return;}
  const sampleFile=read(root,'f3-08/native-classic/Controle131.ofcam');
  const draft=read(dir,'v54.ofcam');
  await open(sampleFile);
  await sample('first',{tabs:1,tab:2,archive:false},sampleFile);
  await click('top');
  const first=await sample('camera-a',{dirty:true});
  await open(Buffer.from('{'));
  await sample('bad',{tabs:1,dirty:true},first);
  const other=Buffer.from(sampleFile.toString().replace('Controle131','Segunda131'));
  assert.notEqual(sha(sampleFile),sha(other));
  const drop=async(name,data)=>{
   await page.evaluate(({name,data})=>{
    const transfer=new DataTransfer();
    transfer.items.add(new File([data],name));
    window.dispatchEvent(new DragEvent('drop',{dataTransfer:transfer,cancelable:true}));
   },{name,data:data.toString()});
   await page.waitForFunction(()=>window.probe.open_phase()==='idle');
  };
  await drop('ruim.txt',other);
  await sample('bad-drop',{tabs:1,dirty:true},first);
  await drop('Segunda131.ofcam',other);
  await sample('drop',{tabs:2,archive:false},other);
  await click('side');
  const second=await sample('camera-b',{tabs:2,tab:3,dirty:true});
  assert.notEqual(sha(first),sha(second));
  await open(draft);
  await sample('draft',{archive:true,tabs:3,tab:4},draft);
  await save(null);
  await sample('cancel',{archive:true,tabs:3},draft);
  await click('draft-0');
  const resumed=read(dir,'resumed.ofcam');
  await sample('resume',{archive:true,tabs:3,dirty:true},resumed);
  const download=page.waitForEvent('download');
  await save('Copia54');
  const saved=read(await (await download).path());
  assert.deepEqual(JSON.parse(saved),{...JSON.parse(resumed),name:'Copia54'});
  await sample('saved',{archive:true,dirty:false},saved);
  await click('tab-2');
  await sample('return-a',{dirty:true},first);
  await click('close-tab');
  await click('keep');
  await sample('keep',{dirty:true,tabs:3},first);
  await click('tab-3');
  await sample('return-b',{dirty:true},second);
  const checkStored=async()=>{
   const record=await page.evaluate(()=>window.db.read());
   report.stored??=[];
   report.stored.push({slot:record?.slotId?.split('-').at(-1),sha:sha(record.raw),at:record.savedAt});
   return record.raw===second.toString();
  };
  const deadline=Date.now()+12000;
  while(!await checkStored()&&Date.now()<deadline)await page.waitForTimeout(300);
  assert.ok(await checkStored(),'autosave commit');
  await page.close();
  await create();
  assert.ok(await checkStored(),'autosave restart');
  await click('recover');
  await sample('restore',{archive:false,rows:'1,pending,6.5,true,false',segments:0},second);
  await click('recalc');
  await page.waitForFunction(()=>window.probe.snapshot().includes('phase=done'));
  await sample('recalculated',{passes:73,points:146});
  const preview=Buffer.from(await page.evaluate(()=>Array.from(window.probe.preview())));
  assert.ok(preview.equals(read(root,'f3-08/native-classic/preview.bin')));
  report.preview=sha(preview);
  await click('close');
  await open(saved);
  await sample('copy-v54',{archive:true},saved);
  const pair=read(dir,'pair.ofcam');
  await open(pair);
  await sample('pair',{archive:true,dirty:false},pair);
  await click('setup-1');
  const switched=await sample('switched',{archive:true,dirty:true});
  const source=JSON.parse(pair);
  const selected=JSON.parse(switched);
  assert.equal(selected.activeConfigurationId,source.configurations[1].id);
  assert.deepEqual(selected.configurations,source.configurations);
  await click('close-tab');
  await click('discard-tab');
  await sample('discard',{archive:true,dirty:false},saved);
  await page.screenshot({path:join(folder,'tabs.png')});
  assert.deepEqual(report.errors,[]);
  report.passed=true;
 }catch(e){
  console.error(await page.evaluate(()=>window.probe?.snapshot()).catch(()=>null));
  if(!page.isClosed())await page.screenshot({path:join(folder,'failed.png')});
  throw e;
 }finally{
  fs.writeFileSync(join(folder,'report.json'),JSON.stringify(report,null,2));
  console.log(folder,report.passed,report.states.length);
  await context.close();
 }
}
(async()=>{
 const interactive=process.argv[2]==='--interactive';
 const modes=process.argv.slice(interactive?3:2);
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:!interactive});
 try{for(const mode of modes.length?modes:Object.keys(layouts))await exercise(browser,mode,interactive);}
 finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
