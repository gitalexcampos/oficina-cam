// @ts-check
// REG-ZERO-39. Replay the Simular command, menu dismissal and first stop of the fresh session.
'use strict';
const assert = require('node:assert/strict');
const {join, dirname} = require('node:path');
const {sha, hash} = require('./region-origin-surface-input.cjs');
const pair = require('./viewport-pair.cjs');
const {get, put, sealed, linked, report, digests, packedHash, inputs, options} =
 require('./region-machine-display-check.cjs');

const flow = 'region-editor-reopen';
const digest = 'c38b0efccfc14ea24acd59ae36ef7ae0ff631b6e81f890eeba81fe0cfe31b8d5';
const exit = 'region-machine-exit';
const exitDigest = '7e7feeb3b787e8836b468e448e6506cfaf819ceb53532923ca15408a07413e8e';
const crops = {classic: [0, 71, 1440, 800], landscape: [0, 44, 1024, 694], portrait: [0, 44, 768, 950]};
const rects = ['canvas', 'close', 'side', 'cube', 'legend', 'timeline', 'trigger', 'command'];
const menuLabels = ['Simular', 'Analisar alcance', 'Calcular', 'Visualizar NC rotativo', '▷ Simular'];
const coverage = 'Comparação parcial do ribbon e comando Simular. Demais comandos e itens vizinhos continuam pendentes.';

