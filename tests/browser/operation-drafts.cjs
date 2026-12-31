// Run against the portable build. Only the built-in sample and in-memory documents.
const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
async function exercise(browser,width,height,hasTouch){
 const page=await browser.newPage({viewport:{width,height},locale:'pt-BR',hasTouch,offline:true});
 page.setDefaultTimeout(22000);
 const faults=[];
 page.on('pageerror',error=>{faults.push(error.message);console.error(error.stack?.slice(0,360));});
 const click=async selector=>{
  const el=page.locator(selector).first();
  if(hasTouch)await el.tap();else await el.click();
 };
 const shot=async name=>{
  if(process.env.OFICINA_UI_EVIDENCE)
   await page.screenshot({path:path.join(process.env.OFICINA_UI_EVIDENCE,width+'-'+name+'.png')});
 };
 const tree=async()=>{if(hasTouch&&!await page.locator('.project-tree').isVisible())await click('.touch-project');};
 const view=()=>page.evaluate(()=>({
  active:operation,drafts:$.shelf.length,pending:draftPending,edit:editingId,dirty:editingDirty,
  entries:entries.length,dialogs:document.querySelectorAll('dialog[open]').length,feed:$('feed').value,
  text:$('status').textContent?.slice(0,100),state:document.querySelector('.program-row')?.dataset.state
 }));
 const launch=op=>page.evaluate(id=>startNewOperation(id,()=>camWorkspace.open('operation',undefined,{force:true})),op);
 const name=title=>page.evaluate(t=>{
  $('operation-name').value=t;$('operation-name').dispatchEvent(new Event('input',{bubbles:true}));
 },title);
 try{
  console.log('open',width);
  await page.goto(pathToFileURL(path.resolve(process.argv[2]||'portable-output/Oficina-CAM.html')).href);
  await click('#startup-continue');
  await page.waitForTimeout(450);
  if(hasTouch)await launch('face');else await click('.ribbon [data-cam-help="face"]');await name('Passada A');
  await click('#close-inspector');
  assert.equal((await view()).dialogs,0);
  if(hasTouch)await launch('parallel');else await click('.ribbon [data-cam-help="parallel"]');
  await name('Curvas B');
  assert.equal((await view()).drafts,1);
  await tree();
  await shot('rascunhos');
  assert.equal(await page.locator('.draft-row').count(),2);
  await click('.draft-row button:nth-child(2)');
  assert.equal(await page.locator('.draft-row .program-actions').count(),0);
  await click('.draft-open');
  assert.equal((await view()).active,'face');
  assert.equal(await page.inputValue('#operation-name'),'Passada A');
  console.log('restored');await click('#generate');
  await page.waitForFunction(()=>!!result||$('status').dataset.kind==='error');
  const direct=await page.evaluate(()=>!!exportTarget()&&!$('export').disabled);
  assert.ok(direct);
  console.log('direct');await click('#save-operation');
  assert.equal((await view()).entries,1);
  const original=await page.evaluate(async()=>(await checkedOutputTarget(false)).blob.text());
  assert.ok(original.length>100);
  // Use the real output gates for every non-editing badge. A parked edit is exercised below.
  const attempts=await page.evaluate(async()=>{
   const saved=entries;
   const outcomes=[];
   try{
    for(const [state,patch] of Object.entries({
     pending:{result:null},stale:{result:null,staleReason:'stock'},review:{needsAreaReview:true},
     calculating:{result:null},error:{result:null,staleReason:'test',calculationFailure:'test'},
     collision:{result:null,collisionBlocked:true}
    })){
     entries=[{...saved[0],...patch}];
     recalculationRun=state==='calculating'?{currentId:saved[0].id}:null;
     renderProgram();
     const badge=document.querySelector('.program-row').dataset.state;
     let output=false,simulation=false;
     try{output=!!(await checkedOutputTarget(false));}catch{}
     try{simulation=!!exportTarget();}catch{}
     outcomes.push([state,badge,output,simulation,$('export').disabled,$('simulate-program').disabled]);
    }
   }finally{
    entries=saved;
    recalculationRun=null;
    renderProgram();
   }
   return outcomes;
  });
  for(const [state,...actual] of attempts)assert.deepEqual(actual,[state,false,false,true,true],state);
  await tree();
  await click('.operation-node');
  await name('Editada');
  if(hasTouch)await launch('adaptive3d');else await click('.ribbon [data-cam-help="adaptive3d"]');
  const edited=await view();
  assert.equal(await page.locator('#draft-excluded').textContent(),'1 rascunho fica de fora');
  assert.equal(edited.state,'dirty');assert.equal(edited.dialogs,0);
  await tree();await shot('alterada');
  assert.ok(await page.evaluate(()=>{
   try{exportTarget();return false;}catch{return $('export').disabled&&$('simulate-program').disabled;}
  }));
  assert.ok(await page.evaluate(async()=>{
   try{await checkedOutputTarget(false);return false;}catch{return true;}
  }));
  const report=await page.evaluate(()=>{
   const raw=serializeProject(captureProjectState());
   window.savedDraftProject=raw;
   const restored=parseProject(raw,{lazyConfigurations:true});
   return [JSON.parse(raw).version,restored.drafts.map(d=>d.name),restored.operations[0].name];
  });
  assert.deepEqual(report,[54,['Curvas B','Editada'],'Passada A']);
  await click('.operation-node');
  assert.equal(await page.inputValue('#operation-name'),'Editada');
  await click('#discard-edit');
  assert.equal((await view()).state,'ready');
  assert.ok(await page.evaluate(()=>!!exportTarget()&&entries[0].name==='Passada A'&&!$('export').disabled));
  assert.equal(await page.evaluate(async()=>(await checkedOutputTarget(false)).blob.text()),original);
  await tree();
  await click('.draft-row button:nth-child(2)');
  await click('.draft-row button:last-child');
  assert.equal((await view()).drafts,0);
  assert.notEqual(await page.evaluate(()=>JSON.parse(serializeProject(captureProjectState())).version),54);
  const reopened=await page.evaluate(async()=>{
   const first=activeProjectTabId;
   if(!await newProjectTab())throw Error('tab');
   if($.shelf.length||entries.length)throw Error('draft leaked to other tab');
   const ok=await openProjectFile(new File([window.savedDraftProject],'Draft.ofcam'));
   if(!ok.ok)throw Error(ok.message);
   const other=activeProjectTabId;
   if(!await activateProjectTab(first)||$.shelf.length||!programReady())throw Error('lost first tab');
   if(!await activateProjectTab(other))throw Error('return');
   editOperation(1);
   return [$('operation-name').value,editingDirty,!!entries[0].result,$.shelf.count,$('export').disabled];
  });
  assert.deepEqual(reopened,['Editada',true,false,1,true]);
  const exchanged=await page.evaluate(async()=>{
   const id=activeConfiguration().id;
   if(!await runConfigurationAction('new',null,'Setup B'))throw Error('new setup');
   if(entries.length||$.shelf.length||editingDirty)throw Error('draft leaked into new setup');
   if(!await runConfigurationAction('activate',id))throw Error('return to setup');
   return [$('operation-name').value,editingDirty,$.shelf.count,document.querySelectorAll('dialog[open]').length];
  });
  assert.deepEqual(exchanged,['Editada',true,1,0]);
  assert.deepEqual(faults,[]);
  console.log('OK',width,height,hasTouch,report);
 }catch(error){
  console.error(String(error).slice(0,340));
  console.error(await view().catch(()=>null));
  await shot('erro');throw error;
 }finally{await page.close();}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER});
 try{for(const args of [[1440,900,false],[1024,768,true],[768,1024,true]])await exercise(browser,...args);}
 finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
