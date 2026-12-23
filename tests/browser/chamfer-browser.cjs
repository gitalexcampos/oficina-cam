// Run against the local portable build with a fresh offline browser context.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');

function box(w=42,h=28,d=8){
 const corners=[[0,0],[w,0],[w,h],[0,h]];
 const v=[0,-d].flatMap(z=>corners.map(q=>[...q,z]));
 const quads=[[0,1,2,3],[4,7,6,5],[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0]];
 return {size:[w,h,d],triangles:quads.flatMap(([a,b,c,e])=>[[a,b,c],[a,c,e]].map(tri=>tri.flatMap(i=>v[i])))};
}

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1510,height:890},offline:true});
  const errors=[];
  page.on('pageerror',error=>{errors.push(error.message);console.error(error.message);});
  const by=id=>page.locator('#'+id);
  page.setDefaultTimeout(18000);
  await page.goto(pathToFileURL(path.resolve(process.argv[2]||'portable-output','Oficina-CAM.html')).href);
  await by('startup-continue').click();
  await page.evaluate(m=>setModel(m,'Plate.stl'),box());
  await page.locator('[aria-controls="ribbon-contours-menu"]').click();
  await page.locator('#ribbon-contours-menu [data-cam-help="chamfer"]').click();
  assert.equal(await by('operation-library-select').inputValue(),'default-vbit-90-01-3175');
  assert.equal(await by('chamferDepth').isDisabled(),true);
  assert.equal(await by('chamferPrepared').isChecked(),false);
  for(const [lang,title] of Object.entries({en:'2D Chamfer',es:'Chaflán 2D',de:'2D-Fase',it:'Smusso 2D',fr:'Chanfrein 2D',ru:'2D-фаска',tr:'2B Pah Kırma',pt:'Chanfro 2D'})){
   await page.evaluate(lang=>setLanguage(lang),lang);
   assert.equal(await by('chamfer-controls').locator('h3').innerText(),title);
   if(lang!=='pt')assert.doesNotMatch(await by('chamfer-auto-fields').textContent(),/Unir arestas|Detectar lado/);
   if(lang!=='pt')assert.doesNotMatch(await by('chamfer-controls').innerText(),/aresta preparada|Largura do chanfro|ponta abaixo|Profundidade do chanfro/);
  }
  await page.evaluate(()=>setLanguage('en'));
  await by('tab-area').click();
  assert.equal(await by('chamferAutoChain').isChecked(),true);
  assert.equal(await by('chamferAutoSide').isChecked(),true);
  assert.equal(await by('silhouetteSide').isVisible(),false);
  await by('pick-model-lines').click();
  assert.equal(await by('chamferLineSide').isVisible(),false);
  await by('chamferAutoSide').uncheck();
  assert.equal(await by('chamferLineSide').isVisible(),true);
  await by('pick-silhouette').click();
  await by('silhouetteSide').selectOption('outside');
  await by('chamferAutoSide').check();
  assert.equal(await by('silhouetteSide').isVisible(),false);
  await by('tab-strategy').click();
  await by('chamferDimension').selectOption('depth');
  await by('chamferDepth').fill('0.45');
  assert.equal(Number(await by('chamferWidth').inputValue()),.45);
  await by('chamferPasses').fill('2');
  await by('chamferPrepared').check();
  await by('generate').click();
  await page.waitForFunction(()=>result?.p.operation==='chamfer'&&result.chamfer?.levels.length===2);
  await by('save-operation').click();
  await page.waitForFunction(()=>entries.at(-1)?.result?.p.operation==='chamfer');
  const info=await page.evaluate(()=>{
   const saved=parseProject(serializeProject(captureProjectState()));
   const program=createProgram(entries);
   const p=saved.operations[0].parameters;
   return [p.chamferAutoChain,p.chamferAutoSide,p.chamferDepth,program.operations[0].result.chamfer.levels,
    [...programGcodeLines(program,{postProcessor:'mach3'})].join('\n').includes('Z-0.65')];
  });
  assert.deepEqual(info,[true,true,.45,[-.425,-.65],true]);
  await page.locator('#program-list button').filter({hasText:'Edit'}).last().click();
  await by('tab-strategy').click();
  assert.equal(await by('chamferDimension').inputValue(),'depth');
  assert.equal(await by('chamferAutoChain').isChecked(),true);
  assert.equal(await by('chamferAutoSide').isChecked(),true);
  assert.equal(await by('chamferPrepared').isChecked(),true);
  await by('chamferTipOffset').fill('.25');
  assert.equal(await by('chamferPrepared').isChecked(),false);
  await by('chamferPrepared').check();
  await by('generate').click();
  await page.waitForFunction(()=>result?.chamfer?.levels.at(-1)===-.7);
  await by('tab-area').click();
  await by('chamferAutoChain').uncheck();
  assert.equal(await by('chamferPrepared').isChecked(),false);
  assert.equal(await page.evaluate(()=>result===null),true);
  await page.evaluate(()=>{
   const legacy=readParameters();
   delete legacy.chamferAutoChain;
   delete legacy.chamferAutoSide;
   applyParameterInputs(legacy);
   invalidate();
  });
  assert.equal(await by('chamferAutoChain').isChecked(),false);
  assert.equal(await by('chamferAutoSide').isChecked(),false);
  assert.equal(await by('silhouetteSide').isVisible(),true);
  // Pick opposite edges first. Add a bridge, remove it and finally close the loop.
  await by('chamferAutoChain').check();
  await by('chamferAutoSide').check();
  await by('pick-model-lines').click();
  const rect=await by('view').boundingBox();
  const pick=async(point,count,chains)=>{
   const [x,y]=await page.evaluate(q=>faceProjection(q),point);
   await page.mouse.click(rect.x+x,rect.y+y);
   await page.waitForFunction(value=>profileLines.length===value,count);
   assert.match(await by('area-summary').innerText(),new RegExp('Edge chains.*'+chains+'$'));
  };
  await pick([21,0,0],1,1);
  await pick([21,28,0],2,2);
  await pick([42,14,0],3,1);
  await pick([42,14,0],2,2);
  await pick([0,14,0],3,1);
  await pick([42,14,0],4,1);
  await by('pick-model-lines').click();
  await by('tab-strategy').click();
  assert.equal(await by('chamferPrepared').isChecked(),false);
  await by('chamferPrepared').check();
  await by('generate').click();
  await page.waitForFunction(()=>result?.chamfer?.edges.length===1);
  assert.deepEqual(await page.evaluate(()=>{
   const edge=result.chamfer.edges[0];
   return [edge.closed,edge.side,edge.members.length];
  }),[true,'outside',4]);
  // A screen-space click changes just the indicated edge. A conflicting
  // override invalidates the old path even when the picker is no longer active.
  await by('tab-area').click();
  await page.waitForFunction(()=>!document.getElementById('chamfer-review').hidden&&
    document.getElementById('chamfer-edge').options.length===4);
  const arrow=await page.evaluate(()=>{
   for(let y=0;y<H;y+=6)for(let x=0;x<W;x+=6){
    const hit=chamferEditor.hit(x,y);if(hit)return hit;
   }
  });
  assert.ok(arrow);
  const view=await by('view').boundingBox();
  await page.mouse.click(view.x+arrow.x,view.y+arrow.y);
  await by('chamfer-callout').waitFor({state:'visible'});
  const overrides=await page.evaluate(()=>readParameters().chamferSides);
  assert.deepEqual(overrides.map(e=>e.id),[arrow.id]);
  assert.equal(await page.evaluate(()=>result===null),true);
  assert.equal(await by('chamferPrepared').isChecked(),false);
  await page.locator('#chamfer-pick-modes [data-kind=edge]').click();
  const another=await page.evaluate(id=>{
   const {a,b}=profileLines.find(line=>line.id!==id);
   return a.map((v,i)=>(v+b[i])/2);
  },arrow.id);
  for(const n of [3,4]){
   const [x,y]=await page.evaluate(q=>faceProjection(q),another);
   await page.mouse.click(view.x+x,view.y+y);
   await page.waitForFunction(count=>profileLines.length===count,n);
   assert.deepEqual(await page.evaluate(()=>readParameters().chamferSides),overrides);
  }
  await by('chamfer-reset-sides').click();
  await page.waitForFunction(()=>!document.getElementById('chamfer-review').hidden&&
    document.getElementById('chamfer-error').hidden);
  assert.equal(await page.evaluate(()=>readParameters().chamferSides),undefined);
  await by('area-clear').click();
  await page.locator('#chamfer-pick-modes [data-kind=loop]').click();
  await pick([21,0,0],4,1);
  await by('area-clear').click();
  assert.equal(await page.evaluate(()=>profileLines.length),0);
  assert.deepEqual(errors,[]);
  console.log('PASS: 2D Chamfer, eight languages, silhouette, edge picking and chaining, two passes, project, Mach3, edit and recalculation.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
