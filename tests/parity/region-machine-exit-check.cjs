// @ts-check
// REG-ZERO-37. Replay the real close command and the first interaction in the restored editor.
'use strict';
const assert = require('node:assert/strict');
const {join, dirname} = require('node:path');
const {sha, hash} = require('./region-origin-surface-input.cjs');
const pair = require('./viewport-pair.cjs');
const {get, put, sealed, linked, report, crops, digests, packedHash, inputs, options} =
 require('./region-machine-display-check.cjs');

const flow = 'region-machine-exit';
const digest = '7e7feeb3b787e8836b468e448e6506cfaf819ceb53532923ca15408a07413e8e';
const exitRoutes = ['close-button', 'escape'];
const rects = ['canvas', 'close', 'top', 'side', 'cube', 'legend', 'timeline'];
const focusGap = 'O foco em Simular no ribbon clássico fica fora do recorte da bancada e permanece pendente.';
const pathHash = 'af92c706f412c3376f20090a9b0d2c9ef49cacd6a6901eae8b2ec0bbec3e9b23';

function timeline(run, machineRef, crop) {
 const {mode, route, hasTouch, states, tape} = run;
 const [left, top, width, height] = crop;
 const pointer = hasTouch ? 'tap' : 'click';
 const order = [
  ...(hasTouch && route === 'close-button' ? [['folded', pointer, 'fold'], ['restored', pointer, 'restore']] : []),
  ['lateral', pointer, 'side'],
  ...(route === 'escape' ? [['machine-on', pointer, 'machine'], ['closed', 'key', 'machine', 'Escape']] : [['closed', pointer, 'close']]),
  ['editor-top', pointer, 'top']
 ];
 assert.deepEqual(tape.map(entry => [entry.state, entry.type, entry.control, ...(entry.key ? [entry.key] : [])]), order);
 assert.deepEqual(states.map(row => row.state), ['stop', ...order.map(item => item[0])]);
 assert.deepEqual(run.preparation, [{control: 'speed', key: 'Home'}, {control: 'region', type: 'scrollIntoView'},
  {control: 'progress', key: 'End'}]);
 const lines = ['stop'];
 let insertedScroll = null;
 for (const [i, entry] of tape.entries()) {
  const {state, type, control, key, center} = entry;
  const before = states[i], after = states[i + 1];
  const node = before.nodes[control];
  const trusted = after.events.filter(event => event.trusted);
  if (type === 'key') {
   assert.equal(before.focus.control, control, state);
   assert.equal(before.focus.target, entry.focus, state);
   assert.ok(trusted.some(event => event.type === 'keydown' && event.key === key && event.control === control &&
    !event.beforeDefault && !event.prevented && !event.picking && event.owner), state);
   lines.push([state, type, key].join(' '));
   continue;
  }
  if (state === 'machine-on' && mode === 'landscape') {
   // This producer brought the checkbox into view via the scroll port. Replay
   // the equivalent trusted wheel already captured by the frozen REG-ZERO-35.
   const wheel = machineRef.tape.find(action => action.state === 'scroll-top');
   const wheelRow = machineRef.states.find(row => row.state === 'scroll-top');
   assert.deepEqual([wheel.type, wheel.control, wheel.delta], ['wheel', 'scroll', [0, -3000]]);
   assert.deepEqual(wheel.center, before.nodes.scroll.center);
   assert.ok(wheelRow.events.some(event => event.trusted && event.type === 'wheel' && event.insideScroll &&
    event.delta[0] === 0 && event.delta[1] === -3000));
   assert.equal(after.nodes.scroll.scroll[1], wheelRow.nodes.scroll.scroll[1]);
   const [x, y] = wheel.center;
   assert.ok(x - left >= 0 && x - left < width && y - top >= 0 && y - top < height);
   lines.push(['scroll-top', 'wheel', x - left, y - top, -3000].join(' '));
   insertedScroll = {source: digests['region-machine-display'], state: wheel.state, delta: wheel.delta, center: wheel.center};
   assert.ok(node.visible && !node.hit && node.box[1] < before.nodes.scroll.box[1]);
   assert.deepEqual(center, [node.center[0], node.center[1] + before.nodes.scroll.scroll[1]]);
   assert.ok(after.nodes.machine.hit);
  } else {
   assert.ok(node.visible && node.hit, state);
   assert.deepEqual(center, node.center, state);
  }
  assert.ok(!node.disabled, state);
  const [x, y] = [center[0] - left, center[1] - top];
  assert.ok(x >= 0 && x < width && y >= 0 && y < height, state);
  assert.ok(trusted.some(event => event.type === 'click' && event.control === control &&
   event.point?.every((coordinate, axis) => Math.abs(coordinate - center[axis]) < 1)), state);
  lines.push([state, type, x, y].join(' '));
 }
 return {actions: lines.join('\n') + '\n', insertedScroll};
}

