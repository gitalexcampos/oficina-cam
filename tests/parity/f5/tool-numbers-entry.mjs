// A read-only comparison. The operation editor alone cannot supply the saved T numbers.
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {photoBlock} from '../../../src/images/photo-vcarve.js';
import {serializeProject,parseProject} from '../../../src/projects/project.js';
import {TOOL_LIBRARY_KEY,readToolLibrary,serializeToolLibrary,defaultToolForOperation} from '../../../src/tools/tool-library.js';

const {chromium}=createRequire(import.meta.url)('playwright-core');
const app=resolve('portable-output/Oficina-CAM.html');
assert.equal(createHash('sha256').update(readFileSync(app)).digest('hex'),
 '39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49');
function program(){
 const model=photoBlock(50,40,12);
 const source={key:'stl-1',name:'T.stl',size:684,lastModified:42};
 const {p}=JSON.parse(readFileSync('artifacts/131/default-face/reference/classic-draft.json','utf8')).worker.request;
 const operations=[30,31,33,10,4].map((toolNumber,i)=>({id:i+1,name:'T-test-'+i,
  toolNumber,selected:i!==1,parameters:structuredClone(p)}));
 const raw=serializeProject({name:'T-test',modelName:source.name,originalModel:model,source,
  setup:{marginX:0,marginY:0,top:0,bottomMargin:0,originRef:'stock'},tools:[],operations,
  draft:{name:'Face',toolNumber:1,parameters:p}});
 assert.deepEqual(parseProject(raw).operations.map(e=>e.toolNumber),[30,31,33,10,4]);
 return raw;
}
async function load(browser,raw){
 const page=await browser.newPage({viewport:{width:1510,height:900},locale:'pt-BR',
  offline:true,serviceWorkers:'block',acceptDownloads:false});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(9000);
 await page.addInitScript(()=>{delete window.showOpenFilePicker});
 await page.goto(pathToFileURL(app).href);
 const [file]=await Promise.all([page.waitForEvent('filechooser'),page.click('#startup-open')]);
 await file.setFiles({name:'T-test.ofcam',mimeType:'application/json',buffer:Buffer.from(raw)});
 await page.waitForFunction(()=>entries.length===5);
 const saved=await page.evaluate(()=>entries.map(({id,name,toolNumber,selected,parameters})=>
  ({id,name,toolNumber,selected,parameters})));
 assert.deepEqual(saved.map(x=>x.toolNumber),[30,31,33,10,4]);
 assert.equal(saved[1].selected,false);
 return {page,errors,saved};
}

