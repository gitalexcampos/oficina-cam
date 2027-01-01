// REG-ZERO-41. Compare the real rejection after confirming a new XYZ block origin.
'use strict';
const assert = require('node:assert/strict');
const {join, dirname} = require('node:path');
const {sha, hash} = require('./region-origin-surface-input.cjs');
const pair = require('./viewport-pair.cjs');
const {get, put, sealed, report, digests, packedHash, inputs, options} =
 require('./region-machine-display-check.cjs');

const flow = 'region-editor-empty';
const digest = '5e83cfda85c75fcdb8a46acd5912c55b313e99d4414fdee8db2d4d56b9155e5e';
const exit = 'region-machine-exit';
const exitDigest = '7e7feeb3b787e8836b468e448e6506cfaf819ceb53532923ca15408a07413e8e';
const origin = 'region-editor-origin';
const originDigest = '902f739aa7fef503bc63c87d9fa635a05bc11d6f0f47a502fc3d8a33177a7fea';
const crops = {classic: [0, 71, 1440, 829], landscape: [0, 44, 1024, 724], portrait: [0, 44, 768, 980]};
const rectangles = ['canvas', 'picker', 'inspector', 'scroll', 'close', 'sim-timeline', 'sim-play', 'sim-reset',
 'sim-end', 'sim-progress', 'sim-speed', 'trigger', 'command', 'status'];
const controls = ['sim-play', 'sim-reset', 'sim-end', 'sim-progress', 'sim-speed', 'sim-view', 'sim-inspect',
 'sim-quality', 'sim-material', 'sim-machine', 'sim-show-paths', 'sim-show-tool', 'simulate-program'];
const labels = ['status', 'sim-state', 'sim-detail', 'sim-note', 'sim-scope'];
const kinds = {success: 0, info: 1, error: 2};
const count = 128;
// The finalized reference measures the status text element, which shares its row with the estimate.
// Compare its box with text-layout tolerance, preserving the change in usable width and the entire footer in pairs.
const statusTolerance = [4, 4, 12, 4];
const statusBoxStart = 108;

function pathCounts(closed, mode) {
 const flow = 'region-tablet-inspector';
 const tablet = report(flow).runs.find(run => run.mode === (mode === 'portrait' ? 'portrait' : 'landscape'));
 const specimen = tablet.paths;
 assert.ok(tablet.passed && !tablet.errors.length && specimen.equalsJob);
 assert.equal(specimen.hash, specimen.jobHash);
 assert.equal(specimen.hash, closed.project.paths);
 const paths = JSON.parse(sealed(flow, specimen).toString());
 assert.ok(paths.every(path => Array.isArray(path) && path.length > 0));
 const counts = [paths.length, paths.reduce((total, path) => total + path.length, 0)];
 assert.deepEqual(counts, [specimen.chains, specimen.points]);
 assert.equal(counts[0], closed.project.pathCount);
 return counts;
}

function tape(run, prefix, [left, top, width, height]) {
 const pointer = run.hasTouch ? 'tap' : 'click';
 const order = [
  ['side', pointer, 'side'], ['closed', pointer, 'close'], ['open-zero', pointer, 'picker'],
  ['confirmed', pointer, 'point'], ...(run.hasTouch ? [['menu-open', pointer, 'trigger']] : []),
  ['empty', pointer, 'command'], ['empty-close', pointer, 'close'],
  ...(run.hasTouch ? [['menu-reopen', pointer, 'trigger']] : []),
  ['empty-reopen', pointer, 'command'], ['empty-escape', 'key', undefined, 'Escape'],
 ];
 assert.deepEqual(run.tape.map(({state, type, control, key}) => [state, type, control, ...(key ? [key] : [])]), order);
 assert.deepEqual(run.states.map(row => row.state), ['stop', ...order.map(entry => entry[0])]);
 assert.deepEqual(run.tape[1], prefix.tape.find(item => item.state === 'closed'));
 const lines = run.tape.map(({state, type, control, key, center}, i) => {
  const before = run.states[i], after = run.states[i + 1];
  const events = after.events.filter(event => event.trusted);
  if (type === 'key') {
   assert.ok(events.some(event => event.type === 'keydown' && event.key === key && event.open && !event.owner), state);
   return [state, type, key].join(' ');
  }
  const node = before.nodes[control];
  assert.ok(node?.visible && node.hit && !node.disabled, state);
  assert.deepEqual(center, node.center, state);
  const [x, y] = [center[0] - left, center[1] - top];
  assert.ok(x >= 0 && y >= 0 && x < width && y < height, state);
  assert.ok(events.some(event => event.control === control && event.type === 'click' &&
   event.point?.every((coordinate, axis) => Math.abs(coordinate - center[axis]) < 1)), state);
  if (state === 'confirmed') {
   assert.equal(run.tape[i].selector, 'button.zero-handle[data-zero-plane="stock-bottom"][data-zero-point="4"]');
   assert.deepEqual([before.origin.candidates, before.origin.rims, before.origin.rimHits], [0, 0, 0]);
  }
  return [state, type, x, y].join(' ');
 });
 return lines.slice(1).join('\n') + '\n';
}

