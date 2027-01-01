// @ts-check
// FRT-09 immediately after Add. Retain the original pending trace and run
// the completed operation via the normal command entry point, offline.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const root='artifacts/131/tree-pending/reference/';
const file=resolve('portable-output/Oficina-CAM.html');
const hash=b=>createHash('sha256').update(b).digest('hex');
function verified(name,digest){
 const bytes=readFileSync(root+name+'.json');
 assert.equal(hash(bytes),digest);
 return JSON.parse(bytes);
}

function pending(run){
 return ['scrolled','unchecked','rechecked'].map(stage=>{
  const {digest}=run.records.find(r=>r.stage===stage);
  const {nodes,state}=verified(run.variant+'-primary-'+stage,digest);
  const [e]=state.entries;
  assert.equal(e.selected,nodes.checkbox.checked);
  assert.equal(String(state.selectedOperationId===e.id),nodes.primary.pressed);
  assert.equal(state.exportProgramDisabled,state.simulateDisabled);
  return [e.id,e.diameter,e.selected,state.selectedOperationId,state.editingId,nodes.row.state,e.hasResult,!state.simulateDisabled];
 });
}
async function ready(browser,{width,height,touch,variant}){
 const ctx=await browser.newContext({viewport:{width,height},hasTouch:touch,locale:'pt-BR',offline:true,
  serviceWorkers:'block',deviceScaleFactor:1,acceptDownloads:false});
 try{
  const page=await ctx.newPage();
  const errors=[];
  page.setDefaultTimeout(10000);
  page.on('pageerror',e=>errors.push(e.name));
  await page.goto(pathToFileURL(file).href);
  const hit=s=>touch?page.locator(s).first().tap():page.locator(s).first().click();
  await hit('#startup-continue');
  await page.locator('#cam-boot').waitFor({state:'detached'});
  if(touch)await hit('.touch-ops .touch-trigger');
  await hit('#workbench-operations [data-cam-help="face"]');
  await hit('#tab-tool');
  await hit('#diameter');
  await page.keyboard.press('Control+a');
  await page.keyboard.type('6,5');
  await page.keyboard.press('Tab');
  await hit('#generate');
  await page.waitForFunction(()=>!!result||document.querySelector('#calculation-status').dataset.kind==='error');
  await hit('#save-operation');
  if(touch&&!await page.locator('.project-tree').isVisible())await hit('.touch-project');
  const control=page.locator('.operation-select');
  await control.scrollIntoViewIfNeeded();
  const values=[];
  const path=JSON.parse(readFileSync('artifacts/131/ref-'+variant+'/after-path.json','utf8'));
  for(let i=0;i<3;i++){
   if(i)await hit('.operation-select');
   const data=await page.evaluate(()=>{
    const op=entries[0];
    const q=s=>document.querySelector(s);
    const selected=q('.operation-select').checked;
    const pressed=q('.operation-node').getAttribute('aria-pressed');
    const enabled=!q('#simulate-program').disabled;
    return {selected,pressed,output:!q('#export-program').disabled,paths:op.result?.paths,
     row:[op.id,op.parameters.diameter,op.selected,selectedOperationId,editingId,q('.program-row').dataset.state,!!op.result,enabled]};
   });
   assert.deepEqual(data.paths,path);
   assert.equal(data.row[2],data.selected);
   assert.equal(data.pressed,String(data.row[3]===data.row[0]));
   assert.equal(data.output,data.row[7]);
   values.push(data.row);
  }
  assert.deepEqual(errors,[]);
  return values;
 }finally{
  await ctx.close();
 }
}

export async function afterAdd(){
 const f0=verified('report','f17697269089aa36e9c177396a1d0a7ede24b114bacb5ca5c463a159810a65dc');
 assert.equal(hash(readFileSync(file)),f0.bundle);
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER});
 const result=[];
 try{
  for(const run of f0.runs.filter(r=>r.scenario==='primary')){
   assert.ok(run.interactionPassed);
   const pendingRows=pending(run);
   const readyRows=await ready(browser,run);
   result.push({variant:run.variant,pendingRows,readyRows});
  }
  assert.equal(result.length,3);
  return result;
 }finally{
  await browser.close();
 }
}
