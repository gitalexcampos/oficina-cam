// F0 · Exercise detail swaps using the assembly-machining layout through startup-open.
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
const root=resolve('artifacts/131'),out=join(root,'region-parts'),dir=join(out,'reference');

const probe=process.argv.includes('--probe');
if(!probe){fs.mkdirSync(out,{recursive:true});fs.mkdirSync(dir);}
const report={sha,bundle,script:hash(script),runs:[]};

async function project(){
 const {demoFaces}=await import('../../src/cam/2d/area.js');
 const {serializeProject,parseProject}=await import('../../src/projects/project.js');
 const originalModel=demoFaces();
 const assembly={size:[96,88,12],selectedId:'i1',sources:[
   {id:'s1',name:'Repeated',source:null,model:originalModel},{id:'s2',name:'Separate',source:null,model:demoFaces()}],
   instances:[[3,3,0],[48,3,0],[22,46,0]].map((position,i)=>({
    id:'i'+(i+1),name:'Part '+(i+1),sourceId:i===2?'s2':'s1',rotation:[0,0,0],position}))};
 const raw=serializeProject({name:'Parts',modelName:'demo.stl',originalModel,assembly,
  setup:{marginX:0,marginY:0,originRef:'stock'},tools:[],operations:[],
  draft:{name:'Parede',toolNumber:2,parameters:{operation:'parallel',tool:'ball',areaMode:'stock'}}});
 assert.deepEqual(parseProject(raw).assembly,assembly);
 return Buffer.from(raw);
}

