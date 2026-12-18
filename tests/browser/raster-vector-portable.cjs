const {chromium}=require('playwright-core'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
 const page=await browser.newPage({viewport:{width:1600,height:960},locale:'pt-BR'}),out=path.resolve(process.argv[2]),$=id=>page.locator('#'+id),errors=[],requests=[],results=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept(d.type()==='prompt'?'Letra O':undefined));
 await page.addInitScript(()=>{delete window.showOpenFilePicker;delete window.showSaveFilePicker;});
 await page.route(/^https?:/,r=>{requests.push(r.request().url());return r.abort();});
 const state=()=>page.evaluate(()=>[activeProjectTabId,projectRevision,model.size,projectTabs.length,entries.map(e=>e.id)]);
 const fixture=ext=>path.join(__dirname,'../fixtures',ext==='dxf'?'vcarve':'vectors','Letra-O.'+ext);
 async function openFile(button,file){const c=page.waitForEvent('filechooser');await $(button).click();await (await c).setFiles(file);}
 async function save(button,name){const download=page.waitForEvent('download');await $(button).click();await (await download).saveAs(path.join(out,name));}
 async function pick(x,y){const q=await page.evaluate(([x,y])=>{const b=canvas.getBoundingClientRect(),p=faceProjection([x,y,0]);return [p[0]+b.x,p[1]+b.y];},[x,y]);await page.mouse.click(...q);}
 async function depth(v){await page.evaluate(v=>{const e=document.getElementById('depth');e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));},v);}
 try{
 await page.goto(pathToFileURL(path.join(out,'Oficina-CAM.html')).href);await $('startup-language').selectOption('pt');await $('startup-continue').click();
 assert.equal(await page.locator('#ribbon-image,#model-import-image').count(),0);
 for(const ext of ['dxf','svg','png']){
  const before=await state();await openFile('ribbon-model',fixture(ext));
  if(ext==='png'){
   assert.equal(await $('relief-tab').getAttribute('aria-selected'),'true');await $('relief-width').fill('20');await $('vector-tab').click();
   await page.evaluate(()=>setLanguage('es'));await page.waitForFunction(()=>document.getElementById('vector-tab').textContent==='Vectorizar dibujo');
   await page.evaluate(()=>setLanguage('en'));await page.waitForFunction(()=>document.getElementById('relief-accept').textContent==='Create outlines');await page.evaluate(()=>setLanguage('pt'));
   await $('crop-x').evaluate(e=>e.closest('details').open=true);await $('crop-w').fill('245');await $('crop-x').fill('4');
   await $('vector-threshold').fill('155');await $('vector-min-area').fill('.08');await $('photo-tab').click();await $('relief-tab').click();await $('vector-tab').click();
   assert.equal(await $('vector-threshold').inputValue(),'155');assert.equal(Number(await $('vector-min-area').inputValue()),.08);
   assert.equal(await $('crop-x').inputValue(),'4');assert.equal(await $('crop-w').inputValue(),'245');assert.equal(await $('relief-width').inputValue(),'20');await $('relief-cancel').click();await page.waitForFunction(()=>!projectIOBusy);assert.deepEqual(await state(),before);
   await openFile('ribbon-model',fixture(ext));await $('relief-width').fill('20');await $('vector-tab').click();await page.waitForFunction(()=>!document.getElementById('relief-accept').disabled);await page.screenshot({path:path.join(out,'Previa-Vetorizacao.png')});
   assert.equal(await $('relief-accept').isEnabled(),true,await $('relief-size').innerText());await $('relief-accept').click();
  }else await $(ext==='svg'?'svg-accept':'dxf-accept').click();
  await page.waitForFunction(n=>model.dxf?.name===n&&!projectIOBusy,'Letra-O.'+ext);
  assert.equal(await page.evaluate(()=>entries.length),0);
  await page.locator('button[data-cam-help="vcarve"]').filter({visible:true}).first().click();await $('tab-area').click();await $('pick-dxf-profile').click();
  await pick(10,10);assert.equal(await page.evaluate(()=>dxfProfileIds.length),0);await pick(18.5,10);await page.waitForFunction(()=>dxfProfileIds.length===1);
  await $('pick-dxf-profile').click();await depth('2.8');await $('generate').click();await page.waitForFunction(()=>result?.vcarve?.holes===1);
  const r=await page.evaluate(()=>({size:model.size,n:result.paths.length,paths:result.paths,depth:result.vcarve.peakDepth,loops:dxfPaths(model.dxf).map(path=>path.chains[0])}));
  assert.equal(r.n,1);assert.equal(r.loops.length,2);r.size.slice(0,2).forEach(v=>assert.ok(Math.abs(v-20)<.078125));results.push(r);
  await $('save-operation').click();await page.waitForFunction(()=>entries.length===1);const file='O-'+ext.toUpperCase()+'.ofcam';await save('ribbon-project-save',file);
  await page.reload();await openFile('startup-open',path.join(out,file));await page.waitForFunction(()=>entries[0]?.parameters.operation==='vcarve'&&!projectIOBusy);
  await page.locator('.operation-node').first().click();await page.waitForFunction(()=>editingId!==null);await depth('2.9');await $('generate').click();await page.waitForFunction(()=>result?.p.depth===2.9&&result.vcarve.holes===1);
  await $('save-operation').click();await page.waitForFunction(()=>entries[0]?.parameters.depth===2.9);await save('ribbon-project-save',file);
  const download=page.waitForEvent('download');await page.evaluate(()=>document.getElementById('export-program').click());await (await download).saveAs(path.join(out,'O-'+ext.toUpperCase()+'-Mach3.nc'));
  await page.evaluate(()=>{camWorkspace.open('simulation',undefined,{force:true});showProgram();});await $('sim-inspect').click();await page.waitForFunction(()=>sim?.kind==='done',null,{timeout:90000});
  const stock=await page.evaluate(()=>{const s=sim.stock,i=Math.floor((10-s.x0)/s.dx),j=Math.floor((10-s.y0)/s.dy);return [s.removed,s.heights[j*s.nx+i],s.top];});
  assert.ok(stock[0]>0);assert.equal(stock[1],stock[2]);if(ext==='png')await page.screenshot({path:path.join(out,'Simulacao-O-vetorizado.png')});
 }
 const radial=(q,x,y)=>Math.hypot(q[0]-x,q[1]-y);
 function distanceToPath(point,path){
  let best=Infinity;
  for(let j=1;j<path.length;j++){
   const a=path[j-1],v=path[j].map((x,k)=>x-a[k]),w=point.map((x,k)=>x-a[k]),length2=v.reduce((s,x)=>s+x*x,0);
   const t=length2?Math.min(1,Math.max(0,w.reduce((s,x,k)=>s+x*v[k],0)/length2)):0;
   best=Math.min(best,Math.hypot(...w.map((x,k)=>x-t*v[k])));
  }
  return best;
 }
 for(const [i,r] of results.entries()){
  const [w,h]=r.size,tol=i===2?.078125:.003;
  for(const loop of r.loops){const ref=radial(loop[0],w/2,h/2)>8.5?10:7;for(const q of loop)assert.ok(Math.abs(radial(q,w/2,h/2)-ref)<tol);}
  const err=Math.max(...r.paths[0].map(q=>Math.abs(radial(q,w/2,h/2)-8.5)));assert.ok(err<tol);
  const nc=fs.readFileSync(path.join(out,'O-'+['DXF','SVG','PNG'][i]+'-Mach3.nc'),'utf8');
  const cuts=Array.from(nc.matchAll(/^(?:G1 )?X([-.\d]+) Y([-.\d]+) Z(-[.\d]+)/gm),m=>m.slice(1).map(Number));
  assert.ok(cuts.length>=r.paths[0].length-1);assert.ok(cuts.every(q=>Math.abs(q[2]+r.depth)<=.001&&Math.abs(radial(q,w/2,h/2)-8.5)<tol));
  const baseline=results[0].paths[0],actual=r.paths[0],delta=Math.max(...actual.map(q=>distanceToPath(q,baseline)),...baseline.map(q=>distanceToPath(q,actual)));assert.ok(delta<tol);
  assert.ok(Math.abs(r.depth-results[0].depth)<tol);console.log(['DXF','SVG','PNG'][i],JSON.stringify({w,h,depth:r.depth,radiusError:err,pathDifference:delta,points:r.paths[0].length}));
 }
 const beforeJPEG=await state();await openFile('ribbon-model',fixture('jpg'));await $('relief-width').fill('20');await $('vector-tab').click();await page.waitForFunction(()=>!document.getElementById('relief-accept').disabled);assert.match(await $('relief-size').textContent(),/2 contornos/);
 await $('relief-cancel').click();await page.waitForFunction(()=>!projectIOBusy);assert.deepEqual(await state(),beforeJPEG);
 assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);console.log('PASS: three O projects, shared size, tabs, cancel, vector selection and island, simulation, save/reopen/edit and Mach3, no HTTP.');
 }catch(e){console.log('STATUS',await page.evaluate(()=>[document.querySelector('#status')?.textContent,document.querySelector('#relief-size')?.textContent,document.querySelector('#svg-warnings')?.textContent]));throw e;}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
