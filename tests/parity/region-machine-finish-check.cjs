// @ts-check
// REG-ZERO-36. Keep replay inputs separate from the per-state heights and the real WebGL uniforms.
'use strict';
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const {sha, hash} = require('./region-origin-surface-input.cjs');
const {get, put, sealed, linked, report, crops, digests, packedHash, inputs, observation, options, replay, images} =
 require('./region-machine-display-check.cjs');

const flow = 'region-machine-finish';
const digest = 'ad12b8e37c529484d720921901ca8c25e1e3694f1d5c349f6dfb84c263e4b7d5';
const transitions = ['stop', 'machine-on', 'inspect-finish', 'return-detailed', 'near-end', 'machine-off'];

function actions(run, [left, top, width, height]) {
 const {mode, hasTouch, states, tape} = run;
 const input = hasTouch ? 'tap' : 'click';
 const order = [
  ...(mode === 'landscape' ? [['scroll-top', 'scroll', 'wheel']] : []),
  ['machine-on', 'machine', input],
  ...(mode !== 'portrait' ? [['inspect-bottom', 'scroll', 'wheel']] : []),
  ['inspect-finish', 'inspect', input], ['quality-focus', 'inspect', 'key', 'Shift+Tab'],
  ['return-detailed', 'quality', 'key', 'ArrowUp'],
  ...(hasTouch ? [['near-bottom', 'scroll', 'wheel']] : []),
  ['near-end', 'end', input], ['return-top', 'scroll', 'wheel'], ['machine-off', 'machine', input]
 ];
 assert.deepEqual(tape.map(({state, control, type, key}) => [state, control, type, ...(key ? [key] : [])]), order);
 assert.deepEqual(states.map(s => s.state), ['stop', ...order.map(item => item[0])]);
 const lines = ['stop'];
 let {revision, edits} = states[0].project;
 let profile = 'stop';
 for (const [i, {state, control, type, key, delta, center}] of tape.entries()) {
  const before = states[i], after = states[i + 1], node = before.nodes[control];
  const events = after.events.filter(e => e.trusted && e.phase === 'capture');
  assert.deepEqual(center, node.center, state);
  const changed = control === 'machine' || control === 'quality';
  assert.deepEqual(events.filter(e => e.type === 'input' || e.type === 'change').map(e => [e.type, e.control, e.revision]),
   changed ? [['input', control, revision], ['change', control, revision + 1]] : [], state);
  const rebuilt = state === 'inspect-finish' || state === 'return-detailed';
  if (changed || state === 'inspect-finish') revision++;
  if (state === 'inspect-finish') edits++;
  assert.deepEqual(after.project, {...states[0].project, revision, edits}, state);
  assert.deepEqual(after.identity.slice(0, 3), Array(3).fill(!rebuilt));
  if (rebuilt || state === 'near-end') {
   profile = state;
   const pair = after.events.filter(e => e.trusted && e.control === control && e.type === (key ? 'change' : 'click'));
   assert.deepEqual(pair.map(e => e.phase), ['capture', 'bubble']);
   assert.equal(pair[0].time, before.clock.time);
   assert.equal(pair[1].time, rebuilt ? 0 : before.clock.time);
   assert.equal(pair[1].targetTime, key ? before.clock.time : before.clock.duration);
   assert.ok(after.scene.serial > before.scene.serial);
   if (state === 'inspect-finish') assert.ok(!pair[1].tool && after.visibility.tool);
  }
  assert.equal(after.profile, profile);
  if (type === 'key') {
   assert.equal(before.focus.control, control);
   const shift = key === 'Shift+Tab';
   assert.ok(events.some(e => e.type === 'keydown' && e.control === control && e.key === (shift ? 'Tab' : key) && e.shift === shift));
   assert.ok(after.focus.control === 'quality' && after.focus.ring);
   lines.push([state, type, key].join(' '));
   continue;
  }
  const x = center[0] - left, y = center[1] - top;
  assert.ok(node.visible && x >= 0 && y >= 0 && x < width && y < height, state);
  if (type === 'wheel') {
   const bottom = state.endsWith('-bottom');
   assert.deepEqual(delta, [0, bottom ? 3000 : -3000]);
   assert.deepEqual(events.filter(e => e.type === 'wheel').map(e => [e.insideScroll, e.delta]), [[true, [...delta, 0]]]);
   const scroll = after.nodes.scroll;
   assert.equal(scroll.scroll[1], bottom ? scroll.scroll[3] - scroll.client[1] : 0);
   lines.push([state, type, x, y, delta[1]].join(' '));
  } else {
   const pointer = hasTouch ? 'touch' : 'mouse';
   assert.ok(!node.disabled && node.hit[4][0]);
   assert.deepEqual(events.filter(e => e.type === 'pointerdown').map(e => [e.control, e.pointer, e.point]), [[control, pointer, center]]);
   assert.ok(events.some(e => e.type === 'click' && e.control === control && e.pointer === pointer));
   assert.equal(after.focus.control, control);
   lines.push([state, type, x, y].join(' '));
  }
 }
 return lines.join('\n') + '\n';
}

