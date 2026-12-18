// Offline test of 3D Parallel on both sides of a synthetic, bevelled cross.
// node tests/browser/rotary-sides-browser.cjs <portable dir> <evidence dir>
const {chromium}=require('playwright-core');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const file=pathToFileURL(path.resolve(process.argv[2],'Oficina-CAM.html')).href;
const dir=path.resolve(process.argv[3]);
fs.mkdirSync(dir,{recursive:true});
function cross(){
 const tris=[],x=77,y=37;
 function ring(d,z){
  return [[d,28+d],[68+d,28+d],[68+d,d],[86-d,d],[86-d,28+d],[118-d,28+d],
   [118-d,46-d],[86-d,46-d],[86-d,74-d],[68+d,74-d],[68+d,46-d],[d,46-d]].map(p=>[...p,z]);
 }
 const rings=[ring(2,-16),ring(0,-14),ring(0,-4),ring(4,0)];
 for(let i=0;i<12;i++){
  const j=(i+1)%12,top=rings[3],base=rings[0];
  tris.push([[x,y,0],top[i],top[j]],[[x,y,-16],base[j],base[i]]);
  for(let k=1;k<4;k++){
   const lo=rings[k-1],hi=rings[k];
   tris.push([lo[i],lo[j],hi[j]],[lo[i],hi[j],hi[i]]);
  }
 }
 const stl=Buffer.alloc(84+50*tris.length);
 stl.writeUInt32LE(tris.length,80);
 tris.forEach((tri,i)=>tri.flat().forEach((v,j)=>stl.writeFloatLE(v,96+50*i+4*j)));
 return stl;
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
 const page=await browser.newPage({offline:true,viewport:{width:1440,height:900},reducedMotion:'reduce'});
 page.setDefaultTimeout(18000);
 const errors=[];
 const shot=key=>page.screenshot({path:path.join(dir,key+'.png')});
 const $=id=>page.locator('#'+id),click=id=>$(id).click();
 page.on('pageerror',e=>errors.push(e.message));
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
 const sample=cross();fs.writeFileSync(path.join(dir,'Cruz-exemplo.stl'),sample);
 try{
  await page.goto(file);await click('startup-continue');
  const settings=page.locator('#panel-stock #rotary-settings');
  await click('ribbon-four-axis');await click('workbench-indexed');
  await settings.waitFor({state:'visible'});
  assert(await page.evaluate(()=>rotary?.config.axis==='A'));
  await click('rotary-apply');await settings.waitFor({state:'hidden'});
  await page.evaluate(async bytes=>{
   setLanguage('pt',{persist:false});
   await loadSTLFile(new File([Uint8Array.from(bytes)],'Cruz-exemplo.stl'),null,false);
  },[...sample]);
  assert.equal(await page.evaluate(()=>camWorkspace.getViewState().tab),'orientation');
  await click('tab-stock');
  await settings.waitFor({state:'visible'});
  await click('rotary-apply');await settings.waitFor({state:'hidden'});
  const simulation=page.locator('.ribbon [data-panel="simulation"]').first();
  const settle=()=>page.waitForFunction(()=>sim&&Math.abs(simTarget-sim.time)<1e-6&&!simPlaying,null,{timeout:40000});
  for(const a of [0,180]){
   await page.locator('#rotary-dock [data-a="'+a+'"]').click();
   assert.equal(await page.evaluate(()=>rotary.view.angle),a);
   await page.locator('.ribbon [data-cam-help="parallel"]').first().click();
   assert(!await $('operation-confirm').isVisible());
   await page.evaluate(()=>{
    for(const [id,value] of Object.entries({step:1,meshTolerance:.1,flute:32,reach:55})){
     const node=document.getElementById(id);
     if(node){node.value=value;node.dispatchEvent(new Event('input',{bubbles:true}));}
    }
   });
   await click('generate');await page.waitForFunction(()=>!worker,null,{timeout:40000});
   assert(await page.evaluate(()=>!!result?.paths?.length),await $('status').textContent());
   await click('save-operation');
   const detail=await page.evaluate(()=>({
    groups:entries.map(e=>e.parameters.rotaryAngle),
    nc:Array.from(exportLines(exportTarget())).filter(l=>l.startsWith('G1 A')),
    zCount:new Set(entries.at(-1).result.paths.flatMap(p=>p.map(pt=>pt[2].toFixed(2)))).size
   }));
   console.log('Parallel',a,detail);
   assert.deepEqual(detail.groups,a?[0,180]:[0]);assert(detail.zCount>3);
   assert.equal(detail.nc.length,a?2:1);
   await simulation.click();await settle();
   assert.equal(await $('rotary-single-note').isVisible(),a===0);
   if(!a)assert.match(await $('rotary-single-note').innerText(),/A0°.*A180°/);
   if(a){
    await page.evaluate(()=>{const g=sim.plan.groups[1];simTarget=(g.turnStart+g.turnEnd)/2;scheduleSimulation();});
    await settle();await shot('Cruz-giro');
   }
   await click('sim-end');await settle();await shot('Cruz-A'+a);
   assert.equal(await page.evaluate(()=>sim.angle),a);
   if(a)await click('close-inspector');
  }
  const project=await page.evaluate(()=>serializeProject(captureProjectState()));
  fs.writeFileSync(path.join(dir,'Cruz-A0-A180.ofcam'),project);
  await page.evaluate(async()=>{await newProjectTab();});
  assert(await $('rotary-dock').isHidden());
  await click('ribbon-four-axis');await click('workbench-continuous');
  await $('ribbon-active-model').waitFor({state:'visible'});
  assert(await $('ribbon-active-model').isEnabled());
  assert((await page.evaluate(async text=>await openProjectFile(new File([text],'Cruz.ofcam')),project)).ok);
  assert(await $('rotary-dock').isVisible());
  assert(await $('ribbon-active-model').isHidden());
  assert.deepEqual(await page.evaluate(()=>entries.map(e=>e.parameters.rotaryAngle)),[0,180]);
  assert.deepEqual(errors,[]);
  console.log('PASS: varying Z, single-angle explanation, A0 and A180 operations with indexed simulation.');
 }catch(e){await shot('Failure');console.log(errors);throw e;}
 finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
