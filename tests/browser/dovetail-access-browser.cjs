// Set CAM_BROWSER and optionally CAM_PORTABLE to check the offline build.
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function example(operation,blind,marginX){
 const {serializeProject}=await import('../../src/projects/project.js');
 const {readDXF,prepareDXFDrawing,dxfStockModel,dxfPaths}=await import('../../src/importers/dxf.js');
 const {drawingContourLines}=await import('../../src/cam/2d/profile-lines.js');
 const line=(x,y,X,Y)=>[0,'LINE',10,x,20,y,11,X,21,Y];
 const dxf=[0,'SECTION',2,'HEADER',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'ENTITIES',
  ...line(0,30,blind?48:80,30),...line(0,0,80,0),...line(20,60,50,60),0,'ENDSEC',0,'EOF',''].join('\n');
 const originalModel=dxfStockModel(prepareDXFDrawing(readDXF(dxf),{unit:'mm',thickness:18,name:'Slot.dxf'}));
 const cut={id:'fixture',name:'Dovetail 12',toolNumber:42,tool:'dovetail',diameter:12,dovetailAngle:14,
  neckDiameter:6,neckLength:4,flute:8,shankDiameter:8,reach:25,flutes:2,feed:600,plunge:150,rpm:12000};
 const setup={top:0,marginX,marginY:0,bottomMargin:0,originRef:'stock',originZ:'stock-top',originPoint:0};
 const parameters={...setup,...cut,operation,direction:'x',resolution:.2,depth:6,safe:6,allowance:0,step:1,
  limitTopRef:'stock-top',limitBottomRef:'stock-top',limitBottomOffset:-6};
 if(operation==='trace')Object.assign(parameters,{areaMode:'dxf-profile',dxfProfileIds:[dxfPaths(originalModel.dxf)[0].id]});
 else Object.assign(parameters,{areaMode:'model-lines',profilePassMode:'single',profileLineSide:'center',
  profileLines:[drawingContourLines(originalModel.dxf)[0]]});
 const draft={name:operation,parameters,toolNumber:42};
 return Buffer.from(serializeProject({name:'Access',modelName:'Slot.dxf',originalModel,rotation:[0,0,0],setup,
  draft,operations:[{id:1,...draft}],tools:[cut]}));
}

(async()=>{
 const {createDevServer}=await import('../../scripts/development/serve.mjs');
 const html=process.env.CAM_PORTABLE,server=html?null:createDevServer();
 if(server)await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
  for(const [op,blind,margin] of [['trace',false,0],['profile2d',true,0],['trace',false,3]]){
   const page=await browser.newPage({offline:!!html,viewport:{width:1440,height:900}});
   page.setDefaultTimeout(15000);
   const errors=[],by=id=>page.locator('#'+id);
   page.on('pageerror',error=>{console.error(error.message);errors.push(error.message);});
   await page.goto(html?pathToFileURL(html).href:'http://127.0.0.1:'+server.address().port);
   await by('startup-continue').click();
   await by('project-file').setInputFiles({name:'Slot.ofcam',mimeType:'application/json',buffer:await example(op,blind,margin)});
   await page.locator('#program-list button').filter({hasText:'Edit'}).first().click();
   await by('tab-area').click();
   await by('dovetail-area-access').waitFor();
   assert.match(await by('dovetail-area-access').innerText(),/Side opening/);
   await by('tab-linking').click();
   await by('lead-enabled').check();
   if(process.env.CAM_SHOTS){
    await by('app-language').selectOption('pt');
    await page.waitForFunction(()=>document.getElementById('dovetail-link-access').innerText.includes('Abertura lateral'));
    await page.mouse.move(30,30);
    await page.screenshot({path:process.env.CAM_SHOTS+'/dovetail-'+(margin?'margin':op)+'.png'});
    await by('app-language').selectOption('en');
    await page.waitForFunction(()=>document.getElementById('dovetail-link-access').innerText.includes('Side opening'));
   }
   if(margin){
    assert.match(await by('dovetail-link-access').innerText(),/stock margin[\s\S]+X \+3 mm/);
    assert.equal(await by('dovetail-directions').isVisible(),false);
    assert.equal(await by('lead-reverse').isDisabled(),true);
   }else{
    assert.equal(await by('dovetail-start-B').isDisabled(),blind);
    await by(blind?'dovetail-start-A':'dovetail-start-B').click();
    assert.equal(await by(blind?'dovetail-start-A':'dovetail-start-B').getAttribute('aria-pressed'),'true');
    assert.equal(await by('lead-entry-mode').inputValue(),'preferred');
    const values=await Promise.all(['entry','exit'].map(role=>by('lead-'+role+'-x').inputValue()));
    assert.deepEqual(values,blind?['0','0']:['80','0']);
    await by('generate').click();
    await page.waitForFunction(()=>!document.getElementById('save-operation').disabled);
   }
   assert.deepEqual(errors,[]);
   await page.close();
  }
  console.log('PASS Dovetail · Trace, 2D Contour, direction pairs, blind return, margin diagnostic and calculation');
 }finally{await browser?.close();server?.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
