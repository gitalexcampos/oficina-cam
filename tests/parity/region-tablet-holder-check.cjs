// @ts-check
// Replay the real holder-control input, retaining visual pairs for review.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {dirname, join, resolve} = require('node:path');
const {PNG} = require(join(dirname(require.resolve('playwright-core/package.json')), 'lib/utilsBundle.js'));
const pair = require('./viewport-pair.cjs');
const {dir, sha, hash} = require('./region-origin-surface-input.cjs');

const digests = {
 holder: '6904a7c2ad6410ce0cf9d43279817ec6b77a7eac9f0cf5066978bf35516a07e5',
 inspector: 'a267ed0e482ed0cdca20b16ed4a05519d4e763e59a62d2557b7faf539f48612b',
 dock: 'd30a11cbfed8594d4fee7f887c2c90b291e646caddfa7cb5cc7c527a95d3bb3b',
 motion: '104e939e2bb8a1c84195f829fd5e586b8bd5de59e61ab7cea94c74a495f5c006',
 input: '521cdc3c46faceb55c71ff64a5d01beb261477fd4e546f44db1faaa7a34dba26',
 packed: 'dc0fedfaa191f73f4d68ec23240a0f70ad50300202ec82c2a17d094077050542'
};
const root = name => resolve('artifacts/131', 'region-tablet-' + name, 'reference');
const script = name => hash(fs.readFileSync(join(__dirname, name + '.cjs'), 'utf8').replaceAll('\r\n', '\n'));
const get = name => fs.readFileSync(join(dir, name));
const put = (name, bytes) => fs.writeFileSync(join(dir, name), bytes, {flag: 'wx'});

function reference(name) {
 const bytes = fs.readFileSync(join(root(name), 'report.json'));
 assert.equal(hash(bytes), digests[name], name);
 const data = JSON.parse(bytes);
 assert.equal(data.sha, sha);
 assert.equal(data.producer, script('assembly-reference'));
 assert.equal(data.script, script('region-tablet-' + name));
 return data;
}

const holder = reference('holder');
const inspector = reference('inspector');
const dock = reference('dock');
for (const prior of [inspector, dock]) {
 assert.equal(prior.bundle, holder.bundle);
 assert.equal(prior.browser, holder.browser);
}
const only = process.env.OFICINA_ONLY;
const runs = holder.runs.filter(run => run.hasTouch && (!only || run.mode === only));
assert.ok(runs.length);

function linkedRun(source, run) {
 const prior = source.runs.find(item => item.mode === run.mode && item.op === run.op);
 assert.ok(prior?.passed && prior.hasTouch && !prior.errors.length);
 assert.deepEqual([prior.width, prior.height], [run.width, run.height]);
 return prior;
}

const edits = {
 'holder-box-on': 'holder', 'holder-space-off': 'holder', 'holder-label-on': 'holder',
 'paths-on': 'paths', 'tool-off': 'tool', 'tool-on': 'tool', 'paths-off': 'paths', 'holder-label-off': 'holder'
};

function actions(run) {
 assert.ok(run.passed && run.op === 'parallel' && !run.errors.length);
 assert.equal(run.states.length, run.mode === 'landscape' ? 23 : 22);
 assert.equal(run.states[0].state, 'stop');
 assert.deepEqual(run.reference, {report: digests.inspector, state: 'stop'});
 assert.deepEqual(run.states.filter(state => state.shot).map(state => state.state),
  ['stop', 'holder-box-on', 'holder-space-off', 'paths-on', 'holder-box-disabled']);
 assert.deepEqual(run.tape.map(event => event.state), run.states.slice(1).map(state => state.state));
 const [left, top, width, height] = run.states[0].nodes.main.box;
 assert.deepEqual([left, top, width, height], [0, 100, run.width, run.height - 130]);
 const lines = ['stop'];
 let revision = run.states[0].project.revision;
 for (const [i, action] of run.tape.entries()) {
  const {state, type, center, control, key, delta} = action;
  const before = run.states[i];
  const after = run.states[i + 1];
  const start = before.nodes[control];
  assert.ok(start.visible && start.hit[4][0], state);
  assert.deepEqual(center, start.center, state);
  const [x, y] = [center[0] - left, center[1] - top];
  assert.ok(x >= 0 && x < width && y >= 0 && y < height, state);
  const events = after.events.filter(event => event.trusted);
  const input = edits[state];
  assert.deepEqual(events.filter(event => event.type === 'input').map(event => event.control), input ? [input] : [], state);
  if (input) revision++;
  assert.equal(after.project.revision, revision, state);
  const clicks = events.filter(event => event.type === 'click').map(event => event.control);
  if (type === 'wheel') {
   const wheel = events.filter(event => event.type === 'wheel');
   assert.deepEqual(wheel.map(event => [event.insideScroll, event.delta]), [[true, [...delta, 0]]], state);
   assert.equal(delta[0], 0);
   assert.deepEqual(clicks, [], state);
   lines.push([state, type, x, y, delta[1]].join(' '));
  } else if (type === 'key') {
   assert.equal(control, 'holder');
   assert.equal(before.focus.control, control);
   assert.equal(after.focus.control, control);
   const domKey = key === 'Space' ? ' ' : 'Enter';
   assert.ok(key === 'Space' || key === 'Enter');
   const keys = events.filter(event => event.type === 'keydown' || event.type === 'keyup');
   assert.deepEqual(keys.map(event => [event.type, event.key, event.control]),
    [['keydown', domKey, control], ['keyup', domKey, control]], state);
   assert.deepEqual(clicks, key === 'Space' ? [control] : [], state);
   lines.push([state, type, key].join(' '));
  } else {
   assert.equal(type, 'tap');
   const down = events.filter(event => event.type === 'pointerdown');
   assert.deepEqual(down.map(event => [event.pointer, event.control, event.point]), [['touch', control, center]], state);
   const expectedClicks = control === 'holderLabel' && input ? ['holderLabel', 'holder'] : start.disabled ? [] : [control];
   assert.deepEqual(clicks, expectedClicks, state);
   lines.push([state, type, x, y].join(' '));
  }
 }
 assert.deepEqual(run.states.at(-1).visibility, run.states[0].visibility);
 assert.equal(run.states.at(-1).nodes.scroll.scroll[1], run.states[0].nodes.scroll.scroll[1]);
 return lines.join('\n') + '\n';
}

