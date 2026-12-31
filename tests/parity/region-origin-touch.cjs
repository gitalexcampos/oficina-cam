// Touch navigation on the frozen scene while choosing the stock origin.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');

const clickSettleMs = 400;
const stable = ['saved', 'screen', 'inspector', 'clock', 'placement', 'paused', 'acknowledged', 'collision',
 'safetyUI', 'stock', 'identity', 'project', 'picking', 'overlays'];

function pickReference(record, hash) {
 const name = 'region-origin-handles';
 const raw = fs.readFileSync(join('artifacts', '131', name, 'reference', 'report.json'));
 assert.equal(hash(raw), '261fca1d9099f9c8ecfdd6c92f1502279644bdf8323c685b26a6f52636ff6754');
 const report = JSON.parse(raw);
 const script = file => hash(fs.readFileSync(join(__dirname, file + '.cjs'), 'utf8').replaceAll('\r\n', '\n'));
 assert.equal(report.sha, 'fe9df17bdc9875d3366f924650b79fb10d4da0c5');
 assert.equal(report.producer, script('assembly-reference'));
 assert.equal(report.script, script(name));
 const run = report.runs.find(run => run.mode === record.mode && run.op === record.op);
 assert.ok(run?.passed && !run.errors.length);
 assert.deepEqual([run.width, run.height, run.hasTouch], [record.width, record.height, record.hasTouch]);
 return run.states.find(state => state.state === 'pick');
}

