// @ts-check
// REG-ZERO-35. Check the illustrative XYZ scene against the first paused assembly contact.
// Prepare after region-live, resume, motion, tablet-view and classic-tree. --prepare --dry-run is read-only.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join, resolve, dirname} = require('node:path');
const {pathToFileURL} = require('node:url');
const {execFileSync} = require('node:child_process');
const {endianness} = require('node:os');
const {dir, sha, hash} = require('./region-origin-surface-input.cjs');
const pair = require('./viewport-pair.cjs');

const flow = 'region-machine-display';
const crops = {classic: [0, 153, 1440, 718], landscape: [0, 100, 1024, 638], portrait: [0, 100, 768, 894]};
const digests = {
 [flow]: '5dca656a777dd17dab973c783e0f3e6a51937f75a8bb706f05d9c6e9f97f8b22',
 'region-classic-inspector': '55ceff72124de06ccdb3a57ca5f48762fcddfcb736e74fae358335010c5b52ca',
 'region-tablet-inspector': 'a267ed0e482ed0cdca20b16ed4a05519d4e763e59a62d2557b7faf539f48612b',
 'region-tablet-view': '14eb312e387692f95219fb640755f6439564adb448f5d8adfb8324636d421760',
 'region-tablet-end': '3f8e31b7dc9f6bd328c686cef8529de9df075192acb44d3c9193fbdb6c37568e',
 'region-tablet-light': '5e3fcce96bc1572a4358a9147687b0f3a4ea838f624ce614297164879914e9b1',
 'region-resume': '5f710957d2efac1c5d289fe38ded30d9b6673b2bd67f71bf07e5e0f33cc54773'
};
const motionHash = '521cdc3c46faceb55c71ff64a5d01beb261477fd4e546f44db1faaa7a34dba26';
const packedHash = 'dc0fedfaa191f73f4d68ec23240a0f70ad50300202ec82c2a17d094077050542';
const renderer = 'src/ui/model-renderer.js';
const get = name => fs.readFileSync(join(dir, name));
const put = (name, buffer) => fs.writeFileSync(join(dir, name), buffer, {flag: 'wx'});
const script = name => hash(fs.readFileSync(join(__dirname, name + '.cjs'), 'utf8').replaceAll('\r\n', '\n'));

function sealed(name, entry) {
 const data = fs.readFileSync(resolve('artifacts/131', name, 'reference', entry.file));
 assert.equal(hash(data), entry.hash, entry.file);
 if (entry.bytes !== undefined) assert.equal(data.length, entry.bytes, entry.file);
 return data;
}

function report(name, digest = digests[name]) {
 const data = JSON.parse(sealed(name, {file: 'report.json', hash: digest}).toString());
 assert.deepEqual([data.sha, data.script, data.producer], [sha, script(name), script('assembly-reference')], name);
 return data;
}
const reference = report(flow);
function linked(name, mode) {
 const data = report(name);
 for (const key of ['bundle', 'browser', 'producer']) assert.equal(data[key], reference[key], name);
 const run = data.runs.find(entry => entry.mode === mode && entry.op === 'parallel');
 assert.ok(run?.passed && !run.errors.length, name + ' ' + mode);
 return run;
}

