// F0/F3. Abrir a cópia Ø6,5 criada pelo fluxo real de diameter.cjs numa página limpa.
// Edge offline. O cancelamento é do navegador via CDP, sem diálogo nativo nem perfil persistente.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join, resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const {createHash} = require('node:crypto');
const {execFileSync} = require('node:child_process');
const {chromium} = require('playwright-core');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const app = resolve('portable-output/Oficina-CAM.html');
const sha = 'fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const bundle = hash(fs.readFileSync(app));
assert.equal(bundle, '39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49');
execFileSync('git', ['diff', '--quiet', sha, '--', 'src', 'scripts/build', 'package.json', 'package-lock.json'], {windowsHide:true});
const probe = process.argv[2] === '--probe';
const only = probe ? process.argv[3] : null;
assert.ok(probe || process.argv.length === 2);
const root = resolve('artifacts/131');
const dir = join(root, 'face-reopen/reference');
const saved = '09bb77e1db5e9f105d70400233dad1e91a6ee7d1ec097e0e4c354d9d2d317dee';
const references = {
 'project-oracle/sample': '2470cfc4e5e839dc21f517d41e8f405cc49d389e4b70eee648bd349da525cb08',
 'save-copy/reference': '34cdea15873218f8af756c6177910855d7349ebfea93773d0264750e5354ae3b',
 'rust-reopen/measured': 'd1146dc6400842679d106c8ae7149428d1f322f0931e72f9bae0d7e16528aaeb',
 'ref-classic': '260d418c77752fe8507059e2339b177258fe7309263770f765d26749ffd35545',
 'ref-landscape': 'cbb8216d8ec88c33139b4a77f20930414ab12f5211771c8f8d04ad281a1a3014',
 'ref-portrait': 'ee0bf18bf8797861bc99b9e798f91af41c8714500aa8afa0d391f582eab9caa4'
};
function manifest(name) {
 const bytes = fs.readFileSync(join(root, name, 'report.json'));
 assert.equal(hash(bytes), references[name]);
 return JSON.parse(bytes);
}
const baseline = manifest('project-oracle/sample');
const download = manifest('save-copy/reference');
const roundTrip = manifest('rust-reopen/measured');
for (const source of [baseline, download, roundTrip]) {
 assert.deepEqual([source.sha,source.bundle,source.browser], [sha,bundle,baseline.browser]);
}
const script = hash(fs.readFileSync(__filename,'utf8').replaceAll('\r\n','\n'));
const report = {sha,bundle,script,references,saved,node:process.version,runs:[]};
const selectors = {
 project:'.touch-project', files:'.touch-files', open:'#ribbon-project-open', source:'#project-open', file:'#project-file',
 save:'#ribbon-project-save', import:'#ribbon-model', tabs:'#project-tabs', active:'#project-tabs [aria-selected=true]',
 tree:'.project-tree', scroll:'.tree-scroll', root:'.tree-root>summary', treeName:'#tree-project-name',
 model:'#tree-model', setup:'#tree-setup', origin:'#tree-origin', operations:'#operations-folder>summary', count:'#tree-count',
 row:'.program-row', checkbox:'.operation-select', primary:'.operation-node', title:'.operation-node strong',
 detail:'.operation-node small:first-of-type', badge:'.operation-state', timing:'.operation-time',
 menu:'.operation-node+.touch-context', actions:'.program-actions', footer:'.tree-footer', recalc:'#program-recalculate',
 dialog:'#recalc-dialog', heading:'#recalc-dialog-title', current:'#recalc-dialog-count', progress:'#recalc-progress-bar',
 label:'#recalc-progress-label', cancel:'#project-cancel', close:'#recalc-dialog-close', status:'#status',
 notice:'#calculation-status', estimate:'#machining-estimate', summary:'#project-summary', auto:'#project-autosave-status',
 recovery:'#project-recovery-status', name:'#project-name', passes:'#passes', points:'#points', export:'#export',
 code:'#code', generate:'#generate', panel:'.app-inspector', canvas:'#view'
};

