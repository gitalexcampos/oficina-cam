// Generate the illustrated manual from an actual portable build, without network access.
// Set CAM_BROWSER to the Chromium/Edge executable and install playwright-core like the other browser tests.
// node tests/browser/manual-screenshots.cjs <portable directory> <preview directory> [en pt es de it fr tr pl]
// Review the output before copying the JPEGs to docs/manual/screenshots/. Use the English workspace
// and simulation photos for docs/screenshots/screenshot-oficina-cam-{workspace,simulation}.jpg as well.
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const {version}=require('../../package.json');
const languages=['en','pt','es','de','it','fr','tr','pl'];
const names={
 flower:['Rosette','Roseta','Roseta','Rosette','Rosetta','Rosace','Rozet','Rozeta'],
 island:['Island','Ilha','Isla','Insel','Isola','Îlot','Ada','Wyspa'],
 surface:['Surface','Superfície','Superficie','Oberfläche','Superficie','Surface','Yüzey','Powierzchnia']
};
const operations={
 vcarve:'Entalhe em V',trace:'Gravação em Linha',roughing2d:'Desbaste 2D',
 roughing3d:'Desbaste 3D',scallop:'Crista Constante','z-contour':'Contorno 3D em Z'
};
const fixturePath=file=>path.join(__dirname,'../fixtures',file);
const upload=(name,mimeType,data)=>({name,mimeType,buffer:Buffer.from(data)});

function pocket(){
 const triangles=[],square=(d,z)=>[[d,d,z],[40-d,d,z],[40-d,40-d,z],[d,40-d,z]];
 const quad=(a,b,c,d)=>triangles.push([...a,...b,...c],[...a,...c,...d]);
 const rings=[square(0,-10),square(0,0),square(5,0),square(8,-8),square(15,-8),square(17,0)];
 for(let k=1;k<rings.length;k++)for(let i=0;i<4;i++){
  const j=(i+1)%4;
  quad(rings[k-1][i],rings[k-1][j],rings[k][j],rings[k][i]);
 }
 quad(...rings[0].reverse());quad(...rings.at(-1));
 return {size:[40,40,10],triangles};
}
async function heightmap(){
 const {grayPNG16}=await import('../../src/images/relief-core.js');
 const n=320,tones=new Float32Array(n*n);
 for(let i=0;i<n*n;i++){
  const x=((i%n)-n/2)/(n/2),y=(Math.floor(i/n)-n/2)/(n/2),r=Math.hypot(x,y),a=Math.atan2(y,x);
  const rim=Math.exp(-(((r-.88)/.045)**2));
  const flower=Math.max(0,1-((r-.415)/.34)**2)*(.55+.45*Math.cos(9*a+.8*r));
  tones[i]=Math.min(1,.7*rim+.8*flower+Math.exp(-((r/.14)**2)));
 }
 return upload('Rosette.png','image/png',grayPNG16(tones,n,n));
}

