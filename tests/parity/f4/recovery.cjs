// @ts-check
// P09 / V-REC. Two Edge tabs and one browser restart. Only the newly created
// test profile is used. No files from an installed app or user's browser.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const {createHash} = require('node:crypto');
const {chromium} = require('playwright-core');
const {saveAssets} = require('../face-save-web.cjs');

const root = path.resolve('artifacts/131');
const dir = path.resolve(process.env.OFICINA_RECOVERY_FIELDS || path.join(root, 'f4-recovery'));
const origin = 'http://127.0.0.1:18448';
const sha = 'fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const hash = data => createHash('sha256').update(data).digest('hex');
const bytes = fs.readFileSync(path.join(root, 'f3-08/native-classic/Controle131.ofcam'));
const binary = fs.readFileSync(path.join(dir, 'recovery_web_bg.wasm'));
assert.equal(hash(bytes),'09bb77e1db5e9f105d70400233dad1e91a6ee7d1ec097e0e4c354d9d2d317dee');
execFileSync('git',['diff','--quiet',sha,'--','src','tests/helpers/recovery-index-cases.mjs'],{windowsHide:true});
const assets = {
  ...saveAssets(),
  '/':['text/html','<!doctype html><meta charset="utf-8"><title>V-REC</title>'],
  '/store.mjs':['text/javascript',fs.readFileSync(path.join(__dirname,'recovery-store.mjs'))],
  '/recovery_web.js':['text/javascript',fs.readFileSync(path.join(dir,'recovery_web.js'))],
  '/recovery_web_bg.wasm':['application/wasm',binary],
  '/Controle131.ofcam':['application/json',bytes],
};

async function start() {
  const wasm = await import('/recovery_web.js');
  await wasm.default();
  const {recovery} = await import('/store.mjs');
  const source = await import('/src/projects/project-persistence.js');
  const db = window.db = recovery(wasm);
  window.old = {
    save:record => source.saveProjectRecovery(record),
    read:slot => source.readProjectRecovery(globalThis,slot),
    list:() => source.listProjectRecoveries(),
  };
  window.project = await (await fetch('/Controle131.ofcam')).text();
  window.sample = i => ({slotId:'s'+i,name:'Peca.ofcam',savedAt:i,raw:'project '+i,projectHandle:null,sourceHandle:null});
  window.attempt = async action => {
    try {
      await action();
      return 'ok';
    } catch (error) {
      return error.name === 'QuotaExceededError' ? error.code : error.name;
    }
  };
  window.seed = (count,latest='s'+(count-1)) => new Promise((resolve,reject) => {
    const open = indexedDB.open('oficina-cam-project-recovery',1);
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const storage = open.result;
      const tx = storage.transaction('projects','readwrite');
      tx.onabort = () => reject(tx.error);
      tx.oncomplete = () => {
        storage.close();
        resolve(true);
      };
      const store = tx.objectStore('projects');
      store.clear();
      const slots = Array.from({length:count},(_,i) => ({slotId:'s'+i,name:'Peca.ofcam',savedAt:i}));
      store.put({version:1,latest,slots},'recovery-index');
      for (let i=count-2; i<count; i++) store.put(window.sample(i),'tab:s'+i);
    };
  });
  // Observe real writes. Abort only after the first request has succeeded.
  window.puts = 0;
  window.aborts = 0;
  window.stopKey = '';
  const original = IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put = function(...args) {
    const request = original.apply(this,args);
    if (this.name === 'projects') {
      window.puts++;
      if (args[1] === window.stopKey) {
        window.stopKey = '';
        const tx = this.transaction;
        request.addEventListener('success', () => {
          window.aborts++;
          tx.abort();
        },{once:true});
      }
    }
    return request;
  };
  return !navigator.onLine && !!db;
}

