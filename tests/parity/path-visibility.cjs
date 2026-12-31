// F0 only. The collector reads the current front buffer without drawing or
// forcing a resize. Independent screenshots also include the tablet overlays.
'use strict';
const fs = require('node:fs');
const {join, resolve, dirname} = require('node:path');
const {pathToFileURL} = require('node:url');
const {createHash} = require('node:crypto');
const {execFileSync} = require('node:child_process');
const assert = require('node:assert/strict');
const {chromium} = require('playwright-core');
const {PNG} = require(join(dirname(require.resolve('playwright-core/package.json')), 'lib/utilsBundle.js'));
const sha = 'fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const hash = b => createHash('sha256').update(b).digest('hex');
const app = resolve('portable-output/Oficina-CAM.html');
const bundle = hash(fs.readFileSync(app));
assert.equal(bundle,'39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49');
execFileSync('git',['diff','--quiet',sha,'--','src','scripts/build','package.json','package-lock.json'],{windowsHide:true});
const base = resolve('artifacts/131');
const dir = join(base,'path-visibility/reference');
const read = (file, digest) => {
  const data = fs.readFileSync(file);
  assert.equal(hash(data),digest,file);
  return data;
};
const controls = [
  ['default-face/reference','9ce2afb77b64a6a6b2aab7ad08d2686b43f2dd8497267f58271745e6a08153ca'],
  ['add-reference/measured','e26d16d179f22c9349ed0d82a40d803e2a4ec11cccbc3c67031a36be6db43b89']
];
const report = {sha,bundle,script:hash(fs.readFileSync(__filename)),controls,runs:[]};
const modes = {landscape:[1024,768],portrait:[768,1024],classic:[1440,900]};

// Count sufficiently saturated green and yellow pixels throughout the viewport.
// This is a color signature, not a segmentation oracle. Include tool-only
// controls, spatial bounds, raw PNGs and hashes to expose unrelated markers.
function pixels(image, rect) {
  const {data,width,height} = PNG.sync.read(image);
  const [x,y,w,h] = rect || [0,0,width,height];
  let green=0,yellow=0;
  const bounds=[width,height,-1,-1];
  const rgba=createHash('sha256');
  const left=Math.max(0,Math.round(x)),right=Math.min(width,Math.round(x+w));
  for(let j=Math.max(0,Math.round(y));j<Math.min(height,Math.round(y+h));j++){
    rgba.update(data.subarray((j*width+left)*4,(j*width+right)*4));
    for(let i=left;i<right;i++){
      const index=(j*width+i)*4;
      const r=data[index],g=data[index+1],b=data[index+2];
      if(g>=158 && g-r>=55 && g-b>=38){
        green++;
        bounds[0]=Math.min(bounds[0],i);
        bounds[1]=Math.min(bounds[1],j);
        bounds[2]=Math.max(bounds[2],i);
        bounds[3]=Math.max(bounds[3],j);
      }
      if(r>=155 && g>=125 && r>=g && g-b>=50)yellow++;
    }
  }
  return {green,yellow,bounds:green?bounds:null,rgba:rgba.digest('hex'),hash:hash(image)};
}

function previous(mode,d) {
  const [source,digest]=controls[d===4?0:1];
  const prior=JSON.parse(read(join(base,source,'report.json'),digest));
  assert.equal(prior.sha,sha);
  const run=prior.runs.find(r=>r.variant===mode);
  assert.ok(run.passed);
  const result={};
  for(const [id,stage] of (d===4?[['draft','draft'],['saved','saved']]:[['draft','after'],['saved','added']])){
    const meta=(run.stages||run.records).find(x=>x.stage===stage);
    const root=join(base,source,mode+'-'+stage);
    const record=JSON.parse(read(root+'.json',meta.json||meta.digest));
    const rect=d===4?record.controls.view.box:record.state.view;
    result[id]={rect,...pixels(read(root+'.png',meta.png),rect)};
  }
  return result;
}

// Arm before clicking so a slower Playwright tap cannot swallow the first
// two frames. The origin is the first ready DOM state after the trusted click.
function arm({stage,selector}) {
  const view=document.getElementById('view');
  const series=window.pathSeries131={frames:[]};
  const ready=()=>{
    if(stage==='draft')return !!result?.paths?.length && !worker;
    if(stage==='saved')return entries.length===1 && !!document.querySelector('.program-row[data-state=ready]');
    if(stage==='project')return document.body.dataset.dock==='tree';
    if(stage==='closed')return document.body.dataset.dock!=='tree';
    return true;
  };
  function start() {
    series.start=performance.now();
    const sample=label=>{
      const elapsed=performance.now()-series.start;
      const box=view.getBoundingClientRect();
      const visible=visibleToolpathResults();
      const paths=visible.map(r=>({
        diameter:r.p.diameter,rows:r.paths.length,points:r.paths[0].length,
        first:r.paths[0][0],last:r.paths[0].at(-1)
      }));
      const state={elapsed,rect:[box.x,box.y,box.width,box.height],size:[view.width,view.height],
        panel:camWorkspace.getViewState().panel,dock:document.body.dataset.dock??null,hidden:document.hidden,
        showPath:document.getElementById('showpath').checked,renderer:view.dataset.pathRenderer??null,
        preparation:view.dataset.pathPreparation??null,selected:entries[0]?.selected??null,
        selectedOperationId,entryPoints:entries[0]?.result?.paths[0]?.length??0,draftPending,
        draftPoints:result?.paths?.[0]?.length??0,paths,worker:!!worker,sim:!!simActive,
        offline:!navigator.onLine,handle:!!projectFileHandle,autosave:projectAutosaveEnabled,
        revision:projectRevision,dpr:devicePixelRatio};
      const data=view.toDataURL('image/png');
      series.frames.push({label,state,data});
    };
    requestAnimationFrame(()=>requestAnimationFrame(()=>sample('2f')));
    if(stage!=='tool'){
      setTimeout(()=>sample('250ms'),250);
      setTimeout(()=>sample('1500ms'),1500);
    }
  }
  if(!selector){start();return;}
  document.querySelector(selector).addEventListener('click',e=>{
    series.trusted=e.isTrusted;
    series.clickAt=performance.now();
    const check=()=>{
      if(!ready())return;
      observer.disconnect();
      start();
    };
    const observer=new MutationObserver(check);
    observer.observe(document.body,{childList:true,subtree:true,attributes:true});
    queueMicrotask(check);
  },{once:true,capture:true});
}