function actions(run, [left, top, width, height]) {
 const stop = run.states[0];
 const [x0, y0, w, h] = stop.nodes.main.box;
 assert.deepEqual([x0, Math.floor(y0), w, Math.ceil(y0 + h)], [left, top, width, top + height]);
 assert.deepEqual(stop.screen, [run.width, run.height, 1]);
 assert.equal(run.hasTouch, run.mode !== 'classic');
 const order = [
  ...(run.mode === 'landscape' ? [['scroll-top', 'wheel', 'scroll']] : []),
  ['machine-on', run.hasTouch ? 'tap' : 'click', 'machine'], ['view-focus', 'key', 'machine', 'Shift+Tab'],
  ['model', 'key', 'view', 'ArrowDown'], ['stock-return', 'key', 'view', 'ArrowUp'],
  ['machine-focus', 'key', 'view', 'Tab'], ['machine-off', 'key', 'machine', 'Space']
 ];
 assert.deepEqual(run.states.map(row => row.state), ['stop', ...order.map(row => row[0])]);
 assert.deepEqual(run.tape.map(({state, type, control, key}) => [state, type, control, ...(key ? [key] : [])]), order);
 const lines = ['stop'];
 let revision = stop.project.revision;
 for (const [i, {state, type, control, center, key, delta}] of run.tape.entries()) {
  const before = run.states[i], after = run.states[i + 1];
  const node = before.nodes[control];
  assert.deepEqual(center, node.center, state);
  const events = after.events.filter(e => e.trusted && e.phase === 'capture');
  const changed = ['machine-on', 'model', 'stock-return', 'machine-off'].includes(state);
  assert.deepEqual(events.filter(e => e.type === 'input' || e.type === 'change').map(e => [e.type, e.control, e.revision]),
   changed ? [['input', control, revision], ['change', control, revision + 1]] : [], state);
  if (changed) revision++;
  assert.deepEqual(after.project, {...stop.project, revision}, state);
  if (type === 'key') {
   assert.equal(before.focus.control, control);
   const domKey = {'Shift+Tab': 'Tab', Space: ' '}[key] ?? key;
   assert.ok(events.some(e => e.type === 'keydown' && e.control === control && e.key === domKey && e.shift === (key === 'Shift+Tab')));
   lines.push([state, type, key].join(' '));
   continue;
  }
  const x = center[0] - left, y = center[1] - top;
  assert.ok(node.visible && x >= 0 && x < width && y >= 0 && y < height, state);
  if (type === 'wheel') {
   assert.deepEqual(delta, [0, -3000]);
   assert.deepEqual(events.filter(e => e.type === 'wheel').map(e => [e.insideScroll, e.delta]), [[true, [...delta, 0]]]);
   assert.equal(after.nodes.scroll.scroll[1], 0);
   lines.push([state, type, x, y, delta[1]].join(' '));
  } else {
   assert.ok(!node.disabled && node.hit[4][0]);
   const pointer = run.hasTouch ? 'touch' : 'mouse';
   assert.deepEqual(events.filter(e => e.type === 'pointerdown').map(e => [e.control, e.pointer, e.point]), [[control, pointer, center]]);
   assert.ok(events.some(e => e.type === 'click' && e.control === control && e.pointer === pointer));
   lines.push([state, type, x, y].join(' '));
  }
 }
 return lines.join('\n') + '\n';
}