function observe(run, fixture, prior, crop) {
 const stop = run.states[0];
 const lateral = run.states.find(row => row.state === 'lateral');
 const closed = run.states.find(row => row.state === 'closed');
 const baseline = prior.states[0];
 assert.deepEqual([stop.project.revision, stop.project.edits, stop.project.dirty, stop.project.version],
  [baseline.project.revision, baseline.project.edits, baseline.project.dirty, baseline.project.version]);
 assert.equal(stop.project.resultPaths, baseline.project.paths);
 assert.equal(stop.project.resultPaths, pathHash);
 assert.deepEqual(stop.project.model, baseline.mesh);
 assert.deepEqual(stop.camera.view, baseline.camera.view);
 assert.equal(stop.retired.time, baseline.clock.time);
 assert.equal(stop.retired.heights, baseline.stock.at(-1));
 assert.equal(stop.retired.heights, hash(fixture.heights));
 assert.deepEqual(stop.retired.hit, baseline.sim.collision);
 assert.deepEqual([stop.retired.index, stop.retired.position], baseline.sim.cursor);
 assert.deepEqual([stop.retired.revision, stop.retired.removed], baseline.stock.slice(0, 2));
 assert.equal(stop.restore.same, true);
 assert.deepEqual(run.beforeSimulation, {view: stop.restore.view, limits: stop.restore.limits,
  source: 'simulationViewBefore', screenshot: null});
 assert.equal(stop.focus.control, 'progress');
 assert.notDeepEqual(lateral.camera.view, stop.restore.view);
 assert.deepEqual(closed.camera.view, stop.restore.view);

 return run.states.map(row => {
  const {state, owner, nodes, restore, renderer, project, camera, focus, identity} = row;
  const exited = ['closed', 'editor-top'].includes(state);
  assert.deepEqual(row.screen, [run.width, run.height, 1]);
  assert.deepEqual(row.workspace.clip, {x: crop[0], y: crop[1], width: crop[2], height: crop[3]});
  sealed(flow, row.shot);
  assert.deepEqual(row.retired, stop.retired, state);
  assert.ok(row.retired.paused && !row.retired.acknowledged, state);
  assert.deepEqual(restore, {...stop.restore, same: !exited, cleared: exited}, state);
  assert.deepEqual(identity, {owner: !exited, material: !exited, monitor: !exited, parameters: !exited,
   result: true, model: true, assembly: true, simulationResult: !exited}, state);
  assert.deepEqual(owner, exited ? {present: false, active: false, open: false, playing: false, pendingFrame: false,
   target: 0, clock: null, picking: false} : stop.owner, state);
  assert.deepEqual(project, {...stop.project, revision: project.revision, edits: project.edits,
   visiblePaths: project.visiblePaths}, state);
  assert.equal(renderer.machine, state === 'machine-on', state);
  assert.equal(nodes.machine.checked, renderer.machine, state);
  assert.equal(nodes.inspector.visible, !exited && state !== 'folded', state);
  assert.equal(nodes.close.visible, !exited && state !== 'folded', state);
  assert.equal(nodes.open.expanded, String(!exited), state);
  assert.equal(nodes.timeline.visible, !exited, state);
  if (exited) {
   assert.equal(row.panel.panel, null, state);
   assert.ok(!nodes.contact.visible && nodes.paths.checked && !nodes.simPaths.checked, state);
   assert.equal(nodes.limits.checked, stop.restore.limits);
   assert.ok(['play', 'reset', 'end', 'progress', 'simView', 'inspect'].every(key => nodes[key].disabled), state);
   assert.deepEqual(project.visiblePaths, [{sameResult: true, count: 68, hash: pathHash}], state);
   const previous = run.states[run.states.indexOf(row) - 1];
   const edit = state === 'editor-top' ? 1 : 0;
   assert.equal(project.edits, previous.project.edits + edit, state);
   assert.equal(project.revision, previous.project.revision + edit, state);
   assert.notEqual(renderer.canvas.at(-1), previous.renderer.canvas.at(-1), state);
  } else {
   assert.equal(row.panel.panel, 'simulation', state);
   const cameraEdit = Number(['lateral', 'machine-on'].includes(state));
   assert.equal(project.edits, stop.project.edits + cameraEdit, state);
   assert.equal(project.revision, stop.project.revision + cameraEdit + Number(renderer.machine), state);
  }
  if (state === 'editor-top') assert.deepEqual(camera.view.slice(0, 3), [0, Math.PI / 2, 0]);

  const local = name => {
   const node = nodes[name];
   if (!node?.visible) return [-1, -1, -1, -1];
   const [x, y, w, h] = node.box;
   assert.ok(w > 0 && h > 0, state + ' ' + name);
   return [x - crop[0], y - crop[1], w, h];
  };
  const values = [
   +owner.present, +owner.playing, +owner.picking, +restore.cleared, +renderer.machine,
   project.revision, project.edits, +project.dirty, project.version, +nodes.paths.checked,
   +nodes.simPaths.checked, +nodes.limits.checked, +(project.visiblePaths.length > 0),
   ...camera.view, ...camera.samples.flat(), ...rects.flatMap(local)
  ];
  assert.equal(values.length, 65, state);
  const pendingFocus = run.mode === 'classic' && state === 'closed';
  if (pendingFocus) assert.deepEqual([focus.target, focus.control, focus.ring], ['simulation', 'open', run.route === 'escape']);
  if (run.hasTouch && state === 'closed') assert.deepEqual([focus.target, focus.ring], ['body', false]);
  values.push(+(focus.control === 'side'), +(focus.control === 'top'), +(focus.control === 'machine'),
   pendingFocus ? -1 : +(focus.target === 'body'));
  assert.ok(values.length === 69 && values.every(Number.isFinite), state);
  return {state, values, referenceFocus: focus, pendingFocus: pendingFocus ? focusGap : null};
 });
}

