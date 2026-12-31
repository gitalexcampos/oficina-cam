// @ts-check
// Replay the tablet simulation inspector at the first stop, using recorded inputs.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {dirname, join, resolve} = require('node:path');
const {PNG} = require(join(dirname(require.resolve('playwright-core/package.json')), 'lib/utilsBundle.js'));
const pair = require('./viewport-pair.cjs');
const {dir, sha, hash} = require('./region-origin-surface-input.cjs');

const digest = 'a267ed0e482ed0cdca20b16ed4a05519d4e763e59a62d2557b7faf539f48612b';
const dockDigest = 'd30a11cbfed8594d4fee7f887c2c90b291e646caddfa7cb5cc7c527a95d3bb3b';
const root = name => resolve('artifacts/131', 'region-tablet-' + name, 'reference');
const script = name => hash(fs.readFileSync(join(__dirname, name + '.cjs'), 'utf8').replaceAll('\r\n', '\n'));
function reference(name, expected) {
 const raw = fs.readFileSync(join(root(name), 'report.json'));
 assert.equal(hash(raw), expected);
 const ref = JSON.parse(raw);
 assert.equal(ref.sha, sha);
 assert.equal(ref.script, script('region-tablet-' + name));
 assert.equal(ref.producer, script('assembly-reference'));
 assert.deepEqual(ref.runs.map(run => [run.mode, run.hasTouch]), [['classic', false], ['landscape', true], ['portrait', true]]);
 return ref;
}
const ref = reference('inspector', digest);
const dock = reference('dock', dockDigest);
assert.equal(ref.bundle, dock.bundle);
assert.equal(ref.browser, dock.browser);
const only = process.env.OFICINA_ONLY;
const runs = ref.runs.filter(run => run.hasTouch && (!only || run.mode === only));
assert.ok(runs.length);
const get = name => fs.readFileSync(join(dir, name));
const put = (name, bytes) => fs.writeFileSync(join(dir, name), bytes, {flag: 'wx'});

function workspace(run) {
 const prior = dock.runs.find(r => r.mode === run.mode);
 assert.ok(prior?.passed && prior.op === run.op && !prior.errors.length);
 assert.deepEqual(run.reference, {report: dockDigest, state: 'stop'});
 const bounds = prior.states[0].nodes.main.box;
 assert.deepEqual(bounds, [0, 100, run.width, run.height - 130]);
 return bounds;
}

function actions(run) {
 assert.ok(run.passed && run.op === 'parallel' && !run.errors.length);
 assert.equal(run.states.length, run.mode === 'landscape' ? 11 : 10);
 assert.equal(run.states[0].state, 'stop');
 assert.deepEqual(run.states.filter(state => state.shot).map(state => state.state),
  ['stop', 'paths-on', 'tool-off', 'folded', 'returned']);
 assert.deepEqual(run.tape.map(e => e.state), run.states.slice(1).map(s => s.state));
 const [left, top, width, height] = workspace(run);
 const lines = ['stop'];
 for (const [i, action] of run.tape.entries()) {
  const {state, type, control, center, key, delta} = action;
  const before = run.states[i];
  const button = before.nodes[control];
  assert.ok(button.visible && button.hit[4][0], state);
  assert.deepEqual(center, button.center, state);
  const events = run.states[i + 1].events.filter(e => e.trusted);
  const inputs = events.filter(e => e.control === control);
  const x = center[0] - left;
  const y = center[1] - top;
  assert.ok(x >= 0 && x < width && y >= 0 && y < height, state);
  if (type === 'wheel') {
   const wheel = events.filter(e => e.type === 'wheel');
   assert.ok(wheel[0]?.insideScroll, state);
   assert.equal(wheel.length, 1);
   assert.equal(delta[0], 0);
   assert.deepEqual(wheel[0].delta, [...delta, 0]);
   lines.push([state, type, x, y, delta[1]].join(' '));
   continue;
  }
  assert.equal(inputs.filter(e => e.type === 'click').length, 1, state);
  if (type === 'key') {
   assert.ok(key === 'Enter' || key === 'Space');
   assert.equal(before.focus.control, control);
   const keys = inputs.filter(e => e.type === 'keydown' || e.type === 'keyup');
   const domKey = key === 'Space' ? ' ' : key;
   assert.deepEqual(keys.map(e => [e.type, e.key]), [['keydown', domKey], ['keyup', domKey]]);
   lines.push([state, type, key].join(' '));
  } else {
   assert.equal(type, 'tap');
   const down = inputs.filter(e => e.type === 'pointerdown');
   assert.deepEqual(down.map(e => [e.pointer, e.point]), [['touch', center]], state);
   lines.push([state, type, x, y].join(' '));
  }
 }
 return lines.join('\n') + '\n';
}