// Generate projects with the public project serializer. The UI recalculates every toolpath.
async function project(id,lang){
 const {serializeProject}=await import('../../src/projects/project.js');
 const {translateText}=await import('../../src/i18n/i18n.js');
 const index=languages.indexOf(lang),vector=id==='vcarve'||id==='trace';
 let name=names.island[index],toolNumber=1,originalModel;
 const setup={top:0,marginX:0,marginY:0,bottomMargin:0,originRef:'stock',originZ:'stock-top',originPoint:0,originAxis:'x+'};
 let p={tool:'ball',diameter:3,flute:20,reach:32,step:.5,depth:.5,feed:900,plunge:160,rpm:15000,safe:5,direction:'x',
  resolution:.25,meshTolerance:.08,meshMode:'adaptive',pathControl:'continuous',allowance:0,
  limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'model-bottom',limitBottomOffset:0,areaMode:'stock'};
 if(vector){
  const {readDXF,prepareDXFDrawing,dxfStockModel}=await import('../../src/importers/dxf.js');
  const flower=id==='vcarve',margin=flower?5:3;
  name=flower?names.flower[index]:'Trace';toolNumber=21;
  const raw=flower?fs.readFileSync(path.join(__dirname,'../../docs/manual/examples/Rosette.dxf'),'utf8'):fs.readFileSync(fixturePath('trace.dxf'),'utf8');
  originalModel=dxfStockModel(prepareDXFDrawing(readDXF(raw),{unit:'mm',thickness:flower?12:3,name:name+'.dxf'}));
  Object.assign(setup,{marginX:margin,marginY:margin,top:flower?0:1,originRef:'model',originPoint:flower?4:0});
  p={...p,operation:id,tool:'vbit',vAngle:60,areaMode:'dxf-profile',limitBottomRef:'stock-bottom',step:1,safe:6,flutes:2,
   ...flower?{dxfProfileIds:[0],tipDiameter:.2,diameter:10,depth:5.5,flute:10,reach:25,shankDiameter:6,feed:1200,plunge:300,rpm:18000,resolution:.1,meshTolerance:.06}
    :{dxfProfileIds:[0,1,2,6],tipDiameter:0,diameter:6,flute:6,reach:12,feed:600,plunge:120,rpm:12000,resolution:.2}};
 }else if(id==='roughing2d'){
  const {fixture}=await import('../helpers/adaptive-2d-benchmark-fixtures.mjs');
  const test=fixture(true);
  originalModel=test.model;
  p={...test.p,adaptive2dStrategy:'engagement',adaptive2dMotion:'hybrid',adaptive2dHelixDiameter:2};
 }else if(id==='roughing3d'){
  const {demoAdaptive3D}=await import('../../src/cam/adaptive/adaptive-3d.js');
  originalModel=demoAdaptive3D();
  p={...p,operation:'adaptive3d',tool:'flat',diameter:4,step:1,depth:2,adaptiveLoad:.8,adaptiveFineStep:.5,
   adaptiveHelixDiameter:2,adaptiveRampAngle:3,adaptiveEngagement:true,adaptiveStrategy:'auto',adaptiveMotion:'hybrid',allowance:.1};
 }else if(id==='scallop'){
  const {demo}=await import('../../src/cam/engine.js');
  name=names.surface[index];originalModel=demo();
  p={...p,diameter:6,flute:26,depth:1,operation:'scallop',zPrecleared:true,zRegion:[[4,4],[68,68]],scallopHeight:.07,zSlopeMin:0,zSlopeMax:45};
 }else{
  originalModel=pocket();
  p={...p,operation:'zContour',zPrecleared:true,zRegion:[[4,4],[36,36]],depth:.7,zSlopeMin:30,zSlopeMax:90,limitBottomRef:'custom',limitBottomOffset:-7.7};
 }
 p.shankDiameter??=p.diameter;
 const draft={name:translateText(operations[id],lang),toolNumber,parameters:{...p,...setup}};
 const data=serializeProject({name,modelName:name+(vector?'.dxf':'.stl'),originalModel,rotation:[0,0,0],setup,draft,
  operations:[{...draft,id:1}],tools:[],machine:{name:'CNC',holderDiameter:20,holderLength:28}});
 return upload(name+'.ofcam','application/octet-stream',data);
}

