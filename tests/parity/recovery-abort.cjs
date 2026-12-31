// F0 companion to save-copy.cjs. One isolated classic session. No file grant,
// saveAs, second write attempt, machine command, NC or persistent profile.
'use strict';
const fs = require('node:fs');
const {join, resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const {execFileSync} = require('node:child_process');
const {createHash} = require('node:crypto');
const assert = require('node:assert/strict');
const {chromium} = require('playwright-core');
const sha = 'fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const hash = b => createHash('sha256').update(b).digest('hex');
const app = resolve('portable-output/Oficina-CAM.html');
const oracle = fs.readFileSync('artifacts/131/save-copy/reference/report.json');
assert.equal(hash(oracle), '34cdea15873218f8af756c6177910855d7349ebfea93773d0264750e5354ae3b');
const baseline = JSON.parse(oracle);
const prior = baseline.runs.find(r => r.variant === 'classic');
assert.ok(prior.passed);
assert.equal(baseline.sha, sha);
assert.equal(hash(fs.readFileSync(app)), baseline.bundle);
execFileSync('git', ['diff','--quiet',sha,'--','src','scripts/build','package.json','package-lock.json'], {windowsHide:true});
const out = resolve('artifacts/131/recovery-abort/reference');
fs.mkdirSync(resolve(out, '..'), {recursive:true});
fs.mkdirSync(out);
const report = {sha, bundle:baseline.bundle, oracle:hash(oracle), script:hash(fs.readFileSync(__filename)),
  downloads:0, dialogs:[], errors:[], network:0, passed:false};

function arm() {
  const log = window.abortLog131 = {puts:0, aborted:false, complete:false, changes:[], clicks:[]};
  const original = IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put = function (...args) {
    const tx = this.transaction;
    const [record,key] = args;
    const request = original.apply(this,args);
    if (tx.mode === 'readwrite' && tx.db.name === 'oficina-cam-project-recovery' &&
        this.name === 'projects' && key === 'tab:' + activeProjectTab()?.recoverySlot &&
        record?.slotId === activeProjectTab()?.recoverySlot && record?.name === 'Controle131.ofcam') {
      IDBObjectStore.prototype.put = original;
      log.puts++;
      log.recordBytes = new TextEncoder().encode(record.raw).length;
      tx.addEventListener('complete', () => { log.complete = true; });
      tx.addEventListener('abort', () => { log.aborted = true; });
      // Wait for the first put to succeed while the transaction is still open.
      // A synchronous abort before the index put would test a different error.
      request.addEventListener('success', () => tx.abort(), {once:true});
    }
    return request;
  };
  for (const id of ['project-autosave-status','status']) {
    const el = document.getElementById(id);
    new MutationObserver(records => {
      for (const r of records) for (const node of r.addedNodes) log.changes.push({id,text:node.textContent});
    }).observe(el,{childList:true});
  }
  for (const id of ['ribbon-project-save','project-save']) {
    document.getElementById(id).addEventListener('click', e => log.clicks.push({id,trusted:e.isTrusted}), true);
  }
}

async function inspect() {
  const get = id => document.getElementById(id);
  const status = id => ({text:get(id).textContent, kind:get(id).dataset.kind, visible:get(id).checkVisibility()});
  const button = get('ribbon-project-save');
  const {x,y,width,height} = button.getBoundingClientRect();
  const data = new TextEncoder().encode(serializeProject(captureProjectState()));
  const digest = await crypto.subtle.digest('SHA-256',data);
  return {offline:!navigator.onLine, busy:projectIOBusy, dirty:projectDirty, revision:projectRevision,
    autosave:projectAutosaveEnabled, automatic:projectAutosave.getState(), saveMessage:projectSaveMessage,
    status:status('status'), protection:status('project-autosave-status'), title:get('project-name').value,
    filename:get('project-name').dataset.fileName ?? null, handle:!!projectFileHandle, session:!!projectRecovery,
    stored:!!await readProjectRecovery(), slot:!!await readProjectRecovery(globalThis,activeProjectTab().recoverySlot),
    count:(await listProjectRecoveries()).length, focus:document.activeElement.id,
    retry:!button.disabled && !get('project-save').disabled && button.contains(document.elementFromPoint(x+width/2,y+height/2)),
    operation:[entries.length,entries[0].parameters.operation,entries[0].parameters.diameter,
      entries[0].result.paths[0].length,document.querySelector('.program-row').dataset.state],
    hash:Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('')};
}

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--disable-background-networking']});
  try {
    report.browser = browser.version();
    assert.equal(report.browser, baseline.browser);
    const context = await browser.newContext({viewport:{width:1440,height:900},locale:'pt-BR',
      deviceScaleFactor:1,offline:true,serviceWorkers:'block',acceptDownloads:true});
    await context.route(/^https?:/i,r => { report.network++; return r.abort(); });
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    page.on('pageerror',e => report.errors.push(e.name));
    page.on('filechooser',() => report.errors.push('filechooser'));
    page.on('download',d => { if (++report.downloads !== 1) void d.cancel(); });
    page.on('dialog',async d => {
      const expected = prior.dialogs[report.dialogs.length];
      const match = d.type() === expected?.type && d.message() === expected.message && d.defaultValue() === expected.defaultValue;
      report.dialogs.push({type:d.type(),match});
      if (match && expected.action === 'save') await d.accept('Controle131');
      else await d.dismiss();
    });
    await page.addInitScript(() => { delete window.showSaveFilePicker; delete window.showOpenFilePicker; });
    await page.goto(pathToFileURL(app).href);
    const click = selector => page.locator(selector).first().click();
    await click('#startup-continue');
    await page.locator('#cam-boot').waitFor({state:'detached'});
    await click('#workbench-operations [data-cam-help="face"]');
    await click('#tab-tool');
    await click('#diameter');
    await page.keyboard.press('Control+a');
    await page.keyboard.type('6,5');
    await page.keyboard.press('Tab');
    assert.deepEqual(await page.evaluate(()=>[document.activeElement.id,navigator.onLine,
      typeof window.showSaveFilePicker,typeof window.showOpenFilePicker]),['flutes',false,'undefined','undefined']);
    await click('#generate');
    await page.waitForFunction(()=>!!result);
    await click('#save-operation');
    await page.locator('.program-row[data-state=ready]').waitFor({state:'attached'});
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
    await click('#ribbon-project-save'); // Same cancelled prompt as the successful control.
    await page.waitForFunction(()=>!projectIOBusy);
    assert.equal(report.downloads,0);
    assert.deepEqual(report.dialogs,[{type:'prompt',match:true}]);
    report.before = await page.evaluate(inspect);
    assert.equal(report.before.hash,baseline.committed);
    assert.equal(report.before.count,0);
    await page.evaluate(arm);
    const [download] = await Promise.all([page.waitForEvent('download'),click('#ribbon-project-save')]);
    const stream = await download.createReadStream();
    const chunks = [];
    for await (const chunk of stream) chunks.push(chunk);
    const bytes = Buffer.concat(chunks);
    report.download = {suggested:download.suggestedFilename(),bytes:bytes.length,hash:hash(bytes)};
    await page.waitForFunction(()=>!projectIOBusy && window.abortLog131.aborted);
    await page.waitForTimeout(4250); // Cross the first automatic-save delay without further interaction.
    report.after = await page.evaluate(inspect);
    report.trace = await page.evaluate(()=>window.abortLog131);
    report.png = hash(await page.screenshot({path:join(out,'after.png')}));
    assert.deepEqual(report.download,{suggested:prior.download.suggested,bytes:prior.download.bytes,hash:prior.download.hash});
    assert.deepEqual(report.dialogs,[{type:'prompt',match:true},{type:'prompt',match:true}]);
    assert.deepEqual([report.network,report.errors,report.downloads],[0,[],1]);
    assert.deepEqual([report.trace.puts,report.trace.aborted,report.trace.complete,report.trace.recordBytes],[1,true,false,bytes.length]);
    assert.ok(report.trace.clicks.some(e=>e.id==='ribbon-project-save' && e.trusted));
    const a = report.after;
    assert.deepEqual(a.operation,[1,'face',6.5,146,'ready']);
    for (const key of ['revision','title','filename','hash']) assert.equal(a[key],report.before[key],key);
    assert.deepEqual([a.offline,a.busy,a.dirty,a.autosave,a.handle,a.session,a.stored,a.slot,a.count],
      [true,false,true,false,false,false,false,false,0]);
    report.passed = true;
    await context.close();
  } catch (e) {
    report.failure = String(e).slice(0,220);
    throw e;
  } finally {
    await browser.close();
    fs.writeFileSync(join(out,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
    console.log(JSON.stringify(report));
  }
})().catch(e=>{console.error(String(e.stack).slice(0,450));process.exitCode=1;});
