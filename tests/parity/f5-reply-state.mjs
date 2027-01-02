// @ts-check
// Replay a valid fixed-grid reply against a fresh adaptive job. No physical output.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {generate} from '../../src/cam/engine.js';

execFileSync('git',['diff','--quiet','fe9df17bdc9875d3366f924650b79fb10d4da0c5','--','src']);
const stage=process.argv[2]??'after';
assert(['before','after'].includes(stage));
const root='artifacts/131/';
const dir=root+'f5-recheck-74df0df9/reply-1be555f5/'+stage+'/';
const hash=buffer=>createHash('sha256').update(buffer).digest('hex');
const raw=readFileSync(root+'p31-reference-9c409485/reference.json');
assert.equal(hash(raw),'36ed5bd71a47154824a27d4f35ec95f149e6b5ab8f3689e313cfd691001099e7');
const requests=JSON.parse(raw.toString('utf8')).map(row=>row.input.request);
assert.equal(requests.length,12);
const control=structuredClone(requests[0]);
control.p.operation='parallel';
requests.push(control);

const {chromium}=createRequire(import.meta.url)('playwright-core');
const origin='http://127.0.0.1:18457';
const js=readFileSync(dir+'f5_reply_web.js');
const wasm=readFileSync(dir+'f5_reply_web_bg.wasm');
const assets=new Map([
 ['/',{contentType:'text/html',body:'<!doctype html>'}],
 ['/f5_reply_web.js',{contentType:'text/javascript',body:js}],
 ['/f5_reply_web_bg.wasm',{contentType:'application/wasm',body:wasm}]
]);
assert(process.env.CAM_BROWSER);
const browser=await chromium.launch({headless:true,executablePath:process.env.CAM_BROWSER});
try{
 const page=await browser.newPage({serviceWorkers:'block'});
 page.on('pageerror',err=>console.error(err.message));
 await page.route('**/*',route=>{
  const url=new URL(route.request().url());
  const response=assets.get(url.pathname);
  if(url.origin!==origin||!response)return route.abort();
  return route.fulfill(response);
 });
 await page.goto(origin);
 const observations=await page.evaluate(async rows=>{
  const mod=await import('/f5_reply_web.js');
  await mod.default();
  return rows.map(row=>JSON.parse(mod.check_reply(JSON.stringify(row))));
 },requests);
 assert.equal(observations.length,13);
 const expected=stage==='before'?{error:null,preview:true,saved:6}:{error:'INVALID_PATH',preview:false,saved:null};
 let wrong=0;
 let truncated=0;
 for(const [i,observation] of observations.entries()){
  const {model,p}=requests[i];
  const reference=generate(structuredClone(model),{...p,pathControl:'continuous'});
  assert.deepEqual(observation.fixed,reference.paths,'fixed '+i);
  if(p.operation==='parallel')continue;
  const {complete,partial}=observation;
  assert.deepEqual(complete,expected,'whole reply '+i);
  assert.deepEqual(partial,expected,'short reply '+i);
  wrong+=Number(complete.saved===6);
  truncated+=Number(partial.saved===6);
 }
 console.log(JSON.stringify({stage,edge:browser.version(),fixed:12,parallel:1,adaptiveErrors:12,
  staleDuringNew:12,workerErrors:12,wrong,truncated,js:hash(js),wasm:hash(wasm)}));
}finally{
 await browser.close();
}