async function capture(browser){
 const {page,saved,errors}=await load(browser,program());
 const library=await page.evaluate(key=>localStorage.getItem(key),TOOL_LIBRARY_KEY);
 const tools=readToolLibrary({getItem:()=>library});
 assert.equal(tools.length,29);
 const cases=[];
 async function take(kind,next,want,retained=false){
  const draft=await page.evaluate(()=>({parameters:readParameters(),
   toolNumber:Number(document.getElementById('tool-number').value)}));
  if(kind==='seat-example')await page.click('#seat-example');
  else await page.selectOption('#'+kind,next);
  const {number,id,warning}=await page.evaluate(()=>({
   number:Number(document.getElementById('tool-number').value),
   id:document.getElementById('libraryToolId').value||null,
   warning:document.getElementById('tool-number-warning').textContent
  }));
  assert.equal(number,want,kind+' '+next);
  const others=saved.filter(e=>e.toolNumber===number).map(e=>e.id);
  if(!retained)assert.deepEqual(saved.filter(e=>warning.includes('“'+e.name+'”')).map(e=>e.id),others,warning);
  cases.push({label:kind+' '+next,input:{rows:saved,library,draft,kind,next},
   expected:{number,id,retained,others}});
 }
 await page.click('#workbench-operations [data-cam-help="drill"]');
 await page.click('#tab-strategy');
 await take('drillCycle','center',32);
 await take('drillCycle','countersink',32);
 await take('drillCycle','ream',32);
 await take('drillCycle','peck',4);
 await take('drillCycle','chipBreak',4,true);
 await take('drillCycle','dwell',4,true);
 await take('drillCycle','simple',4,true);
 await page.click('[aria-controls="ribbon-holes-menu"]');
 await page.click('#ribbon-holes-menu [data-cam-help="screwSeat"]');
 await page.click('#tab-strategy');
 await take('seatType','countersink',10);
 await take('seat-example','',32);
 await take('seatType','spotface',1);
 await take('seatType','counterbore',1,true);
 assert.deepEqual(errors,[]);
 await page.close();

 // Separate JS library decisions on the captured drafts. No second GUI session.
 function catalog(label,source,items,number){
  const input={...source.input,library:serializeToolLibrary(items)};
  const checked=readToolLibrary({getItem:()=>input.library});
  const tool=defaultToolForOperation(checked,input.draft.parameters.operation,input.next);
  assert.equal(tool.toolNumber,number,label);
  cases.push({label,input,expected:{number,id:tool.id??null,retained:false,
   others:saved.filter(e=>e.toolNumber===number).map(e=>e.id)}});
 }
 const drill=defaultToolForOperation([],'drill','center');
 const center=n=>({...drill,toolNumber:n,name:'Center '+n,id:'center-'+n});
 catalog('registration order',cases[0],[...tools,center(77),center(40)],77);
 const seat=cases.find(c=>c.input.kind==='seatType');
 const v=tools.find(t=>t.toolNumber===10);
 catalog('ordinary V fallback',seat,tools.filter(t=>t!==v),10);
 const bit=n=>({...v,flute:v.flute+1,toolNumber:n,name:'V '+n,id:'v-'+n});
 catalog('longest V and stable tie',seat,[...tools,bit(65),bit(50)],65);
 return cases;
}

async function wasm(browser,dir,inputs){
 const origin='http://127.0.0.1:18456';
 const panel=await browser.newPage({serviceWorkers:'block'});
 const files=new Map([['/',{body:'<!doctype html>',contentType:'text/html'}]]);
 for(const [name,contentType] of [['tool_numbers_web.js','text/javascript'],['tool_numbers_web_bg.wasm','application/wasm']]){
  files.set('/'+name,{contentType,body:readFileSync(resolve(dir,name))});
 }
 await panel.route('**/*',route=>{
  const u=new URL(route.request().url());
  if(u.origin!==origin||!files.has(u.pathname))return route.abort();
  return route.fulfill(files.get(u.pathname));
 });
 await panel.goto(origin);
 return panel.evaluate(async inputs=>{
  const m=await import('/tool_numbers_web.js');
  await m.default();
  return inputs.map(input=>JSON.parse(m.inspect(JSON.stringify(input))));
 },inputs);
}

const dir=resolve(process.env.OFICINA_NUMBERS);
const record=resolve(dir,'tool-numbers.json');
const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
try{
 const replay=process.argv.includes('--replay');
 const cases=replay?JSON.parse(readFileSync(record,'utf8')):await capture(browser);
 assert.equal(cases.length,14);
 if(!replay)writeFileSync(record,JSON.stringify(cases),{flag:'wx'});
 const inputs=cases.map(c=>c.input);
 const output=execFileSync(resolve(dir,'tool_numbers.exe'),[],{
  input:inputs.map(i=>JSON.stringify(i)+'\n').join(''),encoding:'utf8'
 });
 const native=output.trim().split(/\r?\n/).map(s=>JSON.parse(s));
 const compare=(results,platform)=>{
  assert.equal(results.length,cases.length);
  for(const [i,{label,expected}] of cases.entries()){
   assert.deepEqual(results[i],expected,platform+' '+label+' '+JSON.stringify(results[i]));
  }
  console.log(platform,results.length,'OK');
 };
 compare(native,'Windows');
 compare(await wasm(browser,dir,inputs),'Edge WASM');
 console.log('record',createHash('sha256').update(readFileSync(record)).digest('hex'));
}finally{await browser.close()}
