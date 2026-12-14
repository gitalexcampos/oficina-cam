// node tests/depth-portable.cjs <build folder> <image> <example name> <width in mm>
const {chromium}=require('playwright-core'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
(async()=>{
 const [out,file,name,mm]=process.argv.slice(2),browser=await chromium.launch({executablePath:process.env.CAM_BROWSER});
 try{
  for(const method of ['depth-v2-small','heightmap']){
   const ctx=await browser.newContext({offline:true,viewport:{width:1450,height:970}});
   const page=await ctx.newPage(),id=s=>page.locator('#'+s),errors=[],network=[];
   page.on('console',m=>{if(m.type()==='error') console.log(m.text());});
   page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
   await page.addInitScript(()=>{delete window.showOpenFilePicker;delete window.showSaveFilePicker;});
   async function open(button,source){const wait=page.waitForEvent('filechooser');await id(button).click();await (await wait).setFiles(source);}
   await page.goto(pathToFileURL(path.resolve(out,'Oficina-CAM.html')).href);
   await id('startup-language').selectOption('pt');await id('startup-continue').click();
   if(method==='depth-v2-small'){
    const revision=await page.evaluate(()=>projectRevision);
    await open('ribbon-model',file);await id('relief-method').selectOption(method);
    await id('relief-cancel').click();await page.waitForFunction(()=>!projectIOBusy);
    assert.equal(await page.evaluate(()=>projectRevision),revision);
   }
   await open('ribbon-model',file);
   assert.equal(await id('relief-method').inputValue(),'heightmap');
   await id('relief-width').fill(mm);await id('relief-range').fill('12');await id('relief-base').fill('3');
   await id('relief-method').selectOption(method);
   if(method==='depth-v2-small'){
    await id('depth-background').fill('30');await id('depth-volume').fill('0.85');
   }
   await page.waitForFunction(()=>!document.querySelector('#relief-accept').disabled||document.querySelector('#relief-size').textContent.includes('Falha'),null,{timeout:180000});
   console.log(method,await id('relief-size').innerText());assert.equal(await id('relief-accept').isEnabled(),true);
   await id('relief-accept').click();
   await page.waitForFunction(()=>projectSource?.format==='image'&&!projectIOBusy);
   const stem=path.join(out,name+'-'+(method==='heightmap'?'Mapa':'Alto-relevo'));
   const sample=await page.evaluate(({method,name})=>{
    const p={operation:'parallel',meshMode:'adaptive',meshTolerance:.05,tool:'ball',diameter:3,flute:20,step:.55,depth:1,resolution:.35,feed:650,plunge:150,rpm:12000,safe:6,allowance:0,top:0,margin:0,direction:'x',areaMode:'stock'};
    const r=generate(model,p),simulated=new Simulation(r,{quality:'detail'});
    while(!simulated.advance(simulated.plan.duration,100000,Infinity)){}
    const state=captureProjectState(),op={id:1,name:'Paralelo 3D',parameters:p,toolNumber:2};
    Object.assign(state,{name:name+' '+method,operations:[op],draft:{parameters:p,toolNumber:2}});
    const raw=serializeProject(state),saved=parseProject(raw);
    if((saved.source.relief.method??'heightmap')!==method)throw Error('Lost relief method');
    const s=simulated.stock, canvas=document.createElement('canvas');canvas.width=s.nx;canvas.height=s.ny;
    const ct=canvas.getContext('2d'),img=ct.createImageData(s.nx,s.ny);
    const h=(x,y)=>s.heights[Math.min(s.ny-1,Math.max(0,y))*s.nx+Math.min(s.nx-1,Math.max(0,x))];
    for(let y=0;y<s.ny;y++)for(let x=0;x<s.nx;x++){
     const gx=(h(x+1,y)-h(x-1,y))/(2*s.dx),gy=(h(x,y+1)-h(x,y-1))/(2*s.dy);
     const light=(.7*gx-.5*gy+.62)/Math.hypot(1,gx,gy),shade=.42+.54*Math.max(0,Math.min(1,light));
     img.data.set([233*shade,192*shade,144*shade,255],4*((s.ny-y-1)*s.nx+x));
    }
    ct.putImageData(img,0,0);
    return {raw,png:canvas.toDataURL().split(',')[1],paths:r.paths.length,removed:s.removed,size:model.size,z:r.paths.reduce((min,row)=>row.reduce((a,q)=>Math.min(a,q[2]),min),Infinity)};
   },{method,name});
   console.log(name,method,sample.paths,sample.removed,sample.size,sample.z);assert.ok(sample.paths&&sample.removed>0&&sample.z<-5);
   fs.writeFileSync(stem+'.ofcam',sample.raw);fs.writeFileSync(stem+'.png',Buffer.from(sample.png,'base64'));
   await page.reload();await open('startup-open',stem+'.ofcam');await page.waitForFunction(()=>entries[0]?.parameters.operation==='parallel'&&!projectIOBusy);
   assert.equal(await page.evaluate(()=>projectSource?.relief.method??'heightmap'),method);
   assert.deepEqual(errors,[]);assert.deepEqual(network,[]);await ctx.close();
  }
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
