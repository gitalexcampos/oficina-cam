// Set CAM_BROWSER and NODE_PATH as for controller-browser.cjs.
// Optional CAM_PORTABLE=path/to/Oficina-CAM.html and argv[2] for local evidence.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');

// Closed square stock with a recessed floor. Both rims have connected edges.
function pocket(){
 const triangles=[];
 const ring=(inset,z)=>[[inset,inset,z],[40-inset,inset,z],[40-inset,40-inset,z],[inset,40-inset,z]];
 const base=ring(0,-8),outer=ring(0,0),inner=ring(6,0),floor=ring(6,-4);
 const quad=(a,b,c,d)=>triangles.push([...a,...b,...c],[...a,...c,...d]);
 quad(...base.slice().reverse());quad(...floor);
 for(let i=0;i<4;i++){
  const j=(i+1)%4;
  quad(base[i],base[j],outer[j],outer[i]);
  quad(outer[i],outer[j],inner[j],inner[i]);
  quad(inner[i],inner[j],floor[j],floor[i]);
 }
 return {size:[40,40,8],triangles};
}
async function project(){
 const {serializeProject}=await import('../../src/projects/project.js');
 const setup={marginX:5,marginY:5,top:0,bottomMargin:0,originPoint:0,originX:0,originY:0,originZValue:0,
  originAxis:'x+',originRef:'stock',originZ:'stock-top'};
 const common={...setup,diameter:6,tool:'flat',flutes:2,step:1.25,resolution:.45,feed:800,plunge:150,rpm:15000,safe:4,
  depth:3,flute:20,reach:26,allowance:0,direction:'x',pathControl:'continuous',meshMode:'adaptive',meshTolerance:.1,
  limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'custom',limitBottomOffset:-4,areaMode:'stock',
  adaptiveLoad:.8,adaptiveFineStep:1,adaptiveHelixDiameter:1.5,adaptiveRampAngle:3};
 const operations=[
  {toolNumber:1,name:'3D Roughing',parameters:{...common,operation:'adaptive3d'}},
  {toolNumber:2,name:'3D Parallel',parameters:{...common,operation:'parallel',tool:'ball',diameter:4}},
  {toolNumber:1,name:'2D Contour',parameters:{...common,operation:'profile2d',areaMode:'silhouette',silhouetteSide:'outside',
   profilePassMode:'multiple',profileRampAngle:3,profileWidth:0,limitBottomRef:'model-bottom',limitBottomOffset:0,
   profileTabs:true,profileTabWidth:3,profileTabHeight:1,profileTabCount:4,profileTabSpacing:32,
   profileTabShape:'rectangular',profileTabPosition:'distance',profileTabPoints:[]}}
 ].map((e,i)=>({...e,id:i+1,selected:true}));
 return serializeProject({name:'DDCS T1 T2 T1',originalModel:pocket(),operations,setup,postProcessor:'ddcs41',
  rotation:[0,0,0],tools:[],draft:operations[0]});
}

function unzip(bytes){
 const files=[];
 for(let i=0;bytes.readUInt32LE(i)===0x04034b50;){
  assert.equal(bytes.readUInt16LE(i+8),0);
  const endName=i+30+bytes.readUInt16LE(i+26),start=endName+bytes.readUInt16LE(i+28),end=start+bytes.readUInt32LE(i+18);
  files.push({name:bytes.toString('utf8',i+30,endName),text:bytes.toString('utf8',start,end).replaceAll('\r','')});
  i=end;
 }
 return files;
}

(async()=>{
 const {createDevServer}=await import('../../scripts/development/serve.mjs');
 const html=process.env.CAM_PORTABLE,server=html?null:createDevServer();
 if(server)await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const dir=process.argv[2];
 if(dir)fs.mkdirSync(dir,{recursive:true});
 let browser,page;
 try{
  const sample=Buffer.from(await project());
  if(dir)fs.writeFileSync(path.join(dir,'DDCS-T1-T2-T1.ofcam'),sample);
  browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
  page=await browser.newPage({offline:!!html,viewport:{width:1366,height:768},acceptDownloads:true});
  page.setDefaultTimeout(20000);
  const errors=[],downloads=[],by=id=>page.locator('#'+id);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('download',d=>downloads.push(d.suggestedFilename()));
  await page.goto(html?pathToFileURL(html).href:'http://127.0.0.1:'+server.address().port);
  await by('startup-continue').click();
  await by('project-file').setInputFiles({name:'DDCS.ofcam',mimeType:'application/json',buffer:sample});
  await page.locator('#program-list .operation-node').first().waitFor();
  await by('program-recalculate').evaluate(b=>b.click());
  await by('recalc-dialog-close').click({timeout:60000});
  await page.locator('button[data-panel="output"]').first().click();
  await by('post-processor').selectOption('ddcs41');
  const plan=by('post-file-plan');
  await plan.waitFor();
  assert.match(await plan.textContent(),/ZIP.*T1 → T2 → T1/);
  const download=async()=>{
   const [d]=await Promise.all([page.waitForEvent('download'),by('export').click()]);
   return fs.readFileSync(await d.path());
  };
  const bytes=await download();
  assert.deepEqual(downloads,['oficina-ddcs41-NC.zip']);
  if(dir){
   fs.writeFileSync(path.join(dir,downloads[0]),bytes);
   await by('export').scrollIntoViewIfNeeded();
   await page.screenshot({path:path.join(dir,'DDCS-export.png')});
  }
  const files=unzip(bytes);
  assert.equal(files.length,3);
  await by('code').click();
  const preview=by('nc-file-preview');
  await preview.waitFor();
  assert.deepEqual(await preview.locator('option').allTextContents(),files.map(f=>f.name));
  for(const [index,{name,text}] of files.entries()){
   assert.ok(name.startsWith(['01-T1-','02-T2-','03-T1-'][index]));
   assert.match(text,/^M30$/m);
   assert.doesNotMatch(text,/^(?:T\d+\s+)?M0?[06]$/m);
   await preview.selectOption({index});
   const shown=await page.locator('#modalbody pre').textContent();
   assert.equal(shown.length,Math.min(text.length,180000));
   assert.ok(text.startsWith(shown));
  }
  await by('close').click();
  await by('post-manual-pause').check();
  assert.equal(await plan.isVisible(),false);
  assert.equal((String(await download()).match(/^M0$/gm)||[]).length,2);
  assert.match(downloads[1],/\.nc$/);
  await by('post-processor').selectOption('mach3');
  assert.equal(await plan.isVisible(),false);
  await by('post-separate-tools').check();
  assert.equal(unzip(await download()).length,3);
  await by('post-manual-pause').check();
  assert.equal(await by('post-separate-tools').isChecked(),false);
  await by('post-processor').selectOption('ddcs41');
  await page.locator('.operation-select').nth(1).uncheck();
  assert.equal(await plan.isVisible(),false);
  assert.match(String(await download()),/^M30$/m);
  assert.match(downloads[3],/\.nc$/);
  assert.deepEqual(errors,[]);
  console.log('PASS',html?'portable':'web','T1 → T2 → T1, preview, ZIP, M0, Mach3, T1 only',downloads);
 }catch(error){
  if(page)console.error(await page.locator('#status,#program-summary,#post-file-feedback,#calculation-status').allTextContents());
  throw error;
 }finally{await browser?.close();server?.close();}
})().catch(e=>{console.error(e.stack.slice(0,650));process.exitCode=1;});
