// @ts-check
// Drive the returned editor through the measured legend and stock-origin controls.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');
const {dir} = require('./region-origin-surface-input.cjs');
const {editorBuffer} = require('./region-machine-exit-web.cjs');

module.exports = async ({page, mode, tablet, write, route, hash, settle}) => {
 assert.equal(tablet, mode !== 'classic');
 const [width, height] = {classic: [1440, 800], landscape: [1024, 694], portrait: [768, 950]}[mode];
 assert.deepEqual(page.viewportSize(), {width, height});
 const read = name => fs.readFileSync(join(dir, name));
 const readTape = stem => read(stem + '.actions').toString().trim()
  .split(/\r?\n/u).map(line => line.split(/\s+/u));
 const pointer = async (state, kind, args) => {
  assert.equal(kind, tablet ? 'tap' : 'click', state);
  assert.equal(args.length, 2, state);
  const [x, y] = args.map(Number);
  assert.ok(x >= 0 && x < width && y >= 0 && y < height, state);
  if (tablet) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
 };
 const paused = async () => page.evaluate(() => {
  const p = window.detailProbe;
  const row = p.playback_metrics();
  if (p.playing() || p.playback_refusal() || row[4] !== 1 || row[13] !== 1) {
   throw Error('expected a stable collision pause');
  }
 });
 const [state, kind, ...point] = readTape(mode + '-reopen')[1];
 assert.equal(state, 'lateral');
 await paused();
 const stock = await hash(288);
 await pointer(state, kind, point);
 await settle();
 await paused();
 assert.equal(await hash(288), stock, 'Lateral changed stock');

 const stem = mode + '-editor-legend';
 const output = stem + '.' + route;
 const actions = readTape(stem);
 const order = tablet ? ['closed', 'legend-open', 'passive-row', 'limits-off', 'paths-off', 'outside', 'escape',
  'legend-close', 'legend-reopen', 'paths-on', 'limits-on', 'open-zero', 'confirmed', 'confirmed-legend-close',
  'confirmed-legend-open'] : ['closed', 'passive-row', 'limits-off', 'limits-enter', 'limits-on', 'paths-off',
  'paths-enter', 'paths-on', 'open-zero', 'confirmed'];
 assert.deepEqual(actions.map(([state]) => state), order);
 const buffers = ['mesh', 'packed'].map(layer => [layer, read(output + '.' + layer)]);
 assert.ok(buffers.every(([, bytes]) => bytes.length > 0));
 const keys = tablet ? {escape: 'Escape'} :
  {'limits-enter': 'Enter', 'paths-enter': 'Enter', 'limits-on': 'Space', 'paths-on': 'Space'};
 const sample = () => page.evaluate(() => Array.from(window.detailProbe.editor_legend_metrics()));
 const rows = [];
 let confirmed = false;
 for (const [state, kind, ...args] of actions) {
  if (Object.hasOwn(keys, state)) {
   assert.deepEqual([kind, ...args], ['key', keys[state]], state);
   await page.keyboard.press(keys[state]);
  } else {
   await pointer(state, kind, args);
  }
  await settle();
  confirmed ||= state === 'confirmed';
  for (const [layer, before] of buffers) {
   const after = await editorBuffer(page, layer === 'mesh');
   const expected = confirmed && layer === 'packed' ? Buffer.alloc(0) : before;
   assert.ok(after.equals(expected), state + ' editor ' + layer + ' bytes');
   if (state === order.at(-1)) write(output + '.after-' + layer, after);
  }
  const row = await sample();
  assert.ok(row.length && row.every(Number.isFinite), state);
  rows.push(state + '|' + row.join(' '));
  write(stem + '-' + state + '.' + route + '.png', await page.screenshot());
  assert.deepEqual(await sample(), row, state + ' unchanged after capture');
 }
 write(output + '.txt', rows.join('\n') + '\n');
};
