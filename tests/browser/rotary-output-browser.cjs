// Offline, using Placa-A.ofcam and Logo.ofcam produced by the machine and Trace tests.
// node tests/browser/rotary-output-browser.cjs <portable folder> <Placa-A.ofcam> <Logo.ofcam> <output folder>
const {chromium}=require('playwright-core');
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const html=pathToFileURL(path.resolve(process.argv[2],'Oficina-CAM.html')).href;
const dir=path.resolve(process.argv[5]);
fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
 const errors=[],runs=[];
 try{
  for(const [kind,index] of [['indexed',3],['trace',4]])for(const variant of ['bare','no-jaws','complete','no-holder','collision']){
   const sample=JSON.parse(fs.readFileSync(process.argv[index],'utf8'));
   const m=sample.machine,a=m.rotaryA;
   // Isolate the output gate from automatic stock trimming.
   a.autoAvoid=false;a.safetyMargin=0;
   if(variant==='bare'){
    delete a.chuck;delete a.jaws;delete a.tailstock;
    m.holderDiameter=m.holderLength=null;
   }
   if(variant==='no-jaws')delete a.jaws;
   if(variant==='no-holder')m.holderLength=null;
   if(variant==='collision'){
    if(kind==='indexed')sample.operations[0].parameters.drillHoles[0].xy[0]=5;
    else a.jaws.depth=21;
   }
   const page=await browser.newPage({offline:true,acceptDownloads:true,viewport:{width:1366,height:768}});
   page.setDefaultTimeout(14000);
   let downloads=0;
   page.on('download',()=>downloads++);
   page.on('pageerror',e=>errors.push(e.message));
   page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
   const $=id=>page.locator('#'+id),click=id=>$(id).click(),shot=name=>page.screenshot({path:path.join(dir,kind+'-'+variant+'-'+name+'.png')});
   const openOutput=()=>page.evaluate(()=>camWorkspace.open('output','output',{force:true}));
   const ask=async id=>{
    // The tree shortcut delegates to the same download handler.
    if(id==='export-program')await page.evaluate(()=>document.getElementById('export-program').click());
    else await click(id);
    await $('rotary-output-confirm').waitFor({state:'visible'});
    assert(await $('rotary-output-proceed').isDisabled());
    assert(!await $('rotary-output-ack').isChecked());
    assert(!await $('modal').isVisible());
    assert.equal(downloads,0);
   };
   const respond=async action=>{
    if(action==='escape')await page.keyboard.press('Escape');
    else{
     if(action==='proceed')await $('rotary-output-ack').check();
     await click('rotary-output-'+action);
    }
    await $('rotary-output-confirm').waitFor({state:'detached'});
   };
   try{
    await page.goto(html);await click('startup-continue');
    const loaded=await page.evaluate(async raw=>{
     setLanguage('pt',{persist:false});
     return await openProjectFile(new File([raw],'Saida.ofcam'));
    },JSON.stringify(sample));
    assert(loaded.ok,loaded.message);
    await page.evaluate(()=>recalculateProgram());
    const state=await $('recalc-dialog').getAttribute('data-state');
    const status=await $('recalc-dialog').innerText();
    await click('recalc-dialog-close');await openOutput();
    if(variant==='no-holder'||variant==='collision'){
     assert.equal(state,'error',status);
     assert.match(status,variant==='no-holder'?/porta-ferramenta/:/castanha/);
     for(const id of ['export','code','export-program'])assert(await $(id).isDisabled(),id);
     // Even a direct invocation must fail before the override prompt.
     await page.evaluate(()=>document.getElementById('export').onclick());
     assert.equal(await $('rotary-output-confirm').count(),0);
     assert.equal(downloads,0);
    }else{
     assert.equal(state,'done',status);
     assert.equal(await $('rotary-output-warning').isVisible(),variant!=='complete');
     if(kind==='indexed'){
      const note=await page.locator('#rotary-repeats strong').innerText();
      assert.equal(note.includes('Sem interferência detectada'),variant==='complete');
      assert.equal(note.includes('Verificação de fixação incompleta'),variant!=='complete');
     }
     if(variant!=='complete'){
      const info=await $('rotary-output-warning').textContent();
      assert.match(info,/castanhas/);
      assert.equal(info.includes('placa'),variant==='bare');
      assert.equal(info.includes('porta-ferramenta'),variant==='bare');
      await ask('export');await shot('gate');await respond('escape');
      assert(await $('export').isVisible());
      await ask('export-program');await respond('cancel');
      await ask('code');await respond('review');
      await $('panel-machine').waitFor({state:'visible'});await openOutput();
      // An altered target must not inherit an in-flight decision.
      await ask('export');
      await page.evaluate(()=>markProjectChanged());
      await respond('proceed');
      assert.match(await $('status').textContent(),/projeto mudou/i);
      assert.equal(downloads,0);
      if(kind==='indexed'&&variant==='bare'){
       for(const lang of ['en','es','de','it','fr','ru','pt']){
        await page.evaluate(v=>setLanguage(v,{persist:false}),lang);
        await ask('code');
        assert(await $('rotary-output-confirm').evaluate(d=>d.scrollWidth<=d.clientWidth+1&&
          [...d.querySelectorAll('h2,p,button,span')].every(node=>node.textContent.trim().length>0)));
        await respond('cancel');
       }
      }
      await ask('code');await respond('proceed');
     }else await click('code');
     await page.locator('#modal[open] pre').waitFor();
     const code=await page.locator('#modalbody pre').innerText();
     assert(code.includes('M30'));
     assert.equal(code.includes('PLACA E CASTANHAS NAO VERIFICADAS'),variant==='bare');
     assert.equal(code.includes('CASTANHAS DA PLACA NAO VERIFICADAS'),variant==='no-jaws');
     await click('close');
     const download=page.waitForEvent('download');
     if(variant==='complete')await click('export');
     else{await ask('export');await respond('proceed');}
     const file=await download;
     assert.equal(fs.readFileSync(await file.path(),'utf8').trim(),code.trim());
     assert.equal(downloads,1);
     if(variant!=='complete'){
      await click('export');await $('rotary-output-confirm').waitFor({state:'visible'});
      assert(!await $('rotary-output-ack').isChecked());
      await respond('cancel');assert.equal(downloads,1);
     }
    }
    runs.push({kind,variant,state,downloads,result:'pass'});
    console.log('PASS',kind,variant);
   }catch(e){await shot('error');throw e;}
   finally{await page.close();}
  }
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(dir,'output-checks.json'),JSON.stringify(runs,null,2));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