function rectangle(node, [left, top]) {
 if (!node?.visible) return [-1, -1, -1, -1];
 const [x, y, w, h] = node.box;
 assert.ok(w > 0 && h > 0);
 return [x - left, y - top, w, h];
}

function expected(run, prefix, zero, fixture, crop, counts) {
 const [stop, , closed, , confirmed] = run.states;
 const original = prefix.states.find(row => row.state === 'closed');
 const picked = zero.states.find(row => row.state === 'applied');
 assert.deepEqual([closed.camera.view, closed.nodes.canvas.box, closed.focus.target, closed.focus.ring],
  [original.camera.view, original.nodes.canvas.box, original.focus.target, original.focus.ring]);
 assert.equal(closed.project.mesh, original.project.model.hash);
 assert.equal(closed.project.paths, original.project.resultPaths);
 assert.equal(stop.retired.heights, hash(fixture.heights));
 assert.ok(stop.retired.paused && !stop.retired.acknowledged);
 assert.equal(closed.project.pathCount, counts[0]);
 const calculatedStatus = 'Percurso calculado: ' + counts[0].toLocaleString('pt-BR') + ' passes e ' +
  counts[1].toLocaleString('pt-BR') + ' pontos. Use Simular para conferir e adicione à sequência.';
 assert.deepEqual(closed.origin.position, [0, 0, 0]);
 assert.deepEqual([confirmed.project.revision, confirmed.project.version], [closed.project.revision + 1, closed.project.version + 1]);

 return run.states.slice(2).map((row, i) => {
  const {state, nodes, flags, camera, project, origin, identity} = row;
  const open = state === 'empty' || state === 'empty-reopen';
  const menu = state === 'menu-open' || state === 'menu-reopen';
  const changed = i >= 2;
  const afterRefusal = ['empty', 'empty-close', 'menu-reopen', 'empty-reopen', 'empty-escape'].includes(state);
  const choosing = state === 'open-zero';
  assert.deepEqual(row.screen, [run.width, run.height, 1], state);
  assert.deepEqual(row.shot.crop, crop, state);
  sealed(flow, row.shot);
  assert.deepEqual(row.retired, stop.retired, state);
  assert.ok(!flags.owner && !flags.active && !flags.playing && !flags.raf && !flags.target && !flags.lastDraw &&
   !flags.worker && !flags.cavityWorker && !flags.calculation && !flags.modal && !flags.pack, state);
  assert.equal(flags.picking, choosing, state);
  assert.deepEqual([flags.open, nodes.inspector.visible, nodes['sim-timeline'].visible, nodes.close.visible],
   [open, open, open, open], state);
  assert.deepEqual([row.panel.workbench, row.panel.panel, row.panel.tab],
   ['xyz', open ? 'simulation' : null, open ? 'simulation' : null], state);
  assert.deepEqual([flags.saved, flags.savedLimits], open ? [confirmed.camera.view, true] : [null, null], state);
  assert.equal(row.menu.expanded, menu, state);
  assert.ok(identity.model && identity.assembly && identity.result === !changed, state);
  assert.deepEqual(project, {...closed.project,
   revision: closed.project.revision + Number(changed), version: closed.project.version + Number(changed),
   paths: changed ? null : closed.project.paths, pathCount: changed ? null : closed.project.pathCount}, state);
  assert.deepEqual([project.entries, project.draft, project.offset], [0, [true, null, false, null], 'G54'], state);
  // The helper may return paths during G54 picking. The scene suppresses drawing separately.
  assert.deepEqual(row.visiblePaths, changed ? [] : [counts[0]], state);
  assert.deepEqual(origin.position, changed ? picked.setup.origin.position : closed.origin.position, state);
  assert.deepEqual(origin.axes, picked.setup.origin.axes, state);
  assert.equal(origin.geometry, null, state);
  assert.equal(Number(origin.point), changed ? 4 : 0, state);
  if (changed) {
   assert.equal(origin.z, 'stock-bottom', state);
   assert.ok(nodes.export.disabled && nodes.code.disabled && !nodes.generate.disabled, state);
  }
  assert.equal(nodes['calculation-status'].kind, afterRefusal ? 'error' : changed ? 'info' : 'success', state);
  if (!changed) assert.equal(nodes.status.text, calculatedStatus, state);
  if (afterRefusal) assert.equal(nodes.status.text, run.states.find(item => item.state === 'empty').nodes.status.text, state);
  if (open) {
   assert.equal(nodes.status.text, 'Calcule uma operação ou adicione operações à sequência.', state);
   assert.equal(nodes['sim-state'].text, 'Calcule um percurso para simular.', state);
   assert.equal(nodes['sim-note'].text, stop.nodes['sim-note'].text, state);
   assert.ok(nodes['sim-note'].text.startsWith('Topo inicial: G54 Z0.000 mm.'), state);
   assert.deepEqual(['sim-progress', 'sim-speed', 'sim-percent', 'sim-time', 'sim-position', 'sim-volume']
    .map((name, i) => nodes[name][i < 2 ? 'value' : 'text']),
    ['0', '1', '0%', '00:00 / 00:00', 'X —   Y —   Z —', 'Removido ≈ 0 cm³'], state);
  }
  assert.ok(!nodes['sim-contact'].visible && !nodes['sim-safety'].visible && !nodes['sim-region-field'].visible, state);
  if (state === 'empty-close' || state === 'empty-escape') {
   assert.deepEqual(camera.view, confirmed.camera.view, state);
   assert.equal(nodes.showlimits.checked, confirmed.nodes.showlimits.checked, state);
  }
  return measurement(row, crop);
 });
}