function observe() {
 const by = id => document.getElementById(id);
 const canvas = by('view');
 const group = by('zero-handles');
 const owner = sim;
 const stock = owner.stock;
 const safety = owner.safety;
 const parameters = owner.currentParameters;
 const job = result;
 const part = model;
 const events = [];

 function box(element, relative = false) {
  if (!element?.getClientRects().length || getComputedStyle(element).visibility !== 'visible') return null;
  const r = element.getBoundingClientRect();
  const view = canvas.getBoundingClientRect();
  return r.width && r.height ? [r.x - (relative ? view.x : 0), r.y - (relative ? view.y : 0), r.width, r.height] : null;
 }

 function identify(node) {
  const handle = node?.closest?.('button.zero-handle');
  return handle ? handle.dataset.zeroPlane + ':' + handle.dataset.zeroPoint : node?.id || node?.localName || null;
 }

 function log(event) {
  const [x, y] = box(canvas);
  function point(touch) {
   return {id: touch.identifier, page: [touch.pageX, touch.pageY], viewport: [touch.clientX, touch.clientY],
    canvas: [touch.clientX - x, touch.clientY - y], target: identify(touch.target)};
  }
  events.push({event, type: event.type, target: identify(event.target), trusted: event.isTrusted,
   pointer: event.pointerType ?? null, pointerId: event.pointerId ?? null, primary: event.isPrimary ?? null,
   buttons: event.buttons ?? null, viewport: event.clientX === undefined ? null : [event.clientX, event.clientY],
   canvas: event.clientX === undefined ? null : [event.clientX - x, event.clientY - y],
   active: event.touches ? Array.from(event.touches, point) : null,
   changed: event.changedTouches ? Array.from(event.changedTouches, point) : null});
 }
 const types = ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'gotpointercapture', 'lostpointercapture',
  'touchstart', 'touchmove', 'touchend', 'touchcancel', 'click', 'focusin'];
 for (const type of types) document.addEventListener(type, log, true);

 function free(offsets) {
  const [x, y, w, h] = box(canvas);
  for (const [u, v] of [[.4, .34], [.6, .36], [.5, .45], [.3, .48], [.7, .48], [.45, .27], [.6, .6], [.3, .65]]) {
   const origin = [Math.round(x + w * u), Math.round(y + h * v)];
   const points = offsets.map(([dx, dy]) => [origin[0] + dx, origin[1] + dy]);
   if (points.every(point => document.elementFromPoint(...point) === canvas)) return points;
  }
  throw Error('No unobstructed touch sample on the scene');
 }

 function protectedPair() {
  const buttons = [...group.querySelectorAll('button.zero-handle')];
  buttons.sort((a, b) => Number(b.dataset.zeroPlane === 'stock-bottom' && b.dataset.zeroPoint === '4')
   - Number(a.dataset.zeroPlane === 'stock-bottom' && a.dataset.zeroPoint === '4'));
  for (const button of buttons) {
   const rect = box(button);
   if (button.disabled || !rect) continue;
   const [x, y, w, h] = rect;
   const first = [Math.round(x + w / 2), Math.round(y + h / 2)];
   if (document.elementFromPoint(...first) !== button) continue;
   for (const [dx, dy] of [[64, 0], [-64, 0], [0, 64], [0, -64], [96, 0], [-96, 0], [0, 96], [0, -96]]) {
    const second = [first[0] + dx, first[1] + dy];
    if (document.elementFromPoint(...second) === canvas) return {id: identify(button), first, second};
   }
  }
  throw Error('No reachable origin handle with a free second touch');
 }

 async function sample() {
  await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
  const bits = await crypto.subtle.digest('SHA-256', stock.heights);
  const contact = by('sim-contact');
  const collision = safety.event;
  const fresh = document.activeElement;
  const [w, d, h] = model.size;
  const num = id => Number(by(id).value) || 0;
  const mx = num('marginX');
  const my = num('marginY');
  const handles = [...group.querySelectorAll('button.zero-handle')].map(button => {
   const point = Number(button.dataset.zeroPoint);
   const z = button.dataset.zeroPlane === 'stock-top' ? num('top') : -h - Math.max(0, num('bottomMargin'));
   const xyz = [-mx + (w + 2 * mx) * (point % 3) / 2, -my + (d + 2 * my) * Math.floor(point / 3) / 2, z];
   const bounds = box(button, true);
   const center = bounds && [bounds[0] + bounds[2] / 2, bounds[1] + bounds[3] / 2];
   const view = canvas.getBoundingClientRect();
   return {id: identify(button), hidden: button.hidden, disabled: button.disabled, pressed: button.getAttribute('aria-pressed'),
    box: bounds, center, target: center && identify(document.elementFromPoint(view.x + center[0], view.y + center[1])),
    projection: faceProjection(xyz)};
  });
  return {events: events.splice(0).map(({event, ...row}) => ({...row, prevented: event.defaultPrevented})),
   view: [yaw, pitch, roll, panX, panY, zoom].map(n => n === 0 ? 0 : n),
   saved: ['yaw', 'pitch', 'roll', 'panX', 'panY', 'zoom'].map(key => simulationViewBefore[key]),
   screen: box(canvas), camera: cameraFrame, handles, focus: identify(fresh), ring: fresh.matches(':focus-visible'),
   drag: {active: !!drag, moved: !!drag?.moved, rotating: canvas.classList.contains('is-rotating')},
   inspector: [document.querySelector('.app-inspector').hidden, camWorkspace.getViewState().panel, document.body.dataset.dock],
   picking: [pickingZero, by('pick-zero').getAttribute('aria-pressed'), group.hidden, zeroPick?.hint ?? null,
    zeroPick?.points.length, !!zeroPick?.preview],
   overlays: [by('showlimits').checked, by('showpath').checked, by('sim-show-paths').checked,
    box(by('sim-timeline'), true), box(canvas.parentElement.querySelector('.touch-picking'), true)],
   clock: [sim.time, simTarget, simLast, simPlaying, !!simFrame, simActive, simulationPanelOpen],
   placement: [sim.index, sim.position.slice()], paused: safety.paused, acknowledged: !!safety.checkpoint().acknowledged,
   collision: collision && [collision.component, collision.obstacle, collision.collision, collision.fraction, collision.gap],
   safetyUI: [by('sim-safety').dataset.level, by('sim-alert-title').textContent, by('sim-alert-hit').textContent,
    contact.textContent, box(contact, true), by('sim-time').textContent, num('sim-speed')],
   stock: [stock.revision, stock.removed, Array.from(new Uint8Array(bits), x => x.toString(16).padStart(2, '0')).join('')],
   identity: [sim === owner, sim.stock === stock, sim.safety === safety, sim.currentParameters === parameters,
    result === job, model === part],
   revision: projectRevision, edits: cameraEdits,
   project: [version, by('originRef').value, by('originPoint').value, by('originZ').value, currentOrigin().position,
    activeWorkOffset(), entries.length, draftPending, editingDirty], dirty: projectDirty
  };
 }
 return {sample, free, protectedPair, close() {
  for (const type of types) document.removeEventListener(type, log, true);
 }};
}

