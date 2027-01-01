// @ts-check
// Disposable Edge profile. Only startup inputs and events cross into the editor.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {join,resolve}=require('node:path');
const {createHash}=require('node:crypto');
const {chromium}=require('playwright-core');
const {saveAssets}=require('../face-save-web.cjs');
const root=resolve('artifacts/131');
const dir=process.env.OFICINA_REGION_FIELDS;
const origin='http://127.0.0.1:18447';
const read=name=>fs.readFileSync(join(root,name));
const hash=data=>createHash('sha256').update(data).digest('hex');
const html=`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>html,body,canvas{width:100%;height:100%;margin:0;overflow:hidden;display:block}</style>
<canvas></canvas><script src="/face-open-host.js"></script>`;
const interactive=process.argv[2]==='--interactive';
const modes={classic:[1440,900],landscape:[1024,768],portrait:[768,1024]};
const copyHash='09bb77e1db5e9f105d70400233dad1e91a6ee7d1ec097e0e4c354d9d2d317dee';
const sourceHash='8019e9e329b7cd9b9e2f812f5446b579f692a78296b86984c749b10a4e469c08';

async function start({touch,gl,language}){
 if(gl)Object.defineProperty(navigator,'gpu',{value:undefined});
 const {default:init,BrowserCommand}=await import('/command_web.js');
 await init();
 const p=window.probe=new BrowserCommand();
 const load=async name=>new Uint8Array(await (await fetch('/'+name)).arrayBuffer());
 const files=['normal','bold','view','labels','project','semibold','symbols','cjk'];
 const [normal,bold,view,labels,project,semibold,symbols,cjk]=await Promise.all(files.map(load));
 p.start_client(language,cjk);
 await p.start(document.querySelector('canvas'),normal,bold,new Uint8Array(),touch,false,view,labels,project,semibold,symbols);
 window.installFaceOpenHost(p);
 (await import('/save-host.js')).startSaveHost(p);
}

