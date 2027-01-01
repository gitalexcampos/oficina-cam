// @ts-check
// Replay Stock/STL selection; compare the actual candidate mesh and shader inputs.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {execFileSync} = require('node:child_process');
const {endianness} = require('node:os');
const {pathToFileURL} = require('node:url');
const {dirname, join, resolve} = require('node:path');
const {PNG} = require(join(dirname(require.resolve('playwright-core/package.json')), 'lib/utilsBundle.js'));
const pair = require('./viewport-pair.cjs');
const {dir, sha, hash} = require('./region-origin-surface-input.cjs');

const digests = {
 view: '14eb312e387692f95219fb640755f6439564adb448f5d8adfb8324636d421760',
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

const view = reference('view');
const inspector = reference('inspector');
assert.equal(inspector.bundle, view.bundle);
assert.equal(inspector.browser, view.browser);
const only = process.env.OFICINA_ONLY;
const runs = view.runs.filter(run => run.hasTouch && (!only || run.mode === only));
assert.ok(runs.length);

function linkedRun(source, run) {
 const prior = source.runs.find(item => item.mode === run.mode && item.op === run.op);
 assert.ok(prior?.passed && prior.hasTouch && !prior.errors.length);
 assert.deepEqual([prior.width, prior.height], [run.width, run.height]);
 return prior;
}

const desiredStates = ['paths-on', 'focus-view', 'model', 'folded', 'restored', 'model-paths-off', 'model-paths-on',
 'focus-view-return', 'stock-return', 'focus-paths', 'paths-off'];
const inputTargets = {paths: 'sim-show-paths', view: 'sim-view'};

function actions(run) {
 assert.ok(run.passed && run.op === 'parallel' && !run.errors.length);
 assert.deepEqual(run.reference, {report: digests.inspector, state: 'stop'});
 const scenic = run.mode === 'landscape';
 const names = ['stop', ...(scenic ? ['scroll-top'] : []), ...desiredStates, ...(scenic ? ['scroll-return'] : [])];
 assert.deepEqual(run.states.map(item => item.state), names);
 assert.deepEqual(run.tape.map(item => item.state), names.slice(1));
 assert.deepEqual(run.states.filter(item => item.shot).map(item => item.state),
  ['stop', 'model', 'folded', 'model-paths-off', 'stock-return']);
 const stop = run.states[0];
 const [left, top, width, height] = stop.nodes.main.box;
 assert.deepEqual([left, top, width, height], [0, 100, run.width, run.height - 130]);
 const lines = ['stop'];
 let revision = stop.project.revision;
 for (const [i, action] of run.tape.entries()) {
  const {state, type, control, center, key, delta} = action;
  const before = run.states[i];
  const after = run.states[i + 1];
  const node = before.nodes[control];
  assert.deepEqual(center, node.center);
  const events = after.events.filter(event => event.trusted);
  const switched = before.view.choice !== after.view.choice;
  const pathsChanged = before.flags.paths !== after.flags.paths;
  assert.ok(!switched || !pathsChanged, state);
  const input = switched ? inputTargets.view : pathsChanged ? inputTargets.paths : null;
  assert.deepEqual(events.filter(event => event.type === 'input' || event.type === 'change')
   .map(event => [event.type, event.target, event.revision]), input ? [['input', input, revision], ['change', input, revision + 1]] : [], state);
  if (input) revision++;
  assert.deepEqual(after.project, {...stop.project, revision}, state);
  for (const field of ['sim', 'stock', 'identity', 'appearance']) assert.deepEqual(after[field], stop[field], state + ' ' + field);
  assert.deepEqual(after.camera.view, stop.camera.view, state);
  if (after.dock === 'edit') assert.deepEqual(after.camera, stop.camera, state);
  if (type === 'key') {
   assert.equal(before.focus.control, control);
   const domKey = key === 'Space' ? ' ' : key === 'Shift+Tab' ? 'Tab' : key;
   const keys = events.filter(event => event.type === 'keydown' && event.key === domKey);
   assert.deepEqual(keys.map(event => [event.target, event.shift]), [[before.focus.target, key === 'Shift+Tab']], state);
   lines.push([state, type, key].join(' '));
  } else {
   assert.ok(node.visible && node.hit, state);
   const [x, y] = [center[0] - left, center[1] - top];
   assert.ok(x >= 0 && y >= 0 && x < width && y < height, state);
   if (type === 'tap') {
    const down = events.filter(event => event.type === 'pointerdown');
    assert.deepEqual(down.map(event => [event.pointer, event.point]), [['touch', center]], state);
    lines.push([state, type, x, y].join(' '));
   } else {
    assert.equal(type, 'wheel');
    assert.deepEqual(events.filter(event => event.type === 'wheel').map(event => [event.insideScroll, event.delta]),
     [[true, [...delta, 0]]], state);
    assert.equal(delta[0], 0);
    lines.push([state, type, x, y, delta[1]].join(' '));
   }
  }
 }
 const last = run.states.at(-1);
 assert.deepEqual(last.view, stop.view);
 assert.deepEqual(last.flags, stop.flags);
 assert.equal(last.nodes.scroll.scroll[0], stop.nodes.scroll.scroll[0]);
 assert.equal(last.project.revision, 10);
 return lines.join('\n') + '\n';
}

// Both layouts share the pinned Inspector motion input and the real upload oracle.
function motion(run, stem, route, sourceRun) {
 const oracle = JSON.parse(get(run.mode + '-motion-oracle.json'));
 const {source, categories, bytes} = oracle;
 assert.deepEqual([source.sha, source.mode, source.bundle, source.browser, source.producer],
  [sha, run.mode, view.bundle, view.browser, view.producer]);
 assert.deepEqual([source.report, source.dockHash, source.inspectorHash], [digests.motion, digests.dock, digests.inspector]);
 assert.equal(source.pathsHash, sourceRun.paths.hash);
 assert.equal(source.pathsHash, run.states[0].project.paths);
 assert.equal(source.stock, run.states[0].stock.hash);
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

const rendererPath = 'src/ui/model-renderer.js';
const cameraPath = 'src/ui/view-cube.js';
const modelDigest = '3f3ca05f75a18b743f983ad99a3c4abc49dd3e9edc2bbd26f44ae732a954e5b5';

function sealed(run, key) {
 const entry = run.geometry[key];
 assert.equal(entry.file, run.mode + '-' + key + '.f64');
 assert.equal(entry.type, 'Float64Array');
 const raw = fs.readFileSync(join(root('view'), entry.file));
 assert.equal(raw.length, entry.bytes);
 assert.equal(hash(raw), entry.hash);
 return raw;
}

function mesh(run, modelRendererMesh) {
 const raw = sealed(run, 'mesh');
 assert.equal(run.geometry.mesh.hash, modelDigest);
 assert.deepEqual(run.geometry.selection, {mode: 'stock', areaFaces: [], cadFaces: []});
 const count = run.geometry.triangles;
 assert.equal(raw.length, count * 9 * 8);
 const triangles = Array.from({length: count}, (_, i) => Array.from({length: 9}, (_, j) => raw.readDoubleLE((i * 9 + j) * 8)));
 const calculated = modelRendererMesh({triangles});
 assert.equal(calculated.triangles, count);
 assert.deepEqual([calculated.bounds.min, calculated.bounds.max], run.geometry.bounds);
 const {vertexCount, vertices} = calculated;
 assert.equal(vertexCount, 3 * count);
 const upload = Buffer.from(vertices.buffer, vertices.byteOffset, vertices.byteLength);
 assert.equal(upload.length, vertexCount * 24);
 return {raw, upload, counts: [count, vertexCount, vertexCount * 28]};
}

// Reconstruct the frozen WebGL uniforms from actual projected samples and
// depth corners. The XYZ fixture has no machine scene bounds.
function uniforms(state, bounds, projectViewDirection) {
 const [ox, oy, oz] = state.camera.basis[0];
 const basis = state.camera.basis.slice(1).map(axis => axis.map((value, i) => value - state.camera.basis[0][i]));
 const {width, height, center} = state.camera.frame;
 const [yaw, pitch, roll] = state.camera.view;
 let lo = Infinity, hi = -Infinity;
 for (const x of [bounds[0][0], bounds[1][0]]) {
  for (const y of [bounds[0][1], bounds[1][1]]) {
   for (const z of [bounds[0][2], bounds[1][2]]) {
    const depth = projectViewDirection([x - center[0], y - center[1], z], yaw, pitch, roll)[2];
    lo = Math.min(lo, depth);
    hi = Math.max(hi, depth);
   }
  }
 }
 const middle = (lo + hi) / 2;
 const span = Math.max(1, (hi - lo) / 2) * 1.1;
 const view = basis.map(axis => axis[2]);
 const right = basis.map(axis => axis[0]);
 const up = basis.map(axis => -axis[1]);
 const norm = vector => Math.hypot(...vector) || 1;
 const lamp = view.map((value, axis) => .65 * value / norm(view) + .7 * up[axis] / norm(up) - .45 * right[axis] / norm(right));
 return [
  ...right.map(value => 2 * value / width), 2 * ox / width - 1,
  ...up.map(value => 2 * value / height), 1 - 2 * oy / height,
  ...view.map(value => -value / span), (middle - oz) / span,
  ...lamp.map(value => value / norm(lamp)), ...view.map(value => value / norm(view)), 0
 ].map(Math.fround);
}

function expected(run, state, counts, projectViewDirection) {
 const {sim, project, flags, focus, nodes, camera, stock} = state;
 const [time, target, , playing, request, active, panel] = sim.clock;
 assert.ok(!playing && !request && active && panel && sim.paused && !sim.acknowledged && state.identity.every(Boolean));
 assert.deepEqual(sim.collision.slice(0, 3), ['shank', 'stock', true]);
 const open = state.dock === 'edit';
 assert.ok(open || state.dock === '');
 const [left, top] = nodes.main.box;
 function rect(node) {
  if (!node.visible) return [-1, -1, -1, -1];
  const [x, y, w, h] = node.box;
  return [x - left, y - top, w, h];
 }
 const model = state.view.choice === 'model';
 assert.equal(state.view.text, model ? 'Modelo STL' : 'Material simulado');
 const overlay = flags.tool && flags.holder;
 const pFocus = focus.control === 'paths', vFocus = focus.control === 'view';
 const [, , , fraction, gap] = sim.collision;
 const fields = [
  time, target, +playing, +sim.paused, +sim.acknowledged, sim.cursor[0], ...sim.cursor[1], 1, fraction, gap,
  stock.revision, stock.removed, project.revision, project.edits, +project.dirty, project.version,
  +flags.paths, +flags.tool, +flags.holder, +flags.limits, +model, +model, +!model, +flags.paths, +flags.tool, +overlay,
  +pFocus, +(pFocus && focus.ring), +vFocus, +(vFocus && focus.ring), ...nodes.scroll.scroll,
  ...rect(nodes.viewport),
  ...['view', 'paths', 'pathsLabel'].flatMap(key => open ? rect(nodes[key]) : [-1, -1, -1, -1]),
  ...camera.view, ...camera.projected.flat(), ...camera.basis.flat(), ...counts,
  ...(model ? uniforms(state, run.geometry.bounds, projectViewDirection) : Array(19).fill(0))
 ];
 assert.equal(fields.length, 97);
 assert.ok(fields.every(Number.isFinite));
 return fields;
}

function compare(line, run, state, counts, projectViewDirection) {
 const parts = line.split('|');
 assert.equal(parts.length, 3);
 const [name, vector, description] = parts;
 assert.equal(name, state.state);
 const tokens = vector.split(' ');
 const actual = tokens.map(Number);
 assert.ok(tokens.every(Boolean) && actual.every(Number.isFinite), name);
 const values = expected(run, state, counts, projectViewDirection);
 assert.equal(actual.length, values.length, name);
 const differences = [];
 for (const [i, value] of actual.entries()) {
  if (value !== values[i]) differences.push([i, values[i], value]);
 }
 const labels = description.split('\t');
 assert.equal(labels.length, 11, name);
 const {nodes, sim} = state;
 const texts = [[0, nodes.time.text], [1, nodes.position.text], [2, nodes.volume.text], [3, nodes.state.text],
  [4, nodes.play.text], [5, sim.alert[1]], [6, sim.alert[2]], [7, (Number(nodes.progress.value) / 10).toFixed(1) + '%'],
  [8, sim.alert[3]], [10, state.view.text]];
 for (const [i, text] of texts) {
  if (labels[i] !== text) differences.push(['text' + i, text, labels[i]]);
 }
 if (differences.length) console.log('DRIFT', run.mode, name, differences.length, differences.slice(0, 14));
 return {state: name, values: actual, description, differences};
}

function image(state, stem, route) {
 const png = fs.readFileSync(join(root('view'), state.shot.file));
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
 const output = pair({ref: () => left, get, put, hash, PNG}, 'View', name, {file: state.shot.file, hash: hash(left)});
 return {...output, differentFraction: output.different / (width * height)};
}

function visibleChanges(run, stem, route) {
 const paired = [['focus-view', 'model'], ['focus-view-return', 'stock-return']];
 return paired.map(states => {
  const [a, b] = states.map(name => run.states.find(state => state.state === name));
  assert.deepEqual(a.nodes.canvas.box, b.nodes.canvas.box);
  assert.deepEqual(a.camera, b.camera);
  assert.notEqual(a.frame[2], b.frame[2]);
  const [left, top, width, height] = a.nodes.main.box;
  const [x, y, w, h] = a.nodes.canvas.box;
  const area = [Math.ceil(x - left + .28 * w), Math.ceil(y - top + .30 * h), Math.floor(.44 * w), Math.floor(.36 * h)];
  const [first, second] = states.map(name => {
   const image = PNG.sync.read(get(stem + '-' + name + '.' + route + '.png'));
   assert.deepEqual([image.width, image.height], [width, height]);
   const crop = new PNG({width: area[2], height: area[3]});
   PNG.bitblt(image, crop, ...area, 0, 0);
   return crop.data;
  });
  let different = 0;
  for (let i = 0; i < first.length; i += 4) {
   if ((first.readUInt32LE(i) & 0xffffff) !== (second.readUInt32LE(i) & 0xffffff)) different++;
  }
  return {states, area, different, fraction: different / (area[2] * area[3])};
 });
}

async function main() {
 assert.equal(endianness(), 'LE');
 execFileSync('git', ['diff', '--quiet', sha, '--', rendererPath, cameraPath], {windowsHide: true});
 const source = file => import(pathToFileURL(resolve(file)).href);
 const [{modelRendererMesh}, {projectViewDirection}] = await Promise.all([source(rendererPath), source(cameraPath)]);
 const prepare = process.argv.includes('--prepare');
 const probe = process.argv.includes('--probe');
 const web = process.argv.includes('--web-samples');
 const route = web ? process.env.OFICINA_LIVE_BACKEND : 'native';
 assert.ok(web ? ['web', 'gl', 'absent'].includes(route) : route === 'native');
 const entries = [];
 for (const run of runs) {
  const tape = actions(run);
  const expectedMesh = mesh(run, modelRendererMesh);
  const stock = sealed(run, 'stock');
  assert.equal(stock.length, 82944 * 8);
  assert.ok(run.states.every(state => state.stock.hash === hash(stock)));
  const stem = run.mode + '-view';
  const meshFile = run.mode + '-mesh.f64';
  if (prepare) {
   for (const state of run.states) expected(run, state, expectedMesh.counts, projectViewDirection);
   if (fs.existsSync(join(dir, meshFile))) assert.ok(get(meshFile).equals(expectedMesh.raw));
   else put(meshFile, expectedMesh.raw);
   put(stem + '.actions', tape);
   console.log(run.mode, tape.trimEnd().split('\n').length, hash(tape), 'f32 mesh', hash(expectedMesh.upload));
   continue;
  }
  assert.ok(get(meshFile).equals(expectedMesh.raw));
  assert.equal(get(stem + '.actions').toString(), tape);
  motion(run, stem, route, linkedRun(inspector, run));
  const actualMesh = get(stem + '.' + route + '.mesh');
  assert.equal(actualMesh.length, expectedMesh.upload.length);
  assert.equal(hash(actualMesh), hash(expectedMesh.upload), 'f32 vertices and normals');
  const buffer = get(stem + (web ? '.' + route + '.sha256' : '.native.bin'));
  if (!web) assert.equal(buffer.length, stock.length);
  const heights = web ? buffer.toString() : hash(buffer);
  assert.equal(heights, hash(stock));
  const logs = get(stem + '.' + route + '.txt').toString().replace(/\r?\n$/, '').split(/\r?\n/);
  assert.equal(logs.length, run.states.length);
  const rows = run.states.map((state, i) => {
   const row = compare(logs[i], run, state, expectedMesh.counts, projectViewDirection);
   if (!probe && state.shot) row.shot = image(state, stem, route);
   return row;
  });
  if (!probe) assert.equal(rows.filter(row => row.shot).length, 5);
  const rendered = probe ? [] : visibleChanges(run, stem, route);
  entries.push({mode: run.mode, route, heights, mesh: hash(actualMesh), packed: digests.packed, rows, rendered});
  console.log(run.mode, route, 'view', rows.length, 'states', rendered.map(item => item.different));
 }
 if (!probe && !prepare) {
  const report = {sha, flow: 'view', references: Object.values(digests), entries};
  put(['view', only || 'all', route].join('-') + '.json', JSON.stringify(report, null, 2) + '\n');
 }
 assert.equal(entries.flatMap(entry => entry.rows).filter(row => row.differences.length).length, 0, 'divergent states');
 assert.ok(entries.every(entry => entry.rendered.every(item => item.different > 0)), 'selector did not change canvas color');
}

main().catch(error => { console.error(error); process.exitCode = 1; });
