// @ts-check
// REG-ZERO-40. Compare the real editor legend and the confirmed origin after leaving simulation.
'use strict';
const assert = require('node:assert/strict');
const {join, dirname} = require('node:path');
const {sha, hash} = require('./region-origin-surface-input.cjs');
const pair = require('./viewport-pair.cjs');
const {get, put, sealed, report, digests, packedHash, inputs, options} =
 require('./region-machine-display-check.cjs');

const flow = 'region-editor-legend';
const digest = '75d0018289b1dcce067323cfd49c1a53d542be5773651bd8ea973dc7f1f53d0f';
const exit = 'region-machine-exit';
const exitDigest = '7e7feeb3b787e8836b468e448e6506cfaf819ceb53532923ca15408a07413e8e';
const origin = 'region-editor-origin';
const originDigest = '902f739aa7fef503bc63c87d9fa635a05bc11d6f0f47a502fc3d8a33177a7fea';
const crops = {classic: [0, 71, 1440, 800], landscape: [0, 44, 1024, 694], portrait: [0, 44, 768, 950]};
const rects = ['canvas', 'picker', 'legend', 'trigger', 'paths', 'pathsLabel', 'limits', 'limitsLabel'];
const descriptions = ['Modelo STL', 'Entrada · hélice / rampa', 'Corte programado', 'Deslocamento / fora do bloco'];

