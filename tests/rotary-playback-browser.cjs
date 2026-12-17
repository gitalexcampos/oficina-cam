// Run after rotary-indexed-browser.cjs with the same two directory arguments.
const {chromium}=require('playwright-core'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const html=path.resolve(process.argv[2],'Oficina-CAM.html'),dir=path.resolve(process.argv[3]);
function sample(){
 const demo=JSON.parse(fs.readFileSync(path.join(dir,'Index-4.ofcam'),'utf8'));
 demo.name='3+1 · Furação em quatro faces';
 Object.assign(demo.view,{simulationMaterial:'oak',simulationSpeed:10,showLimits:false});
 const patterns=[[[-14,0],[0,0],[14,0]],[[-12,0],[12,0]],[[0,0]],[[-14,-4],[0,4],[14,-4]]];
 for(const [i,op] of demo.operations.entries()){
  op.name='Furação';op.toolNumber=2;
  const p=op.parameters;
  delete p.libraryToolId;
  Object.assign(p,{operation:'drill',tool:'drill',diameter:8,flute:30,reach:40,step:1,drillAngle:118,
   feed:200,plunge:180,rpm:3000,limitBottomRef:'custom',limitBottomOffset:i%2?7:2,
   drillCycle:'simple',drillPeck:3,drillRetract:2,faceMultiPass:false,
   drillHoles:patterns[i].map(([x,y])=>({kind:'manual',xy:[p.originX+x,p.originY+y]}))});
 }
 return JSON.stringify(demo);
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
 const errors=[];
 const page=await browser.newPage({offline:true,viewport:{width:1440,height:900}});
 page.setDefaultTimeout(30000);
 page.on('pageerror',error=>{console.error(error.message);errors.push(error.message);});
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
 const $=id=>page.locator('#'+id),click=id=>$(id).click();
 const shot=name=>page.screenshot({path:path.join(dir,name+'.png')});
 const settled=()=>page.waitForFunction(()=>sim&&Math.abs(simTarget-sim.time)<1e-7&&!simPlaying);
 try{
  await page.goto(pathToFileURL(html).href);await click('startup-continue');
  await page.evaluate(()=>setLanguage('pt',{persist:false}));
  const loaded=await page.evaluate(async text=>await openProjectFile(new File([text],'Index-Furos.ofcam')),sample());
  assert(loaded.ok,loaded.message);
  await page.evaluate(async()=>await recalculateProgram());
  await click('recalc-dialog-close');
  const info=await page.evaluate(()=>entries.map(e=>[e.result?.paths.length,e.staleReason]));
  assert(info.every(e=>e[0]),JSON.stringify(info)+' '+await $('status').textContent());
  const save=await page.evaluate(()=>serializeProject(captureProjectState()));
  fs.writeFileSync(path.join(dir,'Index-Furos.ofcam'),save);
  const nc=()=>page.evaluate(()=>Array.from(exportLines(exportTarget())).join('\n'));
  const expected=await nc();
  await page.locator('.ribbon [data-panel="simulation"]').first().click();
  await $('sim-material').selectOption('oak');
  if(await $('showlimits').isChecked())await $('showlimits').uncheck();
  await $('sim-speed').selectOption('50');
  // Observe actual player ticks and deliberately pause in flight.
  const samples=await page.evaluate(()=>new Promise(resolve=>{
   const values=[];
   function tick(){
    if(sim.kind==='index'&&sim.groupIndex===1){
     values.push([sim.angle,sim.stock.removed,sim.position[2]-sim.result.origin.position[2]]);
     if(sim.angle>=43){document.getElementById('sim-play').click();resolve(values);return;}
    }
    if(sim.angle>=90){resolve(values);return;}
    requestAnimationFrame(tick);
   }
   document.getElementById('sim-play').click();requestAnimationFrame(tick);
  }));
  console.log('animated samples',samples);
  assert(samples.length>=4&&samples.every(([a,v,z])=>a>0&&a<90&&v===samples[0][1]&&v>0&&Math.abs(z-39)<1e-7));
  await shot('bores-turn');
  const fixed=await page.evaluate(()=>[sim.time,sim.angle,sim.stock.removed]);
  await $('sim-view').selectOption({index:1});await page.evaluate(()=>draw());
  await $('sim-view').selectOption('stock');
  assert.deepEqual(await page.evaluate(()=>[sim.time,sim.angle,sim.stock.removed]),fixed);
  await $('sim-show-paths').check();
  await $('rotary-group').selectOption('2');await settled();
  const partial=await page.evaluate(()=>sim.stock.removed);
  assert(partial>samples[0][1]);
  await click('sim-end');await settled();
  const volume=await page.evaluate(()=>sim.stock.removed);
  assert(volume>partial);await shot('bores-end');
  await click('sim-inspect');await settled();
  const finish=await page.evaluate(()=>sim.stock.removed);
  assert(Math.abs(finish-volume)/volume<.05);
  await shot('bores-inspect');
  console.log('mm3',samples[0][1],partial,volume,finish);
  await page.evaluate(()=>{camWorkspace.close()});
  assert.equal(expected===await nc(),true,'NC changed');
  await page.evaluate(()=>setOperationSelected(entries[1].id,false));
  await page.locator('.ribbon [data-panel="simulation"]').first().click();
  await click('sim-end');await settled();
  const filtered=await page.evaluate(()=>[sim.plan.groups.map(g=>g.angle),sim.stock.removed]);
  assert.deepEqual(filtered[0],[0,180,270]);assert(filtered[1]<volume);
  await page.evaluate(()=>camWorkspace.close());
  await page.evaluate(async()=>{await newProjectTab()});
  const reopened=await page.evaluate(async text=>await openProjectFile(new File([text],'Index-Furos.ofcam')),save);
  assert(reopened.ok,reopened.message);
  await page.evaluate(async()=>await recalculateProgram());
  await click('recalc-dialog-close');
  assert.equal(await nc()===expected,true,'demo NC changed after save and reopen');
  await page.locator('.ribbon [data-panel="simulation"]').first().click();
  assert.equal(await $('sim-speed').inputValue(),'10');
  await click('sim-end');await settled();
  assert.equal(await page.evaluate(()=>sim.stock.removed),volume);
  assert.deepEqual(errors,[]);
  console.log('PASS: real animated index, pause, jump, inspection, cutting order and selected positions offline.');
 }catch(error){
  await shot('bores-failed');
  console.log(await page.evaluate(()=>document.getElementById('status')?.textContent));
  throw error;
 }finally{await browser.close();}
})().catch(e=>{console.error(String(e.stack||e).slice(0,780));process.exitCode=1;});
