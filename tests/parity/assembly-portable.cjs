// F0 · Public portable entry, no CAD bridge and no simulated Tauri globals.
// A synthetic assembly with persisted provenance must stay embedded offline.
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
const root=resolve('artifacts/131'),out=join(root,'assembly-portable'),dir=join(out,'reference');

const probe=process.argv.includes('--probe');
if(!probe){fs.mkdirSync(out,{recursive:true});fs.mkdirSync(dir);}
const report={sha,bundle,script:hash(script),runs:[]};

async function fixture(){
 const {photoBlock}=await import('../../src/images/photo-vcarve.js');
 const {serializeProject,parseProject}=await import('../../src/projects/project.js');
 const originalModel=photoBlock(20,10,4);
 const source={key:'stl-1',name:'original.stl',size:684,lastModified:42,solidcraftOrigin:true,
   solidcraft:{documentId:'session',bodyId:'s1',documentName:'Fixture',bodyName:'Plate',revision:1,automatic:false}};
 const assembly={size:[120,80,32],selectedId:'i1',sources:[{id:'s1',name:'Original',model:originalModel,source}],
  instances:[{id:'i1',sourceId:'s1',name:'Original',position:[1,2,3],rotation:[0,0,0]},
    {id:'i2',sourceId:'s1',name:'Cópia',position:[30.125,4,2.5],rotation:[0,0,90]}]};
 const raw=serializeProject({name:'Painel',modelName:source.name,originalModel,source,assembly,
   setup:{marginX:3,marginY:1,originRef:'stock'},tools:[],operations:[],
   draft:{name:'Parede',toolNumber:2,parameters:{operation:'parallel',tool:'ball',areaMode:'faces',areaFaces:[0,1]}}});
 const parsed=parseProject(raw);
 assert.deepEqual(parsed.assembly,assembly);
 return Buffer.from(raw);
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
  const allowed=['#startup-open','.touch-project','#tree-setup','#tab-stock','button[data-instance="i2"]'];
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
      return {fields:ids.map(read),dpr:devicePixelRatio,desktop:!!getDesktop(),
        cadButton:!!document.getElementById('asm-cad'),browserHidden:document.getElementById('asm-browser').hidden,
        panelHidden:document.getElementById('asm-linked').hidden,
        panelVisible:document.getElementById('asm-name').getBoundingClientRect().width>0,
        parts:assembly.instances.map(i=>[i.id,i.sourceId,i.name]),selection:assembly.selectedId,
        linked:assembly.sources.map(s=>[s.id,s.source?.solidcraft?.bodyId,s.source?.solidcraft?.automatic]),
        busy:[!!worker,!!simActive,!!result,!!recalculationRun],entries:entries.length};
    },ids);
    assert.deepEqual(data.busy,[false,false,false,false]);
    assert.equal(data.dpr,1);
    assert.equal(data.entries,0);
    assert.deepEqual([data.desktop,data.cadButton,data.browserHidden,data.panelHidden],[false,false,true,true]);
    assert.ok(data.fields.every(f=>!f.visible&&!f.hit));
    assert.deepEqual(data.linked,[['s1','s1',false]]);
    assert.deepEqual(data.parts,[['i1','s1','Original'],['i2','s1','Cópia']]);
    assert.deepEqual(record.errors,[]);
    const file=[route,mode,stage].join('-')+'.png';
    const bytes=await page.screenshot(probe?{}:{path:join(dir,file)});
    record.states.push({stage,file,hash:hash(bytes),...data});
    console.log(mode,stage,data.selection,data.panelVisible,data.fields.map(f=>[f.id,f.visible,f.checked]));
    return data;
  }
  await page.goto(pathToFileURL(app).href);
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
  const [chooser]=await Promise.all([page.waitForEvent('filechooser'),hit('#startup-open')]);
  assert.equal(await chooser.element().getAttribute('id'),'startup-file');
  const buffer=await fixture();
  record.fixture=hash(buffer);
  await chooser.setFiles({name:'Painel.ofcam',mimeType:'application/json',buffer});
  await by('#cam-boot').waitFor({state:'detached'});
  await page.waitForFunction(()=>document.body.classList.contains('has-assembly'));
  const ids=['asm-new-auto','asm-auto'];
  await observe('embedded',ids);
  if(hasTouch&&!await by('#tree-setup').isVisible())await hit('.touch-project');
  await hit('#tree-setup');
  await hit('#tab-stock');
  await by('#asm-name').scrollIntoViewIfNeeded();
  const fixed=await observe('fixed',ids);
  assert.equal(fixed.panelVisible,true);
  assert.equal(fixed.selection,'i1');
  const next='button[data-instance="i2"]';
  if(hasTouch&&!await by(next).isVisible())await hit('.touch-project');
  await hit(next);
  await page.waitForFunction(()=>assembly?.selectedId==='i2');
  const copy=await observe('copy',ids);
  assert.equal(copy.selection,'i2');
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
  for(const mode of Object.keys(stages))if(!probe||!process.argv[3]||mode===process.argv[3])await run(browser,mode,'assembly');
 }finally{await browser.close()}
 if(!probe)fs.writeFileSync(join(dir,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
})().catch(e=>{console.error(e);process.exitCode=1});