async function checkWriter() {
  const wasm = await import('/recovery_web.js');
  const {editAccess,writer} = await import('/store.mjs');
  const {db,sample,project,attempt,old} = window;
  const directory = await navigator.storage.getDirectory();
  const file = await directory.getFileHandle('Controle131.ofcam',{create:true});
  const seen = [];
  const lane = writer(wasm,db,{onInteractive:() => seen.push('manual'),onRecovery:copy => seen.push(copy.slotId)});
  const linked = {...sample(4),raw:project,projectHandle:file,name:file.name};
  const initial = sample(12);
  const staged = db.save(initial);
  initial.raw = 'unrelated';
  initial.slotId = 's13';
  await staged;
  const captured = await old.read();
  const granted = await editAccess(wasm,file,false);
  const result = await lane.persist(linked,{interactive:true});
  const stored = await old.read();
  const readback = await (await file.getFile()).text();
  const same = await file.isSameEntry(stored.projectHandle);
  let queries = 0;
  let requests = 0;
  const revoked = {
    kind:'file',
    getFile:() => file.getFile(),
    queryPermission:async () => { queries++; return 'prompt'; },
    requestPermission:async () => { requests++; return 'denied'; },
    createWritable:() => { throw Error('expected no write'); },
  };
  const writable = await editAccess(wasm,revoked,true);
  const readable = await (await revoked.getFile()).text();
  const background = await lane.persist({...sample(5),projectHandle:revoked,fallbackProjectHandle:file});
  const prompts = requests;
  const failed = await lane.persist({...sample(6),projectHandle:revoked,fallbackProjectHandle:file,
    fallbackDocument:{name:file.name,raw:project}},{interactive:true});
  const fallback = await old.read();
  const kept = await file.isSameEntry(fallback.projectHandle);
  const stale = await lane.persist(linked,{isCurrent:() => false});
  const gate = Promise.withResolvers();
  const waiting = Promise.withResolvers();
  let aborted = 0;
  const stream = {
    kind:'file',getFile:() => file.getFile(),queryPermission:async () => 'granted',
    createWritable:async () => ({
      async write() {},
      async close() {
        waiting.resolve();
        await gate.promise;
        throw new DOMException('close','QuotaExceededError');
      },
      async abort() { aborted++; },
    }),
  };
  const slow = lane.persist({...sample(7),projectHandle:stream});
  await waiting.promise;
  const broken = attempt(() => lane.persist(sample(8)));
  window.stopKey = 'tab:s8';
  const last = lane.persist(sample(9));
  const during = (await db.read()).slotId;
  gate.resolve();
  const [closed,brokenStatus,final] = await Promise.all([slow,broken,last]);
  return {
    snapshot:[captured.raw,captured.slotId],granted, result, same, exact:[readback === project,stored.raw === project,readable === project],
    writable,queries,requests,prompts,background,failed,kept,stale,
    fallback:[fallback.name,fallback.slotId,fallback.raw === project],during,aborted,
    closed,brokenStatus,final,seen,last:(await old.read()).slotId,
  };
}

