// F0 · Observe the optional measurement panel in a disposable profile.
// Synthetic project from safe-retract-browser.cjs:11–16. No machine, no NC,
// no value entered for zero, no safety declaration or external transfer.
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
const root=resolve('artifacts/131'),out=join(root,'retract-visibility'),dir=join(out,'reference');

const probe=process.argv.includes('--probe');
if(!probe){fs.mkdirSync(out,{recursive:true});fs.mkdirSync(dir);}
const report={sha,bundle,script:hash(script),runs:[]};

async function fixture(){
 const {demoFaces}=await import('../../src/cam/2d/area.js');
 const {serializeProject}=await import('../../src/projects/project.js');
 const {defaultMachineProfile}=await import('../../src/machines/machine-profile.js');
 const face={operation:'face',diameter:4,step:2,resolution:1,feed:800,plunge:150,rpm:10000,safe:6,depth:2,flute:25,
  allowance:0,tool:'flat',direction:'x',faceZ:0,faceExtension:1,facePattern:'zigzag',top:0,marginX:0,marginY:0};
 const machine={...defaultMachineProfile(),name:'CNC XYZ',retractReference:{minZ:-150,maxZ:0,parkZ:-4,storedZ:-5,
  parkXY:{minX:-200,maxX:200,minY:-200,maxY:200,x:-55,y:43}}};
 const project=serializeProject({name:'Position',originalModel:demoFaces(),setup:{top:0},machine,tools:[],rotation:[0,0,0],
  operations:[{id:1,name:'Face',parameters:face,toolNumber:1,selected:true}],draft:{parameters:face,toolNumber:1,name:'T1'}});
 return Buffer.from(project);
}
async function run(browser,mode,route){
 const [width,height]=stages[mode],hasTouch=mode!=='classic';

 const ctx=await browser.newContext({viewport:{width,height},locale:'pt-BR',deviceScaleFactor:1,
  hasTouch,offline:true,serviceWorkers:'block',acceptDownloads:false});
 const record={mode,route,hasTouch,width,height,states:[],errors:[]};
 report.runs.push(record);
 try{
  const page=await ctx.newPage();
  await page.addInitScript(()=>{delete window.showOpenFilePicker;});
  await ctx.route(/^https?:/i,r=>{record.errors.push('network');return r.abort()});
  page.on('pageerror',e=>record.errors.push(String(e)));
  page.on('download',d=>{record.errors.push('download');void d.cancel()});
  page.on('dialog',d=>{record.errors.push('dialog');void d.dismiss()});
  page.setDefaultTimeout(7500);
  const by=q=>page.locator(q).first();
  const allowed=['#startup-continue','.touch-project','#ribbon-project-open','#program-recalculate',
     '#recalc-dialog-close','.ribbon [data-panel="output"]','#post-retract-panel > summary','#post-retract-measure'];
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
       safe:document.getElementById('post-retract-safe').textContent,
       method:document.getElementById('post-retract-method').value,
       warning:document.getElementById('post-retract-unmeasured').textContent,
       warningHidden:document.getElementById('post-retract-unmeasured').hidden,
       message:document.getElementById('calculation-status').textContent.trim(),
       focus:document.activeElement.id,events:window.events131};
    },ids);
    assert.equal(data.busy[0]||data.busy[1]||data.busy[3],false);
    assert.equal(data.post,'mach3');
    assert.match(data.safe,/Z6\.000/);
    assert.equal(data.fields[2].checked,false);
    assert.equal(data.fields[1].value,'');
    assert.ok(!data.events.some(row=>['post-retract-confirmed','code','export'].includes(row[1])));
    assert.deepEqual(data.confirm,[]);
    assert.equal(data.source,'mm');
    assert.equal(data.dpr,1);
    assert.deepEqual(record.errors,[]);
    const file=[route,mode,stage].join('-')+'.png';
    const bytes=await page.screenshot(probe?{}:{path:join(dir,file)});
    record.states.push({stage,file,hash:hash(bytes),...data});
    console.log(route,mode,stage,JSON.stringify([data.entries,data.fields.map(f=>[f.id,f.visible,f.hit,f.value,f.checked,f.disabled]),data.method,data.warningHidden]));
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
  const tree=async()=>{if(hasTouch&&!await by('.project-tree').isVisible())await hit('.touch-project')};
  await tree();
  const [chooser]=await Promise.all([page.waitForEvent('filechooser'),hit('#ribbon-project-open')]);
  assert.equal(await chooser.element().getAttribute('id'),'project-file');
  const buffer=await fixture();
  record.fixture=hash(buffer);
  await chooser.setFiles({name:'Position.ofcam',mimeType:'application/json',buffer});
  await by('.program-row').waitFor({state:'attached'});
  await tree();
  await hit('#program-recalculate');
  await by('#recalc-dialog[data-state=done]').waitFor();
  await hit('#recalc-dialog-close');
  await page.waitForFunction(()=>document.querySelector('.program-row')?.dataset.state==='ready');
  await hit('.ribbon [data-panel="output"]');
  const method=by('#post-retract-method');
  if(!await method.isVisible())await hit('#post-retract-panel > summary');
  await method.scrollIntoViewIfNeeded();
  const ids=['post-retract-measure','post-retract-zero','post-retract-confirmed'];
  const before=await observe('default',ids);
  assert.equal(before.method,'clearanceHeight');
  assert.ok(before.fields.every(f=>!f.visible));
  assert.equal(await by('#post-retract-method option[value="G53"]').isDisabled(),false);
  const choose=async value=>{
    await method.selectOption(value);
    record.actions.push(['select','#post-retract-method',value]);
  };
  await choose('G53');
  for(const id of [ids[0],ids[2]]){
    await by('#'+id).scrollIntoViewIfNeeded();
    const state=await observe(id,ids);
    assert.equal(state.method,'G53');
    assert.equal(state.fields[0].checked,false);
    assert.ok(state.fields.find(f=>f.id===id).hit);
    assert.ok(!state.fields[1].visible&&state.fields[1].disabled);
    assert.ok(!state.warningHidden&&state.warning.includes('Sem uma medição'));
  }
  await hit('#post-retract-measure');
  await by('#post-retract-zero').scrollIntoViewIfNeeded();
  const shown=await observe('optional',ids);
  assert.ok(shown.fields[0].checked&&shown.warningHidden);
  assert.ok(shown.fields[1].hit&&shown.fields[1].visible&&!shown.fields[1].disabled);
  await hit('#post-retract-measure');
  const off=await observe('off',ids);
  assert.ok(!off.fields[0].checked&&off.fields[1].disabled&&!off.warningHidden);
  await choose('clearanceHeight');
  const end=await observe('end',ids);
  assert.equal(end.method,before.method);
  assert.ok(end.fields.every(f=>!f.visible));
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
  for(const mode of Object.keys(stages))if(!probe||!process.argv[3]||mode===process.argv[3])await run(browser,mode,'retract');
 }finally{await browser.close()}
 if(!probe)fs.writeFileSync(join(dir,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
})().catch(e=>{console.error(e);process.exitCode=1});