// Both the rejection and subsequent input traces use these same metrics.
function measurement(row, crop) {
 const {state, nodes, flags, camera, project, origin, focus, identity} = row;
 const open = flags.open;
 const values = [
  +flags.picking, +identity.result, +(identity.result && nodes.showpath.checked && !flags.picking), +flags.owner,
  project.revision, project.edits, +project.dirty, project.version, Number(origin.point), ...origin.position,
  ...camera.view, ...camera.samples.flat(), +(focus.control === 'picker'), +(focus.target === 'body'),
  +nodes.showpath.checked, +nodes.showlimits.checked,
 ];
 assert.equal(values.length, 40, state);
 values.push(+flags.open, +!!flags.saved, flags.savedLimits === null ? -1 : +flags.savedLimits, +row.menu.expanded,
  +(focus.control === 'command'), +(focus.control === 'trigger'), +(focus.control === 'command' && focus.ring),
  +(focus.control === 'trigger' && focus.ring), kinds[nodes['calculation-status'].kind], +nodes['sim-timeline'].visible,
  ...(flags.saved ?? Array(6).fill(-1)), ...rectangles.flatMap(name => rectangle(nodes[name], crop)),
  ...controls.map(name => !open || nodes[name]?.disabled == null ? -1 : +nodes[name].disabled),
  nodes.scroll.scroll[1], nodes.scroll.scroll[3], nodes.scroll.scroll[5]);
 assert.ok(values.length === count && values.every(Number.isFinite), state);
 const text = labels.map(name => nodes[name]?.visible ? nodes[name].text : '');
 assert.ok(text.every(label => typeof label === 'string' && !/[\t\n\r|]/.test(label)), state);
 return {state, values, text};
}

function compare(line, oracle) {
 const parts = line.split('|');
 assert.equal(parts.length, 3, oracle.state);
 const [state, raw, words] = parts;
 assert.equal(state, oracle.state);
 const tokens = raw.split(' ');
 const values = tokens.map(Number), text = words.split('\t');
 assert.ok(tokens.every(Boolean) && values.length === oracle.values.length && values.every(Number.isFinite), state);
 assert.equal(text.length, labels.length, state);
 const differences = oracle.values.flatMap((value, i) => {
  const tolerance = value !== -1 && values[i] !== -1 ? statusTolerance[i - statusBoxStart] ?? 0 : 0;
  return Math.abs(value - values[i]) <= tolerance ? [] : [[i, value, values[i]]];
 });
 const textDifferences = oracle.text.flatMap((label, i) => label === text[i] ? [] : [[labels[i], label, text[i]]]);
 if (differences.length || textDifferences.length) {
  console.log('DRIFT', state, differences.length, differences.slice(0, 14), textDifferences);
 }
 return {state, values, text, differences, textDifferences};
}

function images(shots, stem, route, crop, source, title) {
 const {PNG} = require(join(dirname(require.resolve('playwright-core/package.json')), 'lib/utilsBundle.js'));
 const [,, width, height] = crop;
 return shots.map(row => {
  const full = PNG.sync.read(sealed(source, row.shot));
  assert.deepEqual([full.width, full.height, 1], row.screen);
  const cut = new PNG({width, height});
  PNG.bitblt(full, cut, ...crop, 0, 0);
  const bytes = PNG.sync.write(cut);
  const result = pair({ref: () => bytes, get, put, hash, PNG}, title, stem + '-' + row.state + '.' + route,
   {file: row.shot.file, hash: hash(bytes)});
  return {...result, differentFraction: result.different / (width * height)};
 });
}