function inputs(run, modelRendererMesh) {
 const {mode, setup, scene} = run;
 const stop = run.states[0];
 const resume = linked('region-resume', mode);
 const [[file, feeds]] = require('./region-resume-ui.cjs').inputs(resume);
 assert.equal(get(file).toString(), feeds);
 for (const key of ['operation', 'tool', 'size', 'offset', 'diameter', 'step', 'duration', 'resolution', 'components', 'initial']) {
  assert.deepEqual(setup[key], resume.setup[key], key);
 }
 const [cursor] = stop.sim.cursor;
 const cut = resume.setup.motion[cursor];
 assert.ok(cut.kind === 'cut' && stop.clock.time >= cut.start && stop.clock.time < cut.end);
 const words = get(mode + '.input').toString().trim().split(/\s+/).map(Number);
 assert.ok(words.length === 88 && words.every(Number.isFinite));
 assert.deepEqual(words.slice(0, 4), [5, ...setup.size]);
 assert.deepEqual(words.slice(13, 36), [...stop.canvas.slice(2), ...stop.camera.view, setup.diameter, setup.step, setup.duration,
  ...setup.components.flatMap(c => [c.low, c.high, c.radius]), ...setup.initial]);
 assert.equal(words[81], setup.resolution);
 assert.deepEqual([setup.machine.name, setup.libraryId, setup.assembly, setup.offset], ['CNC XYZ + A', '', 'fixed', 'G54']);
 const tablet = run.hasTouch ? mode : 'landscape';
 const paths = linked('region-tablet-inspector', tablet).paths;
 assert.equal(hash(sealed('region-tablet-inspector', paths)), stop.project.paths);
 assert.equal(hash(get(mode + '-motion.bin')), motionHash);
 const {geometry} = linked('region-tablet-view', tablet);
 assert.deepEqual(geometry.instances, setup.instances);
 assert.deepEqual(geometry.selection, {mode: 'stock', areaFaces: [], cadFaces: []});
 const raw = sealed('region-tablet-view', geometry.mesh);
 assert.ok(get(mode + '-mesh.f64').equals(raw));
 assert.deepEqual(stop.mesh, {hash: hash(raw), bytes: raw.length, triangles: geometry.triangles});
 const triangles = Array.from({length: geometry.triangles}, (_, i) =>
  Array.from({length: 9}, (_, j) => raw.readDoubleLE((i * 9 + j) * 8)));
 const {vertices} = modelRendererMesh({triangles});
 const upload = Buffer.from(vertices.buffer, vertices.byteOffset, vertices.byteLength);
 assert.equal(upload.length, triangles.length * 3 * 24);
 assert.deepEqual(scene.layers.map(l => [l.name, l.triangles]), [['frame', 1204], ['tool', 1680]]);
 assert.deepEqual(scene.style, {component: stop.sim.collision[0], level: stop.sim.warning[0], transparent: false});
 assert.ok(scene.projectedBounds.length === 8 && scene.projectedBounds.every(p => p.length === 3 && p.every(Number.isFinite)));
 const layers = scene.layers.map(layer => {
  const bytes = sealed(flow, layer.vertices);
  assert.equal(bytes.length, layer.triangles * 27 * 4);
  assert.equal(sealed(flow, layer.projected).length, layer.triangles * 9 * 8);
  return {key: layer.name, bytes};
 });
 const end = linked('region-tablet-end', 'landscape').states.find(s => s.state === 'stop');
 for (const key of ['initial', 'heights']) {
  const {file, ...meta} = end.stock[key];
  assert.deepEqual(stop.grid[key], meta);
  assert.equal(meta.length, stop.grid.size[0] * stop.grid.size[1]);
  assert.equal(meta.bytes, meta.length * 8);
 }
 const heights = sealed('region-tablet-end', end.stock.heights);
 const initial = sealed('region-tablet-end', end.stock.initial);
 let max = -Infinity;
 for (let offset = 0; offset < initial.length; offset += 8) max = Math.max(max, initial.readDoubleLE(offset));
 const light = linked('region-tablet-light', 'landscape');
 const uniforms = light.states.find(s => JSON.stringify(s.light.appearance) === JSON.stringify(stop.appearance))?.uniforms;
 assert.ok(uniforms?.length === 5 && stop.appearance.material === 'default');
 return {layers, upload, heights, max, uniforms};
}

const boxes = ['viewport', 'scroll', 'paths', 'pathsLabel', 'view', 'transparent', 'transparentLabel', 'material',
 'lighting', 'lightingSelect', 'angle', 'contrast', 'tool', 'toolLabel', 'simulateSelected', 'timeline', 'progress', 'play'];

function expected(run, crop, {max, uniforms}) {
 const stop = run.states[0];
 const on = run.states.find(s => s.state === 'machine-on');
 const prior = linked(run.reference.name, run.mode).states[0];
 assert.equal(run.reference.report, digests[run.reference.name]);
 for (const key of ['sim', 'screen', 'canvas', 'visibility', 'stock', 'identity', 'project']) assert.deepEqual(stop[key], prior[key], key);
 assert.deepEqual(run.restoration, {stock: true, original: false});
 assert.equal(stop.grid.quality, 'detail');
 assert.deepEqual(on.machine.saved, {yaw: stop.camera.view[0], pitch: stop.camera.view[1], roll: stop.camera.view[2],
  panX: stop.camera.view[3], panY: stop.camera.view[4], zoom: stop.camera.view[5]});
 return run.states.map(row => {
  const {state, clock, sim, machine, focus, camera} = row;
  for (const key of ['sim', 'screen', 'canvas', 'visibility', 'stock', 'identity', 'mesh', 'grid', 'clock', 'appearance', 'quality']) {
   assert.deepEqual(row[key], stop[key], state + ' ' + key);
  }
  assert.ok(clock.active && clock.panel && clock.paused && !clock.acknowledged && !clock.raf && !clock.playing);
  assert.ok(sim.collision[2] && row.identity.every(Boolean));
  assert.ok(['progress', 'view', 'machine'].includes(focus.control));
  const scene = camera.frame.anchorY === -55;
  assert.deepEqual(camera, scene ? on.camera : stop.camera);
  assert.deepEqual(machine.saved, scene ? on.machine.saved : null);
  return observation(row, crop, {max, uniforms}, run.scene.projectedBounds);
 });
}

