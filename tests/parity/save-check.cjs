// First explicit Save in an isolated browser without picker. Read the actual
// download stream, then close the tab and ask a fresh instance to admit the
// bytes recovered by the original IndexedDB adapter. No persistent profile.
'use strict';
const assert=require('node:assert/strict');
const {join}=require('node:path');
const fs=require('node:fs');
const {createHash}=require('node:crypto');
const hash=b=>createHash('sha256').update(b).digest('hex');

async function checkSave({page,mode,click,folder,route,origin,referenceRoot=join(folder,'..'),onDownload}){
 const context=page.context();
 const manifest=fs.readFileSync(join(referenceRoot,'save-copy/reference/report.json'));
 assert.equal(hash(manifest),'34cdea15873218f8af756c6177910855d7349ebfea93773d0264750e5354ae3b');
 const {runs,committed,saved}=JSON.parse(manifest);
 const run=runs.find(r=>r.variant===mode);
 assert.ok(run?.passed);
 const record=stage=>run.records.find(r=>r.stage===stage);
 const dialogs=[],downloads=[],frames={},views={};
 let cycle;
 const expected=JSON.parse(fs.readFileSync(join(referenceRoot,'ref-'+mode+'/07-committed.json')));
 assert.equal(expected.sha,JSON.parse(manifest).sha);
 const rect=expected.fields.find(f=>f.id==='view').box.map(Math.round);
 page.on('dialog',async d=>{
  const action=dialogs.length===0?'cancel':'save';
  dialogs.push({action,type:d.type(),message:d.message(),defaultValue:d.defaultValue()});
  if(action==='cancel')await d.dismiss();else await d.accept('Controle131');
 });
 page.on('download',d=>downloads.push(d));
 const wait=async phase=>page.waitForFunction(p=>window.command131.savePhase()===p||window.saveFailure131,phase,{timeout:7000});
 const frame=async stage=>{
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
  views[stage]=await page.evaluate(()=>Array.from(window.command131.saveView()));
  if(stage!=='added')assert.deepEqual(views[stage],rect);
  const name=route+'-'+mode+'-'+stage+'.png';
  frames[stage]=hash(await page.screenshot({path:join(folder,name)}));
 };
 const state=()=>page.evaluate(async()=>{
  const c=window.command131,bytes=c.documentBytes();
  const b=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
  return {sha256:Array.from(b,x=>x.toString(16).padStart(2,'0')).join(''),dirty:c.saveDirty(),
    title:c.saveTitle()??null,focus:c.saveFocused(),phase:c.savePhase(),error:window.saveFailure131??null};
 });
 if(mode!=='classic'){
  await wait('closed');
  await frame('added');
  await click(record('added').project);
  cycle=await require('./dock-check.cjs').exercise({page,mode,folder,route,click});
 }
 await wait('idle');
 await frame('before');
 assert.equal((await state()).sha256,committed);
 await click(record('before').save);
 await wait('cancelled');
 await frame('cancelled');
 const cancelled=await state();
 assert.deepEqual(cancelled,{sha256:committed,dirty:true,title:null,focus:true,phase:'cancelled',error:null});
 assert.equal(downloads.length,0);
 assert.deepEqual(await page.evaluate(async()=>await (await import('/src/projects/project-persistence.js')).listProjectRecoveries()),[]);
 if(process.argv.includes('--abort-save')){
  return require('./abort-check.cjs').checkAbort({page,run,click,folder,record,downloads,dialogs,state,frames,cancelled});
 }
 const [download]=await Promise.all([page.waitForEvent('download',{timeout:7000}),click(record('cancelled').save)]);
 await wait('recovered');
 await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
 const after=await state();
 assert.deepEqual(after,{sha256:saved,dirty:false,title:run.download.title,focus:false,phase:'recovered',error:null});
 assert.deepEqual(dialogs,run.dialogs);
 assert.equal(downloads.length,1);
 const stream=await download.createReadStream();
 const chunks=[];
 for await(const buf of stream)chunks.push(buf);
 const bytes=Buffer.concat(chunks);
 const {name:title,format,version}=JSON.parse(bytes);
 const actual={suggested:download.suggestedFilename(),bytes:bytes.length,hash:hash(bytes),title,format,version};
 assert.deepEqual(actual,run.download);
 if(onDownload)await onDownload(bytes);
 const proof=await page.evaluate(()=>window.saveProof131);
 assert.ok(proof?.recoverySaved&&proof.notified&&!proof.fileSaved);
 await page.close();
 const next=await context.newPage();
 await next.goto(origin);
 const reopened=await next.evaluate(async({slotId,savedAt})=>{
  const {listProjectRecoveries,readProjectRecovery}=await import('/src/projects/project-persistence.js');
  const list=await listProjectRecoveries(),latest=await readProjectRecovery();
  const rec=await readProjectRecovery(window,slotId);
  if(list.length!==1||rec.slotId!==slotId||rec.savedAt!==savedAt||list[0].savedAt!==savedAt||
    list[0].slotId!==slotId||list[0].name!==rec.name||latest.raw!==rec.raw||latest.slotId!==slotId||
    rec.projectHandle!==null||rec.sourceHandle!==null)throw Error('Unexpected recovery metadata');
  const data=new TextEncoder().encode(rec.raw);
  const before=new Uint8Array(await (await fetch('/project')).arrayBuffer());
  const {default:init,checkRecovery}=await import('/command_web.js');
  await init();
  const id=checkRecovery(before,data);
  const b=new Uint8Array(await crypto.subtle.digest('SHA-256',data));
  return {id,bytes:data.length,name:rec.name,hash:Array.from(b,x=>x.toString(16).padStart(2,'0')).join('')};
 },proof);
 assert.deepEqual(reopened,{id:1,bytes:actual.bytes,name:actual.suggested,hash:saved});
 await next.close();
 return {cycle,frames,views,dialogs,cancelled,after,download:actual,reopened};
}
module.exports={checkSave};
