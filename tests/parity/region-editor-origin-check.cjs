// @ts-check
// REG-ZERO-38. Replay the editor origin picker after the REG-ZERO-37 close and Superior.
'use strict';
const assert = require('node:assert/strict');
const {join, dirname} = require('node:path');
const {sha, hash} = require('./region-origin-surface-input.cjs');
const pair = require('./viewport-pair.cjs');
const {get, put, sealed, report, crops, digests, inputs, options} =
 require('./region-machine-display-check.cjs');

const flow = 'region-editor-origin';
const digest = '902f739aa7fef503bc63c87d9fa635a05bc11d6f0f47a502fc3d8a33177a7fea';
const exit = 'region-machine-exit';
const exitDigest = '7e7feeb3b787e8836b468e448e6506cfaf819ceb53532923ca15408a07413e8e';
const controls = ['canvas', 'picker', 'top', 'cube', 'legend', 'footer', 'footerCancel'];
const pointSelector = 'button.zero-handle[data-zero-plane="stock-bottom"][data-zero-point="4"]';

function tape(run, prior, [left, top, width, height]) {
 const pointer = run.hasTouch ? 'tap' : 'click';
 const order = [
  ['closed', pointer, 'close'], ['editor-top', pointer, 'top'],
  ['open-toggle', pointer, 'picker'], ['cancel-toggle', pointer, 'picker'],
  ['open-escape', pointer, 'picker'], ['cancel-escape', 'key', undefined, 'Escape'],
  ...(run.hasTouch ? [['open-footer', pointer, 'picker'], ['cancel-footer', pointer, 'footerCancel']] : []),
  ['open-choose', pointer, 'picker'], ['applied', pointer, 'point']
 ];
 assert.deepEqual(run.tape.map(entry => [entry.state, entry.type, entry.control, ...(entry.key ? [entry.key] : [])]), order);
 assert.deepEqual(run.states.map(row => row.state), order.map(row => row[0]));
 for (const prefix of run.tape.slice(0, 2)) assert.deepEqual(prefix, prior.tape.find(entry => entry.state === prefix.state));
 const lines = [];
 for (const [i, entry] of run.tape.entries()) {
  if (i < 2) continue;
  const {state, type, key, control, center} = entry;
  const before = run.states[i - 1];
  const after = run.states[i];
  const events = after.events.filter(event => event.trusted);
  if (type === 'key') {
   assert.equal(entry.focus, 'pick-zero', state);
   assert.equal(before.focus.target, entry.focus, state);
   assert.ok(events.some(event => event.type === 'keydown' && event.key === key && event.picking &&
    !event.owner && !event.beforeDefault), state);
   lines.push([state, type, key].join(' '));
   continue;
  }
  const node = before.nodes[control];
  assert.ok(node?.visible && node.hit && !node.disabled, state);
  assert.deepEqual(center, node.center, state);
  const [x, y] = [center[0] - left, center[1] - top];
  assert.ok(x >= 0 && y >= 0 && x < width && y < height, state);
  assert.ok(events.some(event => event.type === 'click' && event.control === control && !event.owner &&
   event.point?.every((point, axis) => Math.abs(point - center[axis]) < 1)), state);
  if (state === 'cancel-footer') {
   assert.ok(after.events.some(event => event.type === 'click' && event.control === 'picker' && !event.trusted), state);
  }
  if (state === 'applied') {
   assert.equal(entry.selector, pointSelector);
   assert.deepEqual(before.targetHits, [], 'stock button has no geometry hit at its centre');
   assert.equal(node.hitTarget, 'stock-bottom:4');
  }
  lines.push([state, type, x, y].join(' '));
 }
 return lines.join('\n') + '\n';
}

function rect(node, [left, top]) {
 if (!node?.visible) return [-1, -1, -1, -1];
 const [x, y, w, h] = node.box;
 assert.ok(w > 0 && h > 0);
 return [x - left, y - top, w, h];
}

