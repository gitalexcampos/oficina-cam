// Run from the repo root with the portable HTML folder and optional evidence directory.
const {chromium}=require('playwright-core'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const folder=path.resolve(process.argv[2]||'../rotary-local'),dir=process.argv[3]?path.resolve(process.argv[3]):null;
function box(){
 const pts=[[0,0,0],[50,0,0],[50,30,0],[0,30,0],[0,0,-20],[50,0,-20],[50,30,-20],[0,30,-20]];
 const triangles=[];
 for(const [a,b,c,d] of [[0,1,2,3],[7,6,5,4],[4,5,1,0],[5,6,2,1],[6,7,3,2],[7,4,0,3]])triangles.push([...pts[a],...pts[b],...pts[c]],[...pts[a],...pts[c],...pts[d]]);
 return {size:[50,30,20],triangles};
}
(async()=>{
 if(dir)fs.mkdirSync(dir,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
 const errors=[];
 const page=await browser.newPage({offline:true,viewport:{width:1440,height:900},reducedMotion:'reduce'});
 page.setDefaultTimeout(15000);
 page.on('pageerror',e=>{console.error(e.message,e.stack?.slice(0,380));errors.push(e.message);});
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
 const $=id=>page.locator('#'+id),click=id=>$(id).click(),preset=a=>page.locator('#rotary-position [data-a="'+a+'"]');
 const shot=async key=>{if(dir)await page.screenshot({path:path.join(dir,key+'.png')});};
 const readNC=()=>page.evaluate(()=>Array.from(exportLines(exportTarget())).join('\n'));
 const status=()=>$('calculation-status').textContent();
 const ready=()=>page.waitForFunction(()=>!worker&&!recalculationRun&&!document.getElementById('generate').disabled);
 try{
  await page.goto(pathToFileURL(path.join(folder,'Oficina-CAM.html')).href);
  await click('startup-continue');
  await page.evaluate(obj=>{setLanguage('pt',{persist:false});setModel(obj,'Bloco 50 × 30 × 20');},box());
  await click('ribbon-four-axis');await click('workbench-indexed');
  await $('rotary-settings').waitFor({state:'visible'});
  await $('rotary-width').fill('34');await $('rotary-height').fill('24');await $('rotary-fixtureRadius').fill('26');
  await click('rotary-apply');await $('rotary-settings').waitFor({state:'hidden'});
  await page.locator('[data-cam-help="face"]:visible').first().click();
  await page.locator('[data-page="area"]:visible').first().click();
  await page.evaluate(()=>{
   for(const [id,value] of Object.entries({diameter:4,flute:14,step:2,feed:900,plunge:160,depth:1,faceExtraPasses:1,safe:24})){
    const node=document.getElementById(id);node.value=value;node.dispatchEvent(new Event('input',{bubbles:true}));
   }
   document.getElementById('faceMultiPass').checked=true;
   document.getElementById('tool-number').value='1';
  });
  assert.equal(await $('rotary-multiple').isChecked(),false);
  await $('rotary-multiple').check();await click('generate');
  assert.match(await status(),/mais uma posição/);
  const add=async a=>{await $('rotary-extra-angle').fill(a);await click('rotary-add-angle');};
  await add('360');assert.match(await status(),/já está/);
  await add('8.0001');assert.match(await status(),/três casas/);
  await add('-30.25');assert.equal(await $('rotary-order').locator('button').count(),1);
  await $('rotary-order').locator('button').click();
  await preset(90).click();await preset(180).click();await preset(270).click();await preset(270).click();
  assert.equal(await $('rotary-order').locator('button').count(),2);
  assert.equal(await preset(0).isDisabled(),true);
  assert.equal(await preset(90).getAttribute('aria-pressed'),'true');
  await shot('posicoes');
  await page.evaluate(()=>{document.getElementById('generate').click();document.getElementById('cancel-calc').click();});
  await ready();
  assert(await page.evaluate(()=>!entries.length&&!result&&!worker));
  await click('generate');await ready();
  assert(await page.evaluate(()=>!entries.length&&result?.paths.length>0),await status());
  assert.match(await $('save-operation').textContent(),/3 operações/);
  const preview=await readNC();
  assert.deepEqual(preview.match(/^G1 A[^\n]+/gm),['G1 A0.000 F360.000','G1 A90.000 F360.000','G1 A180.000 F360.000']);
  await shot('calculados');await click('save-operation');
  const poses=await page.evaluate(()=>entries.map(e=>[e.id,e.parameters.rotaryAngle,e.result?.modelSize,e.result?.paths.length]));
  assert.deepEqual(poses.map(p=>p.slice(0,3)),[[1,0,[50,30,20]],[2,90,[50,20,30]],[3,180,[50,30,20]]],await status());
  assert(poses.every(p=>p[3]>0));
  assert.equal((await readNC())===preview,true,'Saved paths changed the preview');
  await shot('arvore');
  const serialized=await page.evaluate(()=>serializeProject(captureProjectState()));
  if(dir){fs.writeFileSync(path.join(dir,'Multi-A.ofcam'),serialized);fs.writeFileSync(path.join(dir,'Multi-A.tap'),preview);}
  await page.locator('.ribbon [data-panel="simulation"]').first().click();
  assert(await page.evaluate(()=>sim?.indexed&&sim.plan.groups.length===3),await status());
  await click('sim-end');
  await page.waitForFunction(()=>sim&&Math.abs(simTarget-sim.time)<1e-7,null,{timeout:30000});
  assert(await page.evaluate(()=>sim.angle===180&&sim.stock.removed>0));
  await shot('simulacao');
  await page.evaluate(async()=>{camWorkspace.close({force:true});await newProjectTab();});
  const loaded=await page.evaluate(async text=>await openProjectFile(new File([text],'Multi-A.ofcam')),serialized);
  assert(loaded.ok,loaded.message);
  await page.evaluate(async()=>await recalculateProgram());
  await click('recalc-dialog-close');
  assert.equal((await readNC())===preview,true,'Recalculated saved operations changed the NC');
  await page.locator('#program-list .operation-node').nth(1).click();
  await page.evaluate(()=>camWorkspace.open('operation','area',{force:true}));
  assert(await $('rotary-multiple').isHidden());
  assert(await page.evaluate(()=>editingId===2&&rotary.view.angle===90));
  await click('generate');await ready();await click('save-operation');
  assert.equal(await page.evaluate(()=>entries.length),3);
  assert.equal((await readNC())===preview,true,'Editing a single pose changed the NC');
  // Recalculate on a real STEP with a through hole. The two orientations
  // have very different projected profiles and must not share sampled Z.
  await page.goto('about:blank');
  await page.goto(pathToFileURL(path.join(folder,'Oficina-CAM.html')).href);
  await click('startup-continue');
  await page.evaluate(()=>setLanguage('pt',{persist:false}));
  await click('ribbon-four-axis');await click('workbench-indexed');
  await $('rotary-settings').waitFor({state:'visible'});
  await click('rotary-apply');
  const step=fs.readFileSync(path.resolve(__dirname,'../fixtures/closed-profile-hole.step'));
  await page.evaluate(async raw=>{
   await loadSTLFile(new File([Uint8Array.from(raw)],'closed-profile-hole.step'),null,false);
  },[...step]);
  assert.equal(await page.evaluate(()=>camWorkspace.getViewState().tab),'orientation');
  await click('tab-stock');
  await $('rotary-settings').waitFor({state:'visible'});
  await $('rotary-shape').selectOption('cylinder');await click('rotary-apply');
  await page.locator('.ribbon [data-cam-help="parallel"]').first().click();
  await page.locator('[data-page="area"]:visible').first().click();
  await page.evaluate(()=>{
   for(const [id,value] of Object.entries({step:1,meshTolerance:.1,flute:70,reach:85})){
    const node=document.getElementById(id);if(node){node.value=value;node.dispatchEvent(new Event('input',{bubbles:true}));}
   }
  });
  await $('rotary-multiple').check();await preset(90).click();await preset(180).click();
  await page.evaluate(()=>{
   const post=Worker.prototype.postMessage;
   window.anglesSeen=[];
   Worker.prototype.postMessage=function(data,...args){
    if(Number.isFinite(data?.p?.rotaryAngle)&&!data.rotaryRetry){
     window.anglesSeen.push(data.p.rotaryAngle);
     if(data.p.rotaryAngle===90){
      Worker.prototype.postMessage=post;
      queueMicrotask(()=>document.getElementById('cancel-calc').click());
     }
    }
    return post.call(this,data,...args);
   };
  });
  await click('generate');await ready();
  assert.deepEqual(await page.evaluate(()=>anglesSeen),[0,90],await status());
  assert(await page.evaluate(()=>!result&&!entries.length&&!worker&&nextOperationId===1));
  await click('generate');await ready();
  assert(await page.evaluate(()=>!!result?.paths.length),await status());
  await click('save-operation');
  const sizes=await page.evaluate(()=>entries.map(e=>e.result.modelSize));
  assert.deepEqual(sizes,[[50,40,8],[50,8,40],[50,40,8]],await status());
  const stepNC=await readNC();
  await shot('step-3d');
  if(dir)fs.writeFileSync(path.join(dir,'Paralelo-3D.ofcam'),await page.evaluate(()=>serializeProject(captureProjectState())));
  await page.evaluate(async()=>await recalculateProgram());await click('recalc-dialog-close');
  assert.equal((await readNC())===stepNC,true,'Batch differs from independent STEP recalculation');
  console.log('STEP 3D Parallel OK',JSON.stringify(sizes));
  assert.deepEqual(errors,[]);
  console.log('PASS: A multi-position, cancel, validation, preview, save, simulation, independent poses, reopen, edit, identical Mach3.',JSON.stringify(poses));
 }catch(e){
  await shot('failed');
  console.log(await status(),await $('rotary-order').textContent().catch(()=>''));
  throw e;
 }finally{await browser.close();}
})().catch(e=>{console.error(String(e.stack||e).slice(0,950));process.exitCode=1;});
