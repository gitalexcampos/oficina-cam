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
 await page.goto(pathToFileURL(path.resolve(html)).href);
 const metrics={width,height,clicks:0,dialogs:0,errors:0};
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
   const pos=await page.evaluate(([x,y])=>faceProjection([x,y,0]).slice(0,2),xy);
   const point={x:Math.round(pos[0]),y:Math.round(pos[1])};
   if(tablet)await page.locator('#view').tap({position:point});
   else await page.locator('#view').click({position:point});
   metrics.clicks++;
   if(xy===a){
    assert.ok(await page.evaluate(()=>!!zRegionFirst));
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
 assert.deepEqual(faults,[]);
 await context.close();
}

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.OFICINA_BROWSER,headless:true});
 try{
  await measure(browser,1440,860,false);
  await measure(browser,1024,768,true);
  await measure(browser,768,1024,true);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
