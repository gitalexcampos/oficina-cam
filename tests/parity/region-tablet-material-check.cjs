// @ts-check
// Replay the tablet material selector and compare its effect on the paused stock.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {dirname, join, resolve} = require('node:path');
const {PNG} = require(join(dirname(require.resolve('playwright-core/package.json')), 'lib/utilsBundle.js'));
const pair = require('./viewport-pair.cjs');
const {dir, sha, hash} = require('./region-origin-surface-input.cjs');

const digests = {
 material: 'e726c5377045a40d42900140d654128f2e09ea8f213fabfce82f9c2c094e0d58',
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

const material = reference('material');
const light = reference('light');
const holder = reference('holder');
const inspector = reference('inspector');
const dock = reference('dock');
for (const prior of [inspector, dock, holder, light]) {
 assert.equal(prior.bundle, material.bundle);
 assert.equal(prior.browser, material.browser);
}
const only = process.env.OFICINA_ONLY;
const runs = material.runs.filter(run => run.hasTouch && (!only || run.mode === only));
assert.ok(runs.length);

function linkedRun(source, run) {
 const prior = source.runs.find(item => item.mode === run.mode && item.op === run.op);
 assert.ok(prior?.passed && prior.hasTouch && !prior.errors.length);
 assert.deepEqual([prior.width, prior.height], [run.width, run.height]);
 return prior;
}

// The menu follows index order; the shader uses its own established codes.
// fe9df17, src/simulation/stock-materials.js:3–7.
const names = ['default', 'walnut', 'oak', 'pine', 'ipe', 'peroba', 'mdf', 'plywood', 'aluminum', 'graphite', 'steel'];
const gpu = [0, 1, 4, 5, 6, 7, 8, 9, 3, 2, 10];

function actions(run) {
 assert.ok(run.passed && run.op === 'parallel' && !run.errors.length);
 assert.equal(run.states.length, 29);
 assert.equal(run.states[0].state, 'stop');
 assert.deepEqual(run.reference, {report: digests.inspector, state: 'stop'});
 assert.deepEqual(run.states.filter(state => state.shot).map(state => state.state),
  ['stop', 'next-walnut', 'next-mdf', 'next-aluminum', 'next-steel']);
 assert.deepEqual(run.tape.map(event => event.state), run.states.slice(1).map(state => state.state));
 assert.deepEqual(run.palette.map(row => row.material), names);
 assert.equal(new Set(run.palette.map(row => row.forward)).size, names.length);
 assert.ok(run.palette.every(row => row.forward === row.reverse));
 assert.equal(run.effects.length, 20);
 assert.ok(run.effects.every(row => row.changed));
 const base = run.states[0];
 const [left, top, width, height] = base.nodes.main.box;
 assert.deepEqual([left, top, width, height], [0, 100, run.width, run.height - 130]);
 const lines = ['stop'];
 let revision = base.project.revision;
 for (const [i, action] of run.tape.entries()) {
  const {state, type, center, control, key} = action;
  const before = run.states[i];
  const after = run.states[i + 1];
  const events = after.events.filter(event => event.trusted);
  const changes = events.filter(event => event.type === 'input' || event.type === 'change');
  const step = (key === 'ArrowDown' || key === 'ArrowUp');
  const isHolder = control === 'holder' && key === 'Space' || control === 'holderLabel';
  const target = step ? 'sim-material' : isHolder ? 'sim-transparent' : null;
  const value = step ? after.material.value : 'on';
  assert.deepEqual(changes.map(event => [event.type, event.target, event.value, event.revision]),
   target ? [['input', target, value, revision], ['change', target, value, revision + 1]] : [], state);
  if (step) {
   assert.equal(control, 'material', state);
   assert.equal(after.material.index - before.material.index, key === 'ArrowDown' ? 1 : -1, state);
   assert.equal(after.material.value, names[after.material.index], state);
   assert.equal(after.material.text, run.palette[after.material.index].title, state);
   assert.deepEqual([before.focus.control, after.focus.control], ['material', 'material'], state);
  } else assert.deepEqual(after.material, before.material, state);
  revision += step ? 2 : +isHolder;
  assert.deepEqual(after.project, {...base.project, revision}, state);
  assert.deepEqual(after.stock, base.stock, state);
  assert.deepEqual(after.identity, base.identity, state);
  assert.deepEqual(after.appearance, {...base.appearance, material: after.material.value}, state);
  assert.deepEqual(after.camera.view, base.camera.view, state);
  if (after.dock === 'edit') assert.deepEqual(after.camera, base.camera, state);
  const {overlays, ...sim} = base.sim;
  assert.deepEqual(after.sim, {...sim, overlays: [overlays[0], overlays[1], after.nodes.holder.checked, overlays[3]]}, state);
  for (const field of ['mode', 'angle', 'contrast']) assert.equal(after.nodes[field].visible, false, state);

  if (type === 'key') {
   assert.equal(before.focus.control, control, state);
   const domKey = key === 'Space' ? ' ' : key;
   const down = events.filter(event => event.type === 'keydown' && event.key === domKey);
   assert.deepEqual(down.map(event => event.target), [before.focus.target], state);
   if (key === 'Tab') assert.deepEqual([after.focus.control, after.focus.ring], ['material', true], state);
   lines.push([state, type, key].join(' '));
  } else {
   assert.equal(type, 'tap', state);
   const node = before.nodes[control];
   assert.ok(node.visible && node.hit, state);
   assert.deepEqual(center, node.center, state);
   const [x, y] = [center[0] - left, center[1] - top];
   assert.ok(x >= 0 && x < width && y >= 0 && y < height, state);
   assert.deepEqual(events.filter(event => event.type === 'pointerdown').map(event => [event.pointer, event.point]),
    [['touch', center]], state);
   if (isHolder) assert.equal(after.focus.control, 'holder', state);
   lines.push([state, type, x, y].join(' '));
  }
 }
 assert.deepEqual(run.revision, [4, 48]);
 return lines.join('\n') + '\n';
}

// Both layouts share the pinned Inspector motion input and the real upload oracle.
function motion(run, stem, route, sourceRun) {
 const oracle = JSON.parse(get(run.mode + '-motion-oracle.json'));
 const {source, categories, bytes} = oracle;
 assert.deepEqual([source.sha, source.mode, source.bundle, source.browser, source.producer],
  [sha, run.mode, material.bundle, material.browser, material.producer]);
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

const dockBoxes = ['viewport', 'canvas', 'tree', 'dock', 'project', 'restore',
 'collapse', 'fold', 'pick', 'picker', 'cancel', 'timeline'];
const panelBoxes = ['scroll', 'tab', 'paths', 'pathsLabel', 'lighting', 'tool', 'toolLabel', 'region'];

function expected(state, dockState, inspectorStop, holderStop, lightStop, categories) {
 const {nodes, project, sim, focus, stock, camera} = state;
 const {clock, collision, cursor} = sim;
 assert.ok(dockState && !dockState.picker.active && dockState.picker.handles.length === 18);
 assert.deepEqual(state.screen, dockState.screen);
 for (const key of ['clock', 'cursor', 'collision']) assert.deepEqual(sim[key], inspectorStop.sim[key]);
 assert.deepEqual(stock, inspectorStop.stock);
 assert.ok(sim.paused && !sim.acknowledged && state.identity.every(Boolean));
 assert.deepEqual(sim.warning, [inspectorStop.sim.warning[0], inspectorStop.sim.warning[6]]);
 const [left, top] = nodes.main.box;
 const open = state.dock === 'edit';
 assert.ok(open || state.dock === '');
 const readonly = holderStop.visibility;
 assert.deepEqual([sim.overlays[0], sim.overlays[1], sim.overlays[3]], [readonly.paths, readonly.tool, readonly.limits]);
 function rect(node, dy = 0) {
  if (!node?.visible) return [-1, -1, -1, -1];
  const [x, y, w, h] = node.box;
  return [x - left, y - top + dy, w, h];
 }
 // Unsampled labels use the linked, collapsed Lighting state at the current scroll origin.
 function local(key) {
  if (nodes[key]) return rect(nodes[key]);
  const previous = holderStop.nodes.scroll;
  return rect(holderStop.nodes[key], nodes.scroll.box[1] - previous.box[1] + previous.scroll[1] - nodes.scroll.scroll[0]);
 }

 const materialFocus = focus.control === 'material';
 const panelFocus = focus.control === 'holder' ? 4 : 0;
 const body = ['cad-app.tablet.has-assembly', 'cad-app.tablet.touch-narrow.has-assembly'].includes(focus.target);
 assert.ok(body || panelFocus || materialFocus || focus.target === 'sim-progress', focus.target);
 const fields = [
  open ? 2 : 0, +dockState.picker.active, 0, +(focus.target === 'sim-progress'), +body,
  ...dockBoxes.flatMap(key => rect(nodes[key] ?? dockState.nodes[key])), ...dockState.picker.handles.flatMap(node => rect(node)),
  ...camera.view, ...camera.projected.flat(), project.revision, project.edits, +project.dirty, project.version,
  clock[0], stock[0], stock[1], +sim.paused, +sim.acknowledged, cursor[0], ...cursor[1], collision[3], collision[4], +collision[2]
 ];
 assert.equal(fields.length, 153);
 const holderChecked = nodes.holder.checked;
 assert.equal(holderStop.lightingOpen, false);
 fields.push(0, +readonly.paths, +readonly.tool, +readonly.limits,
  +readonly.holderDisabled, panelFocus, +(panelFocus > 0 && focus.ring), ...nodes.scroll.scroll,
  ...panelBoxes.flatMap(key => open ? local(key) : [-1, -1, -1, -1]), ...categories, +readonly.paths, +readonly.tool,
  +holderChecked, +(holderChecked && readonly.tool), ...rect(open ? nodes.holder : null), ...rect(open ? nodes.holderLabel : null));
 assert.equal(fields.length, 210);

 // None of the material-route actions opens Lighting. Its three controls stay hidden
 // both while the inspector is open and when it is folded.
 const {appearance} = state;
 assert.deepEqual(appearance, {...lightStop.light.appearance, material: state.material.value});
 assert.ok(['mode', 'angle', 'contrast'].every(key => !nodes[key].visible));
 fields.push(+(appearance.lighting === 'raking'), Number(nodes.angle.value), Number(nodes.contrast.value),
  0, 0, ...['mode', 'angle', 'contrast'].flatMap(key => rect(nodes[key])), ...lightStop.uniforms);
 assert.equal(fields.length, 232);
 const ordinal = state.material.index;
 assert.equal(state.material.value, names[ordinal]);
 fields.push(ordinal, gpu[ordinal], +materialFocus, +(materialFocus && focus.ring), ...rect(open ? nodes.material : null));
 assert.equal(fields.length, 240);
 assert.ok(fields.every(Number.isFinite));
 return fields;
}

function compare(line, state, dockState, stop, holderStop, lightStop, categories) {
 const fields = line.split('|');
 assert.equal(fields.length, 3);
 const [name, nums, description] = fields;
 assert.equal(name, state.state);
 const tokens = nums.split(' ');
 const actual = tokens.map(Number);
 assert.ok(tokens.every(Boolean) && actual.every(Number.isFinite), name);
 const values = expected(state, dockState, stop, holderStop, lightStop, categories);
 assert.equal(actual.length, values.length, name);
 const differences = [];
 for (const [i, value] of actual.entries()) {
  if (value !== values[i]) differences.push([i, values[i], value]);
 }
 const labels = description.split('\t');
 assert.equal(labels.length, 10, name);
 const [, title, hit, , , status, banner] = stop.sim.warning;
 // The inspector recording supplies the warning; the linked lighting
 // recording contains the actual play and time labels at the same stop.
 assert.deepEqual(lightStop.sim.clock, state.sim.clock);
 assert.deepEqual(lightStop.stock, state.stock);
 const texts = [[0, lightStop.nodes.time.text], [3, status], [4, lightStop.nodes.play.text], [5, title], [6, hit], [8, banner]];
 for (const [i, text] of texts) {
  if (labels[i] !== text) differences.push(['text' + i, text, labels[i]]);
 }
 if (differences.length) console.log('DRIFT', name, differences.length, differences.slice(0, 12));
 return {state: name, values: actual, description, differences};
}

function image(state, stem, route) {
 const png = fs.readFileSync(join(root('material'), state.shot.file));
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
 const output = pair({ref: () => left, get, put, hash, PNG}, 'Material', name, {file: state.shot.file, hash: hash(left)});
 return {...output, differentFraction: output.different / (width * height)};
}

// A frozen central canvas crop excludes focus, inspector and peripheral overlays.
function effects(run, stem, route) {
 const frames = new Map();
 function crop(state) {
  if (frames.has(state.state)) return frames.get(state.state);
  const image = PNG.sync.read(get(stem + '-' + state.state + '.' + route + '.png'));
  const [left, top, width, height] = state.nodes.main.box;
  assert.deepEqual([image.width, image.height], [width, height]);
  const [x, y, w, h] = state.nodes.canvas.box;
  const area = [Math.ceil(x - left + .28 * w), Math.ceil(y - top + .30 * h), Math.floor(.44 * w), Math.floor(.36 * h)];
  const out = new PNG({width: area[2], height: area[3]});
  PNG.bitblt(image, out, ...area, 0, 0);
  const result = {data: out.data, area, digest: hash(out.data)};
  frames.set(state.state, result);
  return result;
 }
 const byState = new Map(run.states.map((state, i) => [state.state, i]));
 const changes = run.effects.map(effect => {
  const index = byState.get(effect.state);
  const [a, b] = run.states.slice(index - 1, index + 1);
  assert.deepEqual([a.camera, a.sim, a.stock], [b.camera, b.sim, b.stock]);
  assert.deepEqual({...a.appearance, material: b.appearance.material}, b.appearance);
  const [left, right] = [crop(a), crop(b)];
  assert.deepEqual(left.area, right.area);
  let different = 0;
  for (let i = 0; i < left.data.length; i += 4) {
   if ((left.data.readUInt32LE(i) & 0xffffff) !== (right.data.readUInt32LE(i) & 0xffffff)) different++;
  }
  return {state: effect.state, from: effect.from, to: effect.to, area: left.area, different,
   fraction: different / (left.area[2] * left.area[3]), hashes: [left.digest, right.digest]};
 });
 return changes;
}

if (process.argv.includes('--prepare')) {
 for (const run of runs) {
  const tape = actions(run);
  put(run.mode + '-material.actions', tape);
  console.log(run.mode, tape.trimEnd().split('\n').length, hash(tape));
 }
} else {
 const probe = process.argv.includes('--probe');
 const web = process.argv.includes('--web-samples');
 const route = web ? process.env.OFICINA_LIVE_BACKEND : 'native';
 assert.ok(web ? ['web', 'gl', 'absent'].includes(route) : route === 'native');
 const entries = [];
 for (const run of runs) {
  const stem = run.mode + '-material';
  const inspectorRun = linkedRun(inspector, run);
  const dockRun = linkedRun(dock, run);
  const holderRun = linkedRun(holder, run);
  const lightRun = linkedRun(light, run);
  assert.equal(get(stem + '.actions').toString(), actions(run));
  const categories = motion(run, stem, route, inspectorRun);
  const buffer = get(stem + (web ? '.' + route + '.sha256' : '.native.bin'));
  if (!web) assert.equal(buffer.length, 82944 * Float64Array.BYTES_PER_ELEMENT, '82944 stored f64 heights');
  const heights = web ? buffer.toString() : hash(buffer);
  const logs = get(stem + '.' + route + '.txt').toString().replace(/\r?\n$/, '').split(/\r?\n/);
  assert.equal(logs.length, run.states.length);
  const rows = run.states.map((state, i) => {
   assert.equal(heights, state.stock.at(-1), state.state);
   const dockState = dockRun.states.find(item => item.dock === state.dock && !item.picker.active);
   const row = compare(logs[i], state, dockState, inspectorRun.states[0], holderRun.states[0], lightRun.states[0], categories);
   if (!probe && state.shot) row.shot = image(state, stem, route);
   return row;
  });
  const rendered = probe ? [] : effects(run, stem, route);
  if (!probe) assert.equal(rows.filter(row => row.shot).length, 5);
  entries.push({mode: run.mode, route, heights, packed: digests.packed, categories, rows, rendered});
  console.log(run.mode, route, 'material', rows.length, 'states', rendered.map(item => [item.state, item.different]));
 }
 if (!probe) {
  const report = {sha, flow: 'material', references: Object.values(digests), entries};
  put(['material', only || 'all', route].join('-') + '.json', JSON.stringify(report, null, 2) + '\n');
 }
 assert.equal(entries.flatMap(entry => entry.rows).filter(row => row.differences.length).length, 0, 'divergent states');
 if (!probe) {
  assert.ok(entries.every(entry => entry.rendered.every(item => item.different > 0)), 'material did not change canvas color');
 }
}
