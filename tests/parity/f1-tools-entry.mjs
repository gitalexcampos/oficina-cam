// @ts-check
// F1 P18/P48. Original portable client, disposable offline browser, synthetic Fusion file.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {TOOL_LIBRARY_KEY} from '../../src/tools/tool-library.js';
import {PRESET_LIBRARY_KEY} from '../../src/tools/preset-library.js';
const {chromium}=createRequire(import.meta.url)('playwright-core');
export const fusionTool=(index=1,type='flat end mill',scale=1)=>({
 description:'Cutter '+index,guid:'a30e33b0-34d1-46be-943e-'+String(index).padStart(12,'0'),type,
 unit:scale===1?'millimeters':'inches',
 geometry:{DC:6.35/scale,HAND:true,NOF:3,LB:25.4/scale,LCF:12.7/scale,SFDM:6.35/scale},
 'post-process':{number:1},
 'start-values':{presets:[{name:'Softwood',v_f:635/scale,v_f_plunge:127/scale,n:12000,
  'use-stepover':true,'use-stepdown':true,stepdown:3.175/scale,stepover:1.5875/scale}]}
});
export async function reference(browser){
 const app=resolve('portable-output/Oficina-CAM.html');
 const hash=createHash('sha256').update(fs.readFileSync(app)).digest('hex');
 assert.equal(hash,'39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49');
 const context=await browser.newContext({viewport:{width:1440,height:900},locale:'pt-BR',deviceScaleFactor:1,offline:true});
 const page=await context.newPage();
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(6000);
 const by=s=>page.locator(s).first();
 const click=s=>by(s).click();
 const select=(s,v)=>by(s).selectOption(v);
 const field=async s=>Number(await by('#'+s).inputValue());
 const id='fusion-'+fusionTool().guid;
 const preset=id+'-p1';
 const state=async()=>({
  libraryToolId:await by('#libraryToolId').inputValue(),
  diameter:await field('diameter'),step:await field('step'),toolNumber:await field('tool-number'),
  feed:await field('feed'),rpm:await field('rpm'),plunge:await field('plunge'),flute:await field('flute'),
  flutes:await field('flutes'),reach:await field('reach'),shankDiameter:await field('shankDiameter')
 });
 const stored=async()=>page.evaluate(([tools,presets])=>[JSON.parse(localStorage.getItem(tools)),JSON.parse(localStorage.getItem(presets))],
  [TOOL_LIBRARY_KEY,PRESET_LIBRARY_KEY]);
 try{
  await page.goto(pathToFileURL(app).href);
  await click('#startup-continue');
  await click('#workbench-operations [data-cam-help="face"]');
  await click('#tab-tool');
  const initial=await state();
  await click('#tab-strategy');
  await click('#operation-library-open');
  const [chooser]=await Promise.all([page.waitForEvent('filechooser'),click('label.library-import')]);
  assert.equal(await chooser.element().getAttribute('id'),'library-import');
  const raw=JSON.stringify({version:26,data:[fusionTool(1,'flat end mill',25.4)]});
  await chooser.setFiles({name:'F1.json',mimeType:'application/json',buffer:Buffer.from(raw)});
  await select('#library-list',id);
  const report=await by('#library-message').textContent();
  await click('#tab-presetlibrary');
  await select('#preset-library-tool',id);
  await select('#preset-library-list',preset);
  await select('#preset-library-operation','face');
  await by('#preset-library-feed').fill('733');
  await click('#preset-library-save');
  const [tools,presets]=await stored();
  const tool=tools.tools.find(t=>t.id===id);
  const edited=presets.presets.find(p=>p.id===preset);
  assert.equal(edited.operations.face.feed,733);
  assert.equal(edited.operations.parallel.feed,635);
  await click('#tab-library');
  await select('#library-list',id);
  await click('#library-use');
  const copy=await state();
  await select('#material-preset-select',edited.material);
  const pending=await state();
  assert.deepEqual(pending,copy);
  await click('#material-preset-apply');
  const applied=await state();
  assert.equal(applied.feed,733);
  await click('#tab-tool');
  await by('#diameter').fill('7');
  await by('#diameter').press('Tab');
  const changed=await state();
  assert.equal(await by('#material-preset-apply').isDisabled(),true);
  await page.reload();
  await click('#startup-continue');
  const [after,again]=await stored();
  assert.deepEqual(after.tools.find(t=>t.id===id),tool);
  assert.deepEqual(again.presets.find(p=>p.id===preset),edited);
  assert.deepEqual(errors,[]);
  return {hash,raw,report,initial,tool,edited,copy,applied,changed};
 }finally{await context.close();}
}
if(process.argv[1]===resolve('tests/parity/f1-tools-entry.mjs')){
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
 try{console.log(await reference(browser));}finally{await browser.close();}
}