async function capture(browser,url,out,lang,op){
 const page=await browser.newPage({offline:true,locale:lang,viewport:{width:1500,height:1000},serviceWorkers:'block'});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
 page.on('dialog',async d=>{errors.push(d.message());await d.dismiss()});
 await page.addInitScript(()=>{delete window.showOpenFilePicker;delete window.showSaveFilePicker});
 const $=id=>page.locator('#'+id),click=id=>$(id).click();
 async function shot(name,dialog){
  const file=path.join(out,name+'-'+lang+'.jpg');
  await page.mouse.move(2,2);
  await page.evaluate(()=>{document.activeElement?.blur();return new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok())))});
  assert((await page.locator('html').getAttribute('lang')).startsWith(lang));
  const settings={path:file,type:'jpeg',quality:86,animations:'disabled',caret:'hide'};
  if(!dialog&&name!=='workspace'&&name!=='simulation'){
   const box=await page.locator('article:has(#view)').first().boundingBox();
   settings.clip={x:box.x,y:box.y,width:page.viewportSize().width-box.x,height:box.height};
  }
  await (dialog||page).screenshot(settings);
  console.log(lang,name,fs.statSync(file).size);
 }
 try{
  await page.goto(url);
  await $('cam-boot').waitFor({state:'detached'});
  await $('startup-language').selectOption(lang);
  await click('startup-continue');
  await $('cam-startup').waitFor({state:'hidden'});
  assert.equal(await $('web-version').innerText(),'v'+version);
  if(['relief','vector','photo'].includes(op)){
   const source=op==='relief'?await heightmap():fixturePath(op==='photo'?'retrato.jpg':'preparacao/Logo.png');
   const chooser=page.waitForEvent('filechooser');
   await click('ribbon-model');await(await chooser).setFiles(source);
   await $('relief-tab').waitFor();
   if(op==='photo'){
    await click('photo-tab');
    await $('photo-profile').selectOption('classic');
    await $('photo-material').selectOption('oak');
    for(const [key,value] of [['relief-width','128'],['photo-depth','0.39'],['photo-spacing','0.70'],['photo-angle','36'],['photo-contrast','1.6']]){
     await $(key).fill(value);await $(key).blur();
    }
    await page.locator('#photo-visual[aria-busy=false]').waitFor();
   }else if(op==='vector'){
    await click('vector-tab');
    const settled=()=>page.locator('#vector-visual[aria-busy=false]').waitFor();
    await settled();
    await $('vector-output').selectOption('center');await settled();
    await $('vector-view').selectOption('both');await settled();
   }
   await page.locator('#relief-accept:enabled').waitFor();
   await shot(op,page.locator('dialog.relief-import'));
  }else{
   await $('project-file').setInputFiles(await project(op,lang));
   await page.waitForFunction(()=>!projectIOBusy&&entries.length===1);
   await page.evaluate(async()=>await recalculateProgram());
   await page.locator('#recalc-dialog[data-state=done]').waitFor({timeout:65000});
   await click('recalc-dialog-close');
   assert(await page.evaluate(()=>entries[0].result?.paths?.length>0),'Empty toolpath');
   await click('iso');await click('fit');
   if(op==='vcarve'){
    await shot('workspace');
    await page.locator('.ribbon button[data-panel="simulation"]').first().click();
    await $('sim-material').selectOption('oak');await click('sim-end');
    const done=()=>page.waitForFunction(()=>document.getElementById('sim-progress').value==='1000',null,{timeout:60000});
    await done();await click('sim-inspect');await done();
    await shot('simulation');await click('close-inspector');
   }
   if(op==='trace')await click('topview');
   await page.locator('.operation-node').first().click();
   await click('tab-strategy');
   const field=({roughing2d:'roughing2dStrategy',roughing3d:'adaptiveStrategy',scallop:'scallopHeight',vcarve:'meshTolerance'})[op];
   if(field)await $(field).evaluate(input=>input.closest('label')?.scrollIntoView({block:'start',behavior:'instant'}));
   if(!['trace','vcarve'].includes(op)){
    const box=await $('view').boundingBox();
    await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.wheel(0,150);
   }
   await shot(op);
  }
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
}
(async()=>{
 const [portable,output,...selection]=process.argv.slice(2);
 assert(portable&&output,'Specify portable and output directories');
 const url=pathToFileURL(path.resolve(portable,'Oficina-CAM.html')).href;
 const langs=selection.length?selection:languages;
 assert(langs.every(lang=>languages.includes(lang)),'Unknown language');
 fs.mkdirSync(output,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,
  args:['--disable-background-networking','--disable-component-update','--disable-sync','--enable-unsafe-swiftshader','--no-first-run']});
 try{
  for(const lang of langs)for(const op of [...Object.keys(operations),'relief','photo','vector'])await capture(browser,url,output,lang,op);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
