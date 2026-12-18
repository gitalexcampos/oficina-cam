// node tests/browser/opencv-portable.cjs <portable folder> [JPEG/PNG] [width mm] [grid] [speck area] [output prefix]
const {chromium}=require('playwright-core');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
(async()=>{
 const out=path.resolve(process.argv[2]),photo=path.resolve(process.argv[3]??path.join(__dirname,'../fixtures/retrato.jpg'));
 const width=Number(process.argv[4]??50),grid=process.argv[5]??'128',area=process.argv[6]??'0.5',stem=process.argv[7]??'Foto-OpenCV';
 const b=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
 const ctx=await b.newContext({offline:true,viewport:{width:1480,height:1000}}),page=await ctx.newPage(),$=id=>page.locator('#'+id),errors=[],network=[];
 page.setDefaultTimeout(20000);
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
 page.on('dialog',d=>d.accept(d.type()==='prompt'?stem:undefined));
 await page.addInitScript(()=>{delete window.showOpenFilePicker;delete window.showSaveFilePicker;});
 async function open(button,file){const choice=page.waitForEvent('filechooser');await $(button).click();await (await choice).setFiles(file);}
 async function local(){
  await open('ribbon-model',photo);await $('vector-tab').click();await $('relief-width').fill(String(width));await $('vector-mode').selectOption('photo');
  assert.equal(await $('vector-method').inputValue(),'mixed');await $('vector-method').selectOption('local');await $('vector-grid').selectOption(grid);await $('vector-min-area').fill(area);
 }
 try{
  await page.goto(pathToFileURL(path.join(out,'Oficina-CAM.html')).href);await $('startup-language').selectOption('pt');await $('startup-continue').click();
  const revision=await page.evaluate(()=>projectRevision);
  await local();await $('vector-mode').selectOption('logo');await $('relief-cancel').click();
  await page.waitForFunction(()=>!projectIOBusy);assert.equal(await page.evaluate(()=>projectRevision),revision);
  await local();await $('vector-window').fill('5');await $('vector-window').fill('7.5');
  if(process.argv.includes('--expect-limit')){
   await $('vector-grid').selectOption('256');
   await $('vector-min-area').fill('0.5');
   await page.waitForFunction(()=>document.getElementById('vector-warning').textContent.includes('Detalhes demais'));
   await $('vector-grid').selectOption(grid);
   await $('vector-min-area').fill(area);
   await page.waitForFunction(()=>!document.getElementById('vector-warning').textContent.includes('Detalhes demais'));
  }
  await page.waitForFunction(()=>!document.querySelector('#relief-accept').disabled);const summary=await $('relief-size').innerText();
  assert.match(summary,/contornos/);await $('relief-accept').click();await page.waitForFunction(n=>model.dxf?.name===n,path.basename(photo));
  await page.locator('button[data-cam-help="vcarve"]').filter({visible:true}).first().click();
  const counts=await page.evaluate(()=>{
   const rings=vcarveTopology(model.dxf);
   dxfProfileIds=rings.filter(r=>r.level%2===0).map(r=>r.id);updateAreaUI();
   const depth=document.getElementById('depth');depth.value='1.2';depth.dispatchEvent(new Event('input',{bubbles:true}));
   return {contours:dxfPaths(model.dxf).length,regions:dxfProfileIds.length,holes:rings.filter(r=>r.level%2===1).length};
  });
  console.log(summary,JSON.stringify(counts));
  await $('generate').click();await page.waitForFunction(()=>result?.p.operation==='vcarve',null,{timeout:60000});
  const stats=await page.evaluate(()=>({maxDepth:result.vcarve.peakDepth,holes:result.vcarve.holes,paths:result.paths.length,angle:result.p.vAngle,tip:result.p.tipDiameter,d:result.p.diameter}));
  console.log(JSON.stringify(stats));assert.equal(stats.holes,counts.holes);
  const sheet=await page.evaluate(async({base64,width,stats})=>{
   const bitmap=await decodeRasterImage(Uint8Array.from(atob(base64),c=>c.charCodeAt(0)).buffer);
   const height=width*bitmap.height/bitmap.width,sw=320,sh=Math.min(395,sw*height/width),scale=Math.min(sw/width,sh/height);
   const canv=document.createElement('canvas');canv.width=3*sw+72;canv.height=Math.ceil(sh+98);
   const ct=canv.getContext('2d');ct.fillStyle='#f8f6ef';ct.fillRect(0,0,canv.width,canv.height);
   ct.fillStyle='#233331';ct.font='bold 21px sans-serif';ct.fillText('Contraste local · Entalhe em V',16,26);
   ct.font='14px sans-serif';ct.fillText(width+' mm de largura · V de '+stats.angle+'° · ponta Ø'+stats.tip+' · profundidade limite 1,2 mm',16,49);
   const left=i=>16+i*(sw+12)+(sw-width*scale)/2,top=82;
   const xy=(q,i)=>[left(i)+(model.dxf.originMM[0]+q[0])*scale,top+(height-model.dxf.originMM[1]-q[1])*scale];
   for(const [i,s] of ['Original','Regiões para entalhe','Área varrida na superfície'].entries()){ct.font='bold 15px sans-serif';ct.fillText(s,left(i),73);}
   ct.drawImage(bitmap,left(0),top,width*scale,height*scale);bitmap.close();
   ct.fillStyle='#fffdf4';ct.fillRect(left(1),top,width*scale,height*scale);
   ct.fillStyle='#272822';ct.beginPath();
   for(const p of dxfPaths(model.dxf))for(const c of p.chains){c.forEach((q,j)=>ct[j?'lineTo':'moveTo'](...xy(q,1)));ct.closePath();}
   ct.fill('evenodd');ct.fillStyle='#e3c69c';ct.fillRect(left(2),top,width*scale,height*scale);ct.fillStyle='#60422f';
   const profile=cutterProfile(result.p);
   // Generated paths use model coordinates. Depth is relative to programmed stock top.
   for(const line of result.paths)for(let j=0;j<line.length;j++){
    const a=line[Math.max(0,j-1)],b=line[j],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])*scale));
    for(let k=1;k<=n;k++){const q=a.map((x,i)=>x+(b[i]-x)*k/n),r=profile.radiusAtHeight(Math.max(0,result.p.top-q[2]))*scale;
     if(r>0){ct.beginPath();ct.arc(...xy(q,2),r,0,2*Math.PI);ct.fill();}}
   }
   return canv.toDataURL().split(',')[1];
  },{base64:fs.readFileSync(photo).toString('base64'),width,stats});
  fs.writeFileSync(path.join(out,stem+'.png'),Buffer.from(sheet,'base64'));
  await $('save-operation').click();await page.waitForFunction(()=>entries.length===1);
  const save=page.waitForEvent('download');await $('ribbon-project-save').click();const file=path.join(out,stem+'.ofcam');await (await save).saveAs(file);
  await page.reload();await open('startup-open',file);await page.waitForFunction(()=>entries[0]?.parameters.operation==='vcarve'&&!projectIOBusy);
  assert.equal(await page.evaluate(()=>entries[0].parameters.dxfProfileIds.length),counts.regions);
  assert.deepEqual(errors,[]);assert.deepEqual(network,[]);console.log('PASS offline OpenCV, switching/cancel, latest settings, combined V-Carve and editable project.');
 }catch(e){console.error(await page.locator('#status').allTextContents(),await page.locator('#relief-size').allTextContents());throw e;}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
