// @ts-check
// Replay finish inspection and verify each replacement stock at full precision.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {dirname, join, resolve} = require('node:path');
const {PNG} = require(join(dirname(require.resolve('playwright-core/package.json')), 'lib/utilsBundle.js'));
const pair = require('./viewport-pair.cjs');
const {dir, sha, hash} = require('./region-origin-surface-input.cjs');

const digests = {
 finish: '376921e6275a56734a2a6191a33056905da78d054f0be3e6f292b2bf82ac34ed',
 light: '5e3fcce96bc1572a4358a9147687b0f3a4ea838f624ce614297164879914e9b1',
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

const finish = reference('finish');
const light = reference('light');
const inspector = reference('inspector');
const dock = reference('dock');
for (const prior of [inspector, dock, light]) {
 assert.equal(prior.bundle, finish.bundle);
 assert.equal(prior.browser, finish.browser);
}
const only = process.env.OFICINA_ONLY;
const runs = finish.runs.filter(run => run.hasTouch && (!only || run.mode === only));
assert.ok(runs.length);

function linkedRun(source, run) {
 const prior = source.runs.find(item => item.mode === run.mode && item.op === run.op);
 assert.ok(prior?.passed && prior.hasTouch && !prior.errors.length);
 assert.deepEqual([prior.width, prior.height], [run.width, run.height]);
 return prior;
}

const qualityNames = ['standard', 'detail', 'finish'];
const states = ['stop', 'inspect-finish', 'quality-focus', 'return-detailed'];

function actions(run) {
 assert.ok(run.passed && run.op === 'parallel' && !run.errors.length);
 assert.deepEqual(run.reference, {report: digests.inspector, state: 'stop'});
 assert.deepEqual(run.states.map(row => row.state), states);
 assert.deepEqual(run.states.filter(row => row.shot).map(row => row.state), ['stop', 'inspect-finish', 'return-detailed']);
 assert.deepEqual(run.tape.map(event => [event.state, event.type, event.control, event.key ?? null]),
  [['inspect-finish', 'tap', 'inspect', null], ['quality-focus', 'key', 'inspect', 'Shift+Tab'],
   ['return-detailed', 'key', 'quality', 'ArrowUp']]);
 const [stop, inspected, focus, detailed] = run.states;
 const [left, top, width, height] = stop.nodes.main.box;
 assert.deepEqual([left, top, width, height], [0, 100, run.width, run.height - 130]);
 const center = run.tape[0].center;
 assert.ok(stop.nodes.inspect.visible && stop.nodes.inspect.hit && !stop.nodes.inspect.disabled);
 assert.deepEqual(center, stop.nodes.inspect.center);
 const x = center[0] - left;
 const y = center[1] - top;
 assert.ok(x >= 0 && y >= 0 && x < width && y < height);
 const observed = (row, target, type) => row.events.filter(event => event.trusted && event.type === type && event.target === target);
 const down = observed(inspected, 'sim-inspect', 'pointerdown');
 assert.deepEqual(down.map(event => [event.pointer, event.point]), [['touch', center]]);
 const click = observed(inspected, 'sim-inspect', 'click');
 assert.deepEqual(click.map(event => [event.phase, event.pointer, event.stockQuality]), [
  ['capture', 'touch', 'detail'], ['bubble', 'touch', 'finish']
 ]);
 assert.deepEqual([click[0].clock.time, click[1].clock.time, click[1].clock.target], [stop.clock.time, 0, stop.clock.duration]);
 assert.deepEqual([click[1].revision, click[1].cameraEdits], [stop.project.revision + 1, stop.project.edits + 1]);
 assert.deepEqual(observed(focus, 'sim-inspect', 'keydown').filter(event => event.key === 'Tab').map(event => event.shift), [true]);
 assert.deepEqual(observed(focus, 'sim-quality', 'keyup').filter(event => event.key === 'Tab').map(event => event.shift), [true]);
 assert.deepEqual(observed(detailed, 'sim-quality', 'keydown').map(event => event.key), ['ArrowUp']);
 const change = observed(detailed, 'sim-quality', 'change');
 assert.deepEqual(change.map(event => [event.phase, event.stockQuality]), [['capture', 'finish'], ['bubble', 'detail']]);
 assert.deepEqual([change[0].clock.time, change[1].clock.time, change[1].clock.target], [inspected.clock.time, 0, inspected.clock.time]);
 assert.deepEqual(run.transitions, {finishTarget: click[1].clock.target, detailedTarget: change[1].clock.target,
  finishStop: [inspected.clock.time, inspected.clock.paused], detailedStop: [detailed.clock.time, detailed.clock.paused]});
 assert.deepEqual(run.states.map(row => row.clock.paused), [true, true, true, false]);
 assert.deepEqual(run.states.map(row => row.alert.level), ['collision', 'collision', 'collision', 'near']);
 assert.deepEqual(run.states.map(row => row.identity.previous), [
  [true, true, true], [false, false, false], [true, true, true], [false, false, false]
 ]);
 assert.deepEqual(run.states.map(row => row.project.revision), [4, 5, 5, 6]);
 assert.deepEqual(run.states.map(row => row.project.edits), [0, 1, 1, 1]);
 assert.deepEqual(run.states.map(row => row.quality.choice), ['detail', 'finish', 'finish', 'detail']);
 assert.deepEqual(run.states.map(row => row.stock.heights.length), [82944, 331776, 331776, 82944]);
 assert.deepEqual(run.states.map(row => row.focus.target), ['sim-progress', 'sim-inspect', 'sim-quality', 'sim-quality']);
 assert.equal(inspected.stock.heights.hash, focus.stock.heights.hash);
 assert.equal(stop.stock.initial.hash, detailed.stock.initial.hash);
 assert.notEqual(stop.stock.heights.hash, detailed.stock.heights.hash);
 return ['stop', 'inspect-finish tap ' + x + ' ' + y, 'quality-focus key Shift+Tab', 'return-detailed key ArrowUp', ''].join('\n');
}

// Both layouts share the pinned Inspector motion input and the real upload oracle.
function motion(run, stem, route, sourceRun) {
 const oracle = JSON.parse(get(run.mode + '-motion-oracle.json'));
 const {source, categories, bytes} = oracle;
 assert.deepEqual([source.sha, source.mode, source.bundle, source.browser, source.producer],
  [sha, run.mode, finish.bundle, finish.browser, finish.producer]);
 assert.deepEqual([source.report, source.dockHash, source.inspectorHash], [digests.motion, digests.dock, digests.inspector]);
 assert.equal(source.pathsHash, sourceRun.paths.hash);
 assert.equal(source.pathsHash, run.states[0].project.paths);
 assert.equal(source.stock, run.states[0].stock.heights.hash);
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

function stockFile(run, state, kind) {
 const entry = state.stock[kind];
 const candidate = entry.file ?? run.states.find(row => row.stock[kind].file && row.stock[kind].hash === entry.hash)?.stock[kind].file;
 assert.ok(candidate, state.state + ' ' + kind);
 const raw = fs.readFileSync(join(root('finish'), candidate));
 assert.equal(entry.type, 'Float64Array');
 assert.equal(entry.length, state.stock.size[0] * state.stock.size[1]);
 assert.equal(entry.bytes, entry.length * 8);
 assert.equal(raw.length, entry.bytes);
 assert.equal(hash(raw), entry.hash, candidate);
 return raw;
}

function expected(run, state, lightRun) {
 const {nodes, clock, stock, camera, project, flags, focus, hit, appearance} = state;
 assert.ok(clock.active && clock.panel && !clock.playing && !clock.raf && !clock.acknowledged);
 assert.equal(clock.time, clock.target);
 assert.ok(state.identity.result && state.identity.model && state.identity.mount);
 assert.equal(state.display, null);
 assert.deepEqual(hit.slice(0, 2), ['shank', 'stock']);
 assert.equal(clock.paused, hit[2]);
 assert.equal(state.quality.choice, stock.quality);
 assert.equal(stock.region, '');
 assert.equal(Number(nodes.progress.value), 26);
 const initial = stockFile(run, state, 'initial');
 stockFile(run, state, 'heights');
 let max = -Infinity;
 for (let offset = 0; offset < initial.length; offset += 8) max = Math.max(max, initial.readDoubleLE(offset));
 assert.ok(Number.isFinite(max));
 const [left, top] = nodes.main.box;
 function rect(key, height) {
  const node = nodes[key];
  if (!node.visible) return [-1, -1, -1, -1];
  const [x, y, w, h] = node.box;
  return [x - left, y - top, w, height ?? h];
 }
 const inspectFocus = focus.target === 'sim-inspect';
 const qualityFocus = focus.target === 'sim-quality';
 const quality = qualityNames.indexOf(stock.quality);
 assert.ok(quality >= 0);
 const lightState = lightRun.states.find(row => JSON.stringify(row.light.appearance) === JSON.stringify(appearance));
 assert.ok(lightState, state.state + ' lighting uniforms');
 assert.equal(appearance.material, 'default');
 assert.equal(lightState.uniforms.length, 5);
 const values = [
  clock.time, clock.target, clock.duration, +clock.playing, +clock.paused, +clock.acknowledged, state.index, ...state.position,
  +hit[2], hit[3], hit[4], ...stock.size, ...stock.pitch, ...stock.origin, stock.boundsZ[0], max,
  stock.revision, stock.removed, quality, Number(nodes.progress.value), project.revision, project.edits, +project.dirty,
  project.version, +flags.tool, +flags.paths, +flags.limits, +flags.holder, +flags.holderDisabled, 0,
  +(appearance.lighting === 'raking'), Number(nodes.angle.value), Number(nodes.contrast.value),
  +inspectFocus, +(inspectFocus && focus.ring), +qualityFocus, +(qualityFocus && focus.ring), ...nodes.scroll.scroll,
  ...rect('inspect'), ...rect('quality'), ...rect('region'), ...rect('warning', 52.59375),
  ...camera.view, ...camera.projected.flat(), ...lightState.uniforms
 ];
 assert.equal(values.length, 78);
 assert.ok(values.every(Number.isFinite));
 return values;
}

function compare(line, run, state, lightRun) {
 const parts = line.split('|');
 assert.equal(parts.length, 3);
 const [name, vector, description] = parts;
 assert.equal(name, state.state);
 const tokens = vector.split(' ');
 const actual = tokens.map(Number);
 assert.ok(tokens.every(Boolean) && actual.every(Number.isFinite), name);
 const values = expected(run, state, lightRun);
 assert.equal(actual.length, values.length, name);
 const differences = [];
 for (const [i, value] of actual.entries()) {
  if (value !== values[i]) differences.push([i, values[i], value]);
 }
 const labels = description.split('\t');
 assert.equal(labels.length, 11, name);
 const {nodes, alert, clock} = state;
 const percent = (clock.time / clock.duration * 100).toFixed(1) + '%';
 const texts = [[0, nodes.time.text], [1, nodes.position.text], [2, nodes.volume.text], [3, nodes.state.text],
  [4, nodes.play.text], [5, alert.title], [6, alert.hit], [7, percent], [8, alert.contact], [10, nodes.detail.text]];
 for (const [i, text] of texts) {
  if (labels[i] !== text) differences.push(['text' + i, text, labels[i]]);
 }
 if (differences.length) console.log('DRIFT', run.mode, name, differences.length, differences.slice(0, 15));
 return {state: name, values: actual, description, differences};
}

function image(state, stem, route) {
 const png = fs.readFileSync(join(root('finish'), state.shot.file));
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
 const output = pair({ref: () => left, get, put, hash, PNG}, 'Finish', name, {file: state.shot.file, hash: hash(left)});
 return {...output, differentFraction: output.different / (width * height)};
}

if (process.argv.includes('--prepare')) {
 for (const run of runs) {
  const tape = actions(run);
  const lightRun = linkedRun(light, run);
  for (const state of run.states) expected(run, state, lightRun);
  put(run.mode + '-finish.actions', tape);
  console.log(run.mode, tape.trimEnd().split('\n').length, hash(tape));
 }
} else {
 const probe = process.argv.includes('--probe');
 const web = process.argv.includes('--web-samples');
 const route = web ? process.env.OFICINA_LIVE_BACKEND : 'native';
 assert.ok(web ? ['web', 'gl', 'absent'].includes(route) : route === 'native');
 const entries = [];
 for (const run of runs) {
  const stem = run.mode + '-finish';
  const lightRun = linkedRun(light, run);
  const sourceRun = linkedRun(inspector, run);
  const dockRun = linkedRun(dock, run);
  assert.equal(get(stem + '.actions').toString(), actions(run));
  motion(run, stem, route, sourceRun);
  assert.equal(run.states[0].stock.heights.hash, dockRun.states[0].stock.at(-1));
  const logs = get(stem + '.' + route + '.txt').toString().replace(/\r?\n$/, '').split(/\r?\n/);
  assert.equal(logs.length, run.states.length);
  const rows = run.states.map((state, i) => {
   const prefix = stem + '-' + state.state + '.' + route;
   const buffer = get(prefix + (web ? '.sha256' : '.bin'));
   if (!web) assert.equal(buffer.length, state.stock.heights.bytes, state.state);
   const heights = web ? buffer.toString() : hash(buffer);
   assert.equal(heights, state.stock.heights.hash, state.state);
   const row = {heights, ...compare(logs[i], run, state, lightRun)};
   if (!probe && state.shot) row.shot = image(state, stem, route);
   return row;
  });
  if (!probe) assert.equal(rows.filter(row => row.shot).length, 3);
  entries.push({mode: run.mode, route, packed: digests.packed, rows});
  console.log(run.mode, route, 'finish', rows.length, 'states', rows.filter(row => row.shot).map(row => row.shot.different));
 }
 if (!probe) {
  const report = {sha, flow: 'finish', references: Object.values(digests), entries};
  put(['finish', only || 'all', route].join('-') + '.json', JSON.stringify(report, null, 2) + '\n');
 }
 assert.equal(entries.flatMap(entry => entry.rows).filter(row => row.differences.length).length, 0, 'divergent states');
}