// Both layouts share the pinned Inspector motion input and the real upload oracle.
function motion(run, stem, route, sourceRun) {
 const oracle = JSON.parse(get(run.mode + '-motion-oracle.json'));
 const {source, categories, bytes} = oracle;
 assert.deepEqual([source.sha, source.mode, source.bundle, source.browser, source.producer],
  [sha, run.mode, holder.bundle, holder.browser, holder.producer]);
 assert.deepEqual([source.report, source.dockHash, source.inspectorHash], [digests.motion, digests.dock, digests.inspector]);
 assert.equal(source.pathsHash, sourceRun.paths.hash);
 assert.equal(source.pathsHash, run.states[0].project.motion);
 assert.equal(source.stock, run.states[0].stock.at(-1));
 assert.equal(hash(fs.readFileSync(join(root('inspector'), sourceRun.paths.file))), source.pathsHash);
 assert.equal(oracle.inputHash, digests.input);
 assert.equal(hash(get(run.mode + '-motion.bin')), digests.input);
 assert.equal(oracle.hash, digests.packed);
 assert.deepEqual(categories, [104, 8831, 34]);
 assert.equal(bytes, 32 + 24 * categories.reduce((sum, count) => sum + count, 0));
 const packed = get(stem + '.' + route + '.packed');
 assert.equal(packed.length, bytes);
 assert.equal(hash(packed), digests.packed, run.mode + ' ' + route + ' packed vertices');
 return categories;
}

const dockBoxes = ['viewport', 'canvas', 'tree', 'inspector', 'project', 'restore',
 'collapse', 'fold', 'pick', 'picker', 'cancel', 'timeline'];
const inspectorBoxes = ['scroll', 'tab', 'paths', 'pathsLabel', 'lighting', 'tool', 'toolLabel', 'region'];
const controls = ['paths', 'lighting', 'tool', 'holder'];

function expected(state, dockState, inspectorStop, categories) {
 const {nodes, project, sim, focus, stock, visibility, camera} = state;
 const {clock, collision, cursor} = sim;
 assert.ok(dockState && !dockState.picker.active && dockState.picker.handles.length === 18);
 assert.deepEqual(state.screen, dockState.screen);
 assert.deepEqual(sim.clock, inspectorStop.sim.clock);
 assert.deepEqual(sim.cursor, inspectorStop.sim.cursor);
 assert.deepEqual(sim.collision, inspectorStop.sim.collision);
 assert.equal(sim.paused, true);
 assert.equal(sim.acknowledged, false);
 assert.ok(state.identity.every(Boolean));
 assert.deepEqual(sim.warning.slice(0, 5), inspectorStop.sim.warning.slice(0, 5));
 assert.equal(sim.warning[5], inspectorStop.sim.warning[6]);
 assert.equal(stock.at(-1), inspectorStop.stock.at(-1));
 const [left, top] = nodes.main.box;
 const rect = node => {
  if (!node?.visible) return [-1, -1, -1, -1];
  const [x, y, w, h] = node.box;
  return [x - left, y - top, w, h];
 };
 const open = state.dock === 'edit';
 assert.ok(open || state.dock === '');
 const focused = controls.indexOf(focus.control) + 1;
 const onBody = ['cad-app.tablet.has-assembly', 'cad-app.tablet.touch-narrow.has-assembly'].includes(focus.target);
 assert.ok(onBody || focused || focus.target === 'sim-progress', focus.target);
 const common = [
  open ? 2 : 0, +dockState.picker.active, 0, +(focus.target === 'sim-progress'), +onBody,
  ...dockBoxes.flatMap(key => rect(nodes[key] ?? dockState.nodes[key])), ...dockState.picker.handles.flatMap(rect),
  ...camera.view, ...camera.projected.flat(), project.revision, project.edits, +project.dirty, project.version,
  clock[0], stock[0], stock[1], +sim.paused, +sim.acknowledged, cursor[0], ...cursor[1], collision[3], collision[4], +collision[2]
 ];
 assert.equal(common.length, 153);
 const {scroll, client} = nodes.scroll;
 const fields = [...common, +state.lightingOpen, +visibility.paths, +visibility.tool, +visibility.limits,
  +visibility.holderDisabled, focused, +(focused > 0 && focus.ring), scroll[1], scroll[3], client[1],
  ...inspectorBoxes.flatMap(key => rect(open ? nodes[key] : null)), ...categories, +visibility.paths, +visibility.tool];
 assert.equal(fields.length, 200);
 // Checked survives disabling the control; painting still requires the tool.
 fields.push(+visibility.holder, +(visibility.holder && visibility.tool),
  ...rect(open ? nodes.holder : null), ...rect(open ? nodes.holderLabel : null));
 assert.equal(fields.length, 210);
 assert.ok(fields.every(Number.isFinite));
 return fields;
}