const dockBoxes = ['viewport', 'canvas', 'tree', 'inspector', 'project', 'restore',
 'collapse', 'fold', 'pick', 'picker', 'cancel', 'timeline'];
const inspectorBoxes = ['scroll', 'tab', 'paths', 'pathsLabel', 'lighting', 'tool', 'toolLabel', 'region'];
const inspectorFocus = ['paths', 'lighting', 'tool'];
const pathSource = 'region-tablet-path-input';
const motionDigest = '104e939e2bb8a1c84195f829fd5e586b8bd5de59e61ab7cea94c74a495f5c006';
const packedDigest = 'dc0fedfaa191f73f4d68ec23240a0f70ad50300202ec82c2a17d094077050542';

function motionOracle(run, stem, route) {
 const oracle = JSON.parse(get(run.mode + '-motion-oracle.json'));
 const {source, categories} = oracle;
 const scope = [source.sha, source.mode, source.bundle, source.browser, source.producer, source.dockHash, source.inspectorHash];
 assert.deepEqual(scope, [sha, run.mode, ref.bundle, ref.browser, ref.producer, dockDigest, digest]);
 const raw = fs.readFileSync(resolve('artifacts/131', pathSource, 'reference', 'report.json'));
 assert.equal(hash(raw), motionDigest);
 assert.equal(source.report, motionDigest);
 const metadata = JSON.parse(raw);
 const captured = metadata.runs.find(item => item.mode === run.mode);
 assert.ok(captured?.passed && captured.op === run.op && !captured.errors.length);
 assert.equal(metadata.sha, sha);
 assert.equal(metadata.bundle, ref.bundle);
 assert.equal(metadata.browser, ref.browser);
 assert.equal(metadata.producer, script('assembly-reference'));
 assert.equal(source.script, metadata.script);
 assert.equal(source.generator, script(pathSource));
 const {metadataHash, motions, sample, stock, motionCount, count, simplified, segments} = captured.display;
 assert.deepEqual([source.metadataHash, source.motions, source.sample, source.stock], [metadataHash, motions, sample, stock]);
 assert.deepEqual([oracle.motionCount, oracle.count, oracle.simplified, oracle.segments], [motionCount, count, simplified, segments]);
 assert.deepEqual([motionCount, count, simplified, segments], [8935, 8969, false, 8969]);
 assert.equal(source.stock, run.states[0].stock[4]);

 const sourcePaths = fs.readFileSync(join(root('inspector'), run.mode + '-paths.json'));
 assert.deepEqual(run.paths, {file: run.mode + '-paths.json', hash: source.pathsHash, jobHash: source.pathsHash,
  equalsJob: true, chains: 68, points: 10474, bytes: sourcePaths.length});
 assert.equal(hash(sourcePaths), source.pathsHash);
 assert.equal(source.pathsHash, run.states[0].project.paths);

 assert.equal(hash(get(run.mode + '-motion.bin')), oracle.inputHash);
 assert.deepEqual(categories, [104, 8831, 34]);
 assert.equal(categories.reduce((sum, value) => sum + value, 0), segments);
 assert.equal(oracle.bytes, 32 + 24 * segments);
 assert.equal(oracle.hash, packedDigest);
 const packed = get(stem + '.' + route + '.packed');
 assert.equal(packed.length, oracle.bytes);
 assert.equal(hash(packed), oracle.hash, run.mode + ' ' + route + ' packed vertices');
 return oracle;
}