async function run(browser,mode,buffer){
 const [width,height]=stages[mode],hasTouch=mode!=='classic';
 const ctx=await browser.newContext({viewport:{width,height},locale:'pt-BR',deviceScaleFactor:1,
  hasTouch,offline:true,serviceWorkers:'block',acceptDownloads:false});
 const record={mode,hasTouch,width,height,states:[],errors:[]};
 report.runs.push(record);
 try{
  const page=await ctx.newPage();
  await page.addInitScript(()=>{delete window.showOpenFilePicker;});
  await ctx.route(/^https?:/i,r=>{record.errors.push('network');return r.abort()});
  page.on('pageerror',e=>record.errors.push(String(e)));
  page.on('download',d=>{record.errors.push('download');void d.cancel()});
  page.on('dialog',d=>{record.errors.push('dialog');void d.dismiss()});
  page.setDefaultTimeout(9000);
  const by=q=>page.locator(q).first();
  const hit=q=>hasTouch?by(q).tap():by(q).click();
  const select=async(id,value)=>{await by('#'+id).selectOption(value)};
  async function observe(stage){
   await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
   const data=await page.evaluate(()=>{
    const selector=document.getElementById('sim-region');
    const r=selector.getBoundingClientRect();
    const {stock,wholeView,plan,time}=sim;
    return {id:selector.value,options:[...selector.options].map(o=>[o.value,o.text]),
     hit:selector.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),rect:[r.x,r.y,r.width,r.height],
     bounds:stock.region??null,qualityHidden:document.getElementById('sim-quality-field').hidden,
     hintHidden:document.getElementById('sim-region-hint').hidden,clock:time,duration:plan.duration,
     camera:[zoom,panX,panY,document.getElementById('sim-view').value],
     saved:wholeView?[wholeView.zoom,wholeView.panX,wholeView.panY,wholeView.view]:null,
     busy:[!!worker,!!recalculationRun,simPlaying],open:simulationPanelOpen,dpr:devicePixelRatio};
   });
   console.log(mode,stage,JSON.stringify([data.id,data.bounds,data.camera,data.saved,data.duration,data.hit]));
   assert.deepEqual(record.errors,[]);
   assert.deepEqual(data.busy,[false,false,false]);
   assert.deepEqual([data.dpr,data.clock,data.open,data.hit],[1,0,true,true]);
   assert.equal(data.qualityHidden,!!data.id);
   assert.equal(data.hintHidden,!data.id);
   const file=mode+'-'+stage+'.png';
   const bytes=await page.screenshot(probe?{}:{path:join(dir,file)});
   record.states.push({stage,file,hash:hash(bytes),...data});
   return data;
  }
  await page.goto(pathToFileURL(app).href);
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
  const [chooser]=await Promise.all([page.waitForEvent('filechooser'),hit('#startup-open')]);
  assert.equal(await chooser.element().getAttribute('id'),'startup-file');
  await chooser.setFiles({name:'Parts.ofcam',mimeType:'application/json',buffer});
  await by('#cam-boot').waitFor({state:'detached'});
  await page.waitForFunction(()=>document.body.classList.contains('has-assembly'));
  if(hasTouch)await hit('.touch-ops .touch-trigger');
  await hit('#workbench-operations [data-cam-help="face"]');
  assert.equal(await by('#faceMultiPass').isChecked(),false);
  await hit('#generate');
  await page.waitForFunction(()=>['success','error'].includes(document.querySelector('#calculation-status').dataset.kind));
  record.info=await page.evaluate(()=>({
   message:document.getElementById('calculation-status').textContent.trim(),
   size:model.size,parts:model.assemblyParts.map(({id,name,min,max})=>({id,name,min,max})),
   tool:[result?.p.operation,result?.p.tool,result?.p.diameter],resultSize:result?.modelSize
  }));
  console.log(mode,JSON.stringify(record.info));
  assert.equal(await by('#calculation-status').getAttribute('data-kind'),'success');
  assert.deepEqual(record.info.size,[96,88,12]);
  assert.deepEqual(record.info.resultSize,record.info.size);
  assert.deepEqual(record.info.tool,['face','flat',4]);
  assert.match(record.info.message,/89 passes e 178 pontos/);
  const button='.ribbon [data-panel="simulation"]';
  if(hasTouch&&!await by(button).isVisible())await hit('.touch-sim>.touch-trigger');
  if(!await by(button).isVisible())await hit('button[aria-controls="ribbon-actions-menu"]');
  await hit(button);
  await by('#sim-speed').waitFor();
  await select('sim-view','model');
  if(!hasTouch){
    await by('#view').hover();
    await page.mouse.wheel(0,-120);
    await page.waitForFunction(()=>zoom!==1);
  }
  await by('#sim-region').scrollIntoViewIfNeeded();
  const start=await observe('before');
  assert.deepEqual(start.options,[['','Bloco inteiro'],...record.info.parts.map(({id,name},i)=>[id,(i+1)+' · '+name])]);
  assert.equal(start.camera[3],'model');
  assert.equal(start.id,'');
  assert.equal(start.bounds,null);
  assert.equal(start.saved,null);
  assert.equal(start.duration,340.40411048408487);
  const bounds={
   i1:{id:'i1',x0:1,x1:45,y0:1,y1:37},
   i2:{id:'i2',x0:46,x1:90,y0:1,y1:37},
   i3:{id:'i3',x0:20,x1:64,y0:44,y1:80}
  };
  for(const id of ['i1','i2','i3','']){
   await select('sim-region',id);
   const d=await observe(id||'returned');
   assert.equal(d.id,id);
   assert.deepEqual(d.bounds,bounds[id]??null);
   assert.deepEqual(d.options,start.options);
   assert.deepEqual(d.camera,id?[1,0,0,'stock']:start.camera);
   assert.deepEqual(d.saved,id?start.camera:null);
   assert.equal(d.duration,start.duration);
   if(id==='i1'){
    await select('sim-view','model');
    if(!hasTouch){
     await by('#view').hover();
     await page.mouse.wheel(0,120);
     await page.waitForFunction(()=>zoom!==1);
    }
    await by('#sim-region').scrollIntoViewIfNeeded();
    const moved=await observe('changed');
    assert.equal(moved.camera[3],'model');
    if(!hasTouch)assert.ok(moved.camera[0]<1 && start.camera[0]>1);
    assert.equal(moved.id,id);
    assert.equal(moved.duration,start.duration);
    assert.deepEqual(moved.saved,start.camera);
    assert.deepEqual(moved.bounds,d.bounds);
   }
  }
  assert.deepEqual(record.errors,[]);
  record.passed=true;
 }finally{await ctx.close()}
}
(async()=>{
 const buffer=await project();
 report.fixture=hash(buffer);
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
 try{
  report.browser=browser.version();
  for(const mode of Object.keys(stages))if(!probe||!process.argv[3]||process.argv[3]===mode)await run(browser,mode,buffer);
 }finally{await browser.close()}
 if(!probe)fs.writeFileSync(join(dir,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
})().catch(e=>{console.error(e);process.exitCode=1});