function compare(line, expected) {
 const parts = line.split('|');
 assert.equal(parts.length, 2);
 const [state, vector] = parts;
 assert.equal(state, expected.state);
 const fields = vector.split(' ');
 const values = fields.map(Number);
 assert.ok(fields.every(Boolean) && values.length === 69 && values.every(Number.isFinite), state);
 const differences = expected.values.flatMap((value, i) => value === values[i] ? [] : [[i, value, values[i]]]);
 if (differences.length) console.log('DRIFT', state, differences.length, differences.slice(0, 14));
 return {state, values, differences, referenceFocus: expected.referenceFocus, pendingFocus: expected.pendingFocus};
}

function images(run, stem, route, crop) {
 const {PNG} = require(join(dirname(require.resolve('playwright-core/package.json')), 'lib/utilsBundle.js'));
 const [,, width, height] = crop;
 const result = new Map();
 const shots = run.states.map(row => {
  // Playwright's separately captured workspace can differ. Derive the crop from this full frame only.
  const png = PNG.sync.read(sealed(flow, row.shot));
  assert.deepEqual([png.width, png.height, 1], row.screen);
  const canvas = new PNG({width, height});
  PNG.bitblt(png, canvas, ...crop, 0, 0);
  const bytes = PNG.sync.write(canvas);
  const name = stem + '-' + row.state + '.' + route;
  const candidate = PNG.sync.read(get(name + '.png'));
  assert.deepEqual([candidate.width, candidate.height], [width, height]);
  result.set(row.state, [canvas, candidate]);
  return pair({ref: () => bytes, get, put, hash, PNG}, 'Exit', name, {file: row.shot.file, hash: hash(bytes)});
 });
 const closed = run.states.find(row => row.state === 'closed');
 const [x, y, w, h] = closed.nodes.canvas.box;
 const bounds = [Math.ceil(x - crop[0]), Math.ceil(y - crop[1]), Math.floor(w) - 1, Math.floor(h) - 1];
 const changed = result.get('closed').map((from, side) => {
  const to = result.get('editor-top')[side];
  let count = 0;
  for (let row = bounds[1]; row < bounds[1] + bounds[3]; row++) {
   for (let col = bounds[0]; col < bounds[0] + bounds[2]; col++) {
    const i = (row * width + col) * 4;
    if ((from.data.readUInt32LE(i) & 0xffffff) !== (to.data.readUInt32LE(i) & 0xffffff)) count++;
   }
  }
  return count;
 });
 assert.ok(changed.every(count => count > 0), 'editor Superior changes rendered canvas in both images');
 return {shots, editorTopChanged: {bounds, reference: changed[0], candidate: changed[1]}};
}

