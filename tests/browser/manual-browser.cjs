// Optional offline browser check. Use CAM_BROWSER and playwright-core as in manual-screenshots.cjs.
// node tests/browser/manual-browser.cjs <generated manual directory> [evidence directory]
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const dir=path.resolve(process.argv[2]||'site'),evidence=process.argv[3];
const languages=['en','pt','es','fr','de','it','tr','pl'];
const file=lang=>pathToFileURL(path.join(dir,lang==='pt'?'manual.html':'manual-'+lang+'.html')).href;
(async()=>{
 if(evidence)fs.mkdirSync(evidence,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
 try{
  const context=await browser.newContext({offline:true,viewport:{width:1440,height:960}});
  const failures=[];
  context.on('request',req=>{if(/^https?:/.test(req.url()))failures.push(req.url());});
  for(const lang of languages){
   const page=await context.newPage();
   page.setDefaultTimeout(6500);
   page.on('pageerror',e=>failures.push(e.message));
   await page.goto(file(lang));
   const [download]=await Promise.all([page.waitForEvent('download'),page.locator('a[download="Rosette.dxf"]').click()]);
   assert.equal(download.suggestedFilename(),'Rosette.dxf');
   assert.deepEqual(fs.readFileSync(await download.path()),fs.readFileSync(path.join(__dirname,'../../docs/manual/examples/Rosette.dxf')));
   const ids=await page.locator('#manual-nav [data-chapter]').evaluateAll(links=>links.map(a=>a.dataset.chapter));
   assert.equal(ids.length,44);
   await page.evaluate(()=>{location.hash='gcode';});
   await page.locator('article#gcode a[href="#unidades-saida"]').first().click();
   await page.locator('#unidades-saida').waitFor({state:'visible'});
   await page.locator('#chapter-toc a[href="#unidades-fracoes"]').click();
   await page.waitForURL('**#unidades-fracoes');
   assert.match(await page.locator('#unidades-fracoes + p + .table-wrap').innerText(),/1\/4"/);
   if(lang==='en'){
    const ru=page.locator('#unidades details[lang=ru]');
    await ru.locator('summary').click();
    await ru.locator('table').first().waitFor({state:'visible'});
    await ru.locator('summary').click();
   }
   if(evidence)await page.screenshot({path:path.join(evidence,lang+'-units.png')});
   assert.deepEqual(ids.filter(id=>id.startsWith('novidades')),['novidades']);
   for(const width of [1440,390]){
    await page.setViewportSize({width,height:width===390?844:960});
    for(const id of ids){
     await page.evaluate(id=>{location.hash=id;},id);
     const article=page.locator('article#'+id);
     await article.waitFor({state:'visible'});
     assert.equal(await page.locator('article:visible').count(),1);
     const state=await article.evaluate(el=>({
      overflow:document.documentElement.scrollWidth-window.innerWidth,
      active:document.querySelector('[aria-current=page]')?.dataset.chapter,
      toc:document.querySelectorAll('#chapter-toc a').length,headers:el.querySelectorAll('h2').length
     }));
     if(state.overflow>1||state.active!==id||state.toc!==state.headers)failures.push({width,lang,id,state});
     if(width===1440){
      for(const image of await article.locator('figure.capture button img').all()){
       await image.scrollIntoViewIfNeeded();
       const size=await image.evaluate(async img=>{await img.decode();return img.naturalWidth;});
       assert(size>=1200,lang+' '+id+' image resolution');
      }
     }
    }
    if(width===390)await page.locator('#menu-toggle').click();
    await page.locator('[data-chapter="novidades"]').click();
    await page.locator('article#novidades').waitFor({state:'visible'});
    if(evidence)await page.screenshot({path:path.join(evidence,lang+'-'+width+'.png')});
    await page.locator('#novidades a[href="#furacao-escolher"]').click();
    await page.locator('#furacao-escolher').waitFor({state:'visible'});
    await page.locator('#furacao table a[href="#furacao-rosca"]').first().click();
    await page.waitForURL('**#furacao-rosca');
    await page.locator('#furacao figure.capture button').nth(1).click();
    await page.locator('dialog.capture-view img').waitFor({state:'visible'});
    await page.keyboard.press('Escape');
    await page.evaluate(()=>{location.hash='campo-post-processor';});
    await page.locator('#campo-post-processor ~ a[href="#pos-operacoes"]').click();
    const filter=page.locator('#pos-operacoes select[data-post-filter]');
    await filter.selectOption('linuxcnc');
    const row=page.locator('#pos-operacoes tr[data-feature="tap"]');
    assert.equal(await row.locator('td:visible').count(),1);
    assert.equal(await row.locator('td:visible').getAttribute('data-controller'),'linuxcnc');
    await filter.selectOption('');
    assert.equal(await row.locator('td:visible').count(),10);
    await page.keyboard.press('Control+k');
    await page.locator('#manual-search').fill('FluidNC');
    assert(await page.locator('#search-results a').count()>0);
    assert.match(await page.locator('#search-results').innerText(),/FluidNC/i);
    await page.keyboard.press('Escape');
    await page.evaluate(()=>{location.hash='zeramento-a';});
    const datum=page.locator('#zeramento-a .datum-views');
    await datum.waitFor({state:'visible'});
    assert.equal(await datum.locator('svg').count(),2);
    const frames=await datum.locator('svg').evaluateAll(nodes=>nodes.map(node=>{
     const {x,y,width,height}=node.getBoundingClientRect();
     return {x,y,width,height};
    }));
    assert(frames.every(view=>view.width>270&&view.height>180));
    if(width===390)assert(frames[1].y>frames[0].y);
    else assert(frames[1].x>frames[0].x);
    if(evidence)await datum.screenshot({path:path.join(evidence,lang+'-datum-'+width+'.png')});
    await page.evaluate(()=>{location.hash='indexado-lote';});
    await page.locator('#indexado .enlarge').click();
    await page.locator('dialog.capture-view img').waitFor({state:'visible'});
    await page.keyboard.press('Escape');
    await page.evaluate(()=>{location.hash='simulacao';});
    await page.locator('#simulacao .enlarge').click();
    await page.locator('dialog.capture-view img').waitFor({state:'visible'});
    await page.keyboard.press('Escape');
    await page.locator('dialog.capture-view').waitFor({state:'detached'});
   }
   for(const [id,dest] of [['novidades-089-cad','modelo'],['novidades-091','novidades'],['novidades-091-relevo','preparacao-imagens']]){
    await page.evaluate(id=>{location.hash=id;},id);
    await page.locator('article#'+dest).waitFor({state:'visible'});
   }
   await page.evaluate(()=>{location.hash='zero-procedimento';});
   await page.locator('article#zeramento-a').waitFor({state:'visible'});
   const next=languages[(languages.indexOf(lang)+1)%languages.length];
   await page.locator('#manual-language').selectOption(next);
   await page.waitForURL(file(next)+'#zero-procedimento');
   await page.locator('article#zeramento-a').waitFor({state:'visible'});
   await page.evaluate(()=>{location.hash='modelo-cad';});
   await page.locator('#manual-language').selectOption(lang);
   await page.waitForURL(file(lang)+'#modelo-cad');
   await page.locator('article#modelo').waitFor({state:'visible'});
   await page.emulateMedia({media:'print'});
   assert.equal(await page.locator('article:visible').count(),ids.length);
   await page.close();
   console.log('Checked',lang,ids.length,'chapters, desktop and mobile, zoom, search, bookmarks, language switch and print.');
  }
  assert.deepEqual(failures,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