function closeView(actual, expected, state) {
 assert.equal(actual.length, expected.length);
 for (const [index, value] of expected.entries()) {
  assert.ok(Math.abs(actual[index] - value) <= 1e-9, state + ' camera ' + index + ': ' + actual[index] + ' vs ' + value);
 }
}

require('./assembly-reference.cjs')({
 name: 'region-origin-touch',
 file: __filename,
 ops: ['parallel'],
 async check({page, by, hit, mode, region, progress, hasTouch, record, probe, dir, hash}) {
  if (!hasTouch) {
   record.touch = {applicable: false, reason: 'classic context has no touchscreen'};
   return;
  }
  const fixture = pickReference(record, hash);
  await by('#sim-speed').press('Home');
  await region.scrollIntoViewIfNeeded();
  await progress.press('End');
  await page.waitForFunction(() => sim.safety.paused && !simPlaying && !simFrame, null, {timeout: 45000});
  await hit('#pick-zero');
  const watch = await page.evaluateHandle(observe);
  const session = await page.context().newCDPSession(page);
  const sample = () => watch.evaluate(w => w.sample());
  const free = offsets => watch.evaluate((w, offsets) => w.free(offsets), offsets);
  const touch = ([x, y], id) => ({x, y, id});
  try {
   const base = await sample();
   record.states.push({state: 'pick', ...base});
   record.touch = {applicable: true, method: 'Input.dispatchTouchEvent', coordinateUnit: 'CSS px', rafAfterDispatch: 2,
    tape: []};
   assert.deepEqual(base.view, fixture.view);
   assert.deepEqual(base.view, base.saved);
   assert.deepEqual(base.camera, fixture.camera);
   assert.deepEqual([base.focus, base.ring], [fixture.focus, fixture.ring]);
   assert.deepEqual(base.stock, [fixture.revision, fixture.volume, fixture.heights]);
   assert.deepEqual(base.clock, [fixture.time, fixture.target, fixture.last, false, false, true, true]);
   assert.deepEqual(base.picking.slice(0, 3), [true, 'true', false]);
   assert.ok(base.identity.every(Boolean) && base.paused && !base.acknowledged && base.collision?.[2]);
   assert.equal(base.handles.length, 18);
   assert.ok(base.handles.some(handle => handle.box));

   let screen = base.screen;
   let expected = base.view.slice();
   let changes = 0;
   const active = new Map();
   async function step(state, type, touchPoints, options = {}) {
    const activeBefore = [...active.values()];
    if (type === 'touchCancel' || (type === 'touchEnd' && !touchPoints.length)) active.clear();
    else for (const point of touchPoints) {
     if (type === 'touchEnd') active.delete(point.id);
     else active.set(point.id, point);
    }
    const [left, top] = screen;
    record.touch.tape.push({state, params: {type, touchPoints}, screen, activeBefore, activeAfter: [...active.values()],
     settleMs: options.settleMs ?? 0,
     canvasPoints: touchPoints.map(({x, y, id}) => ({id, x: x - left, y: y - top}))});
    await session.send('Input.dispatchTouchEvent', {type, touchPoints});
    if (options.settleMs) await page.waitForTimeout(options.settleMs);
    const row = await sample();
    screen = row.screen;
    record.states.push({state, ...row});
    for (const key of stable) assert.deepEqual(row[key], base[key], state + ' ' + key);
    assert.deepEqual([row.revision - base.revision, row.edits - base.edits], [changes, changes], state + ' edits');
    closeView(row.view, expected, state);
    assert.deepEqual([row.camera.width, row.camera.height], screen.slice(2));
    assert.deepEqual(row.handles.map(handle => handle.id), base.handles.map(handle => handle.id));
    for (const [index, handle] of row.handles.entries()) {
     const [x, y] = handle.projection;
     const [u, v] = row.handles[(index + 9) % 18].projection;
     const px = x + (Math.hypot(x - u, y - v) < 34 ? (index < 9 ? -19 : 19) : 0);
     const [, , width, height] = screen;
     assert.equal(handle.hidden, px < 16 || px > width - 16 || y < 16 || y > height - 16, handle.id);
     assert.equal(!!handle.box, !handle.hidden);
     if (handle.center) assert.ok(Math.hypot(handle.center[0] - px, handle.center[1] - y) <= Math.SQRT2 / 64);
    }
    const input = row.events.filter(e => e.type.startsWith('touch') || e.type.startsWith('pointer'));
    assert.ok(input.length && input.every(e => e.trusted && (e.pointer === null || e.pointer === 'touch')), state);
    const touchType = type.toLowerCase();
    const observed = input.filter(e => e.type === touchType);
    if (observed.length) {
     const activeIds = [...active.keys()].sort((a, b) => a - b);
     const seenIds = observed.at(-1).active.map(p => p.id).sort((a, b) => a - b);
     assert.deepEqual(seenIds, activeIds, state + ' remaining touches');
    } else {
     // app.js handles PointerEvent. Chromium can withhold the legacy TouchEvent
     // even when a trusted pointermove at the exact 9px boundary rotates the view.
     assert.ok(['one-below','one-crossed'].includes(state) && type === 'touchMove');
     const moves = input.filter(e => e.type === 'pointermove');
     assert.deepEqual(moves.map(e => [e.trusted,e.pointer,e.primary,e.target,...e.viewport]),
      touchPoints.map(p => [true,'touch',true,'view',p.x,p.y]),state+' pointer input');
    }
    assert.ok(!row.events.some(e => e.type === 'click' && e.target?.startsWith('stock-') && !e.prevented));
    if (options.focus) assert.deepEqual([row.focus, row.ring], ['view', false]);
    if ('drag' in options) assert.equal(row.drag.active, options.drag, state + ' drag');
    if (options.shot && !probe) {
     const file = mode + '-' + state + '.png';
     const png = await page.screenshot();
     fs.writeFileSync(join(dir, file), png, {flag: 'wx'});
     record.states.at(-1).shot = {file, hash: hash(png)};
    }
    console.log(mode, state, JSON.stringify({view: row.view, focus: row.focus, ring: row.ring, drag: row.drag, changes}));
    return row;
   }

   function rotate(dx, dy) {
    expected[0] += dx * .006;
    expected[1] = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, expected[1] + dy * .006));
    changes++;
   }
   function anchored(previous, next, ratio) {
    const [left, top, width, height] = screen;
    const x = (next[0][0] + next[1][0]) / 2;
    const y = (next[0][1] + next[1][1]) / 2;
    const dx = x - (previous[0][0] + previous[1][0]) / 2;
    const dy = y - (previous[0][1] + previous[1][1]) / 2;
    const u = x - left - width / 2;
    const v = y - top - height / 2 - base.camera.anchorY;
    const zoom = Math.max(.25, Math.min(20, expected[5] * ratio));
    const scale = zoom / expected[5];
    expected[3] = u - (u - dx - expected[3]) * scale;
    expected[4] = v - (v - dy - expected[4]) * scale;
    expected[5] = zoom;
    changes++;
   }

   const finger = {focus: true, drag: true};
   const released = {focus: true, drag: false};
   const [start, small, cross, farther] = await free([[0, 0], [3, 2], [9, 0], [20, 8]]);
   const down = await step('one-down', 'touchStart', [touch(start, 1)], finger);
   assert.ok(down.events.some(e => e.type === 'pointerdown' && e.target === 'view' && e.primary));
   const below = await step('one-below', 'touchMove', [touch(small, 1)], finger);
   assert.equal(below.drag.moved, false);
   rotate(9, 0);
   const crossed = await step('one-crossed', 'touchMove', [touch(cross, 1)], finger);
   assert.ok(crossed.drag.moved);
   rotate(11, 8);
   await step('one-rotated', 'touchMove', [touch(farther, 1)], {...finger, shot: true});
   await step('one-ended', 'touchEnd', [], released);

   const points = await free([[-42, 0], [42, 0], [-26, 10], [58, 10], [-30, 10], [62, 10],
    [-34, 10], [66, 10], [-45, 14], [71, 14], [-23, 39]]);
   const pair = index => [touch(points[index], 1), touch(points[index + 1], 2)];
   await step('pair-first', 'touchStart', [touch(points[0], 1)], finger);
   const pairDown = await step('pair-second', 'touchStart', [touch(points[1], 2)], released);
   assert.ok(pairDown.events.some(e => e.type === 'pointerdown' && e.target === 'view' && e.primary === false));

   anchored(points.slice(0, 2), points.slice(2, 4), 1);
   await step('pair-pan', 'touchMove', pair(2), {...released, shot: true});
   await step('pair-pinch-deadband', 'touchMove', pair(4), released);
   await step('pair-pinch-arm', 'touchMove', pair(6), released);
   anchored(points.slice(6, 8), points.slice(8, 10), 116 / 100);
   await step('pair-pinch', 'touchMove', pair(8), {...released, shot: true});
   await step('pair-second-ended', 'touchEnd', [touch(points[9], 2)], released);
   await step('pair-remnant-moved', 'touchMove', [touch(points[10], 1)], released);
   await step('pair-ended', 'touchEnd', [touch(points[10], 1)], released);

   const [fresh, moved] = await free([[0, 0], [-14, 10]]);
   await step('fresh-down', 'touchStart', [touch(fresh, 1)], finger);
   rotate(-14, 10);
   await step('fresh-moved', 'touchMove', [touch(moved, 1)], finger);
   const cancelled = await step('fresh-cancel', 'touchCancel', [], released);
   assert.ok(cancelled.events.some(e => e.type === 'pointercancel'));

   const guard = await watch.evaluate(w => w.protectedPair());
   record.touch.protectedHandle = guard;
   const handle = await step('handle-down', 'touchStart', [touch(guard.first, 1)], {drag: false});
   assert.ok(handle.events.some(e => e.type === 'pointerdown' && e.target === guard.id && e.primary));
   const second = await step('handle-pair', 'touchStart', [touch(guard.second, 2)], {drag: false});
   assert.ok(second.events.some(e => e.type === 'pointerdown' && e.target === 'view' && e.primary === false));
   await step('handle-second-ended', 'touchEnd', [touch(guard.second, 2)], {drag: false});
   await step('handle-final-release', 'touchEnd', [touch(guard.first, 1)], {drag: false, settleMs: clickSettleMs});

   const cancelGuard = await watch.evaluate(w => w.protectedPair());
   await step('handle-cancel-down', 'touchStart', [touch(cancelGuard.first, 1)], {drag: false});
   const final = await step('handle-cancel', 'touchCancel', [], {drag: false, shot: true, settleMs: clickSettleMs});
   assert.ok(final.events.some(e => e.type === 'pointercancel' && e.target === cancelGuard.id));
   assert.equal(active.size, 0);
  } finally {
   await watch.evaluate(w => w.close());
   await watch.dispose();
   await session.detach();
  }
 }
}).catch(error => {
 console.error(error);
 process.exitCode = 1;
});