async function main() {
 const mainReport = report(flow, digest);
 const machine = report('region-machine-display');
 const {runs, modelRendererMesh, prepare, dry, probe, web, route} = await options(machine);
 const only = process.env.OFICINA_EXIT;
 assert.ok(!only || exitRoutes.includes(only), 'OFICINA_EXIT must name close-button or escape');
 for (const key of ['browser', 'bundle', 'producer']) assert.equal(mainReport[key], machine[key]);
 assert.deepEqual(mainReport.runs.map(run => [run.mode, run.route]), Object.keys(crops).flatMap(mode => exitRoutes.map(exit => [mode, exit])));
 let failed = 0;
 for (const prior of runs) {
  const {mode} = prior;
  const fixture = inputs(prior, modelRendererMesh);
  const crop = crops[mode];
  for (const run of mainReport.runs.filter(item => item.mode === mode && (!only || item.route === only))) {
   assert.ok(run.passed && !run.errors.length && !run.limits.length && run.op === 'parallel');
   assert.deepEqual([run.width, run.height, run.hasTouch], [prior.width, prior.height, prior.hasTouch]);
   const stopFlow = run.hasTouch ? 'region-tablet-inspector' : 'region-classic-inspector';
   assert.deepEqual(run.reference, {name: stopFlow, report: digests[stopFlow], state: 'stop'});
   assert.ok(linked(stopFlow, mode).passed);
   const stem = mode + '-exit-' + run.route;
   const {actions, insertedScroll} = timeline(run, prior, crop);
   const expected = observe(run, fixture, prior, crop);
   if (prepare) {
    if (!dry) put(stem + '.actions', actions);
    console.log(stem, expected.length, 'states', hash(actions), dry ? 'dry-run' : 'prepared');
    continue;
   }
   assert.equal(get(stem + '.actions').toString(), actions);
   const output = stem + '.' + route;
   for (const buffer of ['.packed', '.after-packed']) assert.equal(hash(get(output + buffer)), packedHash, output + buffer);
   for (const buffer of ['.mesh', '.after-mesh']) assert.ok(get(output + buffer).equals(fixture.upload), output + buffer);
   const heights = get(output + (web ? '.sha256' : '.bin'));
   if (!web) assert.equal(heights.length, fixture.heights.length, output);
   const stockHash = web ? heights.toString() : hash(heights);
   assert.equal(stockHash, hash(fixture.heights), output);
   const lines = get(output + '.txt').toString().replace(/\r?\n$/, '').split(/\r?\n/);
   assert.equal(lines.length, expected.length, output);
   const observations = expected.map((row, i) => compare(lines[i], row));
   const failures = observations.filter(row => row.differences.length).length;
   failed += failures;
   if (!probe) {
    const result = {sha, crop, route, exit: run.route, references: {...digests, [flow]: digest}, stockHash,
     mesh: hash(fixture.upload), packed: packedHash, insertedScroll, observations, ...images(run, stem, route, crop)};
    put(output + '.json', JSON.stringify(result, null, 2) + '\n');
   }
   console.log(output, observations.length, 'states', failures, 'divergent');
   if (observations.some(row => row.pendingFocus)) console.log(focusGap);
  }
 }
 assert.equal(failed, 0, 'machine exit discrepancies');
}

main().catch(error => {
 console.error(error);
 process.exitCode = 1;
});
