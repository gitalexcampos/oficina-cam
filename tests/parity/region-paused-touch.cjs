// Touch navigation on the frozen scene at the first automatic stop, before opening the G54 selector.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');

const stable = ['saved', 'screen', 'inspector', 'clock', 'placement', 'paused', 'acknowledged', 'collision',
 'safetyUI', 'stock', 'identity', 'project', 'picking', 'overlays', 'dirty', 'region'];

function stopReference(record, hash) {
 const name = 'region-origin-panel';
 const raw = fs.readFileSync(join('artifacts', '131', name, 'reference', 'report.json'));
 assert.equal(hash(raw), 'c6b6e9aa5ea758490e30c33eb204ed21e4a7fb3b7dc42be707b87dc6f2d966d8');
 const report = JSON.parse(raw);
 const script = file => hash(fs.readFileSync(join(__dirname, file + '.cjs'), 'utf8').replaceAll('\r\n', '\n'));
 assert.equal(report.sha, 'fe9df17bdc9875d3366f924650b79fb10d4da0c5');
 assert.equal(report.producer, script('assembly-reference'));
 assert.equal(report.script, script(name));
 const run = report.runs.find(run => run.mode === record.mode && run.op === record.op);
 assert.ok(run?.passed && !run.errors.length);
 assert.deepEqual([run.width, run.height, run.hasTouch], [record.width, record.height, record.hasTouch]);
 return run.states.find(state => state.state === 'stop');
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
  return node?.id || node?.localName || null;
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

 async function sample() {
  await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
  const bits = await crypto.subtle.digest('SHA-256', stock.heights);
  const contact = by('sim-contact');
  const collision = safety.event;
  const fresh = document.activeElement;
  const style = getComputedStyle(fresh);
  const num = id => Number(by(id).value) || 0;
  return {events: events.splice(0).map(({event, ...row}) => ({...row, prevented: event.defaultPrevented})),
   view: [yaw, pitch, roll, panX, panY, zoom].map(n => n === 0 ? 0 : n),
   saved: ['yaw', 'pitch', 'roll', 'panX', 'panY', 'zoom'].map(key => simulationViewBefore[key]),
   screen: box(canvas), camera: cameraFrame, focus: identify(fresh), ring: fresh.matches(':focus-visible'),
   outline: [style.outlineStyle, style.outlineWidth, style.outlineColor, style.outlineOffset],
   region: [stock.region?.id ?? '', by('sim-region').value, stock.quality],
   tip: faceProjection(sim.position), origin: faceProjection([0, 0, 0]),
   drag: {active: !!drag, moved: !!drag?.moved, rotating: canvas.classList.contains('is-rotating')},
   inspector: [document.querySelector('.app-inspector').hidden, camWorkspace.getViewState().panel, document.body.dataset.dock],
   picking: [pickingZero, by('pick-zero').getAttribute('aria-pressed'), group.hidden, box(group),
    [...group.querySelectorAll('button.zero-handle')].filter(button => box(button)).length, !!zeroPick?.preview],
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
 return {sample, close() {
  for (const type of types) document.removeEventListener(type, log, true);
 }};
}

function verifyInput({state, params, activeAfter}, events) {
 const {type, touchPoints} = params;
 const pointerType = {touchStart: 'pointerdown', touchMove: 'pointermove', touchEnd: 'pointerup', touchCancel: 'pointercancel'};
 const pointers = events.filter(e => e.type === pointerType[type]);
 assert.equal(pointers.length, touchPoints.length || 1, state + ' pointers');
 assert.ok(pointers.every(e => e.trusted && e.pointer === 'touch'), state);
 if (type === 'touchStart') assert.equal(pointers[0].target, 'view');
 if (type === 'touchStart' || type === 'touchMove') {
  for (const {x, y, id} of touchPoints) {
   const pointer = pointers.find(e => e.primary === (id === 1));
   assert.deepEqual(pointer?.viewport, [x, y], state);
  }
 }
 assert.ok(!events.some(e => e.type === 'click' && !e.prevented), state);
 const touch = events.findLast(e => e.type === type.toLowerCase());
 // Chromium can deliver only the PointerEvent near the 9 px drag threshold.
 if (!touch) {
  assert.ok(['one-below', 'one-crossed'].includes(state) && type === 'touchMove');
  return;
 }
 assert.ok(touch.trusted);
 assert.deepEqual(touch.active.map(p => p.id).sort(), activeAfter.map(p => p.id).sort(), state);
}

function verifyStop(base, fixture) {
 for (const key of ['view', 'camera', 'screen', 'focus', 'ring']) assert.deepEqual(base[key], fixture[key], key);
 assert.deepEqual([base.focus, base.ring], ['sim-progress', true]);
 assert.deepEqual(base.outline, fixture.focusOutline);
 assert.deepEqual(base.view, base.saved);
 assert.deepEqual(base.picking, [false, 'false', true, null, 0, false]);
 assert.deepEqual(base.stock, [fixture.stock.revision, fixture.stock.volume, fixture.stock.heights]);
 assert.deepEqual(base.clock, [...fixture.clock.slice(0, 3), false, false, true, true]);
 assert.deepEqual(base.collision, fixture.stock.hit);
 assert.deepEqual([base.revision, base.edits, base.dirty, base.project[0]], fixture.project.slice(0, 4));
 assert.ok(base.identity.every(Boolean) && base.paused && !base.acknowledged && base.collision?.[2]);
 assert.ok(base.safetyUI[4] && base.overlays[3] && !base.overlays[4]);
 assert.deepEqual(base.region, ['', '', 'detail']);
 // app.js: anchor -55 belongs to the machine scene. This fixture has no machine.
 assert.equal(base.camera.anchorY, 0);
}

require('./assembly-reference.cjs')({
 name: 'region-paused-touch',
 file: __filename,
 ops: ['parallel'],
 async check({page, by, mode, region, progress, hasTouch, record, probe, dir, hash}) {
  if (!hasTouch) {
   record.touch = {applicable: false, reason: 'classic context has no touchscreen'};
   return;
  }
  const fixture = stopReference(record, hash);
  await by('#sim-speed').press('Home');
  await region.scrollIntoViewIfNeeded();
  await progress.press('End');
  await page.waitForFunction(() => sim.safety.paused && !simPlaying && !simFrame, null, {timeout: 45000});
  const watch = await page.evaluateHandle(observe);
  const session = await page.context().newCDPSession(page);
  const sample = () => watch.evaluate(w => w.sample());
  try {
   const base = await sample();
   record.states.push({state: 'stop', ...base});
   record.touch = {applicable: true, method: 'Input.dispatchTouchEvent', coordinateUnit: 'CSS px', rafAfterDispatch: 2, tape: []};
   verifyStop(base, fixture);
   const screen = base.screen;
   const [left, top, width, height] = screen;
   const cx = Math.round(left + width * .4);
   const cy = Math.round(top + height * .34);
   const finger = (dx, dy, id = 1) => ({x: cx + dx, y: cy + dy, id});
   const pair = (a, b, dy) => [finger(a, dy), finger(b, dy, 2)];
   const active = new Map();
   const expected = base.view.slice();
   let changes = 0;

   async function step(state, type, touchPoints, rotating = false, moved = false) {
    const activeBefore = [...active.values()];
    if (type === 'touchCancel' || (type === 'touchEnd' && !touchPoints.length)) active.clear();
    else for (const point of touchPoints) {
     if (type === 'touchEnd') active.delete(point.id);
     else active.set(point.id, point);
    }
    const params = {type, touchPoints};
    const canvasPoints = touchPoints.map(({id, x, y}) => ({id, x: x - left, y: y - top}));
    const entry = {state, params, screen, activeBefore, activeAfter: [...active.values()], settleMs: 0, canvasPoints};
    record.touch.tape.push(entry);
    await session.send('Input.dispatchTouchEvent', params);
    const row = {state, ...await sample()};
    record.states.push(row);
    verifyInput(entry, row.events);
    for (const key of stable) assert.deepEqual(row[key], base[key], state + ' ' + key);
    assert.deepEqual([row.revision - base.revision, row.edits - base.edits], [changes, changes], state + ' edits');
    assert.deepEqual(row.view, expected, state);
    assert.deepEqual([row.camera.width, row.camera.height, row.camera.anchorY], [width, height, 0]);
    // End gave focus to the range. Unlike a tap on "Definir zero", this path keeps the focus ring.
    assert.deepEqual([row.focus, row.ring], ['view', true]);
    assert.deepEqual(row.outline, ['auto', '1px', 'rgb(16, 16, 16)', '0px']);
    assert.deepEqual(row.drag, {active: rotating, moved, rotating}, state);
    for (const point of [row.tip, row.origin]) assert.ok(point.length === 3 && point.every(Number.isFinite));
    if (!probe && ['one-rotated', 'pair-pan', 'pair-pinch', 'fresh-cancel'].includes(state)) {
     const file = mode + '-' + state + '.png';
     const png = await page.screenshot();
     fs.writeFileSync(join(dir, file), png, {flag: 'wx'});
     row.shot = {file, hash: hash(png)};
    }
    console.log(mode, state, JSON.stringify({view: row.view, ring: row.ring, outline: row.outline, changes}));
   }

   function rotate(dx, dy) {
    expected[0] += dx * .006;
    expected[1] += dy * .006;
    changes++;
   }

   await step('one-down', 'touchStart', [finger(0, 0)], true);
   await step('one-below', 'touchMove', [finger(3, 2)], true);
   rotate(9, 0);
   await step('one-crossed', 'touchMove', [finger(9, 0)], true, true);
   rotate(11, 8);
   await step('one-rotated', 'touchMove', [finger(20, 8)], true, true);
   await step('one-ended', 'touchEnd', []);

   await step('pair-first', 'touchStart', [finger(-42, 0)], true);
   await step('pair-second', 'touchStart', [finger(42, 0, 2)]);
   expected[3] = 16;
   expected[4] = 10;
   changes++;
   await step('pair-pan', 'touchMove', pair(-26, 58, 10));
   // 84 -> 92 -> 100 px. The first change >= 12 px arms the pinch without a jump.
   await step('pair-pinch-deadband', 'touchMove', pair(-30, 62, 10));
   await step('pair-pinch-arm', 'touchMove', pair(-34, 66, 10));
   // 100 -> 116 px about the original local scene point, translated to (+13, +14).
   const u = cx - left - width / 2;
   const v = cy - top - height / 2 - base.camera.anchorY;
   expected[5] = 116 / 100;
   expected[3] = u + 13 - u * expected[5];
   expected[4] = v + 14 - v * expected[5];
   changes++;
   await step('pair-pinch', 'touchMove', pair(-45, 71, 14));
   await step('pair-second-ended', 'touchEnd', [finger(71, 14, 2)]);
   await step('pair-remnant-moved', 'touchMove', [finger(-23, 39)]);
   await step('pair-ended', 'touchEnd', [finger(-23, 39)]);

   await step('fresh-down', 'touchStart', [finger(0, 0)], true);
   rotate(-14, 10);
   await step('fresh-moved', 'touchMove', [finger(-14, 10)], true, true);
   await step('fresh-cancel', 'touchCancel', []);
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
