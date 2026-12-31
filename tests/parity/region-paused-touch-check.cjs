// @ts-check
// Replay only the frozen contact input and compare local values and RGBA pixels.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {dirname, join, resolve} = require('node:path');
const {PNG} = require(join(dirname(require.resolve('playwright-core/package.json')), 'lib/utilsBundle.js'));
const pair = require('./viewport-pair.cjs');
const {dir, sha, hash, reference} = require('./region-origin-surface-input.cjs');

const root = resolve('artifacts/131/region-paused-touch/reference');
const digest = 'f80c54888f8e6ac1db49e2461e1d12585a1ef55fcb2ce4065d0177b58d7c4bd1';
const raw = fs.readFileSync(join(root, 'report.json'));
assert.equal(hash(raw), digest);
const ref = JSON.parse(raw);
const script = name => hash(fs.readFileSync(join(__dirname, name + '.cjs'), 'utf8').replaceAll('\r\n', '\n'));
assert.equal(ref.sha, sha);
assert.equal(ref.script, script('region-paused-touch'));
assert.equal(ref.producer, script('assembly-reference'));
assert.deepEqual(ref.runs.map(run => run.mode), ['classic', 'landscape', 'portrait']);
assert.equal(ref.runs[0].touch.applicable, false);
for (const run of ref.runs) assert.ok(run.passed && run.op === 'parallel' && !run.errors.length);

const only = process.env.OFICINA_ONLY;
const runs = ref.runs.filter(run => run.touch.applicable && (!only || run.mode === only));
assert.ok(runs.length);
for (const run of runs) {
 assert.equal(run.touch.method, 'Input.dispatchTouchEvent');
 assert.equal(run.touch.coordinateUnit, 'CSS px');
 assert.equal(run.touch.rafAfterDispatch, 2);
 assert.equal(run.states.length, 18);
 assert.equal(run.states[0].state, 'stop');
 assert.deepEqual(run.touch.tape.map(entry => entry.state), run.states.slice(1).map(state => state.state));
}

const get = name => fs.readFileSync(join(dir, name));
const put = (name, bytes) => fs.writeFileSync(join(dir, name), bytes, {flag: 'wx'});
const actions = require('./region-touch-input.cjs');

function compare(mode, state, panel, values, description) {
 const {focus, clock, stock, collision, placement, safetyUI} = state;
 assert.deepEqual(state.screen, panel.screen);
 assert.deepEqual(state.picking, [false, 'false', true, null, 0, false]);
 assert.equal(state.camera.anchorY, 0);
 assert.ok(state.identity.every(Boolean));
 assert.deepEqual(state.region, ['', '', 'detail']);
 assert.deepEqual(collision.slice(0, 3), ['shank', 'stock', true]);
 assert.equal(clock[0], clock[1]);
 assert.deepEqual(clock.slice(3), [false, false, true, true]);
 assert.equal(safetyUI[6], 1);
 const expected = [
  ...state.view, state.revision, state.edits, +state.dirty, state.project[0],
  +(focus === 'view'), +state.drag.rotating, clock[0], stock[0], stock[1],
  +state.paused, +state.acknowledged, placement[0], ...placement[1], ...state.tip, ...state.origin,
  collision[3], collision[4], +collision[2], 1
 ];
 assert.equal(expected.length, 31);
 assert.equal(values.length, expected.length);
 const labels = description.split('\t');
 assert.equal(labels.length, 10);
 const differences = [];
 for (const [i, value] of values.entries()) {
  if (value !== expected[i]) differences.push([i, expected[i], value]);
 }
 for (const [index, source] of [[0, 5], [5, 1], [6, 2], [8, 3]]) {
  if (labels[index] !== safetyUI[source]) differences.push(['text' + index, safetyUI[source], labels[index]]);
 }
 if (differences.length) console.log('DRIFT', mode, state.state, differences.length, differences.slice(0, 4));
 return {state: state.state, values, description, differences};
}

function image(run, state, panel, stem, route) {
 const png = fs.readFileSync(join(root, state.shot.file));
 assert.equal(hash(png), state.shot.hash);
 const [x, y, width, height] = panel.screen.map(Math.round);
 function crop(bytes, original) {
  const source = PNG.sync.read(bytes);
  assert.deepEqual([source.width, source.height], original ? [run.width, run.height] : [run.width - x, height]);
  const out = new PNG({width, height});
  PNG.bitblt(source, out, original ? x : 0, original ? y : 0, width, height, 0, 0);
  return PNG.sync.write(out);
 }
 const left = crop(png, true);
 const name = stem + '-' + state.state + '.' + route;
 return pair({ref: () => left, get: name => crop(get(name), false), put, hash, PNG},
  'Pausa', name, {file: state.shot.file, hash: hash(left)});
}

function compareRuns() {
 const probe = process.argv.includes('--probe');
 const measure = process.argv.includes('--measure');
 const web = process.argv.includes('--web-samples');
 const route = web ? process.env.OFICINA_LIVE_BACKEND : 'native';
 assert.ok(web ? ['web', 'gl', 'absent'].includes(route) : route === 'native');
 const panels = reference('surface');
 const entries = [];
 for (const run of runs) {
  const stem = run.mode + '-paused-touch';
  assert.equal(get(stem + '.actions').toString(), actions(run));
  const panelRun = panels.runs.find(item => item.mode === run.mode);
  assert.deepEqual([panelRun.width, panelRun.height, panelRun.hasTouch], [run.width, run.height, run.hasTouch]);
  const panel = panelRun.states.find(state => state.state === 'stop');
  assert.deepEqual(panel.screen, run.states[0].screen);
  assert.equal(panel.camera.anchorY, 0);
  const log = get(stem + '.' + route + '.txt').toString().trimEnd().split(/\r?\n/);
  const heights = web ? get(stem + '.' + route + '.sha256').toString() : hash(get(stem + '.native.bin'));
  assert.equal(log.length, run.states.length);
  const rows = [];
  for (const [i, state] of run.states.entries()) {
   const fields = log[i].split('|');
   assert.equal(fields.length, 3);
   const [name, nums, description] = fields;
   assert.equal(name, state.state);
   assert.equal(heights, state.stock[2]);
   const tokens = nums.split(' ');
   const values = tokens.map(Number);
   assert.ok(tokens.every(Boolean) && values.every(Number.isFinite));
   const row = compare(run.mode, state, panel, values, description);
   if (state.shot && !probe) row.shot = image(run, state, panel, stem, route);
   rows.push(row);
  }
  entries.push({mode: run.mode, route, heights, rows});
  console.log(run.mode, route, 'paused-touch', rows.length, 'states', rows.reduce((n, row) => n + row.values.length, 0),
   'fields', rows.filter(row => row.shot).map(row => row.shot.different));
 }
 const rows = entries.flatMap(entry => entry.rows);
 if (!probe) {
  const report = {sha, flow: 'paused-touch', references: [digest, panels.digest], entries};
  put(['paused-touch', only || 'all', route].join('-') + '.json', JSON.stringify(report, null, 2) + '\n');
 }
 assert.equal(rows.filter(row => row.differences.length).length, 0, 'divergent states');
 if (!probe && !measure) assert.ok(rows.some(row => row.shot) && rows.every(row => !row.shot || !row.shot.different), 'pixel differences');
}

if (process.argv.includes('--prepare')) {
 for (const run of runs) put(run.mode + '-paused-touch.actions', actions(run));
} else compareRuns();
