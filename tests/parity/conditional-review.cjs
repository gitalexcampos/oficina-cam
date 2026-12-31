// #131. Reference inspection only in isolated contexts. No hardware
// declaration, machine application, machining calculation or file output.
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
const root=resolve('artifacts/131'),out=join(root,'conditional-review'),dir=join(out,'reference');

const probe=process.argv.includes('--probe');
if(!probe){fs.mkdirSync(out,{recursive:true});fs.mkdirSync(dir);}
function pattern(){
 const {crc32,deflateSync}=require('node:zlib');
 function chunk(type,data){
  const out=Buffer.alloc(12+data.length);
  out.writeUInt32BE(data.length);out.write(type,4);data.copy(out,8);
  out.writeUInt32BE(crc32(out.subarray(4,-4)),out.length-4);
  return out;
 }
 const header=Buffer.alloc(13);header.writeUInt32BE(96);header.writeUInt32BE(64,4);header[8]=8;
 const raw=Buffer.alloc(97*64);
 for(let y=0;y<64;y++)for(let x=0;x<96;x++){
  const inside=x>8&&x<87&&y>8&&y<55;
  raw[y*97+x+1]=!inside?255:(x-48)**2+(y-32)**2<121?255:Math.floor((x-9)/20)*56;
 }
 return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),
  chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);
}

const png=pattern(),step=fs.readFileSync(resolve('tests/fixtures/closed-profile-hole.step'));
assert.equal(hash(step),'26ac05cd5bd938cbd4745b093ceb0ab9d279661eba00497c5e8628431782c9da');
const report={png:hash(png),step:hash(step),sha,bundle,script:hash(script),runs:[]};

