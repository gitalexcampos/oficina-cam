// @ts-check
// Close and Escape leave the editor alive. Do not query retired player state.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');
const {dir} = require('./region-origin-surface-input.cjs');

module.exports = async ({page, mode, tablet, write, route, hash, settle}, exit = process.env.OFICINA_EXIT) => {
 assert.ok(exit === 'close-button' || exit === 'escape');
 assert.equal(tablet, mode !== 'classic');
 const [width, height] = {classic: [1440, 718], landscape: [1024, 638], portrait: [768, 894]}[mode];
 assert.deepEqual(page.viewportSize(), {width, height});
 const stem = mode + '-exit-' + exit;
 const read = name => fs.readFileSync(join(dir, name));
 const actions = read(stem + '.actions').toString().trim().split(/\r?\n/u).map(line => line.split(/\s+/u));
 const order = ['stop', ...(tablet && exit === 'close-button' ? ['folded', 'restored'] : []), 'lateral',
  ...(exit === 'escape' && mode === 'landscape' ? ['scroll-top'] : []),
  ...(exit === 'escape' ? ['machine-on'] : []), 'closed', 'editor-top'];
 assert.deepEqual(actions.map(([state]) => state), order);
 const initialStock = await hash(288);
 const rows = [];
 const sample = () => page.evaluate(() => Array.from(window.detailProbe.exit_metrics()));
 for (const [state, kind, ...args] of actions) {
  if (state === 'stop') {
   assert.equal(kind, undefined);
  } else if (state === 'closed' && exit === 'escape') {
   assert.deepEqual([kind, ...args], ['key', 'Escape']);
   await page.keyboard.press('Escape');
  } else {
   const [x, y, dy] = args.map(Number);
   assert.ok(x >= 0 && x < width && y >= 0 && y < height, state);
   if (state === 'scroll-top') {
    assert.equal(kind, 'wheel');
    assert.equal(args.length, 3);
    assert.equal(dy, -3000);
    await page.mouse.move(x, y);
    await page.mouse.wheel(0, dy);
    await settle();
    continue;
   }
   assert.equal(kind, tablet ? 'tap' : 'click', state);
   assert.equal(args.length, 2);
   if (tablet) await page.touchscreen.tap(x, y);
   else await page.mouse.click(x, y);
  }
  await settle();
  const row = await sample();
  const closed = state === 'closed' || state === 'editor-top';
  assert.equal(row.length, 69, state);
  assert.ok(row.every(Number.isFinite), state);
  assert.deepEqual(row.slice(0, 4), [+!closed, 0, 0, +closed], state + ' owner, playing, picking, cleared');
  if (!closed) {
   await page.evaluate(() => {
    const p = window.detailProbe;
    if (p.playing() || p.playback_refusal()) throw Error('unexpected exit playback state');
   });
   assert.equal(await hash(288), initialStock, state + ' material bits');
  }
  rows.push(state + '|' + row.join(' '));
  console.log(stem, route, state, row.slice(0, 4));
  write(stem + '-' + state + '.' + route + '.png', await page.screenshot());
  assert.deepEqual(await sample(), row, state + ' unchanged after capture');
 }
 const output = stem + '.' + route;
 write(output + '.sha256', initialStock);
 write(output + '.txt', rows.join('\n') + '\n');
 for (const kind of ['mesh', 'packed']) {
  const after = await editorBuffer(page, kind === 'mesh');
  assert.ok(after.length, 'missing editor buffer');
  assert.ok(after.equals(read(output + '.' + kind)), 'editor ' + kind + ' bytes');
  write(output + '.after-' + kind, after);
 }
};

async function editorBuffer(page, model) {
 const encoded = await page.evaluate(model => {
  const bytes = window.detailProbe.exit_buffer(model);
  if (!(bytes instanceof Uint8Array)) throw Error('invalid editor buffer');
  let text = '';
  for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(text);
 }, model);
 return Buffer.from(encoded, 'base64');
}
module.exports.editorBuffer = editorBuffer;
