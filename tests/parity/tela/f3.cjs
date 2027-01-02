// @ts-check
// Runs the F3 web script on the landscape tablet of the new screen, which folds
// the tree after each commit and keeps the settings inside the more panel, as the
// old page does. Only the way to reach a control is added. Every assertion is the
// one of tests/parity/f3, which this file does not change.
// Usage: OFICINA_REGION_FIELDS=<web build> node tests/parity/tela/f3.cjs [modes]
'use strict';
const assert = require('node:assert/strict');
const Module = require('node:module');
const path = require('node:path');

const script = path.join(__dirname, '../f3/web.cjs');
const area = path.join(__dirname, '../f3/area.cjs');
const reveal = ` const reveal=async id=>{
  if(mode!=='landscape')return;
  const tree=/^((select|row|more|up|down|edit|remove)\\d+|recalc|open|save)$/.test(id);
  const tap=async key=>{
   const [x,y]=await target(key);
   events.push(key);
   await pointer(x,y);
   await settle(page);
  };
  if(id==='settings' && !(await target(id)).length)await tap('more');
  if(!tree)return;
  if((await target('project')).length)await tap('project');
  for(let i=0;i<12 && !(await target(id)).length;i++){
   await page.mouse.move(160,height*0.6);
   await page.mouse.wheel(0,200);
   await settle(page);
  }
  // The wheel scrolls smoothly, wait for the row to stop.
  await page.waitForTimeout(400);
  await settle(page);
 };
 const click=async id=>{
  await settle(page);
  await reveal(id);
`;
// A press on the workbench selector closes the operations panel, as in the old
// page, so the script has to open it again to look inside.
const reopen = `await click(id);\n  if(mode==='landscape' && id==='xyz')await click('operations');`;
const changes = [
 [script, ` const click=async id=>{\n  await settle(page);\n`, reveal],
 [script, `assert.equal((await target(key))[4],0,key);`, `{await reveal(key);assert.equal((await target(key))[4],0,key);}`],
 [area, `await click(id);`, reopen],
];

const compile = Module.prototype._compile;
Module.prototype._compile = function (source, file, ...rest) {
 const own = changes.filter(([target]) => target === path.resolve(file));
 if (own.length) {
  source = source.replace(/\r\n/g, '\n');
  for (const [, from, to] of own) {
   assert.equal(source.split(from).length, 2, 'F3 changed: ' + from);
   source = source.replace(from, () => to);
  }
 }
 return compile.call(this, source, file, ...rest);
};
require(script);
