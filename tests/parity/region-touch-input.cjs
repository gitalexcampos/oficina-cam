// The two camera contexts share one input format, never expected outputs.
'use strict';
const assert = require('node:assert/strict');
const typeCode = {touchStart: 1, touchMove: 2, touchEnd: 3, touchCancel: 4};

function actions(run) {
 const lines = [run.states[0].state + ' 0 0 0'];
 for (const [i, entry] of run.touch.tape.entries()) {
  const state = run.states[i + 1];
  const {type, touchPoints} = entry.params;
  const [left, top] = entry.screen;
  const local = points => points.map(({id, x, y}) => ({id, x: x - left, y: y - top}));
  assert.ok(typeCode[type]);
  assert.ok(Number.isInteger(entry.settleMs) && entry.settleMs >= 0);
  assert.deepEqual(entry.canvasPoints, local(touchPoints));
  let contacts = entry.canvasPoints;
  if (!contacts.length) {
   assert.ok(type === 'touchEnd' || type === 'touchCancel');
   assert.deepEqual(entry.activeAfter, []);
   contacts = local(entry.activeBefore);
  }
  assert.ok(contacts.length);
  const fields = contacts.flatMap(({id, x, y}) => [id, x, y]);
  assert.ok(fields.every(Number.isFinite));
  lines.push([state.state, +!!state.shot, typeCode[type], entry.settleMs, ...fields].join(' '));
 }
 return lines.join('\n') + '\n';
}

module.exports = actions;
