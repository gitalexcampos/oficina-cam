// Compare a built, offline copy with --baseline or run on the current bundle.
// OFICINA_BROWSER=... node tests/browser/operation-ui-benchmark-geometry.cjs [path-to-html] [--baseline]
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const assert=require('node:assert/strict');
const baseline=process.argv.includes('--baseline');
const expectDirty=baseline;
const html=process.argv.slice(2).find(x=>!x.startsWith('--'))||'portable-output/Oficina-CAM.html';

async function measure(browser,width,height,tablet){
 const context=await browser.newContext({viewport:{width,height},locale:'pt-BR',hasTouch:tablet,offline:true});
 const page=await context.newPage();
 page.setDefaultTimeout(8000);
 const faults=[];
 page.on('pageerror',e=>faults.push(e.message));
 const opening=Date.now();
 await page.goto(pathToFileURL(path.resolve(html)).href);
 await page.locator('#cam-boot').waitFor({state:'detached'});
 const metrics={width,height,clicks:0,dialogs:0,errors:0,bootMs:Date.now()-opening};
 const capture=async label=>{
  const folder=process.env.OFICINA_UI_EVIDENCE;
  if(folder)await page.screenshot({path:path.join(folder,width+'-'+label+'.png')});
 };
 const click=async selector=>{
  const target=page.locator(selector).first();
  if(tablet)await target.tap();
  else await target.click();
  metrics.clicks++;
 };
 await click('#startup-continue');
 await page.waitForTimeout(280);
 const open=async (op,label)=>{
  if(tablet)await click('button:visible:has-text("+ Operações")');
  await click(tablet?'button:visible:has-text("'+label+'")':'[data-cam-help="'+op+'"]');
  if(await page.locator('#operation-confirm').isVisible()){
   metrics.dialogs++;
   await click('#operation-confirm-discard');
  }
 };
 const started=Date.now();
 const z=()=>open('zContour','Contorno 3D em Z');
 const rough=()=>open('adaptive3d','Desbaste 3D');
 await z();
 metrics.openDirty=await page.evaluate(()=>draftPending);
 await rough();
 metrics.navigation=metrics.dialogs;
 assert.equal(metrics.navigation,expectDirty?1:0);
 await page.locator('#file').setInputFiles(path.resolve('tests/fixtures/p01.step'));
 await page.waitForFunction(()=>projectSource?.step&&model.cadFaceRanges?.length);
 await z();
 await click('#tab-area');
 if(tablet&&!baseline){
  const sizes=await page.locator('.app-inspector input:visible,.app-inspector select:visible,.app-inspector button:visible').evaluateAll(elements=>
   elements.filter(el=>el.offsetHeight<44||el.offsetWidth<44).map(el=>el.id));
  assert.deepEqual(sizes,[]);
 }
 const region=async(a,b)=>{
  await click('#z-pick-region');
  await page.waitForTimeout(250);
  for(const xy of [a,b]){
   const pos=await page.evaluate(async([x,y])=>{
    // The tablet retracts its inspector when a pick starts. Project into the resized canvas.
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
    return faceProjection([x,y,0]).slice(0,2);
   },xy);
   const point={x:Math.round(pos[0]),y:Math.round(pos[1])};
   if(tablet)await page.locator('#view').tap({position:point});
   else await page.locator('#view').click({position:point});
   metrics.clicks++;
   if(xy===a){
    assert.ok(await page.evaluate(()=>!!zRegionFirst));
    await capture('corner');
    if(tablet){
     metrics.firstCorner=await page.locator('.touch-picking').innerText();
     if(!baseline)assert.match(metrics.firstCorner,/canto oposto[\s\S]*Cancelar/);
    }
   }
  }
  await page.waitForFunction(()=>!zRegionPicking);
 };
 await region([13,21],[34,40]);
 await click('#zPrecleared');
 await region([50,21],[74,35]);
 metrics.confirmedElsewhere=await page.isChecked('#zPrecleared');
 assert.equal(metrics.confirmedElsewhere,baseline);
 await capture('region');
 if(!tablet){
  await click('#pick-curved-boundary');
  const hit=await page.evaluate(()=>{
   const rect=$('view').getBoundingClientRect();
   for(let y=70;y<rect.height-80;y+=8)for(let x=100;x<rect.width-100;x+=8){
    if(document.elementFromPoint(rect.left+x,rect.top+y)!==$('view'))continue;
    const hit=visibleMeshHitAt(x,y);
    if(hit?.vertices.every(v=>Math.abs(v[2])<1e-6))return {x,y};
   }
  });
  assert.ok(hit);
  await page.locator('#view').click({position:hit});
  metrics.clicks++;
  metrics.flatAccepted=await page.evaluate(()=>cadSelectedIds.length>0);
  metrics.errors+=Number(metrics.flatAccepted);
  if(baseline)assert.ok(metrics.flatAccepted);
  else assert.equal(metrics.flatAccepted,false);
 }
 metrics.elapsedMs=Date.now()-started;
 console.log(JSON.stringify(metrics));
 if(!baseline){
  // Exercise saved operations, not just the transient selection in the editor.
  if(!tablet)await click('#pick-curved-boundary');
  await click('#zPrecleared');
  const checks=await page.evaluate(()=>{
   if(!saveOperation({allowPending:true}))throw Error($('status').textContent);
   const first=entries[0];
   const saved=first.parameters.zPrecleared;
   editOperation(first.id,true);
   const reopened=$('zPrecleared').checked;
   $('marginX').value=String(Number($('marginX').value)+2);
   setupChanged();
   const invalidated=entries[0].parameters.zPrecleared;
   editOperation(first.id,true);
   return [saved,reopened,invalidated,$('zPrecleared').checked,$.needs.some(([,id])=>id==='zPrecleared')];
  });
  assert.deepEqual(checks,[true,true,false,false,true]);
  console.log('Saved region and stock change OK',width);
 }
 assert.deepEqual(faults,[]);
 await context.close();
}

