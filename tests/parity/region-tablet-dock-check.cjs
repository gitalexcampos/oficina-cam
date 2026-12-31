// @ts-check
// Compare nine tablet taps in the workspace including the drawers.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {dirname, join, resolve} = require('node:path');
const {PNG} = require(join(dirname(require.resolve('playwright-core/package.json')), 'lib/utilsBundle.js'));
const pair = require('./viewport-pair.cjs');
const {dir, sha, hash} = require('./region-origin-surface-input.cjs');

const root = resolve('artifacts/131/region-tablet-dock/reference');
const digest = 'd30a11cbfed8594d4fee7f887c2c90b291e646caddfa7cb5cc7c527a95d3bb3b';
const raw = fs.readFileSync(join(root, 'report.json'));
assert.equal(hash(raw), digest);
const ref = JSON.parse(raw);
const script = name => hash(fs.readFileSync(join(__dirname, name + '.cjs'), 'utf8').replaceAll('\r\n', '\n'));
assert.equal(ref.sha, sha);
assert.equal(ref.script, script('region-tablet-dock'));
assert.equal(ref.producer, script('assembly-reference'));
assert.deepEqual(ref.runs.map(run => [run.mode, run.hasTouch]), [['classic', false], ['landscape', true], ['portrait', true]]);
const only = process.env.OFICINA_ONLY;
const runs = ref.runs.filter(run => run.hasTouch && (!only || run.mode === only));
assert.ok(runs.length);
const get = name => fs.readFileSync(join(dir, name));
const put = (name, bytes) => fs.writeFileSync(join(dir, name), bytes, {flag: 'wx'});

function actions(run) {
 assert.ok(run.passed && run.op === 'parallel' && !run.errors.length);
 assert.equal(run.states.length, 10);
 assert.equal(run.states[0].state, 'stop');
 assert.deepEqual(run.tape.map(e => e.state), run.states.slice(1).map(s => s.state));
 const lines = ['stop'];
 for (const [i, {state, control, center}] of run.tape.entries()) {
  const {nodes} = run.states[i];
  const button = nodes[control];
  assert.ok(button.visible && button.hits[4][1], state);
  assert.deepEqual(center, button.center, state);
  // Only one real tap. Cancel also forwards a synthetic click to pick-zero.
  const tap = run.states[i + 1].events.filter(e => e.trusted && (e.type === 'pointerdown' || e.type === 'click'));
  assert.deepEqual(tap.map(e => [e.type, e.pointer, e.control, e.center]),
   [['pointerdown', 'touch', control, center], ['click', 'touch', control, center]], state);
  assert.deepEqual(tap[0].point, center, state);
  const [left, top, width, height] = nodes.main.box;
  const x = center[0] - left;
  const y = center[1] - top;
  assert.ok(x >= 0 && x < width && y >= 0 && y < height, state);
  lines.push([state, x, y].join(' '));
 }
 return lines.join('\n') + '\n';
}

const boxes = ['viewport', 'canvas', 'tree', 'inspector', 'project', 'restore', 'collapse', 'fold', 'pick', 'picker', 'cancel', 'timeline'];
function expectedValues(state) {
 const {nodes, picker, focus, project, stock, clock, placement, collision} = state;
 const dock = ['', 'tree', 'edit'].indexOf(state.dock);
 assert.ok(dock >= 0);
 assert.equal(picker.handles.length, 18);
 assert.ok(state.identity.every(Boolean) && state.paused && !state.acknowledged);
 assert.deepEqual(collision.slice(0, 3), ['shank', 'stock', true]);
 assert.equal(clock[0], clock[1]);
 assert.deepEqual(clock.slice(3), [false, 0, true, true]);
 const [left, top] = nodes.main.box;
 function local(node) {
  // Hidden drawers may retain a nonzero rectangle in the DOM.
  if (!node.visible) return [-1, -1, -1, -1];
  const [x, y, width, height] = node.box;
  return [x - left, y - top, width, height];
 }
 const body = ['cad-app.tablet.has-assembly', 'cad-app.tablet.touch-narrow.has-assembly'].includes(focus.target);
 assert.ok(body || focus.target === 'pick-zero' || focus.target === 'sim-progress', focus.target);
 const values = [
  dock, +picker.active, +(focus.target === 'pick-zero'), +(focus.target === 'sim-progress'), +body,
  ...boxes.flatMap(key => local(nodes[key])), ...picker.handles.flatMap(local),
  ...state.view, ...state.projected.flat(), project.revision, project.edits, +project.dirty, project.version,
  clock[0], stock[0], stock[1], +state.paused, +state.acknowledged, placement[0], ...placement[1],
  collision[3], collision[4], +collision[2]
 ];
 assert.equal(values.length, 153);
 assert.ok(values.every(Number.isFinite));
 return values;
}