async function run(browser,mode,d) {
  const [width,height]=modes[mode],touch=mode!=='classic';
  const record={mode,d,width,height,prior:previous(mode,d),errors:[],network:0,observations:[]};
  report.runs.push(record);
  const context=await browser.newContext({viewport:{width,height},hasTouch:touch,deviceScaleFactor:1,
    locale:'pt-BR',offline:true,serviceWorkers:'block',acceptDownloads:false});
  try {
    await context.route(/^https?:/i,r=>{record.network++;return r.abort();});
    const page=await context.newPage();
    page.setDefaultTimeout(15000);
    page.on('pageerror',e=>record.errors.push(String(e).slice(0,120)));
    page.on('download',file=>{record.errors.push('download');void file.cancel();});
    page.on('dialog',dialog=>{record.errors.push('dialog');void dialog.dismiss();});
    page.on('filechooser',()=>record.errors.push('picker'));
    const click=async selector=>{
      const b=page.locator(selector).first();
      if(touch)await b.tap();else await b.click();
    };
    async function measure(stage,selector) {
      await page.evaluate(arm,{stage,selector});
      if(selector)await click(selector);
      const images=[];
      const count=stage==='tool'?1:3;
      for(let i=0;i<count;i++){
        await page.waitForFunction(n=>window.pathSeries131.frames.length>n,i,{timeout:9000});
        const begin=await page.evaluate(()=>performance.now()-window.pathSeries131.start);
        const image=await page.screenshot();
        const end=await page.evaluate(()=>performance.now()-window.pathSeries131.start);
        images.push({image,begin,end});
      }
      const series=await page.evaluate(()=>window.pathSeries131);
      if(selector)assert.equal(series.trusted,true);
      for(const [i,{state,label,data}] of series.frames.entries()){
        const prefix=[mode,d===4?'4':'65',stage,label].join('-');
        const canvas=Buffer.from(data.split(',')[1],'base64');
        const {image,begin,end}=images[i];
        fs.writeFileSync(join(dir,prefix+'-canvas.png'),canvas,{flag:'wx'});
        fs.writeFileSync(join(dir,prefix+'.png'),image,{flag:'wx'});
        const row={stage,label,prefix,clickToReady:selector?series.start-series.clickAt:null,
          state,canvas:pixels(canvas),screen:{begin,end,...pixels(image,state.rect)}};
        record.observations.push(row);
        assert.deepEqual([state.dpr,state.offline,state.sim,state.handle,state.autosave],[1,true,false,false,false]);
      }
      console.log(mode,d,stage,record.observations.slice(-count).map(v=>
        [v.label,Math.round(v.state.elapsed),v.state.paths.length,v.state.renderer,v.canvas.green,v.screen.green].join('/')).join(' '));
    }
    await page.goto(pathToFileURL(app).href);
    await click('#startup-continue');
    await page.locator('#cam-boot').waitFor({state:'detached'});
    if(touch)await click('.touch-ops .touch-trigger');
    await click('#workbench-operations [data-cam-help="face"]');
    await click('#tab-tool');
    if(d!==4){
      await click('#diameter');
      await page.keyboard.press('Control+a');
      await page.keyboard.type('6,5');
      await page.keyboard.press('Tab');
    }
    assert.equal(await page.locator('#diameter').inputValue(),String(d));
    await page.evaluate(()=>document.fonts.ready.then(()=>true));
    await measure('tool');
    await measure('draft','#generate');
    await measure('saved','#save-operation');
    if(touch){
      await measure('project','.touch-project');
      await measure('closed','.touch-collapse');
    }
    assert.equal(record.network,0);
    assert.deepEqual(record.errors,[]);
    record.passed=true;
  } catch(error) {
    record.failure=String(error).slice(0,280);
    console.error(record.failure,record.errors);
    process.exitCode=1;
  } finally {
    await context.close();
    fs.writeFileSync(join(dir,mode+'-'+(d===4?'4':'65')+'.json'),JSON.stringify(record,null,2)+'\n',{flag:'wx'});
  }
}

(async()=>{
  for (const mode of Object.keys(modes)) for(const d of [4,6.5]) previous(mode,d);
  fs.mkdirSync(dirname(dir),{recursive:true});
  fs.mkdirSync(dir);
  const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--disable-background-networking']});
  try {
    report.browser=browser.version();
    for(const mode of Object.keys(modes))for(const d of [4,6.5]){
      await run(browser,mode,d);
      if(!report.runs.at(-1).passed)return;
    }
  } finally {
    await browser.close();
    fs.writeFileSync(join(dir,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
  }
})().catch(e=>{console.error(String(e.stack).slice(0,560));process.exitCode=1;});