function expected(run, prefix, fixture, crop) {
 const [closed, top] = run.states;
 const applied = run.states.at(-1);
 const opening = run.states.find(row => row.state === 'open-toggle');
 const chosen = run.states.find(row => row.state === 'open-choose').handles.find(handle => handle.id === 'stock-bottom:4');
 const original = prefix.states.find(row => row.state === 'editor-top');
 assert.deepEqual([run.width, run.height, run.hasTouch], [prefix.width, prefix.height, prefix.hasTouch]);
 assert.deepEqual([top.activity.resultPaths, top.identity.modelHash],
  [original.project.resultPaths, original.project.model.hash]);
 for (const row of [closed, top]) {
  const reference = prefix.states.find(entry => entry.state === row.state);
  assert.deepEqual([row.camera.view, row.nodes.canvas.box, row.focus.target, row.focus.ring],
   [reference.camera.view, reference.nodes.canvas.box, reference.focus.target, reference.focus.ring]);
  const {model, resultPaths, visiblePaths, ...project} = reference.project;
  assert.deepEqual(row.project, project);
 }
 assert.deepEqual(run.features, {points: 0, holes: 0, rims: 0, source: top.source, sample: []});
 assert.deepEqual(top.setup.origin.position, [0, 0, 0]);
 assert.deepEqual(opening.camera.view, [-0.65, 0.8, 0, ...top.camera.view.slice(3)]);
 assert.deepEqual(chosen.xyz, [36, 36, top.setup.block.bottom]);
 assert.deepEqual(applied.setup.origin.position, chosen.xyz);
 assert.deepEqual(applied.setup, {...top.setup, ref: 'stock', point: '4', z: 'stock-bottom',
  origin: {...top.setup.origin, position: chosen.xyz, zLabel: 'Base do bloco'}});
 assert.deepEqual([applied.focus.control, applied.nodes.status.text, applied.nodes.hint.text],
  ['picker', 'Zero definido na vista 3D: base do bloco. Calcule novamente o percurso.',
   'XY: centro do bloco. Z: Base do bloco. Recalcule o percurso.']);

 const handleOrder = ['stock-top', 'stock-bottom'].flatMap(plane => Array.from({length: 9}, (_, i) => plane + ':' + i));
 return run.states.map(row => {
  const {state, nodes, activity, owner, project, setup, camera, focus} = row;
  const picking = state.startsWith('open-');
  const changed = state === 'applied';
  const beforeReplay = ['closed', 'editor-top'].includes(state);
  assert.deepEqual(row.screen, [run.width, run.height, 1], state);
  assert.deepEqual(row.crop, crop, state);
  sealed(flow, row.shot);
  assert.deepEqual(owner, {present: false, active: false, open: false, playing: false, pendingFrame: false, prior: false}, state);
  assert.equal(row.panel.panel, null, state);
  assert.ok(!nodes.timeline.visible && !nodes.contact.visible && !nodes.inspector.visible, state);
  assert.ok(!activity.modal && !activity.packDialog && !activity.busy && !activity.worker && !activity.recalculation, state);
  assert.deepEqual([activity.picking, activity.result, activity.drawnPathPolicy], [picking, !changed, !picking && !changed], state);
  assert.deepEqual([activity.resultPaths, activity.availablePaths],
   changed ? [null, []] : [top.activity.resultPaths, [68]], state);
  assert.deepEqual(row.identity, {...top.identity, result: !changed}, state);
  assert.equal(activity.retiredStock, hash(fixture.heights), state);
  assert.ok(activity.retiredPaused && !activity.retiredAcknowledged, state);
  if (!beforeReplay) {
   assert.deepEqual(project, {...top.project, revision: top.project.revision + Number(changed),
    version: top.project.version + Number(changed)}, state);
   assert.deepEqual(camera.view, opening.camera.view, state);
  }
  if (!changed) assert.deepEqual(setup, top.setup, state);
  assert.deepEqual([nodes.picker.pressed, nodes.limits.checked, nodes.paths.checked, nodes.simPaths.checked],
   [String(picking), true, true, false], state);
  assert.equal(nodes.legend.visible, !run.hasTouch && !picking, state);
  assert.equal(nodes.footer?.visible ?? false, run.hasTouch && picking, state);
  assert.equal(nodes.footerCancel?.visible ?? false, run.hasTouch && picking, state);
  assert.equal(nodes.canvas.box[3], top.nodes.canvas.box[3] - (run.hasTouch && picking ? 84 : 0), state);
  assert.equal(camera.frame.anchorY, picking ? -10 : 0, state);
  assert.deepEqual(row.handles.map(handle => handle.id), handleOrder, state);
  assert.equal(row.handles.filter(handle => handle.visible).length, picking ? 18 : 0, state);
  if (picking) {
   assert.ok(row.features?.model && row.features.instance === project.selected && !row.features.preview, state);
   for (const key of ['points', 'holes', 'rims', 'markers']) assert.deepEqual(row.features[key], [], state);
  } else {
   assert.equal(row.features, null, state);
  }
  if (changed) assert.ok(nodes.export.disabled && nodes.code.disabled && !nodes.generate.disabled, state);
  if (!beforeReplay) {
   assert.deepEqual([focus.target, focus.control], state === 'cancel-footer' ? ['body', null] : ['pick-zero', 'picker'], state);
   // A pointer press on the already keyboard-focused picker preserves its ring.
   const ring = state === 'cancel-escape' || state === (run.hasTouch ? 'open-footer' : 'open-choose');
   assert.equal(focus.ring, ring, state);
  }

  const values = [
   +activity.picking, +activity.result, +activity.drawnPathPolicy, +owner.present,
   project.revision, project.edits, +project.dirty, project.version, +setup.point, ...setup.origin.position,
   ...camera.view, ...camera.samples.flat(), +(focus.control === 'picker'), +(focus.target === 'body'),
   +nodes.paths.checked, +nodes.limits.checked, ...controls.flatMap(key => rect(nodes[key], crop)),
   ...row.handles.flatMap(handle => rect(handle, crop))
  ];
  assert.ok(values.length === 140 && values.every(Number.isFinite), state);
  return {state, values, referenceFocus: focus};
 }).slice(2);
}

