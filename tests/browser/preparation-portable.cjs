// Run with playwright-core, CAM_BROWSER, and a directory containing the portable HTML.
const {chromium}=require('playwright-core');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
(async()=>{
 const out=path.resolve(process.argv[2]),fixtures=path.join(__dirname,'../fixtures'),browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
 const context=await browser.newContext({offline:true,viewport:{width:1540,height:1000}}),page=await context.newPage();
 const errors=[],requests=[],$=id=>page.locator('#'+id);
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
 page.on('dialog',d=>d.accept(d.type()==='prompt'?'Preparação':undefined));
 await page.addInitScript(()=>{delete window.showOpenFilePicker;delete window.showSaveFilePicker;});
 async function open(button,file){const c=page.waitForEvent('filechooser');await $(button).click();await (await c).setFiles(file);}
 const state=()=>page.evaluate(()=>[activeProjectTabId,projectRevision,projectTabs.length,entries.length]);
 const image=(n)=>path.join(fixtures,'preparacao',n+'.png');
 try{
  await page.goto(pathToFileURL(path.join(out,'Oficina-CAM.html')).href);
  assert.equal(await $('startup-language').inputValue(),'en');await $('startup-language').selectOption('pt');await $('startup-continue').click();
  const before=await state();
  await open('ribbon-model',image('Assinatura'));await $('vector-tab').click();
  assert.equal(await $('vector-output').inputValue(),'edges');assert.equal(await $('vector-mode').inputValue(),'logo');
  await $('relief-width').fill('80');await $('vector-output').selectOption('center');await $('vector-view').selectOption('both');
  await page.waitForFunction(()=>!document.getElementById('relief-accept').disabled);assert.equal(await $('relief-accept').innerText(),'Criar linha central');assert.match(await $('relief-size').innerText(),/2 caminhos centrais/);
  await $('vector-mode').selectOption('photo');await $('vector-method').selectOption('tones');assert.equal(await $('vector-levels').inputValue(),'2');assert.ok(await $('vector-output').isHidden());
  await $('vector-levels').selectOption('4');await $('vector-band').selectOption('2');await $('vector-mode').selectOption('logo');
  assert.equal(await $('vector-output').inputValue(),'center');assert.equal(await $('vector-view').inputValue(),'both');
  await $('relief-cancel').click();await page.waitForFunction(()=>!projectIOBusy);assert.deepEqual(await state(),before);
  await open('ribbon-model',image('Assinatura'));await $('vector-tab').click();await $('relief-width').fill('80');
  await $('vector-output').selectOption('center');await $('vector-view').selectOption('both');
  await page.locator('.relief-import').screenshot({path:path.join(out,'Assinatura-sobreposta.png')});
  await $('relief-accept').click();await page.waitForFunction(()=>model.dxf?.name==='Assinatura.png');
  assert.deepEqual(await page.evaluate(()=>dxfPaths(model.dxf).map(p=>[p.kind,p.rule])),[['open','none'],['open','none']]);
  const trace=await page.evaluate(()=>{
   const p={...projectDefaultParameters,...imageToolChoices()[0],operation:'trace',dxfProfileIds:dxfPaths(model.dxf).map(q=>q.id),areaMode:'dxf-profile',depth:.4,safe:5,marginX:0,marginY:0,top:0};
   const r=generate(model,p);return {paths:r.paths.length,safe:motionPlan(r).segments.filter(s=>s.kind==='rapid'&&(s.a[0]!==s.b[0]||s.a[1]!==s.b[1])).every(s=>Math.min(s.a[2],s.b[2])===5)};
  });assert.deepEqual(trace,{paths:2,safe:true});
  assert(!await page.locator('[aria-controls="ribbon-engraving-menu"]').isVisible());
  await page.locator('#workbench-operations > [data-cam-help="trace"]').click();await $('tab-area').click();await $('pick-dxf-profile').click();
  const points=await page.evaluate(()=>dxfPaths(model.dxf).map(path=>{
   const chain=path.chains[0],p=faceProjection([...chain[Math.floor(chain.length/2)],0]),r=canvas.getBoundingClientRect();return [p[0]+r.x,p[1]+r.y];
  }));
  for(const p of points)await page.mouse.click(...p);
  await page.waitForFunction(()=>dxfProfileIds.length===2);await $('pick-dxf-profile').click();
  await $('depth').evaluate(e=>{e.value='.4';e.dispatchEvent(new Event('input',{bubbles:true}));});
  await $('generate').click();await page.waitForFunction(()=>result?.p.operation==='trace'&&result.paths.length===2);
  await $('save-operation').click();await page.waitForFunction(()=>entries.length===1);
  const signature=path.join(out,'Assinatura-Trace.ofcam'),saveTrace=page.waitForEvent('download');await $('ribbon-project-save').click();await (await saveTrace).saveAs(signature);
  await page.reload();await open('startup-open',signature);await page.waitForFunction(()=>entries[0]?.parameters.operation==='trace'&&!projectIOBusy);
  assert.deepEqual(await page.evaluate(()=>dxfPaths(model.dxf).map(q=>q.kind)),['open','open']);
  await open('ribbon-model',image('Logo'));await $('vector-tab').click();await $('vector-mode').selectOption('photo');await $('vector-method').selectOption('tones');
  await $('relief-width').fill('80');await $('vector-grid').selectOption('256');
  await $('relief-accept').click();await page.waitForFunction(()=>model.dxf?.name==='Logo.png');
  assert.equal(await page.evaluate(()=>vcarveRegions(model.dxf,[0])[0].holes.length),1);
  await page.locator('button[data-cam-help="vcarve"]').filter({visible:true}).first().click();await $('tab-area').click();await $('pick-dxf-profile').click();
  const q=await page.evaluate(()=>{const b=canvas.getBoundingClientRect(),p=faceProjection([4,17,0]);return [b.x+p[0],b.y+p[1]];});await page.mouse.click(...q);
  await page.waitForFunction(()=>dxfProfileIds.length===1);await $('pick-dxf-profile').click();await $('generate').click();await page.waitForFunction(()=>result?.vcarve?.holes===1);
  await $('save-operation').click();await page.waitForFunction(()=>entries.length===1);
  const project=path.join(out,'Logo-preparado.ofcam'),download=page.waitForEvent('download');await $('ribbon-project-save').click();await (await download).saveAs(project);
  await page.reload();await open('startup-open',project);await page.waitForFunction(()=>entries[0]?.parameters.operation==='vcarve'&&!projectIOBusy);
  await page.locator('.operation-node').first().click();await page.waitForFunction(()=>editingId!==null);assert.equal(await page.evaluate(()=>vcarveRegions(model.dxf,dxfProfileIds)[0].holes.length),1);
  const portrait=path.join(fixtures,'retrato.jpg');
  await open('ribbon-model',portrait);await $('vector-tab').click();await $('vector-mode').selectOption('photo');await $('vector-method').selectOption('tones');await $('relief-width').fill('50');await $('vector-grid').selectOption('64');
  await $('vector-min-area').fill('2');await $('vector-smooth').selectOption('8');
  await page.locator('.relief-import').screenshot({path:path.join(out,'Foto-simplificada.png')});
  await $('vector-levels').selectOption('4');await $('vector-band').selectOption('2');await $('vector-mode').selectOption('logo');await $('vector-mode').selectOption('photo');assert.equal(await $('vector-band').inputValue(),'2');
  await page.evaluate(()=>setLanguage('es'));await page.waitForFunction(()=>document.querySelector('#vector-output').options[1].textContent==='Línea central (Trace)');
  await page.evaluate(()=>setLanguage('en'));await page.waitForFunction(()=>document.querySelector('#vector-mode').options[1].textContent==='Photo: simplify first');
  await page.evaluate(()=>setLanguage('pt'));await $('vector-levels').selectOption('2');await $('vector-band').selectOption('0');await $('relief-accept').click();
  await page.waitForFunction(()=>model.dxf?.name==='retrato.jpg'&&!projectIOBusy);
  await page.locator('button[data-cam-help="vcarve"]').filter({visible:true}).first().click();await $('tab-area').click();await $('pick-dxf-profile').click();
  const point=await page.evaluate(()=>{
   const b=canvas.getBoundingClientRect(),id=vcarveTopology(model.dxf).find(r=>r.level===0).id;
   for(let y=3;y<model.size[1];y+=2)for(let x=3;x<model.size[0];x+=2){
    try{if(vcarvePick(model.dxf,[x,y])!==id)continue;}catch{continue;}
    const p=faceProjection([x,y,0]);return [b.x+p[0],b.y+p[1]];
   }
  });await page.mouse.click(...point);await page.waitForFunction(()=>dxfProfileIds.length===1);await $('pick-dxf-profile').click();
  await $('depth').evaluate(e=>{e.value='1.2';e.dispatchEvent(new Event('input',{bubbles:true}));});
  await $('generate').click();await page.waitForFunction(()=>result?.vcarve?.holes===12);
  await $('save-operation').click();await page.waitForFunction(()=>entries.length===1);
  const portraitSave=page.waitForEvent('download');await $('ribbon-project-save').click();await (await portraitSave).saveAs(path.join(out,'Retrato-simplificado.ofcam'));

  const report=await page.evaluate(async base64=>{
   const bytes=Uint8Array.from(atob(base64),c=>c.charCodeAt(0)),bitmap=await decodeRasterImage(bytes.buffer),raster=sampleRasterImage(bitmap,64);
   const w=50,h=w*bitmap.height/bitmap.width,tool=imageToolChoices()[0],data=[],cards=[];
   const sheet=document.createElement('canvas');sheet.width=1120;sheet.height=680;
   const ctx=sheet.getContext('2d');ctx.fillStyle='#faf8f3';ctx.fillRect(0,0,sheet.width,sheet.height);
   const left=26,panelW=194,top=68,viewH=220;
   const view=(x,y)=>[x,y,panelW,viewH];
   function label(str,x,y,size=15){ctx.fillStyle='#16272c';ctx.font=size+'px sans-serif';ctx.fillText(str,x,y);}
   label('Retrato · grade de 64 amostras no maior lado · largura de 50 mm',left,32,23);
   for(const [row,simplified] of [false,true].entries()){
    const y=top+row*298,src=simplified?simplifyPhotoTones(raster,{levels:2,band:0,pivot:128,contrast:1,smoothing:8}):raster;
    const mask=rasterInkMask(src,w,h,{threshold:simplified?127:128,minArea:2,invert:false});
    const raw=outlineInkMask(mask),drawing=prepareDXFDrawing(raw,{unit:'mm',thickness:3,name:'retrato.jpg'}),regions=vcarveTopology(drawing),m=dxfStockModel(drawing);
    const origin=drawing.originMM,scale=Math.min(panelW/w,viewH/h);
    const offset=(x0,y0,p)=>[x0+(panelW-w*scale)/2+(p[0]+origin[0])*scale,y0+(viewH+h*scale)/2-(p[1]+origin[1])*scale];
    const x1=left,x2=left+220,x3=left+440,x4=left+660;
    label(simplified?'Simplificar antes':'Vetorizar direto',x1,y-8,18);const fitView=x=>[x+(panelW-w*scale)/2,y+(viewH-h*scale)/2,w*scale,h*scale];ctx.drawImage(bitmap,...fitView(x1));
    label('Tinta selecionada',x2,y-8);label('Contornos',x3,y-8);label('Entalhe calculado',x4,y-8);
    const tile=document.createElement('canvas');tile.width=mask.w;tile.height=mask.h;const tc=tile.getContext('2d'),im=tc.createImageData(mask.w,mask.h);
    for(let i=0;i<mask.field.length;i++){
     const dark=mask.field[i]>=mask.level,val=dark?33:246;im.data.set(mask.removedPixels[i]?[211,68,53,255]:[val,val,val,255],i*4);
    }
    tc.putImageData(im,0,0);ctx.imageSmoothingEnabled=false;ctx.drawImage(tile,...fitView(x2));ctx.imageSmoothingEnabled=true;
    ctx.fillStyle='#17252d';ctx.fillRect(...view(x3,y));ctx.strokeStyle='#8be6b5';ctx.lineWidth=1;
    for(const p of dxfPaths(drawing))for(const chain of p.chains){ctx.beginPath();chain.forEach((q,i)=>ctx[i?'lineTo':'moveTo'](...offset(x3,y,q)));ctx.stroke();}
    ctx.fillStyle='#d3ad7c';ctx.fillRect(...view(x4,y));ctx.fillStyle='#634228';
    let accepted=0,failed=0,holes=0,max=0;const failures=[];
    const p={...projectDefaultParameters,...tool,operation:'vcarve',depth:1.2,areaMode:'dxf-profile',marginX:0,marginY:0,top:0,bottomMargin:0,safe:5,resolution:.15,originRef:'stock',originPoint:0,originZ:'stock-top',limitTopRef:'stock-top',limitBottomRef:'stock-bottom'};
    const profile=cutterProfile(p);
    for(const ring of regions.filter(r=>r.level%2===0)){
     let r;try{r=generate(m,{...p,dxfProfileIds:[ring.id]});}catch(e){failed++;failures.push(e.message);continue;}
     accepted++;holes+=r.vcarve.holes;max=Math.max(max,r.vcarve.peakDepth);
     for(const line of r.paths){
      for(let j=0;j<line.length;j++){
       const a=line[Math.max(0,j-1)],b=line[j],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])*scale*1.5));
       for(let k=1;k<=n;k++){const f=k/n,q=a.map((v,i)=>v+f*(b[i]-v)),radius=profile.radiusAtHeight(Math.max(0,-q[2]))*scale;
        if(radius>0){ctx.beginPath();ctx.arc(...offset(x4,y,q),radius,0,2*Math.PI);ctx.fill();}
       }
      }
     }
    }
    const counts={outlines:raw.vectorPaths.length,removed:raw.removed,regions:accepted,failed,holes,maskHoles:regions.filter(r=>r.level%2===1).length,max,failures:[...new Set(failures)]};
    cards.push({field:Array.from(mask.field,x=>x>=mask.level),w:mask.w,h:mask.h});data.push(counts);
    label(counts.outlines+' contornos',x4+211,y+38);label(counts.removed+' manchas',x4+211,y+62);
    label(counts.maskHoles+' furos no vetor',x4+211,y+86);label(accepted+' regiões calculadas',x4+211,y+110);
    label(failed+' regiões recusadas',x4+211,y+134);
    label('Vermelho = manchas removidas por área. Madeira = material mantido.',x2,y+viewH+24,14);
   }
   bitmap.close();const lost=cards[0].field.filter((on,i)=>on&&!cards[1].field[i]).length,gained=cards[1].field.filter((on,i)=>on&&!cards[0].field[i]).length;
   function enclosed(card){
    const {w,h,field}=card,visited=new Uint8Array(w*h),holes=[];
    for(let i=0;i<field.length;i++){
     if(field[i]||visited[i])continue;
     const stack=[i];visited[i]=1;let touches=false;
     for(let j=0;j<stack.length;j++){
      const x=stack[j]%w,y=Math.floor(stack[j]/w);if(!x||!y||x===w-1||y===h-1)touches=true;
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
       const xx=x+dx,yy=y+dy,k=yy*w+xx;
       if(xx>=0&&yy>=0&&xx<w&&yy<h&&!visited[k]&&!field[k]){visited[k]=1;stack.push(k);}
      }
     }
     if(!touches)holes.push(new Set(stack));
    }
    return holes;
   }
   const [a,b]=cards.map(enclosed),overlap=a.filter(hole=>b.some(after=>[...hole].some(i=>after.has(i)))).length;
   return {data,lost,gained,originalHolesOverlapping:overlap,grid:[cards[0].w,cards[0].h],tool:[tool.vAngle,tool.tipDiameter,tool.diameter],png:sheet.toDataURL().split(',')[1]};
  },fs.readFileSync(portrait).toString('base64'));
  fs.writeFileSync(path.join(out,'Comparacao-retrato.png'),Buffer.from(report.png,'base64'));delete report.png;
  console.log(JSON.stringify(report));assert.ok(report.data.every(d=>d.regions>0));assert.ok(report.lost+report.gained>0);
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);console.log('PASS offline model import, default logo, overlay output isolation, cancel, center Trace, prepared PNG V-Carve, saved project, translations and portrait comparison.');
 }catch(e){console.error('UI',await page.locator('#status').textContent(),await page.locator('#relief-size').allTextContents());throw e;}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