// The same 214 fields and 15 UI labels in both the stationary and rebuild scenarios.
function observation(row, crop, {max, uniforms}, projected) {
 const {state, clock, sim, nodes, machine, focus, grid, camera, project, visibility} = row;
 const quality = ['standard', 'detail', 'finish'].indexOf(grid.quality);
 assert.ok(quality >= 0 && grid.quality === row.quality.choice);
 assert.equal(row.motion, project.paths);
 assert.ok(machine.enabled && nodes.machineRun.hidden && nodes.machineGo.hidden && nodes.machineResult.hidden);
 const model = state === 'model';
 assert.equal(row.view.choice, model ? 'model' : 'stock');
 const painted = row.rendered[row.view.choice];
 assert.ok(painted.draws > 0 && !painted.reason);
 // app.js XYZ branch: the scene selects the -55 camera and suppresses the grid.
 // The frame supplies its own stack in both renderers. These are derived flags,
 // not independent draw counters. The image checks below also inspect actual scene changes.
 const scene = camera.frame.anchorY === -55;
 assert.deepEqual([machine.checked, nodes.machine.checked, nodes.machineInfo.visible, !!machine.saved], Array(4).fill(scene));
 const [index, position] = sim.cursor;
 const hit = sim.collision;
 const focusOf = key => [+(focus.control === key), +(focus.control === key && focus.ring)];
 const panel = focus.control === 'machine' ? 5 : 0;
 const rect = key => {
  const node = nodes[key];
  if (!node.visible) return [-1, -1, -1, -1];
  const [x, y, w, h] = node.box;
  assert.ok(w > 0 && h > 0, state + ' ' + key);
  return [x - crop[0], y - crop[1], w, h];
 };
 const port = nodes.scroll;
 const values = [
  clock.time, clock.target, clock.duration, +clock.playing, +clock.paused, +clock.acknowledged,
  index, ...position, +hit[2], hit[3], hit[4], ...grid.size, ...grid.pitch, ...grid.origin, grid.boundsZ[0], max,
  grid.revision, grid.removed, quality, Number(nodes.progress.value), project.revision, project.edits, +project.dirty,
  project.version, +visibility.tool, +visibility.paths, +visibility.limits, +visibility.transparent,
  +visibility.transparencyDisabled, 0, +(row.appearance.lighting === 'raking'), Number(nodes.angle.value),
  Number(nodes.contrast.value), ...focusOf('inspect'), ...focusOf('quality'), port.scroll[1], port.scroll[3], port.client[1],
  ...['inspect', 'quality', 'region', 'alert'].flatMap(rect), ...camera.view, ...camera.projected.flat(), ...uniforms,
  ...focusOf('end'), ...rect('end'), ...rect('note'), +row.lightingOpen, +model, +model, +visibility.paths, +visibility.tool,
  +(visibility.tool && visibility.transparent), panel, +(!!panel && focus.ring), ...focusOf('view'), ...boxes.flatMap(rect)
 ];
 assert.equal(values.length, 170);
 values.push(+machine.checked, +scene, +!scene, +!!machine.saved,
  ...['machine', 'machineRow', 'machineInfo', 'cube'].flatMap(rect), ...(scene ? projected.flat() : Array(24).fill(-1)));
 assert.ok(values.length === 214 && values.every(Number.isFinite), state);
 const warning = sim.warning;
 const labels = [nodes.time.text, nodes.position.text, nodes.volume.text, nodes.state.text, nodes.play.text,
  warning[1], warning[2], nodes.percent.text, warning[6], 'G1 · corte', nodes.detail.text, nodes.note.text, row.view.text,
  nodes.machineLabel.text, nodes.machineInfo.visible ? nodes.machineInfo.text : ''];
 assert.ok(labels.every(label => typeof label === 'string'));
 return {state, values, labels};
}

