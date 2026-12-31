// F0 · Montagem XYZ de exemplo. Simulação estática no portátil offline, sem saída de máquina.
'use strict';
const fs=require('node:fs');
const {join,resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const {createHash}=require('node:crypto');
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const hash=b=>createHash('sha256').update(b).digest('hex');
const app=resolve('portable-output/Oficina-CAM.html');
const bundle=hash(fs.readFileSync(app));
assert.equal(bundle,'39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49');
execFileSync('git',['diff','--quiet',sha,'--','src','scripts/build','package.json','package-lock.json'],{windowsHide:true});
const script=fs.readFileSync(__filename,'utf8').replace(/^\uFEFF/,'').replaceAll('\r\n','\n');
assert.equal(script,script.trimEnd()+'\n');
const stages={classic:[1440,900],landscape:[1024,768],portrait:[768,1024]};
const root=resolve('artifacts/131'),out=join(root,'stock-region'),dir=join(out,'reference');

const probe=process.argv.includes('--probe');
if(!probe){fs.mkdirSync(out,{recursive:true});fs.mkdirSync(dir);}
const report={sha,bundle,script:hash(script),runs:[]};

async function run(browser,mode,route){
 const [width,height]=stages[mode],hasTouch=mode!=='classic';

 const ctx=await browser.newContext({viewport:{width,height},locale:'pt-BR',deviceScaleFactor:1,
  hasTouch,offline:true,serviceWorkers:'block',acceptDownloads:false});
 const record={mode,route,hasTouch,width,height,states:[],errors:[]};
 report.runs.push(record);
 try{
  const page=await ctx.newPage();
  await ctx.route(/^https?:/i,r=>{record.errors.push('network');return r.abort()});
  page.on('pageerror',e=>record.errors.push(String(e)));
  page.on('download',d=>{record.errors.push('download');void d.cancel()});
  page.on('dialog',d=>{record.errors.push('dialog');void d.dismiss()});
  page.setDefaultTimeout(7500);
  const by=q=>page.locator(q).first();
  const allowed=['#startup-continue','.ribbon [data-panel="simulation"]','.touch-project',
     '#tree-setup','#tab-stock','#generate','.touch-ops .touch-trigger',
     '#workbench-operations [data-cam-help="face"]','.touch-sim>.touch-trigger',
     'button[aria-controls="ribbon-actions-menu"]'];
  record.actions=[];
  const hit=async q=>{
   assert.ok(allowed.includes(q));
   assert.deepEqual(record.errors,[]);
   record.actions.push([hasTouch?'tap':'click',q]);
   if(hasTouch)await by(q).tap();else await by(q).click();
  };
  async function observe(stage,ids){
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
    const data=await page.evaluate(ids=>{
      function read(id){
       const e=document.getElementById(id),r=e.getBoundingClientRect();
       const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
       return {id,type:e.type,visible:e.checkVisibility({visibilityProperty:true})&&r.width>0&&r.height>0,
        hit:e.contains(hit),box:[r.x,r.y,r.width,r.height],disabled:e.disabled,checked:e.checked,
        value:e.value,min:e.min,max:e.max,step:e.step,valid:e.validity.valid,options:[...e.options].map(o=>[o.value,o.text]),
        label:e.labels?.[0]?.textContent.trim()||e.parentElement.textContent.trim().slice(0,240)};
      }
      const flags=['rotary-output-confirm','estlcam-inch-confirm','post-retract-confirmed','post-estlcam-rpm'];
      return {fields:ids.map(read),entries:entries.map(e=>[e.name,e.selected,!!e.result]),
       busy:[!!worker,!!simActive,!!result,!!recalculationRun],confirm:flags.filter(id=>document.getElementById(id)?.checked),
       source:document.getElementById('project-unit').value,output:document.getElementById('output-unit').value,
       post:document.getElementById('post-processor').value,dpr:devicePixelRatio,
       snapshot:{qualityHidden:document.getElementById('sim-quality-field').hidden,
        hintHidden:document.getElementById('sim-region-hint').hidden,
        region:sim?.stock?.region?.id??'',bounds:sim?.stock?.region??null,clock:sim?.time??null,duration:sim?.plan?.duration??null,
        camera:[zoom,panX,panY,document.getElementById('sim-view').value]},
       parts:model?.assemblyParts?.map(part=>[part.id,part.name]),panel:simulationPanelOpen,sim:!!sim,playing:simPlaying,
       message:document.getElementById('calculation-status').textContent.trim(),
       focus:document.activeElement.id,events:window.events131};
    },ids);
    assert.equal(data.busy[0],false);assert.equal(data.busy[3],false);assert.equal(data.playing,false);
    assert.deepEqual(data.confirm,[]);
    assert.equal(data.source,'mm');
    assert.equal(data.dpr,1);
    assert.deepEqual(record.errors,[]);
    const file=[route,mode,stage].join('-')+'.png';
    const bytes=await page.screenshot(probe?{}:{path:join(dir,file)});
    record.states.push({stage,file,hash:hash(bytes),...data});
    console.log(route,mode,stage,JSON.stringify([data.entries,data.fields.map(f=>[f.id,f.visible,f.hit,f.value,f.disabled]),data.message,data.fields[0].options,data.panel,data.sim,data.playing,data.snapshot]));
    return data;
  }
  await page.goto(pathToFileURL(app).href);
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
  await hit('#startup-continue');
  await by('#cam-boot').waitFor({state:'detached'});
  await page.evaluate(()=>{
   window.events131=[];
   for(const k of ['click','change','input']) document.addEventListener(k,e=>{
     window.events131.push([k,e.target.closest('button,input,select,summary')?.id||e.target.tagName,e.isTrusted]);
   },true);
  });
   if(hasTouch&&!await by('#tree-setup').isVisible())await hit('.touch-project');
   await hit('#tree-setup');
   await hit('#tab-stock');
   await by('#assembly-mode').selectOption('fixed');
   record.actions.push(['select','#assembly-mode','fixed']);
   await by('#asm-name').waitFor({state:'attached'});
   const ids=['sim-region'];
   const start=await observe('fixed',ids);
   assert.deepEqual(start.entries,[]);
   assert.equal(start.parts.length,1);
   if(hasTouch)await hit('.touch-ops .touch-trigger');
   await hit('#workbench-operations [data-cam-help="face"]');
   assert.equal(await by('#faceMultiPass').isChecked(),false);
   await hit('#generate');
   await page.waitForFunction(()=>['success','error'].includes(document.querySelector('#calculation-status').dataset.kind));
   const done=await observe('calculated',ids);
   assert.equal(await by('#calculation-status').getAttribute('data-kind'),'success');
   const button='.ribbon [data-panel="simulation"]';
   if(hasTouch&&!await by(button).isVisible())await hit('.touch-sim>.touch-trigger');
   if(!await by(button).isVisible())await hit('button[aria-controls="ribbon-actions-menu"]');
   await hit(button);
   await by('#sim-speed').waitFor();
   if(await by('#sim-region').isVisible())await by('#sim-region').scrollIntoViewIfNeeded();
   const opened=await observe('panel',ids);
   assert.deepEqual([opened.panel,opened.sim,opened.playing],[true,true,false]);
   const [[part,name]]=start.parts;
   assert.deepEqual(opened.fields[0].options,[['','Bloco inteiro'],[part,'1 · '+name]]);
   assert.equal(opened.snapshot.qualityHidden,false);
   assert.equal(opened.snapshot.hintHidden,true);
   assert.equal(opened.snapshot.clock,0);
   assert.ok(opened.snapshot.duration>0);
   assert.equal(opened.fields[0].value,'');
   assert.deepEqual(opened.parts,start.parts);
   assert.equal(opened.fields[0].hit,true);
   assert.equal(opened.fields[0].visible,true);
   assert.equal(start.fields[0].visible,false);
   assert.equal(done.fields[0].visible,false);
   assert.equal(opened.snapshot.duration,221.7826870151464);
   await by('#sim-view').selectOption('model');
   record.actions.push(['select','#sim-view','model']);
   if(!hasTouch){
     await by('#view').hover();
     await page.mouse.wheel(0,-120);
     record.actions.push(['wheel','#view',-120]);
     await page.waitForFunction(()=>zoom!==1);
   }
   await by('#sim-region').scrollIntoViewIfNeeded();
   const before=await observe('model',ids);
   assert.equal(before.snapshot.camera[3],'model');
   for(const value of [part,'']){
     await by('#sim-region').selectOption(value);
     record.actions.push(['select','#sim-region',value]);
     const view=await observe(value?'detail':'whole',ids);
     assert.equal(view.snapshot.clock,0);
     assert.equal(view.snapshot.duration,opened.snapshot.duration);
     assert.equal(view.snapshot.qualityHidden,!!value);
     assert.equal(view.snapshot.hintHidden,!value);
     assert.deepEqual(view.snapshot.camera,value?[1,0,0,'stock']:before.snapshot.camera);
     assert.equal(view.snapshot.region,value);
     assert.deepEqual(view.snapshot.bounds,value?{id:part,x0:0,x1:72,y0:0,y1:72}:null);
     assert.equal(view.fields[0].value,value);
     assert.deepEqual(view.entries,opened.entries);
     assert.deepEqual(view.parts,start.parts);
   }
   assert.deepEqual(record.errors,[]);
   record.passed=true;
 }catch(e){
  console.error(route,mode,record.actions.at(-1),String(e).slice(0,280));
  process.exitCode=1;
  if(!probe)throw e;
 }finally{await ctx.close()}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
 try{
  report.browser=browser.version();
  for(const mode of Object.keys(stages))if(!probe||!process.argv[3]||process.argv[3]===mode)await run(browser,mode,'region');
 }finally{await browser.close()}
 if(!probe)fs.writeFileSync(join(dir,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
})().catch(e=>{console.error(e);process.exitCode=1});
