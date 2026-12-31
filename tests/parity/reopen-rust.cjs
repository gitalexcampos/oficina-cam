// Open only the known synthetic Ø6.5 copy emitted by the Rust fixture.
// No other project may be used here. No G-code file or download is created.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {join,resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const {createHash}=require('node:crypto');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright-core');
const hash=v=>createHash('sha256').update(v).digest('hex');
const read=name=>fs.readFileSync(name);
const json=file=>JSON.parse(read(file).toString());
const root='artifacts/131';
const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const label=process.argv[2]||'measured';
assert.match(label,/^[a-z0-9_-]+$/);
const dest=join(root,'rust-reopen',label);
const app=resolve('portable-output/Oficina-CAM.html');
const bundle=hash(read(app));
assert.equal(bundle,'39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49');
execFileSync('git',['diff','--exit-code',sha,'--','src','scripts/build','package.json','package-lock.json']);
const file=join(root,'project-oracle/candidate/classic-opened.ofcam');
const copy=read(file);
const project=hash(copy);
assert.equal(project,'09bb77e1db5e9f105d70400233dad1e91a6ee7d1ec097e0e4c354d9d2d317dee');
const original=join(root,'project-oracle/sample/report.json');
assert.equal(hash(read(original)),'2470cfc4e5e839dc21f517d41e8f405cc49d389e4b70eee648bd349da525cb08');
const setup=json(original);
const ordered=v=>Array.isArray(v)?v.map(ordered):v&&typeof v==='object'?
 Object.fromEntries(Object.keys(v).sort().map(k=>[k,ordered(v[k])])):v;
const manifest={sha,bundle,project,runs:[]};
async function run(browser,{mode,width,height,touch,records}){
 const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,locale:'pt-BR',hasTouch:touch,
  acceptDownloads:false,serviceWorkers:'block',offline:true});
 const page=await ctx.newPage(),errors=[];
 page.setDefaultTimeout(15000);
 page.on('pageerror',e=>errors.push(String(e)));
 page.on('download',d=>{errors.push('unexpected download');void d.cancel()});
 await page.addInitScript(()=>{delete window.showOpenFilePicker;delete window.showSaveFilePicker});
 const click=async q=>touch?page.locator(q).first().tap():page.locator(q).first().click();
 async function tree(){if(touch&&!await page.locator('.project-tree').isVisible())await click('.touch-project')}
 const result={mode,width,height,touch,states:[]};
 async function state(stage){
  const target=records.find(r=>r.stage===stage);
  const data=await page.evaluate(()=>({
   offline:!navigator.onLine,raw:serializeProject(captureProjectState()),
   rows:[...document.querySelectorAll('.program-row')].map(el=>el.dataset.state),
   entries:entries.map(e=>({id:e.id,diameter:e.parameters.diameter,paths:e.result?.paths?.length??0})),
   stats:['passes','points'].map(k=>document.getElementById(k).textContent),
   focus:document.activeElement.id
  }));
  assert.equal(hash(data.raw),project);
  delete data.raw;
  for(const key of Object.keys(data))assert.deepEqual(data[key],target[key],stage+' '+key);
  const image=await page.screenshot({path:join(dest,mode+'-'+stage+'.png')});
  result.states.push({stage,...data,png:hash(image)});
 }
 try{
  const ref=json(join(root,'ref-'+mode,'report.json'));
  assert.equal(ref.project,project);assert.equal(ref.app,bundle);
  assert.deepEqual(read(join(root,'ref-'+mode,'demo.ofcam')),copy);
  await page.goto(pathToFileURL(app).href);
  await click('#startup-continue');
  await page.locator('#cam-boot').waitFor({state:'detached'});
  await tree();
  const [dialog]=await Promise.all([page.waitForEvent('filechooser'),click('#ribbon-project-open')]);
  assert.equal(await dialog.element().getAttribute('id'),'project-file');
  await dialog.setFiles({name:'Controle131.ofcam',mimeType:'application/json',buffer:copy});
  await page.locator('.program-row').first().waitFor({state:'attached'});
  await tree();await page.locator('#program-recalculate').waitFor();
  await state('opened');
  await click('#program-recalculate');
  await page.locator('#recalc-dialog[data-state=done]').waitFor();
  await click('#recalc-dialog-close');
  await page.waitForFunction(()=>document.querySelector('.program-row')?.dataset.state==='ready');
  await state('recalculated');
  // Existing diameter.cjs:99–115 reference-side validation. Never send output.
  const data=await page.evaluate(async()=>{
   const item=entries[0], checked=await checkedOutputTarget(false);
   return {paths:item.result.paths,parameters:item.parameters,
    bytes:Array.from(new Uint8Array(await checked.blob.arrayBuffer()))};
  });
  const output={paths:hash(JSON.stringify(data.paths)),count:data.paths.length,
   params:hash(JSON.stringify(ordered(data.parameters))),nc:hash(Buffer.from(data.bytes)),bytes:data.bytes.length};
  assert.deepEqual(output,ref.before);
  assert.deepEqual(output,ref.after);
  result.control=output;
  assert.deepEqual(errors,[]);
  manifest.runs.push(result);
  console.log(mode,result.states.map(s=>s.rows.join()).join(' -> '),output.bytes,output.nc);
 }finally{await ctx.close()}
}
(async()=>{
 assert.ok(!fs.existsSync(dest),'use a new label');
 fs.mkdirSync(dest,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
 manifest.browser=browser.version();
 try{for(const info of setup.runs)await run(browser,info)}
 finally{await browser.close()}
 assert.equal(manifest.runs.length,3);
 assert.equal(hash(read(file)),project);
 const report=JSON.stringify(manifest,null,2)+'\n';
 fs.writeFileSync(join(dest,'report.json'),report,{flag:'wx'});
 console.log('report',hash(report));
})().catch(e=>{console.error(String(e.stack).slice(0,560));process.exitCode=1});
