// Offline smoke test. Pass the portable directory as argv[2] and set CAM_BROWSER.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:940},offline:true});
  const errors=[];
  page.on('pageerror',error=>{errors.push(error.message);console.error(error.message);});
  const by=id=>page.locator('#'+id);
  page.setDefaultTimeout(25000);
  const url=pathToFileURL(path.resolve(process.argv[2]||'portable-output','Oficina-CAM.html')).href;
  await page.goto(url);
  await by('startup-continue').click();
  await page.evaluate(()=>{
   const v=[0,-8].flatMap(z=>[[0,0],[30,0],[30,24],[0,24]].map(q=>[...q,z]));
   const faces=[[0,1,2,3],[4,7,6,5],[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0]];
   setModel({size:[30,24,8],triangles:faces.flatMap(([a,b,c,d])=>[[a,b,c],[a,c,d]].map(f=>f.flatMap(i=>v[i])))},'Panel.stl');
   changeStockMode(true);
   const plate=assembly.instances[0];
   commitAssembly({...assembly,size:[90,40,8],instances:[4,46].map((x,i)=>({
    ...plate,id:'i'+(i+1),name:'Plate '+(i+1),position:[x,4,0]
   }))});
  });
  await page.locator('[aria-controls="ribbon-contours-menu"]').click();
  await page.locator('#ribbon-contours-menu [data-cam-help="chamfer"]').click();
  await by('tab-area').click();
  await by('asm-target-all').check();
  await by('pick-silhouette').click();
  const waitPicks=n=>page.waitForFunction(count=>!$('chamfer-review').hidden&&$('chamfer-edge').options.length===count,n);
  await waitPicks(2);
  const sides=()=>page.evaluate(()=>readParameters().chamferSides);
  const flip=async id=>{
   const pt=await page.evaluate(prefix=>{
    for(let y=0;y<H;y+=6)for(let x=0;x<W;x+=6){
     const hit=chamferEditor.hit(x,y);if(hit?.id.startsWith(prefix))return hit;
    }
   },id+':');
   assert.ok(pt,'No arrow for '+id);
   const r=await by('view').boundingBox();
   await page.mouse.click(r.x+pt.x,r.y+pt.y);
   return pt.id;
  };
  const id=await flip('i2');
  await by('chamfer-callout').waitFor({state:'visible'});
  assert.match(await by('chamfer-callout').innerText(),/Plate 2/);
  assert.deepEqual(await sides(),[{id,side:'inside'}]);
  await flip('i2');
  await page.waitForFunction(()=>!$('chamfer-review').hidden&&$('chamfer-callout').hidden);
  assert.deepEqual(await sides(),[{id,side:'outside'}]);
  const first=page.locator('[data-target-id="i1"]');
  await first.uncheck();await waitPicks(1);assert.deepEqual(await sides(),[{id,side:'outside'}]);
  await first.check();await waitPicks(2);assert.deepEqual(await sides(),[{id,side:'outside'}]);
  await page.locator('#chamfer-pick-modes [data-kind=edge]').click();
  for(const x of [19,61]){
   const [u,v]=await page.evaluate(x=>faceProjection([x,4,0]),x);
   const r=await by('view').boundingBox();
   await page.mouse.click(r.x+u,r.y+v);
  }
  await by('pick-model-lines').click();
  await page.waitForFunction(()=>profileLines.length===2&&!$('chamfer-review').hidden);
  const ids=await page.evaluate(()=>readParameters().profileLines.map(line=>line.id));
  assert.equal(ids[1],ids[0].replace('i1:','i2:'));
  assert.equal(await sides(),undefined);
  await flip('i1');
  await by('chamfer-callout').waitFor({state:'visible'});
  assert.equal((await sides())[0].id,ids[0]);
  await flip('i1');
  await page.waitForFunction(()=>!$('chamfer-review').hidden&&$('chamfer-callout').hidden);
  const manual=await sides();
  await by('tab-strategy').click();
  await by('chamferPrepared').check();await by('generate').click();
  await page.waitForFunction(()=>result?.chamfer?.edges.length===2);
  await by('save-operation').click();
  await page.waitForFunction(()=>entries[0]?.result?.chamfer);
  const saved=await page.evaluate(()=>serializeProject(captureProjectState()));
  assert.equal(JSON.parse(saved).version,47);
  await page.reload();await by('startup-continue').click();
  await by('project-file').setInputFiles({name:'Plates.ofcam',mimeType:'application/json',buffer:Buffer.from(saved)});
  await page.locator('#program-list button').filter({hasText:'Edit'}).first().click();
  await by('tab-area').click();await waitPicks(2);
  assert.deepEqual(await sides(),manual);
  assert.equal(await page.evaluate(()=>draftNeedsAreaReview),false);
  assert.deepEqual(errors,[]);
  console.log('PASS: two instances, rim and line arrows, selection changes, validated paths, edit and reopen.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
