// @ts-check
// Stay on the same WASM canvas after closing the player. All commands enter through the editor.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');
const {dir} = require('./region-origin-surface-input.cjs');
const exit = require('./region-machine-exit-web.cjs');

module.exports = async context => {
 const {page, mode, tablet, route, write, settle} = context;
 await exit(context, 'close-button');
 const {width, height} = page.viewportSize();
 const read = name => fs.readFileSync(join(dir, name));
 const stem = mode + '-editor-zero';
 const before = mode + '-exit-close-button.' + route;
 const actions = read(stem + '.actions').toString().trim().split(/\r?\n/u).map(line => line.split(/\s+/u));
 const order = ['open-toggle', 'cancel-toggle', 'open-escape', 'cancel-escape',
  ...(tablet ? ['open-footer', 'cancel-footer'] : []), 'open-choose', 'applied'];
 assert.deepEqual(actions.map(([state]) => state), order);
 const sample = () => page.evaluate(() => Array.from(window.detailProbe.editor_zero_metrics()));
 const rows = [];
 for (const [state, kind, ...args] of actions) {
  if (state === 'cancel-escape') {
   assert.deepEqual([kind, ...args], ['key', 'Escape']);
   await page.keyboard.press('Escape');
  } else {
   assert.equal(kind, tablet ? 'tap' : 'click', state);
   assert.equal(args.length, 2);
   const [x, y] = args.map(Number);
   assert.ok(x >= 0 && x < width && y >= 0 && y < height, state);
   if (tablet) await page.touchscreen.tap(x, y);
   else await page.mouse.click(x, y);
  }
  await settle();
  const row = await sample();
  assert.ok(row.length && row.every(Number.isFinite), state);
  rows.push(state + '|' + row.join(' '));
  console.log(stem, route, state, row.length, 'fields');
  write(stem + '-' + state + '.' + route + '.png', await page.screenshot());
  assert.deepEqual(await sample(), row, state + ' unchanged after capture');
  if (state.startsWith('open-')) continue;
  for (const layer of ['mesh', 'packed']) {
   const after = await exit.editorBuffer(page, layer === 'mesh');
   const expected = state === 'applied' && layer === 'packed' ? Buffer.alloc(0) : read(before + '.' + layer);
   assert.ok(after.equals(expected), state + ' editor ' + layer + ' bytes');
   if (state === 'applied') write(stem + '.' + route + '.after-' + layer, after);
  }
 }
 write(stem + '.' + route + '.txt', rows.join('\n') + '\n');
};
