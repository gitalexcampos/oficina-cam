const {chromium}=require('playwright-core'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
 const page=await browser.newPage({viewport:{width:1500,height:960}}),out=path.resolve(process.argv[2]),fixture=n=>path.join(__dirname,'../fixtures/vectors',n),$=id=>page.locator('#'+id),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept(d.type()==='prompt'?'SVG':undefined));
 await page.addInitScript(()=>{delete window.showOpenFilePicker;delete window.showSaveFilePicker;});
 async function select(name){const c=page.waitForEvent('filechooser');await $('ribbon-model').click();await (await c).setFiles(fixture(name));}
 try{
 await page.goto(pathToFileURL(path.join(out,'Oficina-CAM.html')).href);
 assert.equal(await $('startup-language').inputValue(),'en');await $('startup-language').selectOption('pt');await $('startup-continue').click();
 await select('Letra-O.svg');await $('svg-size').waitFor();assert.match(await $('svg-size').textContent(),/20 × 20 mm/);
 await $('svg-accept').click();await page.waitForFunction(()=>model.dxf?.sourceFormat==='svg');
 assert.deepEqual(await page.evaluate(()=>[model.size.map(n=>Number(n.toFixed(6))),vcarveRegions(model.dxf,[0])[0].holes.length]),[[20,20,3],1]);
 const state=await page.evaluate(()=>[projectRevision,activeProjectTabId]);await select('Tracos-abertos.svg');await $('svg-length').fill('72');assert.ok(await $('svg-accept').isDisabled());
 await $('svg-cancel').click();assert.deepEqual(await page.evaluate(()=>[projectRevision,activeProjectTabId]),state);
 const checks=await page.evaluate(()=>{
  const wrap=s=>'<svg xmlns="http://www.w3.org/2000/svg" width="40mm" height="40mm" viewBox="0 0 40 40">'+s+'</svg>';
  const read=s=>prepareDXFDrawing(readSVG(wrap(s)),{unit:'mm',thickness:3,name:'test.svg'});
  const rings='<path d="M0 0h30v30H0z M5 5h20v20H5z" ';
  const none=read(rings+'fill-rule="nonzero"/>'),even=read(rings+'fill-rule="evenodd"/>');
  const shapes=read('<ellipse cx="5" cy="4" rx="4" ry="2"/><polygon points="12,0 15,0 13,2"/><rect x="22" y="2" width="4" height="3" rx=".5"/>');
  const report=readSVG(wrap('<image href="https://example.invalid/x.png"/><text>abc</text><use href="#a"/><circle cx="2" cy="2" r="2"/>')).warnings;
  const transparent=read('<path fill="transparent" d="M2 2h10v10z"/>');if(vcarveTopology(transparent).length)throw Error('transparent fill');
  const cropped=readSVG(wrap('<line x1="-1" x2="2"/>'));if(!cropped.warnings.some(w=>w.includes('fora da página')))throw Error('viewport');
  let blocked=0;for(const s of ['<script/>','<foreignObject/>','<path onclick="x" d="M0 0L1 1"/>','<style>path{fill:red}</style>','<defs><style>path{fill:none}</style></defs>','<defs><g onload="run()"/></defs>'])try{read(s);}catch{blocked++;}
  return [vcarveRegions(none,[0])[0].holes.length,vcarveRegions(even,[0])[0].holes.length,dxfPaths(shapes).map(p=>p.kind),report.length,blocked];
 });assert.deepEqual(checks,[0,1,['closed','closed','closed'],3,6]);
 await select('Tracos-abertos.svg');await $('svg-length').fill('72');await $('svg-confirm').check();await $('svg-accept').click();
 await page.waitForFunction(()=>model.dxf?.name==='Tracos-abertos.svg');
 assert.deepEqual(await page.evaluate(()=>dxfPaths(model.dxf).map(p=>p.kind)),['open','open','open']);
 assert.ok(Math.abs(await page.evaluate(()=>Math.max(...model.size.slice(0,2)))-72)<.01);
 const check=await page.evaluate(()=>{
  const p={...projectDefaultParameters,...imageToolChoices()[0],operation:'trace',tool:'vbit',depth:.4,areaMode:'dxf-profile',dxfProfileIds:dxfPaths(model.dxf).map(p=>p.id),top:0,marginX:0,marginY:0,safe:5,allowance:0};
  const r=generate(model,p),plan=motionPlan(r);return [gcode(r),r.paths.length,plan.segments.filter(s=>s.kind==='rapid'&&(s.a[0]!==s.b[0]||s.a[1]!==s.b[1])).every(s=>Math.min(s.a[2],s.b[2])===5),r.paths.every(row=>row[0][0]!==row.at(-1)[0]||row[0][1]!==row.at(-1)[1])];
 });const nc=check.shift();assert.match(nc,/G0 Z5\.000/);assert.match(nc,/Z-0\.400/);fs.writeFileSync(path.join(out,'Tracos-abertos-Mach3.nc'),nc);assert.deepEqual(check,[3,true,true]);assert.deepEqual(errors,[]);console.log('PASS SVG: unified picker, transformed evenodd O, nonzero fill, primitives, curves and arcs, scale confirmation, safe content, warnings, cancel, open Trace with safe rapids.');
 }catch(e){console.error(await page.locator('#status').textContent());throw e;}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
