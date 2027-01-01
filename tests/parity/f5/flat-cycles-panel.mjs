// @ts-check
// P27. The JS reference obtains the protected choice only via the real Apply
// button. No authority travels in the recorded parameters or the replay.
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {translateText,INTERFACE_LANGUAGES} from '../../../src/i18n/i18n.js';
import {flatDrillChoiceError} from '../../../src/cam/2d/drilling.js';
const {chromium}=createRequire(import.meta.url)('playwright-core');

async function reference(){
 const app=resolve('portable-output/Oficina-CAM.html');
 assert.equal(createHash('sha256').update(readFileSync(app)).digest('hex'),
  '39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49');
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900},locale:'pt-BR',
   offline:true,serviceWorkers:'block',acceptDownloads:false});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(9000);
  const click=id=>page.click('#'+id);
  const calculate=async()=>{
   await click('generate');
   await page.waitForFunction(()=>result?.paths?.length>0);
   return page.evaluate(()=>({paths:result.paths,limits:result.limits,origin:result.origin}));
  };
  await page.goto(pathToFileURL(app).href);
  await click('startup-continue');
  await page.click('#workbench-operations [data-cam-help="drill"]');
  await click('tab-strategy');
  await page.selectOption('#drillCycle','peck');
  await page.selectOption('#operation-library-select','default-flat-4-15');
  await click('operation-library-use');
  await click('tab-area');
  await page.fill('#drill-x','10');
  await page.fill('#drill-y','10');
  await click('add-drill-point');
  const {p,size}=await page.evaluate(()=>({p:readParameters(),size:model.size}));
  assert.equal(p.tool,'flat');
  assert.equal(p.libraryToolId,'default-flat-4-15');
  assert(!('flatDrillAuthorized' in p));
  const first=await calculate();
  await click('tab-strategy');
  await page.selectOption('#drillCycle','simple');
  const simple=await calculate();
  await click('tab-strategy');
  await page.selectOption('#drillCycle','peck');
  await page.fill('#drillPeck','3');
  await click('tab-heights');
  await page.fill('#drillRetract','2.5');
  await page.fill('#drill-safe','6');
  await click('tab-tool');
  await page.fill('#feed','220');
  const end=await page.evaluate(()=>readParameters());
  assert.deepEqual([end.feed,end.plunge,end.drillRetract,end.safe,end.drillPeck],[220,220,2.5,6,3]);
  const last=await calculate();
  assert.deepEqual([first,simple,last].map(r=>r.paths.length),[4,1,5]);
  assert.deepEqual(errors,[]);
  return {request:{model:{size,triangles:[]},p},first,simple,last};
 }finally{await browser.close()}
}

export async function scenarios(){
 const {request,first,simple,last}=await reference();
 const click=click=>({click});
 const field=(field,text)=>({field,text});
 const cycle=value=>[click('drillCycle'),click('drillCycle:'+value),field('drillCycle',value),{invalidated:true}];
 return INTERFACE_LANGUAGES.map(locale=>{
  const steps=[field('operation-library-select',request.p.libraryToolId),
   {disabled:'drillAngle'},{disabled:'plunge'},click('calculate'),
   {error:translateText(flatDrillChoiceError,locale)},{invalidated:true},
   click('operation-library-use'),click('calculate'),{result:first},...cycle('simple'),{disabled:'drillPeck'},
   click('calculate'),{result:simple},...cycle('peck'),field('drillPeck','4'),
   {key:'drillPeck',type:'3'},{key:'drillRetract',type:'2.5'},{key:'safe',type:'2'},
   click('calculate'),{error:translateText('O Z seguro deve alcançar a retração, acima da abertura do furo e do bloco.',locale)},
   {invalidated:true},{key:'safe',type:'6'},{key:'feed',type:'220'},click('calculate'),{result:last},click('save')];
  return {id:'flat-cycles-'+locale,request,number:1,locale,steps};
 });
}
