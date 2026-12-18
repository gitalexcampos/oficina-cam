// Usage: node tests/browser/vector-portable.cjs <portable/test output directory>.
// Requires playwright-core and Chromium, or CAM_BROWSER pointing to Edge/Chrome.
const {chromium}=require('playwright-core'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
 const page=await browser.newPage({viewport:{width:1620,height:990}}),out=path.resolve(process.argv[2]),saved=path.join(out,'Exemplo-Entalhe.ofcam'),errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});page.on('dialog',d=>d.accept(d.type()==='prompt'?'Ensaio Entalhe':undefined));
 await page.addInitScript(()=>{delete window.showSaveFilePicker;delete window.showOpenFilePicker});page.setDefaultTimeout(10000);
 const $=id=>page.locator('#'+id);
 try{
 await page.goto(pathToFileURL(path.join(out,'Oficina-CAM.html')).href);
 assert.equal(await $('startup-language').inputValue(),'en');assert.match(await page.locator('[data-op="vcarve"]').innerText(),/V-Carve/);
 await $('startup-language').selectOption('es');await page.waitForFunction(()=>document.querySelector('[data-op="vcarve"]').textContent.includes('Tallado en V'));await $('startup-language').selectOption('pt');await $('startup-continue').click();
 await $('file').setInputFiles(path.resolve(__dirname,'../fixtures/vcarve/Letra-O.dxf'));await $('dxf-accept').click();
 await page.locator('button[data-cam-help="vcarve"]').filter({visible:true}).first().click();
 await page.waitForFunction(()=>operation==='vcarve');assert.equal(await $('tool').inputValue(),'vbit');
 await $('tab-area').click();await $('pick-dxf-profile').click();
 async function pick(x,y){const p=await page.evaluate(([x,y])=>{const b=canvas.getBoundingClientRect(),q=faceProjection([x,y,0]);return [q[0]+b.x,q[1]+b.y]},[x,y]);await page.mouse.click(...p);}
 await pick(10,10);assert.equal(await page.evaluate(()=>dxfProfileIds.length),0);assert.match(await $('status').innerText(),/furo/);
 await pick(18,10);assert.deepEqual(await page.evaluate(()=>dxfProfileIds),[0]);assert.match(await $('area-summary').innerText(),/Furos preservados · 1/);
 await $('pick-dxf-profile').click();await $('generate').click();await page.waitForFunction(()=>result?.vcarve?.holes===1);
 await page.screenshot({path:path.join(out,'Regiao-Entalhe.png')});await $('save-operation').click();await page.waitForFunction(()=>entries.length===1);
 const download=page.waitForEvent('download');await $('ribbon-project-save').click();await (await download).saveAs(saved);
 await page.reload();assert.equal(await $('startup-language').inputValue(),'pt');const open=page.waitForEvent('filechooser');await $('startup-open').click();await (await open).setFiles(saved);await page.waitForFunction(()=>entries[0]?.parameters.operation==='vcarve');
 await page.locator('.operation-node').first().click();await page.waitForFunction(()=>editingId!==null);
 assert.deepEqual(await page.evaluate(()=>dxfProfileIds),[0]);await page.evaluate(()=>{const el=document.getElementById('depth');el.value='1.5';el.dispatchEvent(new Event('input',{bubbles:true}));});
 await $('generate').click();await page.waitForFunction(()=>result?.vcarve&&result.p.depth===1.5);await $('save-operation').click();await page.waitForFunction(()=>entries[0]?.parameters.depth===1.5);
 const save=page.waitForEvent('download');await $('ribbon-project-save').click();await (await save).saveAs(saved);
 async function downloadNC(name){
  const ready=page.waitForEvent('download');await page.evaluate(()=>document.getElementById('export-program').click());
  const file=path.join(out,name);await (await ready).saveAs(file);
  const expected=await page.evaluate(()=>Array.from(programGcodeLines(createProgram(entries),{language:'pt'})).join('\n'));
  assert.equal(fs.readFileSync(file,'utf8').replaceAll('\r','').trim(),expected.trim());
 }
 await downloadNC('Entalhe-Mach3.nc');
 await page.evaluate(()=>{camWorkspace.open('simulation',undefined,{force:true});showProgram();});await $('sim-inspect').click();await page.waitForFunction(()=>sim?.kind==='done',null,{timeout:90000});
 assert.ok(await page.evaluate(()=>sim.stock.removed>0));await $('sim-material').selectOption('walnut');assert.equal(await $('sim-material').inputValue(),'walnut');await page.screenshot({path:path.join(out,'Simulacao-Entalhe.png')});
 await $('file').setInputFiles(path.resolve(__dirname,'../fixtures/vcarve/Logo.dxf'));await $('dxf-accept').click();
 await page.locator('button[data-cam-help="vcarve"]').filter({visible:true}).first().click();await $('tab-area').click();await $('pick-dxf-profile').click();await pick(5,5);
 await page.waitForFunction(()=>dxfProfileIds.length===1);await $('pick-dxf-profile').click();
 await page.evaluate(()=>{for(const [id,value] of [['depth',3],['tipDiameter',.8]]){const el=document.getElementById(id);el.value=value;el.dispatchEvent(new Event('input',{bubbles:true}));}});
 await $('generate').click();await page.waitForFunction(()=>result?.vcarve?.tipLimited&&result.vcarve.peakDepth>result.vcarve.minDepth);
 assert.match(await $('vcarve-result').innerText(),/Largura máxima varrida/);
 await page.screenshot({path:path.join(out,'Cantos-Entalhe.png')});
 await $('save-operation').click();await page.waitForFunction(()=>entries[0]?.parameters.tipDiameter===.8);
 const logo=page.waitForEvent('download');await $('ribbon-project-save').click();await (await logo).saveAs(path.join(out,'Logo-Entalhe.ofcam'));
 await downloadNC('Entalhe-Logo-Mach3.nc');
 assert.deepEqual(errors,[]);console.log('PASS Edge: DXF region and preserved hole, operation, project save/reopen/edit, Mach3 and wood simulation, EN default and PT preference.');
 }catch(e){console.error(await page.evaluate(()=>[document.querySelector('#status')?.textContent,document.querySelector('#area-summary')?.textContent,typeof result==='undefined'?null:result?.p?.operation]));throw e;}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
