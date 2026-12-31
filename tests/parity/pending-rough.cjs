// F0 #131. Disposable portable contexts only. No program, NC, generation,
// repeat, motion, simulation, or safety confirmation.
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
const root=resolve('artifacts/131'),out=join(root,'pending-rough'),dir=join(out,'reference');

const probe=process.argv.includes('--probe');
if(!probe){fs.mkdirSync(out,{recursive:true});fs.mkdirSync(dir);}
const report={sha,bundle,script:hash(script),runs:[]};

async function run(browser,mode,route){
 const [width,height]=stages[mode],hasTouch=mode!=='classic';

 const ctx=await browser.newContext({viewport:{width,height},locale:'pt-BR',deviceScaleFactor:1,
  hasTouch,offline:true,serviceWorkers:'block',acceptDownloads:false});
 const record={mode,route,hasTouch,width,height,states:[],errors:[]};
 report.runs.push(record);
 let recordPage;
 try{
  const page=recordPage=await ctx.newPage();
  await ctx.route(/^https?:/i,r=>{record.errors.push('network');return r.abort()});
  page.on('pageerror',e=>record.errors.push(String(e)));
  page.on('download',d=>{record.errors.push('download');void d.cancel()});
  page.on('dialog',d=>{record.errors.push('dialog');void d.dismiss()});
  page.setDefaultTimeout(7500);
  const by=q=>page.locator(q).first();
  const allowed=['#startup-continue','.touch-project','#ribbon-four-axis','#workbench-continuous',
     '.touch-ops .touch-trigger','#ribbon-active-rough','#finish-current','#save-operation','#ribbon-active-model','#tab-strategy'];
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
        value:e.value,min:e.min,max:e.max,step:e.step,valid:e.validity.valid,hidden:e.closest('label')?.hidden,
        label:e.labels?.[0]?.textContent.trim()||e.parentElement.textContent.trim().slice(0,240)};
      }
      const flags=['finish-prepared','machine-a-measured','rotary-output-confirm','estlcam-inch-confirm','post-retract-confirmed','post-estlcam-rpm'];
      return {fields:ids.map(read),entries:entries.map(e=>[e.name,e.selected,!!e.result,e.parameters?.rotaryFinish?.roughing]),mode:cylTrace.surface.operation(),status:document.getElementById('status').textContent,prepared:document.getElementById('finish-prepared')?.checked,
       busy:[!!worker,!!simActive,!!result,!!recalculationRun],confirm:flags.filter(id=>document.getElementById(id)?.checked),
       source:document.getElementById('project-unit').value,output:document.getElementById('output-unit').value,
       post:document.getElementById('post-processor').value,dpr:devicePixelRatio,
       repeatHidden:document.getElementById('rotary-repeats')?.hidden,
       focus:document.activeElement.id,events:window.events131};
    },ids);
    assert.deepEqual(data.busy,[false,false,false,false]);
    assert.deepEqual(data.confirm,[]);
    assert.equal(data.source,'mm');
    assert.equal(data.dpr,1);
    assert.deepEqual(record.errors,[]);
    const file=[route,mode,stage].join('-')+'.png';
    const bytes=await page.screenshot(probe?{}:{path:join(dir,file)});
    record.states.push({stage,file,hash:hash(bytes),...data});
    console.log(route,mode,stage,JSON.stringify([data.entries,data.fields.map(f=>[f.id,f.visible,f.hit,f.value,f.disabled]),data.output]));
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
  if(hasTouch&&!await by('#ribbon-four-axis').isVisible())await hit('.touch-project');
  await hit('#ribbon-four-axis');await hit('#workbench-continuous');
  async function operation(name){
   const q='#ribbon-active-'+name;
   if(hasTouch&&!await by(q).isVisible())await hit('.touch-ops .touch-trigger');
   await hit(q);await hit('#finish-current');
   await by('#finish-strategy').waitFor({state:'visible',timeout:10000});
   await page.waitForFunction(k=>cylTrace.surface.operation()===k,name);
  }
  const ids=['finish-useRest','finish-restLimit','finish-prepasses'];
  await operation('rough');
  const start=await observe('start',ids);
  assert.equal(start.mode,'rough');
  assert.equal(start.entries.length,0);
  assert.ok(start.fields.every(f=>!f.visible));
  await by('#operation-name').fill('R0');
  assert.equal(await by('#save-operation').isEnabled(),true);
  await hit('#save-operation');
  const pending=await observe('pending',ids);
  console.log('pending',pending.status);
  assert.deepEqual(pending.entries,[['R0',true,false,true]]);
  await operation('model');
  for(const id of ids){
   const field=by('#'+id);
   if(!await field.isVisible()&&await by('#tab-strategy').isVisible())await hit('#tab-strategy');
   await field.scrollIntoViewIfNeeded();
   const current=await observe(id,ids);
   assert.deepEqual(current.entries,pending.entries);
   const f=current.fields.find(x=>x.id===id);
   assert.ok(f.visible&&f.hit);
   if(id==='finish-useRest')assert.ok(f.disabled&&f.checked);
   if(id==='finish-restLimit')assert.equal(f.value,'2.5');
   if(id==='finish-prepasses')assert.equal(f.checked,false);
  }
  assert.deepEqual(record.errors,[]);
  record.passed=true;
 }catch(e){
  console.error(mode,record.actions.at(-1),String(e).slice(0,450));
  if(probe)console.log(await recordPage.evaluate(()=>[...document.querySelectorAll('dialog[open],#status,#finish-state,#finish-continue')].map(e=>e.id+' '+e.textContent.trim().slice(0,90)+' '+e.getBoundingClientRect().width)).catch(()=>[]));
  if(!probe)throw e;
  process.exitCode=1;
 }finally{await ctx.close()}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
 try{
  report.browser=browser.version();
  for(const mode of Object.keys(stages))if(!probe||!process.argv[3]||mode===process.argv[3])await run(browser,mode,'previous');
 }finally{
  await browser.close();
  if(!probe)fs.writeFileSync(join(dir,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 }
})().catch(e=>{console.error(e);process.exitCode=1});