// Reuse only the unsampled zero picker, time label and drawer boxes from a
// non-picking Dock state. The Inspector owns the current projection and revision.
function sceneFor(run, state) {
 const prior = dock.runs.find(r => r.mode === run.mode);
 const scene = prior.states.find(s => s.dock === state.dock && !s.picker.active);
 assert.ok(scene && scene.picker.handles.length === 18, state.state);
 assert.deepEqual(scene.screen, state.screen);
 for (const key of ['canvas', 'viewport', 'timeline']) assert.deepEqual(scene.nodes[key].box, state.nodes[key].box);
 assert.deepEqual(scene.clock, state.sim.clock);
 assert.deepEqual(scene.stock.slice(0, 2), state.stock.slice(0, 2));
 assert.deepEqual([scene.stock[3], scene.stock[2], scene.stock[6]], state.stock.slice(2));
 assert.equal(scene.project.paths, state.project.paths);
 if (state.state === 'stop') assert.equal(scene.shot.hash, state.shot.hash);
 return scene;
}

function expectedValues(state, scene, categories) {
 const {nodes, focus, project, stock, camera, sim, visibility} = state;
 const {clock, cursor, collision} = sim;
 const drawer = ['', 'tree', 'edit'].indexOf(state.dock);
 assert.ok(drawer === 0 || drawer === 2, state.state);
 assert.ok(state.identity.every(Boolean) && sim.paused && !sim.acknowledged);
 assert.deepEqual(collision.slice(0, 3), ['shank', 'stock', true]);
 assert.equal(clock[0], clock[1]);
 assert.deepEqual(clock.slice(3), [false, 0, true, true]);
 const [left, top] = scene.nodes.main.box;
 function local(node) {
  if (!node?.visible) return [-1, -1, -1, -1];
  const [x, y, width, height] = node.box;
  // Keep the real (possibly negative) local position of a scroll-clipped node.
  return [x - left, y - top, width, height];
 }
 const body = ['cad-app.tablet.has-assembly', 'cad-app.tablet.touch-narrow.has-assembly'].includes(focus.target);
 const control = inspectorFocus.indexOf(focus.control) + 1;
 assert.ok(body || control || focus.target === 'sim-progress', focus.target);
 const boxes = dockBoxes.flatMap(key => local(nodes[key] ?? scene.nodes[key]));
 const values = [
  drawer, +scene.picker.active, +(focus.target === 'pick-zero'), +(focus.target === 'sim-progress'), +body,
  ...boxes, ...scene.picker.handles.flatMap(local),
  ...camera.view, ...camera.projected.flat(), project.revision, project.edits, +project.dirty, project.version,
  clock[0], stock[0], stock[1], +sim.paused, +sim.acknowledged, cursor[0], ...cursor[1],
  collision[3], collision[4], +collision[2]
 ];
 assert.equal(values.length, 153);
 const {scroll, client} = nodes.scroll;
 values.push(+state.lightingOpen, +visibility.paths, +visibility.tool, +visibility.limits, +visibility.transparencyDisabled,
  control, +(control > 0 && focus.ring), scroll[1], scroll[3], client[1],
  ...inspectorBoxes.flatMap(key => local(drawer === 2 ? nodes[key] : null)),
  ...categories, +visibility.paths, +visibility.tool);
 assert.equal(values.length, 200);
 assert.ok(values.every(Number.isFinite));
 return values;
}