// Exercise the editor independently from the click counts above.
async function verifyEditor(browser,scenario){
 const page=await browser.newPage({viewport:{width:1440,height:860},locale:'pt-BR',offline:true});
 page.setDefaultTimeout(9000);
 const faults=[];
 page.on('pageerror',e=>faults.push(e.message));
 const click=selector=>page.locator(selector).first().click();
 try{
  await page.goto(pathToFileURL(path.resolve(html)).href);
  await click('#startup-continue');
  if(scenario==='rename'){
   const {interactionProject}=await import('../helpers/operation-ui.mjs');
   await page.evaluate(async raw=>{
    const opened=await openProjectFile(new File([raw],'Grid.ofcam'));
    if(!opened.ok)throw Error(opened.message);
   },interactionProject(10));
   await click('.operation-node');
   const input=page.locator('#operation-name');
   const original=await input.inputValue();
   const tree=()=>page.evaluate(()=>[document.querySelector('.program-row').dataset.state,$('clear-program').disabled]);
   assert.deepEqual(await tree(),['pending',false]);
   await input.fill('Alteração temporária');
   assert.deepEqual(await tree(),['dirty',true]);
   await input.fill(original);
   assert.deepEqual(await tree(),['pending',false]);
  }else{
   await page.locator('#file').setInputFiles(path.resolve('tests/fixtures/p01.step'));
   await page.waitForFunction(()=>projectSource?.step&&model.cadFaceRanges?.length);
   await click(scenario==='faces'?'[data-cam-help="adaptive3d"]':'[data-cam-help="zContour"]');
   await click('#tab-area');
   await click('#pick-curved-boundary');
   const point=await page.evaluate(floor=>{
    for(const {first,last} of model.cadFaceRanges){
     for(let i=first;i<=last;i++){
      const t=model.triangles[i];
      const [x,y,z]=[0,1,2].map(k=>(t[k]+t[k+3]+t[k+6])/3);
      if(!(x>0&&x<80&&y>0&&y<50&&z<0&&z>-10))continue;
      if((t[2]===t[5]&&t[5]===t[8])!==floor)continue;
      const [u,v]=faceProjection([x,y,z]);
      const hit=visibleMeshHitAt(u,v);
      if(hit&&hit.index>=first&&hit.index<=last)return {x:u,y:v};
     }
    }
   },scenario==='faces');
   assert.ok(point,'Expected a visible face in the STEP pocket');
   await page.locator('#view').click({position:point});
   await click('#pick-curved-boundary');
   assert.equal(await page.evaluate(()=>cadSelectedIds.length),1);
   if(scenario==='faces'){
    const ids=await page.evaluate(()=>readParameters().cadFaces);
    assert.equal(ids.length,1);
    await click('#pick-silhouette');
    assert.deepEqual(await page.evaluate(()=>{
     const p=readParameters();
     return [p.areaMode,p.cadFaces??[],p.areaFaces];
    }),['silhouette',[],[]]);
    await click('#pick-curved-boundary');
    assert.deepEqual(await page.evaluate(()=>readParameters().cadFaces),ids);
   }else{
    await click('#zPrecleared');
    const flags=await page.evaluate(()=>{
     if(!saveOperation({allowPending:true}))throw Error($('status').textContent);
     const a=entries[0];
     entries.push({...a,id:2,name:'second',needsAreaReview:false});
     a.needsAreaReview=true;
     return [a.id,2].map(id=>{
      editOperation(id,true);
      return [editingId,draftNeedsAreaReview,$.needs.some(([label])=>label==='Rever seleção')];
     });
    });
    assert.deepEqual(flags,[[1,true,true],[2,false,false]]);
   }
  }
  assert.deepEqual(faults,[]);
  console.log('Editor OK',scenario);
 }finally{await page.close();}
}