async function run(browser,mode,route){
 const [width,height]=stages[mode],hasTouch=mode!=='classic';

 const ctx=await browser.newContext({viewport:{width,height},locale:'pt-BR',deviceScaleFactor:1,
  hasTouch,offline:true,serviceWorkers:'block',acceptDownloads:false});
 const record={mode,route,hasTouch,width,height,states:[],errors:[]};
 report.runs.push(record);
 let page;
 try{
  await ctx.addInitScript(()=>{delete window.showOpenFilePicker;delete window.showSaveFilePicker});
  page=await ctx.newPage();
  await ctx.route(/^https?:/i,r=>{record.errors.push('network');return r.abort()});
  page.on('pageerror',e=>record.errors.push(String(e)));
  page.on('download',d=>{record.errors.push('download');void d.cancel()});
  page.on('dialog',d=>{record.errors.push('dialog');void d.dismiss()});
  page.setDefaultTimeout(7500);
  const by=q=>page.locator(q).first();
  const allowed=['#startup-continue','#startup-open','.touch-project','.touch-more>.touch-trigger',
   '.ribbon [data-panel="library"]','.ribbon [data-panel="setup"]','#tab-machine','#machine-new',
   '#machine-rotary','#machine-a-chuck','#machine-a-jaws','#ribbon-model','.touch-ops .touch-trigger',
   '#workbench-operations [data-cam-help="drill"]','#tab-strategy','#tab-area','#step-drill-detection > summary',
   '#step-drill-list button','#step-drill-heights','#step-drill-cancel','#ribbon-four-axis','#workbench-continuous',
   '#ribbon-active-relief','#finish-open','#relief-accept','#finish-continue','#tree-model','#model-refresh','#relief-cancel'];
  record.actions=[];
  const hit=async q=>{
   assert.ok(allowed.includes(q));
   assert.deepEqual(record.errors,[]);
   record.actions.push([hasTouch?'tap':'click',q]);
   if(hasTouch)await by(q).tap();else await by(q).click();
  };
  const pick=async(q,name,mimeType,buffer)=>{
   const [picker]=await Promise.all([page.waitForEvent('filechooser',{timeout:12000}),hit(q)]);
   await picker.setFiles({name,mimeType,buffer});
  };
  async function capture(stage,ids,visible=[]){
   await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
   const state=await page.evaluate(ids=>{
    const el=id=>document.getElementById(id);
    const fields=ids.map(id=>{
     const e=el(id);if(!e)return {id,mounted:false};
     const {x,y,width,height}=e.getBoundingClientRect();
     return {id,mounted:true,box:[x,y,width,height],hit:!!width&&e.contains(document.elementFromPoint(x+width/2,y+height/2)),
      type:e.type,value:e.value,step:e.step,min:e.min,max:e.max,disabled:e.matches(':disabled'),checked:e.checked,
      options:e.options?Array.from(e.options,o=>[o.value,o.textContent,o.disabled]):null,
      label:e.labels?.[0]?.textContent.trim()?.slice(0,180),valid:e.validity?.valid,
      visible:e.checkVisibility({visibilityProperty:true})&&width>0&&height>0};
    });
    return {fields,projectRevision,projectDirty,focus:document.activeElement.id,size:model.size,
     format:projectSource?.format??null,sourceName:projectSource?.name??null,samples:projectSource?.relief?.samples??null,
     active:[!!worker,!!simActive,!!result,!!recalculationRun,entries.length],
     declarations:['machine-a-measured','finish-prepared','rotary-output-confirm'].filter(id=>el(id)?.checked),
     limits:['limitTopRef','limitTopOffset','limitBottomRef','limitBottomOffset'].map(id=>el(id)?.value),
     events:window.events131,dpr:devicePixelRatio,notice:el('step-drill-confirm-summary')?.textContent};
   },ids);
   console.log(route,mode,stage,state.fields.map(f=>[f.id,f.visible,f.hit,f.value,f.disabled].join(':')).join(' '));
   assert.deepEqual(state.active,[false,false,false,false,0]);
   assert.deepEqual(state.declarations,[]);
   assert.deepEqual(record.errors,[]);
   assert.equal(state.dpr,1);
   for(const id of visible)assert.ok(state.fields.some(e=>e.id===id&&e.hit&&e.visible),'not reachable: '+id);
   const file=[route,mode,stage].join('-')+'.png';
   if(!probe){
    const bytes=await page.screenshot({path:join(dir,file)});
    record.states.push({stage,...state,file,sha256:hash(bytes)});
   }
   return state;
  }
  await page.goto(pathToFileURL(app).href);
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
  await hit('#startup-continue');
  await by('#cam-boot').waitFor({state:'detached'});
  if(route==='legacy'){
   // Same fixture setup as tests/browser/image-layout-portable.cjs:68-81.
   // Only the detached serialization is changed. No assignment to the app.
   const legacy=await page.evaluate(()=>{
     const doc=captureProjectState();
     doc.modelName='legacy.png';
     doc.source={name:doc.modelName,format:'image',key:'previous-relief',size:123,lastModified:0,
      relief:{widthMM:80,reliefMM:3,baseMM:2,samples:129,invert:false}};
     return serializeProject(doc);
   });
   record.fixture=hash(legacy);
   await page.reload();
   await pick('#startup-open','legacy.ofcam','application/json',Buffer.from(legacy));
   await page.waitForFunction(()=>projectSource?.format==='image'&&!projectIOBusy);
  }
  await page.evaluate(()=>{
   window.events131=[];
   for(const k of ['click','change','input']) document.addEventListener(k,e=>{
     window.events131.push([k,e.target.closest('button,input,select,summary')?.id||e.target.tagName,e.isTrusted]);
   },true);
  });
  if(route==='machine'){
   if(hasTouch)await hit('.touch-more>.touch-trigger');
   await hit(hasTouch?'.ribbon [data-panel="library"]':'.ribbon [data-panel="setup"]');
   await hit('#tab-machine');
   await by('#machine-rotary').scrollIntoViewIfNeeded();
   const ids=['machine-a-jaws-gripDiameter','machine-a-measured','machine-a-chuck','machine-a-jaws'];
   await by('#machine-a-orientation').waitFor({state:'attached'});
   const first=await capture('sample',ids);
   assert.ok(!first.fields[0].visible&&first.fields[0].disabled);
   await hit('#machine-new');
   assert.equal(await by('#machine-rotary').isChecked(),false);
   await hit('#machine-rotary');
   for(const id of ['#machine-a-chuck','#machine-a-jaws'])if(!await by(id).isChecked())await hit(id);
   await by('#'+ids[0]).scrollIntoViewIfNeeded();
   const field=await capture('form',ids,[ids[0]]);
   assert.equal(field.fields[0].disabled,false);
   assert.deepEqual([first.fields[0].value,field.fields[0].value],['36','']);
   assert.equal(field.projectRevision,first.projectRevision);
  }else if(route==='step'){
   if(hasTouch&&!await by('#ribbon-model').isVisible())await hit('.touch-project');
   await pick('#ribbon-model','closed-profile-hole.step','application/octet-stream',step);
   await page.waitForFunction(()=>!!projectSource?.step&&!projectIOBusy,undefined,{timeout:20000});
   if(hasTouch)await hit('.touch-ops .touch-trigger');
   await hit('#workbench-operations [data-cam-help="drill"]');
   await hit('#tab-strategy');
   await by('#drillCycle').selectOption('simple');
   await hit('#tab-area');
   const summary='#step-drill-detection > summary';
   if(!await by('#step-drill-detection').evaluate(el=>el.open))await hit(summary);
   await by('#step-drill-list button').waitFor();
   assert.equal(await page.locator('#step-drill-list button').count(),1);
   await hit('#step-drill-list button');
   const ids=['step-drill-tip'];
   const before=await capture('selected',ids);
   await hit('#step-drill-heights');
   await by('#step-drill-confirm[open] #step-drill-tip').waitFor();
   const open=await capture('review',ids,ids);
   assert.ok(open.notice.includes('20.000')&&open.notice.includes('8.000'));
   assert.deepEqual([before.fields[0].visible,open.fields[0].value],[false,'-8']);
   await hit('#step-drill-cancel');
   await by('#step-drill-confirm').waitFor({state:'hidden'});
   const end=await capture('cancel',ids);
   assert.ok(before.limits.every(x=>x!==undefined&&x!==null));
   assert.deepEqual([end.limits,end.projectRevision,end.fields[0].visible],[before.limits,before.projectRevision,false]);
  }else if(route==='finish'){
   if(hasTouch&&!await by('#ribbon-four-axis').isVisible())await hit('.touch-project');
   await hit('#ribbon-four-axis');await hit('#workbench-continuous');
   if(hasTouch&&!await by('#ribbon-active-relief').isVisible())await hit('.touch-ops .touch-trigger');
   await hit('#ribbon-active-relief');
   await pick('#finish-open','bars.png','image/png',png);
   await by('#relief-width').fill('60');await by('#relief-range').fill('2.4');
   await by('[data-preset="tones"][aria-pressed="true"]').waitFor();
   await hit('#relief-accept');
   await by('#finish-stock-diameter').waitFor();
   await hit('#finish-continue');
   const ids=['finish-depth','finish-useRest','finish-restLimit','finish-prepasses','finish-preview','finish-view','finish-lines'];
   await by('#finish-strategy').waitFor({timeout:13000});
   await by('#finish-depth').scrollIntoViewIfNeeded();
   const form=await capture('depth',ids,[ids[0]]);
   assert.equal(+form.fields[0].value,2.4);
   assert.ok(form.fields.slice(1).every(f=>f.mounted&&!f.visible));
  }else if(route==='legacy'){
   if(hasTouch&&!await by('#tree-model').isVisible())await hit('.touch-project');
   await hit('#tree-model');
   const before=await capture('before',[]);
   assert.equal(before.samples,129);
   await pick('#model-refresh','legacy.png','image/png',png);
   const id='relief-samples';
   await by('#relief-samples').scrollIntoViewIfNeeded();
   const active=await capture('samples',[id],[id]);
   assert.equal(active.fields[0].value,'129');
   assert.deepEqual(active.fields[0].options.map(o=>+o[0]),[65,129,257]);
   await hit('#relief-cancel');
   await page.waitForFunction(()=>!projectIOBusy);
   const end=await capture('cancel',[]);
   assert.deepEqual([end.size,end.samples,end.projectRevision],[before.size,before.samples,before.projectRevision]);
  }
  assert.deepEqual(record.errors,[]);
  record.passed=true;
 }catch(e){
  console.error(route,mode,record.actions.at(-1),String(e).slice(0,550));
  if(probe)console.log(await page.evaluate(()=>[...document.querySelectorAll('dialog[open],#status,#project-message,#step-drill-status')].map(e=>e.id+' '+e.textContent.trim().slice(0,80))).catch(()=>[]));
  if(!probe)throw e;
  process.exitCode=1;
 }finally{await ctx.close()}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
 try{
  report.browser=browser.version();
  for(const route of ['machine','step','finish','legacy'])for(const mode of Object.keys(stages)){
    if(probe&&process.argv[3]&&process.argv[3]!==mode)continue;
    if(probe&&process.argv[4]&&process.argv[4]!==route)continue;
    await run(browser,mode,route);
  }
 }finally{
  await browser.close();
  if(!probe)fs.writeFileSync(join(dir,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 }
})().catch(e=>{console.error(e);process.exitCode=1});
