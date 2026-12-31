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
const root=resolve('artifacts/131'),out=join(root,'exposure-xyz'),dir=join(out,'reference');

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
  const allowed=['#startup-continue','.ribbon [data-panel="output"]','.touch-project',
     '#ribbon-four-axis','#workbench-indexed','#rotary-apply','.touch-ops .touch-trigger',
     '#workbench-operations [data-cam-help="face"]','#save-operation','#operations-folder',
     '#rotary-repeats details > summary'];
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
        value:e.value,min:e.min,max:e.max,step:e.step,valid:e.validity.valid,
        label:e.labels?.[0]?.textContent.trim()||e.parentElement.textContent.trim().slice(0,240)};
      }
      const flags=['rotary-output-confirm','estlcam-inch-confirm','post-retract-confirmed','post-estlcam-rpm'];
      return {fields:ids.map(read),entries:entries.map(e=>[e.name,e.selected,!!e.result]),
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
  if(route==='units'){
   await hit('.ribbon [data-panel="output"]');
   assert.equal(await by('#post-processor').inputValue(),'mach3');
   await by('#post-processor').selectOption('estlcam');
   record.actions.push(['select','#post-processor','estlcam']);
   const ids=['estlcam-inch-confirm'];
   const before=await observe('metric',ids);
   assert.deepEqual([before.post,before.output,before.fields[0].visible,before.fields[0].disabled],['estlcam','project',false,true]);
   assert.equal(await by('#output-unit option[value="in"]').isDisabled(),false);
   await by('#output-unit').selectOption('in');
   record.actions.push(['select','#output-unit','in']);
   await by('#estlcam-inch-confirm').scrollIntoViewIfNeeded();
   const after=await observe('inch',ids);
   const [field]=after.fields;
   assert.deepEqual([after.entries,after.output,after.post,field.visible,field.hit,field.checked,field.disabled],[[],'in','estlcam',true,true,false,false]);
   await by('#output-unit').selectOption('project');
   record.actions.push(['select','#output-unit','project']);
   const end=await observe('restored',ids);
   assert.deepEqual([end.entries,end.output,end.fields[0].visible,end.fields[0].disabled],[[],'project',false,true]);
  }else{
   if(hasTouch&&!await by('#ribbon-four-axis').isVisible())await hit('.touch-project');
   await hit('#ribbon-four-axis');await hit('#workbench-indexed');
   await hit('#rotary-apply');
   await by('#rotary-dock').waitFor({state:'attached'});
   if(hasTouch)await hit('.touch-ops .touch-trigger');
   await hit('#workbench-operations [data-cam-help="face"]');
   assert.equal(await by('#rotary-multiple').isChecked(),false);
   const ids=['rotary-count','rotary-pitch'];
   const start=await observe('initial',ids);
   assert.deepEqual([start.entries,start.repeatHidden],[[],true]);
   await by('#operation-name').fill('F0');
   record.actions.push(['fill','#operation-name','F0']);
   assert.ok(await by('#save-operation').isEnabled());
   await hit('#save-operation');
   const pending=await observe('pending',ids);
   assert.deepEqual(pending.entries,[['F0',true,false]]);
   if(hasTouch&&!await by('#rotary-repeats').isVisible()&&await by('.touch-project').isVisible())await hit('.touch-project');
   const summary='#rotary-repeats details > summary';
   if(!await by(summary).isVisible()&&await by('#operations-folder').isVisible())await hit('#operations-folder');
   await hit(summary);
   await by('#rotary-count').scrollIntoViewIfNeeded();
   const open=await observe('open',ids);
   const [count,pitch]=open.fields;
   assert.deepEqual(open.entries,pending.entries);
   assert.deepEqual([count.value,count.min,count.max,pitch.value],['4','2','20','90']);
   assert.ok(open.fields.every(f=>f.visible&&f.hit));
   await hit(summary);
   const closed=await observe('closed',ids);
   assert.deepEqual(closed.entries,pending.entries);
   assert.ok(closed.fields.every(f=>!f.visible));
  }
  assert.deepEqual(record.errors,[]);
  record.passed=true;
 }catch(e){
  console.error(route,mode,record.actions.at(-1),String(e).slice(0,280));
  if(!probe)throw e;
  process.exitCode=1;
 }finally{await ctx.close()}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
 try{
  report.browser=browser.version();
  for(const route of ['units','indexed'])for(const mode of Object.keys(stages))await run(browser,mode,route);
 }finally{
  await browser.close();
  if(!probe)fs.writeFileSync(join(dir,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 }
})().catch(e=>{console.error(e);process.exitCode=1});
