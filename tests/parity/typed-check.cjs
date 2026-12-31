// Same-value entry in the measured two-field XYZ inspector. The input and
// focus transitions come from typed-face. Verify equivalence before sharing
// the untouched preview/commit comparator. Keep its original tests intact.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {join,resolve}=require('node:path');
const {createHash}=require('node:crypto');
const {references}=require('./default-check.cjs');
const {compare}=require('./add-check.cjs');
const root=resolve('artifacts/131/typed-face/reference');
const manifest='b2681f88e2cc8da30a26dc6bc13f6d71d0534a47ed291c6d5086f0a41134369b';
const hash=data=>createHash('sha256').update(data).digest('hex');
function read(name,expected){
 const bytes=fs.readFileSync(join(root,name));
 assert.equal(hash(bytes),expected,name);
 return bytes;
}
function source(mode,kind){
 const original=references(mode);
 const report=JSON.parse(read('report.json',manifest));
 const run=report.runs.find(r=>r.mode===mode&&r.kind===kind);
 assert.ok(run.passed&&!run.blocked&&!run.errors.length);
 assert.equal(report.sha,original.tool.data.sha);
 assert.equal(report.bundle,original.tool.data.bundle);
 const records={};
 for(const s of run.stages){
  const bytes=read(s.name+'.ofcam',s.document);
  const image=read(s.name+'.png',s.png);
  const other=original[s.stage==='edited'?'tool':s.stage];
  if(other)assert.ok(bytes.equals(Buffer.from(other.data.document.raw)));
  records[s.stage]={...s,image,changes:[s.revision,+s.projectDirty,+!s.controls['save-operation'].disabled]};
 }
 const {edited,draft}=records;
 assert.equal(edited.focus,'flutes');
 assert.ok(edited.edits.some(([name,trusted,,v])=>name==='input'&&trusted&&v==='4'));
 assert.deepEqual(edited.controls.generate.box,original.generate);
 assert.deepEqual(draft.controls['save-operation'].box,original.add);
 const trace=JSON.parse(read(mode+'-'+kind+'-worker.json',run.worker));
 const comparable=({ticket,...arrays})=>arrays;
 assert.deepEqual(trace.calls[0].reply.result,original.draft.data.worker.reply.result);
 assert.deepEqual(comparable(trace.calls[0].reply.preview),comparable(original.draft.data.worker.reply.preview));
 assert.deepEqual(trace.calls[0].reply.estimate,original.draft.data.worker.reply.estimate);
 return records;
}
function prepare(mode,folder){
 for(const kind of ['same','return']){
  const records=source(mode,kind);
  for(const [stage,record] of Object.entries(records)){
   fs.writeFileSync(join(folder,[mode,kind,stage].join('-')+'.changes'),record.changes.join(','));
  }
 }
}
function hook({page,mode,kind,click,folder,route,wait}){
 const records=source(mode,kind);
 const samples=[];
 async function check(stage,actual){
  const r=records[stage];
  const state=await page.evaluate(()=>Array.from(window.command131.draftState()));
  assert.deepEqual(state,r.changes,mode+' '+kind+' '+stage+' got '+state+' expected '+r.changes);
  const image=actual||await page.screenshot({path:join(folder,[route,mode,kind,stage].join('-')+'.png')});
  const diff=compare(r.image,image,r.controls.diameter.box);
  samples.push({stage,state,reference:r.png,hash:hash(image),diff});
  if(!process.argv.includes('--measure'))assert.equal(diff.changed,0);
 }
 async function type(text,value,stage){
  await click(records.tool.controls.diameter.box);
  await wait('Some(0)|idle');
  await page.keyboard.press('Control+a');
  for(const c of text){
   await page.keyboard.type(c);
   await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  }
  await page.keyboard.press('Tab');
  await wait('|'+value+'|2|Some(1)|idle');
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  assert.equal(await page.evaluate(()=>window.command131.output().length),0);
  await check(stage);
 }
 async function edit(){
  if(kind==='return')await type('6,5','6.5','intermediate');
  await type('4','4','edited');
 }
 return {check,edit,samples,manifest,kind};
}
module.exports={prepare,hook,source};