function compareLine(line, oracle) {
 const parts = line.split('|');
 const state = oracle.state;
 assert.equal(parts.length, 3, state);
 assert.equal(parts[0], state);
 const fields = parts[1].split(' ');
 const values = fields.map(Number);
 const labels = parts[2].split('\t');
 assert.ok(fields.every(Boolean) && values.length === 214 && values.every(Number.isFinite), state);
 assert.equal(labels.length, 15, state);
 const differences = oracle.values.flatMap((value, i) => value === values[i] ? [] : [[i, value, values[i]]]);
 differences.push(...oracle.labels.flatMap((value, i) => value === labels[i] ? [] : [['label-' + i, value, labels[i]]]));
 if (differences.length) console.log('DRIFT', state, differences.length, differences.slice(0, 14));
 return {state, values, labels, differences};
}

function compareLayer(output, {key, bytes}) {
 const candidate = get(output + '.' + key);
 const expected = hash(bytes), actual = hash(candidate);
 const sample = [];
 let differences = 0, signedZeros = 0;
 assert.equal(candidate.length, bytes.length, key + ' byte count');
 for (let i = 0; i < bytes.length; i += 4) {
  const a = bytes.readUInt32LE(i), b = candidate.readUInt32LE(i);
  if (a === b) continue;
  differences++;
  if (bytes.readFloatLE(i) === 0 && candidate.readFloatLE(i) === 0) signedZeros++;
  if (sample.length < 10) sample.push([i / 4, a.toString(16).padStart(8, '0'), b.toString(16).padStart(8, '0')]);
 }
 if (differences) console.log('DRIFT', output, key, {differences, signedZeros, sample});
 return {key, expected, actual, differences, signedZeros, sample};
}

function images(run, stem, route, crop, origin = flow, order = ['stop', 'machine-on', 'model', 'stock-return', 'machine-off']) {
 const {PNG} = require(join(dirname(require.resolve('playwright-core/package.json')), 'lib/utilsBundle.js'));
 const [left, top, width, height] = crop;
 const frames = new Map();
 const shots = run.states.map(row => {
  const full = PNG.sync.read(sealed(origin, row.shot));
  assert.deepEqual([full.width, full.height, 1], row.screen);
  const area = new PNG({width, height});
  PNG.bitblt(full, area, ...crop, 0, 0);
  const bytes = PNG.sync.write(area);
  const name = stem + '-' + row.state + '.' + route;
  if (row.canvasShot) sealed(origin, row.canvasShot);
  if (order.includes(row.state)) {
   frames.set(row.state, [area, PNG.sync.read(get(name + '.png'))]);
  }
  return pair({ref: () => bytes, get, put, hash, PNG}, 'Machine', name, {file: row.shot.file, hash: hash(bytes)});
 });
 const [stop] = run.states;
 const x = Math.ceil(stop.canvas[0]) - left, y = Math.ceil(stop.canvas[1]) - top;
 const w = Math.floor(stop.canvas[2]), h = Math.floor(stop.nodes.timeline.box[1]) - top - y;
 assert.ok(x >= 0 && x + w <= width && y >= 0 && y + h <= height && h > 0);
 const count = (a, b) => {
  let changed = 0;
  for (let row = y; row < y + h; row++) {
   for (let col = x; col < x + w; col++) {
    const i = (row * width + col) * 4;
    if ((a.data.readUInt32LE(i) & 0xffffff) !== (b.data.readUInt32LE(i) & 0xffffff)) changed++;
   }
  }
  return changed;
 };
 const transitions = order.slice(1).map((to, i) => {
  const from = order[i];
  const [original, candidate] = frames.get(from).map((a, j) => count(a, frames.get(to)[j]));
  assert.ok(original > 0 && candidate > 0, from + ' → ' + to + ' canvas RGB');
  return {from, to, original, candidate};
 });
 // Camera restoration is exact. The main itself changes some pixels after switch-off.
 const restored = frames.get('stop').map((a, i) => count(a, frames.get('machine-off')[i]));
 return {shots, roi: [x, y, w, h], transitions, restored};
}

