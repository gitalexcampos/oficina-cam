// @ts-check
// Replay the isolated tablet lighting controls and check their effect on the rendered scene.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {dirname, join, resolve} = require('node:path');
const {PNG} = require(join(dirname(require.resolve('playwright-core/package.json')), 'lib/utilsBundle.js'));
const pair = require('./viewport-pair.cjs');
const {dir, sha, hash} = require('./region-origin-surface-input.cjs');

const digests = {
 light: '5e3fcce96bc1572a4358a9147687b0f3a4ea838f624ce614297164879914e9b1',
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

const light = reference('light');
const holder = reference('holder');
const inspector = reference('inspector');
const dock = reference('dock');
for (const prior of [inspector, dock, holder]) {
 assert.equal(prior.bundle, light.bundle);
 assert.equal(prior.browser, light.browser);
}
const only = process.env.OFICINA_ONLY;
const runs = light.runs.filter(run => run.hasTouch && (!only || run.mode === only));
assert.ok(runs.length);

function linkedRun(source, run) {
 const prior = source.runs.find(item => item.mode === run.mode && item.op === run.op);
 assert.ok(prior?.passed && prior.hasTouch && !prior.errors.length);
 assert.deepEqual([prior.width, prior.height], [run.width, run.height]);
 return prior;
}

const editControls = ['mode', 'angle', 'contrast'];
const renderedPairs = [
 ['mode', 'focus-mode', 'raking'],
 ['direction', 'focus-angle', 'angle-step'],
 ['contrast', 'contrast-min', 'contrast-max']
];

function actions(run) {
 assert.ok(run.passed && run.op === 'parallel' && !run.errors.length);
 assert.equal(run.states.length, 38);
 assert.equal(run.states[0].state, 'stop');
 assert.deepEqual(run.reference, {report: digests.inspector, state: 'stop'});
 assert.deepEqual(run.states.filter(state => state.shot).map(state => state.state),
  ['stop', 'studio-open', 'raking', 'contrast-min', 'folded']);
 assert.deepEqual(run.tape.map(event => event.state), run.states.slice(1).map(state => state.state));
 const [left, top, width, height] = run.states[0].nodes.main.box;
 assert.deepEqual([left, top, width, height], [0, 100, run.width, run.height - 130]);
 function local([x, y]) {
  const point = [x - left, y - top];
  assert.ok(point[0] >= 0 && point[0] < width && point[1] >= 0 && point[1] < height);
  return point;
 }

 const base = run.states[0];
 const lines = ['stop'];
 let revision = base.project.revision;
 for (const [i, action] of run.tape.entries()) {
  const {state, type, center, control, key, delta, points} = action;
  const before = run.states[i];
  const after = run.states[i + 1];
  const start = before.nodes[control];
  assert.deepEqual(center, start.center, state);
  const events = after.events.filter(event => event.trusted);
  const inputs = events.filter(event => event.type === 'input');
  const changes = editControls.filter(field => before.light[field] !== after.light[field]);
  assert.deepEqual(changes, inputs.length ? [control] : [], state + ' changes');
  assert.equal(inputs.length, type === 'drag' ? 4 : changes.length, state + ' input count');
  assert.ok(inputs.every(input => input.control === control), state);
  if (inputs.length) assert.equal(inputs.at(-1).value, String(after.light[control]), state + ' value');
  revision += inputs.length;
  assert.deepEqual(after.project, {...base.project, revision}, state);
  assert.deepEqual(after.sim, base.sim, state);
  assert.deepEqual(after.stock, base.stock, state);
  assert.deepEqual(after.identity, base.identity, state);
  assert.deepEqual(after.camera.view, base.camera.view, state);
  if (after.dock === 'edit') assert.deepEqual(after.camera, base.camera, state);
  assert.equal(after.light.angleText, after.light.angle + '°', state);
  assert.equal(after.light.contrastText, after.light.contrast + '%', state);
  if (type !== 'key') assert.ok(start.visible && start.hit[4][0], state);
  const clicks = events.filter(event => event.type === 'click').map(event => event.control);

  if (type === 'wheel') {
   const wheels = events.filter(event => event.type === 'wheel');
   assert.deepEqual(wheels.map(event => [event.insideScroll, event.delta]), [[true, [...delta, 0]]], state);
   assert.equal(delta[0], 0);
   assert.deepEqual(clicks, [], state);
   lines.push([state, type, ...local(center), delta[1]].join(' '));
  } else if (type === 'key') {
   assert.equal(before.focus.control, control, state);
   const domKey = key === 'Shift+Tab' ? 'Tab' : key;
   const keys = events.filter(event => event.type === 'keydown' && event.key === domKey);
   assert.deepEqual(keys.map(event => [event.control, event.shift]), [[control, key === 'Shift+Tab']], state);
   const up = events.filter(event => event.type === 'keyup' && event.key === domKey);
   assert.deepEqual(up.map(event => event.shift), [key === 'Shift+Tab'], state);
   lines.push([state, type, key].join(' '));
  } else if (type === 'drag') {
   assert.equal(points.length, 4);
   const drag = events.filter(event => event.pointer === 'touch' &&
    ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'].includes(event.type));
   const sequence = ['pointerdown', 'pointermove', 'pointermove', 'pointermove', 'pointerup'];
   const positions = [...points, points.at(-1)].map(point => point.map(Math.fround));
   assert.deepEqual(drag.map(event => [event.type, event.control, event.point]),
    sequence.map((kind, step) => [kind, control, positions[step]]), state);
   lines.push([state, type, ...points.flatMap(local)].join(' '));
  } else {
   assert.equal(type, 'tap');
   const down = events.filter(event => event.type === 'pointerdown');
   assert.deepEqual(down.map(event => [event.pointer, event.control, event.point]), [['touch', control, center]], state);
   assert.deepEqual(clicks, control === 'contrast' ? [] : [control], state);
   lines.push([state, type, ...local(center)].join(' '));
  }
 }
 const last = run.states.at(-1);
 assert.deepEqual(last.light, base.light);
 assert.equal(last.nodes.scroll.scroll[0], base.nodes.scroll.scroll[0]);
 for (const [, from, to] of renderedPairs) {
  assert.notEqual(run.states.find(state => state.state === from).frame[2], run.states.find(state => state.state === to).frame[2]);
 }
 return lines.join('\n') + '\n';
}

// Both layouts share the pinned Inspector motion input and the real upload oracle.
function motion(run, stem, route, sourceRun) {
 const oracle = JSON.parse(get(run.mode + '-motion-oracle.json'));
 const {source, categories, bytes} = oracle;
 assert.deepEqual([source.sha, source.mode, source.bundle, source.browser, source.producer],
  [sha, run.mode, light.bundle, light.browser, light.producer]);
 assert.deepEqual([source.report, source.dockHash, source.inspectorHash], [digests.motion, digests.dock, digests.inspector]);
 assert.equal(source.pathsHash, sourceRun.paths.hash);
 assert.equal(source.pathsHash, run.states[0].project.paths);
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
const holderBoxes = ['holder', 'holderLabel'];
const labelsFromPause = (state, stop) => [
 [0, state.nodes.time.text], [3, stop.sim.warning[5]], [4, state.nodes.play.text], [5, state.sim.warning[1]],
 [6, state.sim.warning[2]], [8, state.sim.warning[6]]
];

function expected(state, dockState, inspectorStop, holderRun, categories) {
 const {nodes, project, sim, focus, stock, camera} = state;
 const {clock, collision, cursor} = sim;
 assert.ok(dockState && !dockState.picker.active && dockState.picker.handles.length === 18);
 assert.deepEqual(state.screen, dockState.screen);
 for (const key of ['clock', 'cursor', 'collision', 'warning']) assert.deepEqual(sim[key], inspectorStop.sim[key]);
 assert.deepEqual(stock, inspectorStop.stock);
 assert.equal(sim.paused, true);
 assert.equal(sim.acknowledged, false);
 assert.ok(state.identity.every(Boolean));
 const [left, top] = nodes.main.box;
 const open = state.dock === 'edit';
 assert.ok(open || state.dock === '');
 const readonly = holderRun.states[0].visibility;
 assert.deepEqual([sim.paths, sim.tool], [readonly.paths, readonly.tool]);

 // Reuse only unsampled label/control boxes. Move them with the scroll origin,
 // using the same open/closed disclosure for the label inside its content.
 const linked = holderRun.states.find(row => row.dock === 'edit' && row.lightingOpen === state.lightingOpen);
 assert.ok(linked, state.state);
 function local(key) {
  const live = nodes[key];
  if (live) return rect(live, 0);
  const old = linked.nodes[key];
  const dy = nodes.scroll.box[1] - linked.nodes.scroll.box[1] + linked.nodes.scroll.scroll[1] - nodes.scroll.scroll[0];
  return rect(old, dy);
 }
 function rect(node, dy = 0) {
  if (!node?.visible) return [-1, -1, -1, -1];
  const [x, y, w, h] = node.box;
  return [x - left, y - top + dy, w, h];
 }

 const inspectorFocus = ['paths', 'lighting', 'tool', 'holder'].indexOf(focus.control) + 1;
 const lightFocus = editControls.indexOf(focus.control) + 1;
 const body = ['cad-app.tablet.has-assembly', 'cad-app.tablet.touch-narrow.has-assembly'].includes(focus.target);
 assert.ok(body || inspectorFocus || lightFocus || focus.target === 'sim-progress', focus.target);
 const fields = [
  open ? 2 : 0, +dockState.picker.active, 0, +(focus.target === 'sim-progress'), +body,
  ...dockBoxes.flatMap(key => rect(nodes[key] ?? dockState.nodes[key])), ...dockState.picker.handles.flatMap(node => rect(node)),
  ...camera.view, ...camera.projected.flat(), project.revision, project.edits, +project.dirty, project.version,
  clock[0], stock[0], stock[1], +sim.paused, +sim.acknowledged, cursor[0], ...cursor[1], collision[3], collision[4], +collision[2]
 ];
 assert.equal(fields.length, 153);
 fields.push(+state.lightingOpen, +sim.paths, +sim.tool, +readonly.limits,
  +readonly.holderDisabled, inspectorFocus, +(inspectorFocus > 0 && focus.ring), ...nodes.scroll.scroll,
  ...inspectorBoxes.flatMap(key => open ? local(key) : [-1, -1, -1, -1]),
  ...categories, +sim.paths, +sim.tool, +readonly.holder, +(readonly.holder && sim.tool),
  ...holderBoxes.flatMap(key => open ? local(key) : [-1, -1, -1, -1]));
 assert.equal(fields.length, 210);

 assert.equal(state.uniforms.length, 5);
 assert.ok(state.uniforms.every(value => value === Math.fround(value)));
 assert.ok(['studio', 'raking'].includes(state.light.mode));
 fields.push(+(state.light.mode === 'raking'), state.light.angle, state.light.contrast, lightFocus, +(lightFocus > 0 && focus.ring),
  ...editControls.flatMap(key => rect(open && state.lightingOpen ? nodes[key] : null)), ...state.uniforms);
 assert.equal(fields.length, 232);
 assert.ok(fields.every(Number.isFinite));
 return fields;
}

function compare(line, state, dockState, stop, holderRun, categories) {
 const fields = line.split('|');
 assert.equal(fields.length, 3);
 const [name, nums, description] = fields;
 assert.equal(name, state.state);
 const tokens = nums.split(' ');
 const actual = tokens.map(Number);
 assert.ok(tokens.every(Boolean) && actual.every(Number.isFinite), name);
 const values = expected(state, dockState, stop, holderRun, categories);
 assert.equal(actual.length, values.length, name);
 const differences = [];
 for (const [i, value] of actual.entries()) {
  if (value !== values[i]) differences.push([i, values[i], value]);
 }
 const labels = description.split('\t');
 assert.equal(labels.length, 10, name);
 for (const [i, text] of labelsFromPause(state, stop)) {
  if (labels[i] !== text) differences.push(['text' + i, text, labels[i]]);
 }
 if (differences.length) console.log('DRIFT', name, differences.length, differences.slice(0, 12));
 return {state: name, values: actual, description, differences};
}

function image(state, stem, route) {
 const png = fs.readFileSync(join(root('light'), state.shot.file));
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
 const output = pair({ref: () => left, get, put, hash, PNG}, 'Light', name, {file: state.shot.file, hash: hash(left)});
 return {...output, differentFraction: output.different / (width * height)};
}

// Compare the candidate with itself at fixed camera and material. The central
// canvas crop omits the inspector, its keyboard focus, and peripheral overlays.
function effects(run, stem, route) {
 return renderedPairs.map(([effect, first, second]) => {
  const a = run.states.find(state => state.state === first);
  const b = run.states.find(state => state.state === second);
  assert.deepEqual(a.camera, b.camera);
  assert.deepEqual(a.sim, b.sim);
  assert.deepEqual(a.stock, b.stock);
  assert.deepEqual(a.nodes.canvas.box, b.nodes.canvas.box);
  const originals = [first, second].map(name => PNG.sync.read(get(stem + '-' + name + '.' + route + '.png')));
  const [left, top, width, height] = a.nodes.main.box;
  for (const data of originals) assert.deepEqual([data.width, data.height], [width, height]);
  const [x, y, w, h] = a.nodes.canvas.box;
  const area = [Math.ceil(x - left + .28 * w), Math.ceil(y - top + .30 * h), Math.floor(.44 * w), Math.floor(.36 * h)];
  const [offsetX, offsetY, cropWidth, cropHeight] = area;
  const crops = originals.map(source => {
   const crop = new PNG({width: cropWidth, height: cropHeight});
   PNG.bitblt(source, crop, ...area, 0, 0);
   return crop.data;
  });
  let different = 0;
  for (let i = 0; i < crops[0].length; i += 4) {
   const a = crops[0].readUInt32LE(i) & 0x00ffffff;
   const b = crops[1].readUInt32LE(i) & 0x00ffffff;
   if (a !== b) different++;
  }
  assert.ok(offsetX >= 0 && offsetY >= 0);
  return {effect, states: [first, second], area, different, fraction: different / (cropWidth * cropHeight),
   hashes: crops.map(data => hash(data)), legacyFrames: [a.frame[2], b.frame[2]]};
 });
}

if (process.argv.includes('--prepare')) {
 for (const run of runs) {
  const tape = actions(run);
  put(run.mode + '-light.actions', tape);
  console.log(run.mode, tape.trimEnd().split('\n').length, hash(tape));
 }
} else {
 const probe = process.argv.includes('--probe');
 const web = process.argv.includes('--web-samples');
 const route = web ? process.env.OFICINA_LIVE_BACKEND : 'native';
 assert.ok(web ? ['web', 'gl', 'absent'].includes(route) : route === 'native');
 const entries = [];
 for (const run of runs) {
  const stem = run.mode + '-light';
  const inspectorRun = linkedRun(inspector, run);
  const dockRun = linkedRun(dock, run);
  const holderRun = linkedRun(holder, run);
  assert.equal(get(stem + '.actions').toString(), actions(run));
  const categories = motion(run, stem, route, inspectorRun);
  const heights = web ? get(stem + '.' + route + '.sha256').toString() : hash(get(stem + '.native.bin'));
  const logs = get(stem + '.' + route + '.txt').toString().replace(/\r?\n$/, '').split(/\r?\n/);
  assert.equal(logs.length, run.states.length);
  const rows = run.states.map((state, i) => {
   assert.equal(heights, state.stock.at(-1), state.state);
   const dockState = dockRun.states.find(item => item.dock === state.dock && !item.picker.active);
   const row = compare(logs[i], state, dockState, inspectorRun.states[0], holderRun, categories);
   if (!probe && state.shot) row.shot = image(state, stem, route);
   return row;
  });
  const rendered = probe ? [] : effects(run, stem, route);
  if (!probe) assert.equal(rows.filter(row => row.shot).length, 5);
  entries.push({mode: run.mode, route, heights, packed: digests.packed, categories, rows, rendered});
  console.log(run.mode, route, 'light', rows.length, 'states', rendered.map(item => [item.effect, item.different]));
 }
 if (!probe) {
  const report = {sha, flow: 'light', references: Object.values(digests), entries};
  put(['light', only || 'all', route].join('-') + '.json', JSON.stringify(report, null, 2) + '\n');
 }
 assert.equal(entries.flatMap(entry => entry.rows).filter(row => row.differences.length).length, 0, 'divergent states');
 if (!probe) {
  assert.ok(entries.every(entry => entry.rendered.every(item => item.different > 0)), 'lighting did not change canvas color');
 }
}
