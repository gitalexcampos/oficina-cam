// @ts-check
// Record the public picker on the frozen portable app. Replay the same
// selections, links and visible text on the shared Rust canvas via panels.mjs.
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {INTERFACE_LANGUAGES} from '../../../src/i18n/i18n.js';
const {chromium}=createRequire(import.meta.url)('playwright-core');

const select='operation-library-select',apply='operation-library-use';
const app=resolve('portable-output/Oficina-CAM.html');
const hash=createHash('sha256').update(readFileSync(app)).digest('hex');
assert.equal(hash,'39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49');

async function record(browser,locale,op){
 const context=await browser.newContext({viewport:{width:1440,height:900},locale:locale==='pt'?'pt-BR':locale,
  deviceScaleFactor:1,offline:true,serviceWorkers:'block',acceptDownloads:false});
 try{
  const page=await context.newPage();
  page.setDefaultTimeout(8000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(app).href);
  await page.click('#startup-continue');
  await page.click('#workbench-operations [data-cam-help="'+op+'"]');
  await page.click('#tab-strategy');
  await page.waitForSelector('#'+select);
  const p=await page.evaluate(()=>readParameters());
  assert.equal(p.operation,op);
  const number=Number(await page.locator('#tool-number').inputValue());
  assert(Number.isInteger(number)&&number>0);
  const steps=[];
  const field=(field,text)=>steps.push({field,text});
  const options=await page.locator('#'+select+' option').evaluateAll(list=>list.slice(1).map(o=>[o.value,o.textContent]));
  assert(options.length>2);
  for(const [id,value] of options)field('operation-library-option:'+id,value);
  const inspect=async()=>{
   for(const key of [select,'libraryToolId','tool','feed','rpm']){
    field(key,await page.locator('#'+key).inputValue());
   }
   for(const key of ['operation-plunge-note','operation-library-message']){
    field(key,await page.locator('#'+key).evaluate(el=>el.hidden?'':el.textContent));
   }
  };
  field('tool-number',String(number));
  await inspect();
  for(const id of (op==='face'?['default-ball-4-12','default-bull-6-r05']:['default-flat-4-15','default-wood-drill-5-52'])){
   await page.selectOption('#'+select,id);
   steps.push({click:select},{click:select+':'+id});
   await inspect();
   await page.click('#'+apply);
   steps.push({click:apply});
   await inspect();
   field('tool-number',await page.locator('#tool-number').inputValue());
  }
  assert.deepEqual(errors,[]);
  return {id:'entry-'+op+'-'+locale,locale,number,request:{model:{size:[50,40,12],triangles:[]},p},steps};
 }finally{await context.close()}
}

export async function scenarios(){
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
 try{
  const rows=[];
  for(const [i,locale] of INTERFACE_LANGUAGES.entries()){
   rows.push(await record(browser,locale,i%2?'drill':'face'));
  }
  return rows;
 }finally{await browser.close()}
}