function tape(run, prefix, [left, top, width, height]) {
 const pointer = run.hasTouch ? 'tap' : 'click';
 const order = [['closed', pointer, 'close'], ...(run.hasTouch ? [['legend-open', pointer, 'trigger']] : []),
  ['passive-row', pointer, 'row'], ['limits-off', pointer, run.hasTouch ? 'limitsLabel' : 'limits'],
  ...(run.hasTouch ? [
   ['paths-off', pointer, 'paths'], ['outside', pointer, 'canvas'], ['escape', 'key', 'canvas', 'Escape'],
   ['legend-close', pointer, 'trigger'], ['legend-reopen', pointer, 'trigger'],
   ['paths-on', pointer, 'pathsLabel'], ['limits-on', pointer, 'limits']
  ] : [
   ['limits-enter', 'key', 'limits', 'Enter'], ['limits-on', 'key', 'limits', 'Space'],
   ['paths-off', pointer, 'pathsLabel'], ['paths-enter', 'key', 'paths', 'Enter'],
   ['paths-on', 'key', 'paths', 'Space']
  ]),
  ['open-zero', pointer, 'picker'], ['confirmed', pointer, 'point'],
  ...(run.hasTouch ? [['confirmed-legend-close', pointer, 'trigger'], ['confirmed-legend-open', pointer, 'trigger']] : [])
 ];
 assert.deepEqual(run.tape.map(({state, type, control, key}) => [state, type, control, ...(key ? [key] : [])]), order);
 assert.deepEqual(run.states.map(row => row.state), ['stop', ...order.map(entry => entry[0])]);
 assert.deepEqual(run.tape[0], prefix.tape.find(item => item.state === 'closed'));
 const lines = [];
 for (const [i, entry] of run.tape.entries()) {
  const {state, type, control, key, center} = entry;
  const before = run.states[i], after = run.states[i + 1];
  const node = before.nodes[control];
  const events = after.events.filter(event => event.trusted);
  if (type === 'key') {
   assert.equal(before.focus.control, control, state);
   assert.ok(events.some(event => event.type === 'keydown' && event.control === control &&
    event.key === (key === 'Space' ? ' ' : key) && !event.owner), state);
   lines.push([state, type, key].join(' '));
   continue;
  }
  assert.ok(node?.visible && !node.disabled, state);
  const [x, y] = [center[0] - left, center[1] - top];
  assert.ok(x >= 0 && y >= 0 && x < width && y < height, state);
  if (control === 'canvas') {
   const [cx, cy, w, h] = node.box;
   assert.ok(center[0] >= cx && center[0] < cx + w && center[1] >= cy && center[1] < cy + h, state);
  } else {
   assert.ok(node.hit, state);
   assert.deepEqual(center, node.center, state);
  }
  const eventName = control === 'canvas' ? 'pointerdown' : 'click';
  assert.ok(events.some(event => event.control === control && event.type === eventName &&
   event.point?.every((coordinate, axis) => Math.abs(coordinate - center[axis]) < 1)), state);
  if (state === 'confirmed') {
   assert.equal(entry.selector, 'button.zero-handle[data-zero-plane="stock-bottom"][data-zero-point="4"]');
   assert.equal(before.picker.targetHits, 0);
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

function expected(run, prefix, zero, fixture, crop) {
 const [stop, closed] = run.states;
 const original = prefix.states.find(row => row.state === 'closed');
 const picked = zero.states.find(row => row.state === 'applied');
 assert.deepEqual([closed.camera.view, closed.nodes.canvas.box, closed.focus.target, closed.focus.ring],
  [original.camera.view, original.nodes.canvas.box, original.focus.target, original.focus.ring]);
 assert.equal(closed.project.modelHash, original.project.model.hash);
 assert.equal(closed.project.resultPaths, original.project.resultPaths);
 assert.equal(stop.retired.heights, hash(fixture.heights));
 assert.ok(closed.retired.paused && !closed.retired.acknowledged);
 assert.deepEqual(closed.legend.visibleResultPaths, [68]);
 assert.deepEqual(closed.origin.position, [0, 0, 0]);
 assert.equal(closed.origin.workOffset, 'G54');
 assert.equal(stop.legend.visible, !run.hasTouch);
 assert.equal(stop.nodes.trigger?.visible ?? false, false);

 const toggleStates = { 'limits-off': ['limits', false], 'limits-on': ['limits', true],
  'paths-off': ['paths', false], 'paths-on': ['paths', true] };
 const showStates = { 'legend-open': true, 'legend-close': false, 'legend-reopen': true,
  'confirmed-legend-close': false, 'confirmed-legend-open': true };
 const final = ['confirmed', 'confirmed-legend-close', 'confirmed-legend-open'];
 let revision = closed.project.revision;
 let checked = {paths: true, limits: true};
 let classOpen = false;
 let expanded = -1;

 return run.states.slice(1).map(row => {
  const {state, nodes, owner, camera, project, picker, origin, legend, focus, identity} = row;
  const confirmed = final.includes(state);
  const choosing = state === 'open-zero';
  const previous = run.states[run.states.indexOf(row) - 1];
  assert.deepEqual(row.screen, [run.width, run.height, 1], state);
  const [rx, ry, rw, rh] = nodes.main.box;
  const [, y, w, h] = crop;
  assert.deepEqual(row.shot.crop, [Math.floor(rx), Math.floor(ry), Math.ceil(rx + rw) - Math.floor(rx),
   Math.ceil(ry + rh) - Math.floor(ry)], state);
  assert.equal(Math.ceil(ry + rh), y + h, state);
  assert.equal(w, run.width);
  sealed(flow, row.shot);
  assert.deepEqual(row.retired, stop.retired, state);
  assert.ok(!owner.present && !owner.active && !owner.open && !owner.playing && !owner.pending && !owner.modal && !owner.pack, state);
  assert.ok(!nodes.timeline.visible && !nodes.contact.visible && !nodes.inspector.visible, state);
  assert.ok(identity.model && identity.assembly && identity.result === !confirmed, state);
  assert.equal(project.resultPaths, confirmed ? null : closed.project.resultPaths, state);
  assert.equal(project.modelHash, closed.project.modelHash, state);
  if (toggleStates[state]) {
   const [control, active] = toggleStates[state];
   checked = {...checked, [control]: active};
   revision++;
   assert.ok(row.events.some(event => event.trusted && event.type === 'input' && event.control === control && event.checked === active), state);
   assert.notEqual(row.frame.at(-1), previous.frame.at(-1), state);
  }
  if (state === 'confirmed') revision++;
  assert.deepEqual(project, {...closed.project, revision, version: closed.project.version + Number(confirmed),
   resultPaths: confirmed ? null : closed.project.resultPaths}, state);
  // The collector's local entries variable shadows the application's operations.
  // Both fields therefore count legend DOM children, never saved operations.
  assert.equal(row.entries.length, 9, state);
  assert.equal(project.entries, row.entries.length, state);
  const lines = row.entries.filter(entry => descriptions.includes(entry.text));
  assert.deepEqual(lines.map(line => line.text), descriptions, state);
  assert.ok(lines.every(entry => entry.tag === 'span' && !entry.interactive && !entry.controls.length), state);

  if (showStates[state] !== undefined) {
   classOpen = showStates[state];
   expanded = Number(classOpen);
   assert.deepEqual(row.frame, previous.frame, state + ' disclosure leaves canvas pixels');
  }
  const rawExpanded = nodes.trigger?.expanded ?? null;
  assert.ok(rawExpanded === null || ['true', 'false'].includes(rawExpanded), state);
  assert.equal(rawExpanded === null ? -1 : Number(rawExpanded === 'true'), expanded, state);
  const visible = run.hasTouch ? classOpen : !choosing;
  assert.deepEqual([legend.visible, nodes.legend.visible, legend.classOpen, legend.paths, legend.limits,
   nodes.paths.checked, nodes.limits.checked], [visible, visible, classOpen, checked.paths, checked.limits,
   checked.paths, checked.limits], state);
  assert.ok(lines.every(line => line.visible === visible), state);
  assert.deepEqual(legend.visibleResultPaths, !confirmed && checked.paths ? [68] : [], state);
  if (run.hasTouch) assert.equal(nodes.trigger.visible, !choosing, state);
  else assert.equal(nodes.trigger, null, state);
  assert.equal(picker.active, choosing, state);
  if (choosing) assert.deepEqual([picker.candidates, picker.rims, picker.targetHits], [0, 0, 0]);
  assert.deepEqual(origin.position, confirmed ? picked.setup.origin.position : closed.origin.position, state);
  assert.deepEqual(origin.axes, picked.setup.origin.axes, state);
  assert.equal(origin.workOffset, 'G54', state);
  assert.ok(origin.raster.gold > 0, state);
  if (confirmed) {
   assert.ok(nodes.export.disabled && !nodes.generate.disabled, state);
   assert.deepEqual(nodes.hint.text, picked.nodes.hint.text, state);
   assert.equal(origin.z, 'stock-bottom', state);
   if (run.hasTouch) {
    assert.equal(origin.raster.triggerHint.hit, 'button', state);
    assert.equal(origin.raster.legendHint, null, state);
   } else {
    assert.ok(origin.raster.legendHint?.inLegend && origin.raster.limitsHint?.inLegend, state);
   }
  }
  const values = [
   +picker.active, +identity.result, +(identity.result && nodes.paths.checked && !picker.active), +owner.present,
   project.revision, project.edits, +project.dirty, project.version, Number(origin.point), ...origin.position,
   ...camera.view, ...camera.samples.flat(), +(focus.control === 'picker'), +(focus.target === 'body'),
   +nodes.paths.checked, +nodes.limits.checked
  ];
  assert.equal(values.length, 40, state);
  values.push(...rects.flatMap(name => rect(nodes[name], crop)), ...lines.flatMap(line => rect(line, crop)),
   +legend.classOpen, expanded, +(focus.control === 'trigger'), +(focus.control === 'paths'),
   +(focus.control === 'limits'), +(focus.control === 'canvas'), +(focus.control === 'paths' && focus.ring),
   +(focus.control === 'limits' && focus.ring), +(focus.control === 'trigger' && focus.ring), +(focus.target === 'simulation'));
  assert.ok(values.length === 98 && values.every(Number.isFinite), state);
  return {state, values, referenceFocus: focus, referenceOrigin: origin};
 });
}

function compare(line, oracle) {
 const parts = line.split('|');
 assert.equal(parts.length, 2, oracle.state);
 const [state, raw] = parts;
 assert.equal(state, oracle.state);
 const tokens = raw.split(' ');
 const values = tokens.map(Number);
 assert.ok(tokens.every(Boolean) && values.length === 98 && values.every(Number.isFinite), state);
 const differences = oracle.values.flatMap((value, i) => value === values[i] ? [] : [[i, value, values[i]]]);
 if (differences.length) console.log('DRIFT', state, differences.length, differences.slice(0, 14));
 return {...oracle, values, differences};
}

function images(run, stem, route, crop) {
 const {PNG} = require(join(dirname(require.resolve('playwright-core/package.json')), 'lib/utilsBundle.js'));
 const [,, width, height] = crop;
 return run.states.slice(1).map(row => {
  const full = PNG.sync.read(sealed(flow, row.shot));
  assert.deepEqual([full.width, full.height, 1], row.screen);
  const cut = new PNG({width, height});
  PNG.bitblt(full, cut, ...crop, 0, 0);
  const bytes = PNG.sync.write(cut);
  const result = pair({ref: () => bytes, get, put, hash, PNG}, 'EditorLegend', stem + '-' + row.state + '.' + route,
   {file: row.shot.file, hash: hash(bytes)});
  return {...result, differentFraction: result.different / (width * height)};
 });
}

async function main() {
 assert.equal(process.env.OFICINA_LIVE_PICKER, 'editor-legend');
 const source = report(flow, digest);
 const exitReport = report(exit, exitDigest);
 const originReport = report(origin, originDigest);
 const machine = report('region-machine-display');
 const {runs, modelRendererMesh, prepare, dry, probe, route} = await options(machine);
 for (const key of ['browser', 'bundle', 'producer']) {
  assert.equal(source[key], exitReport[key]);
  assert.equal(source[key], originReport[key]);
  assert.equal(source[key], machine[key]);
 }
 assert.deepEqual(source.runs.map(run => run.mode), Object.keys(crops));
 let failed = 0;
 for (const machineRun of runs) {
  const {mode} = machineRun;
  const run = source.runs.find(item => item.mode === mode);
  const prefix = exitReport.runs.find(item => item.mode === mode && item.route === 'close-button');
  const picker = originReport.runs.find(item => item.mode === mode);
  for (const data of [run, prefix, picker]) {
   assert.ok(data?.passed && !data.errors.length && !data.limits.length && data.op === 'parallel');
   assert.deepEqual([data.width, data.height, data.hasTouch], [machineRun.width, machineRun.height, machineRun.hasTouch]);
  }
  assert.deepEqual(run.references, {[exit]: exitDigest, [origin]: originDigest});
  const fixture = inputs(machineRun, modelRendererMesh);
  const crop = crops[mode];
  const stem = mode + '-editor-legend';
  const actions = tape(run, prefix, crop);
  const rows = expected(run, prefix, picker, fixture, crop);
  if (prepare) {
   if (!dry) put(stem + '.actions', actions);
   console.log(stem, rows.length, 'states, 98 fields', hash(actions), dry ? 'dry-run' : 'prepared');
   continue;
  }
  const output = stem + '.' + route;
  assert.equal(get(stem + '.actions').toString(), actions);
  assert.ok(get(output + '.mesh').equals(fixture.upload), output + ' mesh');
  assert.equal(hash(get(output + '.packed')), packedHash, output + ' packed');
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
   put(output + '.json', JSON.stringify({sha, crop, route, references: {...digests, [flow]: digest, [exit]: exitDigest,
    [origin]: originDigest}, mesh: hash(mesh), paths: {before: packedHash, afterBytes: paths.length, afterHash: hash(paths)},
    observations, shots: images(run, stem, route, crop)}, null, 2) + '\n');
  }
  console.log(output, observations.length, 'states', failures, 'divergent');
 }
 assert.equal(failed, 0, 'editor legend discrepancies');
}

main().catch(error => {
 console.error(error);
 process.exitCode = 1;
});