// Keep the running dialog as an observed DOM transition. Never pause or replace the worker for a screenshot.
function watch(selectors) {
 const q = selector => document.querySelector(selector);
 const events = [], transitions = [];
 const identity = el => el?.id || el?.className || el?.localName;
 const box = el => { const b = el.getBoundingClientRect(); return [b.x,b.y,b.width,b.height]; };
 const read = el => {
  if (!el) return null;
  const [x,y,w,h] = box(el), center = [x+w/2,y+h/2], css = getComputedStyle(el);
  return {box:[x,y,w,h],center,visible:!!w && !!h && el.checkVisibility({visibilityProperty:true}),
   hit:!!w && !!h && el.contains(document.elementFromPoint(...center)),disabled:el.disabled,
   checked:el.checked,hidden:el.hidden,expanded:el.getAttribute('aria-expanded'),label:el.getAttribute('aria-label'),
   title:el.title,text:el.innerText?.trim(),value:el.type==='file'?undefined:el.value,kind:el.dataset.kind,
   state:el.dataset.state,open:el.open,modal:el.getAttribute('aria-modal'),role:el.getAttribute('role'),
   scroll:[el.scrollLeft,el.scrollTop,el.scrollWidth,el.scrollHeight,el.clientWidth,el.clientHeight],
   focus:el===document.activeElement,ring:el.matches(':focus-visible'),hover:el.matches(':hover'),
   css:[css.font,css.color,css.backgroundColor,css.padding,css.border,css.borderRadius,css.outline]};
 };
 const flags = () => ({revision:projectRevision,version,dirty:projectDirty,io:projectIOBusy,tabs:projectTabsBusy,
  running:!!recalculationRun,worker:!!worker,active:!!simActive,preview:!!result,focus:identity(document.activeElement),
  dock:document.body.dataset.dock ?? null});
 function event(e) {
  const el = e.target.closest?.('button,input,summary,.tree-scroll,dialog');
  if (!el) return;
  const control = Object.keys(selectors).find(k=>q(selectors[k])===el);
  events.push({type:e.type,control,id:identity(el),trusted:e.isTrusted,pointer:e.pointerType,key:e.key,
   activation:navigator.userActivation.isActive,point:'clientX' in e?[e.clientX,e.clientY]:null,
   scrollTop:el.scrollTop,dy:e.deltaY,files:el.files?.length,...flags()});
 }
 const types = ['pointerdown','pointerup','click','cancel','input','change','focusin','focusout','close','scroll','wheel','keydown'];
 for (const type of types) document.addEventListener(type,event,{capture:true,passive:true});
 const observer = new MutationObserver(()=>{
  const dialog = q(selectors.dialog);
  const snapshot = {...flags(),open:dialog.open,state:dialog.dataset.state,title:q(selectors.heading).innerText,
   count:q(selectors.current).innerText,label:q(selectors.label).innerText,progress:q(selectors.progress).value,
   cancel:q(selectors.cancel).hidden,close:q(selectors.close).hidden,status:q(selectors.status).innerText,
   row:q(selectors.row)?.dataset.state,box:box(dialog)};
  if (JSON.stringify(snapshot)!==JSON.stringify(transitions.at(-1))) transitions.push(snapshot);
 });
 for (const id of ['dialog','status','notice','open','recalc']) {
  observer.observe(q(selectors[id]),{subtree:true,childList:true,attributeFilter:['data-state','disabled','open','hidden','value']});
 }
 return {hasCancel(){return events.some(e=>e.type==='cancel');}, sample() {
  const item = entries[0], focus = document.activeElement, name = q(selectors.name);
  return {screen:[innerWidth,innerHeight,devicePixelRatio],offline:!navigator.onLine,lang:document.documentElement.lang,
   layout:document.body.className,flags:flags(),focus:{target:identity(focus),id:focus.id,ring:focus.matches(':focus-visible'),box:box(focus)},
   project:{name:name.value,filename:name.dataset.fileName??null,revision:projectRevision,version,session:projectSessionVersion,
    edits:cameraEdits,dirty:projectDirty,handle:!!projectFileHandle,autosave:projectAutosaveEnabled,message:projectSaveMessage,
    count:entries.length,tabs:projectTabs.map(tab=>[tab.name,!!tab.dirty,tab.id===activeProjectTabId]),
    draft:[draftPending,editingId,editingDirty,selectedOperationId],offset:activeWorkOffset()},
   camera:[yaw,pitch,roll,panX,panY,zoom],nodes:Object.fromEntries(Object.entries(selectors).map(([k,s])=>[k,read(q(s))])),
   operation:item?{id:item.id,name:item.name,tool:item.toolNumber,selected:item.selected,diameter:item.parameters.diameter,
    parameters:item.parameters,paths:item.result?.paths??null,blocked:item.collisionBlocked,review:item.needsAreaReview,
    stale:item.staleReason??null,error:item.calculationFailure??null}:null,
   raw:serializeProject(captureProjectState()),events:events.splice(0),transitions:transitions.splice(0)};
 },close(){observer.disconnect();for(const type of types)document.removeEventListener(type,event,true);}};
}

