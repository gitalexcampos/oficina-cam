// Set CAM_BROWSER and make playwright-core available. For offline use, set CAM_PORTABLE.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');

// A 530 mm plate with two square recesses on a 500 mm pitch. Build the
// STL in memory so the test exercises the same importer as a user file.
function plate(){
 const triangles=[];
 const face=(a,b,c,d)=>triangles.push([...a,...b,...c],[...a,...c,...d]);
 const rect=(x,y,X,Y,z)=>[[x,y,z],[X,y,z],[X,Y,z],[x,Y,z]];
 function walls(points){
  for(const [i,a] of points.entries()){
   const b=points[(i+1)%4];
   face(a,b,[b[0],b[1],0],[a[0],a[1],0]);
  }
 }
 const xs=[0,5,25,505,525,530],ys=[0,5,25,30];
 for(let i=1;i<xs.length;i++)for(let j=1;j<ys.length;j++){
  const recessed=j===2&&(i===2||i===4);
  const points=rect(xs[i-1],ys[j-1],xs[i],ys[j],recessed?-12.5:0);
  face(...points);
  if(recessed)walls(points.reverse());
 }
 const base=rect(0,0,530,30,-14.5);
 walls(base);face(...base.reverse());
 return {triangles};
}

(async()=>{
 const {createDevServer}=await import('../../scripts/development/serve.mjs');
 const {exportBinarySTL}=await import('../../src/importers/stl-export.js');
 const {ncMotionRecords}=await import('../helpers/nc-test-parser.mjs');
 const {parseProject}=await import('../../src/projects/project.js');
 const html=process.env.CAM_PORTABLE,server=html?null:createDevServer();
 if(server)await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url=html?pathToFileURL(html).href:'http://127.0.0.1:'+server.address().port;
 let browser,page;
 const errors=[],by=id=>page.locator('#'+id);
 const edit=()=>page.locator('#program-list button').filter({hasText:'Edit'}).last().click();
 async function launch(){
  page=await browser.newPage({offline:!!html,viewport:{width:1440,height:950}});
  await page.addInitScript(()=>{delete window.showOpenFilePicker;delete window.showSaveFilePicker;});
  page.setDefaultTimeout(15000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('dialog',dialog=>dialog.accept(dialog.type()==='prompt'?'Pocket order':undefined));
  await page.goto(url);
  await by('startup-continue').click();
 }
 async function calculate(){
  await by('generate').click();
  await page.waitForFunction(()=>!document.getElementById('save-operation').disabled,null,{timeout:30000});
  await by('save-operation').click();
 }
 async function audit(order){
  await page.locator('button[data-cam-help="output"]').click();
  await by('code').click();
  const nc=await page.locator('#modalbody pre').textContent();
  const {start,moves}=ncMotionRecords(nc.split(/\r?\n/));
  const sequence=[];
  let prev=start,crossings=0;
  for(const [mode,x,y,z] of moves){
   const [ax,ay,az]=prev;
   if((x<265)!==(ax<265)){
    assert.equal(mode,'G0');
    assert.ok(z>0&&z===az,'the web between pockets must be cleared');
    crossings++;
   }
   if(mode==='G1'&&z===az&&[-4,-8,-12].includes(z)&&(x!==ax||y!==ay)){
    const code=(x<265?'L':'R')+z;
    if(sequence.at(-1)!==code)sequence.push(code);
   }
   prev=[x,y,z];
  }
  if(order==='cavity'){
   const a=sequence[0]?.[0],b=a==='L'?'R':'L';
   assert.deepEqual(sequence,[a+'-4',a+'-8',a+'-12',b+'-4',b+'-8',b+'-12']);
   assert.equal(crossings,1);
  }else{
   assert.deepEqual(sequence.map(code=>Number(code.slice(1))),[-4,-4,-8,-8,-12,-12]);
   assert.equal(crossings,3);
  }
  console.log(order,sequence.join(' '),crossings,'transfers');
  await by('close').click();
 }
 async function save(order){
  const download=page.waitForEvent('download');
  await by('ribbon-project-save').click();
  const chunks=[];
  for await(const chunk of await (await download).createReadStream())chunks.push(chunk);
  const buffer=Buffer.concat(chunks);
  const saved=parseProject(buffer.toString('utf8'));
  assert.equal(saved.operations[0].parameters.contourOrder,order);
  return buffer;
 }
 async function reopen(buffer,order){
  await page.close();
  await launch();
  await by('project-file').setInputFiles({name:'Pockets.ofcam',mimeType:'application/json',buffer});
  await edit();
  await by('tab-strategy').click();
  assert.equal(await by('contourOrder').inputValue(),order);
  assert.equal(await by('depth').inputValue(),'4');
 }
 try{
  browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
  await launch();
  await by('file').setInputFiles({name:'Two pockets.stl',mimeType:'model/stl',buffer:Buffer.from(exportBinarySTL(plate()))});
  await page.waitForFunction(()=>document.body.innerText.includes('Two pockets.stl'));
  await page.locator('#workbench-operations button[data-cam-help="adaptive3d"]').click();
  await by('contourOrder').waitFor({state:'visible'});
  assert.equal(await by('contourOrder').inputValue(),'cavity');
  for(const [language,text] of Object.entries({pt:'Por cavidade',de:'Nach Tasche',es:'Por cavidad',fr:'Par poche',it:'Per tasca',ru:'По карманам',en:'By pocket'})){
   await by('app-language').selectOption(language);
   await page.waitForFunction(expected=>document.getElementById('contourOrder').selectedOptions[0].textContent===expected,text);
  }
  for(const strategy of ['engagement','trochoidal','auto','contour']){
   await by('adaptiveStrategy').selectOption(strategy);
   assert.ok(await by('contourOrder').isVisible());
   assert.equal(await by('contourOrder').inputValue(),'cavity');
  }
  await by('tab-tool').click();
  await by('tool').selectOption('flat');
  for(const [id,value] of Object.entries({diameter:4,flute:20,reach:25,feed:1000,plunge:333,rpm:12000}))await by(id).fill(String(value));
  await by('tab-strategy').click();
  for(const [id,value] of Object.entries({depth:4,allowance:.2,resolution:.5,adaptiveLoad:1.6,adaptiveFineStep:0,adaptiveHelixDiameter:2,adaptiveRampAngle:6}))await by(id).fill(String(value));
  await calculate();
  await audit('cavity');
  const first=await save('cavity');
  await reopen(first,'cavity');
  await by('contourOrder').selectOption('layer');
  assert.ok(await by('save-operation').isDisabled());
  await calculate();
  await audit('layer');
  const second=await save('layer');
  await reopen(second,'layer');
  assert.deepEqual(errors,[]);
  console.log('PASS 3D Roughing, seven languages, posted Mach3 motion, edit and reopen for both orders');
 }catch(error){
  if(page&&!page.isClosed())console.error(await page.locator('#status,#area-summary,#calculation-status').allTextContents());
  throw error;
 }finally{await browser?.close();server?.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
