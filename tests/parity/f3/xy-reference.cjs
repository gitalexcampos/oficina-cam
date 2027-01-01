// @ts-check
// P49 and V-XY. Run from the checkout root with OFICINA_BROWSER or CAM_BROWSER.
// The saved model, paths and DOM readings are comparison data only. No UI binary imports them.
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join, resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const {createHash} = require('node:crypto');
const {execFileSync} = require('node:child_process');
const {chromium} = require('playwright-core');
const sha = 'fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const sha256 = data => createHash('sha256').update(data).digest('hex');
const html = resolve('portable-output/Oficina-CAM.html');
const expected = new Map([
 [768,  '80a6575b949ac43888bb069ed59ba5f3f52f1a685a60c140de1de0ddeb022f4e'],
 [1024, 'c0c5c28381dc8a7ad1ebb4ca64534ec492472cf818de2fcd8c6bde913ebc8eba'],
 [1440, '39a517dfbc13e0994002cc18eea3763dec3744e3439b83d26982ac64344acc61']
]);

// Observe the original live controls. The only mutations are operator events.
function observe(){
 const nodes = ['view', 'tab-area', 'z-pick-region', 'pick-cavity', 'zPrecleared', 'zSlopeMin', 'generate'];
 const fields = Object.fromEntries(nodes.map(id => {
  const {x,y,width:w,height:h} = $(id).getBoundingClientRect();
  return [id,[x,y,w,h]];
 }));
 const p = readParameters();
 return {
  fields,
  project:[0,1,18,54].map(v => faceProjection([v,v,0])),
  dock:document.body.dataset.dock,
  focused:document.activeElement.id,
  hint:$('z-contour-selection').textContent,
  needs:$('operation-needs').textContent,
  warning:$('status').textContent,
  pick:zRegionPicking,
  first:zRegionFirst,
  pending:draftPending,
  zRegion:p.zRegion,
  pre:p.zPrecleared,
  mode:p.areaMode
 };
}

async function measure(browser, out, width, height, tablet){
 const page = await browser.newPage({viewport:{width,height},locale:'pt-BR',offline:true,hasTouch:tablet});
 const errors = [];
 page.on('pageerror', e => errors.push(e.message));
 try {
  page.setDefaultTimeout(12500);
  await page.goto(pathToFileURL(html).href);
  const tap = async selector => {
   const node = page.locator(selector).first();
   if (tablet) await node.tap();
   else await node.click();
  };
  const stages = {};
  const read = async name => {
   await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done(true)))));
   stages[name] = await page.evaluate(observe);
  };
  await tap('#startup-continue');
  await page.waitForTimeout(280);
  if (tablet) await tap('button:visible:has-text("+ Operações")');
  await tap(tablet ? 'button:visible:has-text("Contorno 3D em Z")' : '[data-cam-help="zContour"]');
  await read('entry');
  await tap('#tab-area');
  await read('area');
  await tap('#z-pick-region');
  if (tablet) await page.waitForFunction(() => document.body.dataset.dock === '');
  await read('pick');
  for (const index of [2,3]) {
   const [x,y] = stages.pick.project[index].map(Math.round);
   if (index === 3 && width === 768) {
    const [vx,vy] = stages.pick.fields.view;
    const [bx,by,w,h] = stages.area.fields['pick-cavity'];
    assert.ok(vx + x >= bx && vx + x < bx + w && vy + y >= by && vy + y < by + h);
   }
   const view = page.locator('#view');
   if (tablet) await view.tap({position:{x,y}});
   else await view.click({position:{x,y}});
   await read(index === 2 ? 'first' : 'second');
  }
  assert.ok(stages.first.pick && stages.first.first);
  assert.equal(stages.second.pick, false);
  if (tablet) assert.equal(stages.second.dock,'edit');
  assert.equal(stages.second.focused,'view');
  assert.equal(stages.second.mode,'stock');
  assert.equal(await page.evaluate(() => pickingArea),false);
  for (const [i,pair] of stages.second.zRegion.entries()) {
   for (const value of pair) assert.ok(Math.abs(value - [18,54][i]) < 0.15);
  }
  await page.locator('#zSlopeMin').fill('20');
  await page.locator('#zSlopeMin').blur();
  await read('slope');
  assert.equal(stages.slope.pre,false);
  await tap('#zPrecleared');
  await read('checked');
  assert.equal(stages.checked.pre,true);
  await tap('#generate');
  await page.waitForFunction(() => !!result);
  await read('generated');
  const capture = await page.evaluate(() => ({
   paths:result.paths, p:result.p, z:result.zContour, limits:result.limits, size:model.size, t:model.triangles.length
  }));
  assert.deepEqual(errors,[]);
  const prefix = join(out,String(width));
  const json = JSON.stringify({stages,result:capture});
  fs.writeFileSync(prefix + '.json',json,{flag:'wx'});
  const values = capture.paths.flatMap(path => [path.length,...path.flat()]);
  assert.ok(values.every(Number.isFinite));
  const bytes = Buffer.alloc(8 * values.length);
  values.forEach((value,i) => bytes.writeDoubleLE(value,8*i));
  assert.equal(sha256(bytes),expected.get(width));
  fs.writeFileSync(prefix + '.paths.f64le',bytes,{flag:'wx'});
  console.log({width,height,stages:Object.keys(stages).length,report:sha256(json),paths:sha256(bytes)});
 } finally {
  await page.close();
 }
}

async function main(){
 const executablePath = process.env.OFICINA_BROWSER || process.env.CAM_BROWSER;
 assert.ok(executablePath,'Set OFICINA_BROWSER or CAM_BROWSER');
 const files = ['src','scripts/build','package.json','package-lock.json','tests/browser/operation-ui-benchmark-geometry.cjs'];
 execFileSync('git',['diff','--exit-code',sha,'--',...files]);
 assert.equal(sha256(fs.readFileSync(html)), '39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49');
 const out = fs.mkdtempSync(join('artifacts','131','f3-xy-'));
 console.log(out);
 const browser = await chromium.launch({executablePath,headless:true});
 try {
  await measure(browser,out,768,1024,true);
  await measure(browser,out,1024,768,true);
  await measure(browser,out,1440,900,false);
 } finally {
  await browser.close();
 }
}

main().catch(error => {
 console.error(error);
 process.exitCode = 1;
});