async function main() {
  const profile = fs.mkdtempDisposableSync(path.join(dir,'edge-'));
  assert.equal(path.dirname(fs.realpathSync(profile.path)),fs.realpathSync(dir));
  const errors = [];
  const evidence = {sha,wasm:hash(binary),project:hash(bytes),length:bytes.length,errors};
  let context;
  async function browser() {
    context = await chromium.launchPersistentContext(profile.path, {
      executablePath:process.env.CAM_BROWSER,
      args:['--disable-background-networking'],
      headless:true,offline:true,serviceWorkers:'block',locale:'pt-BR',
    });
    await context.route('**/*', async route => {
      const url = new URL(route.request().url());
      const asset = url.origin === origin && assets[url.pathname];
      if (asset) return route.fulfill({contentType:asset[0],body:asset[1]});
      errors.push(url.origin);
      return route.abort();
    });
  }
  async function page() {
    const p = await context.newPage();
    p.on('pageerror',error => errors.push(error.name));
    await p.goto(origin);
    assert.equal(await p.evaluate(start),true);
    return p;
  }
  try {
    await browser();
    const first = await page();
    evidence.userAgent = await first.evaluate(() => navigator.userAgent);
    const prior = await first.evaluate(async () => {
      const handle = await (await navigator.storage.getDirectory()).getFileHandle('modelo.stl',{create:true});
      await window.old.save({raw:'pre-tabs',name:'Legado.ofcam',savedAt:1});
      const legacy = await window.db.read();
      await window.old.save({...window.sample(2),raw:window.project,name:'Controle131.ofcam',sourceHandle:handle});
      const fresh = await window.db.read();
      return [legacy.raw,fresh.raw,await fresh.sourceHandle.isSameEntry(handle),fresh.projectHandle];
    });
    assert.deepEqual(prior,['pre-tabs',bytes.toString(),true,null]);
    evidence.abort = await first.evaluate(async () => {
      window.stopKey = 'tab:s2';
      const status = await window.attempt(() => window.db.save({...window.sample(2),raw:'lost'}));
      return [status,window.aborts,(await window.old.read()).raw === window.project];
    });
    assert.deepEqual(evidence.abort,['AbortError',1,true]);
    await context.close();
    context = null;
    await browser();
    const a = await page();
    const b = await page();
    const after = await b.evaluate(async () => {
      const fresh = await window.db.read();
      const file = await fresh.sourceHandle.getFile();
      const record = await window.db.save({...fresh,slotId:'s3',savedAt:3});
      const original = await window.old.read();
      return [fresh.raw,file.name,original.raw,original.slotId,await record.sourceHandle.isSameEntry(original.sourceHandle),
        (await window.db.read('legacy')).raw,(await window.old.list()).map(v=>v.slotId)];
    });
    assert.deepEqual(after,[bytes.toString(),'modelo.stl',bytes.toString(),'s3',true,'pre-tabs',['s3','s2','legacy']]);
    evidence.restart = [hash(after[0]),hash(after[2]),after[6]];
    const w = evidence.writer = await b.evaluate(checkWriter);
    assert.ok(w.granted && w.same && w.result.fileSaved && w.result.recoverySaved && w.result.notify);
    assert.deepEqual(w.exact,[true,true,true]);
    assert.deepEqual(w.snapshot,['project 12','s12']);
    assert.deepEqual([w.writable,w.queries,w.requests,w.prompts,w.stale],[false,3,2,1,null]);
    for (const result of [w.background,w.failed]) {
      assert.ok(!result.fileSaved && result.recoverySaved && result.notify);
      assert.equal(result.fileError,'NotAllowedError');
    }
    assert.ok(w.kept);
    assert.deepEqual(w.fallback,['Controle131.ofcam','s6',true]);
    assert.deepEqual([w.during,w.aborted,w.closed.fileError,w.brokenStatus,w.final.recoverySaved,w.last],
      ['s6',1,'QuotaExceededError','AbortError',true,'s9']);
    assert.deepEqual(w.seen,['manual','s4','s5','manual','s6','s7','s9']);
    await a.evaluate(() => window.seed(9999));
    await Promise.all([a,b].map(p => p.evaluate(() => {window.puts = 0;})));
    const race = await Promise.all([a,b].map((p,i) =>
      p.evaluate(id => window.attempt(() => window.db.save(window.sample(id))),9999+i)));
    const writes = await Promise.all([a,b].map(p => p.evaluate(() => window.puts)));
    assert.deepEqual(race.slice().sort(),['RECOVERY_INDEX_FULL','ok']);
    assert.deepEqual(writes.slice().sort(),[0,2]);
    const winner = 9999+race.indexOf('ok');
    const loser = 19999-winner;
    const full = await b.evaluate(async ([winner,loser]) => {
      const latest = await window.old.read();
      const missing = await window.db.read('s'+loser);
      const count = (await window.db.list()).length;
      await window.db.save({...window.sample(winner),raw:'updated'});
      return [latest.slotId,missing,count,(await window.old.read()).raw];
    },[winner,loser]);
    assert.deepEqual(full,['s'+winner,null,10000,'updated']);
    evidence.race = {race,writes,full};
    await a.evaluate(() => window.seed(10000,null));
    assert.deepEqual(await b.evaluate(async () => [await window.db.read(),(await window.db.read('s9999')).raw]),[null,'project 9999']);
    await a.evaluate(() => window.seed(10001));
    const rescue = await b.evaluate(async () => {
      const {db,sample,attempt} = window;
      window.aborts = 0;
      window.puts = 0;
      const statuses = [];
      for (const action of [() => db.save(sample(9999)), () => db.save(sample(10001)), () => db.remove(), () => db.remove('missing')]) {
        statuses.push(await attempt(action));
      }
      const before = window.puts;
      window.stopKey = 'recovery-index';
      const interrupted = await attempt(() => db.remove('s10000'));
      const slots = await db.list();
      return [slots.length,slots.every((item,i) => item.slotId === 's'+(10000-i)),statuses,before,interrupted,window.aborts];
    });
    assert.deepEqual(rescue,[10001,true,Array(4).fill('RECOVERY_INDEX_FULL'),0,'AbortError',1]);
    await b.close();
    const restart = await page();
    evidence.rescue = await restart.evaluate(async () => {
      const fresh = await window.old.read();
      await window.db.remove('s10000');
      const missing = await window.old.read('s10000');
      const next = await window.db.read();
      return [fresh.slotId,missing,next.slotId,(await window.old.list()).length];
    });
    assert.deepEqual(evidence.rescue,['s10000',null,'s9999',10000]);
    for (const count of [10001,10002]) {
      await a.evaluate(count => window.seed(count,null),count);
      const invalid = await restart.evaluate(async () => {
        const {db,attempt,sample} = window;
        window.puts = 0;
        return [await attempt(() => db.list()),await attempt(() => db.read()),
          await attempt(() => db.save(sample(1))),await attempt(() => db.remove('s1')),window.puts];
      });
      assert.deepEqual(invalid,['DataError','DataError','DataError','DataError',0]);
    }
    assert.deepEqual(errors,[]);
    const folder = fs.mkdtempSync(path.join(dir,'proof-'));
    fs.writeFileSync(path.join(folder,'result.json'),JSON.stringify(evidence,null,2)+'\n',{flag:'wx'});
    console.log(path.basename(folder),JSON.stringify(evidence));
  } finally {
    if (context) await context.close();
    profile.remove();
  }
}

main().catch(error => {
  console.error(String(error.stack).slice(0,900));
  process.exitCode = 1;
});
