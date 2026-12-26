// Run with playwright-core, CAM_BROWSER and the directory produced by npm run portable.
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');
const labels={
 en:['Import model','Vectorize drawing','Cancel'],
 de:['Modell importieren','Zeichnung vektorisieren','Abbrechen'],
 it:['Importa modello','Vettorizza disegno','Annulla'],
 fr:['Importer un modèle','Vectoriser le dessin','Annuler'],
 es:['Importar modelo','Vectorizar dibujo','Cancelar'],
 tr:['Model içe aktar','Çizimi vektörleştir','İptal'],
 pl:['Importuj model','Wektoryzuj rysunek','Anuluj'],
 ru:['Импорт модели','Векторизовать рисунок','Отмена'],
 pt:['Importar modelo','Vetorizar desenho','Cancelar']
};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900},locale:'de-DE',offline:true});
  page.setDefaultTimeout(12000);
  const by=id=>page.locator('#'+id),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{delete window.showOpenFilePicker;delete window.showSaveFilePicker});
  await page.goto(pathToFileURL(path.resolve(process.argv[2],'Oficina-CAM.html')).href);
  await by('startup-language').waitFor();
  assert.equal(await by('startup-language').inputValue(),'en','a new profile defaults to English regardless of browser locale');
  for(const id of ['startup-language','settings-language','app-language']){
   const values=await by(id).locator('option').evaluateAll(nodes=>nodes.map(n=>n.value));
   assert.deepEqual(values.sort(),Object.keys(labels).sort());
  }
  const check=async lang=>{
   assert.equal(await page.locator('html').getAttribute('lang'),lang);
   const guide=lang==='pt'?'manual.html':'manual-'+(lang==='ru'?'en':lang)+'.html';
   assert.ok((await by('documentation').getAttribute('href')).endsWith(guide),'manual link '+lang);
   for(const id of ['app-language','settings-language'])assert.equal(await by(id).inputValue(),lang);
   assert.ok((await by('ribbon-model').textContent()).includes(labels[lang][0]),'ribbon model '+lang);
  };
  for(const lang of Object.keys(labels)){
   await by('startup-language').selectOption(lang);
   await check(lang);
   await page.reload();
   await by('startup-language').waitFor();
   assert.equal(await by('startup-language').inputValue(),lang);
   await check(lang);
  }
  await by('startup-continue').click();
  await by('app-settings-button').click();
  for(const lang of Object.keys(labels)){
   await by('settings-language').selectOption(lang);
   await check(lang);
  }
  await by('app-settings-button').click();
  for(const [lang,[,vector,cancel]] of Object.entries(labels)){
   await by('app-language').selectOption(lang);
   await check(lang);
   const picker=page.waitForEvent('filechooser');
   await by('ribbon-model').click();
   await (await picker).setFiles(path.join(__dirname,'../fixtures/retrato.jpg'));
   await by('vector-tab').waitFor();
   assert.equal(await by('vector-tab').textContent(),vector);
   for(const tab of ['relief','photo','vector']){
    await by(tab+'-tab').click();
    assert.equal(await by(tab+'-tab').getAttribute('aria-selected'),'true');
    assert.equal(await by('relief-cancel').textContent(),cancel);
    const text=await by(tab+'-panel').innerText();
    assert.ok(text.trim().length>20,lang+' '+tab+' editor');
    if(lang!=='pt')assert.doesNotMatch(text,/Sobrepor referência|Desfazer|Pincéis|Altura do relevo|Preto e branco|Recorte da imagem|Ângulo da luz/);
   }
   await by('relief-cancel').click();
   console.log('PASS',lang,'startup, reload, settings, ribbon, relief, photo and vector editors');
  }
  const drawing=page.waitForEvent('filechooser');
  await by('ribbon-model').click();
  await (await drawing).setFiles(path.join(__dirname,'../fixtures/vcarve/Letra-O.dxf'));
  await by('dxf-accept').waitFor();
  // Exercise live changes while a modal prevents interaction with the ribbon.
  const switchLocale=lang=>page.evaluate(value=>{
   const selector=document.getElementById('app-language');
   selector.value=value;
   selector.dispatchEvent(new Event('change',{bubbles:true}));
  },lang);
  for(const lang of Object.keys(labels)){
   await switchLocale(lang);
   assert.equal(await by('dxf-cancel').textContent(),labels[lang][2]);
   assert.equal(await by('dxf-unit').inputValue(),'mm');
  }
  await by('dxf-accept').click();
  await page.waitForFunction(()=>!document.querySelector('button[data-cam-help="vcarve"]').disabled);
  for(const op of ['vcarve','trace']){
   await page.evaluate(op=>document.querySelector('button[data-cam-help="'+op+'"]').click(),op);
   const discard=page.locator('#operation-confirm[open] #operation-confirm-discard');
   if(await discard.isVisible())await discard.click();
   await by('generate').waitFor();
   assert.equal(await page.locator('[data-op].selected').getAttribute('data-op'),op);
   for(const lang of Object.keys(labels)){
    await switchLocale(lang);
    if(lang!=='pt')assert.doesNotMatch(await by('generate').textContent(),/Calcular percurso/);
    assert.equal(await by('app-language').inputValue(),lang);
   }
  }
  console.log('PASS: vector import, V-Carve and Trace with a DXF drawing');
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