async function options(data) {
 assert.equal(endianness(), 'LE');
 execFileSync('git', ['diff', '--quiet', sha, '--', renderer, 'src/app/app.js'], {windowsHide: true});
 const {modelRendererMesh} = await import(pathToFileURL(resolve(renderer)).href);
 const only = process.env.OFICINA_ONLY;
 const prepare = process.argv.includes('--prepare');
 const dry = process.argv.includes('--dry-run');
 const probe = process.argv.includes('--probe');
 const web = process.argv.includes('--web-samples');
 const route = web ? process.env.OFICINA_LIVE_BACKEND : 'native';
 assert.ok(!dry || prepare);
 assert.ok(web ? ['web', 'gl', 'absent'].includes(route) : route === 'native');
 const runs = data.runs.filter(r => !only || r.mode === only);
 assert.deepEqual(runs.map(r => r.mode), only ? [only] : Object.keys(crops));
 return {runs, modelRendererMesh, prepare, dry, probe, web, route};
}

function replay(output, fixture, rows) {
 assert.equal(hash(get(output + '.packed')), packedHash);
 assert.ok(get(output + '.mesh').equals(fixture.upload), output + ' STL upload');
 const layers = fixture.layers.map(layer => compareLayer(output, layer));
 const lines = get(output + '.txt').toString().replace(/\r?\n$/, '').split(/\r?\n/);
 assert.equal(lines.length, rows.length, output);
 const observations = rows.map((row, i) => compareLine(lines[i], row));
 return {layers, observations};
}

async function main() {
 const {runs, modelRendererMesh, prepare, dry, probe, web, route} = await options(reference);
 let failures = 0;
 for (const run of runs) {
  assert.ok(run.passed && !run.errors.length && run.op === 'parallel');
  const stem = run.mode + '-machine';
  const crop = crops[run.mode];
  const tape = actions(run, crop);
  const fixture = inputs(run, modelRendererMesh);
  const rows = expected(run, crop, fixture);
  if (prepare) {
   if (!dry) put(stem + '.actions', tape);
   console.log(stem, rows.length, 'states', hash(tape), dry ? 'dry-run' : 'prepared');
   continue;
  }
  assert.equal(get(stem + '.actions').toString(), tape);
  const output = stem + '.' + route;
  const heights = get(output + (web ? '.sha256' : '.bin'));
  const stockHash = web ? heights.toString() : hash(heights);
  if (!web) assert.equal(heights.length, fixture.heights.length);
  assert.equal(stockHash, hash(fixture.heights));
  const {layers, observations} = replay(output, fixture, rows);
  const failed = observations.filter(row => row.differences.length).length + layers.filter(layer => layer.differences).length;
  failures += failed;
  if (!probe) {
   const result = {sha, crop, route, digests, stockHash, mesh: hash(fixture.upload), packed: packedHash, layers,
    observations, ...images(run, stem, route, crop)};
   put(output + '.json', JSON.stringify(result, null, 2) + '\n');
  }
  console.log(output, observations.length, 'states', failed, 'divergent states or buffers');
 }
 assert.equal(failures, 0, 'machine display discrepancies');
}

module.exports = {get, put, sealed, linked, report, crops, digests, packedHash, inputs, observation, options, replay, images};
if (require.main === module) main().catch(error => {
 console.error(error);
 process.exitCode = 1;
});
