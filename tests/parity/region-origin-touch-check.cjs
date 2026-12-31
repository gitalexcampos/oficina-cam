// @ts-check
// Replay only the frozen contact input and compare local values and RGBA pixels.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {dirname, join, resolve} = require('node:path');
const {PNG} = require(join(dirname(require.resolve('playwright-core/package.json')), 'lib/utilsBundle.js'));
const pair = require('./viewport-pair.cjs');
const {dir, sha, hash, reference} = require('./region-origin-surface-input.cjs');

const root = resolve('artifacts/131/region-origin-touch/reference');
const digest = '5c6d7ec629342bc62e035d2b12616ac96e6544864b17b2abe429aa407b2f592c';
const raw = fs.readFileSync(join(root, 'report.json'));
assert.equal(hash(raw), digest);
const ref = JSON.parse(raw);
const script = name => hash(fs.readFileSync(join(__dirname, name + '.cjs'), 'utf8').replaceAll('\r\n', '\n'));
assert.equal(ref.sha, sha);
assert.equal(ref.script, script('region-origin-touch'));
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
 assert.equal(run.states.length, 24);
 assert.equal(run.states[0].state, 'pick');
 assert.deepEqual(run.touch.tape.map(entry => entry.state), run.states.slice(1).map(state => state.state));
}

const get = name => fs.readFileSync(join(dir, name));
const put = (name, bytes) => fs.writeFileSync(join(dir, name), bytes, {flag: 'wx'});
const typeCode = {touchStart: 1, touchMove: 2, touchEnd: 3, touchCancel: 4};

function actions(run) {
 const lines = ['pick 0 0 0'];
 for (const [i, entry] of run.touch.tape.entries()) {
  const state = run.states[i + 1];
  const {type, touchPoints} = entry.params;
  const [left, top] = entry.screen;
  const local = points => points.map(({id, x, y}) => ({id, x: x - left, y: y - top}));
  assert.ok(typeCode[type]);
  assert.ok(Number.isInteger(entry.settleMs) && entry.settleMs >= 0);
  assert.deepEqual(entry.canvasPoints, local(touchPoints));
  let contacts = entry.canvasPoints;
  if (!contacts.length) {
   assert.ok(type === 'touchEnd' || type === 'touchCancel');
   assert.deepEqual(entry.activeAfter, []);
   contacts = local(entry.activeBefore);
  }
  assert.ok(contacts.length);
  const fields = contacts.flatMap(({id, x, y}) => [id, x, y]);
  assert.ok(fields.every(Number.isFinite));
  lines.push([state.state, +!!state.shot, typeCode[type], entry.settleMs, ...fields].join(' '));
 }
 return lines.join('\n') + '\n';
}

const empty = [-1, -1, -1, -1];
const preset = ['iso', 'topview', 'sideview', 'fit'];

function box(bounds, origin) {
 if (!bounds) return empty;
 return [bounds[0] - origin[0], bounds[1] - origin[1], bounds[2], bounds[3]];
}

function compare(mode, state, panel, values, description) {
 const {focus, ring, handles, picking, clock, stock} = state;
 const origin = [Math.round(state.screen[0]), Math.round(state.screen[1])];
 assert.deepEqual(state.screen, panel.screen);
 assert.deepEqual(picking.slice(0, 3), [true, 'true', false]);
 assert.equal(state.saved.length, 6);
 const dimensions = box(panel.dimensions.box, origin);
 const expanded = panel.expanded === null ? -1 : +(panel.expanded === 'true');
 const sizeFocus = focus === 'touch-size';
 const [kind, model, block] = panel.values;
 assert.equal(description, dimensions[0] >= 0 ? kind + ' ' + model + ' Bloco ' + block : '', mode + ' ' + state.state);
 assert.equal(handles.length, 18);
 const presetId = preset.indexOf(focus) + 1;
 const expected = [
  ...state.view, state.revision, state.edits, +state.dirty, state.project[0],
  // Same active-selector contract as the open branch in region-origin-surface-check.
  1, 1, 1,
  ...box(panel.size.box, origin), ...dimensions, expanded, +sizeFocus, +(focus === 'viewport-dimensions'), +(sizeFocus && ring),
  ...box(panel.mouse.box, state.screen), +(focus === 'view'), +(focus === 'pick-zero'), presetId, presetId && ring ? presetId : 0,
  clock[0], stock[0], stock[1], +state.paused, +state.acknowledged,
  ...handles.flatMap(handle => handle.box || empty), +state.drag.rotating
 ];
 assert.equal(expected.length, 111);
 assert.equal(values.length, expected.length);
 const differences = [];
 for (const [i, value] of values.entries()) {
  if (value !== expected[i]) differences.push([i, expected[i], value]);
 }
 if (differences.length) console.log('DRIFT', mode, state.state, differences.length, differences.slice(0, 4));
 return {state: state.state, values, description, differences};
}

function image(run, state, panel, stem, route) {
 const png = fs.readFileSync(join(root, state.shot.file));
 assert.equal(hash(png), state.shot.hash);
 const [x, y, width, height] = panel.handleGroup.map(Math.round);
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
  'Toque', name, {file: state.shot.file, hash: hash(left)});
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
  const stem = run.mode + '-touch';
  assert.equal(get(stem + '.actions').toString(), actions(run));
  const panelRun = panels.runs.find(item => item.mode === run.mode);
  assert.deepEqual([panelRun.width, panelRun.height, panelRun.hasTouch], [run.width, run.height, run.hasTouch]);
  const panel = panelRun.states.find(state => state.state === 'pick');
  assert.deepEqual(panel.handleGroup.slice(0, 3), run.states[0].screen.slice(0, 3));
  assert.ok(panel.handleGroup[3] >= run.states[0].screen[3]);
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
  console.log(run.mode, route, 'touch', rows.length, 'states', rows.reduce((n, row) => n + row.values.length, 0),
   'fields', rows.filter(row => row.shot).map(row => row.shot.different));
 }
 const rows = entries.flatMap(entry => entry.rows);
 if (!probe) {
  const report = {sha, flow: 'touch', references: [digest, panels.digest], entries};
  put(['touch', only || 'all', route].join('-') + '.json', JSON.stringify(report, null, 2) + '\n');
 }
 assert.equal(rows.filter(row => row.differences.length).length, 0, 'divergent states');
 if (!probe && !measure) assert.ok(rows.some(row => row.shot) && rows.every(row => !row.shot || !row.shot.different), 'pixel differences');
}

if (process.argv.includes('--prepare')) {
 for (const run of runs) put(run.mode + '-touch.actions', actions(run));
} else compareRuns();