function compare(mode, state, line) {
 const fields = line.split('|');
 assert.equal(fields.length, 3);
 const [name, nums, description] = fields;
 assert.equal(name, state.state);
 const tokens = nums.split(' ');
 const values = tokens.map(Number);
 const expected = expectedValues(state);
 assert.equal(values.length, expected.length, name);
 assert.ok(tokens.every(Boolean) && values.every(Number.isFinite), name);
 const differences = [];
 for (const [i, value] of values.entries()) {
  if (value !== expected[i]) differences.push([i, expected[i], value]);
 }
 const labels = description.split('\t');
 assert.equal(labels.length, 10, name);
 const {nodes, warning} = state;
 const texts = [[0, nodes.time.text], [3, warning[5]], [5, warning[1]], [6, warning[2]], [8, nodes.contact.text]];
 for (const [i, text] of texts) {
  if (labels[i] !== text) differences.push(['text' + i, text, labels[i]]);
 }
 if (differences.length) console.log('DRIFT', mode, name, differences.length, differences.slice(0,4));
 return {state: name, values, description, differences};
}

function image(run, state, stem, route) {
 const png = fs.readFileSync(join(root, state.shot.file));
 assert.equal(hash(png), state.shot.hash);
 const source = PNG.sync.read(png);
 assert.deepEqual([source.width, source.height, 1], state.screen);
 assert.deepEqual(state.screen, [run.width, run.height, 1]);
 const bounds = state.nodes.main.box;
 assert.ok(bounds.every(Number.isInteger));
 const [x, y, width, height] = bounds;
 const out = new PNG({width, height});
 PNG.bitblt(source, out, x, y, width, height, 0, 0);
 const left = PNG.sync.write(out);
 const name = stem + '-' + state.state + '.' + route;
 return pair({ref: () => left, get, put, hash, PNG}, 'Dock', name, {file: state.shot.file, hash: hash(left)});
}

function compareRuns() {
 const probe = process.argv.includes('--probe');
 const measure = process.argv.includes('--measure');
 const web = process.argv.includes('--web-samples');
 const route = web ? process.env.OFICINA_LIVE_BACKEND : 'native';
 assert.ok(web ? ['web', 'gl', 'absent'].includes(route) : route === 'native');
 const entries = [];
 for (const run of runs) {
  const stem = run.mode + '-dock';
  assert.equal(get(stem + '.actions').toString(), actions(run));
  const log = get(stem + '.' + route + '.txt').toString().trimEnd().split(/\r?\n/);
  const heights = web ? get(stem + '.' + route + '.sha256').toString() : hash(get(stem + '.native.bin'));
  assert.equal(log.length, run.states.length);
  const rows = [];
  for (const [i, state] of run.states.entries()) {
   assert.equal(heights, state.stock[6], state.state);
   const row = compare(run.mode, state, log[i]);
   if (!probe) row.shot = image(run, state, stem, route);
   rows.push(row);
  }
  entries.push({mode: run.mode, route, heights, rows});
  console.log(run.mode, route, 'dock', rows.length, 'states', rows.reduce((n, row) => n + row.values.length, 0),
   'fields', rows.filter(row => row.shot).map(row => row.shot.different));
 }
 const rows = entries.flatMap(entry => entry.rows);
 if (!probe) {
  const report = {sha, flow: 'dock', references: [digest], entries};
  put(['dock', only || 'all', route].join('-') + '.json', JSON.stringify(report, null, 2) + '\n');
 }
 assert.equal(rows.filter(row => row.differences.length).length, 0, 'divergent states');
 if (!probe && !measure) assert.ok(rows.some(row => row.shot) && rows.every(row => !row.shot || !row.shot.different), 'pixel differences');
}

if (process.argv.includes('--prepare')) {
 for (const run of runs) put(run.mode + '-dock.actions', actions(run));
} else compareRuns();