function compare(run, state, line, categories) {
 const scene = sceneFor(run, state);
 const fields = line.split('|');
 assert.equal(fields.length, 3);
 const [name, nums, description] = fields;
 assert.equal(name, state.state);
 const tokens = nums.split(' ');
 const values = tokens.map(Number);
 const expected = expectedValues(state, scene, categories);
 assert.equal(values.length, expected.length, name);
 assert.ok(tokens.every(Boolean) && values.every(Number.isFinite), name);
 const differences = [];
 for (const [i, value] of values.entries()) {
  if (value !== expected[i]) differences.push([i, expected[i], value]);
 }
 const labels = description.split('\t');
 assert.equal(labels.length, 10, name);
 const {warning} = state.sim;
 const texts = [[0, scene.nodes.time.text], [3, warning[5]], [4, state.nodes.play.text],
  [5, warning[1]], [6, warning[2]], [8, warning[6]]];
 for (const [i, text] of texts) {
  if (labels[i] !== text) differences.push(['text' + i, text, labels[i]]);
 }
 if (differences.length) console.log('DRIFT', run.mode, name, differences.length, differences.slice(0, 12));
 return {state: name, dockReference: scene.state, values, description, differences};
}

function image(run, state, stem, route) {
 const png = fs.readFileSync(join(root('inspector'), state.shot.file));
 assert.equal(hash(png), state.shot.hash);
 const source = PNG.sync.read(png);
 assert.deepEqual([source.width, source.height, 1], state.screen);
 assert.deepEqual(state.screen, [run.width, run.height, 1]);
 const bounds = workspace(run);
 assert.ok(bounds.every(Number.isInteger));
 const [x, y, width, height] = bounds;
 const out = new PNG({width, height});
 PNG.bitblt(source, out, x, y, width, height, 0, 0);
 const left = PNG.sync.write(out);
 const name = stem + '-' + state.state + '.' + route;
 return pair({ref: () => left, get, put, hash, PNG}, 'Inspector', name, {file: state.shot.file, hash: hash(left)});
}

function compareRuns() {
 const probe = process.argv.includes('--probe');
 // Pixel counts are evidence for review. Missing shots, state or data still fail.
 const exactPixels = process.argv.includes('--exact-pixels');
 const web = process.argv.includes('--web-samples');
 const route = web ? process.env.OFICINA_LIVE_BACKEND : 'native';
 assert.ok(web ? ['web', 'gl', 'absent'].includes(route) : route === 'native');
 const entries = [];
 for (const run of runs) {
  const stem = run.mode + '-inspector';
  assert.equal(get(stem + '.actions').toString(), actions(run));
  const {hash: packed, categories} = motionOracle(run, stem, route);
  const log = get(stem + '.' + route + '.txt').toString().replace(/\r?\n$/, '').split(/\r?\n/);
  const heights = web ? get(stem + '.' + route + '.sha256').toString() : hash(get(stem + '.native.bin'));
  assert.equal(log.length, run.states.length);
  const rows = [];
  for (const [i, state] of run.states.entries()) {
   assert.equal(heights, state.stock[4], state.state);
   const row = compare(run, state, log[i], categories);
   if (!probe && state.shot) row.shot = image(run, state, stem, route);
   rows.push(row);
  }
  if (!probe) assert.equal(rows.filter(row => row.shot).length, 5);
  entries.push({mode: run.mode, route, heights, packed, categories, rows});
  console.log(run.mode, route, 'inspector', rows.length, 'states', rows.reduce((n, row) => n + row.values.length, 0),
   'fields', rows.filter(row => row.shot).map(row => row.shot.different));
 }
 const rows = entries.flatMap(entry => entry.rows);
 if (!probe) {
  const report = {sha, flow: 'inspector', references: [digest, dockDigest], entries};
  put(['inspector', only || 'all', route].join('-') + '.json', JSON.stringify(report, null, 2) + '\n');
 }
 assert.equal(rows.filter(row => row.differences.length).length, 0, 'divergent states');
 if (!probe && exactPixels) assert.ok(rows.filter(row => row.shot).every(row => !row.shot.different), 'pixel differences');
}

if (process.argv.includes('--prepare')) {
 for (const run of runs) put(run.mode + '-inspector.actions', actions(run));
} else compareRuns();
