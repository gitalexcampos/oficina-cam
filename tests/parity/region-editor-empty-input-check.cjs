// REG-ZERO-42. Inputs in the empty inspector and timeline, after the sealed REG-ZERO-41 prefix.
'use strict';
const assert = require('node:assert/strict');
const {main, measurement, rectangle} = require('./region-editor-empty-check.cjs');
const {sealed} = require('./region-machine-display-check.cjs');
const digest = 'bfd728ca8f3b7292f2ad2647fad50b00549985e26bfbee5891ca2dabe06c0dab';
const scenario = 'editor-empty-input';
const focusOrder = ['sim-timeline-reset', 'sim-speed', 'sim-show-paths', 'sim-material', 'sim-quality'];
const boxes = ['sim-timeline-reset', 'sim-show-paths', 'sim-material', 'sim-quality', 'sim-view', 'sim-machine',
 'sim-inspect', 'fold', 'restore'];

function action(event, before, after, [left, top, width, height], touch) {
 const {state, control, type, key, center, disabled, hit, hitTarget} = event;
 const events = after.events.filter(e => e.trusted);
 if (type === 'key') {
  if (control) {
   assert.equal(before.focus.control, control, state);
   assert.equal(after.focus.control, event.target, state);
  }
  assert.ok(events.some(e => e.type === 'keydown' && e.key === key.split('+').at(-1) &&
   e.shift === key.startsWith('Shift+') && (!control || e.control === control)), state);
  return [state, type, key].join(' ');
 }
 const node = before.nodes[control];
 assert.equal(type, touch ? 'tap' : 'click');
 assert.ok(hit && node.visible && node.hit, state);
 assert.deepEqual(center, node.center, state);
 const x = center[0] - left, y = center[1] - top;
 assert.ok(x >= 0 && y >= 0 && x < width && y < height, state);
 const contact = kind => events.find(e => e.control === control && e.type === kind &&
  e.point?.every((val, i) => Math.abs(val - center[i]) < 1));
 assert.equal(disabled, state.startsWith('no-'), state);
 if (disabled) {
  assert.ok(node.disabled && hitTarget === control, state);
  for (const kind of ['pointerdown', 'pointerup']) {
   assert.equal(contact(kind)?.pointer, touch ? 'touch' : 'mouse', state);
  }
  assert.ok(!after.events.some(e => ['click', 'input', 'change'].includes(e.type)), state);
  for (const key of ['camera', 'frame', 'flags', 'preferences', 'project']) {
   assert.deepEqual(after[key], before[key], state + ' ' + key);
  }
 } else {
  assert.ok(!node.disabled && contact('click'), state);
 }
 return [state, type, x, y].join(' ');
}

function inputMeasurement(row, crop, empty) {
 const {state, preferences, nodes, focus, flags, project} = row;
 const folded = state === 'folded';
 const open = !['empty-close', 'menu-reopen', 'empty-escape'].includes(state);
 assert.deepEqual(flags, {...empty.flags, open, saved: open ? empty.flags.saved : null,
  savedLimits: open ? empty.flags.savedLimits : null}, state);
 assert.deepEqual([nodes.inspector.visible, !!nodes.restore?.visible, nodes['sim-timeline'].visible],
  [open && !folded, folded, open], state);
 assert.deepEqual(project, {...empty.project, revision: project.revision}, state);
 for (const key of ['identity', 'retired', 'visiblePaths']) assert.deepEqual(row[key], empty[key], state);
 assert.deepEqual(row.camera.view, empty.camera.view, state);
 assert.deepEqual(row.origin.position, empty.origin.position, state);
 assert.ok(nodes.export.disabled && nodes.code.disabled && !nodes.generate.disabled, state);
 assert.ok(!nodes['sim-safety'].visible && !nodes['sim-contact'].visible, state);
 assert.deepEqual([nodes['sim-progress'].value, nodes['sim-time'].text], ['0', '00:00 / 00:00'], state);
 assert.deepEqual(preferences, {speed: nodes['sim-speed'].value, paths: nodes['sim-show-paths'].checked,
  material: nodes['sim-material'].value, quality: nodes['sim-quality'].value,
  tool: nodes['sim-show-tool'].checked, view: nodes['sim-view'].value}, state);
 const result = measurement(row, crop);
 const focused = focusOrder.indexOf(focus.control) + 1;
 result.values.push(focused, +(focused && focus.ring), Number(preferences.speed), nodes['sim-material'].selectedIndex,
  nodes['sim-quality'].selectedIndex, +preferences.paths, +preferences.tool, +folded,
  ...boxes.flatMap(name => rectangle(nodes[name], crop)));
 assert.ok(result.values.length === 172 && result.values.every(Number.isFinite), state);
 return result;
}

function extend(run, crop, original, base) {
 const {states, tape, hasTouch} = run;
 const start = original.states.findIndex(row => row.state === 'empty');
 const empty = states[start];
 assert.deepEqual([!!empty.nodes.fold, !!empty.nodes.restore], [hasTouch, hasTouch]);
 assert.ok(start > 2 && empty.state === 'empty');
 for (const row of states) {
  assert.deepEqual(row.screen, [run.width, run.height, 1], row.state);
  assert.deepEqual(row.shot.crop, crop, row.state);
  sealed('region-' + scenario, row.shot);
 }
 // Reuse exactly the actions already validated by 41, including the initial G54 confirmation.
 const lines = base.actions.trimEnd().split('\n').slice(0, start - 1);
 for (let i = 0; i < start; i++) {
  const {hit, hitTarget, disabled, ...input} = tape[i];
  assert.ok(hit && hitTarget && !disabled);
  assert.deepEqual(input, original.tape[i]);
  for (const key of ['identity', 'retired', 'camera', 'project', 'origin']) {
   assert.deepEqual(states[i + 1][key], original.states[i + 1][key], input.state + ' ' + key);
  }
  if (i) assert.deepEqual(measurement(states[i + 1], crop), base.rows[i - 1], input.state);
 }
 assert.ok(!empty.flags.dragging && !empty.flags.owner && !empty.identity.result && empty.project.paths === null);
 const extra = tape.slice(start);
 const order = ['no-play', 'no-reset', 'no-progress', 'reposition', 'speed-focus', 'speed-up',
  'no-view', 'no-machine', 'paths-on', 'material-focus', 'material-next', 'quality-focus', 'quality-next',
  'no-inspect', ...(hasTouch ? ['folded', 'restored'] : []), 'empty-close', ...(hasTouch ? ['menu-reopen'] : []),
  'empty-reopen', 'empty-escape'];
 assert.deepEqual(extra.map(e => e.state), order);
 assert.deepEqual(states.slice(start + 1).map(s => s.state), order);
 const rows = extra.map((event, index) => {
  const before = states[start + index], row = states[start + index + 1];
  lines.push(action(event, before, row, crop, hasTouch));
  return inputMeasurement(row, crop, empty);
 });
 return {actions: lines.join('\n') + '\n', rows};
}

main({scenario, digest, title: 'EditorEmptyInput', extend}).catch(error => {
 console.error(error);
 process.exitCode = 1;
});
