// @ts-check
// Repeat the eager read against the actual frozen loader, including inactive jobs.
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {runs} from './settings.mjs';
import {exportBinarySTL} from '../../../src/importers/stl-export.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const root=resolve(process.env.OFICINA_REGION_FIELDS);
const read=file=>readFileSync(join(root,file));
const sha=data=>createHash('sha256').update(data).digest('hex');
const ref='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
execFileSync('git',['diff','--exit-code',ref,'--','src','tests/auto']);
const native=JSON.parse(read('native.json'));
const cases=readdirSync(join(root,'corpus')).sort().map(name=>({name,...JSON.parse(read(join('corpus',name)))}));
assert.equal(cases.length,native.length);
const versions=new Set();
let accepted=0,normalized=0,deferred=0;
const digest=createHash('sha256');
for(const [i,{raw,name,ok,external}] of cases.entries()){
 assert.equal(native[i].name,name);
 assert.ok(name.endsWith(sha(raw)+'.json'));
 let parsed;
 try{parsed=parseProject(raw,{externalTransfer:external});}catch{}
 assert.equal(native[i].issue===null,!!parsed,name);
 if(ok!==!!parsed){
  assert.ok(ok&&parseProject(raw,{lazyConfigurations:true}));
  deferred++;
 }
 if(!parsed)continue;
 accepted++;
 versions.add(JSON.parse(raw.replace(/^\uFEFF/,'')).version);
 const changed=native[i].changed;
 if(changed){
  assert.deepEqual(JSON.parse(changed),JSON.parse(serializeProject(parsed)),name);
  normalized++;
 }
 digest.update(name).update(sha(changed??raw));
}
const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
assert.deepEqual([...versions].sort((a,b)=>a-b),Array.from({length:54},(_,i)=>i+1));
const host='http://127.0.0.1:18453';
try{
 const page=await browser.newPage({offline:true,serviceWorkers:'block'});
 await page.route('**/*',route=>{
  const url=new URL(route.request().url());
  if(url.origin!==host)return route.abort();
  const file=url.pathname.slice(1);
  if(!file)return route.fulfill({contentType:'text/html',body:'<!doctype html>'});
  if(!['documents_web.js','documents_web_bg.wasm'].includes(file))return route.abort();
  return route.fulfill({contentType:file.endsWith('js')?'text/javascript':'application/wasm',body:read(file)});
 });
 await page.goto(host);
 const attach=()=>page.evaluate(async()=>{
  window.codec=await import('/documents_web.js');
  await window.codec.default();
  window.settingsGet=key=>localStorage.getItem(key);
  window.settingsWrite=(key,value)=>{
   if(window.failAt&&++window.writes>=window.failAt)throw new DOMException('offline','QuotaExceededError');
   if(value==null)localStorage.removeItem(key);
   else localStorage.setItem(key,value);
  };
 });
 await attach();
 const backup=runs[1];
 const transaction=await page.evaluate(({raw,before})=>{
  localStorage.setItem('project-recovery','unchanged');
  for(const [k,v] of JSON.parse(before))if(v!==null)localStorage.setItem(k,v);
  const initial=window.codec.settings_snapshot();
  const errors=[];
  window.writes=0;
  window.failAt=4;
  for(const expected of ['stale',initial]){
   try{window.codec.settings_import(raw,expected);}
   catch(e){errors.push(String(e));}
  }
  return {initial,errors,pending:!!localStorage.getItem('oficina-cam.settings-import-rollback.v1')};
 },backup);
 assert.deepEqual(transaction,{initial:backup.before,errors:['Changed','RecoveryPending'],pending:true});
 await page.reload();
 await attach();
 assert.equal(await page.evaluate(()=>window.codec.settings_snapshot()),backup.before);
 assert.equal(await page.evaluate(({raw,before})=>window.codec.settings_import(raw,before),backup),backup.after);
 assert.equal(await page.evaluate(()=>localStorage.getItem('project-recovery')),'unchanged');
 const web=[];
 for(let i=0;i<cases.length;i+=36){
  const input=JSON.stringify(cases.slice(i,i+36).map(({name,raw,external})=>({name,raw,external})));
  const result=await page.evaluate(data=>window.codec.compare_files(data),input);
  web.push(...JSON.parse(result));
 }
 assert.deepEqual(web,native);
 const outputs=new Set(), stl=createHash('sha256');
 for(const [i,{raw}] of cases.entries()){
  if(native[i].issue)continue;
  const model=JSON.parse(raw.replace(/^\uFEFF/,'')).model;
  if(model?.encoding!=='triangles-f64le-base64'||outputs.has(sha(model.data)))continue;
  outputs.add(sha(model.data));
  const expected=Buffer.from(exportBinarySTL(parseProject(raw).originalModel));
  const actual=Buffer.from(await page.evaluate(s=>Array.from(window.codec.embedded_stl(new TextEncoder().encode(s))),raw));
  assert.ok(expected.equals(actual),cases[i].name);
  stl.update(actual);
 }
 assert.ok(outputs.size>0);
 const doc=cases.find(c=>c.ok&&JSON.parse(c.raw.replace(/^\uFEFF/,'')).version===54&&
   JSON.parse(c.raw).drafts?.length===2);
 assert.ok(doc);
 const resumed=await page.evaluate(raw=>new TextDecoder().decode(window.codec.resume_file(new TextEncoder().encode(raw),0)),doc.raw);
 const before=parseProject(doc.raw);
 const after=parseProject(resumed);
 assert.deepEqual(after.draft,before.drafts[0]);
 assert.deepEqual(after.operations,before.operations);
 assert.deepEqual(after.drafts,before.drafts.slice(1));
 writeFileSync(join(root,'v54.ofcam'),doc.raw);
 writeFileSync(join(root,'resumed.ofcam'),resumed);
 const pair=cases.find(c=>{
  if(!c.ok||!c.external)return false;
  const data=JSON.parse(c.raw.replace(/^\uFEFF/,''));
  return data.version===34 && data.configurations.length===2 && data.configurations[0].id===data.activeConfigurationId &&
   data.configurations.every(r=>r.state.version===2);
 });
 assert.ok(pair);
 writeFileSync(join(root,'pair.ofcam'),pair.raw);
 const report={ref,browser:browser.version(),cases:cases.length,accepted,rejected:cases.length-accepted,normalized,deferred,
  versions:[...versions].sort((a,b)=>a-b),native:sha(read('native.json')),web:sha(JSON.stringify(web)),
  files:digest.digest('hex'),draft:sha(doc.raw),resumed:sha(resumed),pair:sha(pair.raw),wasm:sha(read('documents_web_bg.wasm')),
  stl:{meshes:outputs.size,bytes:stl.digest('hex')},
  settings:{errors:transaction.errors,backup:sha(backup.raw),before:sha(backup.before),after:sha(backup.after)}};
 writeFileSync(join(root,'documents.json'),JSON.stringify(report,null,2));
 console.log(report);
}finally{await browser.close();}
