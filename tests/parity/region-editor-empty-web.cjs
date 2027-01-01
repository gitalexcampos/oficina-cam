// @ts-check
// Reopen the inspector without a result. Never query or recreate a retired player.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');
const {dir} = require('./region-origin-surface-input.cjs');
const {editorBuffer} = require('./region-machine-exit-web.cjs');

module.exports = async ({page, mode, tablet, write, route, hash, settle}) => {
 assert.equal(tablet, mode !== 'classic');
 const [width, height] = {classic: [1440, 829], landscape: [1024, 724], portrait: [768, 980]}[mode];
 assert.deepEqual(page.viewportSize(), {width, height});
 const input = process.env.OFICINA_LIVE_PICKER === 'editor-empty-input';
 const stem = mode + (input ? '-editor-empty-input' : '-editor-empty');
 const output = stem + '.' + route;
 const read = name => fs.readFileSync(join(dir, name));
 const readTape = name => read(name + '.actions').toString().trim()
  .split(/\r?\n/u).map(line => line.split(/\s+/u));
 const counts = read(stem + '.paths-counts').toString('utf8').trim().split(/\s+/u);
 assert.equal(counts.length, 2);
 assert.ok(counts.every(value => /^[0-9]+$/u.test(value) && Number(value) <= 0xffffffff));
 await page.evaluate(([passes, vertices]) => window.detailProbe.enable_status(passes, vertices), counts.map(Number));
 await settle();

 const pointer = async (state, kind, args) => {
  assert.equal(kind, tablet ? 'tap' : 'click', state);
  assert.equal(args.length, 2, state);
  const [x, y] = args.map(Number);
  assert.ok(x >= 0 && x < width && y >= 0 && y < height, state);
  if (tablet) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
 };
 const paused = () => page.evaluate(() => {
  const p = window.detailProbe;
  const row = p.playback_metrics();
  if (p.playing() || p.playback_refusal() || row[4] !== 1 || row[13] !== 1) {
   throw Error('expected a stable collision pause');
  }
 });
 const [side, sideKind, ...sidePoint] = readTape(mode + '-reopen')[1];
 assert.equal(side, 'lateral');
 await paused();
 const stock = await hash(288);
 await pointer(side, sideKind, sidePoint);
 await settle();
 await paused();
 assert.equal(await hash(288), stock, 'Lateral changed stock');

 const actions = readTape(stem);
 const order = ['closed', 'open-zero', 'confirmed', ...(tablet ? ['menu-open'] : []), 'empty'];
 const captureFrom = input ? order.length : 0;
 if (input) {
  order.push('no-play', 'no-reset', 'no-progress', 'reposition', 'speed-focus', 'speed-up', 'no-view', 'no-machine',
   'paths-on', 'material-focus', 'material-next', 'quality-focus', 'quality-next', 'no-inspect');
  if (tablet) order.push('folded', 'restored');
 }
 order.push('empty-close', ...(tablet ? ['menu-reopen'] : []), 'empty-reopen', 'empty-escape');
 assert.deepEqual(actions.map(([state]) => state), order);
 const buffers = ['mesh', 'packed'].map(layer => [layer, read(output + '.' + layer)]);
 assert.ok(buffers.every(([, bytes]) => bytes.length > 0));
 const sample = () => page.evaluate(input => {
  const p = window.detailProbe;
  return {values: Array.from(input ? p.editor_empty_input_metrics() : p.editor_empty_metrics()),
   labels: p.editor_empty_labels()};
 }, input);
 const keys = {
  'speed-focus': 'Shift+Tab',
  'material-focus': 'Tab',
  'quality-focus': 'Tab',
  'speed-up': 'ArrowDown',
  'material-next': 'ArrowDown',
  'quality-next': 'ArrowDown',
  'empty-escape': 'Escape'
 };
 const rows = [];
 let confirmed = false;
 for (const [index, [state, kind, ...args]] of actions.entries()) {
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
   if (state === 'empty-escape') write(output + '.after-' + layer, after);
  }
  if (index < captureFrom) {
   const owner = await page.evaluate(() => window.detailProbe.editor_empty_metrics()[3]);
   assert.equal(owner, 0, state + ' no simulation owner');
   continue;
  }
  const row = await sample();
  assert.equal(row.values.length, input ? 172 : 128, state);
  assert.ok(row.values.every(Number.isFinite), state);
  assert.equal(row.values[3], 0, state + ' no simulation owner');
  assert.equal(row.labels.split('\t').length, 5, state);
  assert.ok(!/[\n\r|]/u.test(row.labels), state);
  rows.push(state + '|' + row.values.join(' ') + '|' + row.labels);
  write(stem + '-' + state + '.' + route + '.png', await page.screenshot());
  assert.deepEqual(await sample(), row, state + ' unchanged after capture');
 }
 write(output + '.txt', rows.join('\n') + '\n');
};