async function main(extension) {
 const scenario = extension?.scenario ?? 'editor-empty';
 assert.equal(process.env.OFICINA_LIVE_PICKER, scenario);
 const name = 'region-' + scenario;
 const title = extension?.title ?? 'EditorEmpty';
 const source = report(flow, digest);
 const trace = extension ? report(name, extension.digest) : source;
 const exitReport = report(exit, exitDigest);
 const originReport = report(origin, originDigest);
 const machine = report('region-machine-display');
 const {runs, modelRendererMesh, prepare, dry, probe, route} = await options(machine);
 for (const key of ['browser', 'bundle', 'producer']) {
  assert.equal(source[key], trace[key]);
  assert.equal(source[key], exitReport[key]);
  assert.equal(source[key], originReport[key]);
  assert.equal(source[key], machine[key]);
 }
 assert.deepEqual(source.runs.map(run => run.mode), Object.keys(crops));
 assert.deepEqual(trace.runs.map(run => run.mode), Object.keys(crops));
 let failed = 0;
 for (const machineRun of runs) {
  const {mode} = machineRun, crop = crops[mode];
  const run = source.runs.find(item => item.mode === mode);
  const sample = trace.runs.find(item => item.mode === mode);
  const prefix = exitReport.runs.find(item => item.mode === mode && item.route === 'close-button');
  const picker = originReport.runs.find(item => item.mode === mode);
  for (const data of [run, prefix, picker, sample]) {
   assert.ok(data?.passed && !data.errors.length && !data.limits.length && data.op === 'parallel');
   assert.deepEqual([data.width, data.height, data.hasTouch], [machineRun.width, machineRun.height, machineRun.hasTouch]);
  }
  assert.deepEqual(run.references, {[exit]: exitDigest, [origin]: originDigest});
  const fixture = inputs(machineRun, modelRendererMesh);
  const stem = mode + '-' + scenario;
  const counts = pathCounts(run.states[2], mode);
  const countsFile = stem + '.paths-counts', countsText = counts.join(' ') + '\n';
  const base = {actions: tape(run, prefix, crop), rows: expected(run, prefix, picker, fixture, crop, counts)};
  if (extension) assert.deepEqual(sample.references, {[flow]: digest});
  const {actions, rows} = extension ? extension.extend(sample, crop, run, base) : base;
  const shots = sample.states.slice(-rows.length);
  assert.deepEqual(shots.map(item => item.state), rows.map(row => row.state));
  if (prepare) {
   if (!dry) {
    put(stem + '.actions', actions);
    put(countsFile, countsText);
   }
   console.log(stem, rows.length, 'states,', rows[0].values.length, 'fields,', labels.length, 'labels', hash(actions), dry ? 'dry-run' : 'prepared');
   continue;
  }
  const output = stem + '.' + route;
  assert.equal(get(stem + '.actions').toString(), actions);
  assert.equal(get(countsFile).toString(), countsText);
  assert.ok(get(output + '.mesh').equals(fixture.upload), output + ' mesh');
  assert.equal(hash(get(output + '.packed')), packedHash, output + ' packed');
  const mesh = get(output + '.after-mesh'), paths = get(output + '.after-packed');
  assert.ok(mesh.equals(fixture.upload), output + ' after-mesh');
  assert.equal(paths.length, 0, output + ' after-packed was not cleared');
  const lines = get(output + '.txt').toString().replace(/\r?\n$/, '').split(/\r?\n/);
  assert.equal(lines.length, rows.length, output);
  const observations = rows.map((row, i) => compare(lines[i], row));
  const failures = observations.filter(row => row.differences.length || row.textDifferences.length).length;
  failed += failures;
  if (!probe) {
   put(output + '.json', JSON.stringify({sha, crop, route, references: {...digests, [flow]: digest, [exit]: exitDigest,
    [origin]: originDigest, [name]: extension?.digest ?? digest}, mesh: hash(mesh), paths: {before: packedHash, afterBytes: paths.length, afterHash: hash(paths)},
    statusTolerance, observations, shots: images(shots, stem, route, crop, name, title)}, null, 2) + '\n');
  }
  console.log(output, observations.length, 'states', failures, 'divergent');
 }
 assert.equal(failed, 0, 'editor empty discrepancies');
}

module.exports = {main, measurement, rectangle};
if (require.main === module) main().catch(error => {
 console.error(error);
 process.exitCode = 1;
});