const ordered = value => Array.isArray(value) ? value.map(ordered) : value && typeof value==='object'
 ? Object.fromEntries(Object.keys(value).sort().map(k=>[k,ordered(value[k])])) : value;

async function collect(browser,{mode,width,height,touch,records}) {
 const prior = manifest('ref-'+mode), bytes = fs.readFileSync(join(root,'ref-'+mode,'demo.ofcam'));
 const save = download.runs.find(row=>row.variant===mode);
 const rust = roundTrip.runs.find(row=>row.mode===mode);
 assert.ok(save.passed && !save.errors.length && !prior.errors.length);
 assert.deepEqual([prior.browser,prior.app,prior.project,hash(bytes)],[report.browser,bundle,saved,saved]);
 assert.deepEqual(save.download,{suggested:'Controle131.ofcam',bytes:bytes.length,hash:saved,title:'Controle131',
  format:'oficina-cam-project',version:2});
 assert.deepEqual(prior.before,prior.after);
 assert.deepEqual(prior.after,rust.control);
 const context = await browser.newContext({viewport:{width,height},deviceScaleFactor:1,hasTouch:touch,locale:'pt-BR',
  offline:true,serviceWorkers:'block',acceptDownloads:false});
 const run = {mode,width,height,touch,file:save.download,states:[],tape:[],errors:[],limits:['CDP file chooser, no OS dialog',
  ...(touch?['Emulated touch with mouse wheel, no physical tablet']:[])]};
 report.runs.push(run);
 try {
  await context.route(/^https?:/i, r=>{run.errors.push('network');return r.abort();});
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  page.on('pageerror',e=>run.errors.push(e.name));
  page.on('dialog',d=>{run.errors.push('unexpected dialog');void d.dismiss();});
  page.on('download',d=>{run.errors.push('unexpected download');void d.cancel();});
  await page.addInitScript(()=>{delete window.showOpenFilePicker;delete window.showSaveFilePicker;});
  await page.goto(pathToFileURL(app).href);
  const by = k=>page.locator(selectors[k] || k).first();
  if (touch) await by('#startup-continue').tap(); else await by('#startup-continue').click();
  await by('#cam-boot').waitFor({state:'detached'});
  const observer = await page.evaluateHandle(watch,selectors);
  async function sample(state) {
   await page.evaluate(async()=>{await document.fonts.ready;await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));});
   const {raw,...row} = await observer.evaluate(o=>o.sample());
   row.state = state;
   row.project.hash = hash(raw);
   row.project.mesh = hash(Buffer.from(JSON.parse(raw).model.data,'base64'));
   if (row.operation) {
    const op = row.operation, paths = op.paths;
    op.paths = paths ? hash(JSON.stringify(paths)) : null;
    op.count = paths?.length ?? 0;
    op.points = paths?.reduce((n,p)=>n+p.length,0) ?? 0;
    op.params = hash(JSON.stringify(ordered(op.parameters)));
   }
   const n = row.nodes;
   console.log(mode,state,row.flags.focus,row.focus.ring,row.project.revision,row.project.version,row.project.hash.slice(0,8),
    row.flags.dock,n.scroll.scroll.slice(1),n.recalc.box,n.recalc.hit,n.row?.state,row.events.map(e=>e.type+':'+e.control).join(','));
   assert.deepEqual(run.errors,[]);
   assert.ok(row.offline && row.lang==='pt' && !row.flags.active && !row.flags.worker && !row.flags.io && !row.flags.running);
   assert.deepEqual(row.screen,[width,height,1]);
   assert.ok(!row.project.handle);
   if (!probe) {
    const image = await page.screenshot(),file=mode+'-'+state+'.png';
    fs.writeFileSync(join(dir,file),image,{flag:'wx'});
    row.shot = {file,hash:hash(image)};
   }
   run.states.push(row);
   return row;
  }
  async function press(state,control) {
   const target = run.states.at(-1).nodes[control];
   assert.ok(target?.hit && target.visible && !target.disabled, state+' target '+control);
   const [x,y] = target.center;
   run.tape.push({state,control,type:touch?'tap':'click',center:[x,y]});
   if (touch) await page.touchscreen.tap(x,y); else await page.mouse.click(x,y);
  }
  async function tree(state) {
   if (touch && !run.states.at(-1).nodes.tree.visible) {
    await press(state,'project');
    await by('tree').waitFor();
    await sample(state);
   }
  }
  function compare(row,stage,old) {
   const original = records.find(r=>r.stage===stage);
   const legacy = JSON.parse(fs.readFileSync(join(root,'ref-'+mode,old+'.json')));
   assert.equal(prior.shots[old],hash(fs.readFileSync(join(root,'ref-'+mode,old+'.png'))));
   const {operation:op,nodes:n,project} = row;
   assert.deepEqual([legacy.sha,legacy.browser,legacy.size],[sha,report.browser,[width,height]]);
   assert.deepEqual([project.hash,project.mesh,project.count,op.id,op.diameter,op.params],
    [saved,baseline.input.mesh,1,1,6.5,prior.before.params]);
   assert.deepEqual([op.count,op.points,op.paths],stage==='opened'?[0,0,null]:[1,146,prior.after.paths]);
   assert.deepEqual([n.row.state],[...legacy.rows]);
   assert.deepEqual([n.passes.text,n.points.text],legacy.stats);
   assert.equal(n.notice.text,legacy.status);
   assert.equal(row.focus.id,legacy.focus);
   if (original) {
    assert.equal(original.hash,project.hash);
    assert.deepEqual(original.entries,[{id:op.id,diameter:op.diameter,paths:op.count}]);
    assert.equal(original.focus,row.focus.id);
   }
   row.prior = {stage:old,hash:prior.shots[old],sameImage:row.shot?.hash===prior.shots[old]};
  }
  const clean = await sample('clean');
  assert.equal(clean.project.hash,records.find(r=>r.stage==='initial').hash);
  await tree('project');
  const before = run.states.at(-1);
  const cdp = await context.newCDPSession(page);
  await cdp.send('Page.enable');
  await cdp.send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
  const dialogs = [];
  cdp.on('Page.fileChooserOpened',e=>dialogs.push(e.mode));
  await cdp.send('Page.setInterceptFileChooserDialog',{enabled:true,mode:'cancel'});
  await press('cancelled','open');
  // Browser-process cancellation can complete after the click task.
  await page.waitForFunction(o=>o.hasCancel(), observer,{timeout:750}).catch(e=>{
   if (e.name!=='TimeoutError') throw e;
  });
  await page.waitForFunction(()=>!projectIOBusy);
  const cancelled = await sample('cancelled');
  assert.deepEqual(dialogs,['selectSingle']);
  run.cancellation = {method:'Page.setInterceptFileChooserDialog:cancel',dialogs:dialogs.slice(),
   domCancel:cancelled.events.some(e=>e.type==='cancel' && e.control==='file' && e.trusted)};
  if (!run.cancellation.domCancel) run.limits.push('Browser confirmed cancellation without a DOM cancel event');
  assert.ok(!cancelled.events.some(e=>e.type==='change' || e.type==='input'));
  assert.deepEqual(cancelled.project,before.project);
  assert.deepEqual(cancelled.camera,before.camera);
  await cdp.send('Page.setInterceptFileChooserDialog',{enabled:false});
  // Keep the CDP session alive so the context retains offline emulation.
  await cdp.send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'),press('chooser','open')]);
  assert.equal(await chooser.element().getAttribute('id'),'project-file');
  assert.ok(!chooser.isMultiple());
  const chosen = await sample('chooser');
  assert.deepEqual(chosen.project,before.project);
  for (const row of [cancelled,chosen]) {
   const clicks = row.events.filter(e=>e.type==='click');
   assert.deepEqual(clicks.map(e=>[e.control,e.trusted]),[['open',true],['source',false],['file',false]]);
   console.log(row.state,clicks.map(e=>[e.control,e.activation]));
   assert.ok(clicks.every(e=>e.activation));
  }
  run.tape.push({state:'opened',type:'file',control:'file',hash:saved,name:save.download.suggested});
  await chooser.setFiles({name:save.download.suggested,mimeType:'application/json',buffer:bytes});
  await by('row').waitFor({state:'attached'});
  await page.waitForFunction(()=>!projectIOBusy && !projectTabsBusy);
  const opened = await sample('opened');
  assert.ok(opened.events.some(e=>e.control==='file' && e.type==='change' && e.files===1));
  await tree('pending');
  compare(run.states.at(-1),'opened','09-reopened');
  if (!run.states.at(-1).nodes.recalc.hit) {
   const scroll = run.states.at(-1).nodes.scroll;
   assert.ok(scroll.visible && scroll.scroll[3]>scroll.scroll[5]);
   const [x,y] = scroll.center;
   run.tape.push({state:'scrolled',control:'scroll',type:'wheel',center:[x,y],dy:1200});
   await page.mouse.move(x,y);
   await page.mouse.wheel(0,1200);
   await page.waitForFunction(()=>document.querySelector('.tree-scroll').scrollTop>0);
   const scrolled = await sample('scrolled');
   assert.deepEqual(scrolled.project,opened.project);
  }
  await press('done','recalc');
  await by('#recalc-dialog[data-state=done]').waitFor();
  const done = await sample('done');
  compare(done,'done','10-recalculated');
  assert.ok(done.transitions.some(t=>t.running && t.state==='running'));
  assert.equal(done.nodes.dialog.state,'done');
  assert.ok(done.nodes.close.focus && !done.flags.running);
  await press('returned','close');
  await by('dialog').waitFor({state:'hidden'});
  const returned = await sample('returned');
  compare(returned,'recalculated','11-return');
  assert.deepEqual(returned.operation,done.operation);
  assert.ok(returned.nodes.model.focus && !returned.nodes.dialog.open);
  assert.equal(hash(fs.readFileSync(join(root,'ref-'+mode,'demo.ofcam'))),saved);
  for (const entry of run.tape) {
   if (!['tap','click'].includes(entry.type)) continue;
   const row = run.states.find(s=>s.state===entry.state);
   const click = row.events.find(e=>e.type==='click' && e.control===entry.control && e.trusted);
   assert.ok(click?.point.every((v,i)=>Math.abs(v-entry.center[i])<1),entry.state);
  }
  await observer.evaluate(o=>o.close());
  await observer.dispose();
  assert.deepEqual(run.errors,[]);
  run.passed = true;
 } finally {await context.close();}
}
(async()=>{
 const runs = baseline.runs.filter(r=>!only || r.mode===only);
 assert.equal(runs.length,only?1:3);
 if (!probe) {
  fs.mkdirSync(join(root,'face-reopen'),{recursive:true});
  fs.mkdirSync(dir);
 }
 const browser = await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
 try {
  report.browser = browser.version();
  assert.equal(report.browser,baseline.browser);
  for (const run of runs) await collect(browser,run);
 } finally {await browser.close();}
 if (!probe) {
  const bytes = JSON.stringify(report,null,2)+'\n';
  fs.writeFileSync(join(dir,'report.json'),bytes,{flag:'wx'});
  console.log('report',hash(bytes));
 }
})().catch(e=>{console.error(e.stack?.slice(0,850));process.exitCode=1;});
