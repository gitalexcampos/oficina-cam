// WASM writes both variants independently, with the immutable pre-edit
// example as its only project input. Feed the actual bytes to the offline
// portable application's Open action after checking the complete documents.
'use strict';
const fs=require('node:fs');
const {join,resolve}=require('node:path');
const {createHash}=require('node:crypto');
const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const {open}=require('./view-copy.cjs');
const hash=b=>createHash('sha256').update(b).digest('hex');
const root=resolve('artifacts/131/view-copy');
const directory=process.argv[2];
assert.match(directory,/^wasm-[0-9]+$/);
const read=name=>fs.readFileSync(join(root,directory,name));
const manifest=fs.readFileSync(join(root,'reference.json'));
assert.equal(hash(manifest),'c720f8f3ca0d312fd39d14021b95c46cede2e929fb407bc8247b5f501e697e79');
const {sha,variants,refused}=JSON.parse(manifest);
const input=fs.readFileSync(resolve('artifacts/131/project-oracle/sample/classic-before.ofcam'));
assert.equal(hash(input),'8019e9e329b7cd9b9e2f812f5446b579f692a78296b86984c749b10a4e469c08');

async function wasm({js,wasm,before,refused}){
 const decode=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
 const encode=a=>{
  let raw='';
  for(let i=0;i<a.length;i+=8192)raw+=String.fromCharCode(...a.subarray(i,i+8192));
  return btoa(raw);
 };
 const url=URL.createObjectURL(new Blob([js],{type:'text/javascript'}));
 try{
  const {default:init,copy_with_view,opened_view}=await import(url);
  await init({module_or_path:decode(wasm)});
  const source=decode(before);
  const rows=[],negative=[];
  for(const pending of [false,true])for(const speed of [1,10,50,200])for(const limits of [false,true]){
   const data=copy_with_view(source,pending,speed,limits);
   const kind=pending?'pending':'ready';
   const name=kind+'-'+speed+'-'+Number(limits)+'.ofcam';
   const values=Array.from(opened_view(source,data));
   rows.push({name,speed,limits,values,bytes:encode(data)});
   if(speed!==10||limits)continue;
   const invalid=(field,edit)=>{
    const doc=JSON.parse(new TextDecoder().decode(data));
    edit(doc);
    try{opened_view(source,new TextEncoder().encode(JSON.stringify(doc)));negative.push([field,'accepted']);}
    catch(e){negative.push([field,String(e)]);}
   };
   for(const r of refused.filter(r=>r.kind===kind))invalid(r.field,d=>d.view[r.field]=r.value);
   invalid('showTool',d=>d.view.showTool=false);
   invalid('trajectory',d=>d.operations[0].trajectory=[]);
  }
  return {rows,negative,offline:!navigator.onLine};
 }finally{URL.revokeObjectURL(url)}
}

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
 try{
  const context=await browser.newContext({offline:true,serviceWorkers:'block',acceptDownloads:false});
  const js=read('project_web.js'),binary=read('project_web_bg.wasm');
  const page=await context.newPage();
  const result=await page.evaluate(wasm,{js:js.toString('utf8'),wasm:binary.toString('base64'),before:input.toString('base64'),refused});
  await context.close();
  assert.equal(result.offline,true);
  assert.equal(result.negative.length,26);
  for(const [field,reason] of result.negative)assert.equal(reason,field==='trajectory'?'UnexpectedTrajectory':'InconsistentCopy');
  const report={sha,browser:browser.version(),js:hash(js),wasm:hash(binary),manifest:hash(manifest),checked:[],negative:result.negative,opened:[]};
  assert.deepEqual(result.rows.map(x=>x.name),variants.map(x=>x.name));
  for(const v of result.rows){
   const expected=variants.find(x=>x.name===v.name);
   v.bytes=Buffer.from(v.bytes,'base64');
   assert.equal(hash(v.bytes),expected.hash);
   assert.ok(v.bytes.equals(fs.readFileSync(join(root,v.name))));
   assert.deepEqual(v.values,[expected.speed,Number(expected.limits)]);
   report.checked.push(expected);
  }
  for(const mode of ['classic','landscape','portrait']){
   for(const v of result.rows.filter(x=>x.name==='ready-10-0.ofcam'||x.name==='pending-200-1.ofcam')){
    await open(browser,mode,v);
    report.opened.push([mode,v.name]);
   }
  }
  const text=JSON.stringify(report,null,2)+'\n';
  fs.writeFileSync(join(root,directory,'comparison.json'),text,{flag:'wx'});
  console.log('WASM',report.checked.length,'rejected',report.negative.length,'app',report.opened.length,hash(text));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