// In portrait the second corner on the sample lands underneath the returning Cavidade button.
async function verifyTouchEnd(browser,width,height){
 const page=await browser.newPage({viewport:{width,height},locale:'pt-BR',hasTouch:true,offline:true});
 page.setDefaultTimeout(12000);
 const tap=selector=>page.locator(selector).first().tap();
 try{
  await page.goto(pathToFileURL(path.resolve(html)).href);
  await tap('#startup-continue');
  await tap('button:visible:has-text("+ Operações")');
  await tap('button:visible:has-text("Contorno 3D em Z")');
  await tap('#tab-area');
  const cavity=await page.locator('#pick-cavity').boundingBox();
  await tap('#z-pick-region');
  await page.waitForFunction(()=>document.body.dataset.dock==='');
  // Wait for the top view to be painted before projecting model coordinates.
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))));
  for(const coordinate of [18,54]){
   const point=await page.evaluate(v=>{
    const [x,y]=faceProjection([v,v,0]);
    return {x:Math.round(x),y:Math.round(y)};
   },coordinate);
   if(coordinate===54&&width===768){
    const view=await page.locator('#view').boundingBox();
    assert.ok(view&&cavity);
    assert.ok(view.x+point.x>=cavity.x&&view.x+point.x<cavity.x+cavity.width);
    assert.ok(view.y+point.y>=cavity.y&&view.y+point.y<cavity.y+cavity.height);
   }
   await page.locator('#view').tap({position:point});
  }
  await page.waitForFunction(()=>!zRegionPicking);
  assert.deepEqual(await page.evaluate(()=>[document.body.dataset.dock,pickingArea,!!readParameters().zRegion]),['edit',false,true]);
  const region=await page.evaluate(()=>readParameters().zRegion);
  for(const [index,corner] of region.entries()){
   for(const value of corner)assert.ok(Math.abs(value-[18,54][index])<0.15,JSON.stringify(region));
  }
  await page.locator('#zSlopeMin').fill('20');
  await page.locator('#zSlopeMin').blur();
  await tap('#zPrecleared');
  await tap('#generate');
  await page.waitForFunction(()=>!!result);
  console.log('Touch XY OK',width,await page.locator('#status').innerText());
 }finally{await page.close();}
}

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.OFICINA_BROWSER,headless:true});
 try{
  await measure(browser,1440,860,false);
  await measure(browser,1024,768,true);
  await measure(browser,768,1024,true);
  if(!baseline){
   for(const scenario of ['rename','faces','review'])await verifyEditor(browser,scenario);
   await verifyTouchEnd(browser,768,1024);
   await verifyTouchEnd(browser,1024,768);
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
