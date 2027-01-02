// @ts-check
// Same public Editor sequence as the archived observation, without the P24 or P31 proposals.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {generate} from '../../src/cam/engine.js';

const root='artifacts/131/';
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const raw=readFileSync(root+'p31-reference-9c409485/reference.json');
assert.equal(sha(raw),'36ed5bd71a47154824a27d4f35ec95f149e6b5ab8f3689e313cfd691001099e7');
const sources=JSON.parse(raw.toString('utf8'));
assert.equal(sources.length,12);

execFileSync('git',['diff','--quiet','fe9df17bdc9875d3366f924650b79fb10d4da0c5','--','src']);

const dir=root+'f5-recheck-74df0df9/';
const requests=sources.map(row=>row.input.request);
const exe=dir+'state-target/debug/examples/f5-preview-observe.exe';
const input=JSON.stringify(requests);
const rawRows=execFileSync(exe,{input,encoding:'utf8',maxBuffer:4e6});
const native=rawRows.trim().split(/\r?\n/).map(s=>JSON.parse(s));
assert.equal(native.length,12);
for(const [i,record] of native.entries()){
 const {model,p}=requests[i];
 const control=generate(structuredClone(model),{...p,pathControl:'continuous'});
 assert.deepEqual(record.paths,control.paths,sources[i].id);
 assert.equal(record.retained,false);
 assert.equal(record.savedPrevious,false);
 assert.equal(record.recalculationError,'UNSUPPORTED_OPERATION');
 assert.equal(record.canSaveAfterCalculation,false);
}
console.log(JSON.stringify({windows:native.length,retained:0,adaptiveAccepted:0,sha256:sha(readFileSync(exe))}));

async function edge(){
 const {chromium}=createRequire(import.meta.url)('playwright-core');
 const origin='http://127.0.0.1:18456';
 const js=readFileSync(dir+'state-web-2/f5_preview_web.js');
 const wasm=readFileSync(dir+'state-web-2/f5_preview_web_bg.wasm');
 const assets=new Map([
  ['/',{contentType:'text/html',body:'<!doctype html>'}],
  ['/f5_preview_web.js',{contentType:'text/javascript',body:js}],
  ['/f5_preview_web_bg.wasm',{contentType:'application/wasm',body:wasm}]
 ]);
 assert(process.env.CAM_BROWSER);
 const browser=await chromium.launch({headless:true,executablePath:process.env.CAM_BROWSER});
 try{
  const page=await browser.newPage({serviceWorkers:'block'});
  await page.route('**/*',route=>{
   const url=new URL(route.request().url());
   const response=assets.get(url.pathname);
   if(url.origin!==origin||!response)return route.abort();
   return route.fulfill(response);
  });
  await page.goto(origin);
  const web=await page.evaluate(async rows=>{
   const mod=await import('/f5_preview_web.js');
   await mod.default();
   return rows.map(row=>JSON.parse(mod.observe(JSON.stringify(row))));
  },requests);
  assert.deepEqual(web,native);
  console.log(JSON.stringify({edge:browser.version(),identical:web.length,retained:0,adaptiveAccepted:0,js:sha(js),wasm:sha(wasm)}));
 }finally{
  await browser.close();
 }
}
if(process.argv.includes('--edge'))await edge();
