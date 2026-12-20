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
  for(const [lang,title] of Object.entries({en:'2D Chamfer',es:'Chaflán 2D',de:'2D-Fase',it:'Smusso 2D',fr:'Chanfrein 2D',ru:'2D-фаска',pt:'Chanfro 2D'})){
   await page.evaluate(lang=>setLanguage(lang),lang);
   assert.equal(await by('chamfer-controls').locator('h3').innerText(),title);
   if(lang!=='pt')assert.doesNotMatch(await by('chamfer-controls').innerText(),/aresta preparada|Largura do chanfro|ponta abaixo|Profundidade do chanfro/);
  }
  await page.evaluate(()=>setLanguage('en'));
  await by('tab-area').click();
  assert.equal(await by('pick-model-lines').isVisible(),true);
  await by('pick-silhouette').click();
  await by('silhouetteSide').selectOption('outside');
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
   return [saved.operations[0].parameters.chamferDepth,program.operations[0].result.chamfer.levels,
    [...programGcodeLines(program,{postProcessor:'mach3'})].join('\n').includes('Z-0.65')];
  });
  assert.deepEqual(info,[.45,[-.425,-.65],true]);
  await page.locator('#program-list button').filter({hasText:'Edit'}).last().click();
  await by('tab-strategy').click();
  assert.equal(await by('chamferDimension').inputValue(),'depth');
  assert.equal(await by('chamferPrepared').isChecked(),true);
  await by('chamferTipOffset').fill('.25');
  assert.equal(await by('chamferPrepared').isChecked(),false);
  await by('chamferPrepared').check();
  await by('generate').click();
  await page.waitForFunction(()=>result?.chamfer?.levels.at(-1)===-.7);
  assert.deepEqual(errors,[]);
  console.log('PASS: 2D Chamfer, seven languages, silhouette, two passes, project, Mach3, edit and recalculation.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