function compare(line, state, oracle, stop, categories) {
 const fields = line.split('|');
 assert.equal(fields.length, 3);
 const [name, nums, description] = fields;
 assert.equal(name, state.state);
 const tokens = nums.split(' ');
 const actual = tokens.map(Number);
 assert.ok(tokens.every(Boolean) && actual.every(Number.isFinite), name);
 const values = expected(state, oracle, stop, categories);
 assert.equal(actual.length, values.length, name);
 const differences = [];
 for (const [i, value] of actual.entries()) {
  if (value !== values[i]) differences.push([i, values[i], value]);
 }
 const labels = description.split('\t');
 assert.equal(labels.length, 10, name);
 const {nodes, sim} = state;
 const texts = [[0, nodes.time.text], [3, stop.sim.warning[5]], [4, nodes.play.text],
  [5, sim.warning[1]], [6, sim.warning[2]], [8, sim.warning[5]]];
 for (const [i, text] of texts) {
  if (labels[i] !== text) differences.push(['text' + i, text, labels[i]]);
 }
 if (differences.length) console.log('DRIFT', name, differences.length, differences.slice(0, 12));
 return {state: name, values: actual, description, differences};
}

function image(state, stem, route) {
 const png = fs.readFileSync(join(root('holder'), state.shot.file));
 assert.equal(hash(png), state.shot.hash);
 const source = PNG.sync.read(png);
 assert.deepEqual([source.width, source.height, 1], state.screen);
 const bounds = state.nodes.main.box;
 assert.ok(bounds.every(Number.isInteger));
 const [x, y, width, height] = bounds;
 const crop = new PNG({width, height});
 PNG.bitblt(source, crop, x, y, width, height, 0, 0);
 const left = PNG.sync.write(crop);
 const name = stem + '-' + state.state + '.' + route;
 const result = pair({ref: () => left, get, put, hash, PNG}, 'Holder', name, {file: state.shot.file, hash: hash(left)});
 return {...result, differentFraction: result.different / (width * height)};
}

if (process.argv.includes('--prepare')) {
 for (const run of runs) put(run.mode + '-holder.actions', actions(run));
} else {
 const probe = process.argv.includes('--probe');
 const web = process.argv.includes('--web-samples');
 const route = web ? process.env.OFICINA_LIVE_BACKEND : 'native';
 assert.ok(web ? ['web', 'gl', 'absent'].includes(route) : route === 'native');
 const entries = [];
 for (const run of runs) {
  const stem = run.mode + '-holder';
  const inspectorRun = linkedRun(inspector, run);
  const dockRun = linkedRun(dock, run);
  assert.equal(get(stem + '.actions').toString(), actions(run));
  const categories = motion(run, stem, route, inspectorRun);
  const heights = web ? get(stem + '.' + route + '.sha256').toString() : hash(get(stem + '.native.bin'));
  const logs = get(stem + '.' + route + '.txt').toString().replace(/\r?\n$/, '').split(/\r?\n/);
  assert.equal(logs.length, run.states.length);
  const rows = run.states.map((state, i) => {
   assert.equal(heights, state.stock.at(-1), state.state);
   const oracle = dockRun.states.find(item => item.dock === state.dock && !item.picker.active);
   const row = compare(logs[i], state, oracle, inspectorRun.states[0], categories);
   if (!probe && state.shot) row.shot = image(state, stem, route);
   return row;
  });
  if (!probe) assert.equal(rows.filter(row => row.shot).length, 5);
  entries.push({mode: run.mode, route, heights, packed: digests.packed, categories, rows});
  console.log(run.mode, route, 'holder', rows.length, 'states', rows.filter(row => row.shot).map(row => row.shot.different));
 }
 if (!probe) {
  const report = {sha, flow: 'holder', references: [digests.holder, digests.inspector, digests.dock, digests.motion], entries};
  put(['holder', only || 'all', route].join('-') + '.json', JSON.stringify(report, null, 2) + '\n');
 }
 assert.equal(entries.flatMap(entry => entry.rows).filter(row => row.differences.length).length, 0, 'divergent states');
}
