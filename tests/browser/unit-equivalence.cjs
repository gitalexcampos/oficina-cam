// Run after npm run build and npm run portable. No network outside loopback.
// CAM_UNITS_DIR optionally points to the four local .ofcam deliverables.
const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {pathToFileURL}=require('node:url');

(async()=>{
 const {pairs,referenceFile,recalculateReference}=await import('../helpers/unit-reference.mjs');
 const {programGcode}=await import('../../src/postprocessors/program.js');
 const {parseProject}=await import('../../src/projects/project.js');
 const {simulationTimingSummary}=await import('../../src/simulation/simulation.js');
 const {ncMotionRecords}=await import('../helpers/nc-test-parser.mjs');
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
 const site=path.resolve('site');
 const assets=new Map(fs.readdirSync(site,{withFileTypes:true})
  .filter(file=>file.isFile()&&/^[\w.-]+\.(js|html|wasm)$/.test(file.name))
  .map(file=>['/'+file.name,path.join(site,file.name)]));
 const server=http.createServer((request,response)=>{
  const file=assets.get(request.url==='/'?'/index.html':request.url);
  if(!file){
   response.writeHead(404);return response.end();
  }
  const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.wasm':'application/wasm'};
  response.writeHead(200,{'Content-Type':types[path.extname(file)]});
  fs.createReadStream(file).pipe(response);
 });
 try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const web='http://127.0.0.1:'+server.address().port+'/';
  const portable=pathToFileURL(path.resolve(process.env.CAM_PORTABLE||'portable-output/Oficina-CAM.html')).href;
  const byOutput=new Map();
  for(const [platform,url] of [['web',web],['portable',portable]]){
   for(const [display,output] of pairs){
    const name='Projeto-'+display+'-NC-'+output+'.ofcam';
    const raw=process.env.CAM_UNITS_DIR?fs.readFileSync(path.join(process.env.CAM_UNITS_DIR,name),'utf8'):referenceFile(display,output);
    const {project,program}=recalculateReference(raw);
    const page=await browser.newPage({locale:'en-US',offline:platform==='portable',viewport:{width:1440,height:900},acceptDownloads:true});
    const errors=[];
    page.setDefaultTimeout(30000);
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,350));});
    page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(web))errors.push(r.url());});
    page.on('dialog',d=>d.accept(d.type()==='prompt'?'Units':undefined));
    await page.addInitScript(()=>{delete window.showOpenFilePicker;delete window.showSaveFilePicker;});
    const by=id=>page.locator('#'+id),click=id=>by(id).click();
    async function download(id){
     const [file]=await Promise.all([page.waitForEvent('download'),click(id)]);
     return fs.readFileSync(await file.path(),'utf8');
    }
    try{
     await page.goto(url);await click('startup-continue');
     await by('project-file').setInputFiles({name,mimeType:'application/json',buffer:Buffer.from(raw)});
     await page.waitForFunction(()=>document.querySelectorAll('#program-list .operation-node').length===2);
     assert.equal(await by('project-unit').inputValue(),display);
     assert.equal(await by('output-unit').inputValue(),output);
     await by('program-recalculate').evaluate(el=>el.click());
     await click('recalc-dialog-close');
     assert.ok(await by('simulate-program').isEnabled(),await by('status').innerText());
     const duration=simulationTimingSummary(program,project.machine).duration;
     const estimate=await by('machining-estimate').innerText();
     assert.ok(estimate);
     await page.locator('.ribbon [data-panel=simulation]').first().click();
     await click('sim-end');
     await page.waitForFunction(()=>sim&&sim.kind==='done');
     const result=await page.evaluate(()=>({seconds:sim.plan.duration,removed:sim.stock.removed}));
     assert.equal(result.seconds,duration);
     assert.ok(result.removed>4900);
     const volume=await by('sim-volume').innerText();
     assert.match(volume,display==='in'?/in³/:/cm³/);
     await page.locator('.ribbon [data-panel=output]').first().click();
     for(let i=0;i<10;i++){
      await by('project-unit').selectOption(display==='mm'?'in':'mm');
      await by('project-unit').selectOption(display);
     }
     assert.equal(await by('output-unit').inputValue(),output);
     assert.equal(await by('machining-estimate').innerText(),estimate);
     assert.equal(await by('code').isEnabled(),true);
     await click('code');
     const preview=await page.locator('#modalbody pre').innerText();await click('close');
     const nc=(await download('export')).replaceAll('\r','').trim();
     assert.equal(nc,preview.replaceAll('\r','').trim());
     assert.match(nc,output==='mm'?/\bG21\b/:/\bG20\b/);
     const decoded=ncMotionRecords(nc.split('\n'));
     const expected=programGcode(program,{postProcessor:'mach3',outputUnit:output,language:'en'});
     assert.deepEqual(decoded,ncMotionRecords(expected.split('\n')));
     if(byOutput.has(output))assert.equal(nc,byOutput.get(output));
     else byOutput.set(output,nc);
     const saved=parseProject(await download('ribbon-project-save'));
     assert.deepEqual(saved.units,{display,output});
     assert.deepEqual(saved.originalModel,project.originalModel);
     for(const [i,op] of saved.operations.entries())for(const field of ['diameter','feed','step','depth','safe','meshTolerance','drillPeck','drillHoles']){
      assert.deepEqual(op.parameters[field],project.operations[i].parameters[field],field);
     }
     await page.locator('.operation-node').first().click();
     await click('tab-tool');
     const shown=id=>by(id).evaluate(el=>Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').get.call(el));
     for(const current of [display,display==='mm'?'in':'mm',display]){
      await by('project-unit').selectOption(current);
      assert.equal(Number(await shown('diameter')),current==='mm'?6.35:.25);
      assert.equal(Number(await shown('feed')),current==='mm'?1270:50);
      assert.equal(Number(await shown('meshTolerance')),current==='mm'?.0254:.001);
      assert.match(await by('mesh-result').textContent(),current==='mm'?/0\.0254 mm/:/0\.001 in/);
     }
     assert.deepEqual(errors,[]);
     console.log('PASS',platform,display,output,result,volume,estimate,decoded.moves.length);
    }catch(e){
     console.error({platform,display,output,status:await by('status').textContent(),errors});
     throw e;
    }finally{await page.context().close();}
   }
  }
 }finally{server.close();await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