function compare(line, oracle) {
 const fields = line.split('|');
 assert.equal(fields.length, 2, oracle.state);
 const [state, raw] = fields;
 assert.equal(state, oracle.state);
 const tokens = raw.split(' ');
 const values = tokens.map(Number);
 assert.ok(tokens.every(Boolean) && values.length === 140 && values.every(Number.isFinite), state);
 const differences = oracle.values.flatMap((value, i) => value === values[i] ? [] : [[i, value, values[i]]]);
 if (differences.length) console.log('DRIFT', state, differences.length, differences.slice(0, 14));
 return {state, values, differences, referenceFocus: oracle.referenceFocus};
}

function images(run, stem, route, crop) {
 const {PNG} = require(join(dirname(require.resolve('playwright-core/package.json')), 'lib/utilsBundle.js'));
 const [,, width, height] = crop;
 return run.states.slice(2).map(row => {
  const frame = PNG.sync.read(sealed(flow, row.shot));
  assert.deepEqual([frame.width, frame.height, 1], row.screen);
  const target = new PNG({width, height});
  PNG.bitblt(frame, target, ...crop, 0, 0);
  const bytes = PNG.sync.write(target);
  const name = stem + '-' + row.state + '.' + route;
  const result = pair({ref: () => bytes, get, put, hash, PNG}, 'EditorZero', name,
   {file: row.shot.file, hash: hash(bytes)});
  return {...result, differentFraction: result.different / (width * height)};
 });
}

async function main() {
 assert.equal(process.env.OFICINA_LIVE_PICKER, 'editor-zero');
 const source = report(flow, digest);
 const exitReport = report(exit, exitDigest);
 const machine = report('region-machine-display');
 const {runs, modelRendererMesh, prepare, dry, probe, route} = await options(machine);
 for (const key of ['browser', 'bundle', 'producer']) {
  assert.equal(source[key], exitReport[key]);
  assert.equal(source[key], machine[key]);
 }
 assert.deepEqual(source.runs.map(run => run.mode), Object.keys(crops));
 let failed = 0;
 for (const machineRun of runs) {
  const {mode} = machineRun;
  const run = source.runs.find(item => item.mode === mode);
  const prefix = exitReport.runs.find(item => item.mode === mode && item.route === 'close-button');
  assert.ok(run?.passed && !run.errors.length && !run.limits.length && run.op === 'parallel');
  assert.ok(prefix?.passed && !prefix.errors.length && !prefix.limits.length);
  assert.deepEqual(run.reference, {name: exit, report: exitDigest, route: 'close-button'});
  const fixture = inputs(machineRun, modelRendererMesh);
  const crop = crops[mode];
  const stem = mode + '-editor-zero';
  const actions = tape(run, prefix, crop);
  const rows = expected(run, prefix, fixture, crop);
  if (prepare) {
   if (!dry) put(stem + '.actions', actions);
   console.log(stem, rows.length, 'states', hash(actions), dry ? 'dry-run' : 'prepared');
   continue;
  }
  const output = stem + '.' + route;
  assert.equal(get(stem + '.actions').toString(), actions);
  const mesh = get(output + '.after-mesh');
  const paths = get(output + '.after-packed');
  assert.ok(mesh.equals(fixture.upload), output + ' after-mesh');
  assert.equal(paths.length, 0, output + ' after-packed was not cleared');
  const lines = get(output + '.txt').toString().replace(/\r?\n$/, '').split(/\r?\n/);
  assert.equal(lines.length, rows.length, output);
  const observations = rows.map((row, i) => compare(lines[i], row));
  const failures = observations.filter(row => row.differences.length).length;
  failed += failures;
  if (!probe) {
   put(output + '.json', JSON.stringify({sha, crop, route, references: {...digests, [flow]: digest, [exit]: exitDigest},
    mesh: hash(mesh), paths: {bytes: paths.length, hash: hash(paths)}, observations, shots: images(run, stem, route, crop)},
   null, 2) + '\n');
  }
  console.log(output, observations.length, 'states', failures, 'divergent');
 }
 assert.equal(failed, 0, 'editor origin discrepancies');
}

main().catch(error => {
 console.error(error);
 process.exitCode = 1;
});