function stock(row, end, light) {
 const {state, grid, clock, sim, appearance} = row;
 const prior = end.states.find(s => s.state === row.profile);
 assert.ok(clock.active && clock.panel && !clock.acknowledged && !clock.playing && !clock.raf);
 for (const key of ['time', 'target', 'duration', 'paused']) assert.equal(clock[key], prior.clock[key], state);
 assert.deepEqual(sim.cursor, [prior.index, prior.position]);
 assert.deepEqual(sim.collision, prior.hit);
 assert.deepEqual(appearance, prior.appearance);
 assert.deepEqual(row.quality, prior.quality);
 assert.equal(row.visibility.limits, prior.flags.limits);
 assert.equal(row.visibility.tool, prior.flags.tool);
 assert.equal(row.visibility.paths, prior.flags.paths);
 const {initial, heights, ...fields} = grid;
 const {initial: first, heights: last, ...expected} = prior.stock;
 assert.deepEqual(fields, expected);
 for (const [item, previous] of [[initial, first], [heights, last]]) {
  assert.deepEqual(item, {...previous, file: item.file});
  assert.equal(item.bytes, grid.size[0] * grid.size[1] * 8);
  assert.equal(item.type, 'Float64Array');
  assert.ok(sealed(flow, item).equals(sealed('region-tablet-end', previous)));
 }
 const data = sealed(flow, initial);
 let max = -Infinity;
 for (let i = 0; i < data.length; i += 8) max = Math.max(max, data.readDoubleLE(i));
 const uniforms = light.states.find(s => JSON.stringify(s.light.appearance) === JSON.stringify(appearance))?.uniforms;
 assert.ok(uniforms?.length === 5 && Number.isFinite(max));
 return {max, uniforms};
}

// JSON erases signed zeros. Cross-check the matrix against the original router and validate
// the only zero projection terms separately (rowX.z and rowX.w of this centered, unrolled camera).
function draws(row, baseline, pose) {
 const {scene, camera, machine, sim} = row;
 const on = baseline.states.find(s => s.state === 'machine-on');
 assert.equal(machine.checked, !!scene);
 assert.deepEqual(machine.saved, scene ? on.machine.saved : null);
 assert.deepEqual(camera.view, on.camera.view);
 assert.deepEqual(camera.frame, scene ? on.camera.frame : baseline.states[0].camera.frame);
 if (!scene) return [];
 assert.deepEqual(scene.bounds, baseline.scene.bounds);
 assert.deepEqual(scene.projectedBounds, baseline.scene.projectedBounds);
 assert.deepEqual(scene.layers, baseline.scene.layers.map(({name, ranges, triangles, vertices}) =>
  ({name, ranges, triangles, vertices: {hash: vertices.hash, bytes: vertices.bytes}})));
 const [component, , collision] = sim.collision;
 assert.deepEqual(scene.style, {component, level: collision ? 'collision' : 'near', transparent: false});
 const {reach, diameter} = baseline.setup;
 const {world} = pose({tip: sim.cursor[1], reach, diameter, direction: [0, 0, 1]});
 assert.deepEqual(scene.world, JSON.parse(JSON.stringify(Object.fromEntries(world))));
 const ranges = scene.layers.flatMap(l => l.ranges);
 assert.equal(scene.draws.length, ranges.length);
 const [,,roll,panX] = camera.view;
 const {width, midX} = camera.frame;
 assert.deepEqual([roll, panX, midX], [0, 0, 0]);
 const values = scene.draws.flatMap(({id, part, first, count, matrix, tint, opacity, rowX, rowY, rowZ}, i) => {
  assert.deepEqual({id, part, first, count}, ranges[i]);
  const partMatrix = world.get(id).map(Math.fround);
  assert.deepEqual(matrix, JSON.parse(JSON.stringify(partMatrix)));
  const rgb = part === component ? [1, collision ? .21 : .67, collision ? .25 : .16] : [-1, -1, -1];
  assert.deepEqual(tint, rgb.map(Math.fround));
  assert.equal(opacity, 1);
  assert.deepEqual(rowX.slice(2), [0, Math.fround((width / 2) * (2 / width) - 1)]);
  assert.ok([...rowX.slice(0, 2), ...rowY, ...rowZ].every(v => v !== 0));
  return [first, count, ...partMatrix, ...tint, opacity, ...rowX, ...rowY, ...rowZ];
 });
 assert.ok(values.length === 8 * 34 && values.every(Number.isFinite));
 return values;
}

