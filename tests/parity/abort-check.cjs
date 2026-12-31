// B13. Real isolated IndexedDB transaction, not a failed file permission.
// Check the error domain separately from the remaining recovery failure paths.
'use strict';
const assert=require('node:assert/strict');
const {join}=require('node:path');
const fs=require('node:fs');
const {createHash}=require('node:crypto');
const hash=b=>createHash('sha256').update(b).digest('hex');
const {compare}=require('./add-check.cjs');

function arm() {
  const log = window.abortLog131 = {puts:0, aborted:false, complete:false};
  const original = IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put = function (...args) {
    const tx = this.transaction;
    const [record,key] = args;
    const request = original.apply(this,args);
    if (tx.mode === 'readwrite' && tx.db.name === 'oficina-cam-project-recovery' &&
        this.name === 'projects' && record?.slotId && key === 'tab:' + record.slotId && record?.name === 'Controle131.ofcam') {
      IDBObjectStore.prototype.put = original;
      log.puts++;
      window.attemptedSlot131 = record.slotId;
      log.recordBytes = new TextEncoder().encode(record.raw).length;
      tx.addEventListener('complete', () => { log.complete = true; });
      tx.addEventListener('abort', () => { log.aborted = true; });
      // Wait for the first put to succeed while the transaction is still open.
      // A synchronous abort before the index put would test a different error.
      request.addEventListener('success', () => tx.abort(), {once:true});
    }
    return request;
  };
}

async function checkAbort({page,run,click,folder,record,downloads,dialogs,state,frames,cancelled}){
 const reference=join(folder,'../recovery-abort/reference');
 const raw=fs.readFileSync(join(reference,'report.json'));
 assert.equal(hash(raw),'4ec1fb49c77fba3f96e198eb792d709f006f01a2c6f2282aa3514395ba3ca500');
 const ref=JSON.parse(raw), a=ref.after;
 assert.ok(ref.passed);
 const expected=fs.readFileSync(join(reference,'after.png'));
 assert.equal(hash(expected),ref.png);
 const cdp=await page.context().newCDPSession(page);
 await cdp.send('Network.enable');
 await cdp.send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
 await page.evaluate(arm);
 const save=record('cancelled').save;
 const [download]=await Promise.all([page.waitForEvent('download',{timeout:7000}),click(save)]);
 await page.waitForFunction(()=>window.saveFailure131||window.saveProof131,undefined,{timeout:7000});
 const chunks=[];
 for await(const buf of await download.createReadStream())chunks.push(buf);
 const bytes=Buffer.concat(chunks);
 const copy={suggested:download.suggestedFilename(),bytes:bytes.length,hash:hash(bytes)};
 assert.deepEqual(copy,ref.download);
 assert.deepEqual(dialogs,run.dialogs);
 await page.waitForTimeout(4250);
 const after=await state();
 assert.deepEqual(after,{sha256:a.hash,dirty:a.dirty,title:a.title||null,focus:!!a.focus,phase:'aborted',error:'AbortError'});
 const facts=await page.evaluate(async()=>{
   const p=window.command131;
   const {listProjectRecoveries,readProjectRecovery}=await import('/src/projects/project-persistence.js');
   const slot=window.attemptedSlot131;
   if(!slot)throw Error('No transaction observed');
   return {offline:!navigator.onLine,notice:p.saveNotice(),busy:p.saveBusy(),retry:p.saveEnabled(),status:p.statusText(),
     proof:!!window.saveProof131,stored:!!(await readProjectRecovery()),slot:!!(await readProjectRecovery(window,slot)),
     count:(await listProjectRecoveries()).length,trace:window.abortLog131};
 });
 assert.equal(downloads.length,ref.downloads);
 const {puts,aborted,complete,recordBytes}=ref.trace;
 assert.deepEqual(facts,{offline:a.offline,notice:a.protection.text,busy:a.busy,retry:a.retry,status:a.status.text,
   proof:false,stored:a.stored,slot:a.slot,count:a.count,trace:{puts,aborted,complete,recordBytes}});
 const png=await page.screenshot({path:join(folder,'after.png')});
 frames.after=hash(png);
 const diff=compare(expected,png,save);
 const footer=compare(expected,png,[0,824,259,47]);
 if(!process.argv.includes('--measure'))assert.equal(diff.changed,0);
 return {ref:hash(raw),frames,dialogs,cancelled,after,download:copy,facts,diff,
   footer:{pixels:footer.buttonPixels,changed:footer.buttonChanged},visualEqual:diff.changed===0};
}
module.exports={checkAbort};
