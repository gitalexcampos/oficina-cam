// Run with CAM_BROWSER and the directory of a standalone build.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1480,height:940},offline:true});
  const errors=[],by=id=>page.locator('#'+id);
  page.setDefaultTimeout(20000);
  page.on('pageerror',error=>{errors.push(error.message);console.error(error.message);});
  await page.goto(pathToFileURL(path.resolve(process.argv[2]||'portable-output','Oficina-CAM.html')).href);
  await by('startup-continue').click();
  await by('file').setInputFiles(path.resolve(__dirname,'../fixtures/closed-profile-hole.step'));
  await page.waitForFunction(()=>projectSource?.step&&model.size[0]===50);
  await by('project-unit').selectOption('in');
  await page.evaluate(()=>{
   $('originZ').value='custom';$('originZValue').value='-2.54';$('originAxis').value='y-';setupChanged();
  });
  const origin=()=>page.evaluate(()=>currentOrigin().position);
  const before=await origin();
  for(const cancel of [true,false]){
   await by('pick-zero').click();
   const [x,y]=await page.evaluate(()=>{
    const {left,top}=$('view').getBoundingClientRect(),[x,y]=faceProjection([37,17,0]);
    return [left+x,top+y];
   });
   await page.mouse.move(x,y);
   await page.waitForFunction(()=>zeroPick?.preview);
   assert.deepEqual(await origin(),before);
   assert.deepEqual(await page.evaluate(()=>zeroHoleOrigin(zeroPick.preview).position),[27,17,-2.54]);
   if(cancel){
    await page.keyboard.press('Escape');assert.deepEqual(await origin(),before);
   }else await page.mouse.click(x,y);
  }
  assert.deepEqual(await origin(),[27,17,-2.54]);
  assert.deepEqual(await page.evaluate(()=>[pickingZero,$('originRef').value,$('originAxis').value,$('originZ').value]),[false,'custom','y-','custom']);
  const setup=await page.evaluate(()=>parseProject(serializeProject(captureProjectState())).setup);
  assert.deepEqual([setup.originX,setup.originY,setup.originZValue],[27,17,-2.54]);
  assert.deepEqual(errors,[]);
  console.log('PASS: offline STEP import, inch display, 3D rim preview, Escape, custom XYZ and project round trip.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