function tape(run, prior, [left, top, width, height]) {
 const pointer = run.hasTouch ? 'tap' : 'click';
 const order = [['lateral', pointer, 'side'], ['closed', pointer, 'close'],
  ...(run.hasTouch ? [['menu-open', pointer, 'trigger'], ['menu-escape', 'key', undefined, 'Escape'],
   ['menu-reopen', pointer, 'trigger']] : []),
  ['reopened', pointer, 'command'], ['new-stop', 'key', 'progress', 'End']];
 assert.deepEqual(run.tape.map(entry => [entry.state, entry.type, entry.control, ...(entry.key ? [entry.key] : [])]), order);
 assert.deepEqual(run.states.map(row => row.state), ['stop', ...order.map(item => item[0])]);
 for (const entry of run.tape.slice(0, 2)) assert.deepEqual(entry, prior.tape.find(item => item.state === entry.state));
 const lines = ['stop'];
 for (const [i, entry] of run.tape.entries()) {
  const {state, type, key, control, center} = entry;
  const before = run.states[i];
  const after = run.states[i + 1];
  const events = after.events.filter(event => event.trusted);
  if (type === 'key') {
   if (state === 'menu-escape') {
    assert.equal(entry.focus, before.focus.target, state);
    assert.equal(before.focus.control, 'trigger', state);
    assert.ok(events.some(event => event.type === 'keydown' && event.key === 'Escape' && event.prevented &&
     !event.owner && !event.open), state);
   } else {
    assert.ok(entry.focusByControl && before.flags.owner && before.live.time === 0, state);
    assert.ok(events.some(event => event.type === 'keydown' && event.key === 'End' && event.control === 'progress' &&
     event.owner && event.open), state);
    assert.ok(events.some(event => event.type === 'input' && event.control === 'progress'), state);
   }
   lines.push([state, type, key].join(' '));
   continue;
  }
  const node = before.nodes[control];
  assert.ok(node?.visible && node.hit && !node.disabled, state);
  assert.deepEqual(center, node.center, state);
  const [x, y] = [center[0] - left, center[1] - top];
  assert.ok(x >= 0 && x < width && y >= 0 && y < height, state);
  assert.ok(events.some(event => event.type === 'click' && event.control === control &&
   event.point?.every((p, axis) => Math.abs(p - center[axis]) < 1)), state);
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

function expected(run, prior, machine, fixture, crop, initial) {
 const {states} = run;
 const stop = states[0];
 const paused = machine.states[0];
 const closed = states.find(row => row.state === 'closed');
 const exitRow = prior.states.find(row => row.state === 'closed');
 const reopened = states.find(row => row.state === 'reopened');
 const newStop = states.at(-1);
 assert.deepEqual([closed.camera.view, closed.nodes.canvas.box, closed.focus.target, closed.focus.ring],
  [exitRow.camera.view, exitRow.nodes.canvas.box, exitRow.focus.target, exitRow.focus.ring]);
 assert.deepEqual(stop.live, stop.retired);
 assert.deepEqual([stop.live.index, stop.live.position, stop.live.hit], [...paused.sim.cursor, paused.sim.collision]);
 assert.deepEqual([stop.live.time, stop.live.revision, stop.live.removed, stop.live.heights],
  [paused.clock.time, paused.grid.revision, paused.grid.removed, hash(fixture.heights)]);
 assert.equal(closed.project.pathCount, 68);
 assert.equal(closed.project.paths, exitRow.project.resultPaths);
 assert.equal(closed.project.mesh, exitRow.project.model.hash);
 const {model, resultPaths, visiblePaths, ...exitProject} = exitRow.project;
 const {mesh, paths, pathCount, ...newProject} = closed.project;
 assert.deepEqual(newProject, exitProject);
 assert.deepEqual(closed.project, reopened.project);
 assert.equal(closed.project.revision, 5);
 assert.deepEqual(newStop.project, {...reopened.project, revision: 6});
 assert.deepEqual(reopened.camera.view, closed.camera.view);
 assert.deepEqual([reopened.flags.saved, reopened.flags.savedLimits], [closed.camera.view, closed.nodes.limits.checked]);
 assert.ok(reopened.identity.freshOwner && reopened.identity.freshMaterial && reopened.identity.freshMonitor &&
  reopened.identity.simulationResult && !reopened.identity.oldOwner && !reopened.identity.oldMaterial && !reopened.identity.oldMonitor);
 assert.deepEqual([reopened.live.time, reopened.live.index, reopened.live.position, reopened.live.revision,
  reopened.live.removed, reopened.live.kind, reopened.live.hit, reopened.live.paused, reopened.live.acknowledged],
 [0, 0, [69.5, 3, 10], 1, 0, 'ready', null, false, false]);
 assert.equal(reopened.live.heights, hash(initial));
 assert.notEqual(reopened.live.heights, stop.live.heights);
 assert.deepEqual([reopened.nodes.play.text, reopened.nodes.speed.value, reopened.nodes.progress.value], ['▶ Simular', '1', '0']);
 assert.ok(['play', 'reset', 'end', 'progress', 'simView', 'inspect'].every(key => !reopened.nodes[key].disabled));
 assert.deepEqual(newStop.live, stop.live);
 assert.ok(newStop.live.paused && !newStop.live.acknowledged && newStop.live.hit?.[2]);
 assert.deepEqual(newStop.live.hit.slice(0, 2), ['shank', 'stock']);
 assert.ok(newStop.identity.freshOwner && newStop.identity.freshMaterial && newStop.identity.freshMonitor && !newStop.identity.oldOwner);

 return states.map(row => {
  const {state, nodes, camera, menu, focus, flags, project, live} = row;
  assert.deepEqual(row.screen, [run.width, run.height, 1], state);
  const [left, top, width, height] = crop;
  const [rx, ry] = nodes.ribbon.box;
  const [x, y, w, h] = nodes.main.box;
  assert.deepEqual([rx, Math.floor(ry), width, Math.ceil(y + h) - top], crop);
  assert.deepEqual(row.shot.crop, [Math.floor(x), Math.floor(y), Math.ceil(x + w) - Math.floor(x),
   Math.ceil(y + h) - Math.floor(y)]);
  sealed(flow, row.shot);
  assert.deepEqual(row.retired, stop.retired, state);
  assert.ok(row.identity.projectResult && row.identity.model && row.identity.assembly && !flags.picking &&
   !flags.playing && !flags.raf, state);
  assert.deepEqual(project, {...closed.project, revision: project.revision, edits: project.edits}, state);
  const alive = ['stop', 'lateral', 'reopened', 'new-stop'].includes(state);
  assert.deepEqual([flags.owner, flags.active, flags.open, !!flags.saved, live !== null, nodes.inspector.visible,
   nodes.close.visible, nodes.timeline.visible], Array(8).fill(alive), state);
  assert.equal(row.panel.panel, alive ? 'simulation' : null, state);
  assert.equal(nodes.contact.visible, alive && state !== 'reopened', state);
  assert.equal(menu.expanded, ['menu-open', 'menu-reopen'].includes(state), state);
  if (run.hasTouch) {
   assert.deepEqual(menu.visible.map(item => item.text), menu.expanded ? menuLabels : ['▷ Simular'], state);
   assert.ok(menu.visible.every(item => item.hit && !item.disabled), state);
   assert.equal(nodes.command.visible, menu.expanded, state);
  } else {
   assert.equal(nodes.trigger, null, state);
   assert.ok(nodes.command.visible && nodes.command.hit, state);
  }
  if (live) assert.equal(flags.target, live.time, state);

  const values = [+flags.owner, +flags.playing, +flags.picking, +(flags.saved === null),
   project.revision, project.edits, +project.dirty, project.version, +nodes.paths.checked,
   +nodes.simPaths.checked, +nodes.limits.checked, ...camera.view, ...camera.samples.slice(0, 5).flat(),
   ...rects.flatMap(name => rect(nodes[name], crop)), +menu.expanded, +(focus.control === 'command'),
   +(focus.control === 'trigger'), +(focus.target === 'body'), +(focus.control === 'progress'), +(focus.control === 'side'),
   +(focus.ring && ['trigger', 'command'].includes(focus.control))];
  assert.equal(values.length, 71, state);
  values.push(...(live ? [live.time, live.duration, live.index, ...live.position, live.revision, live.removed,
   +live.paused, +live.acknowledged, +!!live.hit, live.hit?.[3] ?? -1, live.hit?.[4] ?? -1] : Array(13).fill(-1)));
  values.push(nodes.scroll.visible ? nodes.scroll.scroll[1] : 0);
  // Location of the actual safety message, not the containing fieldset's height.
  if (live) values.push(...rect(nodes.warning,crop).slice(0,3),
   ...['machine','region','quality'].flatMap(k=>rect(nodes[k],crop)), +nodes.speed.value);
  else values.push(...Array(16).fill(-1));
  assert.ok(values.length === 101 && values.every(Number.isFinite), state);
  return {state, values, referenceFocus: focus, referenceMenu: menu.visible};
 });
}

function compare(line, oracle) {
 const parts = line.split('|');
 assert.equal(parts.length, 2, oracle.state);
 const [state, vector] = parts;
 assert.equal(state, oracle.state);
 const tokens = vector.split(' ');
 const values = tokens.map(Number);
 assert.ok(tokens.every(Boolean) && values.length === 101 && values.every(Number.isFinite), state);
 const differences = oracle.values.flatMap((value, i) => value === values[i] ? [] : [[i, value, values[i]]]);
 if (differences.length) console.log('DRIFT', state, differences.length, differences.slice(0, 14));
 return {...oracle, values, differences};
}

function heights(run, stem, route, web, initial, paused) {
 return Object.fromEntries(['stop', 'reopened', 'new-stop'].map(state => {
  const expected = state === 'reopened' ? initial : paused;
  const name = stem + '-' + state + '.' + route;
  const bytes = get(name + (web ? '.sha256' : '.bin'));
  const digest = web ? bytes.toString() : hash(bytes);
  if (!web) assert.equal(bytes.length, expected.length, name);
  assert.equal(digest, hash(expected), name);
  assert.equal(digest, run.states.find(row => row.state === state).live.heights, name);
  return [state, digest];
 }));
}

function images(run, stem, route, crop) {
 const {PNG} = require(join(dirname(require.resolve('playwright-core/package.json')), 'lib/utilsBundle.js'));
 const [,, width, height] = crop;
 return run.states.map(row => {
  const png = PNG.sync.read(sealed(flow, row.shot));
  assert.deepEqual([png.width, png.height, 1], row.screen);
  const area = new PNG({width, height});
  PNG.bitblt(png, area, ...crop, 0, 0);
  const bytes = PNG.sync.write(area);
  const name = stem + '-' + row.state + '.' + route;
  const comparison = pair({ref: () => bytes, get, put, hash, PNG}, 'Reopen', name,
   {file: row.shot.file, hash: hash(bytes)});
  return {...comparison, differentFraction: comparison.different / (width * height)};
 });
}

async function main() {
 assert.equal(process.env.OFICINA_LIVE_PICKER, 'reopen');
 const source = report(flow, digest);
 const exitReport = report(exit, exitDigest);
 const machine = report('region-machine-display');
 const {runs, modelRendererMesh, prepare, dry, probe, web, route} = await options(machine);
 const end = linked('region-tablet-end', 'landscape').states.find(row => row.state === 'stop');
 const initial = sealed('region-tablet-end', end.stock.initial);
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
  assert.deepEqual([run.width, run.height, run.hasTouch], [prefix.width, prefix.height, prefix.hasTouch]);
  assert.deepEqual(run.reference, {name: exit, report: exitDigest, route: 'close-button'});
  const fixture = inputs(machineRun, modelRendererMesh);
  const crop = crops[mode];
  const stem = mode + '-reopen';
  const recording = tape(run, prefix, crop);
  const rows = expected(run, prefix, machineRun, fixture, crop, initial);
  if (prepare) {
   if (!dry) put(stem + '.actions', recording);
   console.log(stem, rows.length, 'states, 101 fields', hash(recording), dry ? 'dry-run' : 'prepared');
   continue;
  }
  const output = stem + '.' + route;
  assert.equal(get(stem + '.actions').toString(), recording);
  assert.equal(hash(get(output + '.packed')), packedHash, output);
  assert.ok(get(output + '.mesh').equals(fixture.upload), output);
  const stock = heights(run, stem, route, web, initial, fixture.heights);
  const lines = get(output + '.txt').toString().replace(/\r?\n$/, '').split(/\r?\n/);
  assert.equal(lines.length, rows.length, output);
  const observations = rows.map((row, i) => compare(lines[i], row));
  const failures = observations.filter(row => row.differences.length).length;
  failed += failures;
  if (!probe) {
   put(output + '.json', JSON.stringify({sha, crop, route, coverage, references: {...digests, [flow]: digest, [exit]: exitDigest},
    stock, mesh: hash(fixture.upload), packed: packedHash, observations, shots: images(run, stem, route, crop)},
   null, 2) + '\n');
  }
  console.log(output, observations.length, 'states', failures, 'divergent');
 }
 assert.equal(failed, 0, 'simulation reopen discrepancies');
}

main().catch(error => {
 console.error(error);
 process.exitCode = 1;
});
