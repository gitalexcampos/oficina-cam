// node tests/browser/rotary-ab-browser.cjs <portable folder> <local evidence folder>
const {chromium}=require('playwright-core'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const file=pathToFileURL(path.resolve(process.argv[2],'Oficina-CAM.html')).href,dir=path.resolve(process.argv[3]);
fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
 const errors=[];
 const start=async()=>{
  const page=await browser.newPage({offline:true,viewport:{width:1540,height:940},reducedMotion:'reduce'});
  page.setDefaultTimeout(20000);
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,280));});
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
  await page.goto(file);await page.locator('#startup-continue').click();return page;
 };
 let page;
 const $=id=>page.locator('#'+id),click=id=>$(id).click(),shot=name=>page.screenshot({path:path.join(dir,name+'.png')});
 const nc=()=>page.evaluate(()=>Array.from(exportLines(exportTarget())).join('\n'));
 const save=()=>page.evaluate(()=>serializeProject(captureProjectState()));
 const recalc=async()=>{
  await page.evaluate(async()=>{await recalculateProgram();});await click('recalc-dialog-close');
  assert(await page.evaluate(()=>entries.length&&entries.every(e=>e.result?.paths.length)),await $('status').textContent());
 };
 const open=async text=>{
  const res=await page.evaluate(async t=>openProjectFile(new File([t],'AB.ofcam')),text);
  assert(res.ok,res.message);
 };
 const orient=async(value,letter='auto')=>{
  await page.evaluate(()=>camWorkspace.open('setup','machine',{force:true}));
  await $('machine-a-orientation').selectOption(value);await $('machine-a-outputAxis').selectOption(letter);
  assert.equal(await $('machine-a-negative').textContent(),value==='B'?'Y−':'X−');
  if(value==='B'){
   await $('machine-a-orientation').evaluate(n=>n.scrollIntoView({block:'center'}));await shot('maquina-B');
  }
  await click('machine-apply');
  assert.equal(await page.evaluate(()=>selectedMachine.rotaryA.orientation??'A'),value,await $('machine-message').textContent());
 };
 try{
  page=await start();
  await page.evaluate(()=>{
   const points=[[0,0,0],[50,0,0],[50,30,0],[0,30,0],[0,0,-20],[50,0,-20],[50,30,-20],[0,30,-20]];
   const triangles=[];
   for(const [a,b,c,d] of [[0,1,2,3],[7,6,5,4],[4,5,1,0],[5,6,2,1],[6,7,3,2],[7,4,0,3]])
    triangles.push([...points[a],...points[b],...points[c]],[...points[a],...points[c],...points[d]]);
   setModel({size:[50,30,20],triangles},'50 × 30 × 20');
   applyProjectMachine({...defaultMachineProfile(),name:'CNC A/B',rotaryA:{maxFeed:720,acceleration:90,minAngle:-360,maxAngle:360,side:'x-',continuous:true,safetyMargin:1,autoAvoid:true}});
   machineLibraryUI.resetToProject();
  });
  await click('ribbon-four-axis');await click('workbench-indexed');await $('rotary-settings').waitFor();
  await orient('B');
  await page.evaluate(()=>camWorkspace.open('setup','stock',{force:true}));
  for(const lang of ['pt','de','fr','es','it','ru','tr','en']){
   await page.evaluate(l=>setLanguage(l,{persist:false}),lang);
   assert.match(await $('rotary-length').getAttribute('aria-label'),/Y/);
   assert.match(await $('rotary-offsetY').getAttribute('aria-label'),/X/);
   assert.match(await $('rotary-degreesPerMinute').getAttribute('aria-label'),/B/);
  }
  for(const [k,v] of Object.entries({width:34,height:24,fixtureRadius:26,offsetY:.6}))await $('rotary-'+k).fill(String(v));
  await click('rotary-apply');
  assert.equal(await page.evaluate(()=>rotary.config.offsetY),-.6,await $('rotary-error').textContent());
  await page.locator('[data-cam-help="face"]:visible').first().click();
  await page.evaluate(()=>camWorkspace.open('operation','area',{force:true}));
  await page.evaluate(()=>{
   for(const [id,value] of Object.entries({diameter:4,flute:14,step:2,feed:900,plunge:160,depth:1,faceExtraPasses:1,safe:24})){
    const node=document.getElementById(id);node.value=value;node.dispatchEvent(new Event('input',{bubbles:true}));
   }
   document.getElementById('faceMultiPass').checked=true;document.getElementById('tool-number').value='1';
  });
  await click('generate');await page.waitForFunction(()=>!worker);
  assert(await page.evaluate(()=>result?.paths?.length>0),await $('status').textContent());await click('save-operation');
  await page.evaluate(()=>camWorkspace.open('setup','stock',{force:true}));
  await shot('bloco-B');
  await page.locator('#rotary-repeats summary').click();await click('rotary-repeat');await recalc();
  const out=await nc(),text=await save();
  fs.writeFileSync(path.join(dir,'B-indexado.ofcam'),text);
  assert.equal(JSON.parse(text).machine.rotaryA.orientation,'B');
  assert.deepEqual(out.match(/^G1 B[\d.]+/gm),['G1 B0.000','G1 B90.000','G1 B180.000','G1 B270.000']);
  assert.doesNotMatch(out,/^G1 A/m);
  await page.locator('.ribbon [data-panel="simulation"]').first().click();
  await $('rotary-group').selectOption('1');await page.waitForFunction(()=>sim?.indexed&&Math.abs(simTarget-sim.time)<1e-7);
  assert.equal(await page.evaluate(()=>sim.angle),90);await shot('indexado-B');
  await page.close();page=await start();await open(text);
  await page.evaluate(()=>camWorkspace.open('setup','stock',{force:true}));
  assert.equal(await $('rotary-offsetY').inputValue(),'0.6');
  await recalc();assert.equal((await nc())===out,true,'indexed NC changed after reopening');
  // Typed coordinates belong to machine G54. Storage remains on the face.
  await page.locator('[data-cam-help="drill"]:visible').first().click();
  await page.evaluate(()=>camWorkspace.open('operation','area',{force:true}));
  await $('drill-x').fill('3');await $('drill-y').fill('-7');await click('add-drill-point');
  const hole=await page.evaluate(()=>{
   const xy=drillHoles[0].xy;
   return [toWork([...xy,0],currentOrigin()).slice(0,2),toWork([...xy,0],currentOrigin(true)).slice(0,2)]
    .map(row=>row.map(v=>+v.toFixed(6)));
  });
  assert.deepEqual(hole,[[-7,-3],[3,-7]]);
  assert.match(await $('drill-hole-list').textContent(),/X 3\.000 · Y -7\.000/);
  await page.close();page=await start();await open(text);await recalc();
  await orient('A');
  assert(await page.evaluate(()=>entries.every(e=>!e.result&&e.staleReason)));
  await recalc();assert.match(await nc(),/^G1 A90\.000/m);
  console.log('PASS indexed B: machine editor, all languages, signed centre, four faces, simulation, reopen and invalidation');
  await page.close();page=await start();
  await click('ribbon-four-axis');await click('workbench-continuous');
  await orient('B');
  await click('ribbon-active-trace');await $('wrap-dialog').waitFor();
  assert.match(await page.locator('#wrap-dialog [data-wrap="guide"]').textContent(),/machine Y/);
  await $('wrap-string').fill('CAM');await $('wrap-height').fill('8');await click('wrap-create');
  await $('finish-stock-diameter').waitFor();await click('finish-continue');await $('wrap-fields').waitFor();
  await $('wrap-diameter').fill('40');await $('wrap-length').fill('112');await $('wrap-angle').fill('12');
  await page.evaluate(()=>{
   const values={tool:'vbit',vAngle:90,tipDiameter:0,diameter:6,flute:12,reach:24,shankDiameter:6,depth:.7,feed:420,plunge:155,rpm:12000,step:1,resolution:.25};
   for(const [key,v] of Object.entries(values))document.getElementById(key).value=v;
   invalidate();
  });
  await click('generate');await page.waitForFunction(()=>!worker);
  assert(await page.evaluate(()=>!!result?.p.cylinderTrace),await $('status').textContent());
  await shot('trace-B');await click('save-operation');
  const trace=await nc(),job=await save();
  fs.writeFileSync(path.join(dir,'B-gravacao.ofcam'),job);
  assert.match(trace,/^G93/m);assert.match(trace,/^G1 Y.+ B-?\d/m);assert.doesNotMatch(trace,/^G1 .*\bA-?\d/m);
  await page.close();page=await start();await open(job);await recalc();
  assert.equal((await nc())===trace,true,'continuous NC changed after reopening');
  await page.locator('.ribbon [data-panel="simulation"]').first().click();
  await page.waitForFunction(()=>sim?.cylindrical);await shot('simulacao-B');
  assert.deepEqual(errors,[]);console.log('PASS continuous B: text, wrapped preview, G93, simulation and reopened NC');
 }catch(error){if(page&&!page.isClosed()){await shot('failure').catch(()=>{});console.log(await page.evaluate(()=>['status','calculation-status','machine-message','rotary-error'].map(id=>document.getElementById(id)?.textContent?.slice(0,160))));}throw error;}
 finally{await browser.close();}
})().catch(e=>{console.error(String(e.stack).slice(0,650));process.exitCode=1;});