function compareDraws(name, values) {
 const bytes = get(name + '.draws');
 assert.equal(bytes.length, values.length * 8, name + ' draw bytes');
 const sample = [];
 let differences = 0, signedZeros = 0;
 const show = x => Object.is(x, -0) ? '-0' : String(x);
 for (const [i, expected] of values.entries()) {
  const actual = bytes.readDoubleLE(8 * i);
  if (Object.is(actual, expected)) continue;
  differences++;
  if (actual === expected) signedZeros++;
  if (sample.length < 12) sample.push([Math.floor(i / 34), i % 34, show(expected), show(actual)]);
 }
 if (differences) console.log('DRIFT', name, 'draws', {differences, signedZeros, sample});
 return {hash: hash(bytes), expected: hash(Buffer.from(new Float64Array(values).buffer)),
  count: values.length / 34, differences, signedZeros, sample};
}

async function main() {
 const reference = report(flow, digest);
 const {runs, modelRendererMesh, prepare, dry, probe, web, route} = await options(reference);
 execFileSync('git', ['diff', '--quiet', sha, '--', 'src/cam/engine.js', 'src/simulation/machine-motion-view.js',
  'src/simulation/machine-chain.js', 'src/simulation/machine-scene.js'], {windowsHide: true});
 const {router} = await import('../../src/simulation/machine-motion-view.js');
 const {toWork} = await import('../../src/cam/engine.js');
 const metadata = report('region-machine-display');
 const light = linked('region-tablet-light', 'landscape');
 let failures = 0;
 for (const run of runs) {
  const {mode, setup, states} = run;
  assert.ok(run.passed && !run.errors.length && run.op === 'parallel');
  const baseline = linked('region-machine-display', mode);
  const end = linked('region-tablet-end', run.hasTouch ? mode : 'landscape');
  for (const name of ['region-machine-display', 'region-tablet-end']) assert.equal(run.reference[name], digests[name]);
  assert.deepEqual(setup, baseline.setup);
  assert.deepEqual(states[0].project, baseline.states[0].project);
  for (const key of ['browser', 'bundle']) assert.equal(reference[key], metadata[key]);
  const stem = mode + '-machine-finish', crop = crops[mode];
  const tape = actions(run, crop);
  const fixture = inputs(baseline, modelRendererMesh);
  const pose = router({toWork, origin: setup.origin, size: setup.size, bottom: setup.grid.bottom, deck: 0,
   holderLength: setup.mounted.holderLength});
  const rows = states.map(row => {
   for (const key of ['mesh', 'motion', 'screen', 'canvas']) assert.deepEqual(row[key], baseline.states[0][key], key);
   assert.ok(row.identity.slice(4).every(Boolean) && row.events.every(e => !e.playing && !e.acknowledged));
   assert.equal(!!row.scene, !['stop', 'scroll-top', 'machine-off'].includes(row.state));
   const expected = observation(row, crop, stock(row, end, light), row.scene?.projectedBounds);
   return {...expected, draws: draws(row, baseline, pose)};
  });
  if (prepare) {
   if (!dry) put(stem + '.actions', tape);
   console.log(stem, rows.length, 'states', hash(tape), dry ? 'dry-run' : 'prepared');
   continue;
  }
  assert.equal(get(stem + '.actions').toString(), tape);
  const output = stem + '.' + route;
  const {layers, observations} = replay(output, fixture, rows);
  const samples = observations.map((entry, i) => {
   const name = stem + '-' + entry.state + '.' + route;
   const data = get(name + (web ? '.sha256' : '.bin'));
   const heights = states[i].grid.heights;
   if (!web) assert.equal(data.length, heights.bytes, name);
   const stockHash = web ? data.toString() : hash(data);
   assert.equal(stockHash, heights.hash, name);
   return {...entry, stockHash, uniforms: compareDraws(name, rows[i].draws)};
  });
  const failed = samples.filter(row => row.differences.length || row.uniforms.differences).length +
   layers.filter(layer => layer.differences).length;
  failures += failed;
  if (!probe) {
   const result = {sha, crop, route, digests: {...digests, [flow]: digest}, mesh: hash(fixture.upload), packed: packedHash,
    layers, observations: samples, ...images(run, stem, route, crop, flow, transitions)};
   put(output + '.json', JSON.stringify(result, null, 2) + '\n');
  }
  console.log(output, samples.length, 'states', failed, 'divergent states or buffers');
 }
 assert.equal(failures, 0, 'machine finish discrepancies');
}

main().catch(error => {
 console.error(error);
 process.exitCode = 1;
});
