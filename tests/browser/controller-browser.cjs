// node tests/browser/controller-browser.cjs <portable-dir> <output-dir> [rotary handle.ofcam]
// Set CAM_BROWSER and NODE_PATH as for the rotary offline browser tests.
const {chromium}=require('playwright-core');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const folder=path.resolve(process.argv[3]),html=pathToFileURL(path.resolve(process.argv[2],'Oficina-CAM.html')).href;
const file=(name,data)=>fs.writeFileSync(path.join(folder,name),data);
fs.mkdirSync(folder,{recursive:true});
(async()=>{
 const {demoFaces}=await import('../../src/cam/2d/area.js'),{serializeProject}=await import('../../src/projects/project.js');
 const face={operation:'face',diameter:6,step:3,resolution:1,feed:800,plunge:150,rpm:10000,safe:6,depth:2,flute:25,
  allowance:0,tool:'flat',direction:'x',faceZ:0,faceExtension:1,facePattern:'zigzag',top:0,marginX:0,marginY:0};
 const ops=[face,{...face,direction:'y'},{...face,diameter:4,step:2}].map((parameters,i)=>({name:'T'+(i<2?1:2)+' / '+parameters.direction,
  parameters,toolNumber:i<2?1:2,id:i+1,selected:true}));
 const sample=serializeProject({name:'Teste de troca',originalModel:demoFaces(),operations:ops,setup:{top:0},tools:[],
  rotation:[0,0,0],draft:{parameters:face,toolNumber:1,name:'T1'}});
 file('Teste-3-eixos.ofcam',sample);
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
 const errors=[],report=[];
 const blank=async()=>{
  const page=await browser.newPage({offline:true,acceptDownloads:true,viewport:{width:1366,height:768}});
  page.setDefaultTimeout(22000);
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,240))});
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  await page.goto(html);await page.locator('#startup-continue').click();
  assert.equal(await page.locator('#post-processor').inputValue(),'mach3');
  await page.evaluate(()=>setLanguage('pt'));
  return page;
 };
 async function load(page,data){
  await page.evaluate(async raw=>{
   const loaded=await openProjectFile(new File([raw],'Exemplo.ofcam'));if(!loaded.ok)throw Error(loaded.message);
   await recalculateProgram();
   for(const e of entries)if(!e.result)throw Error(e.staleReason||e.name);
  },data);
  await page.locator('#recalc-dialog-close').click();
  await page.evaluate(()=>camWorkspace.open('output','output',{force:true}));
 }
 async function test(page,rotary=false){
  const select=page.locator('#post-processor'),pause=page.locator('#post-manual-pause');
  const managed=page.locator('#post-controller-tools'),coolant=page.locator('#post-coolant');
  const ids=['mach3','mach4','linuxcnc','fluidnc','ddcs31',...(rotary?[]:['ddcs41','ddcsexpert'])];
  // Custom .ofpost entries share this selector with the native controllers.
  const {postProcessors}=await import('../../src/postprocessors/post-processors.js');
  const nativeIds=await select.locator('option:not([value^="custom-"])').evaluateAll(nodes=>nodes.map(n=>n.value));
  assert.deepEqual(nativeIds.sort(),postProcessors.map(post=>post.id).sort());
  if(!rotary){
   const languages=['en','es','de','it','fr','ru','tr','pt'];
   let englishNC;
   for(const lang of languages){
    await page.locator('#app-language').selectOption(lang);
    await select.selectOption('mach3');
    const toggle=page.locator('#post-english');
    assert.equal(await toggle.isVisible(),lang!=='en');
    assert.equal(await toggle.isDisabled(),['ru','tr'].includes(lang));
    assert.equal(await toggle.isChecked(),['ru','tr'].includes(lang));
    assert.equal(await page.locator('#post-english-note').isVisible(),['ru','tr'].includes(lang));
    const verifyOutput=async english=>{
     await page.locator('#code').click();
     const preview=await page.locator('#modalbody pre').textContent();
     await page.locator('#close').click();
     const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#export').click()]);
     const nc=fs.readFileSync(await download.path(),'utf8').replaceAll('\r','');
     assert.equal(nc,preview,lang+' preview must match the downloaded file');
     assert.equal(nc.includes('OFICINA CAM - COMPLETE PROGRAM'),english);
     assert.equal(await page.locator('#app-language').inputValue(),lang);
     return nc;
    };
    const local=await verifyOutput(['en','ru','tr'].includes(lang));
    if(lang==='en')englishNC=local;
    else if(['ru','tr'].includes(lang))assert.equal(local,englishNC);
    else{
     assert.notEqual(local,englishNC);
     await toggle.check();
     assert.equal(await verifyOutput(true),englishNC);
     await toggle.uncheck();
    }
    for(const id of [...ids,'grbl','estlcam']){
     await select.selectOption(id);
     const canPause=!['mach4','grbl','estlcam'].includes(id);
     assert.equal(await pause.isVisible(),canPause);
     const native=['linuxcnc','fluidnc'].includes(id);
     assert.equal(await managed.isVisible(),native);
     assert.equal(await managed.isDisabled(),!native);
     assert.equal(await managed.isChecked(),false);
     assert.equal(await coolant.isVisible(),native);
     assert.equal(await coolant.isDisabled(),!native);
     assert.equal(await coolant.inputValue(),'off');
     if(native){
      const hint=page.locator('#post-controller-tools-note');
      assert.equal(await hint.isVisible(),false);
      await pause.check();
      await managed.check();
      assert.equal(await pause.isChecked(),false);
      assert.equal(await hint.isVisible(),true);
      const note=await hint.textContent();
      assert.ok(note.includes(id==='linuxcnc'?'G43 Hn':'ATC'),note);
      assert.equal(note.includes('Somente operações'),lang==='pt');
      assert.equal((await coolant.textContent()).includes('Não comandar'),lang==='pt');
      await pause.check();
      assert.equal(await managed.isChecked(),false);
      assert.equal(await hint.isVisible(),false);
      await managed.check();
      await coolant.selectOption('flood');
     }
     const arcs=page.locator('#post-ddcs-arcs'),canUseR=['ddcs41','ddcsexpert'].includes(id);
     assert.equal(await arcs.isVisible(),canUseR);
     assert.equal(await arcs.isDisabled(),!canUseR);
     assert.equal(await arcs.isChecked(),false);
     if(canUseR){
      assert.equal((await page.locator('#post-ddcs-arcs-note').textContent()).includes('Somente arcos'),lang==='pt');
      await arcs.check();
     }
     if(id==='estlcam'){
      assert.equal(await select.inputValue(),id);
      assert.equal(await page.locator('#post-processor-modes').textContent(),'XYZ · G0 · G1 · G2 · G3');
      const note=await page.locator('#post-processor-note').textContent();
      assert.ok(note.includes('Estlcam')&&(lang==='pt'||!note.includes('ajuste o zero')),lang+' '+note);
      assert.ok(await page.evaluate(()=>{try{exportLines(exportTarget()).next();return false;}catch(e){return /Estlcam: exporte uma ferramenta/.test(e.message)}}));
     }
     if(canPause){
      const note=page.locator('#post-manual-pause-note');
      await page.waitForFunction(lang=>{
       const text=document.getElementById('post-manual-pause-note').textContent;
       return text.includes('M0')&&(lang==='pt'?text.includes('spindle'):!text.includes('opção')&&!text.includes('Desmarcada'));
      },lang);
      assert(await note.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
     }
    }
   }
   // These controllers default to one tool per file. Keep the two T1
   // operations selected and exercise the real preview and download controls.
   const last=page.locator('.operation-select').last(),english=page.locator('#post-english');
   await last.uncheck();
   for(const id of ['grbl','linuxcnc','estlcam']){
    await select.selectOption(id);
    let original;
    for(const override of [false,true]){
     await english.setChecked(override);
     await page.locator('#code').click();
     const preview=await page.locator('#modalbody pre').textContent();
     await page.locator('#close').click();
     const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#export').click()]);
     const nc=fs.readFileSync(await download.path(),'utf8').replaceAll('\r','');
     assert.equal(nc,preview);
     assert.ok(nc.includes(override?'COMPLETE PROGRAM':'PROGRAMA COMPLETO'));
     const blocks=nc.split('\n').filter(line=>!line.startsWith('('));
     if(id==='estlcam'){
      assert.ok(download.suggestedFilename().endsWith('-estlcam.nc'));
      assert.equal(blocks.filter(Boolean).at(-1),'M5');
      assert.ok(blocks.filter(Boolean).every(line=>/^(?:G[0-3] |S\d+ M3$|M5$)/.test(line)));
     }
     if(override)assert.deepEqual(blocks,original);else original=blocks;
     report.push({project:'XYZ',id,override,blocks:blocks.length});
    }
   }
   await english.uncheck();
   await last.check();
  }
  const changes=rotary?2:1;
  for(const id of ids){
   await select.selectOption(id);
   assert.equal(await select.inputValue(),id);
   assert.equal(await pause.isChecked(),false);
   if(id!=='mach4'&&id!=='mach3'){
    assert(await page.evaluate(()=>{try{exportLines(exportTarget()).next();return false;}catch(e){return /uma ferramenta/.test(e.message)}}));
   }
   for(const m0 of id==='mach3'?[false,true]:[id!=='mach4']){
    if(m0)await pause.check();
    if(id==='mach3')assert.equal(await page.locator('#mach3-tool-change-note').evaluate(n=>n.hidden),m0);
    const [download]=await Promise.all([page.waitForEvent('download'),page.evaluate(()=>document.getElementById('export').onclick())]);
    const text=fs.readFileSync(await download.path(),'utf8').replaceAll('\r','');
    const name=download.suggestedFilename();
    assert(name.endsWith('-'+id+(id.startsWith('mach')?'.tap':id==='linuxcnc'?'.ngc':'.nc')));
    const lines=text.split('\n').filter(l=>l&&!l.startsWith('('));
    const count=re=>lines.filter(l=>re.test(l)).length;
    assert.equal(count(/^M(?:2|30)$/),1);assert.equal(lines.at(-1),id==='linuxcnc'?'M2':'M30');
    assert.equal(count(/^M[789]$/),0);
    assert.equal(count(/ M3$/),3);assert.equal(count(/ M6$/),m0?0:changes);
    assert.equal(count(/^M0$/),m0||id==='mach4'?changes:0);
    if(m0)assert.equal(count(/^T/),0);
    assert.equal(lines.some(l=>l==='G93'),rotary);
    await page.locator('#code').click();
    const dialog=page.locator('#modal[open]');
    const preview=await dialog.locator('#modalbody pre').textContent();
    assert.equal(preview,text.slice(0,180000),id+' rendered preview matches download');
    assert.equal(await dialog.locator('#modalbody p.hint').isVisible(),text.length>180000);
    await dialog.locator('#close').click();
    report.push({project:rotary?'A':'XYZ',id,m0,blocks:lines.length,stops:count(/^M0$/),M6:count(/ M6$/)});
   }
   if(!rotary&&['linuxcnc','fluidnc'].includes(id)){
    await managed.check();
    const linux=id==='linuxcnc',on=linux?'M7':'M8';
    await coolant.selectOption(linux?'mist':'flood');
    await page.locator('#code').click();
    const preview=await page.locator('#modalbody pre').textContent();
    await page.locator('#close').click();
    const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#export').click()]);
    const nc=fs.readFileSync(await download.path(),'utf8').replaceAll('\r','');
    assert.equal(nc,preview);
    const lines=nc.split('\n').filter(l=>l&&!l.startsWith('('));
    assert.deepEqual(lines.filter(l=>l.startsWith('T')),['T1 M6','T2 M6']);
    assert.deepEqual(lines.filter(l=>/^G43\b/.test(l)),linux?['G43 H1','G43 H2']:[]);
    assert.deepEqual(lines.filter(l=>/^M[789]$/.test(l)),[on,'M9',on,'M9',on,'M9']);
    assert.ok(lines.every((line,i)=>line!=='M9'||lines[i+1]==='M5'));
    if(!linux)assert.ok(lines.every(l=>!l.includes('G49')));
    report.push({project:'XYZ',id,controllerTools:true,coolant:on,blocks:lines.length});
   }
   if(id==='mach3')await page.screenshot({path:path.join(folder,rotary?'rotary.png':'mach3.png')});
  }
  if(rotary){
   for(const id of ['ddcs41','ddcsexpert','grbl','estlcam']){
    await select.selectOption(id);assert.equal(await select.inputValue(),'ddcs31');
   }
  }
  const raw=await page.evaluate(()=>serializeProject(captureProjectState()));
  assert.equal(JSON.parse(raw).postProcessor,ids.at(-1));
  const fresh=await blank();await load(fresh,raw);
  assert.equal(await fresh.locator('#post-processor').inputValue(),ids.at(-1));
  assert.equal(await fresh.locator('#post-manual-pause').isChecked(),false);
  assert.equal(await fresh.locator('#post-controller-tools').isChecked(),false);
  assert.equal(await fresh.locator('#post-coolant').inputValue(),'off');
  assert(await fresh.evaluate(()=>newProjectTab()));
  assert.equal(await fresh.locator('#post-processor').inputValue(),'mach3');
  assert.equal(await fresh.locator('#post-manual-pause').isChecked(),false);
  await fresh.close();
 }
 try{
  const page=await blank();await load(page,sample);await test(page);
  const wcs=page.locator('#configuration-work-offset'),post=page.locator('#post-processor');
  await page.locator('.operation-select').last().uncheck();
  for(const id of ['linuxcnc','fluidnc']){
   await post.selectOption(id);
   assert.equal(await wcs.locator('option').count(),9);
   for(const code of ['G59.1','G59','G59.3']){
    await wcs.selectOption(code,{force:true});
    assert.equal(await page.evaluate(()=>activeWorkOffset()),code);
    assert.equal((await page.locator('#post-processor-modes').textContent()).split(' · ').at(-1),code);
    const lines=await page.evaluate(()=>Array.from(exportLines(exportTarget())).filter(l=>!l.startsWith('(')));
    assert.ok(lines.some(l=>l.split(' ').includes(code)));
    assert.ok(lines.every(l=>!l.includes('G54')));
   }
   await post.selectOption('grbl');
   assert.equal(await wcs.inputValue(),'G59.3');
   assert.equal(await page.locator('#configuration-offset-warning').evaluate(n=>n.hidden),false);
   assert.match(await page.evaluate(()=>{try{exportLines(exportTarget()).next();return '';}catch(e){return e.message;}}),/LinuxCNC.*FluidNC/);
   await post.selectOption(id);await wcs.selectOption('G54',{force:true});
  }
  await page.close();
  // A saved Estlcam project must restore its profile and keep the validated
  // XY turns of a 3D finish when the portable app downloads it offline.
  const parameters={...face,operation:'parallel',tool:'ball',diameter:4,step:.45,flute:16,reach:22,meshTolerance:.04};
  const finish={parameters,name:'Paralelo 3D - exemplo XYZ',toolNumber:2};
  const example=serializeProject({name:'Estlcam XYZ - exemplo para simulacao',modelName:'Superficie de exemplo',
   originalModel:demoFaces(),operations:[{...finish,id:1,selected:true}],setup:{top:0},tools:[],
   rotation:[0,0,0],draft:finish,postProcessor:'estlcam'});
  file('Exemplo-Estlcam-XYZ.ofcam',example);
  const xyz=await blank();await load(xyz,example);
  assert.equal(await xyz.locator('#post-processor').inputValue(),'estlcam');
  await xyz.locator('#code').click();
  const view=await xyz.locator('#modalbody pre').textContent();
  await xyz.locator('#close').click();
  const [download]=await Promise.all([xyz.waitForEvent('download'),xyz.locator('#export').click()]);
  const nc=fs.readFileSync(await download.path(),'utf8').replaceAll('\r','');
  assert.equal(nc,view);
  assert.match(nc,/^G[23] X.* I.* J/m);
  assert.match(nc.trimEnd(),/G0 Z6\.000\nM5$/);
  report.push({project:'XYZ finish',id:'estlcam',arcs:nc.match(/^G[23] /gm).length});
  await xyz.close();
  if(process.argv[4]){
   const rotary=await blank();await load(rotary,fs.readFileSync(process.argv[4],'utf8'));await test(rotary,true);await rotary.close();
  }
  assert.deepEqual(errors,[]);
  file('checks.json',JSON.stringify(report,null,2));
  console.log('PASS: '+report.length+' offline downloads, tool changes, preview parity, saved profiles and new-project defaults.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e.stack?.slice(0,750));process.exitCode=1});
