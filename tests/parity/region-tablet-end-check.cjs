// @ts-check
// Replay final-result seeks from collision and proximity using the frozen tablet tape.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {dirname, join, resolve} = require('node:path');
const {PNG} = require(join(dirname(require.resolve('playwright-core/package.json')), 'lib/utilsBundle.js'));
const pair = require('./viewport-pair.cjs');
const {dir, sha, hash} = require('./region-origin-surface-input.cjs');

const digests = {
 end: '3f8e31b7dc9f6bd328c686cef8529de9df075192acb44d3c9193fbdb6c37568e',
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

const end = reference('end');
const finish = reference('finish');
const light = reference('light');
const inspector = reference('inspector');
const dock = reference('dock');
for (const prior of [inspector, dock, light, finish]) {
 assert.equal(prior.bundle, end.bundle);
 assert.equal(prior.browser, end.browser);
}
const only = process.env.OFICINA_ONLY;
const runs = end.runs.filter(run => run.hasTouch && (!only || run.mode === only));
assert.ok(runs.length);

function linkedRun(source, run) {
 const prior = source.runs.find(item => item.mode === run.mode && item.op === run.op);
 assert.ok(prior?.passed && prior.hasTouch && !prior.errors.length);
 assert.deepEqual([prior.width, prior.height], [run.width, run.height]);
 return prior;
}

const qualityNames = ['standard', 'detail', 'finish'];
const sequence = [
 ['end-bottom', 'wheel', 'scroll', null], ['end-tap', 'tap', 'end', null],
 ['end-key-bottom', 'wheel', 'scroll', null], ['end-key', 'key', 'end', 'Enter'],
 ['inspect-finish', 'tap', 'inspect', null], ['quality-focus', 'key', 'inspect', 'Shift+Tab'],
 ['return-detailed', 'key', 'quality', 'ArrowUp'], ['near-bottom', 'wheel', 'scroll', null],
 ['near-end', 'tap', 'end', null]
];

function actions(run, prior) {
 assert.ok(run.passed && run.op === 'parallel' && !run.errors.length);
 assert.deepEqual(run.reference, {report: digests.finish, states: prior.states.map(row => row.state)});
 assert.deepEqual(run.states.map(row => row.state), ['stop', ...sequence.map(row => row[0])]);
 assert.ok(run.states.every(row => row.shot));
 assert.deepEqual(run.tape.map(entry => [entry.state, entry.type, entry.control, entry.key ?? null]), sequence);
 const stop = run.states[0];
 const [left, top, width, height] = stop.nodes.main.box;
 assert.deepEqual([left, top, width, height], [0, 100, run.width, run.height - 130]);
 const lines = ['stop'];
 for (const [i, action] of run.tape.entries()) {
  const {state, type, control, key, center, delta} = action;
  const before = run.states[i];
  const after = run.states[i + 1];
  const node = before.nodes[control];
  assert.deepEqual(center, node.center, state);
  const events = after.events.filter(event => event.trusted && event.phase === 'capture');
  const target = action.selector.slice(1);
  assert.equal(action.selector, run.selectors[control], state);
  const reference = prior.states.find(row => row.state === state);
  if (reference) {
   for (const field of ['appearance', 'quality', 'project', 'hit', 'position', 'flags', 'alert', 'camera']) {
    assert.deepEqual(after[field], reference[field], state + ' ' + field);
   }
   for (const key of ['time', 'target', 'paused', 'duration']) assert.equal(after.clock[key], reference.clock[key]);
   assert.equal(after.stock.heights.hash, reference.stock.heights.hash, state);
  }
  if (type === 'key') {
   assert.equal(before.focus.target, target, state);
   const domKey = key === 'Shift+Tab' ? 'Tab' : key;
   const keydown = events.filter(event => event.type === 'keydown' && event.key === domKey);
   assert.deepEqual(keydown.map(event => [event.target, event.shift]), [[target, key === 'Shift+Tab']], state);
   lines.push([state, type, key].join(' '));
  } else {
   assert.ok(node.visible && node.hit && !node.disabled, state);
   const [x, y] = [center[0] - left, center[1] - top];
   assert.ok(x >= 0 && y >= 0 && x < width && y < height, state);
   if (type === 'wheel') {
    assert.deepEqual(delta, [0, 800]);
    assert.deepEqual(events.filter(event => event.type === 'wheel').map(event => event.delta), [[...delta, 0]], state);
    assert.ok(after.nodes.end.hit && after.nodes.note.hit);
    lines.push([state, type, x, y, delta[1]].join(' '));
   } else {
    assert.equal(type, 'tap');
    const down = events.filter(event => event.type === 'pointerdown');
    assert.deepEqual(down.map(event => [event.target, event.pointer, event.point]), [[target, 'touch', center]], state);
    lines.push([state, type, x, y].join(' '));
   }
  }
  if (control === 'end') {
   const clicks = after.events.filter(event => event.trusted && event.type === 'click' && event.target === 'sim-end');
   assert.deepEqual(clicks.map(event => event.phase), ['capture', 'bubble']);
   assert.equal(clicks[0].clock.time, before.clock.time);
   assert.equal(clicks[1].clock.target, stop.clock.duration);
   assert.equal(after.focus.target, 'sim-end');
   assert.equal(after.focus.ring, type === 'key');
   assert.equal(after.nodes.scroll.scroll[0], 250);
   assert.deepEqual(after.project, before.project);
   assert.deepEqual(after.identity.previous, [true, true, true]);
   assert.deepEqual(after.flags, before.flags);
   assert.deepEqual(after.appearance, before.appearance);
  }
 }
 const byState = name => run.states.find(row => row.state === name);
 const [near, last] = [byState('return-detailed'), byState('near-end')];
 assert.equal(near.alert.level, 'near');
 assert.equal(last.alert.level, 'collision');
 assert.ok(!near.clock.paused && last.clock.paused && last.clock.time > near.clock.time);
 assert.equal(last.stock.revision, near.stock.revision + 1);
 assert.equal(last.stock.heights.hash, stop.stock.heights.hash);
 assert.notEqual(last.hit[3], stop.hit[3]);
 assert.deepEqual(run.transitions, {finish: byState('inspect-finish').clock.time, near: near.clock.time,
  end: last.clock.time, endTarget: stop.clock.duration});
 assert.equal(new Set(run.states.map(row => row.nodes.note.text)).size, 1);
 assert.ok(stop.nodes.note.text);
 return lines.join('\n') + '\n';
}

// Both layouts share the pinned Inspector motion input and the real upload oracle.
function motion(run, stem, route, sourceRun) {
 const oracle = JSON.parse(get(run.mode + '-motion-oracle.json'));
 const {source, categories, bytes} = oracle;
 assert.deepEqual([source.sha, source.mode, source.bundle, source.browser, source.producer],
  [sha, run.mode, end.bundle, end.browser, end.producer]);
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
 const raw = fs.readFileSync(join(root('end'), candidate));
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
 const endFocused = focus.target === 'sim-end';
 for (const key of ['region', 'quality', 'warning', 'end', 'note']) {
  assert.ok(nodes[key].visible && nodes[key].box.slice(2).every(value => value > 0), state.state + ' ' + key);
 }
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
 values.push(+endFocused, +(endFocused && focus.ring), ...rect('end'), ...rect('note'));
 assert.equal(values.length, 88);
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
 assert.equal(labels.length, 12, name);
 const {nodes, alert, clock} = state;
 const percent = (clock.time / clock.duration * 100).toFixed(1) + '%';
 const texts = [[0, nodes.time.text], [1, nodes.position.text], [2, nodes.volume.text], [3, nodes.state.text],
  [4, nodes.play.text], [5, alert.title], [6, alert.hit], [7, percent], [8, alert.contact], [10, nodes.detail.text], [11, nodes.note.text]];
 for (const [i, text] of texts) {
  if (labels[i] !== text) differences.push(['text' + i, text, labels[i]]);
 }
 if (differences.length) console.log('DRIFT', run.mode, name, differences.length, differences.slice(0, 15));
 return {state: name, values: actual, description, differences};
}

function image(state, stem, route) {
 const png = fs.readFileSync(join(root('end'), state.shot.file));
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
 const output = pair({ref: () => left, get, put, hash, PNG}, 'End', name, {file: state.shot.file, hash: hash(left)});
 return {...output, differentFraction: output.different / (width * height)};
}

if (process.argv.includes('--prepare')) {
 for (const run of runs) {
  const tape = actions(run, linkedRun(finish, run));
  const lightRun = linkedRun(light, run);
  for (const state of run.states) expected(run, state, lightRun);
  put(run.mode + '-end.actions', tape);
  console.log(run.mode, tape.trimEnd().split('\n').length, hash(tape));
 }
} else {
 const probe = process.argv.includes('--probe');
 const web = process.argv.includes('--web-samples');
 const route = web ? process.env.OFICINA_LIVE_BACKEND : 'native';
 assert.ok(web ? ['web', 'gl', 'absent'].includes(route) : route === 'native');
 const entries = [];
 for (const run of runs) {
  const stem = run.mode + '-end';
  const lightRun = linkedRun(light, run);
  const sourceRun = linkedRun(inspector, run);
  const dockRun = linkedRun(dock, run);
  assert.equal(get(stem + '.actions').toString(), actions(run, linkedRun(finish, run)));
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
  if (!probe) assert.equal(rows.filter(row => row.shot).length, 10);
  entries.push({mode: run.mode, route, packed: digests.packed, rows});
  console.log(run.mode, route, 'end', rows.length, 'states', rows.filter(row => row.shot).map(row => row.shot.different));
 }
 if (!probe) {
  const report = {sha, flow: 'end', references: Object.values(digests), entries};
  put(['end', only || 'all', route].join('-') + '.json', JSON.stringify(report, null, 2) + '\n');
 }
 assert.equal(entries.flatMap(entry => entry.rows).filter(row => row.differences.length).length, 0, 'divergent states');
}
