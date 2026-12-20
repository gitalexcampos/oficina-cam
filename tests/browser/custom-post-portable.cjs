// Run after npm run portable with CAM_BROWSER and NODE_PATH as for controller-browser.cjs.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const {demoFaces}=await import('../../src/cam/2d/area.js');
 const {serializeProject}=await import('../../src/projects/project.js');
 const file=path.resolve('portable-output/Oficina-CAM.html'),html=pathToFileURL(file).href;
 const face={operation:'face',diameter:4,step:2,resolution:1,feed:800,plunge:150,rpm:10000,safe:6,depth:2,flute:25,
  allowance:0,tool:'flat',direction:'x',faceZ:0,faceExtension:1,facePattern:'zigzag',top:0,marginX:0,marginY:0};
 const ops=[face,{...face,operation:'parallel',tool:'ball',direction:'y',step:1.8}].map((parameters,i)=>({name:'Face '+(i+1),parameters,toolNumber:i+1,id:i+1,selected:true}));
 const sample=serializeProject({name:'Test',originalModel:demoFaces(),operations:ops,setup:{top:0},tools:[],rotation:[0,0,0],draft:{parameters:face,toolNumber:1,name:'T1'}});
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
 const errors=[];
 try{
 async function load(data,empty=false){
  const page=await browser.newPage({offline:true,acceptDownloads:true,viewport:{width:1440,height:900}});
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,350));});
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
  page.setDefaultTimeout(14500);
  if(empty)await page.addInitScript(()=>{
   localStorage.setItem('oficina-cam.custom-posts.v1','[]');
   localStorage.setItem('oficina-cam.custom-posts.defaults.v1','1');
  });
  await page.goto(html);
  await page.locator('#startup-continue').click();
  await page.evaluate(async raw=>{
   setLanguage('pt');
   const loaded=await openProjectFile(new File([raw],'Test.ofcam'));
   if(!loaded.ok)throw Error(loaded.message);
   await recalculateProgram();
   for(const e of entries)if(!e.result)throw Error(e.staleReason||e.name);
  },data);
  await page.locator('#recalc-dialog-close').click();
  await page.evaluate(()=>camWorkspace.open('output','output',{force:true}));
  return page;
 }
 async function output(page,ext){
  await page.click('#code');
  const text=await page.locator('#modalbody pre').innerText();
  await page.click('#close');
  const [download]=await Promise.all([page.waitForEvent('download'),page.click('#export')]);
  assert(download.suggestedFilename().endsWith('.'+ext));
  const nc=fs.readFileSync(await download.path(),'utf8').replaceAll('\r','');
  assert.equal(text.trim(),nc.trim());assert.match(nc,/M30/);return nc;
 }
 const page=await load(sample);
 assert.equal(await page.locator('#post-processor').inputValue(),'mach3');
 assert.equal(await page.locator('#post-processor [data-custom-profile]').count(),2);
 for(const name of ['fanuc-0i-mf-plus','sinumerik-828d']){
  const filename='examples/postprocessors/'+name+'.ofpost',p=JSON.parse(fs.readFileSync(filename,'utf8')).profile;
  await page.click('#custom-post-library');
  const option=page.locator('#ofpost-list option[value^="custom-"]').filter({hasText:p.name});
  await page.locator('#ofpost-list').selectOption(await option.getAttribute('value'));
  assert.equal(await page.locator('#ofpost-editor [data-field=name]').inputValue(),p.name);
  const id=await page.locator('#ofpost-list').inputValue();assert.match(id,/^custom-/);
  await page.click('#ofpost-tab-preview');
  await page.locator('#ofpost-sample').selectOption('arcs');
  if(process.env.CAM_SCREENSHOTS)await page.screenshot({path:'portable-output/'+name+'-preview.png'});
  await page.keyboard.press('Escape');
  await page.locator('#post-processor').selectOption(id);
  const nc=await output(page,p.extension);
  assert.match(nc,name==='sinumerik-828d'?/T="BALL_4"/:/T2 M06/);
  const saved=await page.evaluate(()=>serializeProject(captureProjectState()));
  assert(saved.includes('"postProfile"'));
  const other=await load(saved,true);
  assert.equal(await other.evaluate(()=>localStorage.getItem('oficina-cam.custom-posts.v1')),'[]');
  assert.equal(await other.locator('#post-processor').inputValue(),id);
  assert.equal(await output(other,p.extension),nc);
  await other.click('#custom-post-library');
  assert.equal(await other.locator('#ofpost-editor [data-field=name]').inputValue(),p.name);
  await other.close();console.log(name,p.extension,nc.length,'bytes, same output on empty library');
 }
 assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
