// @ts-check
// Replay the ribbon and timeline inputs on the same WASM canvas.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');
const {dir} = require('./region-origin-surface-input.cjs');

const progressFocus = 68;
const time = 71;
const paused = 79;
const acknowledged = 80;

module.exports = async ({page, mode, tablet, write, route, hash, settle}) => {
 assert.equal(tablet, mode !== 'classic');
 const [width, height] = {classic: [1440, 800], landscape: [1024, 694], portrait: [768, 950]}[mode];
 assert.deepEqual(page.viewportSize(), {width, height});
 const stem = mode + '-reopen';
 const read = name => fs.readFileSync(join(dir, name));
 const actions = read(stem + '.actions').toString().trim().split(/\r?\n/u).map(line => line.split(/\s+/u));
 const order = ['stop', 'lateral', 'closed',
  ...(tablet ? ['menu-open', 'menu-escape', 'menu-reopen'] : []), 'reopened', 'new-stop'];
 assert.deepEqual(actions.map(([state]) => state), order);
 const buffers = ['mesh', 'packed'].map(kind => [kind, read(stem + '.' + route + '.' + kind)]);
 assert.ok(buffers.every(([, bytes]) => bytes.length > 0));

 const sample = async () => {
  const row = await page.evaluate(() => Array.from(window.detailProbe.reopen_metrics()));
  assert.equal(row.length, 101);
  assert.ok(row.every(Number.isFinite));
  return row;
 };
 const focusProgress = async () => {
  const before = await sample();
  const stock = await hash(288);
  assert.equal(before[time], 0);
  assert.deepEqual(before.slice(paused, 82), [0, 0, 0], 'new simulation must be clear');
  for (let i = 0; i <= 64; i++) {
   const row = await sample();
   assert.deepEqual(row.slice(4, 11), before.slice(4, 11), 'Tab changed the draft');
   assert.deepEqual(row.slice(time, 84), before.slice(time, 84), 'Tab changed playback');
   if (row[progressFocus] === 1) {
    assert.equal(await hash(288), stock, 'Tab changed the stock');
    return;
   }
   await page.keyboard.press(i < 32 ? 'Tab' : 'Shift+Tab');
   await settle();
  }
  assert.fail('Tab could not reach progress in the new simulation');
 };

 const rows = [];
 let retired;
 for (const [state, kind, ...args] of actions) {
  if (state === 'stop') {
   assert.equal(kind, undefined);
  } else if (state === 'menu-escape') {
   assert.deepEqual([kind, ...args], ['key', 'Escape']);
   await page.keyboard.press('Escape');
  } else if (state === 'new-stop') {
   assert.deepEqual([kind, ...args], ['key', 'End']);
   await focusProgress();
   await page.keyboard.press('End');
   await page.waitForFunction(([paused, playing]) => {
    const row = window.detailProbe.reopen_metrics();
    return row[paused] === 1 && row[playing] === 0;
   }, [paused, 1], {timeout: 5000});
  } else {
   assert.equal(kind, tablet ? 'tap' : 'click', state);
   assert.equal(args.length, 2, state);
   const [x, y] = args.map(Number);
   assert.ok(x >= 0 && x < width && y >= 0 && y < height, state);
   if (tablet) await page.touchscreen.tap(x, y);
   else await page.mouse.click(x, y);
  }
  await settle();
  const row = await sample();
  const alive = ['stop', 'lateral', 'reopened', 'new-stop'].includes(state);
  assert.deepEqual(row.slice(0, 4), [+alive, 0, 0, +!alive], state + ' owner and activity');
  if (alive) {
   await page.evaluate(() => {
    const p = window.detailProbe;
    if (p.playing() || p.playback_refusal()) throw Error('unexpected reopen playback state');
   });
   assert.deepEqual(row.slice(paused, acknowledged + 1), [+(state !== 'reopened'), 0], state);
   const stock = await hash(288);
   if (state === 'stop') retired = stock;
   assert.equal(stock === retired, state !== 'reopened', state + ' material bits');
   if (state !== 'lateral') write(stem + '-' + state + '.' + route + '.sha256', stock);
  }
  for (const [layer, before] of buffers) {
   const after = await reopenBuffer(page, layer === 'mesh');
   assert.ok(after.equals(before), state + ' ' + layer + ' bytes');
  }
  rows.push(state + '|' + row.join(' '));
  write(stem + '-' + state + '.' + route + '.png', await page.screenshot());
  assert.deepEqual(await sample(), row, state + ' unchanged after capture');
 }
 write(stem + '.' + route + '.txt', rows.join('\n') + '\n');
};

async function reopenBuffer(page, model) {
 const encoded = await page.evaluate(model => {
  const bytes = window.detailProbe.reopen_buffer(model);
  if (!(bytes instanceof Uint8Array)) throw Error('invalid reopen buffer');
  let text = '';
  for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(text);
 }, model);
 return Buffer.from(encoded, 'base64');
}