const settle=page=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))));
async function exercise(browser,mode){
 const [width,height]=modes[mode];
 const touch=mode!=='classic';
 const folder=interactive?undefined:fs.mkdtempSync(join(dir,'web-'+mode+'-'));
 const write=(name,data)=>fs.writeFileSync(join(folder,name),data,{flag:'wx'});
 const project=read('project-oracle/sample/'+mode+'-before.ofcam');
 assert.equal(hash(project),sourceHash);
 const view=read('save-dock/'+mode+'.view');
 const oracle=read('save-dock/'+mode+'-draft.oracle');
 const edit=read('command/'+mode+'-edit.oracle');
 assert.equal(hash(oracle),JSON.parse(read('save-dock/report.json')).fixtures[mode].draft);
 const assets={...saveAssets(),'/':['text/html',html],'/view':['application/octet-stream',view],
  '/project':['application/octet-stream',project],'/command_web.js':['text/javascript',fs.readFileSync(join(dir,'command_web.js'))],
  '/command_web_bg.wasm':['application/wasm',fs.readFileSync(join(dir,'command_web_bg.wasm'))],
  '/face-open-host.js':['text/javascript',fs.readFileSync(join(__dirname,'../face-open-host.js'))]};
 for(const [id,file] of Object.entries({normal:'segoeui',bold:'segoeuib',semibold:'seguisb',symbols:'seguisym',labels:'arialbd',cjk:'msjh.ttc'})){
  assets['/'+id]=['font/ttf',fs.readFileSync(join(process.env.WINDIR,'Fonts',file.includes('.')?file:file+'.ttf'))];
 }
 const context=await browser.newContext({viewport:{width,height},hasTouch:touch,offline:true,locale:'pt-BR',
  deviceScaleFactor:1,acceptDownloads:true,serviceWorkers:'block'});
 const record={mode,build:hash(assets['/command_web_bg.wasm'][1]),view:hash(view),browser:browser.version(),states:[],errors:[]};
 let page;
 const events=[];
 const state=async()=>Object.fromEntries((await page.evaluate(()=>window.probe.snapshot())).split(';').map(k=>k.split('=')));
 const sample=async(label,check={},shot=false)=>{
  await settle(page);
  const info=await state();
  const message=await page.evaluate(()=>window.probe.message());
  const row={label,info,message};
  record.states.push(row);
  if(shot){
   const image=await page.screenshot();
   write(label+'.png',image);
   row.hash=hash(image);
  }
  assert.equal(info.fault,'',label);
  for(const [k,v] of Object.entries(check))assert.equal(info[k],String(v),label+' '+k);
  return info;
 };
 const target=async id=>page.evaluate(id=>Array.from(window.probe.target(id)),id);
 const pointer=async(x,y)=>touch?page.touchscreen.tap(x,y):page.mouse.click(x,y);
 const click=async id=>{
  await settle(page);
  const [x,y,w,h,enabled]=await target(id);
  assert.ok(w>0 && h>0 && x>0 && y>0 && x<width && y<height && enabled===1,id+' '+[x,y,w,h,enabled].join(','));
  events.push(id);
  await pointer(x,y);
  await settle(page);
 };
 const press=async key=>{events.push(key);await page.keyboard.press(key);await settle(page);};
 const field=async text=>{
  await click('diameter');
  await press('Control+a');
  await page.keyboard.type(text,{delay:32});
  await press('Tab');
 };
 const bytes=async key=>Buffer.from(await page.evaluate(key=>Array.from(window.probe[key]()),key));
 const match=async(name,expected)=>{
  const data=await bytes('preview');
  assert.ok(data.equals(expected),name+' preview '+hash(data));
  write(name+'.bin',data);
 };
 const defer=async hold=>{await page.evaluate(value=>window.probe.defer_delivery(value),hold);await settle(page);};
 async function newPage(){
  page=await context.newPage();
  page.setDefaultTimeout(11000);
  page.on('pageerror',e=>{record.errors.push(e.message);console.error(e.message.slice(0,400));});
  await page.goto(origin);
  await page.evaluate(start,{touch,gl:mode==='portrait',language:'pt'});
  await page.waitForFunction(()=>window.probe.snapshot().includes('phase=start'));
  const backend=await page.evaluate(()=>window.probe.state().split('|')[0]);
  assert.equal(backend,mode==='portrait'?'Gl':'BrowserWebGpu');
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
  record.backend=backend;
  record.gpu=await page.evaluate(()=>window.probe.gpu_details());
  assert.ok(record.gpu.includes(backend));
 }
 const open=async data=>{
  const [chooser]=await Promise.all([page.waitForEvent('filechooser'),click('open')]);
  assert.equal(await chooser.element().getAttribute('id'),'project-file');
  await chooser.setFiles({name:'Controle131.ofcam',mimeType:'application/json',buffer:data});
  await page.waitForFunction(()=>window.probe.open_phase()==='idle');
  await settle(page);
 };
 const operation=async key=>{
  if(touch || !(await target(key)).length)await click('operations');
  await click(key);
 };
 try{
  await context.route('**/*',r=>{
   const url=new URL(r.request().url());
   const asset=assets[url.pathname];
   if(url.origin===origin&&asset)return r.fulfill({contentType:asset[0],body:asset[1]});
   record.errors.push('unknown resource '+url.pathname);
   return r.abort();
  });
  await context.addInitScript(()=>{delete window.showOpenFilePicker;delete window.showSaveFilePicker;});
  await newPage();
  if(interactive){
   console.log('F3',mode,record.backend);
   await page.waitForEvent('close',{timeout:0});
   return;
  }
  if(mode==='classic'){
   for(const lang of ['en','es','de','it','fr','ru','tr','pl','zh-TW','pt']){
    await click('language');
    await click(lang);
    await sample('language-'+lang,{lang},lang==='zh-TW');
   }
  }
  await click('start');
  await sample('sample',{rows:'',tablet:touch},true);
  const api={mode,page,touch,width,height,events,click,press,field,operation,sample,state,target,match,bytes,edit,
   oracle,pointer,settle:()=>settle(page),defer,record,write};
  await require('./area.cjs')(api);
  await operation('face');
  await sample('editor',{phase:'editor',diameter:4});
  await click('tool');
  await field('1/0');
  await click('commit');
  await sample('refused-add',{phase:'tool',rows:'',focus:'commit',segments:0},true);
  assert.match(record.states.at(-1).message,/positivos/);
  await field('6,5');
  await sample('metric',{focus:'flutes',diameter:6.5},true);
  if(mode==='classic'){
   await page.setViewportSize({width:880,height:900});
   await page.waitForFunction(()=>window.probe.snapshot().includes('tablet=true'));
   await sample('narrow',{phase:'tool',tablet:true,diameter:6.5,focus:'flutes'});
   await page.setViewportSize({width,height});
   await page.waitForFunction(()=>window.probe.snapshot().includes('tablet=false'));
   await sample('wide',{phase:'tool',tablet:false,diameter:6.5,focus:'flutes'});
  }
  await defer(true);
  await click('calculate');
  await sample('working',{phase:'calculating'},true);
  await click('cancel');
  await defer(false);
  await sample('cancel-preview',{phase:'tool',stale:1,segments:0});
  await click('calculate');
  await sample('preview',{phase:'tool',passes:73,points:146,segments:293},true);
  await match('preview',oracle);
  await click('commit');
  await sample('added',{phase:'workspace',rows:'1,ready,6.5,true,true',segments:293},true);
  await match('added',oracle);
  await click('select1');
  await sample('hide',{rows:'1,ready,6.5,false,true',segments:0});
  await click('select1');
  await match('selected',oracle);
  const before=await bytes('project');
  await click('row1');
  await click('tool');
  await field('1/0');
  await click('calculate');
  await sample('refused-edit',{focus:'calculate',editing:1,segments:0},true);
  assert.match(record.states.at(-1).message,/positivos/);
  assert.ok(before.equals(await bytes('project')));
  await click('discard');
  await match('discarded',oracle);
  const downloads=[];
  page.on('download',d=>downloads.push(d));
  const name=async value=>{
   const dialog=page.waitForEvent('dialog');
   const action=click('save');
   const prompt=await dialog;
   assert.equal(prompt.type(),'prompt');
   if(value)await prompt.accept(value);
   else await prompt.dismiss();
   await action;
  };
  const version=(await state()).rev;
  await name('');
  await sample('cancel-name',{rev:version,focus:'save'});
  assert.equal(downloads.length,0);
  assert.ok(before.equals(await bytes('project')));
  await press('Shift+Tab');
  await sample('previous',{focus:'open'});
  await press('Tab');
  await sample('back',{focus:'save'});
  await name('Controle131');
  await page.waitForFunction(()=>window.probe.savePhase()==='recovered');
  const proof=await page.evaluate(()=>window.saveProof131);
  assert.ok(proof.recoverySaved && proof.notified && !proof.fileSaved);
  assert.equal(downloads.length,1);
  assert.equal(downloads[0].suggestedFilename(),'Controle131.ofcam');
  const copy=fs.readFileSync(await downloads[0].path());
  assert.equal(hash(copy),copyHash);
  write('Controle131.ofcam',copy);
  record.copy=hash(copy);
  await sample('saved',{dirty:false},true);
  assert.ok((await bytes('project')).equals(copy));
  await require('./variants.cjs')(api);
  await page.close();
  await newPage();
  const recovery=await page.evaluate(async slot=>{
   const {readProjectRecovery}=await import('/src/projects/project-persistence.js');
   const item=await readProjectRecovery(window,slot);
   if(!item || item.projectHandle || item.sourceHandle)throw Error('invalid recovery');
   return item.raw;
  },proof.slotId);
  assert.equal(hash(recovery),copyHash);
  record.recovery=hash(recovery);
  await click('start');
  if(touch)await click('project');
  await open(copy);
  await sample('reopened',{rows:'1,pending,6.5,true,false',segments:0},true);
  assert.ok((await bytes('project')).equals(copy));
  const invalid=JSON.parse(copy);
  invalid.operations[0].result={paths:[]};
  await open(Buffer.from(JSON.stringify(invalid)));
  await sample('refused-open',{rows:'1,pending,6.5,true,false',segments:0});
  assert.ok((await bytes('project')).equals(copy));
  await defer(true);
  await click('recalc');
  const startCam=await sample('busy',{phase:'recalculating'},true);
  for(const key of ['save','open','edit1','remove1','select1','recalc'])assert.equal((await target(key))[4],0,key);
  const [cx,cy]=await target('scene');
  await page.mouse.move(cx,cy);
  await page.mouse.down();
  await page.mouse.move(cx+65,cy+28,{steps:6});
  await page.mouse.up();
  await page.mouse.wheel(0,-80);
  const moved=await sample('navigated',{phase:'recalculating'},true);
  assert.notEqual(startCam.yaw,moved.yaw);
  assert.notEqual(startCam.zoom,moved.zoom);
  assert.ok(moved.dirty==='true'&&Number(moved.rev)>Number(startCam.rev));
  if(!touch){
   await click('bench');
   await sample('busy-menu',{menu:true});
   await press('Escape');
   await sample('busy-closed',{menu:false,focus:'cancel'});
   const [x,y]=await target('row1');
   await page.mouse.click(x,y,{button:'right'});
   await sample('busy-guard',{menu:true});
   assert.equal((await target('update'))[4],0);
   await press('Escape');
  }
  await press('Escape');
  await sample('escape',{focus:'cancel',phase:'recalculating'});
  await press('Enter');
  await defer(false);
  await sample('cancelled',{phase:'cancelled',stale:1,segments:0,rows:'1,pending,6.5,true,false'});
  await click('close');
  await click('recalc');
  await sample('done',{phase:'done',focus:'close',segments:293,passes:73,points:146},true);
  await match('recalculated',oracle);
  await click('close');
  await sample('returned',{focus:'model',rows:'1,ready,6.5,true,false'},true);
  await defer(true);
  await click('recalc');
  await click('cancel');
  await defer(false);
  await match('retained',oracle);
  await sample('retained',{stale:2,phase:'cancelled',segments:293});
  await click('close');
  const next=page.waitForEvent('download');
  await name('Vista131');
  await page.waitForFunction(()=>window.probe.savePhase()==='recovered');
  const rotated=fs.readFileSync(await (await next).path());
  const data=JSON.parse(rotated);
  const model=JSON.parse(copy);
  assert.equal(data.view.yaw,Number(moved.yaw));
  assert.equal(data.view.zoom,Number(moved.zoom));
  assert.deepEqual(data.operations,model.operations);
  assert.deepEqual(data.model,model.model);
  write('Vista131.ofcam',rotated);
  await open(rotated);
  await sample('restored-view',{dirty:false,yaw:moved.yaw,zoom:moved.zoom,segments:0,rows:'1,pending,6.5,true,false'});
  assert.ok((await bytes('project')).equals(rotated));
  assert.deepEqual(record.errors,[]);
  record.passed=true;
 }catch(e){
  console.error(mode,events.slice(-6),await state().catch(()=>null),e);
  if(!interactive&&page&&!page.isClosed())write('failure.png',await page.screenshot().catch(()=>Buffer.alloc(0)));
  throw e;
 }finally{
  if(!interactive)write('report.json',JSON.stringify(record,null,2)+'\n');
  console.log(folder,record.states.length,record.passed);
  await context.close();
 }
}

(async()=>{
 const requested=interactive?[process.argv[3]||'classic']:process.argv.slice(2);
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:!interactive});
 try{for(const mode of requested.length?requested:Object.keys(modes))await exercise(browser,mode);}
 finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
