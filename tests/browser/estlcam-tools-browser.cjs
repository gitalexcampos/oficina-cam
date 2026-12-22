// Run joint-program.test.mjs with JOINT_DEMOS pointing at a local QA directory.
// Use that directory as argv[2]. Set CAM_PORTABLE for the offline counterpart.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const {createDevServer}=await import('../../scripts/development/serve.mjs');
 const dir=path.resolve(process.argv[2]),html=process.env.CAM_PORTABLE;
 const server=html?null:createDevServer();
 if(server)await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
  const page=await browser.newPage({offline:!!html,viewport:{width:1440,height:900},acceptDownloads:true});
  const errors=[],by=id=>page.locator('#'+id);
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
  page.setDefaultTimeout(12000);
  await page.goto(html?pathToFileURL(html).href:'http://127.0.0.1:'+server.address().port);
  await by('startup-continue').click();
  await by('project-file').setInputFiles(path.join(dir,'Macho-limitado.ofcam'));
  await page.locator('#program-list .operation-node').first().waitFor();
  await by('program-recalculate').evaluate(b=>b.click());
  await by('recalc-dialog-close').click();
  await page.locator('button[data-panel="output"]').first().click();
  const select=by('post-processor'),change=by('post-estlcam-change'),outputs=by('post-estlcam-output'),rpm=by('post-estlcam-rpm');
  await select.selectOption('estlcam');
  assert.equal(await change.inputValue(),'off');
  await by('code').click();
  const files=by('nc-file-preview');
  await files.waitFor();
  assert.deepEqual((await files.locator('option').allTextContents()).map(name=>name.split('-').slice(0,2).join('-')),['01-T1','02-T42']);
  for(const index of [0,1]){
   await files.selectOption({index});
   const preview=await page.locator('#modalbody pre').textContent();
   assert.doesNotMatch(preview,/^M6 /m);
   assert.match(preview,/^M5$/m);
   if(index)assert.equal(preview.match(/HEAD CLEAR.+\)\nM00\nG0 Z6\.000/g)?.length,2);
  }
  await by('close').click();
  for(const mode of ['v12','legacy']){
   await change.selectOption(mode);
   await outputs.selectOption('both');
   await rpm.check();
   await by('post-estlcam-change-note').waitFor();
   assert.match(await by('post-estlcam-change-note').textContent(),/Experimental M6/);
   if(mode==='v12')await page.screenshot({path:path.join(dir,'estlcam-tools.png')});
   await by('code').click();
   const preview=await page.locator('#modalbody pre').textContent();
   await by('close').click();
   const [download]=await Promise.all([page.waitForEvent('download'),by('export').click()]);
   const text=fs.readFileSync(await download.path(),'utf8').replaceAll('\r','');
   assert.equal(text,preview);
   assert.deepEqual(text.match(/^M6 .+$/gm),mode==='v12'?['M6 T1','M6 T42']:['M6 (T1)','M6 (T42)']);
   assert.equal(text.match(/HEAD CLEAR.+\)\nM00\nG0 Z6\.000/g)?.length,2);
   assert.equal(text.match(/^M8\nM10$/gm)?.length,2);
   assert.equal(text.match(/ RPM BEFORE RESUMING\)\nM00/g)?.length,2);
  }
  await select.selectOption('grbl');
  assert.equal(await change.isVisible(),false);
  await select.selectOption('estlcam');
  assert.equal(await change.inputValue(),'off');
  assert.equal(await outputs.inputValue(),'off');
  assert.equal(await rpm.isChecked(),false);
  assert.deepEqual(errors,[]);
  console.log('PASS Estlcam · limited roughing + dovetail, split by default, M6 formats, exits, preview/download and reset');
 }finally{await browser?.close();server?.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
